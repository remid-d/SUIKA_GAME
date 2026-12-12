// Small animation helpers for the cartoon UI (React Native Animated, native driver).

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Springs in when mounted: grows from small with a bounce and fades in.
 * Set `finish` to jump straight to the end (the player tapped during the animation).
 */
export function PopIn({
  children,
  delay = 0,
  from = 0.6,
  finish = false,
  style,
}: {
  children: ReactNode;
  delay?: number;
  /** Starting scale. */
  from?: number;
  finish?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!finish) return;
    v.stopAnimation();
    v.setValue(1);
  }, [finish, v]);
  useEffect(() => {
    if (finish) return;
    const anim = Animated.spring(v, { toValue: 1, delay, friction: 5, tension: 140, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [v, delay, finish]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Gives a quick bouncy "boing" every time `trigger` changes (scores, coins, next piece). */
export function Bump({
  children,
  trigger,
  amount = 0.25,
  style,
}: {
  children: ReactNode;
  trigger: unknown;
  /** Extra scale at the peak. */
  amount?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [v] = useState(() => new Animated.Value(0));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    v.setValue(1);
    const anim = Animated.spring(v, { toValue: 0, friction: 3, tension: 200, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [trigger, v]);
  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            { scale: v.interpolate({ inputRange: [-1, 0, 1], outputRange: [1 - amount, 1, 1 + amount] }) },
            { rotate: v.interpolate({ inputRange: [-1, 0, 1], outputRange: ['4deg', '0deg', '-4deg'] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Keeps gently pulsing and swaying, to draw the eye (badges, "new best"). */
export function Wiggle({
  children,
  scale = 0.08,
  tilt = 4,
  period = 900,
  style,
}: {
  children: ReactNode;
  scale?: number;
  tilt?: number;
  period?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const half = { duration: period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true };
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, ...half }),
        Animated.timing(v, { toValue: -1, ...half }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, period]);
  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            { scale: v.interpolate({ inputRange: [-1, 1], outputRange: [1, 1 + scale] }) },
            { rotate: v.interpolate({ inputRange: [-1, 1], outputRange: [`${-tilt}deg`, `${tilt}deg`] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
