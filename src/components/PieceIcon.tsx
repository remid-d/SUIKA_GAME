import { Canvas, Picture } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { pieceIconPicture, tierStripPicture } from '../game/render';
import type { Theme } from '../game/themes';

/** One piece, drawn exactly like in the game. */
export function PieceIcon({ tier, theme, size }: { tier: number; theme: Theme; size: number }) {
  const picture = useMemo(() => pieceIconPicture(tier, theme, size), [tier, theme, size]);
  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  );
}

/** A row of growing pieces, to preview a theme. */
export function TierStrip({ tiers, theme, height }: { tiers: number[]; theme: Theme; height: number }) {
  const picture = useMemo(() => tierStripPicture(tiers, theme, height), [tiers, theme, height]);
  return (
    <Canvas style={{ width: tiers.length * height, height }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  );
}
