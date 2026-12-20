import { Skia, type SkImage } from '@shopify/react-native-skia';
import { EMOJI_PNG } from './emojiData';
import type { ThemeId } from './themes';

/**
 * Twemoji image used for a piece, or null when no emoji fits (the piece is then drawn in code).
 * `round`: the emoji is itself a ball and fills the whole piece; otherwise it sits on a light disc.
 */
type EmojiSpec = { code: string; round: boolean } | null;

const e = (code: string, round = false): EmojiSpec => ({ code, round });

const EMOJI: Record<ThemeId, EmojiSpec[]> = {
  //       0 Asteroid  1 Moon             2 Mercury 3 Mars 4 Venus 5 Earth          6 Neptune 7 Uranus 8 Saturn     9 Jupiter 10 Sun
  space: [e('1faa8'), e('1f315', true), null, null, null, e('1f30d', true), null, null, e('1fa90'), null, e('1f31e', true)],
  //       Plankton    Shrimp      Clownfish   Crab        Jellyfish   Pufferfish  Octopus     Turtle      Dolphin     Shark       Whale
  ocean: [e('1f9a0'), e('1f990'), e('1f420'), e('1f980'), e('1fabc'), e('1f421'), e('1f419'), e('1f422'), e('1f42c'), e('1f988'), e('1f433')],
  // Only the diamond has an emoji.
  gems: [null, null, null, null, null, null, null, null, null, null, e('1f48e')],
  //        Mouse       Hamster     Rabbit      Cat         Fox         Dog         Panda       Lion        Bear        Hippo       Elephant
  animals: [e('1f42d'), e('1f439'), e('1f430'), e('1f431'), e('1f98a'), e('1f436'), e('1f43c'), e('1f981'), e('1f43b'), e('1f99b'), e('1f418')],
  //       Ping-pong Golf  Pool              Tennis            Baseball         Softball          Volleyball        Soccer           Basketball        Beach Exercise
  sports: [null, null, e('1f3b1', true), e('1f3be', true), e('26be', true), e('1f94e', true), e('1f3d0', true), e('26bd', true), e('1f3c0', true), null, null],
  // Fruits are all drawn in code (decor.ts).
  fruits: [null, null, null, null, null, null, null, null, null, null, null],
  // Monkeys are pictures only (pieceImages.ts); plain discs while they load.
  monkeys: [null, null, null, null, null, null, null, null, null, null, null],
  // Mimi boy is pictures only (pieceImages.ts); plain discs while they load.
  mimi: [null, null, null, null, null, null, null, null, null, null, null],
  // Manhattan is pictures only (pieceImages.ts); plain discs while they load.
  manhattan: [null, null, null, null, null, null, null, null, null, null, null],
};

export type PieceEmoji = { image: SkImage; round: boolean };

const images = new Map<string, SkImage | null>();

function imageFor(code: string): SkImage | null {
  let img = images.get(code);
  if (img === undefined) {
    const b64 = EMOJI_PNG[code];
    img = b64 ? Skia.Image.MakeImageFromEncoded(Skia.Data.fromBase64(b64)) : null;
    images.set(code, img);
  }
  return img;
}

/** The emoji image for a piece (decoded once, then cached), or null to draw it in code. */
export function emojiFor(themeId: ThemeId, tier: number): PieceEmoji | null {
  const spec = EMOJI[themeId][tier];
  if (!spec) return null;
  const image = imageFor(spec.code);
  return image ? { image, round: spec.round } : null;
}
