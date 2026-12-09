import React, { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type KeyboardTypeOptions, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors, money, shortDate } from '../theme';
import { calculateReserveAmount } from '../services/creditPolicy';
import type { Room, User } from '../types';
import { SiteHeader } from './SiteHeader';

export function Page({ title, subtitle, children, footer, back = false, eyebrow, wide = false, hideHeading = false }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode; back?: boolean; eyebrow?: string; wide?: boolean; hideHeading?: boolean }) {
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 850;
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
    <StatusBar style="dark" />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <SiteHeader desktop={desktop} />
      <View style={[styles.pageInner, { maxWidth: wide ? 1200 : 780 }, desktop && styles.pageDesktop]}>
        {back ? <Pressable accessibilityRole="button" accessibilityLabel="뒤로 가기" onPress={goBack} style={styles.backLink}><Text style={styles.backLinkText}>‹  뒤로 가기</Text></Pressable> : null}
        {!hideHeading ? <>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={[styles.title, desktop && styles.desktopTitle]}>{title}<Text style={styles.titleDot}>.</Text></Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </> : null}
        <View style={[styles.body, hideHeading && { marginTop: 0 }]}>{children}</View>
        {footer && desktop ? <View style={styles.desktopFooter}>{footer}</View> : null}
        {desktop ? <View style={styles.siteFooter}><Text style={styles.footerBrand}>우르르타</Text><Text style={styles.footerCopy}>택시 동승 방을 찾고 함께 이동해요.</Text></View> : null}
      </View>
    </ScrollView>
    {footer && !desktop ? <View style={styles.footer}>{footer}</View> : null}
  </SafeAreaView>;
}

export function Reveal({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const entrance = Animated.timing(progress, {
      toValue: 1,
      duration: 320,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    entrance.start();
    return () => entrance.stop();
  }, [delay, progress]);

  return <Animated.View style={[style, {
    opacity: progress,
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
  }]}>{children}</Animated.View>;
}

export function AppButton({ label, onPress, variant = 'primary', disabled = false, style }: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'orange'; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, styles[`button_${variant}`], disabled && styles.buttonDisabled, pressed && styles.pressed, style]}><Text style={[styles.buttonText, variant === 'secondary' && styles.buttonTextSecondary, variant === 'ghost' && styles.buttonTextGhost, variant === 'orange' && { color: colors.ink }]}>{label}</Text></Pressable>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Header({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{title}</Text>{action && onAction ? <Pressable onPress={onAction} style={({ pressed }) => pressed ? styles.pressed : null}><Text style={styles.sectionAction}>{action}  ›</Text></Pressable> : null}</View>;
}

export function Avatar({ user, size = 40 }: { user: User; size?: number }) {
  return <View style={[styles.avatar, { backgroundColor: user.color, width: size, height: size, borderRadius: size / 2 }]}><Text style={[styles.avatarText, { fontSize: size * 0.36 }]}>{user.nickname.slice(0, 1)}</Text></View>;
}

export function PointBadge({ amount, light = false }: { amount: number; light?: boolean }) {
  return <View style={[styles.pointBadge, light && styles.pointBadgeLight]}><Text style={[styles.pointBadgeText, light && styles.pointBadgeTextLight]}>● {money(amount)}P</Text></View>;
}

export function TextField({ label, value, onChangeText, placeholder, keyboardType, secureTextEntry, hint, multiline }: { label: string; value: string; onChangeText: (text: string) => void; placeholder: string; keyboardType?: KeyboardTypeOptions; secureTextEntry?: boolean; hint?: string; multiline?: boolean }) {
  return <View style={styles.field}><Text style={styles.fieldLabel}>{label}</Text><TextInput style={[styles.input, multiline && styles.multiline]} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9BA89C" keyboardType={keyboardType} secureTextEntry={secureTextEntry} multiline={multiline} autoCapitalize="none" />{hint ? <Text style={styles.hint}>{hint}</Text> : null}</View>;
}

export function RoomCard({ room, onPress }: { room: Room; onPress: () => void }) {
  const deposit = calculateReserveAmount(room.estimatedFare, room.maxMembers);
  const known = !room.dbStatus || room.memberCountKnown;
  const memberCount = known ? room.members.length : null;
  const statusLabel = room.status === 'recruiting' ? '모집 중' : room.status === 'confirmed' ? '출발 확정' : room.status === 'settled' ? '정산 완료' : '진행 중';
  return <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.card, styles.roomCard, pressed && styles.pressed]}>
    <View style={styles.roomTop}>
      <View style={styles.roomStatus}><View style={[styles.statusDot, room.status === 'confirmed' && styles.statusDotConfirmed, room.status === 'settled' && styles.statusDotSettled]} /><Text style={[styles.statusText, room.status === 'confirmed' && styles.statusTextConfirmed, room.status === 'settled' && styles.statusTextSettled]}>{statusLabel}</Text></View>
      <View style={styles.roomTimeRow}><Text style={styles.roomTime}>{shortDate(room.departureAt)}</Text><Text style={styles.cardArrow}>›</Text></View>
    </View>
    <View style={styles.routeBlock}>
      <View style={styles.routeRail}><View style={styles.routePointStart} /><View style={styles.routeRailLine} /><View style={styles.routePointEnd} /></View>
      <View style={styles.routeStops}>
        <View style={styles.routeStop}><Text style={styles.stopLabel}>출발</Text><Text numberOfLines={1} style={[styles.roomRoute, styles.routeStartText]}>{room.departure}</Text></View>
        <View style={styles.routeStop}><Text style={styles.stopLabel}>도착</Text><Text numberOfLines={1} style={[styles.roomRoute, styles.routeEndText]}>{room.destination}</Text></View>
      </View>
    </View>
    <View style={styles.roomBottom}>
      <View style={styles.seatSummary}>
        <View style={styles.seatTrack}>{Array.from({ length: room.maxMembers }, (_, index) => <View key={index} style={[styles.seatSegment, known && index < (memberCount ?? 0) && styles.seatSegmentFilled]} />)}</View>
        <Text style={styles.roomMeta}>{memberCount === null ? `인원 확인 중 · 최대 ${room.maxMembers}명` : `${memberCount} / ${room.maxMembers}명`}</Text>
      </View>
      <View style={styles.depositSummary}><Text style={styles.depositLabel}>{room.dbStatus ? '1인 예치 예상' : '1인 예치'}</Text><Text style={styles.roomDeposit}>{money(deposit)}P</Text></View>
    </View>
  </Pressable>;
}

export function EmptyState({ title, message, action, onAction }: { title: string; message: string; action?: string; onAction?: () => void }) {
  return <Card style={styles.empty}><View style={styles.emptyIcon}><View style={styles.emptySearchLens} /><View style={styles.emptySearchHandle} /></View><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyMessage}>{message}</Text>{action && onAction ? <AppButton label={action} onPress={onAction} variant="secondary" style={{ marginTop: 18 }} /> : null}</Card>;
}

export function ErrorNotice({ message }: { message: string }) {
  return <View style={styles.errorNotice}><Text style={styles.errorText}>{message}</Text></View>;
}

export function MapPreview({ departure, destination }: { departure: string; destination: string }) {
  return <View style={styles.map}><View style={styles.mapRoadOne} /><View style={styles.mapRoadTwo} /><View style={styles.mapPark} /><View style={[styles.mapPin, { left: '17%', top: '61%' }]}><Text style={styles.mapPinText}>A</Text></View><View style={[styles.mapPin, { right: '17%', top: '22%', backgroundColor: colors.orange }]}><Text style={styles.mapPinText}>B</Text></View><View style={styles.mapCaption}><Text style={styles.mapCaptionText}>{departure}  · · ·  {destination}</Text></View><View style={styles.mapLabel}><Text style={styles.mapLabelText}>경로 미리보기</Text></View></View>;
}

export function InfoRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <View style={styles.infoRow}><Text style={styles.infoLabel}>{label}</Text><Text style={[styles.infoValue, strong && styles.infoStrong]}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream }, pageContent: { flexGrow: 1, paddingBottom: 24 },
  pageInner: { width: '100%', alignSelf: 'center', paddingHorizontal: 22, paddingTop: 18 },
  pageDesktop: { paddingHorizontal: 28, paddingTop: 30 }, desktopTitle: { fontSize: 42, lineHeight: 52, letterSpacing: -2 },
  titleDot: { color: colors.lime },
  backLink: { alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 16 }, backLinkText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  desktopFooter: { marginTop: 24, gap: 10 }, siteFooter: { marginTop: 65, paddingVertical: 25, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', justifyContent: 'space-between' },
  footerBrand: { color: colors.ink, fontSize: 15, fontWeight: '900' }, footerCopy: { color: colors.muted, fontSize: 12 },
  topLine: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, marginBottom: 26 }, brandMark: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }, brandMarkText: { color: 'white', fontSize: 20, fontWeight: '800', marginTop: -2 }, brandName: { color: colors.greenDark, fontSize: 18, fontWeight: '800', letterSpacing: -0.7 }, back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.greenPale }, backText: { color: colors.greenDark, fontSize: 30, lineHeight: 31, marginTop: -4 },
  eyebrow: { color: colors.green, fontSize: 12, fontWeight: '800', letterSpacing: 1.8, marginBottom: 8 }, title: { color: colors.ink, fontSize: 29, fontWeight: '800', lineHeight: 38, letterSpacing: -1.3 }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 22, marginTop: 7 }, body: { marginTop: 26, gap: 16, flex: 1 },
  footer: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 18, backgroundColor: colors.cream, borderTopWidth: 1, borderTopColor: colors.border, gap: 9 },
  button: { minHeight: 50, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }, button_primary: { backgroundColor: colors.greenDark }, button_secondary: { backgroundColor: colors.greenPale }, button_ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#73766E' }, button_orange: { backgroundColor: colors.orangePale }, buttonDisabled: { opacity: 0.45 }, buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: -0.3 }, buttonTextSecondary: { color: colors.greenDark }, buttonTextGhost: { color: colors.ink }, pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  card: { backgroundColor: colors.paper, borderRadius: 14, padding: 22, borderWidth: 1, borderColor: colors.border },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5, marginBottom: 2 }, sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.6 }, sectionAction: { color: colors.green, fontSize: 13, fontWeight: '700' },
  avatar: { alignItems: 'center', justifyContent: 'center' }, avatarText: { color: colors.ink, fontWeight: '800' }, pointBadge: { backgroundColor: colors.greenPale, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 100, alignSelf: 'flex-start' }, pointBadgeLight: { backgroundColor: 'rgba(255,255,255,0.18)' }, pointBadgeText: { color: colors.greenDark, fontSize: 13, fontWeight: '800' }, pointBadgeTextLight: { color: '#FFFFFF' },
  field: { gap: 8 }, fieldLabel: { color: colors.ink, fontSize: 14, fontWeight: '800' }, input: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, minHeight: 54, borderRadius: 16, paddingHorizontal: 16, color: colors.ink, fontSize: 16 }, multiline: { minHeight: 100, textAlignVertical: 'top', paddingTop: 15 }, hint: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  roomCard: { gap: 13, borderRadius: 12, padding: 18 }, roomTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, roomStatus: { flexDirection: 'row', alignItems: 'center', gap: 7 }, statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green }, statusDotConfirmed: { backgroundColor: colors.routeEnd }, statusDotSettled: { backgroundColor: colors.muted }, statusText: { color: colors.greenDark, fontSize: 12, fontWeight: '700' }, statusTextConfirmed: { color: colors.routeEnd }, statusTextSettled: { color: colors.muted }, roomTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, roomTime: { color: colors.muted, fontSize: 12, fontWeight: '600' }, cardArrow: { color: colors.muted, fontSize: 20, lineHeight: 21 }, routeBlock: { flexDirection: 'row', alignItems: 'stretch', gap: 12, paddingVertical: 3 }, routeRail: { width: 12, alignItems: 'center', paddingVertical: 5 }, routePointStart: { width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: colors.routeStart, backgroundColor: colors.paper }, routeRailLine: { width: 1, flex: 1, minHeight: 16, backgroundColor: colors.border }, routePointEnd: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.routeEnd }, routeStops: { flex: 1, gap: 11, minWidth: 0 }, routeStop: { minHeight: 31, flexDirection: 'row', alignItems: 'center', gap: 10 }, stopLabel: { width: 28, color: colors.muted, fontSize: 11, fontWeight: '600' }, roomRoute: { flex: 1, color: colors.ink, fontSize: 16, fontWeight: '700', letterSpacing: -0.4 }, routeStartText: { color: colors.routeStart }, routeEndText: { color: colors.routeEnd }, roomBottom: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, alignItems: 'flex-end', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 11 }, seatSummary: { gap: 7, minWidth: 0 }, seatTrack: { flexDirection: 'row', gap: 4, maxWidth: 86 }, seatSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#E4E5DF' }, seatSegmentFilled: { backgroundColor: colors.green }, roomMeta: { color: colors.muted, fontSize: 11 }, depositSummary: { alignItems: 'flex-end', gap: 3 }, depositLabel: { color: colors.muted, fontSize: 10 }, roomDeposit: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: 33, paddingHorizontal: 26 }, emptyIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.greenPale, alignItems: 'center', justifyContent: 'center', marginBottom: 16, position: 'relative' }, emptySearchLens: { width: 16, height: 16, borderRadius: 9, borderWidth: 2, borderColor: colors.routeStart, position: 'absolute', top: 13, left: 13 }, emptySearchHandle: { width: 9, height: 2, borderRadius: 1, backgroundColor: colors.routeStart, position: 'absolute', top: 29, left: 27, transform: [{ rotate: '45deg' }] }, emptyTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' }, emptyMessage: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 21, marginTop: 8 },
  errorNotice: { backgroundColor: '#FCEAE7', borderRadius: 14, padding: 14 }, errorText: { color: colors.danger, fontSize: 13, lineHeight: 20, fontWeight: '700' },
  map: { height: 188, backgroundColor: '#E9EFE5', borderRadius: 20, overflow: 'hidden', position: 'relative' }, mapRoadOne: { position: 'absolute', width: '125%', height: 28, backgroundColor: '#FCFAF0', top: '44%', left: '-10%', transform: [{ rotate: '-24deg' }] }, mapRoadTwo: { position: 'absolute', width: '110%', height: 20, backgroundColor: '#FCFAF0', top: '42%', left: '-5%', transform: [{ rotate: '31deg' }] }, mapPark: { position: 'absolute', width: 95, height: 95, borderRadius: 35, backgroundColor: '#D2E3C6', right: 4, bottom: -24 }, mapPin: { position: 'absolute', width: 30, height: 30, borderRadius: 15, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'white' }, mapPinText: { color: 'white', fontSize: 12, fontWeight: '800' }, mapCaption: { position: 'absolute', bottom: 12, left: 12, right: 12, borderRadius: 11, backgroundColor: colors.paper, padding: 10 }, mapCaptionText: { color: colors.ink, fontSize: 12, fontWeight: '700', textAlign: 'center' }, mapLabel: { position: 'absolute', left: 12, top: 12, backgroundColor: colors.paper, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10 }, mapLabelText: { color: colors.green, fontSize: 11, fontWeight: '800' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 33, gap: 12 }, infoLabel: { color: colors.muted, fontSize: 14 }, infoValue: { color: colors.ink, fontSize: 14, fontWeight: '700', textAlign: 'right', flexShrink: 1 }, infoStrong: { color: colors.green, fontSize: 18, fontWeight: '800' },
});
