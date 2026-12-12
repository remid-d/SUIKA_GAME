import { Canvas, Picture } from '@shopify/react-native-skia';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { PHYSICS } from '../game/config';
import type { GameEngine } from '../game/engine';
import { computeLayout, drawFrame, emptyPicture, screenToWorldX, type Layout } from '../game/render';
import type { Scene, Theme } from '../game/themes';

type Props = {
  theme: Theme;
  scene: Scene;
  engine: GameEngine;
  /** Called after a piece is actually dropped (not during the cooldown). */
  onDrop?: () => void;
};

/**
 * Runs the game loop and draws the world.
 * Physics runs on the JS thread at a fixed 60 Hz; each frame is recorded into a
 * Skia Picture and handed to the canvas through a shared value, so React does
 * not re-render every frame.
 *
 * Controls: touch and drag to aim, lift your finger to drop.
 */
export function GameCanvas({ theme, scene, engine, onDrop }: Props) {
  const [layout, setLayout] = useState<Layout | null>(null);
  const picture = useSharedValue(emptyPicture());
  /** Screen x of this view's left edge, captured when a touch starts. */
  const viewPageX = useRef(0);
  const look = useRef({ theme, scene });
  useEffect(() => {
    look.current = { theme, scene };
  }, [theme, scene]);

  useEffect(() => {
    if (!layout) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      acc += Math.min(now - last, 250);
      last = now;
      let steps = 0;
      while (acc >= PHYSICS.stepMs && steps < PHYSICS.maxStepsPerFrame) {
        engine.step(PHYSICS.stepMs);
        acc -= PHYSICS.stepMs;
        steps++;
      }
      if (steps === PHYSICS.maxStepsPerFrame) acc = 0;

      const pieces = engine.pieces();
      const held = engine.held();
      const guideToY = held ? engine.surfaceBelow(held.x, pieces) : 0;
      picture.value = drawFrame(
        { pieces, held, guideToY, bursts: engine.effects(), danger: engine.danger(), touching: engine.touchingLine(), time: engine.now() },
        look.current.theme,
        look.current.scene,
        layout,
      );
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [layout, engine, picture]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setLayout(computeLayout(width, height));
  };

  const aimAt = (e: GestureResponderEvent) => {
    if (layout) engine.aim(screenToWorldX(layout, e.nativeEvent.pageX - viewPageX.current));
  };

  const onGrant = (e: GestureResponderEvent) => {
    // At touch start the target is this view (the canvas ignores touches), so locationX is local.
    viewPageX.current = e.nativeEvent.pageX - e.nativeEvent.locationX;
    aimAt(e);
  };

  const onRelease = (e: GestureResponderEvent) => {
    aimAt(e);
    if (engine.release()) onDrop?.();
  };

  return (
    <View
      style={styles.fill}
      onLayout={onLayout}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={onGrant}
      onResponderMove={aimAt}
      onResponderRelease={onRelease}
    >
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
