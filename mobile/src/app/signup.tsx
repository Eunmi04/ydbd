import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton, ErrorNotice, Page, TextField } from '../components/ui';
import { useApp } from '../state/AppContext';
import { authErrorMessage, authSetupMessage, validateSignup } from '../services/authService';
import { supabase } from '../services/supabaseClient';
import { colors } from '../theme';

export default function Signup() {
  const { register, mode, mockAuthEnabled } = useApp();
  const configured = mode === 'supabase' || mockAuthEnabled;
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [gender, setGender] = useState<'FEMALE' | 'MALE' | 'UNSPECIFIED'>('UNSPECIFIED');
  const [consents, setConsents] = useState([false, false, false, false]);
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => { if (!cooldown) return; const timer = setTimeout(() => setCooldown((value) => value - 1), 1000); return () => clearTimeout(timer); }, [cooldown]);
  const resend = async () => {
    if (!supabase || cooldown) return;
    const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
    if (resendError) setError(authErrorMessage(resendError));
    else { setError(''); setCooldown(60); }
  };
  const submit = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true); setError(''); setNotice('');
    try {
      validateSignup(nickname, email, password, confirmation);
      if (!consents.slice(0, 3).every(Boolean)) throw new Error('필수 약관에 모두 동의해 주세요.');
      const signedIn = await register(nickname, email, password, gender);
      setPassword(''); setConfirmation('');
      if (signedIn && mode === 'mock') router.replace('/(tabs)');
      else if (!signedIn) setNotice('가입 요청을 접수했습니다. 현재 프로젝트는 이메일 확인이 필요합니다. 확인 메일을 확인한 뒤 로그인해 주세요. 이메일 확인 없는 시연은 관리자가 Confirm email 설정을 꺼야 합니다.');
    } catch (cause) { setError(authErrorMessage(cause)); }
    finally { submitting.current = false; setBusy(false); }
  };
  return <Page back eyebrow="JOIN US" title="함께할 준비가 됐나요?" subtitle="몇 가지만 입력하면 바로 시작할 수 있어요." footer={<><AppButton label={busy ? '가입 처리 중…' : '회원가입 완료'} onPress={submit} disabled={busy || !configured || Boolean(notice)} /><AppButton label="로그인 화면으로" onPress={() => router.replace('/login')} disabled={busy} variant="ghost" /></>}>
    <TextField label="닉네임" value={nickname} onChangeText={setNickname} placeholder="어떻게 불러드릴까요?" />
    <TextField label="이메일" value={email} onChangeText={setEmail} placeholder="이메일 주소" keyboardType="email-address" />
    <TextField label="비밀번호" value={password} onChangeText={setPassword} placeholder="8자 이상, 영문·숫자·특수문자 조합" secureTextEntry />
    <TextField label="비밀번호 확인" value={confirmation} onChangeText={setConfirmation} placeholder="비밀번호를 다시 입력해 주세요" secureTextEntry />
    <View style={styles.group}><Text style={styles.heading}>성별 선택</Text><Text style={styles.hint}>안전한 동성 매칭을 위해 사용하며, 미선택 시 성별 제한 방에 참여할 수 없어요.</Text><View style={styles.row}>{(['FEMALE', 'MALE', 'UNSPECIFIED'] as const).map((item) => <Pressable key={item} accessibilityRole="radio" accessibilityState={{ selected: gender === item }} onPress={() => setGender(item)}><Text style={styles.choice}>{gender === item ? '🔘' : '◯'} {item === 'FEMALE' ? '여성' : item === 'MALE' ? '남성' : '선택 안 함'}</Text></Pressable>)}</View></View>
    <View style={styles.group}>{['이용약관 동의 (필수)', '개인정보 수집·이용 동의 (필수)', '위치정보 이용약관 동의 (필수)', '마케팅 수신 동의 (선택)'].map((label, index) => <Pressable key={label} accessibilityRole="checkbox" accessibilityState={{ checked: consents[index] }} onPress={() => setConsents((old) => old.map((value, i) => i === index ? !value : value))}><Text style={styles.choice}>{consents[index] ? '☑' : '□'} {label}</Text></Pressable>)}</View>
    {!configured ? <ErrorNotice message={authSetupMessage} /> : null}
    {notice ? <><ErrorNotice message={notice} /><AppButton label={cooldown ? `확인 메일 다시 보내기 (${cooldown}초)` : '확인 메일 다시 보내기'} onPress={resend} disabled={cooldown > 0} variant="ghost" /></> : null}
    {error ? <ErrorNotice message={error} /> : null}
  </Page>;
}

const styles = StyleSheet.create({ group: { gap: 12 }, heading: { color: colors.ink, fontSize: 14, fontWeight: '800' }, hint: { color: colors.muted, fontSize: 12 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, choice: { color: colors.ink, fontSize: 13, paddingVertical: 4 } });
