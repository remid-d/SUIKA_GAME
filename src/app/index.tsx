import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TierStrip } from '../components/PieceIcon';
import { sceneFor, THEME_LIST } from '../game/themes';
import { useSettings } from '../settings/SettingsContext';

const PREVIEW_TIERS = [0, 2, 4, 6, 8, 10];

/** Main menu: play, pick a theme, settings. */
export default function MenuScreen() {
  const { themeId, darkMode, best, ui, update } = useSettings();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: ui.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: ui.text }]}>Merge Drop</Text>
        <Text style={[styles.subtitle, { color: ui.textDim }]}>
          Drop pieces. Match two to make a bigger one.
        </Text>

        <Pressable
          onPress={() => router.push('/game')}
          style={({ pressed }) => [styles.play, { backgroundColor: ui.accent, opacity: pressed ? 0.8 : 1 }]}
        >
          <Text style={[styles.playText, { color: ui.onAccent }]}>Play</Text>
        </Pressable>

        {best > 0 && (
          <Text style={[styles.best, { color: ui.textDim }]}>
            Best score: <Text style={{ color: ui.text, fontWeight: '800' }}>{best}</Text>
          </Text>
        )}

        <Text style={[styles.section, { color: ui.textDim }]}>THEME</Text>
        {THEME_LIST.map((t) => {
          const active = t.id === themeId;
          return (
            <Pressable
              key={t.id}
              onPress={() => update({ themeId: t.id })}
              style={[
                styles.card,
                {
                  backgroundColor: sceneFor(t, darkMode).container,
                  borderColor: active ? ui.accent : ui.border,
                  borderWidth: active ? 3 : 1,
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: darkMode ? '#fff' : '#1D1D24' }]}>{t.label}</Text>
              <TierStrip tiers={PREVIEW_TIERS} theme={t} height={32} />
            </Pressable>
          );
        })}

        <Text style={[styles.section, { color: ui.textDim }]}>SETTINGS</Text>
        <View style={[styles.row, { backgroundColor: ui.surface, borderColor: ui.border }]}>
          <Text style={[styles.rowText, { color: ui.text }]}>Dark mode</Text>
          <Switch value={darkMode} onValueChange={(v) => update({ darkMode: v })} />
        </View>

        <Text style={[styles.credit, { color: ui.textDim }]}>
          Emoji graphics: Twemoji by Twitter, Inc and contributors, licensed CC-BY 4.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  credit: { fontSize: 11, textAlign: 'center', marginTop: 24 },
  screen: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 40, fontWeight: '800', textAlign: 'center', marginTop: 16 },
  subtitle: { fontSize: 15, textAlign: 'center', marginTop: 6 },
  play: { marginTop: 28, paddingVertical: 18, borderRadius: 18, alignItems: 'center' },
  playText: { fontSize: 22, fontWeight: '800' },
  best: { fontSize: 16, textAlign: 'center', marginTop: 12 },
  section: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2, marginTop: 28, marginBottom: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    marginBottom: 10,
  },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  rowText: { fontSize: 16, fontWeight: '600' },
});
