import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { feedback } from '../../game/feedback';
import { useSettings, type Settings } from '../../settings/SettingsContext';
import { ButtonLabel, Chunky, Sticker, T } from '../../ui/kit';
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
  // Secret code box: hidden until the credits line is tapped 5 times.
  const [taps, setTaps] = useState(0);
  const [code, setCode] = useState('');
  const showCode = taps >= 5;

  const redeem = () => {
    const coins = s.redeemCode(code);
    if (coins > 0) {
      feedback.coins();
      setCode('');
      Alert.alert('Cheat activated!', `+${coins.toLocaleString('en-US')} coins`);
    } else {
      feedback.nope();
    }
  };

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

      <Pressable onPress={() => setTaps((n) => n + 1)}>
        <T font="body" size={11} color={ui.textDim} style={styles.credit}>
          Emoji graphics: Twemoji by Twitter, Inc and contributors, licensed CC-BY 4.0
        </T>
      </Pressable>

      {showCode && (
        <Sticker color={CANDY.yellow} tilt={-1} style={styles.codeBox}>
          <T font="display" size={16} style={{ marginTop: 2 }}>
            🤫 Secret code
          </T>
          <View style={styles.codeRow}>
            <TextInput
              value={code}
              onChangeText={setCode}
              onSubmitEditing={redeem}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="Type a code"
              placeholderTextColor="#9A8BB0"
              style={styles.input}
            />
            <Chunky small color={CANDY.green} onPress={redeem}>
              <ButtonLabel size={16}>OK</ButtonLabel>
            </Chunky>
          </View>
        </Sticker>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 14 },
  credit: { textAlign: 'center', marginTop: 20, paddingVertical: 6 },
  codeBox: { marginTop: 16, padding: 14, gap: 10 },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: INK,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: 'Fredoka_600SemiBold',
    fontSize: 16,
    color: INK,
  },
});
