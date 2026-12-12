// Pictures used for pieces instead of the code-drawn style (Fruits, Sports and Ocean themes).
//
// Each PNG is square and transparent, with the subject's body circle centered.
// `pad` is the image half-size in piece radii: 1 means the picture is exactly the
// piece's circle (round balls); more leaves room for leaves, stems and crowns,
// which then stick out a little past the physics circle.
// To change a picture, replace its PNG (same name, same framing) and reload.

import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useSyncExternalStore } from 'react';
import { Image } from 'react-native';
import type { ThemeId } from './themes';

type PictureSet = { pad: number; sources: number[] };

const SETS: Partial<Record<ThemeId, PictureSet>> = {
  fruits: {
    pad: 1.46, // the plum's leaf is the farthest part
    sources: [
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
  },
  sports: {
    pad: 1,
    sources: [
      require('../../assets/pieces/sports/01-ping-pong.png'),
      require('../../assets/pieces/sports/02-golf.png'),
      require('../../assets/pieces/sports/03-pool.png'),
      require('../../assets/pieces/sports/04-tennis.png'),
      require('../../assets/pieces/sports/05-baseball.png'),
      require('../../assets/pieces/sports/06-softball.png'),
      require('../../assets/pieces/sports/07-volleyball.png'),
      require('../../assets/pieces/sports/08-soccer.png'),
      require('../../assets/pieces/sports/09-basketball.png'),
      require('../../assets/pieces/sports/10-beach.png'),
      require('../../assets/pieces/sports/11-exercise.png'),
    ],
  },
  ocean: {
    pad: 1.18, // the pufferfish's side fins are the farthest part
    sources: [
      require('../../assets/pieces/ocean/01-plankton.png'),
      require('../../assets/pieces/ocean/02-shrimp.png'),
      require('../../assets/pieces/ocean/03-clownfish.png'),
      require('../../assets/pieces/ocean/04-crab.png'),
      require('../../assets/pieces/ocean/05-jellyfish.png'),
      require('../../assets/pieces/ocean/06-pufferfish.png'),
      require('../../assets/pieces/ocean/07-octopus.png'),
      require('../../assets/pieces/ocean/08-turtle.png'),
      require('../../assets/pieces/ocean/09-dolphin.png'),
      require('../../assets/pieces/ocean/10-shark.png'),
      require('../../assets/pieces/ocean/11-whale.png'),
    ],
  },
};

export type PiecePicture = { image: SkImage; pad: number };

const pictures: Partial<Record<ThemeId, (PiecePicture | null)[]>> = {};
let version = 0;
const listeners = new Set<() => void>();

// Start decoding at launch. Until a picture is ready, its piece is drawn in code.
for (const [id, set] of Object.entries(SETS) as [ThemeId, PictureSet][]) {
  const loaded: (PiecePicture | null)[] = set.sources.map(() => null);
  pictures[id] = loaded;
  set.sources.forEach((source, tier) => {
    const uri = Image.resolveAssetSource(source)?.uri;
    if (!uri) return;
    Skia.Data.fromURI(uri)
      .then((data) => {
        const image = Skia.Image.MakeImageFromEncoded(data);
        if (!image) return;
        loaded[tier] = { image, pad: set.pad };
        version++;
        listeners.forEach((l) => l());
      })
      .catch((e) => console.warn(`Piece picture ${id}/${tier} failed to load`, e));
  });
}

/** The picture for a piece, or null to draw it in code. */
export function piecePicture(theme: ThemeId, tier: number): PiecePicture | null {
  return pictures[theme]?.[tier] ?? null;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Changes each time a picture finishes loading: use it to redraw static previews. */
export function usePieceImagesVersion(): number {
  return useSyncExternalStore(subscribe, () => version);
}
