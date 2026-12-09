import { router, usePathname } from 'expo-router'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useApp } from '../state/AppContext'
import { colors } from '../theme'

export function SiteHeader({ desktop }: { desktop: boolean }) {
  const { isAuthenticated, user } = useApp()
  const pathname = usePathname()
  const showAccountLink = pathname !== '/login' && pathname !== '/signup'

  const nav = [
    {
      label: '서비스 소개',
      path: '/about' as const,
      active: pathname === '/about',
    },
    {
      label: '방 찾기',
      path: '/(tabs)/rooms' as const,
      active: pathname === '/rooms',
    },
    {
      label: '방 만들기',
      path: '/room/new' as const,
      active: pathname === '/room/new',
    },
    {
      label: '지갑',
      path: '/(tabs)/wallet' as const,
      active: pathname === '/wallet',
    },
  ]

  return (
    <View style={[styles.header, !desktop && styles.mobile]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="우르르타 홈"
        onPress={() => router.push('/')}
      >
        <Image
          source={require('../../assets/ururuta-header-logo.png')}
          style={[styles.logoImage, !desktop && styles.logoImageMobile]}
          resizeMode="contain"
        />
      </Pressable>
      {desktop ? (
        <View style={styles.links}>
          {nav.map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="link"
              onPress={() =>
                router.push(
                  item.path === '/about'
                    ? '/about'
                    : isAuthenticated
                      ? item.path
                      : '/login',
                )
              }
              style={({ pressed }) => [styles.link, item.active && styles.linkActive, pressed && styles.navPressed]}
            >
              <Text style={[styles.linkText, item.active && styles.active]}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {showAccountLink ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push(isAuthenticated ? '/(tabs)/my' : '/login')}
          style={[styles.account, !isAuthenticated && styles.login]}
        >
          {isAuthenticated ? (
            <View style={styles.face}>
              <Text style={styles.faceText}>{user?.nickname?.slice(0, 1) ?? '나'}</Text>
            </View>
          ) : null}
          <Text style={styles.accountText}>
            {isAuthenticated
              ? `${user?.nickname ?? '나'}의 마이페이지`
              : '로그인'}
            {desktop && isAuthenticated ? '  ↗' : ''}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
const styles = StyleSheet.create({
  header: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    minHeight: 105,
    paddingHorizontal: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 18,
  },
  mobile: { minHeight: 76, paddingHorizontal: 22 },
  logoImage: {
    width: 160,
    height: 64,
  },
  logoImageMobile: {
    width: 120,
    height: 50,
  },
  logo: {
    color: colors.ink,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -2,
    transform: [{ rotate: '-4deg' }],
  },
  dot: { color: colors.lime, fontSize: 38 },
  links: { flexDirection: 'row', gap: 8 },
  link: { paddingVertical: 11, paddingHorizontal: 14, borderRadius: 9 },
  linkActive: { backgroundColor: colors.greenPale },
  navPressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  linkText: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  active: { color: colors.greenDark },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  login: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: 25,
  },
  accountText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  face: {
    width: 32,
    height: 32,
    backgroundColor: colors.greenPale,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceText: { color: colors.greenDark, fontSize: 13, fontWeight: '800' },
})
