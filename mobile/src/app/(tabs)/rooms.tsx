import { useCallback, useMemo, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { EmptyState, ErrorNotice, Header, Page, Reveal, RoomCard } from '../../components/ui';
import { useServiceSync } from '../../hooks/useServiceSync';
import { useApp } from '../../state/AppContext';
import { colors } from '../../theme';
import { matchesRecruitingRoute } from '../../services/routeReuse';

export default function Rooms() {
  const { q, from, to } = useLocalSearchParams<{ q?: string; from?: string; to?: string }>();
  const route = typeof from === 'string' && typeof to === 'string' && from && to ? { from, to } : undefined;
  return <RoomResults key={JSON.stringify([q, from, to])} initialQuery={route ? `${route.from} ${route.to}` : q ?? ''} route={route} />;
}

function RoomResults({ initialQuery, route }: { initialQuery: string; route?: { from: string; to: string } }) {
  const syncError = useServiceSync();
  const { data } = useApp();
  const [query, setQuery] = useState(initialQuery);
  const [searchBy, setSearchBy] = useState<'all' | 'departure' | 'destination'>('all');
  const [now, setNow] = useState(Date.now);
  const routeSearch = Boolean(route);
  useFocusEffect(useCallback(() => {
    if (!routeSearch) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 3000);
    return () => clearInterval(timer);
  }, [routeSearch]));
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 850;
  const filtered = useMemo(() => {
    if (route && query === initialQuery && searchBy === 'all') {
      return data.rooms.filter((room) => matchesRecruitingRoute(room, route.from, route.to, now));
    }
    const words = query.trim().toLocaleLowerCase('ko-KR').split(/\s+/).filter(Boolean);
    return data.rooms.filter((room) => {
      if (room.status === 'settled' || room.dbStatus === 'CANCELLED') return false;
      const departure = room.departure.toLocaleLowerCase('ko-KR');
      const destination = room.destination.toLocaleLowerCase('ko-KR');
      if (searchBy === 'departure') return words.every((word) => departure.includes(word));
      if (searchBy === 'destination') return words.every((word) => destination.includes(word));
      return words.every((word) => `${departure} ${destination}`.includes(word));
    });
  }, [data.rooms, initialQuery, now, query, route, searchBy]);
  const searchOptions = [
    { id: 'all', label: '전체', color: colors.greenDark, tint: colors.greenPale },
    { id: 'departure', label: '출발지', color: colors.routeStart, tint: colors.routeStartPale },
    { id: 'destination', label: '목적지', color: colors.routeEnd, tint: colors.routeEndPale },
  ] as const;
  const selectSearchBy = (next: typeof searchBy) => {
    setSearchBy(next);
    if (route) {
      setQuery(next === 'departure' ? route.from : next === 'destination' ? route.to : `${route.from} ${route.to}`);
    }
  };
  const placeholder = searchBy === 'departure'
    ? '예: 삼송역'
    : searchBy === 'destination'
      ? '예: 화정역'
      : '예: 삼송역, 화정역';
  return <Page wide title="방 찾기" subtitle="출발지나 목적지를 선택해 모집 중인 방을 찾아보세요.">
    <Reveal><View style={styles.searchPanel}>
      <View style={styles.searchOptions} accessibilityRole="tablist">
        {searchOptions.map((option) => {
          const selected = searchBy === option.id;
          return <Pressable
            key={option.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => selectSearchBy(option.id)}
            style={[styles.searchOption, selected && { backgroundColor: option.tint, borderColor: option.color }]}
          >
            <View style={styles.searchOptionContent}>
              <View style={[styles.searchOptionDot, { backgroundColor: option.color }]} />
              <Text style={[styles.searchOptionText, selected && { color: option.color }]}>{option.label}</Text>
            </View>
          </Pressable>;
        })}
      </View>
      <View style={styles.search}><View style={styles.searchIcon}><View style={styles.searchLens} /><View style={styles.searchHandle} /></View><TextInput value={query} onChangeText={setQuery} placeholder={placeholder} placeholderTextColor="#9BA89C" style={styles.searchInput} returnKeyType="search" /></View>
    </View></Reveal>
    {syncError ? <ErrorNotice message={syncError} /> : null}
    <Reveal delay={50}><Header title={`검색 결과 ${filtered.length}개`} action={filtered.length ? '방 만들기' : undefined} onAction={() => router.push('/room/new')} /></Reveal>
    {filtered.length ? <View style={{ flexDirection: desktop ? 'row' : 'column', flexWrap: 'wrap', gap: 18 }}>{filtered.map((room, index) => <Reveal key={room.id} delay={90 + index * 45} style={desktop ? { width: '31.8%' } : { width: '100%' }}><RoomCard room={room} onPress={() => router.push({ pathname: '/room/[id]', params: { id: room.id } })} /></Reveal>)}</View> : <Reveal delay={90}><EmptyState title="검색 결과가 없어요" message="다른 장소로 검색하거나 직접 방을 만들어 보세요." action="방 만들기" onAction={() => router.push('/room/new')} /></Reveal>}
  </Page>;
}

const styles = StyleSheet.create({
  searchPanel: { gap: 12 },
  searchOptions: { flexDirection: 'row', alignSelf: 'flex-start', padding: 4, gap: 3, borderRadius: 12, backgroundColor: '#ECEDE8' },
  searchOption: { minHeight: 36, paddingHorizontal: 13, borderRadius: 9, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  searchOptionContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  searchOptionDot: { width: 6, height: 6, borderRadius: 3 },
  searchOptionText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  search: { minHeight: 56, borderRadius: 14, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 9 },
  searchIcon: { width: 22, height: 22, justifyContent: 'center' },
  searchLens: { width: 13, height: 13, borderRadius: 7, borderWidth: 1.8, borderColor: colors.routeStart, marginTop: -4, marginLeft: 1 },
  searchHandle: { position: 'absolute', width: 7, height: 1.8, borderRadius: 1, backgroundColor: colors.routeStart, left: 12, top: 15, transform: [{ rotate: '45deg' }] },
  searchInput: { flex: 1, color: colors.ink, fontSize: 15 },
});
