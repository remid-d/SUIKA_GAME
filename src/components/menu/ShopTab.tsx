import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { THEME_PRICES } from '../../game/economy';
import { feedback } from '../../game/feedback';
import { sceneFor, THEME_LIST, type Theme } from '../../game/themes';
import { useSettings } from '../../settings/SettingsContext';
import { CoinIcon } from '../Coin';
import { PieceIcon } from '../PieceIcon';

/** Three pieces shown on each theme card: small, medium, big. */
const CARD_TIERS: [number, number][] = [
  [1, 26],
  [5, 36],
  [10, 50],
];

/** Theme shop: pick an owned theme or unlock one with coins. */
export function ShopTab() {
  const s = useSettings();
  const { ui, darkMode } = s;
  const onScene = darkMode ? '#FFFFFF' : '#1D1D24';
  const owned = THEME_LIST.filter((t) => s.unlocked.includes(t.id)).length;

  const pick = (t: Theme) => {
    if (s.unlocked.includes(t.id)) {
      feedback.tap();
      s.update({ themeId: t.id });
      return;
    }
    const price = THEME_PRICES[t.id];
    if (s.coins < price) {
      Alert.alert(`${t.label} is locked`, `You need ${price - s.coins} more coins. Play games and do missions to earn them!`);
      return;
    }
    Alert.alert(`Unlock ${t.label}?`, `This costs ${price} coins. You have ${s.coins}.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unlock',
        onPress: () => {
          if (s.buyTheme(t.id)) feedback.coins();
        },
      },
    ]);
  };

  return (
    <View>
      <View style={styles.titleRow}>
        <Text style={[styles.section, { color: ui.textDim }]}>THEMES</Text>
        <Text style={[styles.section, { color: ui.textDim }]}>
          {owned}/{THEME_LIST.length} unlocked
        </Text>
      </View>
      <View style={styles.grid}>
        {THEME_LIST.map((t) => {
          const isOwned = s.unlocked.includes(t.id);
          const active = t.id === s.themeId;
          const price = THEME_PRICES[t.id];
          const affordable = s.coins >= price;
          return (
            <Pressable
              key={t.id}
              onPress={() => pick(t)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: sceneFor(t, darkMode).container,
                  borderColor: active ? ui.accent : ui.border,
                  borderWidth: active ? 3 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <View style={[styles.pieces, !isOwned && { opacity: 0.45 }]}>
                {CARD_TIERS.map(([tier, size]) => (
                  <PieceIcon key={tier} tier={tier} theme={t} size={size} />
                ))}
              </View>
              <Text style={[styles.cardTitle, { color: onScene }]}>{t.label}</Text>
              {active ? (
                <Text style={[styles.badge, { color: ui.accent }]}>✓ Selected</Text>
              ) : isOwned ? (
                <Text style={[styles.badge, { color: onScene, opacity: 0.6 }]}>Tap to use</Text>
              ) : (
                <View style={[styles.price, { backgroundColor: affordable ? ui.accent : 'rgba(0,0,0,0.35)' }]}>
                  <Text style={styles.lock}>🔒</Text>
                  <CoinIcon size={16} />
                  <Text style={[styles.priceText, { color: affordable ? ui.onAccent : '#FFFFFF' }]}>{price}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.hint, { color: ui.textDim }]}>
        Earn coins every game (1 per 40 points, bonuses for big pieces and records) and with missions.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  section: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: { width: '48.5%', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 12, alignItems: 'center' },
  pieces: { flexDirection: 'row', alignItems: 'flex-end', height: 54, gap: 2 },
  cardTitle: { fontSize: 17, fontWeight: '800', marginTop: 8 },
  badge: { fontSize: 13, fontWeight: '800', marginTop: 6, height: 26, lineHeight: 26 },
  price: { marginTop: 6, height: 26, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderRadius: 999 },
  lock: { fontSize: 12 },
  priceText: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  hint: { fontSize: 13, textAlign: 'center', marginTop: 14 },
});
