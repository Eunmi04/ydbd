import { useRef, useState } from 'react'
import { router } from 'expo-router'
import { Text } from 'react-native'
import { AppButton, ErrorNotice, TextField } from '../components/ui'
import { AuthLayout } from '../components/AuthLayout'
import { useApp } from '../state/AppContext'
import { testAccount } from '../services/mockService'
import { authErrorMessage, authSetupMessage } from '../services/authService'

export default function Login() {
  const { login, mode, mockAuthEnabled } = useApp()
  const demo = mode === 'mock' && mockAuthEnabled
  const configured = mode === 'supabase' || demo
  const [email, setEmail] = useState(demo ? testAccount.email : '')
  const [password, setPassword] = useState(demo ? testAccount.password : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const submit = async () => {
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      await login(email, password)
      if (demo) router.replace('/(tabs)')
    } catch (cause) {
      setError(authErrorMessage(cause))
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }
  return (
    <AuthLayout
      title="로그인"
      subtitle="이메일과 비밀번호로 계정에 접속해요."
      disclaimer="TEST 크레딧은 시연용이에요. 실제 택시비는 기사님께 직접 결제해요."
      footer={
        <>
          <AppButton
            label={busy ? '로그인 중…' : '로그인'}
            onPress={submit}
            disabled={busy || !configured}
          />
          <AppButton
            label="처음이신가요? 회원가입"
            onPress={() => router.push('/signup')}
            disabled={busy}
            variant="ghost"
          />
        </>
      }
    >
      <TextField
        label="이메일"
        value={email}
        onChangeText={setEmail}
        placeholder="이메일을 입력해 주세요"
        keyboardType="email-address"
      />
      <TextField
        label="비밀번호"
        value={password}
        onChangeText={setPassword}
        placeholder="비밀번호를 입력해 주세요"
        secureTextEntry
      />
      {error ? <ErrorNotice message={error} /> : null}
      {!configured ? <ErrorNotice message={authSetupMessage} /> : null}
      {demo ? <Text style={{ color: '#74776F', fontSize: 12, textAlign: 'center' }}>
        시연 계정 {testAccount.email} · 비밀번호 {testAccount.password}
      </Text> : null}
    </AuthLayout>
  )
}
