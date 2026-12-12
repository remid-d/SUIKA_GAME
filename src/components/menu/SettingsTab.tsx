import { StyleSheet, Switch, Text, View } from 'react-native';
import { feedback } from '../../game/feedback';
import { useSettings, type Settings } from '../../settings/SettingsContext';

/** Sound, vibration and display options. */
export function SettingsTab() {
  const s = useSettings();
  const { ui } = s;

  const toggle = (key: 'sound' | 'vibration' | 'darkMode', value: boolean) => {
    s.update({ [key]: value } as Partial<Settings>);
    // Let the player hear / feel the change right away.
    setTimeout(() => {
      if (key === 'sound' && value) feedback.merge(3);
      if (key === 'vibration' && value) feedback.tap();
    }, 50);
  };

  const rows: { key: 'sound' | 'vibration' | 'darkMode'; label: string; hint: string }[] = [
    { key: 'sound', label: 'Sound', hint: 'Drops, merges and coins' },
    { key: 'vibration', label: 'Vibration', hint: 'Light buzz on merges' },
    { key: 'darkMode', label: 'Dark mode', hint: 'Darker menus and game background' },
  ];

  return (
    <View>
      {rows.map((r) => (
        <View key={r.key} style={[styles.row, { backgroundColor: ui.surface, borderColor: ui.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: ui.text }]}>{r.label}</Text>
            <Text style={[styles.hint, { color: ui.textDim }]}>{r.hint}</Text>
          </View>
          <Switch value={s[r.key]} onValueChange={(v) => toggle(r.key, v)} />
        </View>
      ))}

      <Text style={[styles.credit, { color: ui.textDim }]}>
        Emoji graphics: Twemoji by Twitter, Inc and contributors, licensed CC-BY 4.0
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  label: { fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 13, marginTop: 2 },
  credit: { fontSize: 11, textAlign: 'center', marginTop: 24 },
});
