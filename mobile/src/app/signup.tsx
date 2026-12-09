import { useEffect, useRef, useState } from 'react'
import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { AppButton, ErrorNotice, TextField } from '../components/ui'
import { AuthLayout } from '../components/AuthLayout'

import { useApp } from '../state/AppContext'

import {
  authErrorMessage,
  authSetupMessage,
  validateSignup,
} from '../services/authService'

import {
  sendSignupOtp,
  verifySignupOtp,
  completeEmailSignup,
} from '../services/emailVerificationService'

import { supabase } from '../services/supabaseClient'
import { colors } from '../theme'

export default function Signup() {
  const { register, mode, mockAuthEnabled, profile, retryProfile, logout } =
    useApp()

  const demo = mode === 'mock' && mockAuthEnabled
  const configured = mode === 'supabase' || demo

  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')

  const [otp, setOtp] = useState('')
  const [sentEmail, setSentEmail] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [verified, setVerified] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [notice, setNotice] = useState('')
  const [cooldown, setCooldown] = useState(0)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  const [gender, setGender] = useState<'FEMALE' | 'MALE' | 'UNSPECIFIED'>(
    'UNSPECIFIED',
  )

  const [consents, setConsents] = useState([false, false, false, false])

  // 새로고침 시 회원가입 진행 상태 복구
  useEffect(() => {
    if (!supabase || profile?.signup_completed !== false) {
      return
    }

    const client = supabase
    const currentProfile = profile

    let active = true

    const restoreSignup = async () => {
      const { data, error } = await client.auth.getUser()

      if (!active || error || !data.user) return

      if (
        data.user.id !== currentProfile.id ||
        !data.user.email ||
        !data.user.email_confirmed_at ||
        currentProfile.account_status !== 'ACTIVE'
      ) {
        return
      }

      setEmail(data.user.email)
      setSentEmail(data.user.email)
      setOtpSent(true)
      setVerified(true)
      setNotice('이메일 확인 상태를 복구했습니다.')
    }

    void restoreSignup()

    return () => {
      active = false
    }
  }, [profile])

  // 재발송 대기 시간
  useEffect(() => {
    if (cooldown <= 0) return

    const timer = setTimeout(() => {
      setCooldown((value) => value - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [cooldown])

  // 이메일 변경 시 이전 인증번호 초기화
  const changeEmail = (value: string) => {
    if (verified || busy) return

    setEmail(value)
    setOtp('')
    setOtpSent(false)
    setSentEmail('')
    setOtpError('')
    setNotice('')
  }

  // 인증번호 발송
  const sendCode = async () => {
    if (submitting.current || cooldown > 0 || verified) return

    submitting.current = true
    setBusy(true)
    setOtpError('')
    setNotice('')

    try {
      const targetEmail = email.trim().toLowerCase()

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
        throw new Error('올바른 이메일 주소를 입력해 주세요.')
      }

      await sendSignupOtp(targetEmail)

      setEmail(targetEmail)
      setSentEmail(targetEmail)
      setOtp('')
      setOtpSent(true)
      setCooldown(60)

      setNotice('인증번호가 발송되었습니다. 이메일을 확인해 주세요.')
    } catch (cause) {
      setOtpError(authErrorMessage(cause))
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  // 인증번호 검증
  const verifyCode = async () => {
    if (submitting.current || verified) return

    submitting.current = true
    setBusy(true)
    setOtpError('')
    setNotice('')

    try {
      if (email.trim().toLowerCase() !== sentEmail) {
        throw new Error('인증번호를 다시 발송해 주세요.')
      }

      await verifySignupOtp(sentEmail, otp)

      setVerified(true)
      setNotice('이메일 인증이 완료되었습니다.')
      setOtp('')
    } catch (cause) {
      setOtpError(authErrorMessage(cause))
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  // 회원가입 최종 완료
  const submit = async () => {
    if (submitting.current) return

    submitting.current = true
    setBusy(true)
    setError('')

    try {
      validateSignup(nickname, email, password, confirmation)

      if (!consents.slice(0, 3).every(Boolean)) {
        throw new Error('필수 약관에 모두 동의해 주세요.')
      }

      if (demo) {
        await register(nickname, email, password, gender)
        router.replace('/(tabs)')
        return
      }

      if (!verified) {
        throw new Error('이메일 인증을 먼저 완료해 주세요.')
      }

      await completeEmailSignup(nickname, password, gender, {
        terms: consents[0],
        privacy: consents[1],
        location: consents[2],
      })

      setPassword('')
      setConfirmation('')

      retryProfile()
    } catch (cause) {
      setError(authErrorMessage(cause))
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  const goToLogin = async () => {
    if (busy) return

    try {
      if (supabase) {
        await logout()
      }

      router.replace('/login')
    } catch (cause) {
      setError(authErrorMessage(cause))
    }
  }

  return (
    <AuthLayout
      title="회원가입"
      subtitle="이메일 인증 후 닉네임과 비밀번호를 입력해 주세요."
      compact
      footer={
        <>
          <AppButton
            label={busy ? '처리 중…' : '회원가입 완료'}
            onPress={submit}
            disabled={
              busy ||
              !configured ||
              (!demo && !verified) ||
              !consents.slice(0, 3).every(Boolean)
            }
          />

          <AppButton
            label="로그인 화면으로"
            onPress={goToLogin}
            disabled={busy}
            variant="ghost"
          />
        </>
      }
    >
      {/* 이메일 인증 */}
      <View style={styles.group}>
        <View style={styles.inputRow}>
          <View style={styles.inputArea}>
            <TextField
              label="이메일"
              value={email}
              onChangeText={changeEmail}
              placeholder="이메일 주소"
              keyboardType="email-address"
            />
          </View>

          {!demo && (
            <Pressable
              onPress={sendCode}
              disabled={busy || verified || cooldown > 0 || !configured}
              style={[
                styles.smallButton,
                (busy || verified || cooldown > 0) && styles.disabledButton,
              ]}
            >
              <Text style={styles.buttonText}>
                {verified
                  ? '인증 완료'
                  : cooldown > 0
                    ? `${cooldown}초`
                    : otpSent
                      ? '재발송'
                      : '인증번호 발송'}
              </Text>
            </Pressable>
          )}
        </View>

        {otpSent && !verified && (
          <View style={styles.inputRow}>
            <View style={styles.inputArea}>
              <TextField
                label="인증번호"
                value={otp}
                onChangeText={(value) =>
                  setOtp(value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="6자리 인증번호"
                keyboardType="number-pad"
              />
            </View>

            <Pressable
              onPress={verifyCode}
              disabled={busy || otp.length !== 6}
              style={[
                styles.smallButton,
                (busy || otp.length !== 6) && styles.disabledButton,
              ]}
            >
              <Text style={styles.buttonText}>인증하기</Text>
            </Pressable>
          </View>
        )}

        {notice ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>
              {verified ? '✓ ' : ''}
              {notice}
            </Text>
          </View>
        ) : null}

        {otpError ? <Text style={styles.errorText}>{otpError}</Text> : null}
      </View>

      {/* 회원 정보 */}
      <TextField
        label="닉네임"
        value={nickname}
        onChangeText={setNickname}
        placeholder="닉네임 입력"
      />

      <TextField
        label="비밀번호"
        value={password}
        onChangeText={setPassword}
        placeholder="8자 이상, 영문·숫자·특수문자 조합"
        secureTextEntry
      />

      <TextField
        label="비밀번호 확인"
        value={confirmation}
        onChangeText={setConfirmation}
        placeholder="비밀번호를 다시 입력해 주세요"
        secureTextEntry
      />

      {confirmation.length > 0 && (
        <Text
          style={
            password === confirmation ? styles.successText : styles.errorText
          }
        >
          {password === confirmation
            ? '✓ 비밀번호가 일치합니다.'
            : '비밀번호가 일치하지 않습니다.'}
        </Text>
      )}

      {/* 성별 선택 */}
      <View style={styles.group}>
        <Text style={styles.heading}>성별 선택</Text>

        <Text style={styles.hint}>
          안전한 동성 매칭을 위해 사용하며, 미선택 시 성별 제한 방에 참여할 수
          없어요.
        </Text>

        <View style={styles.row}>
          {(['FEMALE', 'MALE', 'UNSPECIFIED'] as const).map((item) => (
            <Pressable
              key={item}
              accessibilityRole="radio"
              accessibilityState={{
                selected: gender === item,
              }}
              onPress={() => setGender(item)}
              style={styles.genderChoice}
            >
              <View style={[styles.radioOuter, gender === item && styles.radioOuterSelected]}>
                {gender === item ? <View style={styles.radioInner} /> : null}
              </View>
              <Text style={styles.choice}>
                {item === 'FEMALE'
                  ? '여성'
                  : item === 'MALE'
                    ? '남성'
                    : '선택 안 함'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* 약관 동의 */}
      <View style={styles.group}>
        <Text style={styles.heading}>약관 동의</Text>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: consents.every(Boolean) }}
          style={styles.consentAll}
          onPress={() =>
            setConsents(
              consents.every(Boolean)
                ? [false, false, false, false]
                : [true, true, true, true],
            )
          }
        >
          <View style={[styles.checkbox, consents.every(Boolean) && styles.checkboxSelected]}>
            {consents.every(Boolean) ? <Text style={styles.checkboxMark}>✓</Text> : null}
          </View>
          <Text style={styles.heading}>전체 동의</Text>
        </Pressable>

        {[
          '이용약관 동의 (필수)',
          '개인정보 수집·이용 동의 (필수)',
          '위치정보 이용약관 동의 (필수)',
          '마케팅 수신 동의 (선택)',
        ].map((label, index) => (
          <Pressable
            key={label}
            accessibilityRole="checkbox"
            accessibilityState={{
              checked: consents[index],
            }}
            style={styles.consentRow}
            onPress={() =>
              setConsents((old) =>
                old.map((value, i) => (i === index ? !value : value)),
              )
            }
          >
            <View style={[styles.checkbox, consents[index] && styles.checkboxSelected]}>
              {consents[index] ? <Text style={styles.checkboxMark}>✓</Text> : null}
            </View>
            <Text style={styles.choice}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {!configured && <ErrorNotice message={authSetupMessage} />}

      {error ? <ErrorNotice message={error} /> : null}
    </AuthLayout>
  )
}

const styles = StyleSheet.create({
  group: {
    gap: 12,
  },
  heading: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  hint: {
    color: colors.muted,
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  genderChoice: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 5,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#90958A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: colors.greenDark,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.greenDark,
  },
  consentAll: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  consentRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#90958A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: colors.greenDark,
    backgroundColor: colors.greenDark,
  },
  checkboxMark: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
  },
  choice: {
    color: colors.ink,
    fontSize: 13,
    paddingVertical: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  inputArea: {
    flex: 1,
  },
  smallButton: {
    backgroundColor: '#8DBD99',
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#243D29',
    fontSize: 12,
    fontWeight: '800',
  },
  successBox: {
    backgroundColor: '#E5F0E4',
    padding: 12,
    borderRadius: 10,
  },
  successText: {
    color: '#397C45',
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    color: '#C0392B',
    fontSize: 12,
    fontWeight: '600',
  },
})
