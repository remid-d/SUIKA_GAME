// Generates the game's sound effects as small WAV files (no recorded audio needed).
// Run: node scripts/make-sounds.mjs   → assets/sounds/*.wav
import { writeFileSync } from 'node:fs';

const RATE = 22050;

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

/** A tone whose frequency glides from f0 to f1, with a quick attack and exponential decay. */
function tone(ms, f0, f1, decay, volume = 0.6, attackMs = 4) {
  const n = Math.round((RATE * ms) / 1000);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const f = f0 * Math.pow(f1 / f0, t);
    phase += (2 * Math.PI * f) / RATE;
    const env = Math.min(1, i / ((RATE * attackMs) / 1000)) * Math.exp(-decay * t);
    out[i] = Math.sin(phase) * env * volume;
  }
  return out;
}

function concat(...parts) {
  const n = parts.reduce((a, p) => a + p.length, 0);
  const out = new Float32Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

const silence = (ms) => new Float32Array(Math.round((RATE * ms) / 1000));

/** Mix several sounds starting at the same time. */
function mix(...parts) {
  const out = new Float32Array(Math.max(...parts.map((p) => p.length)));
  for (const p of parts) p.forEach((v, i) => (out[i] += v));
  return out;
}

/** Start `part` after `ms` of silence. */
const after = (ms, part) => concat(silence(ms), part);

/** Cartoon bubble "bloop": a sine with a fast upward pitch bend and a soft second harmonic. */
function bloop(ms, f0, f1, volume = 0.55) {
  const n = Math.round((RATE * ms) / 1000);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const f = f0 + (f1 - f0) * Math.sqrt(t); // bends up quickly then settles
    phase += (2 * Math.PI * f) / RATE;
    const env = Math.min(1, i / (RATE * 0.003)) * Math.pow(1 - t, 2.2);
    out[i] = (Math.sin(phase) + 0.25 * Math.sin(2 * phase)) * env * volume;
  }
  return out;
}

/** Filtered noise sweep (whoosh). */
function whoosh(ms, from, to, volume = 0.35) {
  const n = Math.round((RATE * ms) / 1000);
  const out = new Float32Array(n);
  let lp = 0;
  let seed = 7;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    seed = (seed * 16807) % 2147483647;
    const white = (seed / 2147483647) * 2 - 1;
    const k = from + (to - from) * t; // low-pass strength 0..1
    lp += (white - lp) * k;
    out[i] = lp * Math.sin(Math.PI * t) * volume * 2.2;
  }
  return out;
}

/** Bright bell-like note (for chimes and fanfares). */
const bell = (ms, f, volume = 0.35) => mix(tone(ms, f, f, 5, volume), tone(ms, f * 2, f * 2, 7, volume * 0.35), tone(ms, f * 3, f * 3, 9, volume * 0.12));

const NOTE = { C5: 523, D5: 587, E5: 659, G5: 784, A5: 880, C6: 1047, E6: 1319, G6: 1568 };

const sounds = {
  drop: tone(70, 320, 160, 6, 0.45),
  'merge-big': concat(tone(160, 300, 640, 4), tone(220, 640, 900, 4, 0.4)),
  coin: concat(tone(90, 988, 988, 3, 0.45), tone(260, 1319, 1319, 4, 0.45)),
  // One bubble sound, pitched per piece size at playback (smaller piece = higher).
  bloop: bloop(170, 380, 760),
  combo: bell(260, NOTE.E6, 0.3),
  tap: tone(35, 1400, 900, 7, 0.25, 1),
  pause: concat(tone(70, 660, 660, 3, 0.35), tone(110, 440, 440, 4, 0.35)),
  resume: concat(tone(70, 440, 440, 3, 0.35), tone(110, 660, 660, 4, 0.35)),
  swoosh: whoosh(260, 0.04, 0.5),
  nope: concat(tone(90, 220, 200, 2, 0.4), silence(25), tone(150, 180, 150, 3, 0.4)),
  warning: mix(tone(110, 880, 880, 3, 0.3), tone(110, 1320, 1320, 4, 0.08)),
  unlock: concat(bell(90, NOTE.C5), bell(90, NOTE.E5), bell(90, NOTE.G5), bell(420, NOTE.C6, 0.4)),
  record: concat(bell(110, NOTE.G5), bell(110, NOTE.C6), bell(110, NOTE.E6), mix(bell(520, NOTE.G6, 0.35), bell(520, NOTE.C6, 0.25))),
  giant: concat(
    mix(tone(220, 196, 392, 3, 0.4), whoosh(220, 0.05, 0.3, 0.2)),
    mix(bell(600, NOTE.C5, 0.3), bell(600, NOTE.E5, 0.25), bell(600, NOTE.G5, 0.25), after(120, bell(500, NOTE.C6, 0.3))),
  ),
  gameover: concat(tone(180, 523, 523, 2.5, 0.5), silence(30), tone(180, 440, 440, 2.5, 0.5), silence(30), tone(380, 349, 330, 3, 0.5)),
};

// Mixed sounds can add up past full scale: scale those down to avoid harsh clipping.
function normalize(s, peak = 0.85) {
  const m = s.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  return m > peak ? s.map((v) => (v * peak) / m) : s;
}

for (const [name, s] of Object.entries(sounds)) writeFileSync(`assets/sounds/${name}.wav`, wav(normalize(s)));
console.log('written', Object.keys(sounds).join(', '));
