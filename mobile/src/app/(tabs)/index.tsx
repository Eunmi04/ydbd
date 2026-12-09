import { router } from 'expo-router';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { TaxiDoodle } from '../../components/TaxiDoodle';
import {
  AppButton,
  Card,
  EmptyState,
  ErrorNotice,
  Page,
  RoomCard
} from '../../components/ui';
import { useRideQuery } from '../../hooks/useRideQuery';
import { useServiceSync } from '../../hooks/useServiceSync';
import { getRecentRoutes } from '../../services/rideReuseService';
import { useApp } from '../../state/AppContext';
import { colors, money, shortDate } from '../../theme';

export default function Home() {
  const syncError = useServiceSync();
  const { data, user, balance, mode } = useApp();
  const recent = useRideQuery(
    mode === 'supabase' ? user?.id : undefined,
    getRecentRoutes,
  );

  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 850;

  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');

  const joined = data.rooms.find(
    (room) =>
      room.status !== 'settled' &&
      room.dbStatus !== 'CANCELLED' &&
      room.members.some((member) => member.userId === user?.id),
  );

  const rooms = data.rooms
    .filter((room) => room.status === 'recruiting')
    .slice(0, 3);

  const popularRoutes = Array.from(
    new Map(
      data.rooms
        .filter((room) => room.status === 'recruiting')
        .map((room) => [`${room.departure}-${room.destination}`, room]),
    ).values(),
  ).slice(0, 4);

  const latest = data.settlements
    .filter((item) => item.userId === user?.id)
    .slice(0, 2);

  const search = () => {
    const from = departure.trim();
    const to = destination.trim();

    router.push({
      pathname: '/(tabs)/rooms',
      params: {
        q: `${from} ${to}`.trim(),
      },
    });
  };

  return (
    <Page wide hideHeading title="같은 방향이면, 같이 타요">
      {/* 메인 비주얼 */}
      <View style={[styles.hero, desktop && styles.heroDesktop]}>
        <View style={styles.heroCopy}>
          <Text style={styles.welcome}>
            안녕하세요, {user?.nickname ?? '친구'}님
          </Text>

          <Text style={styles.heroTitle}>
            같은 방향이면,{'\n'}
            <Text style={styles.heroHighlight}>같이 타요.</Text>
          </Text>

          <Text style={styles.heroDescription}>
            목적지가 같은 사람들과 함께 이동하고 택시비 부담도 나눠보세요.
          </Text>
        </View>

        <View style={styles.heroArt}>
          <TaxiDoodle compact />
        </View>
      </View>

      {/* 빠른 검색 */}
      <Card style={styles.searchCard}>
        <View style={styles.searchHeading}>
          <View>
            <Text style={styles.eyebrow}>FIND YOUR RIDE</Text>
            <Text style={styles.searchTitle}>어디로 함께 갈까요?</Text>
          </View>
          <Text style={styles.searchDescription}>
            출발지와 도착지를 입력해 보세요.
          </Text>
        </View>

        <View
          style={[styles.searchFields, desktop && styles.searchFieldsDesktop]}
        >
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>출발지</Text>
            <TextInput
              accessibilityLabel="찾을 출발지"
              value={departure}
              onChangeText={setDeparture}
              placeholder="출발 장소 입력"
              placeholderTextColor="#989A94"
              style={styles.searchInput}
              returnKeyType="next"
            />
          </View>

          <View style={styles.directionMark}>
            <Text style={styles.directionText}>→</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>도착지</Text>
            <TextInput
              accessibilityLabel="찾을 도착지"
              value={destination}
              onChangeText={setDestination}
              placeholder="도착 장소 입력"
              placeholderTextColor="#989A94"
              style={styles.searchInput}
              returnKeyType="search"
              onSubmitEditing={search}
            />
          </View>

          <AppButton
            label="방 찾기  ↗"
            onPress={search}
            style={styles.searchButton}
          />
        </View>

        {recent.data?.length ? (
          <View style={styles.recentSection}>
            <Text style={styles.recentHeading}>최근 이용 경로</Text>

            <View style={styles.recentList}>
              {recent.data.slice(0, 2).map((route) => (
                <Pressable
                  key={route.room_id}
                  style={styles.recentItem}
                  onPress={() =>
                    router.push({
                      pathname: '/room/new',
                      params: { sourceRoom: route.room_id },
                    })
                  }
                >
                  <View style={styles.recentRouteInfo}>
                    <Text style={styles.recentRoute} numberOfLines={1}>
                      {route.departure} → {route.destination}
                    </Text>
                    <Text style={styles.recentDate}>
                      {shortDate(route.boarded_at)}
                    </Text>
                  </View>
                  <Text style={styles.recentAction}>다시 만들기 ↗</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {recent.error ? (
          <View style={styles.recentRetry}>
            <Text style={styles.helper}>{recent.error}</Text>
            <AppButton
              label="다시 불러오기"
              variant="ghost"
              onPress={recent.reload}
            />
          </View>
        ) : null}
      </Card>

      {/* 메인 콘텐츠 */}
      <View style={[styles.mainGrid, desktop && styles.mainGridDesktop]}>
        {/* 모집 중인 방 */}
        <View style={styles.roomsSection}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.eyebrow}>JOIN A RIDE</Text>
              <Text style={styles.sectionTitle}>지금 모집 중인 방</Text>
            </View>

            <Pressable onPress={() => router.push('/(tabs)/rooms')}>
              <Text style={styles.moreText}>전체 보기 ↗</Text>
            </Pressable>
          </View>

          {rooms.length ? (
            <View style={[styles.roomList, desktop && styles.roomListDesktop]}>
              {rooms.map((room) => (
                <View key={room.id} style={styles.roomCell}>
                  <RoomCard
                    room={room}
                    onPress={() =>
                      router.push({
                        pathname: '/room/[id]',
                        params: { id: room.id },
                      })
                    }
                  />
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              title="아직 모집 중인 방이 없어요."
              message="첫 번째 동승 방을 만들어 보세요."
              action="방 만들기"
              onAction={() => router.push('/room/new')}
            />
          )}
        </View>

        {/* 오른쪽 정보 영역 */}
        <View style={styles.sideSection}>
          {/* 인기 경로 */}
          <Card style={styles.popularCard}>
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.eyebrow}>POPULAR ROUTES</Text>
                <Text style={styles.sectionTitle}>인기 경로</Text>
              </View>
            </View>

            {popularRoutes.length ? (
              popularRoutes.map((room, index) => (
                <Pressable
                  key={room.id}
                  style={styles.popularRoute}
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/rooms',
                      params: {
                        from: room.departure,
                        to: room.destination,
                      },
                    })
                  }
                >
                  <Text style={styles.routeNumber}>
                    {String(index + 1).padStart(2, '0')}
                  </Text>

                  <View style={styles.routeInfo}>
                    <Text style={styles.routeName} numberOfLines={1}>
                      {room.departure} → {room.destination}
                    </Text>
                    <Text style={styles.routeStatus}>모집 중</Text>
                  </View>

                  <Text style={styles.routeArrow}>›</Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.helper}>인기 경로가 아직 없습니다.</Text>
            )}
          </Card>

          {/* 참여 중인 방 */}
          <Card style={styles.joinedCard}>
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.eyebrow}>MY RIDE</Text>
                <Text style={styles.sectionTitle}>내가 참여 중인 방</Text>
              </View>
            </View>

            {joined ? (
              <RoomCard
                room={joined}
                onPress={() =>
                  router.push({
                    pathname: '/room/[id]',
                    params: { id: joined.id },
                  })
                }
              />
            ) : (
              <Text style={styles.helper}>
                참여 중인 방이 없습니다. 마음에 드는 방을 찾아보세요.
              </Text>
            )}
          </Card>

          {/* 지갑 요약 */}
          <Card style={styles.walletCard}>
            <View style={styles.walletTop}>
              <Text style={styles.walletLabel}>
                {mode === 'supabase' ? '사용 가능 TEST 크레딧' : '내 포인트'}
              </Text>
              <Text style={styles.walletIcon}>₩</Text>
            </View>

            <Text style={styles.walletAmount}>
              {money(balance)}
              <Text style={styles.walletUnit}> P</Text>
            </Text>

            <Pressable onPress={() => router.push('/(tabs)/wallet')}>
              <Text style={styles.walletLink}>지갑 확인하기 ↗</Text>
            </Pressable>
          </Card>
        </View>
      </View>

      {/* 최근 정산 */}
      {latest.length ? (
        <View style={styles.historySection}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.eyebrow}>RECENT ACTIVITY</Text>
              <Text style={styles.sectionTitle}>최근 정산 내역</Text>
            </View>

            <Pressable onPress={() => router.push('/(tabs)/my')}>
              <Text style={styles.moreText}>이용 내역 ↗</Text>
            </Pressable>
          </View>

          {latest.map((item) => (
            <Card key={item.id} style={styles.historyCard}>
              <View>
                <Text style={styles.historyTitle}>
                  함께 탄 택시 · 정산 완료
                </Text>
                <Text style={styles.helper}>{shortDate(item.createdAt)}</Text>
              </View>

              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/history/[id]',
                    params: { id: item.id },
                  })
                }
              >
                <Text style={styles.historyAmount}>{money(item.share)}P ↗</Text>
              </Pressable>
            </Card>
          ))}
        </View>
      ) : null}

      {syncError ? <ErrorNotice message={syncError} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 22,
    gap: 12,
  },
  heroDesktop: {
    paddingTop: 30,
    paddingBottom: 28,
    paddingHorizontal: 10,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
  },
  welcome: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  heroTitle: {
    color: colors.ink,
    fontSize: 32,
    lineHeight: 41,
    fontWeight: '900',
    letterSpacing: -1.5,
  },
  heroHighlight: {
    color: colors.green,
  },
  heroDescription: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
    maxWidth: 440,
  },
  heroArt: {
    width: 125,
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchCard: {
    padding: 20,
    gap: 18,
    borderColor: colors.border,
    borderRadius: 18,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  searchHeading: {
    gap: 5,
  },
  eyebrow: {
    color: colors.green,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.3,
    marginBottom: 5,
  },
  searchTitle: {
    color: colors.ink,
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.7,
  },
  searchDescription: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
  },
  searchFields: {
    gap: 10,
  },
  searchFieldsDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  inputGroup: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 8,
    gap: 3,
  },
  inputLabel: {
    color: colors.green,
    fontSize: 11,
    fontWeight: '800',
  },
  searchInput: {
    color: colors.ink,
    fontSize: 14,
    minHeight: 34,
    paddingVertical: 3,
  },
  directionMark: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 48,
  },
  directionText: {
    color: colors.green,
    fontSize: 19,
    fontWeight: '800',
  },
  searchButton: {
    minWidth: 125,
  },

  recentSection: {
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 13,
  },
  recentHeading: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  recentList: {
    gap: 6,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 6,
  },
  recentRouteInfo: {
    flex: 1,
    minWidth: 0,
  },
  recentRoute: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
  },
  recentDate: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 3,
  },
  recentAction: {
    color: colors.green,
    fontSize: 11,
    fontWeight: '800',
  },
  recentRetry: {
    gap: 8,
  },
  helper: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },

  mainGrid: {
    gap: 25,
    marginTop: 28,
  },
  mainGridDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  roomsSection: {
    flex: 1.55,
    minWidth: 0,
    gap: 14,
  },
  sideSection: {
    flex: 1,
    minWidth: 0,
    gap: 13,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 5,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  moreText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '800',
  },
  roomList: {
    gap: 12,
  },
  roomListDesktop: {
    flexDirection: 'column',
  },
  roomCell: {
    minWidth: 0,
  },

  popularCard: {
    padding: 16,
    gap: 12,
  },
  popularRoute: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  routeNumber: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '900',
  },
  routeInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  routeName: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  routeStatus: {
    color: colors.muted,
    fontSize: 10,
  },
  routeArrow: {
    color: colors.green,
    fontSize: 22,
    fontWeight: '500',
  },

  joinedCard: {
    padding: 16,
    gap: 10,
  },
  walletCard: {
    backgroundColor: colors.greenDark,
    borderColor: colors.greenDark,
    padding: 18,
    gap: 9,
  },
  walletTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  walletLabel: {
    color: '#D6E9DA',
    fontSize: 11,
    fontWeight: '700',
  },
  walletIcon: {
    color: colors.lime,
    fontSize: 20,
    fontWeight: '900',
  },
  walletAmount: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '900',
  },
  walletUnit: {
    fontSize: 15,
  },
  walletLink: {
    color: colors.lime,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },

  historySection: {
    gap: 12,
    marginTop: 30,
    marginBottom: 10,
  },
  historyCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    padding: 15,
  },
  historyTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  historyAmount: {
    color: colors.green,
    fontSize: 13,
    fontWeight: '900',
  },
});
