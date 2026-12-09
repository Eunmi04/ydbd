begin;

-- 이메일 인증 이후 회원가입 완료 여부 관리
alter table public.profiles
add column if not exists signup_completed
boolean not null default true;

alter table public.profiles alter column signup_completed set default false;

-- 신규 OTP 회원가입 계정의 프로필 생성
create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_nickname text;
begin
  requested_nickname :=
    nullif(btrim(new.raw_user_meta_data ->> 'nickname'), '');


  insert into public.profiles (
    id,
    nickname,
    email,
    signup_completed,
    verification_status,
    email_verified,
    gender
  )
  values (
    new.id,
    left(
      coalesce(
        requested_nickname,
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        '사용자'
      ),
      40
    ),
    new.email,
    false,
    'UNVERIFIED',
    false,
    case
      when new.raw_user_meta_data ->> 'gender'
        in ('FEMALE', 'MALE')
      then new.raw_user_meta_data ->> 'gender'
      else 'UNSPECIFIED'
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 클라이언트가 회원가입 완료 상태를 직접 수정하지 못하도록 제한
revoke update on public.profiles from public, anon, authenticated;
revoke update (signup_completed, email_verified, verification_status, demo_verification, gender, account_status, failed_login_count, locked_until)
on public.profiles
from public, anon, authenticated;

grant update (nickname, school_name, phone_visibility) on public.profiles to authenticated;

revoke execute
on function public.create_profile_for_auth_user()
from public, anon, authenticated;

notify pgrst, 'reload schema';

create or replace function public.complete_my_email_signup(
  p_nickname text,
  p_gender text,
  p_terms boolean,
  p_privacy boolean,
  p_location boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if not exists (
    select 1
    from jsonb_array_elements(
      coalesce(auth.jwt() -> 'amr', '[]'::jsonb)
    ) as method
    where method ->> 'method' = 'otp'
  ) then
    raise exception '이메일 OTP 인증이 필요합니다.';
  end if;

  if not exists (
    select 1
    from auth.users
    where id = v_uid
      and email_confirmed_at is not null
      and coalesce(encrypted_password, '') <> ''
  ) then
    raise exception '이메일 인증 및 비밀번호 설정이 필요합니다.';
  end if;

  if p_nickname is null
     or length(btrim(p_nickname)) not between 1 and 40 then
    raise exception '닉네임을 확인해 주세요.';
  end if;

  if p_gender is null
     or p_gender not in ('FEMALE', 'MALE', 'UNSPECIFIED') then
    raise exception '성별 설정을 확인해 주세요.';
  end if;

  if p_terms is not true
     or p_privacy is not true
     or p_location is not true then
    raise exception '필수 약관에 동의해 주세요.';
  end if;

  update public.profiles
  set
    nickname = btrim(p_nickname),
    gender = p_gender,
    email_verified = true,
    demo_verification = false,
    verification_status = 'VERIFIED',
    signup_completed = true
  where id = v_uid
    and signup_completed = false
    and account_status = 'ACTIVE'
    and verification_status = 'UNVERIFIED'
    and (locked_until is null or locked_until <= now());

  if not found then
    raise exception '회원가입을 완료할 수 없는 계정입니다.';
  end if;

  insert into public.signup_consents (
  user_id,
  terms_agreed,
  privacy_agreed,
  location_agreed,
  policy_version
)
values (
  v_uid,
  p_terms,
  p_privacy,
  p_location,
  '1.0'
);

end;
$$;

revoke all on function public.complete_my_email_signup(
  text, text, boolean, boolean, boolean
) from public, anon, authenticated;

grant execute on function public.complete_my_email_signup(
  text, text, boolean, boolean, boolean
) to authenticated;

-- 회원가입 완료 여부를 서버에서 확인
create or replace function public.has_completed_signup()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and signup_completed = true
  );
$$;

revoke all
on function public.has_completed_signup()
from public, anon, authenticated;

grant execute
on function public.has_completed_signup()
to authenticated;

-- 동승방 접근 제한
create policy rooms_require_completed_signup
on public.rooms
as restrictive
for all
to authenticated
using (
  (select public.has_completed_signup())
)
with check (
  (select public.has_completed_signup())
);

-- 동승 참여 정보 접근 제한
create policy members_require_completed_signup
on public.room_members
as restrictive
for all
to authenticated
using (
  (select public.has_completed_signup())
)
with check (
  (select public.has_completed_signup())
);

-- 포인트 지갑 접근 제한
create policy wallets_require_completed_signup
on public.credit_wallets
as restrictive
for all
to authenticated
using (
  (select public.has_completed_signup())
)
with check (
  (select public.has_completed_signup())
);

-- 포인트 거래 내역 접근 제한
create policy ledger_require_completed_signup
on public.credit_ledger
as restrictive
for all
to authenticated
using (
  (select public.has_completed_signup())
)
with check (
  (select public.has_completed_signup())
);

-- 공통 RPC 접근 권한 검증 강화
create or replace function private.require_active_user(
  p_verified boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  -- 로그인 여부 확인
  if actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  -- 계정 잠금 여부 확인
  if exists (
    select 1
    from public.profiles
    where id = actor
      and locked_until > now()
  ) then
    raise exception 'ACCOUNT_LOCKED';
  end if;

  -- 회원가입 완료 여부 확인
  if not exists (
    select 1
    from public.profiles
    where id = actor
      and signup_completed = true
  ) then
    raise exception 'SIGNUP_INCOMPLETE';
  end if;

  -- 계정 이용 제한 및 인증 상태 확인
  if not exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.id = actor
      and p.account_status = 'ACTIVE'
      and (
        not p_verified
        or (
          p.verification_status = 'VERIFIED'
          and p.email_verified = true
          and u.email_confirmed_at is not null
        )
      )
  ) then
    raise exception 'ACCOUNT_RESTRICTED';
  end if;

  return actor;
end;
$$;

revoke execute
on function private.require_active_user(boolean)
from public, anon, authenticated;

-- 방별 예치금 접근 제한
create policy reservations_require_completed_signup
on public.room_credit_reservations
as restrictive
for all
to authenticated
using ((select public.has_completed_signup()))
with check ((select public.has_completed_signup()));

-- 정산 정보 접근 제한
create policy settlements_require_completed_signup
on public.settlements
as restrictive
for all
to authenticated
using ((select public.has_completed_signup()))
with check ((select public.has_completed_signup()));

-- 개인별 정산 정보 접근 제한
create policy settlement_items_require_completed_signup
on public.settlement_items
as restrictive
for all
to authenticated
using ((select public.has_completed_signup()))
with check ((select public.has_completed_signup()));

-- 회원가입 약관 동의 이력
create table public.signup_consents (
  user_id uuid primary key
    references public.profiles(id) on delete restrict,

  terms_agreed boolean not null
    check (terms_agreed = true),

  privacy_agreed boolean not null
    check (privacy_agreed = true),

  location_agreed boolean not null
    check (location_agreed = true),

  policy_version text not null,

  agreed_at timestamptz not null default now()
);

-- 약관 동의 정보 접근 제한
alter table public.signup_consents
enable row level security;

revoke all on public.signup_consents
from public, anon, authenticated;

grant select on public.signup_consents
to authenticated;

-- 본인의 약관 동의 기록만 조회 가능
create policy signup_consents_own_select
on public.signup_consents
for select
to authenticated
using (user_id = (select auth.uid()));

-- 기존 회원 이메일 재인증
create or replace function public.verify_my_email()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  -- 최근 OTP 인증 여부 확인
  if not exists (
    select 1
    from jsonb_array_elements(
      coalesce(auth.jwt() -> 'amr', '[]'::jsonb)
    ) as method
    where method ->> 'method' = 'otp'
      and (method ->> 'timestamp')::bigint
        >= extract(epoch from now()) - 600
  ) then
    raise exception '최근 이메일 OTP 인증이 필요합니다.';
  end if;

  -- Auth 이메일 확인
  if not exists (
    select 1
    from auth.users
    where id = v_uid
      and email_confirmed_at is not null
  ) then
    raise exception '이메일 인증이 필요합니다.';
  end if;

  -- 본인의 인증 상태만 변경
  update public.profiles
  set
    email_verified = true,
    verification_status = 'VERIFIED',
    demo_verification = false
  where id = v_uid
    and signup_completed = true
    and account_status = 'ACTIVE'
    and verification_status <> 'REJECTED'
    and (locked_until is null or locked_until <= now());

  if not found then
    raise exception '인증할 수 없는 계정입니다.';
  end if;
end;
$$;

revoke all on function public.verify_my_email()
from public, anon, authenticated;

grant execute on function public.verify_my_email()
to authenticated;

create or replace function public.guard_room_gender()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor_gender text;
begin
  if tg_op='INSERT' then
    if new.gender_restriction not in ('NONE','FEMALE','MALE') then raise exception 'INVALID_GENDER_RESTRICTION'; end if;
    select p.gender into actor_gender from public.profiles p join auth.users u on u.id=p.id
      where p.id=new.host_id and p.account_status='ACTIVE' and p.verification_status='VERIFIED'
        and p.signup_completed = true and p.email_verified = true and u.email_confirmed_at is not null and (p.locked_until is null or p.locked_until <= now());
    if actor_gender is null then raise exception 'ACCOUNT_RESTRICTED'; end if;
    if new.gender_restriction <> 'NONE' and new.gender_restriction <> actor_gender then
      raise exception 'GENDER_MISMATCH';
    end if;
  end if;
  return new;
end $$;

create or replace function public.guard_room_member_gender()
returns trigger language plpgsql security definer set search_path = '' as $$
declare room_row public.rooms%rowtype; actor_gender text;
begin
  select * into room_row from public.rooms where id=new.room_id;
  if not found or room_row.status <> 'OPEN' then raise exception 'ROOM_NOT_OPEN'; end if;
  select p.gender into actor_gender from public.profiles p join auth.users u on u.id=p.id
    where p.id=new.user_id and p.account_status='ACTIVE' and p.verification_status='VERIFIED'
      and p.signup_completed = true and p.email_verified = true and u.email_confirmed_at is not null and (p.locked_until is null or p.locked_until <= now());
  if actor_gender is null then raise exception 'ACCOUNT_RESTRICTED'; end if;
  if room_row.gender_restriction <> 'NONE' and room_row.gender_restriction <> actor_gender then
    raise exception 'GENDER_MISMATCH';
  end if;
  return new;
end $$;

alter table public.ride_invites enable row level security;
create policy ride_invites_require_completed_signup on public.ride_invites
as restrictive for all to authenticated
using ((select public.has_completed_signup()))
with check ((select public.has_completed_signup()));

alter table public.ride_invite_blocks enable row level security;
create policy ride_invite_blocks_require_completed_signup on public.ride_invite_blocks
as restrictive for all to authenticated
using ((select public.has_completed_signup()))
with check ((select public.has_completed_signup()));

alter table public.ride_invite_preferences enable row level security;
create policy ride_invite_preferences_require_completed_signup on public.ride_invite_preferences
as restrictive for all to authenticated
using ((select public.has_completed_signup()))
with check ((select public.has_completed_signup()));

alter table public.idempotency_requests enable row level security;
create policy idempotency_requests_require_completed_signup on public.idempotency_requests
as restrictive for all to authenticated
using ((select public.has_completed_signup()))
with check ((select public.has_completed_signup()));

alter table public.settlement_test_hashes enable row level security;
create policy settlement_test_hashes_require_completed_signup on public.settlement_test_hashes
as restrictive for all to authenticated
using ((select public.has_completed_signup()))
with check ((select public.has_completed_signup()));

commit;