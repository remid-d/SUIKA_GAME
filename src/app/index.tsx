import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoinIcon, CoinPill } from '../components/Coin';
import { PieceIcon, TierStrip } from '../components/PieceIcon';
import { DAILY_BONUS, THEME_PRICES } from '../game/economy';
import { sceneFor, THEME_LIST, THEMES, type Theme } from '../game/themes';
import { useSettings } from '../settings/SettingsContext';

const HERO_TIERS = [0, 2, 4, 6, 8, 10];
/** Three pieces shown on each theme card: small, medium, big. */
const CARD_TIERS: [number, number][] = [
  [1, 26],
  [5, 36],
  [10, 50],
];

/** Main menu: coins, play, daily bonus, theme shop, settings. */
export default function MenuScreen() {
  const s = useSettings();
  const { ui, darkMode } = s;
  const current = THEMES[s.themeId];
  const onScene = darkMode ? '#FFFFFF' : '#1D1D24';
  const unlockedCount = THEME_LIST.filter((t) => s.unlocked.includes(t.id)).length;

  const pickTheme = (t: Theme) => {
    if (s.unlocked.includes(t.id)) {
      s.update({ themeId: t.id });
      return;
    }
    const price = THEME_PRICES[t.id];
    if (s.coins < price) {
      Alert.alert(`${t.label} is locked`, `You need ${price - s.coins} more coins. Play games to earn them!`);
      return;
    }
    Alert.alert(`Unlock ${t.label}?`, `This costs ${price} coins. You have ${s.coins}.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unlock', onPress: () => s.buyTheme(t.id) },
    ]);
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: ui.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: ui.text }]}>Merge Drop</Text>
          <CoinPill amount={s.coins} ui={ui} />
        </View>

        {/* Current theme + Play */}
        <View style={[styles.hero, { backgroundColor: sceneFor(current, darkMode).container, borderColor: ui.border }]}>
          <Text style={[styles.heroLabel, { color: onScene, opacity: 0.65 }]}>CURRENT THEME</Text>
          <Text style={[styles.heroTitle, { color: onScene }]}>{current.label}</Text>
          <View style={styles.heroStrip}>
            <TierStrip tiers={HERO_TIERS} theme={current} height={48} />
          </View>
          <Pressable
            onPress={() => router.push('/game')}
            style={({ pressed }) => [styles.play, { backgroundColor: ui.accent, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <Text style={[styles.playText, { color: ui.onAccent }]}>▶  Play</Text>
          </Pressable>
          <Text style={[styles.best, { color: onScene, opacity: 0.75 }]}>
            {s.best > 0 ? `Best score  ${s.best}` : 'Drop pieces. Match two to make a bigger one.'}
          </Text>
        </View>

        {/* Daily bonus */}
        <View style={[styles.daily, { backgroundColor: ui.surface, borderColor: ui.border }]}>
          <CoinIcon size={30} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.dailyTitle, { color: ui.text }]}>Daily bonus</Text>
            <Text style={[styles.dailyText, { color: ui.textDim }]}>
              {s.dailyAvailable ? `+${DAILY_BONUS} coins waiting for you` : 'Claimed. Come back tomorrow!'}
            </Text>
          </View>
          {s.dailyAvailable && (
            <Pressable
              onPress={() => s.claimDaily()}
              style={({ pressed }) => [styles.claim, { backgroundColor: ui.accent, opacity: pressed ? 0.8 : 1 }]}
            >
              <Text style={[styles.claimText, { color: ui.onAccent }]}>Claim</Text>
            </Pressable>
          )}
        </View>

        {/* Theme shop */}
        <View style={styles.sectionRow}>
          <Text style={[styles.section, { color: ui.textDim }]}>THEMES</Text>
          <Text style={[styles.section, { color: ui.textDim }]}>
            {unlockedCount}/{THEME_LIST.length} unlocked
          </Text>
        </View>
        <View style={styles.grid}>
          {THEME_LIST.map((t) => {
            const owned = s.unlocked.includes(t.id);
            const active = t.id === s.themeId;
            const price = THEME_PRICES[t.id];
            const affordable = s.coins >= price;
            return (
              <Pressable
                key={t.id}
                onPress={() => pickTheme(t)}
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
                <View style={[styles.cardPieces, !owned && { opacity: 0.45 }]}>
                  {CARD_TIERS.map(([tier, size]) => (
                    <PieceIcon key={tier} tier={tier} theme={t} size={size} />
                  ))}
                </View>
                <Text style={[styles.cardTitle, { color: onScene }]}>{t.label}</Text>
                {active ? (
                  <Text style={[styles.badge, { color: ui.accent }]}>✓ Selected</Text>
                ) : owned ? (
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
          Earn coins every game: 1 per 40 points, plus bonuses for big pieces and new records.
        </Text>

        {/* Settings */}
        <Text style={[styles.section, styles.sectionAlone, { color: ui.textDim }]}>SETTINGS</Text>
        <View style={[styles.row, { backgroundColor: ui.surface, borderColor: ui.border }]}>
          <Text style={[styles.rowText, { color: ui.text }]}>Dark mode</Text>
          <Switch value={darkMode} onValueChange={(v) => s.update({ darkMode: v })} />
        </View>

        <Text style={[styles.credit, { color: ui.textDim }]}>
          Emoji graphics: Twemoji by Twitter, Inc and contributors, licensed CC-BY 4.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 18, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  title: { fontSize: 30, fontWeight: '900' },

  hero: { marginTop: 18, borderRadius: 24, borderWidth: 1, padding: 18, alignItems: 'center' },
  heroLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  heroTitle: { fontSize: 28, fontWeight: '900', marginTop: 2 },
  heroStrip: { marginVertical: 14 },
  play: { alignSelf: 'stretch', paddingVertical: 16, borderRadius: 18, alignItems: 'center' },
  playText: { fontSize: 22, fontWeight: '900' },
  best: { fontSize: 15, fontWeight: '600', marginTop: 12, textAlign: 'center' },

  daily: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  dailyTitle: { fontSize: 16, fontWeight: '800' },
  dailyText: { fontSize: 13, marginTop: 2 },
  claim: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12 },
  claimText: { fontSize: 15, fontWeight: '800' },

  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 26, marginBottom: 10 },
  section: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  sectionAlone: { marginTop: 26, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: { width: '48.5%', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 12, alignItems: 'center' },
  cardPieces: { flexDirection: 'row', alignItems: 'flex-end', height: 54, gap: 2 },
  cardTitle: { fontSize: 17, fontWeight: '800', marginTop: 8 },
  badge: { fontSize: 13, fontWeight: '800', marginTop: 6, height: 26, lineHeight: 26 },
  price: {
    marginTop: 6,
    height: 26,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  lock: { fontSize: 12 },
  priceText: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  hint: { fontSize: 13, textAlign: 'center', marginTop: 12 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  rowText: { fontSize: 16, fontWeight: '600' },
  credit: { fontSize: 11, textAlign: 'center', marginTop: 24 },
});
