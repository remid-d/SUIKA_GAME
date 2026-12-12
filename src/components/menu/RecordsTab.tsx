import { StyleSheet, View } from 'react-native';
import { THEMES } from '../../game/themes';
import { useSettings } from '../../settings/SettingsContext';
import { Sticker, T, Tag } from '../../ui/kit';
import { CANDY, CANDY_LIST, INK } from '../../ui/palette';
import { PieceIcon } from '../PieceIcon';

const DIM = '#9A8BB0';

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
        <Stat label={theme.label} sub="best" value={rec?.best ?? 0} color={CANDY.yellow} tilt={-2} />
        <Stat label="All themes" sub="best" value={s.best} color={CANDY.pink} tilt={1.5} />
      </View>
      <View style={styles.stats}>
        <Stat label="Games" value={s.life.games} color={CANDY.blue} tilt={1} />
        <Stat label="Merges" value={s.life.merges} color={CANDY.green} tilt={-1.5} />
        <Stat label="Combo" value={s.life.bestCombo > 0 ? `×${s.life.bestCombo}` : '–'} color={CANDY.orange} tilt={2} />
      </View>

      <View style={styles.titleRow}>
        <Tag color={CANDY.blue} size={18} tilt={-2}>
          {theme.label} collection
        </Tag>
        <Tag color="#FFFFFF" size={18} tilt={2}>
          {found}/{theme.tiers.length}
        </Tag>
      </View>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${(found / theme.tiers.length) * 100}%` }]} />
      </View>

      <View style={styles.grid}>
        {theme.tiers.map((t, i) => {
          const count = made[i] ?? 0;
          const known = count > 0;
          return (
            <Sticker
              key={i}
              color={known ? CANDY_LIST[i % CANDY_LIST.length] : '#FFFFFF'}
              tilt={i % 2 ? 1.5 : -1.5}
              style={styles.cell}
            >
              <View style={styles.sizeTag}>
                <T font="display" size={11} color="#FFFFFF" style={{ marginTop: 2 }}>
                  #{i + 1}
                </T>
              </View>
              <View style={!known && styles.unknown}>
                <PieceIcon tier={i} theme={theme} size={52} />
              </View>
              <T font="bold" size={13} color={known ? INK : DIM} numberOfLines={1} style={styles.name}>
                {known ? t.name : '???'}
              </T>
              <T font="display" size={13} color={known ? INK : DIM}>
                {known ? `×${count}` : 'not yet'}
              </T>
            </Sticker>
          );
        })}
      </View>
      <T font="semi" size={13} color={ui.textDim} style={styles.hint}>
        Each theme has its own collection. Change theme in the Shop to fill another one!
      </T>
    </View>
  );
}

function Stat({ label, sub, value, color, tilt }: { label: string; sub?: string; value: number | string; color: string; tilt: number }) {
  return (
    <Sticker color={color} tilt={tilt} style={styles.stat}>
      <T font="bold" size={12} numberOfLines={1}>
        {label}
        {sub ? ` · ${sub}` : ''}
      </T>
      <T font="display" size={24} style={{ marginTop: 4 }}>
        {value}
      </T>
    </Sticker>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  stat: { flex: 1, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 8 },
  bar: {
    height: 16,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: INK,
    backgroundColor: '#FFFFFF',
  },
  barFill: { height: '100%', backgroundColor: CANDY.green },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '31%', flexGrow: 1, padding: 8, alignItems: 'center', borderRadius: 18 },
  sizeTag: {
    alignSelf: 'flex-start',
    backgroundColor: INK,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  unknown: { opacity: 0.15 },
  name: { marginTop: 4 },
  hint: { textAlign: 'center', marginTop: 16 },
});
