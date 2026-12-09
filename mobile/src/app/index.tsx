import { Redirect } from 'expo-router'
import { useApp } from '../state/AppContext'

export default function Entry() {
  const { isAuthenticated, isLoading, mode, profile } = useApp()

  if (isLoading) return null

  if (!isAuthenticated) {
    return <Redirect href="/login" />
  }

  if (mode === 'supabase') {
    if (!profile) return null

    if (profile.signup_completed !== true) {
      return <Redirect href="/signup" />
    }
  }

  return <Redirect href="/(tabs)" />
}
