import { supabase } from './supabaseClient'

function getClient() {
  if (!supabase) {
    throw new Error('Supabase 연결을 확인해 주세요.')
  }

  return supabase
}

export async function sendSignupOtp(email: string) {
  const client = getClient()
  const normalizedEmail = email.trim().toLowerCase()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('올바른 이메일 주소를 입력해 주세요.')
  }

  const { error } = await client.auth.signInWithOtp({
    email: normalizedEmail,
    options: {
      shouldCreateUser: true,
      data: {
        signup_flow: 'email_otp',
      },
    },
  })

  if (error) throw error
}

export async function verifySignupOtp(email: string, token: string) {
  const client = getClient()

  if (!/^\d{6}$/.test(token.trim())) {
    throw new Error('6자리 인증번호를 입력해 주세요.')
  }

  const { data, error } = await client.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: token.trim(),
    type: 'email',
  })

  if (error) throw error

  if (!data.user || !data.session) {
    throw new Error('이메일 인증에 실패했습니다.')
  }

  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('signup_completed, account_status')
    .eq('id', data.user.id)
    .single()

  if (
    profileError ||
    !profile ||
    profile.signup_completed !== false ||
    profile.account_status !== 'ACTIVE'
  ) {
    await client.auth.signOut({ scope: 'local' })

    throw new Error(
      '회원가입을 진행할 수 없는 계정입니다. 기존 회원이라면 로그인해 주세요.',
    )
  }

  return data.user
}

export async function completeEmailSignup(
  nickname: string,
  password: string,
  gender: 'FEMALE' | 'MALE' | 'UNSPECIFIED',
  consents: {
    terms: boolean
    privacy: boolean
    location: boolean
  },
) {
  const client = getClient()

  const {
    data: { user },
    error: userError,
  } = await client.auth.getUser()

  if (userError) throw userError

  if (!user || !user.email_confirmed_at) {
    throw new Error('이메일 인증을 먼저 완료해 주세요.')
  }

  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('signup_completed, account_status')
    .eq('id', user.id)
    .single()

  if (profileError) throw profileError

  if (
    profile.signup_completed !== false ||
    profile.account_status !== 'ACTIVE'
  ) {
    throw new Error('회원가입을 진행할 수 없는 계정입니다.')
  }

  if (!consents.terms || !consents.privacy || !consents.location) {
    throw new Error('필수 약관에 동의해 주세요.')
  }

  if (
    password.length < 8 ||
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw new Error(
      '비밀번호는 8자 이상이며 영문, 숫자, 특수문자를 포함해야 합니다.',
    )
  }

  const { error: passwordError } = await client.auth.updateUser({
    password,
  })

  if (passwordError) throw passwordError

  const { error: completeError } = await client.rpc(
    'complete_my_email_signup',
    {
      p_nickname: nickname.trim(),
      p_gender: gender,
      p_terms: consents.terms,
      p_privacy: consents.privacy,
      p_location: consents.location,
    },
  )

  if (completeError) throw completeError
}

// 기존 회원 인증번호 발송
export async function sendExistingUserOtp() {
  const client = getClient()

  const { data, error: userError } = await client.auth.getUser()

  if (userError) throw userError

  if (!data.user?.email) {
    throw new Error('로그인 정보를 확인해 주세요.')
  }

  const { error } = await client.auth.signInWithOtp({
    email: data.user.email,
    options: {
      shouldCreateUser: false,
    },
  })

  if (error) throw error
}

// 기존 회원 인증번호 확인
export async function verifyExistingUserOtp(token: string) {
  const client = getClient()

  if (!/^\d{6}$/.test(token.trim())) {
    throw new Error('6자리 인증번호를 입력해 주세요.')
  }

  const { data: current, error: userError } = await client.auth.getUser()

  if (userError) throw userError

  if (!current.user?.email) {
    throw new Error('로그인이 필요합니다.')
  }

  const userId = current.user.id

  const { data, error } = await client.auth.verifyOtp({
    email: current.user.email,
    token: token.trim(),
    type: 'email',
  })

  if (error) throw error

  if (!data.session || data.user?.id !== userId) {
    await client.auth.signOut({ scope: 'local' })
    throw new Error('계정 인증 정보가 일치하지 않습니다.')
  }

  const { error: verifyError } = await client.rpc('verify_my_email')

  if (verifyError) throw verifyError
}
