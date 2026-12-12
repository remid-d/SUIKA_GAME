import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '../ui/palette';

const GOLD = '#FFC83D';
const GOLD_DARK = '#C98A12';

/** A small gold coin drawn with views (no image, no emoji font needed). */
export function CoinIcon({ size = 18 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: GOLD,
        borderWidth: Math.max(1.5, size * 0.1),
        borderColor: GOLD_DARK,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: GOLD_DARK, fontSize: size * 0.55, fontWeight: '900', lineHeight: size * 0.7 }}>★</Text>
    </View>
  );
}

/** Coin balance badge, e.g. in the menu header. */
export function CoinPill({ amount, ui }: { amount: number; ui: Palette }) {
  return (
    <View style={[styles.pill, { backgroundColor: ui.surface, borderColor: ui.border }]}>
      <CoinIcon size={20} />
      <Text style={[styles.amount, { color: ui.text }]}>{amount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingLeft: 8,
    paddingRight: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  amount: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
