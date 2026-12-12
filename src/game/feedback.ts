// Sound effects and vibrations, both switchable in the settings.
// Call setFeedbackOptions() whenever the settings change; the game just calls the play functions.

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

let soundOn = true;
let vibrationOn = false;

export function setFeedbackOptions(options: { sound: boolean; vibration: boolean }) {
  soundOn = options.sound;
  vibrationOn = options.vibration;
}

// ---------- Sound ----------

const SOURCES = {
  drop: require('../../assets/sounds/drop.wav'),
  mergeSmall: require('../../assets/sounds/merge-small.wav'),
  mergeMedium: require('../../assets/sounds/merge-medium.wav'),
  mergeBig: require('../../assets/sounds/merge-big.wav'),
  coin: require('../../assets/sounds/coin.wav'),
  gameover: require('../../assets/sounds/gameover.wav'),
};
type SoundName = keyof typeof SOURCES;

/** A few players per sound, used in turn, so quick repeats (combos) overlap instead of cutting each other. */
const VOICES = 3;
const pools = new Map<SoundName, { players: AudioPlayer[]; next: number }>();
let audioReady = false;

function pool(name: SoundName) {
  let p = pools.get(name);
  if (!p) {
    if (!audioReady) {
      audioReady = true;
      // Short effects: mix with the player's music instead of stopping it.
      setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    p = { players: Array.from({ length: VOICES }, () => createAudioPlayer(SOURCES[name])), next: 0 };
    pools.set(name, p);
  }
  return p;
}

function play(name: SoundName, volume = 1) {
  if (!soundOn) return;
  try {
    const p = pool(name);
    const player = p.players[p.next];
    p.next = (p.next + 1) % p.players.length;
    player.volume = volume;
    player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // Sound is a bonus: never let it break the game.
  }
}

/** Load the sounds ahead of time so the first drop isn't silent. */
export function preloadSounds() {
  (Object.keys(SOURCES) as SoundName[]).forEach((n) => {
    try {
      pool(n);
    } catch {
      // ignore
    }
  });
}

// ---------- Vibration ----------

function vibrate(fn: () => Promise<void>) {
  if (!vibrationOn) return;
  fn().catch(() => {});
}

// ---------- Game events ----------

export const feedback = {
  drop() {
    play('drop', 0.6);
  },
  merge(tier: number) {
    play(tier >= 8 ? 'mergeBig' : tier >= 4 ? 'mergeMedium' : 'mergeSmall');
    vibrate(() =>
      Haptics.impactAsync(
        tier >= 8
          ? Haptics.ImpactFeedbackStyle.Heavy
          : tier >= 4
            ? Haptics.ImpactFeedbackStyle.Medium
            : Haptics.ImpactFeedbackStyle.Light,
      ),
    );
  },
  coins() {
    play('coin');
    vibrate(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },
  gameOver() {
    play('gameover');
    vibrate(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
  },
  /** Light tick for buttons and toggles. */
  tap() {
    vibrate(() => Haptics.selectionAsync());
  },
};
