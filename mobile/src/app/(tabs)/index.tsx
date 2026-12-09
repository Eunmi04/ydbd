import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { AppButton, Card, EmptyState, ErrorNotice, Header, Page, Reveal, RoomCard } from '../../components/ui';
import { TaxiDoodle } from '../../components/TaxiDoodle';
import { useServiceSync } from '../../hooks/useServiceSync';
import { useRideQuery } from '../../hooks/useRideQuery';
import { getRecentRoutes } from '../../services/rideReuseService';
import { useApp } from '../../state/AppContext';
import { colors, money, shortDate } from '../../theme';

export default function Home() {
  const syncError = useServiceSync();
  const { data, user, balance, mode } = useApp();
  const recent = useRideQuery(mode === 'supabase' ? user?.id : undefined, getRecentRoutes);
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 850;
  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');
  const joined = data.rooms.find(room => room.status !== 'settled' && room.dbStatus !== 'CANCELLED' && room.members.some(member => member.userId === user?.id));
  const rooms = data.rooms.filter(room => room.status === 'recruiting').slice(0, 3);
  const search = () => router.push({ pathname: '/(tabs)/rooms', params: { q: `${departure.trim()} ${destination.trim()}`.trim() } });
  return <Page wide hideHeading title="같은 방향이면, 같이 타요">
    <Reveal style={styles.intro}>
      <View style={[styles.hero, desktop && styles.heroDesktop]}>
        <View style={[styles.heroCopy, desktop && { flex: 1 }]}>
          <Text style={styles.welcome}>{user?.nickname ? `반가워요, ${user.nickname}님` : '택시 동승 찾기'}</Text>
          <Text style={[styles.heroTitle, desktop && styles.heroTitleDesktop]}>어디서 타고,{"\n"}어디까지 가세요<Text style={styles.dot}>?</Text></Text>
          <Text style={styles.heroDescription}>출발지와 목적지를 입력해 같이 탈 방을 찾아보세요.</Text>
        </View>
        <Reveal delay={85} style={[styles.heroArt, desktop && { flex: 1.1, width: 'auto' }]}>
          <View style={styles.routeCaption}>
            <Text style={[styles.routeEndpoint, { color: colors.routeStart }]}>출발지</Text>
            <View style={styles.routeTrail}><View style={[styles.routeDot, { backgroundColor: colors.routeStart }]} /><View style={[styles.routeDot, { backgroundColor: colors.green }]} /><View style={[styles.routeDot, { backgroundColor: colors.routeEnd }]} /></View>
            <Text style={[styles.routeEndpoint, { color: colors.routeEnd }]}>도착지</Text>
          </View>
          <TaxiDoodle compact variant="carpool" style={styles.heroMascot} />
        </Reveal>
      </View>
      <Card style={[styles.search, desktop && styles.searchDesktop]}>
        <View style={styles.searchField}>
          <View style={styles.fieldLabelRow}><View style={[styles.routePin, styles.routePinStart]} /><Text style={styles.searchLabel}>출발지</Text></View>
          <TextInput accessibilityLabel="찾을 출발지" value={departure} onChangeText={setDeparture} placeholder="어디에서 출발하나요?" placeholderTextColor="#989A94" style={styles.searchInput} />
        </View>
        {desktop ? <View style={styles.searchDividerVertical} /> : <View style={styles.searchDividerHorizontal} />}
        <View style={styles.searchField}><View style={styles.fieldLabelRow}><View style={[styles.routePin, styles.routePinEnd]} /><Text style={styles.searchLabel}>목적지</Text></View><TextInput accessibilityLabel="찾을 도착지" value={destination} onChangeText={setDestination} placeholder="어디로 가시나요?" placeholderTextColor="#989A94" style={styles.searchInput} /></View>
        <View style={styles.capacity}><Text style={styles.searchLabel}>동승 인원</Text><Text style={styles.searchHint}>방장 포함 최대 4명</Text></View>
        <AppButton label="방 찾기" onPress={search} />
      </Card>
      {recent.data?.length ? <View style={styles.recentSection}>
        <View style={styles.recentHeading}>
          <View><Text style={styles.recentTitle}>최근 탔던 길</Text><Text style={styles.recentCaption}>한 번 더 가는 길이면 바로 찾아보세요.</Text></View>
          <Text style={styles.recentCount}>{recent.data.length}개</Text>
        </View>
        <View style={styles.recentList}>{recent.data.map((route) => <View key={route.room_id} style={styles.recentRow}>
          <Pressable accessibilityRole="button" style={styles.recentRoute} onPress={() =>
            router.push({ pathname: '/room/new', params: { sourceRoom: route.room_id } })}>
            <Text numberOfLines={1} style={styles.recentRouteText}><Text style={styles.recentFrom}>{route.departure}</Text><Text style={styles.recentArrow}>  →  </Text><Text style={styles.recentTo}>{route.destination}</Text></Text>
            <Text style={styles.recentDate}>{shortDate(route.boarded_at)}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`${route.departure}에서 ${route.destination}까지 모집 중인 방 찾기`}
            style={styles.recentSearch} onPress={() =>
              router.push({ pathname: '/(tabs)/rooms', params: { from: route.departure, to: route.destination } })}>
            <Text style={styles.recentSearchText}>같은 길 찾기 <Text style={styles.recentSearchArrow}>↗</Text></Text>
          </Pressable>
        </View>)}</View>
      </View> : null}
      {recent.error ? <View style={styles.recentRetry}>
        <Text style={styles.helper}>{recent.error}</Text>
        <AppButton label="최근 경로 다시 불러오기" variant="ghost" onPress={recent.reload} />
      </View> : null}
    </Reveal>
    <Reveal delay={80} style={[styles.overview, desktop && { flexDirection: 'row' }]}>
      <View style={styles.joined}><Header title="참여 중인 방" />{joined ? <RoomCard room={joined} onPress={() => router.push({ pathname: '/room/[id]', params: { id: joined.id } })} /> : <Card><Text style={styles.helper}>참여 중인 방이 없어요.</Text></Card>}</View>
      <Card style={styles.wallet}><Text style={styles.smallTitle}>{mode === 'supabase' ? '사용 가능 TEST 크레딧' : '내 포인트'}</Text><Text style={styles.walletAmount}>{money(balance)}<Text style={styles.unit}> P</Text></Text><AppButton label="지갑 보기" variant="ghost" onPress={() => router.push('/(tabs)/wallet')} /></Card>
    </Reveal>
    <Reveal delay={150} style={styles.section}><Header title="지금 모집 중인 방" action={rooms.length ? '방 만들기' : undefined} onAction={() => router.push('/room/new')} />
      {rooms.length ? <View style={[styles.roomGrid, desktop && styles.roomGridDesktop]}>{rooms.map(room => <View key={room.id} style={styles.roomCell}><RoomCard room={room} onPress={() => router.push({ pathname: '/room/[id]', params: { id: room.id } })} /></View>)}</View>
        : <EmptyState title="모집 중인 방이 없어요" message="출발지와 시간을 정해 새 방을 만들 수 있어요." action="방 만들기" onAction={() => router.push('/room/new')} />}
    </Reveal>
    {syncError ? <ErrorNotice message={syncError} /> : null}
  </Page>;
}
const styles = StyleSheet.create({
  intro: { gap: 4 }, hero: { paddingVertical: 14, gap: 12 }, heroDesktop: { flexDirection: 'row', alignItems: 'center', paddingTop: 24, paddingBottom: 28 },
  heroCopy: { minWidth: 0 }, welcome: { color: colors.green, fontSize: 12, fontWeight: '800', letterSpacing: 1.1, marginBottom: 10 },
  heroTitle: { color: colors.ink, fontSize: 34, lineHeight: 43, fontWeight: '900', letterSpacing: -1.7 }, heroTitleDesktop: { fontSize: 49, lineHeight: 59, letterSpacing: -2.6 },
  dot: { color: colors.routeEnd }, heroDescription: { color: colors.muted, fontSize: 14, lineHeight: 22, marginTop: 10 },
  heroArt: { width: '100%', maxWidth: 420, minWidth: 0, alignSelf: 'center', backgroundColor: '#E8ECE5', borderRadius: 16, paddingHorizontal: 18, paddingVertical: 13, gap: 5, borderBottomWidth: 3, borderBottomColor: colors.routeEnd },
  heroMascot: { width: '100%', height: 126 },
  routeCaption: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 4 },
  routeEndpoint: { color: colors.greenDark, fontSize: 11, fontWeight: '800' },
  routeTrail: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 10 },
  routeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.green },
  search: { gap: 14, padding: 18, marginTop: 4 }, searchDesktop: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  searchField: { flex: 1, minWidth: 0, gap: 5 }, fieldLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 7 }, routePin: { width: 8, height: 8, borderRadius: 4 }, routePinStart: { backgroundColor: colors.routeStart }, routePinEnd: { backgroundColor: colors.routeEnd },
  searchDividerVertical: { width: 1, height: 38, backgroundColor: colors.border }, searchDividerHorizontal: { height: 1, backgroundColor: colors.border },
  searchLabel: { fontSize: 12, fontWeight: '800', color: colors.ink }, searchInput: { fontSize: 14, color: colors.ink, paddingVertical: 5, minHeight: 32 },
  recentSection: { gap: 8, paddingTop: 8 }, recentHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  recentTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.4 }, recentCaption: { color: colors.muted, fontSize: 11, marginTop: 3 }, recentCount: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  recentList: { borderTopWidth: 1, borderTopColor: colors.border }, recentRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  recentRoute: { flex: 1, minWidth: 0, paddingVertical: 9, paddingRight: 8 }, recentRouteText: { fontSize: 13, fontWeight: '700' }, recentFrom: { color: colors.routeStart }, recentArrow: { color: colors.muted }, recentTo: { color: colors.routeEnd }, recentDate: { color: colors.muted, fontSize: 10, marginTop: 4 },
  recentSearch: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 8 },
  recentSearchText: { color: colors.greenDark, fontSize: 11, fontWeight: '800' }, recentSearchArrow: { color: colors.routeEnd },
  recentRetry: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  capacity: { gap: 10, paddingRight: 12 }, searchHint: { color: colors.muted, fontSize: 12 },
  section: { gap: 16, marginTop: 22 }, roomGrid: { gap: 14 }, roomGridDesktop: { flexDirection: 'row' }, roomCell: { flex: 1, minWidth: 0 },
  overview: { gap: 16, marginTop: 18 }, wallet: { flex: 1, backgroundColor: colors.greenPale, gap: 11 }, joined: { flex: 1.6, gap: 10 },
  smallTitle: { fontSize: 14, color: colors.ink, fontWeight: '800' }, walletAmount: { color: colors.ink, fontSize: 32, fontWeight: '900' }, unit: { fontSize: 18 },
  helper: { fontSize: 12, color: colors.muted, lineHeight: 21 },
});
