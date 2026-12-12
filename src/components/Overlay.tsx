import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ButtonLabel, Chunky, RainbowTitle, Sticker, T } from '../ui/kit';
import { PopIn, Wiggle } from '../ui/motion';
import { CANDY, INK, type Palette } from '../ui/palette';

/** Pause / game over card color: light in both modes so all text is black. */
export const PANEL = '#FFF7E8';
export const PANEL_DIM = '#7A6690';

export type OverlayButton = {
  label: string;
  onPress: () => void;
  color: string;
  badge?: number;
};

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
  const [skip, setSkip] = useState(false);
  return (
    // A touch anywhere ends the pop-in at once, so buttons are full size and in place for the tap
    // (the buttons are "forgiving": a tap during the animation is not lost).
    <View style={styles.backdrop} onTouchStart={() => setSkip(true)}>
      <PopIn finish={skip} from={0.5} style={styles.cardWrap}>
        <Sticker color={PANEL} style={styles.card} tilt={-1.5}>
          <View style={styles.title}>
            <View style={[styles.titleBand, { backgroundColor: CANDY.yellow }]} />
            <RainbowTitle text={title} size={40} color={INK} />
          </View>
          {children}
          {buttons.map((b, i) => (
            <PopIn finish={skip} key={b.label} delay={150 + i * 80} from={0.4}>
              <Chunky color={b.color} onPress={b.onPress} forgiving>
                <ButtonLabel size={22}>{b.label}</ButtonLabel>
                {!!b.badge && (
                  <Wiggle style={styles.badge}>
                    <T font="display" size={13} color="#FFFFFF" style={{ marginTop: 2 }}>
                      {b.badge}
                    </T>
                  </Wiggle>
                )}
              </Chunky>
            </PopIn>
          ))}
        </Sticker>
      </PopIn>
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
  cardWrap: { width: '100%', maxWidth: 360 },
  card: { padding: 20, gap: 12 },
  title: { marginBottom: 4, justifyContent: 'center' },
  titleBand: {
    position: 'absolute',
    left: 10,
    right: 10,
    height: 18,
    bottom: 6,
    borderRadius: 9,
    transform: [{ rotate: '-2deg' }],
  },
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
