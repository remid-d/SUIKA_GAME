import { StyleSheet, Text, View } from 'react-native';
import { THEMES } from '../../game/themes';
import { useSettings } from '../../settings/SettingsContext';
import { PieceIcon } from '../PieceIcon';

/** Collection of the pieces created with the current theme, plus scores. */
export function RecordsTab() {
  const s = useSettings();
  const { ui } = s;
  const theme = THEMES[s.themeId];
  const rec = s.records[s.themeId];
  const made = rec?.made ?? [];
  const found = theme.tiers.filter((_, i) => (made[i] ?? 0) > 0).length;

  return (
    <View>
      <View style={styles.stats}>
        <Stat label={`BEST · ${theme.label.toUpperCase()}`} value={rec?.best ?? 0} ui={ui} />
        <Stat label="BEST · ALL THEMES" value={s.best} ui={ui} />
      </View>
      <View style={styles.stats}>
        <Stat label="GAMES" value={s.life.games} ui={ui} />
        <Stat label="MERGES" value={s.life.merges} ui={ui} />
        <Stat label="BEST COMBO" value={s.life.bestCombo > 0 ? `×${s.life.bestCombo}` : '–'} ui={ui} />
      </View>

      <View style={styles.titleRow}>
        <Text style={[styles.section, { color: ui.textDim }]}>{theme.label.toUpperCase()} COLLECTION</Text>
        <Text style={[styles.section, { color: ui.textDim }]}>
          {found}/{theme.tiers.length}
        </Text>
      </View>
      <View style={[styles.bar, { backgroundColor: ui.surfaceAlt }]}>
        <View style={[styles.barFill, { backgroundColor: ui.accent, width: `${(found / theme.tiers.length) * 100}%` }]} />
      </View>

      <View style={styles.grid}>
        {theme.tiers.map((t, i) => {
          const count = made[i] ?? 0;
          const known = count > 0;
          return (
            <View key={i} style={[styles.cell, { backgroundColor: ui.surface, borderColor: ui.border }]}>
              <Text style={[styles.size, { color: ui.textDim }]}>#{i + 1}</Text>
              <View style={!known && styles.unknown}>
                <PieceIcon tier={i} theme={theme} size={52} />
              </View>
              <Text style={[styles.name, { color: known ? ui.text : ui.textDim }]} numberOfLines={1}>
                {known ? t.name : '???'}
              </Text>
              <Text style={[styles.count, { color: ui.textDim }]}>{known ? `×${count}` : 'not made yet'}</Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.hint, { color: ui.textDim }]}>
        Each theme has its own collection. Change theme in the Shop to fill another one.
      </Text>
    </View>
  );
}

function Stat({ label, value, ui }: { label: string; value: number | string; ui: ReturnType<typeof useSettings>['ui'] }) {
  return (
    <View style={[styles.stat, { backgroundColor: ui.surface, borderColor: ui.border }]}>
      <Text style={[styles.statLabel, { color: ui.textDim }]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.statValue, { color: ui.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  stat: { flex: 1, borderRadius: 14, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 12 },
  statLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  statValue: { fontSize: 22, fontWeight: '900', marginTop: 2, fontVariant: ['tabular-nums'] },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, marginBottom: 8 },
  section: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 14 },
  barFill: { height: 8, borderRadius: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '31%', flexGrow: 1, borderRadius: 16, borderWidth: 1, padding: 10, alignItems: 'center' },
  size: { alignSelf: 'flex-start', fontSize: 11, fontWeight: '800' },
  unknown: { opacity: 0.12 },
  name: { fontSize: 13, fontWeight: '800', marginTop: 6 },
  count: { fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] },
  hint: { fontSize: 13, textAlign: 'center', marginTop: 14 },
});
