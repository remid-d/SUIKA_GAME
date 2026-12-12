import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Palette } from '../ui/palette';

export type OverlayButton = { label: string; onPress: () => void; primary?: boolean };

/** Dimmed panel shown over the game (pause, game over). */
export function Overlay({
  title,
  ui,
  buttons,
  children,
}: {
  title: string;
  ui: Palette;
  buttons: OverlayButton[];
  children?: ReactNode;
}) {
  return (
    <View style={styles.backdrop}>
      <View style={[styles.card, { backgroundColor: ui.surface, borderColor: ui.border }]}>
        <Text style={[styles.title, { color: ui.text }]}>{title}</Text>
        {children}
        {buttons.map((b) => (
          <Pressable
            key={b.label}
            onPress={b.onPress}
            style={({ pressed }) => [
              styles.button,
              b.primary
                ? { backgroundColor: ui.accent }
                : { backgroundColor: ui.surfaceAlt, borderColor: ui.border, borderWidth: 1 },
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={[styles.buttonText, { color: b.primary ? ui.onAccent : ui.text }]}>{b.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  card: { width: '100%', maxWidth: 360, borderRadius: 22, borderWidth: 1, padding: 22, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
  button: { paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  buttonText: { fontSize: 18, fontWeight: '800' },
});
