import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import {
  AppButton,
  Avatar,
  Card,
  ErrorNotice,
  Header,
  Page,
} from '../../components/ui'
import { useApp } from '../../state/AppContext'
import { ReceivedRideInvites } from '../../components/ReceivedRideInvites'
import { colors, money, shortDate } from '../../theme'
import { authErrorMessage } from '../../services/authService'
import { verificationLabel } from '../../services/profileService'
import {
  sendExistingUserOtp,
  verifyExistingUserOtp,
} from '../../services/emailVerificationService'

export default function MyPage() {
  const { data, user, logout, mode, profile, retryProfile } = useApp()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpBusy, setOtpBusy] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [otpNotice, setOtpNotice] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const otpSubmitting = useRef(false)

  const emailVerified =
    profile?.email_verified === true &&
    profile?.verification_status === 'VERIFIED' &&
    !profile?.demo_verification

  useEffect(() => {
    if (cooldown <= 0) return

    const timer = setTimeout(() => {
      setCooldown((previous) => previous - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [cooldown])

  const sendEmailCode = async () => {
    if (otpSubmitting.current || cooldown > 0) return

    otpSubmitting.current = true
    setOtpBusy(true)
    setOtpError('')
    setOtpNotice('')

    try {
      await sendExistingUserOtp()
      setOtpSent(true)
      setOtp('')
      setCooldown(60)
      setOtpNotice('이메일로 인증번호를 발송했습니다.')
    } catch (cause) {
      setOtpError(authErrorMessage(cause))
    } finally {
      otpSubmitting.current = false
      setOtpBusy(false)
    }
  }

  const verifyEmailCode = async () => {
    if (otpSubmitting.current) return

    if (!/^\d{6}$/.test(otp)) {
      setOtpError('6자리 인증번호를 입력해 주세요.')
      return
    }

    otpSubmitting.current = true
    setOtpBusy(true)
    setOtpError('')
    setOtpNotice('')

    try {
      await verifyExistingUserOtp(otp)

      setOtp('')
      setOtpSent(false)
      setOtpNotice('이메일 인증이 완료되었습니다.')

      retryProfile()
    } catch (cause) {
      setOtpError(authErrorMessage(cause))
    } finally {
      otpSubmitting.current = false
      setOtpBusy(false)
    }
  }
  const settlements = data.settlements.filter(
    (item) => item.userId === user?.id,
  )
  const signOut = async () => {
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      await logout()
      if (mode === 'mock') router.replace('/login')
    } catch (cause) {
      setError(authErrorMessage(cause))
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }
  return (
    <Page
      eyebrow="내 정보"
      title="마이페이지"
      subtitle="이용한 방과 정산 기록을 확인할 수 있어요."
    >
      {user ? (
        <Card style={styles.profile}>
          <Avatar user={user} size={58} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user.nickname}</Text>
            <Text style={styles.email}>{user.email}</Text>
          </View>
        </Card>
      ) : null}
      <Text style={styles.email}>
        {mode === 'mock'
          ? '로컬 시연 계정 · 본인 인증 미완료'
          : verificationLabel(profile)}
      </Text>
      {profile && profile.account_status !== 'ACTIVE' ? (
        <ErrorNotice message="이용이 제한된 계정입니다. 관리자에게 문의해 주세요." />
      ) : null}
      {mode === 'supabase' &&
        profile &&
        profile.account_status === 'ACTIVE' &&
        profile.verification_status !== 'REJECTED' && (
          <Card style={{ gap: 12 }}>
            <View style={styles.verificationHeader}>
              <Text style={styles.verificationTitle}>이메일 인증</Text>

              <Text
                style={{
                  color: emailVerified ? colors.green : '#B45309',
                  fontWeight: '700',
                  fontSize: 12,
                }}
              >
                {emailVerified ? '✓ 인증 완료' : '인증 미완료'}
              </Text>
            </View>

            {emailVerified ? (
              <Text style={styles.verificationSuccess}>
                이메일 인증이 완료된 계정입니다.
              </Text>
            ) : (
              <>
                <Text style={styles.email}>
                  안전한 서비스 이용을 위해 이메일 인증을 완료해 주세요.
                </Text>

                <AppButton
                  label={
                    cooldown > 0
                      ? `재발송까지 ${cooldown}초`
                      : otpSent
                        ? '인증번호 재발송'
                        : '이메일 인증하기'
                  }
                  onPress={sendEmailCode}
                  disabled={otpBusy || cooldown > 0 || busy}
                />

                {otpSent && (
                  <View style={styles.otpRow}>
                    <TextInput
                      value={otp}
                      onChangeText={(value) =>
                        setOtp(value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="6자리 인증번호"
                      placeholderTextColor={colors.muted}
                      keyboardType="number-pad"
                      maxLength={6}
                      editable={!otpBusy}
                      style={styles.otpInput}
                    />

                    <AppButton
                      label="인증하기"
                      onPress={verifyEmailCode}
                      disabled={otpBusy || otp.length !== 6 || busy}
                    />
                  </View>
                )}
              </>
            )}

            {otpNotice ? (
              <Text style={styles.verificationSuccess}>{otpNotice}</Text>
            ) : null}

            {otpError ? <ErrorNotice message={otpError} /> : null}
          </Card>
        )}
      <View style={styles.stats}>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>누적 이용</Text>
          <Text style={styles.statNumber}>
            {settlements.length}
            <Text style={styles.statUnit}> 회</Text>
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>정산 완료</Text>
          <Text style={styles.statNumber}>
            {settlements.length}
            <Text style={styles.statUnit}> 번</Text>
          </Text>
        </Card>
      </View>
      <Header title="이용 내역" />
      <Card style={{ paddingVertical: 3 }}>
        {settlements.length === 0 ? (
          <Text style={styles.emptyText}>아직 이용 내역이 없어요.</Text>
        ) : (
          settlements.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={() =>
                router.push({
                  pathname: '/history/[id]',
                  params: { id: item.id },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`택시 이용 내역 상세 보기, ${shortDate(item.createdAt)}`}
              style={({ pressed }) => [
                styles.history,
                index < settlements.length - 1 && styles.border,
                pressed && styles.pressed,
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.historyTitle}>
                  택시 동승 · 정산 완료
                </Text>
                <Text style={styles.historyDate}>
                  {shortDate(item.createdAt)} · {item.riderCount}명 탑승
                </Text>
              </View>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
              >
                <Text style={styles.historyAmount}>{money(item.share)}P</Text>
                <Text style={styles.chevron}>›</Text>
              </View>
            </Pressable>
          ))
        )}
      </Card>
      {mode === 'supabase' && user ? (
        <ReceivedRideInvites key={user.id} userId={user.id} />
      ) : null}
      <Header title="설정" />
      <Card style={{ paddingVertical: 5 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/settings')}
          style={styles.menu}
        >
          <Text style={styles.menuText}>회원 설정 · 개인정보 수정</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            Alert.alert('알림 설정', '현재 알림 기능은 사용할 수 없어요.')
          }
          style={({ pressed }) => [styles.menu, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.menuText}>알림 설정</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            Alert.alert(
              '서비스 안내',
              '택시 동승 방을 찾고 만들고, 탑승 뒤 분담 내역을 기록하는 서비스예요. 실제 택시비는 기사님께 직접 결제해요.',
            )
          }
          style={({ pressed }) => [styles.menu, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.menuText}>서비스 안내</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Card>
      {error ? <ErrorNotice message={error} /> : null}
      <AppButton
        label={busy ? '로그아웃 중…' : '로그아웃'}
        variant="ghost"
        onPress={signOut}
        disabled={busy}
      />
    </Page>
  )
}

const styles = StyleSheet.create({
  verificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  verificationTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },

  verificationSuccess: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '600',
  },

  otpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  otpInput: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontSize: 14,
  },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  name: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  email: { color: colors.muted, fontSize: 12, marginTop: 4 },
  stats: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1 },
  statLabel: { color: colors.muted, fontSize: 12 },
  statNumber: {
    color: colors.green,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 5,
  },
  statUnit: { fontSize: 14 },
  history: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  border: { borderBottomWidth: 1, borderBottomColor: colors.border },
  historyTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  historyDate: { color: colors.muted, fontSize: 10, marginTop: 4 },
  historyAmount: { color: colors.green, fontWeight: '800', fontSize: 13 },
  menu: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },
  menuText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  chevron: { color: colors.muted, fontSize: 24 },
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 13,
  },
  pressed: { opacity: 0.6 },
})
