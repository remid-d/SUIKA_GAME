// Pictures used for pieces instead of the code-drawn style (all themes; the code-drawn style is the fallback while they load).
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
  animals: {
    pad: 1.06, // ears and the panda's bamboo
    sources: [
      require('../../assets/pieces/animals/01-mouse.png'),
      require('../../assets/pieces/animals/02-hamster.png'),
      require('../../assets/pieces/animals/03-rabbit.png'),
      require('../../assets/pieces/animals/04-cat.png'),
      require('../../assets/pieces/animals/05-fox.png'),
      require('../../assets/pieces/animals/06-dog.png'),
      require('../../assets/pieces/animals/07-panda.png'),
      require('../../assets/pieces/animals/08-lion.png'),
      require('../../assets/pieces/animals/09-bear.png'),
      require('../../assets/pieces/animals/10-hippo.png'),
      require('../../assets/pieces/animals/11-elephant.png'),
    ],
  },
  space: {
    pad: 1, // round planets
    sources: [
      require('../../assets/pieces/space/01-asteroid.png'),
      require('../../assets/pieces/space/02-moon.png'),
      require('../../assets/pieces/space/03-mercury.png'),
      require('../../assets/pieces/space/04-mars.png'),
      require('../../assets/pieces/space/05-venus.png'),
      require('../../assets/pieces/space/06-earth.png'),
      require('../../assets/pieces/space/07-neptune.png'),
      require('../../assets/pieces/space/08-uranus.png'),
      require('../../assets/pieces/space/09-saturn.png'),
      require('../../assets/pieces/space/10-jupiter.png'),
      require('../../assets/pieces/space/11-sun.png'),
    ],
  },
  gems: {
    pad: 1, // round cut stones
    sources: [
      require('../../assets/pieces/gems/01-quartz.png'),
      require('../../assets/pieces/gems/02-amethyst.png'),
      require('../../assets/pieces/gems/03-topaz.png'),
      require('../../assets/pieces/gems/04-citrine.png'),
      require('../../assets/pieces/gems/05-peridot.png'),
      require('../../assets/pieces/gems/06-emerald.png'),
      require('../../assets/pieces/gems/07-aquamarine.png'),
      require('../../assets/pieces/gems/08-sapphire.png'),
      require('../../assets/pieces/gems/09-ruby.png'),
      require('../../assets/pieces/gems/10-opal.png'),
      require('../../assets/pieces/gems/11-diamond.png'),
    ],
  },
  monkeys: {
    pad: 1.06, // ears stick out a little
    sources: [
      require('../../assets/pieces/monkeys/01-marmoset.png'),
      require('../../assets/pieces/monkeys/02-tamarin.png'),
      require('../../assets/pieces/monkeys/03-squirrel-monkey.png'),
      require('../../assets/pieces/monkeys/04-lemur.png'),
      require('../../assets/pieces/monkeys/05-capuchin.png'),
      require('../../assets/pieces/monkeys/06-macaque.png'),
      require('../../assets/pieces/monkeys/07-gibbon.png'),
      require('../../assets/pieces/monkeys/08-mandrill.png'),
      require('../../assets/pieces/monkeys/09-chimpanzee.png'),
      require('../../assets/pieces/monkeys/10-orangutan.png'),
      require('../../assets/pieces/monkeys/11-gorilla.png'),
    ],
  },
  mimi: {
    pad: 1, // round photos, exactly the piece's circle
    sources: [
      require('../../assets/pieces/mimi/01-mimi.png'),
      require('../../assets/pieces/mimi/02-mimi.png'),
      require('../../assets/pieces/mimi/03-mimi.png'),
      require('../../assets/pieces/mimi/04-mimi.png'),
      require('../../assets/pieces/mimi/05-mimi.png'),
      require('../../assets/pieces/mimi/06-mimi.png'),
      require('../../assets/pieces/mimi/07-mimi.png'),
      require('../../assets/pieces/mimi/08-mimi.png'),
      require('../../assets/pieces/mimi/09-mimi.png'),
      require('../../assets/pieces/mimi/10-mimi.png'),
      require('../../assets/pieces/mimi/11-mimi.png'),
    ],
  },
  manhattan: {
    pad: 1, // round photos, exactly the piece's circle
    sources: [
      require('../../assets/pieces/manhattan/01-manhattan.png'),
      require('../../assets/pieces/manhattan/02-manhattan.png'),
      require('../../assets/pieces/manhattan/03-manhattan.png'),
      require('../../assets/pieces/manhattan/04-manhattan.png'),
      require('../../assets/pieces/manhattan/05-manhattan.png'),
      require('../../assets/pieces/manhattan/06-manhattan.png'),
      require('../../assets/pieces/manhattan/07-manhattan.png'),
      require('../../assets/pieces/manhattan/08-manhattan.png'),
      require('../../assets/pieces/manhattan/09-manhattan.png'),
      require('../../assets/pieces/manhattan/10-manhattan.png'),
      require('../../assets/pieces/manhattan/11-manhattan.png'),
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
