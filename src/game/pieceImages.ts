// Pictures used for pieces instead of the code-drawn style (currently: the Fruits theme).
//
// Each PNG is square and transparent, with the fruit's body circle centered and
// spanning 1 / PIECE_IMAGE_PAD of the image width: the extra room keeps leaves,
// stems and crowns, which may stick out a little past the piece's physics circle.
// To change a picture, replace its PNG (same name, same framing) and reload.

import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useSyncExternalStore } from 'react';
import { Image } from 'react-native';
import type { ThemeId } from './themes';

/** Image half-size in piece radii (1 = the image fits the piece's circle exactly). */
export const PIECE_IMAGE_PAD = 1.35;

const SOURCES: Partial<Record<ThemeId, number[]>> = {
  fruits: [
    require('../../assets/pieces/fruits/01-blueberry.png'),
    require('../../assets/pieces/fruits/02-raspberry.png'),
    require('../../assets/pieces/fruits/03-lime.png'),
    require('../../assets/pieces/fruits/04-kiwi.png'),
    require('../../assets/pieces/fruits/05-lemon.png'),
    require('../../assets/pieces/fruits/06-plum.png'),
    require('../../assets/pieces/fruits/07-orange.png'),
    require('../../assets/pieces/fruits/08-pomegranate.png'),
    require('../../assets/pieces/fruits/09-grapefruit.png'),
    require('../../assets/pieces/fruits/10-coconut.png'),
    require('../../assets/pieces/fruits/11-pumpkin.png'),
  ],
};

const images: Partial<Record<ThemeId, (SkImage | null)[]>> = {};
let version = 0;
const listeners = new Set<() => void>();

// Start decoding at launch. Until a picture is ready, its piece is drawn in code.
for (const [id, list] of Object.entries(SOURCES) as [ThemeId, number[]][]) {
  const loaded: (SkImage | null)[] = list.map(() => null);
  images[id] = loaded;
  list.forEach((source, tier) => {
    const uri = Image.resolveAssetSource(source)?.uri;
    if (!uri) return;
    Skia.Data.fromURI(uri)
      .then((data) => {
        loaded[tier] = Skia.Image.MakeImageFromEncoded(data);
        version++;
        listeners.forEach((l) => l());
      })
      .catch((e) => console.warn(`Piece image ${id}/${tier} failed to load`, e));
  });
}

/** The picture for a piece, or null to draw it in code. */
export function pieceImage(theme: ThemeId, tier: number): SkImage | null {
  return images[theme]?.[tier] ?? null;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Changes each time a picture finishes loading: use it to redraw static previews. */
export function usePieceImagesVersion(): number {
  return useSyncExternalStore(subscribe, () => version);
}
