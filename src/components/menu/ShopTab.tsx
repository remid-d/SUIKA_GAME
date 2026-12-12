import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { THEME_PRICES } from '../../game/economy';
import { feedback } from '../../game/feedback';
import { sceneFor, THEME_LIST, type Theme } from '../../game/themes';
import { useSettings } from '../../settings/SettingsContext';
import { Sticker, T, Tag } from '../../ui/kit';
import { CANDY, INK } from '../../ui/palette';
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
  const owned = THEME_LIST.filter((t) => s.unlocked.includes(t.id)).length;

  const pick = (t: Theme) => {
    if (s.unlocked.includes(t.id)) {
      feedback.tap();
      s.update({ themeId: t.id });
      return;
    }
    const price = THEME_PRICES[t.id];
    if (s.coins < price) {
      feedback.nope();
      Alert.alert(`${t.label} is locked`, `You need ${price - s.coins} more coins. Play games and do missions to earn them!`);
      return;
    }
    Alert.alert(`Unlock ${t.label}?`, `This costs ${price} coins. You have ${s.coins}.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unlock',
        onPress: () => {
          if (s.buyTheme(t.id)) feedback.unlock();
          else feedback.nope();
        },
      },
    ]);
  };

  return (
    <View>
      <View style={styles.titleRow}>
        <Tag color={CANDY.pink} size={18} tilt={-2}>
          Themes
        </Tag>
        <Tag color="#FFFFFF" size={18} tilt={2}>
          {owned}/{THEME_LIST.length}
        </Tag>
      </View>
      <View style={styles.grid}>
        {THEME_LIST.map((t, i) => {
          const isOwned = s.unlocked.includes(t.id);
          const active = t.id === s.themeId;
          const price = THEME_PRICES[t.id];
          const affordable = s.coins >= price;
          const scene = sceneFor(t, darkMode);
          return (
            <Pressable key={t.id} onPress={() => pick(t)} style={styles.cardWrap}>
              {({ pressed }) => (
                <Sticker
                  color={scene.container}
                  style={[
                    styles.card,
                    active && { borderColor: CANDY.yellow, borderWidth: 4, borderBottomWidth: 8 },
                    { transform: [{ scale: pressed ? 0.96 : 1 }, { rotate: `${(i % 2 ? 1.5 : -1.5) * (pressed ? 0 : 1)}deg` }] },
                  ]}
                >
                  <View style={[styles.pieces, !isOwned && { opacity: 0.4 }]}>
                    {CARD_TIERS.map(([tier, size]) => (
                      <PieceIcon key={tier} tier={tier} theme={t} size={size} />
                    ))}
                  </View>
                  <Tag color="#FFFFFF" size={17} style={styles.cardTitle}>
                    {t.label}
                  </Tag>
                  {active ? (
                    <View style={[styles.tag, { backgroundColor: CANDY.yellow }]}>
                      <T font="display" size={13} style={styles.tagText}>
                        ✓ Playing
                      </T>
                    </View>
                  ) : isOwned ? (
                    <View style={[styles.tag, { backgroundColor: '#FFFFFF' }]}>
                      <T font="display" size={13} style={styles.tagText}>
                        Tap to use
                      </T>
                    </View>
                  ) : (
                    <View style={[styles.tag, { backgroundColor: affordable ? CANDY.green : ui.surfaceAlt }]}>
                      <T size={12}>🔒</T>
                      <CoinIcon size={16} />
                      <T font="display" size={14} color={affordable ? INK : '#FFFFFF'} style={styles.tagText}>
                        {price}
                      </T>
                    </View>
                  )}
                </Sticker>
              )}
            </Pressable>
          );
        })}
      </View>
      <T font="semi" size={13} color={ui.textDim} style={styles.hint}>
        Earn coins every game (1 per 40 points, bonuses for big pieces and records) and with missions!
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  cardWrap: { width: '48%' },
  card: { paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center' },
  pieces: { flexDirection: 'row', alignItems: 'flex-end', height: 54, gap: 2 },
  cardTitle: { marginTop: 8, alignSelf: 'center' },
  tag: {
    marginTop: 6,
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: INK,
  },
  tagText: { marginTop: 3 },
  hint: { textAlign: 'center', marginTop: 16 },
});
