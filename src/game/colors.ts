import { Skia } from '@shopify/react-native-skia';

const cache = new Map<string, Float32Array>();

/** Parsed Skia color, cached so nothing is allocated per frame. */
export function color(c: string): Float32Array {
  let v = cache.get(c);
  if (!v) {
    v = Skia.Color(c);
    cache.set(c, v);
  }
  return v;
}

const mixCache = new Map<string, string>();

/** Blend a #RRGGBB color toward black (target 0) or white (target 255). */
function mix(hex: string, target: number, amount: number): string {
  const key = `${hex}|${target}|${amount}`;
  let out = mixCache.get(key);
  if (!out) {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v: number) => Math.round(v + (target - v) * amount);
    const r = ch((n >> 16) & 255);
    const g = ch((n >> 8) & 255);
    const b = ch(n & 255);
    out = '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
    mixCache.set(key, out);
  }
  return out;
}

export const darken = (hex: string, amount: number) => mix(hex, 0, amount);
export const lighten = (hex: string, amount: number) => mix(hex, 255, amount);
