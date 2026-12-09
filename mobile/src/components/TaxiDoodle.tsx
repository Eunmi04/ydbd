import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export function TaxiDoodle({ compact = false, variant = 'duo', style }: { compact?: boolean; variant?: 'duo' | 'carpool'; style?: StyleProp<ViewStyle> }) {
  return <View style={[compact ? styles.compact : styles.wrapper, style]}>
    <Image source={variant === 'carpool' ? require('../../assets/ghost-taxi.png') : require('../../assets/images/taxi-doodle.png')} resizeMode="contain"
      accessibilityLabel="함께 택시를 타는 친구들의 손그림"
      style={styles.image} />
  </View>;
}
const styles = StyleSheet.create({ wrapper: { width: '100%', aspectRatio: 1.9 },
  compact: { width: '100%', height: 150 }, image: { width: '100%', height: '100%' } });
