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

// Synthesized by scripts/make-sounds.mjs.
const SOURCES = {
  drop: require('../../assets/sounds/drop.wav'),
  bloop: require('../../assets/sounds/bloop.wav'),
  mergeBig: require('../../assets/sounds/merge-big.wav'),
  combo: require('../../assets/sounds/combo.wav'),
  coin: require('../../assets/sounds/coin.wav'),
  tap: require('../../assets/sounds/tap.wav'),
  pause: require('../../assets/sounds/pause.wav'),
  resume: require('../../assets/sounds/resume.wav'),
  swoosh: require('../../assets/sounds/swoosh.wav'),
  nope: require('../../assets/sounds/nope.wav'),
  warning: require('../../assets/sounds/warning.wav'),
  unlock: require('../../assets/sounds/unlock.wav'),
  record: require('../../assets/sounds/record.wav'),
  giant: require('../../assets/sounds/giant.wav'),
  gameover: require('../../assets/sounds/gameover.wav'),
};
type SoundName = keyof typeof SOURCES;

/**
 * Players per sound, used in turn, so quick repeats (combos, fast taps) overlap instead
 * of cutting each other. Rare sounds get one player to keep the number of players low.
 */
const VOICES: Partial<Record<SoundName, number>> = { bloop: 4, drop: 3, combo: 3, tap: 2, coin: 2, warning: 2 };
const pools = new Map<SoundName, { players: AudioPlayer[]; next: number }>();
let audioReady = false;

function pool(name: SoundName) {
  let p = pools.get(name);
  if (!p) {
    if (!audioReady) {
      audioReady = true;
      // Short effects: mix with the player's music instead of stopping it.
      // playsInSilentMode must stay true: on Android, false mutes everything while the
      // phone is on silent or vibrate (the sound switch in Settings is the way to mute).
      setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    p = { players: Array.from({ length: VOICES[name] ?? 1 }, () => createAudioPlayer(SOURCES[name], { downloadFirst: true })), next: 0 };
    // Pitch follows the playback rate (used to give each piece size its own note).
    for (const pl of p.players) pl.shouldCorrectPitch = false;
    pools.set(name, p);
  }
  return p;
}

/** Play a sound; `rate` > 1 plays it faster and higher, < 1 slower and lower. */
function play(name: SoundName, volume = 1, rate = 1) {
  if (!soundOn) return;
  try {
    const p = pool(name);
    const player = p.players[p.next];
    p.next = (p.next + 1) % p.players.length;
    player.volume = volume;
    if (player.playbackRate !== rate) player.setPlaybackRate(rate);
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
  /** A bubble "bloop", lower for bigger pieces; big pieces add a deeper boom, the biggest a fanfare. */
  merge(tier: number) {
    play('bloop', 0.9, 1.7 - tier * 0.1);
    if (tier >= 8) play('mergeBig', 0.8);
    if (tier >= 10) play('giant');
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
  /** Chime on combos, a little higher at each step. */
  combo(count: number) {
    play('combo', 0.7, Math.min(2, 0.85 + count * 0.08));
  },
  /** Light click for buttons and toggles. */
  tap() {
    play('tap', 0.6);
    vibrate(() => Haptics.selectionAsync());
  },
  pause() {
    play('pause', 0.8);
  },
  resume() {
    play('resume', 0.8);
  },
  /** Menu sliding in. */
  swoosh() {
    play('swoosh', 0.7);
  },
  /** Not enough coins, or anything refused. */
  nope() {
    play('nope', 0.8);
    vibrate(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
  },
  /** A piece is over the danger line: beeps, higher as game over gets closer. */
  warning(level: number) {
    play('warning', 0.6, 1 + level * 0.5);
    vibrate(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
  },
  /** New theme bought. */
  unlock() {
    play('unlock');
    vibrate(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },
  /** New best score. */
  record() {
    play('record');
  },
};
