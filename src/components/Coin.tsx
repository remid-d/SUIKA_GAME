import { StyleSheet, Text, View } from 'react-native';
import { FONTS, T } from '../ui/kit';
import { CANDY, INK } from '../ui/palette';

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
        borderWidth: Math.max(1.5, size * 0.11),
        borderColor: INK,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: GOLD_DARK, fontSize: size * 0.5, fontFamily: FONTS.display, lineHeight: size * 0.62 }}>★</Text>
    </View>
  );
}

/** Coin balance sticker, e.g. in the menu header. */
export function CoinPill({ amount }: { amount: number }) {
  return (
    <View style={styles.pill}>
      <CoinIcon size={22} />
      <T font="display" size={18} style={styles.amount}>
        {amount}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingLeft: 5,
    paddingRight: 12,
    borderRadius: 999,
    borderWidth: 3,
    borderBottomWidth: 5,
    borderColor: INK,
    backgroundColor: CANDY.yellow,
  },
  amount: { marginTop: 3 },
});
