import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors } from '../../theme';

type TabIconName = 'home' | 'search' | 'wallet' | 'profile';

function TabIcon({ name, focused }: { name: TabIconName; focused: boolean }) {
  const color = focused ? colors.green : colors.muted;

  if (name === 'search') {
    return <View style={styles.iconFrame}>
      <View style={[styles.searchLens, { borderColor: color }]} />
      <View style={[styles.searchHandle, { backgroundColor: color }]} />
    </View>;
  }
  if (name === 'wallet') {
    return <View style={styles.iconFrame}>
      <View style={[styles.walletOutline, { borderColor: color }]}>
        <View style={[styles.walletLine, { backgroundColor: color }]} />
        <View style={[styles.walletDot, { backgroundColor: color }]} />
      </View>
    </View>;
  }
  if (name === 'profile') {
    return <View style={styles.iconFrame}>
      <View style={[styles.profileHead, { borderColor: color }]} />
      <View style={[styles.profileShoulders, { borderColor: color }]} />
    </View>;
  }
  return <View style={styles.iconFrame}>
    <View style={[styles.houseRoofLeft, { backgroundColor: color }]} />
    <View style={[styles.houseRoofRight, { backgroundColor: color }]} />
    <View style={[styles.houseBody, { borderColor: color }]} />
    <View style={[styles.houseDoor, { backgroundColor: color }]} />
  </View>;
}

export default function TabLayout() {
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 850;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.ink, tabBarInactiveTintColor: colors.muted, tabBarStyle: desktop ? { display: 'none' } : styles.bar, tabBarLabelStyle: styles.label }}>
    <Tabs.Screen name="index" options={{ title: '홈', tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} /> }} />
    <Tabs.Screen name="rooms" options={{ title: '방 찾기', tabBarIcon: ({ focused }) => <TabIcon name="search" focused={focused} /> }} />
    <Tabs.Screen name="wallet" options={{ title: '지갑', tabBarIcon: ({ focused }) => <TabIcon name="wallet" focused={focused} /> }} />
    <Tabs.Screen name="my" options={{ title: '마이', tabBarIcon: ({ focused }) => <TabIcon name="profile" focused={focused} /> }} />
  </Tabs>;
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.paper, borderTopColor: colors.border, height: 64, paddingTop: 6, paddingBottom: 7 },
  label: { fontSize: 11, fontWeight: '700' },
  iconFrame: { width: 25, height: 25, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  houseRoofLeft: { position: 'absolute', width: 12, height: 2, top: 6, left: 2, borderRadius: 1, transform: [{ rotate: '-45deg' }] },
  houseRoofRight: { position: 'absolute', width: 12, height: 2, top: 6, right: 2, borderRadius: 1, transform: [{ rotate: '45deg' }] },
  houseBody: { position: 'absolute', width: 14, height: 11, bottom: 2, borderWidth: 1.7, borderTopWidth: 0, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  houseDoor: { position: 'absolute', width: 3, height: 5, bottom: 2, borderTopLeftRadius: 1, borderTopRightRadius: 1 },
  searchLens: { position: 'absolute', width: 13, height: 13, borderRadius: 7, borderWidth: 1.8, top: 3, left: 4 },
  searchHandle: { position: 'absolute', width: 8, height: 1.8, borderRadius: 1, right: 2, bottom: 5, transform: [{ rotate: '45deg' }] },
  walletOutline: { width: 18, height: 14, borderWidth: 1.7, borderRadius: 3, position: 'relative', justifyContent: 'center' },
  walletLine: { position: 'absolute', left: 1, right: 1, top: 4, height: 1.5 },
  walletDot: { position: 'absolute', width: 2.5, height: 2.5, right: 3, top: 7, borderRadius: 2 },
  profileHead: { position: 'absolute', width: 7, height: 7, borderRadius: 4, borderWidth: 1.7, top: 2 },
  profileShoulders: { position: 'absolute', width: 17, height: 9, borderWidth: 1.7, borderBottomWidth: 0, borderTopLeftRadius: 10, borderTopRightRadius: 10, bottom: 2 },
});
