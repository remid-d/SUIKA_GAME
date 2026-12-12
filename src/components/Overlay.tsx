import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ButtonLabel, Chunky, RainbowTitle, Sticker, T } from '../ui/kit';
import { INK, type Palette } from '../ui/palette';

export type OverlayButton = { label: string; onPress: () => void; color: string; badge?: number };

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
      <Sticker color={ui.surface} style={styles.card} tilt={-1.5}>
        <View style={styles.title}>
          <RainbowTitle text={title} size={40} />
        </View>
        {children}
        {buttons.map((b) => (
          <Chunky key={b.label} color={b.color} onPress={b.onPress}>
            <ButtonLabel size={22}>{b.label}</ButtonLabel>
            {!!b.badge && (
              <View style={styles.badge}>
                <T font="display" size={13} color="#FFFFFF" style={{ marginTop: 2 }}>
                  {b.badge}
                </T>
              </View>
            )}
          </Chunky>
        ))}
      </Sticker>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(20,8,40,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 26,
  },
  card: { width: '100%', maxWidth: 360, padding: 20, gap: 12 },
  title: { marginBottom: 4 },
  badge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 5,
    backgroundColor: '#FF3B5C',
    borderWidth: 2,
    borderColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
