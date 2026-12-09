import type { ReactNode } from 'react'
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { colors } from '../theme'
import { Page, Reveal } from './ui'
import { TaxiDoodle } from './TaxiDoodle'

const steps = [
  { number: '01', title: '방 찾기', detail: '출발지와 목적지를 맞춰요' },
  { number: '02', title: '출발 준비', detail: '함께 탈 사람을 확인해요' },
  { number: '03', title: '요금 확인', detail: '탑승 후 분담액을 살펴봐요' },
]

type AuthLayoutProps = {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
  compact?: boolean
  disclaimer?: string
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  compact = false,
  disclaimer,
}: AuthLayoutProps) {
  const { width } = useWindowDimensions()
  const desktop = Platform.OS === 'web' && width >= 900
  const mobileActions = (
    <View style={styles.actions}>
      {footer}
    </View>
  )

  return (
    <Page wide hideHeading title={title} footer={desktop ? undefined : mobileActions}>
      <View style={[styles.layout, desktop && styles.layoutDesktop]}>
        <View style={[styles.story, !desktop && styles.storyMobile, desktop && styles.storyDesktop, compact && !desktop && styles.storyCompactMobile]}>
          <View style={[styles.storyLead, !desktop && styles.storyLeadMobile]}>
            <View style={styles.storyText}>
            <Text style={styles.kicker}>우르르타 · 택시 동승</Text>
            <Text style={[styles.storyTitle, !desktop && styles.storyTitleMobile, desktop && styles.storyTitleDesktop]}>
              같은 방향이면,{ '\n' }같이 타요.
            </Text>
            <Text style={[styles.storyCopy, !desktop && styles.storyCopyMobile]}>
              출발지와 목적지가 맞는 사람을 만나고, 탑승 뒤 분담 내역을 확인해요.
            </Text>
            </View>
            {!desktop ? (
              <Reveal delay={120} style={styles.mobileIllustration}>
                <TaxiDoodle compact style={styles.mobileMascot} />
              </Reveal>
            ) : null}
          </View>

          <View style={[styles.steps, desktop && styles.stepsDesktop]}>
            {steps.map((step, index) => (
              <Reveal
                key={step.number}
                delay={70 + index * 65}
                style={[styles.step, desktop && styles.stepDesktop, !desktop && styles.stepMobile]}
              >
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{step.number}</Text>
                </View>
                <View style={styles.stepCopy}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  {desktop ? <Text style={styles.stepDetail}>{step.detail}</Text> : null}
                </View>
              </Reveal>
            ))}
          </View>

          {desktop ? <Reveal delay={145} style={styles.illustration}><TaxiDoodle compact /></Reveal> : null}
        </View>

        <Reveal delay={85} style={[styles.formColumn, desktop && styles.formColumnDesktop]}>
          <View style={styles.formHeading}>
            <Text style={styles.formTitle}>{title}</Text>
            <Text style={styles.formSubtitle}>{subtitle}</Text>
          </View>
          <View style={[styles.formPanel, compact && styles.formPanelCompact]}>
            {children}
            {desktop ? <View style={styles.panelActions}>{footer}</View> : null}
          </View>
        </Reveal>
      </View>

      {disclaimer ? (
        <Reveal delay={180} style={styles.disclaimer}>
          <View style={styles.disclaimerMark} />
          <Text style={styles.disclaimerText}>{disclaimer}</Text>
        </Reveal>
      ) : null}
      {!desktop ? <View style={styles.mobileFooterSpace} /> : null}
    </Page>
  )
}

const styles = StyleSheet.create({
  layout: { gap: 16 },
  layoutDesktop: { flexDirection: 'row', alignItems: 'stretch', gap: 20 },
  story: {
    backgroundColor: colors.greenPale,
    borderRadius: 22,
    padding: 22,
    gap: 18,
    overflow: 'hidden',
  },
  storyDesktop: { flex: 1, minHeight: 500, padding: 30, justifyContent: 'space-between' },
  storyMobile: { padding: 16, gap: 12 },
  storyCompactMobile: { padding: 14, gap: 10 },
  storyLead: { gap: 12 },
  storyLeadMobile: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  storyText: { flex: 1, minWidth: 0 },
  kicker: { color: colors.green, fontSize: 12, fontWeight: '800', letterSpacing: 0.2 },
  storyTitle: { color: colors.ink, fontSize: 30, fontWeight: '900', lineHeight: 38, letterSpacing: -1.4, marginTop: 11 },
  storyTitleMobile: { fontSize: 24, lineHeight: 29, letterSpacing: -1.1, marginTop: 5 },
  storyTitleDesktop: { fontSize: 43, lineHeight: 53, letterSpacing: -2.2, marginTop: 14 },
  storyCopy: { color: colors.muted, fontSize: 14, lineHeight: 22, marginTop: 9, maxWidth: 440 },
  storyCopyMobile: { fontSize: 11, lineHeight: 16, marginTop: 5 },
  steps: { flexDirection: 'row', gap: 8 },
  stepsDesktop: { gap: 12, marginTop: 8 },
  step: { flex: 1, minWidth: 0, gap: 6 },
  stepDesktop: { gap: 8 },
  stepMobile: { gap: 4 },
  stepNumber: { width: 27, height: 27, borderRadius: 14, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { color: colors.greenDark, fontSize: 10, fontWeight: '900' },
  stepCopy: { gap: 2 },
  stepTitle: { color: colors.ink, fontSize: 11, fontWeight: '800' },
  mobileIllustration: { width: '29%', maxWidth: 160, minWidth: 86, height: 94, justifyContent: 'center' },
  mobileMascot: { width: '100%', height: 94 },
  stepDetail: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  illustration: { alignSelf: 'center', width: '78%', maxWidth: 390, height: 132 },
  formColumn: { gap: 13 },
  formColumnDesktop: { flex: 0.92, maxWidth: 500, justifyContent: 'center' },
  formHeading: { gap: 4, paddingHorizontal: 2 },
  formTitle: { color: colors.ink, fontSize: 24, fontWeight: '900', letterSpacing: -0.9 },
  formSubtitle: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  formPanel: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 20, gap: 16 },
  formPanelCompact: { padding: 22, gap: 18 },
  actions: { width: '100%', gap: 9 },
  panelActions: { gap: 9, marginTop: 3 },
  mobileFooterSpace: { height: 112 },
  disclaimer: { flexDirection: 'row', alignItems: 'center', gap: 9, alignSelf: 'center', maxWidth: 640, marginTop: 5, paddingHorizontal: 4 },
  disclaimerMark: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.lime },
  disclaimerText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 18 },
})
