import { StyleSheet, Switch, View } from 'react-native';
import { feedback } from '../../game/feedback';
import { useSettings, type Settings } from '../../settings/SettingsContext';
import { Sticker, T } from '../../ui/kit';
import { CANDY, INK } from '../../ui/palette';

type Key = 'sound' | 'vibration' | 'darkMode';

const ROWS: { key: Key; label: string; hint: string; icon: string; color: string }[] = [
  { key: 'sound', label: 'Sound', hint: 'Plops, pops and coins', icon: '🔊', color: CANDY.blue },
  { key: 'vibration', label: 'Vibration', hint: 'A little buzz on merges', icon: '📳', color: CANDY.pink },
  { key: 'darkMode', label: 'Dark mode', hint: 'Night colors for menus and game', icon: '🌙', color: CANDY.purple },
];

/** Sound, vibration and display options. */
export function SettingsTab() {
  const s = useSettings();
  const { ui } = s;

  const toggle = (key: Key, value: boolean) => {
    s.update({ [key]: value } as Partial<Settings>);
    // Let the player hear / feel the change right away.
    setTimeout(() => {
      if (key === 'sound' && value) feedback.merge(3);
      if (key === 'vibration' && value) feedback.tap();
    }, 50);
  };

  return (
    <View>
      {ROWS.map((r, i) => (
        <Sticker key={r.key} color={r.color} tilt={i % 2 ? 1 : -1} style={styles.row}>
          <T size={28}>{r.icon}</T>
          <View style={{ flex: 1 }}>
            <T font="display" size={19} style={{ marginTop: 3 }}>
              {r.label}
            </T>
            <T font="semi" size={13}>
              {r.hint}
            </T>
          </View>
          <Switch
            value={s[r.key]}
            onValueChange={(v) => toggle(r.key, v)}
            trackColor={{ false: '#FFFFFF', true: INK }}
            thumbColor={s[r.key] ? CANDY.yellow : '#D9D2E6'}
          />
        </Sticker>
      ))}

      <T font="body" size={11} color={ui.textDim} style={styles.credit}>
        Emoji graphics: Twemoji by Twitter, Inc and contributors, licensed CC-BY 4.0
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 14 },
  credit: { textAlign: 'center', marginTop: 20 },
});
