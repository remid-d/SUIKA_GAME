// Small UI kit for the cartoon look: fonts, text, sticker cards, chunky buttons, rainbow titles.

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { feedback } from '../game/feedback';
import { CANDY_LIST, INK } from './palette';

/** Font family names, as loaded in app/_layout.tsx. One family per weight (no fontWeight needed). */
export const FONTS = {
  display: 'LuckiestGuy_400Regular',
  bold: 'Fredoka_700Bold',
  semi: 'Fredoka_600SemiBold',
  body: 'Fredoka_500Medium',
};

type TProps = {
  children: ReactNode;
  font?: keyof typeof FONTS;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
};

/** Text in the app's fonts. */
export function T({ children, font = 'body', size = 15, color = INK, style, numberOfLines }: TProps) {
  return (
    <Text numberOfLines={numberOfLines} style={[{ fontFamily: FONTS[font], fontSize: size, color }, style]}>
      {children}
    </Text>
  );
}

/** Big cartoon text with a hard dark shadow (scores, headings on dark backgrounds). */
export function Shout({ children, size = 34, color = '#FFFFFF', style }: Omit<TProps, 'font'>) {
  return (
    <Text
      style={[
        {
          fontFamily: FONTS.display,
          fontSize: size,
          color,
          textShadowColor: INK,
          textShadowOffset: { width: 0, height: Math.max(2, size * 0.08) },
          textShadowRadius: 1,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** Wobbly title: letters tilt left/right. Each letter in another candy color, or all in `color`. */
export function RainbowTitle({
  text,
  size = 34,
  offset = 0,
  color: single,
}: {
  text: string;
  size?: number;
  offset?: number;
  color?: string;
}) {
  let n = offset;
  return (
    <View style={styles.rainbow}>
      {[...text].map((ch, i) => {
        if (ch === ' ') return <View key={i} style={{ width: size * 0.3 }} />;
        const color = CANDY_LIST[n % CANDY_LIST.length];
        const tilt = n % 2 ? 5 : -5;
        n++;
        if (single)
          return (
            <T key={i} font="display" size={size} color={single} style={{ transform: [{ rotate: `${tilt}deg` }] }}>
              {ch}
            </T>
          );
        return (
          <Shout key={i} size={size} color={color} style={{ transform: [{ rotate: `${tilt}deg` }] }}>
            {ch}
          </Shout>
        );
      })}
    </View>
  );
}

/** A colored card with a thick ink outline and a hard "3D" bottom edge. */
export function Sticker({
  color,
  children,
  style,
  tilt = 0,
}: {
  color: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tilt?: number;
}) {
  return (
    <View
      style={[styles.sticker, { backgroundColor: color }, tilt ? { transform: [{ rotate: `${tilt}deg` }] } : null, style]}
    >
      {children}
    </View>
  );
}

/** A heading on a candy label: black text that reads on any background. */
export function Tag({
  children,
  color,
  size = 20,
  tilt = 0,
  style,
}: {
  children: ReactNode;
  color: string;
  size?: number;
  tilt?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Sticker color={color} tilt={tilt} style={[styles.tag, { borderRadius: size * 0.7 }, style]}>
      <T font="display" size={size} style={{ lineHeight: size * 1.3, paddingTop: size * 0.15 }}>
        {children}
      </T>
    </Sticker>
  );
}

/** Big round button that sinks when pressed. */
export function Chunky({
  color,
  onPress,
  children,
  style,
  small = false,
  disabled = false,
  forgiving = false,
  faceStyle,
}: {
  color: string;
  onPress: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  disabled?: boolean;
  /**
   * Keep the press even if the finger seems to leave the button. For buttons inside a
   * pop-in animation: React Native checks the finger against the button's size at the
   * start of the animation, so without this a tap during it can be dropped.
   */
  forgiving?: boolean;
  /** Extra style for the colored face (e.g. a fixed size). */
  faceStyle?: StyleProp<ViewStyle>;
}) {
  const depth = small ? 3 : 5;
  return (
    <Pressable
      disabled={disabled}
      hitSlop={small ? 10 : 4}
      pressRetentionOffset={forgiving ? 400 : undefined}
      onPress={() => {
        feedback.tap();
        onPress();
      }}
      style={[styles.chunkyBase, { paddingTop: 0, borderRadius: small ? 14 : 20 }, style]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.chunky,
            {
              backgroundColor: color,
              borderRadius: small ? 14 : 20,
              paddingVertical: small ? 7 : 13,
              paddingHorizontal: small ? 12 : 18,
              borderBottomWidth: pressed ? 3 : 3 + depth,
              marginTop: pressed ? depth : 0,
              opacity: disabled ? 0.5 : 1,
            },
            faceStyle,
          ]}
        >
          {children}
        </View>
      )}
    </Pressable>
  );
}

/** Text for inside a Chunky button. */
export function ButtonLabel({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <T font="display" size={size} style={styles.buttonLabel}>
      {children}
    </T>
  );
}

const styles = StyleSheet.create({
  rainbow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 2, borderBottomWidth: 5 },
  sticker: {
    borderWidth: 3,
    borderBottomWidth: 7,
    borderColor: INK,
    borderRadius: 20,
  },
  chunkyBase: {},
  chunky: {
    borderWidth: 3,
    borderColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  buttonLabel: { letterSpacing: 0.5, marginTop: 3 },
});
