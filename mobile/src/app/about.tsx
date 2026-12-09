import { useEffect, useState } from 'react'
import {
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { SiteHeader } from '../components/SiteHeader'

const BG = '#F8F6EF'
const INK = '#181818'
const LIME = '#8CE52F'

const features = [
  {
    number: '01',
    title: '동승 찾기',
    description: '출발지와 도착지가 같은 방을 찾아 참여할 수 있어요.',
  },
  {
    number: '02',
    title: '출발 준비',
    description: '참여자가 준비를 마치면 탑승 인원을 확정해요.',
  },
  {
    number: '03',
    title: '요금 확인',
    description: '탑승 뒤 실제 요금과 각자 분담액을 확인해요.',
  },
]

function FeatureCard({ feature, mobile }: { feature: (typeof features)[number]; mobile: boolean }) {
  const [lift] = useState(() => new Animated.Value(0))
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const active = hovered || pressed

  useEffect(() => {
    const motion = Animated.spring(lift, {
      toValue: active ? 1 : 0,
      damping: 18,
      stiffness: 210,
      mass: 0.8,
      useNativeDriver: Platform.OS !== 'web',
    })
    motion.start()
    return () => motion.stop()
  }, [active, lift])

  return (
    <Pressable
      accessible={false}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={mobile ? styles.cardPressableMobile : styles.cardPressable}
    >
      <Animated.View
        style={[
          styles.card,
          active && styles.cardActive,
          {
            transform: [
              { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
              { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.012] }) },
            ],
          },
        ]}
      >
        <Text style={styles.stepNumber}>{feature.number}</Text>
        <Text style={styles.cardTitle}>{feature.title}</Text>
        <Text style={styles.cardDescription}>{feature.description}</Text>
      </Animated.View>
    </Pressable>
  )
}

export default function AboutPage() {
  const { width } = useWindowDimensions()
  const mobile = width < 768

  return (
    <View style={styles.page}>
      <SiteHeader desktop={!mobile} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={[styles.hero, mobile && styles.heroMobile]}>
          <View style={styles.heroText}>
            <Text style={styles.label}>서비스 소개</Text>

            <Text style={[styles.title, mobile && styles.mobileTitle]}>
              같은 방향이면,{'\n'}
              택시도 함께 타요
              <Text style={styles.lime}>.</Text>
            </Text>

            <Text style={styles.description}>
              같은 출발지와 도착지를 입력한 사람들과 동승 방을 만들거나 참여할 수 있어요.
              {'\n'}택시비는 기사님께 직접 내고, TEST 크레딧은 시연용 정산 기록에만 사용해요.
            </Text>

          </View>

          <View style={styles.heroVisual}>
            <Image
              source={require('../../assets/ghost-taxi.png')}
              style={styles.heroImage}
              resizeMode="contain"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>이용 순서</Text>
          <Text style={styles.sectionTitle}>
            방을 찾고, 준비하고, 요금을 나눠요.
          </Text>

          <View style={[styles.cards, mobile && styles.mobileCards]}>
            {features.map((feature) => <FeatureCard key={feature.title} feature={feature} mobile={mobile} />)}
          </View>
        </View>

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: BG,
  },
  content: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingBottom: 48,
  },
  hero: {
    paddingTop: 62,
    paddingBottom: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 30,
  },
  heroMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingTop: 38,
    paddingBottom: 42,
  },

  heroText: {
    flex: 1.1,
    alignItems: 'flex-start',
  },

  heroVisual: {
    flex: 0.9,
    width: '100%',
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroImage: {
    width: '100%',
    height: 420,
  },
  label: {
    color: '#70A83F',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 2,
    marginBottom: 24,
  },
  title: {
    color: INK,
    fontWeight: '900',
    fontSize: 52,
    lineHeight: 70,
    letterSpacing: -2,
  },
  mobileTitle: {
    fontSize: 32,
    lineHeight: 45,
  },
  lime: {
    color: LIME,
  },
  description: {
    marginTop: 26,
    marginBottom: 32,
    color: '#666666',
    fontSize: 16,
    lineHeight: 28,
  },
  section: {
    marginBottom: 18,
  },
  sectionTitle: {
    color: INK,
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 30,
  },
  cards: {
    flexDirection: 'row',
    gap: 16,
  },
  mobileCards: {
    flexDirection: 'column',
  },
  cardPressable: {
    flex: 1,
  },
  cardPressableMobile: {
    width: '100%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 28,
    minHeight: 190,
    borderWidth: 1,
    borderColor: '#E9EAE4',
  },
  cardActive: {
    borderColor: '#C9D8C2',
    shadowColor: '#293326',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.13,
    shadowRadius: 14,
    elevation: 4,
  },
  stepNumber: {
    color: '#3C4934',
    backgroundColor: '#E9EEE5',
    fontSize: 12,
    fontWeight: '800',
    width: 34,
    height: 34,
    lineHeight: 34,
    textAlign: 'center',
    borderRadius: 17,
    overflow: 'hidden',
    marginBottom: 20,
  },
  cardTitle: {
    color: INK,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  cardDescription: {
    color: '#777777',
    fontSize: 14,
    lineHeight: 23,
  },
})
