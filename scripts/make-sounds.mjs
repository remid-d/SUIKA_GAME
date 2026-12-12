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

const sounds = {
  drop: tone(70, 320, 160, 6, 0.45),
  'merge-small': tone(110, 700, 1300, 5),
  'merge-medium': tone(140, 480, 950, 4.5),
  'merge-big': concat(tone(160, 300, 640, 4), tone(220, 640, 900, 4, 0.4)),
  coin: concat(tone(90, 988, 988, 3, 0.45), tone(260, 1319, 1319, 4, 0.45)),
  gameover: concat(tone(180, 523, 523, 2.5, 0.5), silence(30), tone(180, 440, 440, 2.5, 0.5), silence(30), tone(380, 349, 330, 3, 0.5)),
};

for (const [name, s] of Object.entries(sounds)) writeFileSync(`assets/sounds/${name}.wav`, wav(s));
console.log('written', Object.keys(sounds).join(', '));
