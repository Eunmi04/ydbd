-- Additive safety and audit fields. Existing preview rows remain valid.
alter table public.profiles add column if not exists gender text not null default 'UNSPECIFIED'
  check (gender in ('FEMALE', 'MALE', 'UNSPECIFIED'));
alter table public.profiles add column if not exists email_verified boolean not null default false;
alter table public.profiles add column if not exists failed_login_count integer not null default 0;
alter table public.profiles add column if not exists locked_until timestamptz;
alter table public.rooms add column if not exists gender_restriction text not null default 'NONE'
  check (gender_restriction in ('NONE', 'FEMALE', 'MALE'));

update public.profiles p set email_verified = false,
  gender = case when u.raw_user_meta_data ->> 'gender' in ('FEMALE','MALE')
    then u.raw_user_meta_data ->> 'gender' else p.gender end
from auth.users u where u.id = p.id;

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  ip_address inet,
  action text not null,
  success boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from public, anon, authenticated;

create or replace function private.require_active_user(p_verified boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid();
begin
  if actor is null then raise exception 'AUTH_REQUIRED'; end if;
  if exists (select 1 from public.profiles where id=actor and locked_until > now()) then
    raise exception 'ACCOUNT_LOCKED';
  end if;
  if not exists (select 1 from public.profiles p join auth.users u on u.id=p.id
    where p.id=actor and p.account_status='ACTIVE'
      and (not p_verified or (p.verification_status='VERIFIED' and u.email_confirmed_at is not null))) then
    raise exception 'ACCOUNT_RESTRICTED';
  end if;
  return actor;
end $$;

create or replace function public.guard_room_gender()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor_gender text;
begin
  if tg_op='INSERT' then
    if new.gender_restriction not in ('NONE','FEMALE','MALE') then raise exception 'INVALID_GENDER_RESTRICTION'; end if;
    select p.gender into actor_gender from public.profiles p join auth.users u on u.id=p.id
      where p.id=new.host_id and p.account_status='ACTIVE' and p.verification_status='VERIFIED'
        and u.email_confirmed_at is not null;
    if actor_gender is null then raise exception 'ACCOUNT_RESTRICTED'; end if;
    if new.gender_restriction <> 'NONE' and new.gender_restriction <> actor_gender then
      raise exception 'GENDER_MISMATCH';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists rooms_gender_guard on public.rooms;
create trigger rooms_gender_guard before insert on public.rooms
for each row execute function public.guard_room_gender();

create or replace function public.create_room_with_gender(
  p_request_id uuid, p_departure_text text, p_destination_text text,
  p_departure_at timestamptz, p_max_members integer, p_estimated_fare bigint,
  p_gender_restriction text, p_departure_lat numeric default null,
  p_departure_lng numeric default null, p_destination_lat numeric default null,
  p_destination_lng numeric default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare actor uuid; previous jsonb; created public.rooms%rowtype;
begin
  actor := private.require_active_user(true);
  if p_gender_restriction not in ('FEMALE','MALE') then raise exception 'INVALID_GENDER_RESTRICTION'; end if;
  previous := private.claim_request(p_request_id,'create_room_with_gender',jsonb_build_object(
    'departure',p_departure_text,'destination',p_destination_text,'departure_at',p_departure_at,
    'max_members',p_max_members,'estimated_fare',p_estimated_fare,'gender_restriction',p_gender_restriction,
    'departure_lat',p_departure_lat,'departure_lng',p_departure_lng,
    'destination_lat',p_destination_lat,'destination_lng',p_destination_lng));
  if previous is not null then return previous; end if;
  insert into public.rooms(host_id,departure_text,destination_text,departure_at,max_members,
    estimated_fare,gender_restriction,departure_lat,departure_lng,destination_lat,destination_lng)
  values(actor,btrim(p_departure_text),btrim(p_destination_text),p_departure_at,p_max_members,
    p_estimated_fare,p_gender_restriction,p_departure_lat,p_departure_lng,p_destination_lat,p_destination_lng)
  returning * into created;
  return private.finish_request(p_request_id,jsonb_build_object('room_id',created.id,'room_status',created.status));
end $$;
revoke execute on function public.create_room_with_gender(uuid,text,text,timestamptz,integer,bigint,text,numeric,numeric,numeric,numeric) from public,anon;
grant execute on function public.create_room_with_gender(uuid,text,text,timestamptz,integer,bigint,text,numeric,numeric,numeric,numeric) to authenticated;

-- Preserve the existing room state guard and add authentication/matching checks to member insertion.
create or replace function public.guard_room_member_gender()
returns trigger language plpgsql security definer set search_path = '' as $$
declare room_row public.rooms%rowtype; actor_gender text;
begin
  select * into room_row from public.rooms where id=new.room_id;
  if not found or room_row.status <> 'OPEN' then raise exception 'ROOM_NOT_OPEN'; end if;
  select p.gender into actor_gender from public.profiles p join auth.users u on u.id=p.id
    where p.id=new.user_id and p.account_status='ACTIVE' and p.verification_status='VERIFIED'
      and u.email_confirmed_at is not null and (p.locked_until is null or p.locked_until <= now());
  if actor_gender is null then raise exception 'ACCOUNT_RESTRICTED'; end if;
  if room_row.gender_restriction <> 'NONE' and room_row.gender_restriction <> actor_gender then
    raise exception 'GENDER_MISMATCH';
  end if;
  return new;
end $$;
drop trigger if exists room_members_gender_guard on public.room_members;
create trigger room_members_gender_guard before insert on public.room_members
for each row execute function public.guard_room_member_gender();

create or replace function public.audit_credit_ledger_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs(user_id,action,success,metadata)
  values(new.user_id,'POINT_LEDGER',true,jsonb_build_object('entry_type',new.entry_type,'amount',new.amount,'room_id',new.room_id,'settlement_id',new.settlement_id));
  return new;
end $$;
drop trigger if exists credit_ledger_audit on public.credit_ledger;
create trigger credit_ledger_audit after insert on public.credit_ledger
for each row execute function public.audit_credit_ledger_change();

create or replace function public.audit_profile_security_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.locked_until is distinct from new.locked_until then
    insert into public.audit_logs(user_id,action,success,metadata)
    values(new.id,'LOGIN_LOCK_STATE',true,jsonb_build_object('locked_until',new.locked_until,'failed_login_count',new.failed_login_count));
  end if;
  return new;
end $$;
drop trigger if exists profile_security_audit on public.profiles;
create trigger profile_security_audit after update of locked_until,failed_login_count on public.profiles
for each row execute function public.audit_profile_security_change();

-- Intended for a trusted Auth hook/service role after an authentication failure.
create or replace function public.record_login_failure(p_user_id uuid, p_ip inet default null)
returns void language plpgsql security definer set search_path = '' as $$
declare next_count integer;
begin
  update public.profiles set failed_login_count = case when locked_until > now() then failed_login_count else failed_login_count+1 end,
    locked_until = case when locked_until > now() then locked_until
      when failed_login_count+1 >= 5 then now()+interval '15 minutes' else null end
    where id=p_user_id returning failed_login_count into next_count;
  insert into public.audit_logs(user_id,ip_address,action,success,metadata)
    values(p_user_id,p_ip,'LOGIN',false,jsonb_build_object('failed_login_count',next_count));
end $$;
revoke all on function public.record_login_failure(uuid,inet) from public,anon,authenticated;
grant execute on function public.record_login_failure(uuid,inet) to service_role;

create or replace function public.record_login_success(p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set failed_login_count=0, locked_until=null where id=p_user_id;
  insert into public.audit_logs(user_id,action,success) values(p_user_id,'LOGIN',true);
end $$;
revoke all on function public.record_login_success(uuid) from public,anon,authenticated;
grant execute on function public.record_login_success(uuid) to service_role;

create or replace function public.audit_room_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid; recent_count integer;
begin
  actor := coalesce(new.host_id, old.host_id);
  if tg_op='INSERT' then
    insert into public.audit_logs(user_id,action,success,metadata)
      values(actor,'ROOM_CREATED',true,jsonb_build_object('room_id',new.id));
  elsif old.status is distinct from new.status and new.status='CANCELLED' then
    insert into public.audit_logs(user_id,action,success,metadata)
      values(actor,'ROOM_CANCELLED',true,jsonb_build_object('room_id',new.id));
  else return new;
  end if;
  select count(*) into recent_count from public.audit_logs
    where user_id=actor and action in ('ROOM_CREATED','ROOM_CANCELLED')
      and created_at > now()-interval '10 minutes';
  if recent_count >= 8 then
    update public.profiles set account_status='SUSPENDED' where id=actor and account_status='ACTIVE';
  end if;
  return new;
end $$;
drop trigger if exists rooms_activity_audit on public.rooms;
create trigger rooms_activity_audit after insert or update of status on public.rooms
for each row execute function public.audit_room_activity();

create or replace function public.flag_abnormal_settlement()
returns trigger language plpgsql security definer set search_path = '' as $$
declare room_row public.rooms%rowtype;
begin
  select * into room_row from public.rooms where id=new.room_id;
  if found and new.actual_fare > room_row.estimated_fare * 3 then
    update public.profiles set account_status='SUSPENDED'
      where id=room_row.host_id and account_status='ACTIVE';
    insert into public.audit_logs(user_id,action,success,metadata)
      values(room_row.host_id,'ABNORMAL_SETTLEMENT',false,
        jsonb_build_object('settlement_id',new.id,'room_id',new.room_id,
          'estimated_fare',room_row.estimated_fare,'actual_fare',new.actual_fare));
  end if;
  return new;
end $$;
drop trigger if exists settlements_abnormal_fare_guard on public.settlements;
create trigger settlements_abnormal_fare_guard after insert or update of actual_fare on public.settlements
for each row execute function public.flag_abnormal_settlement();

create or replace function public.audit_auth_profile_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.encrypted_password is distinct from new.encrypted_password then
    insert into public.audit_logs(user_id,action,success) values(new.id,'PASSWORD_CHANGED',true);
  end if;
  if old.email is distinct from new.email
    or new.email_confirmed_at is null then
  update public.profiles
  set
    email_verified = false,
    demo_verification = false,
    verification_status = case
      when verification_status = 'VERIFIED'
      then 'UNVERIFIED'
      else verification_status
    end
  where id = new.id;
end if;
  return new;
end $$;
drop trigger if exists auth_user_security_audit on auth.users;
create trigger auth_user_security_audit after update of encrypted_password,email_confirmed_at,email on auth.users
for each row execute function public.audit_auth_profile_change();

revoke execute on function public.guard_room_member_gender() from public,anon,authenticated;
revoke execute on function public.guard_room_gender() from public,anon,authenticated;
revoke execute on function public.audit_credit_ledger_change() from public,anon,authenticated;
revoke execute on function public.audit_profile_security_change() from public,anon,authenticated;
revoke execute on function public.audit_auth_profile_change() from public,anon,authenticated;
revoke execute on function public.audit_room_activity() from public,anon,authenticated;
revoke execute on function public.flag_abnormal_settlement() from public,anon,authenticated;
