// Per-theme details drawn on top of each piece (craters, faces, seams, facets…).
//
// Everything here is drawn in "unit space": the piece is a circle of radius 1
// centered at (0, 0), already rotated with the piece. render.ts sets that up.
// Paths are built once and cached.

import {
  ClipOp,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  type SkCanvas,
  type SkPath,
  type SkPathBuilder,
} from '@shopify/react-native-skia';
import { color, darken, lighten } from './colors';
import type { ThemeId } from './themes';

// ---------- Drawing helpers ----------

const F = Skia.Paint();
F.setAntiAlias(true);
const S = Skia.Paint();
S.setAntiAlias(true);
S.setStyle(PaintStyle.Stroke);
S.setStrokeCap(StrokeCap.Round);
S.setStrokeJoin(StrokeJoin.Round);

function fill(hex: string, a = 1) {
  F.setColor(color(hex));
  F.setAlphaf(a);
  return F;
}
function stroke(hex: string, w: number, a = 1) {
  S.setColor(color(hex));
  S.setAlphaf(a);
  S.setStrokeWidth(w);
  return S;
}

const pathCache = new Map<string, SkPath>();
/** Build a path once (Skia paths are immutable; a PathBuilder makes them) and cache it by key. */
function path(key: string, build: (p: SkPathBuilder) => void): SkPath {
  let p = pathCache.get(key);
  if (!p) {
    const b = Skia.PathBuilder.Make();
    build(b);
    p = b.build();
    pathCache.set(key, p);
  }
  return p;
}

const oval = (cx: number, cy: number, rx: number, ry: number) => Skia.XYWHRect(cx - rx, cy - ry, rx * 2, ry * 2);

const UNIT = path('unit', (p) => p.addCircle(0, 0, 1));

/** Run `draw` with everything clipped to the piece's circle. */
function clipped(c: SkCanvas, draw: () => void) {
  c.save();
  c.clipPath(UNIT, ClipOp.Intersect, true);
  draw();
  c.restore();
}

/** Run `draw` in a space moved to (x, y), rotated by deg and scaled by s. */
function at(c: SkCanvas, x: number, y: number, deg: number, s: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  if (deg) c.rotate(deg, 0, 0);
  if (s !== 1) c.scale(s, s);
  draw();
  c.restore();
}

/** Regular polygon path with n corners on a circle of radius r (first corner pointing up). */
function polygon(key: string, n: number, r: number, offsetDeg = 0): SkPath {
  return path(`poly:${key}:${n}:${r}:${offsetDeg}`, (p) => {
    for (let i = 0; i < n; i++) {
      const a = ((-90 + offsetDeg + (360 * i) / n) * Math.PI) / 180;
      if (i === 0) p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    p.close();
  });
}

const INK = '#1C1C22';
const PINK = '#FF8FA3';

function eyes(c: SkCanvas, y = -0.08, dx = 0.3, size = 0.1) {
  for (const s of [-1, 1]) {
    c.drawCircle(s * dx, y, size, fill(INK));
    c.drawCircle(s * dx + size * 0.35, y - size * 0.35, size * 0.38, fill('#FFFFFF'));
  }
}

function smile(c: SkCanvas, y = 0.22, w = 0.16, col = INK, width = 0.055) {
  const p = path(`smile:${y}:${w}`, (p) => {
    p.moveTo(-w, y);
    p.quadTo(0, y + w * 0.9, w, y);
  });
  c.drawPath(p, stroke(col, width));
}

/** Little "w" cat/animal mouth under the nose. */
function catMouth(c: SkCanvas, y = 0.24) {
  const p = path(`catmouth:${y}`, (p) => {
    p.moveTo(-0.15, y);
    p.quadTo(-0.075, y + 0.1, 0, y);
    p.quadTo(0.075, y + 0.1, 0.15, y);
  });
  c.drawPath(p, stroke(INK, 0.05));
}

function blush(c: SkCanvas, y = 0.16, dx = 0.52, a = 0.45) {
  for (const s of [-1, 1]) c.drawOval(oval(s * dx, y, 0.14, 0.08), fill(PINK, a));
}

function craters(c: SkCanvas, base: string, list: number[][]) {
  for (const [x, y, r] of list) {
    c.drawCircle(x, y, r, fill(darken(base, 0.2)));
    c.drawCircle(x + r * 0.15, y + r * 0.15, r * 0.75, fill(darken(base, 0.1)));
  }
}

function bands(c: SkCanvas, list: [number, number, string, number][]) {
  clipped(c, () => {
    for (const [y, h, hex, a] of list) c.drawRect(Skia.XYWHRect(-1, y, 2, h), fill(hex, a));
  });
}

function sparkle(c: SkCanvas, x: number, y: number, s: number, a = 0.9) {
  const star = path('sparkle', (p) => {
    p.moveTo(0, -1);
    p.quadTo(0, 0, 1, 0);
    p.quadTo(0, 0, 0, 1);
    p.quadTo(0, 0, -1, 0);
    p.quadTo(0, 0, 0, -1);
    p.close();
  });
  at(c, x, y, 0, s, () => c.drawPath(star, fill('#FFFFFF', a)));
}

// ---------- Space ----------

function space(c: SkCanvas, tier: number, base: string) {
  const light = lighten(base, 0.3);
  const dark = darken(base, 0.25);
  switch (tier) {
    case 0: // Asteroid
      craters(c, base, [[-0.35, -0.3, 0.24], [0.4, 0.12, 0.2], [-0.12, 0.48, 0.16], [0.22, -0.55, 0.12]]);
      break;
    case 1: // Moon
      craters(c, base, [[-0.3, -0.25, 0.26], [0.38, 0.3, 0.2], [0.42, -0.38, 0.12], [-0.42, 0.42, 0.11], [0.0, 0.62, 0.08]]);
      break;
    case 2: // Mercury
      craters(c, base, [[-0.45, -0.1, 0.14], [0.1, -0.5, 0.12], [0.35, 0.05, 0.16], [-0.1, 0.4, 0.13], [0.5, 0.5, 0.09], [-0.5, 0.5, 0.08]]);
      break;
    case 3: // Mars
      bands(c, [[0.15, 0.35, dark, 0.5], [-1, 0.22, '#FFFFFF', 0.85]]);
      craters(c, base, [[-0.35, -0.2, 0.12], [0.4, 0.3, 0.1]]);
      break;
    case 4: // Venus: swirling clouds
      clipped(c, () => {
        for (const [y, a] of [[-0.55, 0.45], [-0.05, 0.35], [0.45, 0.45]]) {
          const p = path(`venus:${y}`, (p) => {
            p.moveTo(-1.1, y);
            p.cubicTo(-0.5, y - 0.25, 0.2, y + 0.25, 1.1, y - 0.05);
          });
          c.drawPath(p, stroke(light, 0.18, a));
        }
      });
      break;
    case 5: // Earth: continents + ice caps
      clipped(c, () => {
        const land = path('earth', (p) => {
          p.moveTo(-0.65, -0.5);
          p.cubicTo(-0.2, -0.75, 0.05, -0.3, -0.2, -0.08);
          p.cubicTo(-0.35, 0.12, -0.75, 0.0, -0.65, -0.5);
          p.close();
          p.moveTo(0.2, -0.05);
          p.cubicTo(0.65, -0.25, 0.85, 0.3, 0.5, 0.62);
          p.cubicTo(0.3, 0.82, 0.08, 0.4, 0.2, -0.05);
          p.close();
          p.moveTo(-0.45, 0.45);
          p.cubicTo(-0.2, 0.38, -0.1, 0.7, -0.3, 0.75);
          p.cubicTo(-0.52, 0.8, -0.6, 0.6, -0.45, 0.45);
          p.close();
        });
        c.drawPath(land, fill('#4CB050'));
        c.drawRect(Skia.XYWHRect(-1, -1, 2, 0.2), fill('#FFFFFF', 0.9));
        c.drawRect(Skia.XYWHRect(-1, 0.86, 2, 0.2), fill('#FFFFFF', 0.9));
      });
      break;
    case 6: // Neptune: bands + dark spot
      bands(c, [[-0.6, 0.14, light, 0.35], [0.1, 0.12, dark, 0.4], [0.5, 0.16, light, 0.3]]);
      c.drawOval(oval(-0.3, -0.2, 0.22, 0.13), fill(darken(base, 0.45)));
      break;
    case 7: // Uranus: faint bands + thin upright ring
      bands(c, [[-0.4, 0.2, light, 0.3], [0.25, 0.18, light, 0.25]]);
      c.drawOval(oval(0, 0, 0.22, 0.98), stroke('#FFFFFF', 0.06, 0.55));
      break;
    case 8: // Saturn: bands + tilted ring
      bands(c, [[-0.55, 0.16, dark, 0.35], [-0.15, 0.1, light, 0.4], [0.35, 0.2, dark, 0.3]]);
      at(c, 0, 0, -18, 1, () => {
        c.drawOval(oval(0, 0, 1.22, 0.3), stroke(darken(base, 0.35), 0.16));
        c.drawOval(oval(0, 0, 1.22, 0.3), stroke(lighten(base, 0.45), 0.07));
      });
      break;
    case 9: // Jupiter: stripes + great red spot
      bands(c, [
        [-0.75, 0.12, dark, 0.45],
        [-0.45, 0.18, lighten(base, 0.4), 0.55],
        [-0.12, 0.14, dark, 0.5],
        [0.18, 0.2, lighten(base, 0.35), 0.5],
        [0.5, 0.12, dark, 0.45],
        [0.75, 0.2, lighten(base, 0.3), 0.5],
      ]);
      c.drawOval(oval(0.35, 0.3, 0.22, 0.13), fill('#C0392B'));
      c.drawOval(oval(0.35, 0.3, 0.13, 0.07), fill('#E57360'));
      break;
    case 10: // Sun: glowing core + spots
      c.drawCircle(0, 0, 0.78, fill(lighten(base, 0.25)));
      c.drawCircle(0, 0, 0.5, fill(lighten(base, 0.5)));
      c.drawCircle(-0.4, 0.45, 0.07, fill('#E08A00', 0.6));
      c.drawCircle(0.5, -0.2, 0.05, fill('#E08A00', 0.6));
      eyes(c, -0.05, 0.25, 0.08);
      smile(c, 0.18, 0.14);
      break;
  }
}

// ---------- Ocean ----------

function ocean(c: SkCanvas, tier: number, base: string) {
  const light = lighten(base, 0.35);
  const dark = darken(base, 0.25);
  switch (tier) {
    case 0: // Plankton: cell with dots
      c.drawCircle(0, 0, 0.7, fill(light, 0.5));
      for (const [x, y] of [[-0.45, -0.45], [0.5, -0.35], [0.55, 0.4], [-0.5, 0.45]]) c.drawCircle(x, y, 0.08, fill(dark, 0.7));
      eyes(c, -0.08, 0.22, 0.1);
      smile(c, 0.15, 0.1);
      break;
    case 1: // Shrimp: curled segments + antennae
      clipped(c, () => {
        for (let i = 0; i < 3; i++) {
          const x = 0.05 + i * 0.28;
          const p = path(`shrimp:${i}`, (p) => {
            p.moveTo(x - 0.15, -0.9);
            p.quadTo(x + 0.3, 0, x - 0.15, 0.9);
          });
          c.drawPath(p, stroke(dark, 0.07, 0.7));
        }
      });
      c.drawPath(
        path('antennae', (p) => {
          p.moveTo(-0.45, -0.55);
          p.quadTo(-0.8, -0.95, -1.05, -0.75);
          p.moveTo(-0.35, -0.6);
          p.quadTo(-0.55, -1.05, -0.85, -1.0);
        }),
        stroke(dark, 0.05),
      );
      c.drawCircle(-0.4, -0.2, 0.13, fill(INK));
      c.drawCircle(-0.36, -0.24, 0.05, fill('#FFFFFF'));
      break;
    case 2: // Clownfish: white bands with dark edges
      clipped(c, () => {
        for (const x of [-0.78, 0.5]) {
          c.drawRect(Skia.XYWHRect(x, -1, 0.28, 2), fill('#FFFFFF'));
          c.drawRect(Skia.XYWHRect(x - 0.05, -1, 0.05, 2), fill(INK));
          c.drawRect(Skia.XYWHRect(x + 0.28, -1, 0.05, 2), fill(INK));
        }
      });
      eyes(c, -0.1, 0.22, 0.11);
      smile(c, 0.2, 0.12);
      break;
    case 3: // Crab: claws, eye stalks
      for (const s of [-1, 1]) {
        c.drawLine(s * 0.25, -0.45, s * 0.3, -0.78, stroke(dark, 0.07));
        c.drawCircle(s * 0.3, -0.8, 0.14, fill('#FFFFFF'));
        c.drawCircle(s * 0.3, -0.8, 0.07, fill(INK));
        at(c, s * 0.72, 0.05, s * 20, 1, () => {
          c.drawArc(oval(0, 0, 0.2, 0.2), 200, 280, true, fill(dark));
        });
      }
      smile(c, 0.15, 0.2);
      blush(c, 0.08, 0.45);
      break;
    case 4: // Jellyfish: dome + tentacles
      bands(c, [[-1, 0.9, light, 0.45]]);
      clipped(c, () => {
        for (const x of [-0.45, -0.15, 0.15, 0.45]) {
          const p = path(`jelly:${x}`, (p) => {
            p.moveTo(x, 0.05);
            p.cubicTo(x - 0.12, 0.3, x + 0.12, 0.55, x, 1.0);
          });
          c.drawPath(p, stroke(dark, 0.07, 0.7));
        }
      });
      eyes(c, -0.3, 0.25, 0.09);
      smile(c, -0.12, 0.1);
      break;
    case 5: // Pufferfish: spikes, spots, "o" mouth
      for (let i = 0; i < 12; i++) {
        at(c, 0, 0, i * 30, 1, () => {
          c.drawPath(
            path('spike', (p) => {
              p.moveTo(-0.07, -0.78);
              p.lineTo(0, -0.97);
              p.lineTo(0.07, -0.78);
              p.close();
            }),
            fill(dark),
          );
        });
      }
      for (const [x, y] of [[-0.4, 0.35], [0.45, 0.3], [0.0, 0.55], [-0.15, -0.5], [0.3, -0.5]]) c.drawCircle(x, y, 0.06, fill(dark, 0.8));
      eyes(c, -0.12, 0.28, 0.12);
      c.drawCircle(0, 0.22, 0.08, stroke(INK, 0.05));
      break;
    case 6: // Octopus: spots + curly tentacles
      for (const [x, y, r] of [[-0.35, -0.55, 0.1], [0.3, -0.62, 0.08], [0.55, -0.25, 0.07], [-0.6, -0.2, 0.06]]) c.drawCircle(x, y, r, fill(light, 0.7));
      clipped(c, () => {
        for (const x of [-0.6, -0.2, 0.2, 0.6]) c.drawArc(oval(x, 0.78, 0.16, 0.16), 180, 270, false, stroke(dark, 0.07));
      });
      eyes(c, -0.12, 0.28, 0.13);
      smile(c, 0.2, 0.12);
      break;
    case 7: // Turtle shell
      c.drawPath(polygon('turtle', 6, 0.4), fill(light, 0.5));
      c.drawPath(polygon('turtle', 6, 0.4), stroke(dark, 0.06));
      for (let i = 0; i < 6; i++) {
        const a = ((-90 + i * 60) * Math.PI) / 180;
        c.drawLine(Math.cos(a) * 0.4, Math.sin(a) * 0.4, Math.cos(a) * 0.98, Math.sin(a) * 0.98, stroke(dark, 0.06));
      }
      c.drawCircle(0, 0, 0.72, stroke(dark, 0.05, 0.6));
      break;
    case 8: // Dolphin: light belly, fin, smile
      clipped(c, () => c.drawOval(oval(0, 0.7, 0.95, 0.55), fill(light, 0.9)));
      c.drawPath(
        path('fin', (p) => {
          p.moveTo(-0.15, -0.8);
          p.quadTo(0.1, -1.1, 0.25, -0.98);
          p.quadTo(0.1, -0.85, 0.15, -0.72);
          p.close();
        }),
        fill(dark),
      );
      eyes(c, -0.15, 0.3, 0.1);
      smile(c, 0.12, 0.22);
      break;
    case 9: // Shark: white belly, gills, teeth
      clipped(c, () => c.drawOval(oval(0, 0.75, 1.0, 0.6), fill('#F2F4F5')));
      for (const x of [0.55, 0.65, 0.75]) c.drawLine(x, -0.25, x - 0.05, 0.05, stroke(dark, 0.05));
      c.drawPath(
        path('teeth', (p) => {
          p.moveTo(-0.38, 0.32);
          for (let i = 0; i < 6; i++) {
            p.lineTo(-0.38 + i * 0.127 + 0.063, 0.43);
            p.lineTo(-0.38 + (i + 1) * 0.127, 0.32);
          }
        }),
        stroke(INK, 0.045),
      );
      eyes(c, -0.2, 0.3, 0.09);
      break;
    case 10: // Whale: belly with grooves, spout
      clipped(c, () => {
        c.drawOval(oval(0, 0.8, 1.0, 0.6), fill(light, 0.85));
        for (const y of [0.4, 0.55, 0.7, 0.85]) c.drawLine(-0.7, y, 0.7, y, stroke(dark, 0.035, 0.5));
      });
      for (const [x, y] of [[-0.12, -0.78], [0.0, -0.86], [0.12, -0.78]]) c.drawCircle(x, y, 0.06, fill('#BFE9FF'));
      eyes(c, -0.15, 0.35, 0.1);
      smile(c, 0.1, 0.18);
      blush(c, 0.12, 0.55, 0.35);
      break;
  }
}

// ---------- Gems ----------

const FACETS = [6, 5, 6, 8, 6, 8, 6, 8, 10, 0, 12];

function gems(c: SkCanvas, tier: number, base: string) {
  if (tier === 9) {
    // Opal: play of color
    c.drawCircle(0, 0, 0.8, fill(lighten(base, 0.3), 0.6));
    const flecks: [number, number, number, string][] = [
      [-0.4, -0.3, 0.2, '#7FE3FF'],
      [0.35, -0.4, 0.16, '#B6FF8F'],
      [0.45, 0.25, 0.2, '#FFD36E'],
      [-0.2, 0.45, 0.18, '#C9A2FF'],
      [0.05, 0.0, 0.14, '#FF9EC7'],
      [-0.6, 0.15, 0.1, '#8FFFE0'],
    ];
    for (const [x, y, r, col] of flecks) c.drawCircle(x, y, r, fill(col, 0.55));
    sparkle(c, 0.35, -0.5, 0.18);
    return;
  }
  const n = FACETS[tier];
  const inner = 0.5;
  const facet = (i: number, r: number) => {
    const a = ((-90 + (360 * i) / n) * Math.PI) / 180;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  for (let i = 0; i < n; i++) {
    const p = path(`facet:${n}:${i}`, (p) => {
      const [x0, y0] = facet(i, inner);
      const [x1, y1] = facet(i + 1, inner);
      const [xm, ym] = facet(i + 0.5, 1);
      p.moveTo(x0, y0);
      p.lineTo(xm, ym);
      p.lineTo(x1, y1);
      p.close();
    });
    c.drawPath(p, i % 2 ? fill('#FFFFFF', 0.2) : fill('#000000', 0.12));
  }
  c.drawPath(polygon('table', n, inner), fill(lighten(base, 0.35), 0.65));
  c.drawPath(polygon('table', n, inner), stroke(lighten(base, 0.6), 0.035, 0.8));
  for (let i = 0; i < n; i++) {
    const [x0, y0] = facet(i, inner);
    const [x1, y1] = facet(i, 0.98);
    c.drawLine(x0, y0, x1, y1, stroke(lighten(base, 0.5), 0.03, 0.6));
  }
  if (tier >= 5) sparkle(c, 0.38, -0.42, tier === 10 ? 0.26 : 0.18);
  if (tier === 10) sparkle(c, -0.45, 0.35, 0.14, 0.7);
}

// ---------- Animals ----------

function roundEars(c: SkCanvas, base: string, x: number, y: number, r: number, inner = PINK) {
  for (const s of [-1, 1]) {
    c.drawCircle(s * x, y, r, fill(base));
    c.drawCircle(s * x, y, r * 0.55, fill(inner, 0.8));
  }
}

function triEars(c: SkCanvas, base: string, tip?: string) {
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    c.drawPath(
      path('earOuter', (p) => {
        p.moveTo(0.88, -0.38);
        p.lineTo(0.72, -1.08);
        p.lineTo(0.22, -0.88);
        p.close();
      }),
      fill(base),
    );
    c.drawPath(
      path('earInner', (p) => {
        p.moveTo(0.74, -0.5);
        p.lineTo(0.66, -0.92);
        p.lineTo(0.38, -0.8);
        p.close();
      }),
      fill(tip ?? PINK, 0.9),
    );
    c.restore();
  }
}

function whiskers(c: SkCanvas, y = 0.16) {
  for (const s of [-1, 1]) {
    c.drawLine(s * 0.28, y, s * 0.8, y - 0.08, stroke(INK, 0.03, 0.6));
    c.drawLine(s * 0.28, y + 0.06, s * 0.8, y + 0.12, stroke(INK, 0.03, 0.6));
  }
}

function nose(c: SkCanvas, y = 0.12, w = 0.09, col = INK) {
  c.drawOval(oval(0, y, w, w * 0.7), fill(col));
}

function animals(c: SkCanvas, tier: number, base: string) {
  const dark = darken(base, 0.3);
  const light = lighten(base, 0.55);
  switch (tier) {
    case 0: // Mouse
      roundEars(c, base, 0.62, -0.62, 0.34);
      whiskers(c, 0.18);
      eyes(c, -0.08, 0.28, 0.1);
      nose(c, 0.14, 0.08, PINK);
      blush(c, 0.2, 0.5);
      break;
    case 1: // Hamster
      roundEars(c, darken(base, 0.1), 0.55, -0.72, 0.2);
      clipped(c, () => c.drawOval(oval(0, 0.5, 0.65, 0.5), fill('#FFF6EA')));
      eyes(c, -0.12, 0.3, 0.1);
      nose(c, 0.12, 0.06, PINK);
      catMouth(c, 0.2);
      blush(c, 0.15, 0.55, 0.6);
      break;
    case 2: // Rabbit
      for (const s of [-1, 1]) {
        at(c, s * 0.32, -0.7, s * 8, 1, () => {
          c.drawOval(oval(0, 0, 0.16, 0.38), fill(base));
          c.drawOval(oval(0, 0.02, 0.08, 0.27), fill(PINK, 0.85));
        });
      }
      eyes(c, -0.02, 0.3, 0.1);
      nose(c, 0.18, 0.07, PINK);
      catMouth(c, 0.26);
      blush(c, 0.22, 0.52);
      break;
    case 3: // Cat
      triEars(c, base);
      for (const x of [-0.15, 0, 0.15]) c.drawLine(x, -0.82, x, -0.6, stroke(dark, 0.06));
      whiskers(c, 0.15);
      eyes(c, -0.08, 0.3, 0.1);
      nose(c, 0.12, 0.07, PINK);
      catMouth(c, 0.2);
      break;
    case 4: // Fox
      triEars(c, base, INK);
      clipped(c, () => {
        c.drawOval(oval(-0.4, 0.5, 0.45, 0.4), fill('#FFFFFF'));
        c.drawOval(oval(0.4, 0.5, 0.45, 0.4), fill('#FFFFFF'));
      });
      eyes(c, -0.12, 0.3, 0.09);
      nose(c, 0.2, 0.08);
      catMouth(c, 0.28);
      break;
    case 5: // Dog: floppy ears, muzzle, tongue
      for (const s of [-1, 1]) {
        at(c, s * 0.78, -0.2, s * -18, 1, () => c.drawOval(oval(0, 0, 0.24, 0.45), fill(dark)));
      }
      c.drawOval(oval(0, 0.3, 0.4, 0.3), fill(light));
      eyes(c, -0.15, 0.3, 0.1);
      nose(c, 0.18, 0.11);
      c.drawOval(oval(0, 0.45, 0.08, 0.1), fill('#FF6F7D'));
      catMouth(c, 0.3);
      break;
    case 6: // Panda
      roundEars(c, INK, 0.6, -0.68, 0.26, '#444');
      for (const s of [-1, 1]) {
        at(c, s * 0.32, -0.02, s * 25, 1, () => c.drawOval(oval(0, 0, 0.2, 0.26), fill(INK)));
        c.drawCircle(s * 0.3, -0.04, 0.08, fill('#FFFFFF'));
        c.drawCircle(s * 0.3, -0.04, 0.045, fill(INK));
      }
      nose(c, 0.22, 0.09);
      catMouth(c, 0.3);
      blush(c, 0.3, 0.55, 0.35);
      break;
    case 7: {
      // Lion: scalloped mane around the face
      const mane = darken(base, 0.35);
      clipped(c, () => {
        c.drawCircle(0, 0, 1, fill(mane));
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          c.drawCircle(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.2, fill(darken(base, 0.45)));
        }
      });
      c.drawCircle(0, 0.05, 0.7, fill(base));
      roundEars(c, base, 0.48, -0.52, 0.14, light);
      eyes(c, -0.05, 0.25, 0.09);
      c.drawOval(oval(0, 0.3, 0.26, 0.18), fill(light));
      nose(c, 0.2, 0.08, '#6B3E26');
      catMouth(c, 0.28);
      break;
    }
    case 8: // Bear
      roundEars(c, base, 0.62, -0.66, 0.28, lighten(base, 0.35));
      c.drawOval(oval(0, 0.3, 0.36, 0.28), fill(lighten(base, 0.4)));
      eyes(c, -0.12, 0.3, 0.1);
      nose(c, 0.2, 0.11);
      catMouth(c, 0.3);
      break;
    case 9: // Hippo: big muzzle, nostrils
      roundEars(c, base, 0.48, -0.85, 0.14, PINK);
      c.drawOval(oval(0, 0.35, 0.7, 0.45), fill(lighten(base, 0.3)));
      for (const s of [-1, 1]) c.drawOval(oval(s * 0.22, 0.2, 0.07, 0.1), fill(darken(base, 0.4)));
      eyes(c, -0.38, 0.3, 0.1);
      smile(c, 0.5, 0.25);
      blush(c, 0.4, 0.52, 0.4);
      break;
    case 10: // Elephant: big ears + trunk
      for (const s of [-1, 1]) {
        c.drawOval(oval(s * 0.78, -0.08, 0.38, 0.55), fill(darken(base, 0.12)));
        c.drawOval(oval(s * 0.8, -0.05, 0.24, 0.38), fill(PINK, 0.45));
      }
      {
        const trunk = path('trunk', (p) => {
          p.moveTo(0, 0.0);
          p.quadTo(0.0, 0.55, 0.18, 0.72);
          p.quadTo(0.3, 0.8, 0.35, 0.68);
        });
        c.drawPath(trunk, stroke(darken(base, 0.3), 0.3));
        c.drawPath(trunk, stroke(base, 0.22));
      }
      eyes(c, -0.2, 0.32, 0.1);
      blush(c, 0.12, 0.48, 0.4);
      break;
  }
}

// ---------- Sports ----------

function seams(c: SkCanvas, col: string, width: number, stitches: boolean) {
  clipped(c, () => {
    for (const s of [-1, 1]) {
      const cx = s * 1.45;
      c.drawCircle(cx, 0, 1.0, stroke(col, width));
      if (stitches) {
        for (let i = -4; i <= 4; i++) {
          const a = (s > 0 ? Math.PI : 0) + i * 0.17;
          const x = cx + Math.cos(a);
          const y = Math.sin(a);
          const nx = Math.cos(a) * 0.09;
          const ny = Math.sin(a) * 0.09;
          // short ticks across the seam, slightly slanted
          c.drawLine(x - nx - ny * 0.6, y - ny + nx * 0.6, x + nx, y + ny, stroke(col, 0.035));
        }
      }
    }
  });
}

const BEACH = ['#F04E5E', '#FFFFFF', '#3C8DE8', '#FFD23F', '#3CC46E', '#FFFFFF'];

function sports(c: SkCanvas, tier: number, base: string) {
  switch (tier) {
    case 0: // Ping-pong: seam line + little star logo
      c.drawOval(oval(0, 0, 1, 0.16), stroke('#000000', 0.03, 0.18));
      c.drawCircle(0.28, 0.32, 0.13, fill('#FF8A3D', 0.9));
      c.drawCircle(0.28, 0.32, 0.06, fill('#FFFFFF'));
      break;
    case 1: // Golf: dimples
      clipped(c, () => {
        for (let row = -4; row <= 4; row++) {
          for (let col = -4; col <= 4; col++) {
            const x = col * 0.25 + (row % 2 ? 0.125 : 0);
            const y = row * 0.22;
            if (x * x + y * y < 0.95) c.drawCircle(x, y, 0.07, fill('#000000', 0.12));
          }
        }
      });
      break;
    case 2: // Pool ball (stripe 9): white caps, number circle
      clipped(c, () => {
        c.drawRect(Skia.XYWHRect(-1, -1, 2, 0.45), fill('#FFFFFF'));
        c.drawRect(Skia.XYWHRect(-1, 0.55, 2, 0.45), fill('#FFFFFF'));
      });
      c.drawCircle(0, 0, 0.36, fill('#FFFFFF'));
      c.drawCircle(0.0, -0.07, 0.1, stroke(INK, 0.06));
      c.drawPath(
        path('nine', (p) => {
          p.moveTo(0.1, -0.07);
          p.quadTo(0.1, 0.18, -0.08, 0.2);
        }),
        stroke(INK, 0.06),
      );
      break;
    case 3: // Tennis ball
      seams(c, '#FFFFFF', 0.09, false);
      break;
    case 4: // Baseball
      seams(c, '#D7263D', 0.035, true);
      break;
    case 5: // Softball
      seams(c, '#D7263D', 0.04, true);
      break;
    case 6: // Volleyball: colored panels + curved seams
      c.drawArc(oval(0, 0, 1, 1), -90, 120, true, fill('#FFD23F'));
      c.drawArc(oval(0, 0, 1, 1), 30, 120, true, fill('#FFFFFF'));
      clipped(c, () => {
        for (let i = 0; i < 3; i++) {
          at(c, 0, 0, i * 120, 1, () => {
            c.drawPath(
              path('volley', (p) => {
                p.moveTo(0, 0);
                p.quadTo(0.35, -0.55, 0.05, -1.0);
              }),
              stroke(darken(base, 0.4), 0.05),
            );
          });
        }
      });
      break;
    case 7: // Soccer ball: pentagons
      c.drawPath(polygon('soccerC', 5, 0.32), fill(INK));
      clipped(c, () => {
        for (let i = 0; i < 5; i++) {
          const a = ((-90 + i * 72 + 36) * Math.PI) / 180;
          const x = Math.cos(a) * 0.98;
          const y = Math.sin(a) * 0.98;
          at(c, x, y, i * 72 + 36 + 180, 1, () => c.drawPath(polygon('soccerO', 5, 0.3), fill(INK)));
          const b = ((-90 + i * 72) * Math.PI) / 180;
          c.drawLine(Math.cos(b) * 0.32, Math.sin(b) * 0.32, Math.cos(b) * 0.75, Math.sin(b) * 0.75, stroke(INK, 0.04));
        }
      });
      break;
    case 8: // Basketball
      clipped(c, () => {
        const ink = stroke('#2B1A10', 0.055);
        c.drawLine(0, -1, 0, 1, ink);
        c.drawLine(-1, 0, 1, 0, ink);
        c.drawCircle(-1.3, 0, 0.9, ink);
        c.drawCircle(1.3, 0, 0.9, ink);
      });
      break;
    case 9: // Beach ball: colored segments + cap
      for (let i = 0; i < 6; i++) c.drawArc(oval(0, 0, 1, 1), -90 + i * 60, 60, true, fill(BEACH[i]));
      c.drawCircle(0, 0, 0.17, fill('#FFFFFF'));
      c.drawCircle(0, 0, 0.17, stroke('#000000', 0.03, 0.3));
      break;
    case 10: // Exercise ball: seam + valve
      c.drawOval(oval(0, 0.05, 1, 0.3), stroke(lighten(base, 0.35), 0.05, 0.6));
      c.drawOval(oval(0, 0.05, 1, 0.3), stroke(darken(base, 0.3), 0.025, 0.5));
      c.drawCircle(0.0, -0.72, 0.09, fill(darken(base, 0.35)));
      c.drawCircle(0.0, -0.72, 0.045, fill(lighten(base, 0.3)));
      break;
  }
}

// ---------- Fruits ----------

/** Small deterministic pseudo-random sequence, so textures look the same every frame. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const LEAF_GREEN = '#4F9A3A';

/** A leaf of length 1 pointing up from (0, 0), drawn at (x, y) rotated by deg and scaled by s. */
function leaf(c: SkCanvas, x: number, y: number, deg: number, s: number, col = LEAF_GREEN) {
  const shape = path('leaf', (p) => {
    p.moveTo(0, 0);
    p.quadTo(0.42, -0.5, 0, -1);
    p.quadTo(-0.42, -0.5, 0, 0);
    p.close();
  });
  at(c, x, y, deg, s, () => {
    c.drawPath(shape, fill(col));
    c.drawLine(0, -0.05, 0, -0.85, stroke(darken(col, 0.25), 0.06));
  });
}

/** Tiny dots on a citrus peel. */
function pores(c: SkCanvas, base: string, seed: number) {
  const rnd = seeded(seed);
  for (let i = 0; i < 40; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 0.85;
    c.drawCircle(Math.cos(a) * d, Math.sin(a) * d, 0.025, fill(darken(base, 0.12), 0.6));
  }
}

/** A citrus cut in half: rind (the base color), white pith, flesh segments. */
function citrusHalf(c: SkCanvas, pith: string, flesh: string, n: number) {
  c.drawCircle(0, 0, 0.86, fill(pith));
  c.drawCircle(0, 0, 0.78, fill(flesh));
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    c.drawLine(0, 0, Math.cos(a) * 0.78, Math.sin(a) * 0.78, stroke(pith, 0.055));
    const m = a + Math.PI / n;
    c.drawCircle(Math.cos(m) * 0.5, Math.sin(m) * 0.5, 0.07, fill(lighten(flesh, 0.35), 0.7));
  }
  c.drawCircle(0, 0, 0.09, fill(pith));
}

function fruits(c: SkCanvas, tier: number, base: string) {
  switch (tier) {
    case 0: {
      // Blueberry: dusty bloom + five-pointed crown
      c.drawCircle(-0.2, -0.2, 0.6, fill(lighten(base, 0.35), 0.3));
      const crown = path('blueberryCrown', (p) => {
        for (let i = 0; i < 10; i++) {
          const a = ((-90 + i * 36) * Math.PI) / 180;
          const r = i % 2 ? 0.13 : 0.32;
          if (i === 0) p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        p.close();
      });
      c.drawPath(crown, fill(darken(base, 0.45)));
      c.drawCircle(0, 0, 0.1, fill(darken(base, 0.65)));
      break;
    }
    case 1: // Raspberry: drupelets
      clipped(c, () => {
        for (let row = -4; row <= 4; row++) {
          for (let col = -4; col <= 4; col++) {
            const x = col * 0.3 + (row % 2 ? 0.15 : 0);
            const y = row * 0.26;
            if (x * x + y * y > 1.05) continue;
            c.drawCircle(x, y, 0.15, fill(darken(base, 0.12)));
            c.drawCircle(x, y, 0.12, fill(base));
            c.drawCircle(x - 0.04, y - 0.04, 0.04, fill('#FFFFFF', 0.55));
          }
        }
      });
      break;
    case 2: // Lime, cut in half
      citrusHalf(c, '#EAF7C9', '#A9DB5A', 10);
      break;
    case 3: {
      // Kiwi, cut in half: green flesh, pale core, ring of seeds
      c.drawCircle(0, 0, 0.88, fill('#7DBA3C'));
      c.drawCircle(0, 0, 0.6, fill('#9ACD4E'));
      for (let i = 0; i < 24; i++) {
        const a = (i * 2 * Math.PI) / 24;
        c.drawLine(Math.cos(a) * 0.3, Math.sin(a) * 0.3, Math.cos(a) * 0.82, Math.sin(a) * 0.82, stroke('#C8E88A', 0.025, 0.6));
      }
      c.drawOval(oval(0, 0, 0.26, 0.22), fill('#F2F0CF'));
      for (let i = 0; i < 18; i++) {
        const deg = (i * 360) / 18;
        const r = i % 2 ? 0.4 : 0.47;
        at(c, Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r, deg, 1, () =>
          c.drawOval(oval(0, 0, 0.06, 0.03), fill('#1E1A12')),
        );
      }
      break;
    }
    case 4: // Lemon: peel dots, pointy tip, leaf
      pores(c, base, 4);
      c.drawOval(oval(0.86, 0, 0.12, 0.09), fill(darken(base, 0.08)));
      c.drawCircle(0, -0.62, 0.06, fill('#7A6A2A'));
      leaf(c, 0.02, -0.62, 50, 0.36);
      break;
    case 5: // Plum: crease, bloom, stem
      c.drawCircle(-0.25, -0.25, 0.55, fill(lighten(base, 0.4), 0.25));
      c.drawPath(
        path('plumCrease', (p) => {
          p.moveTo(0, -0.92);
          p.quadTo(0.38, 0, 0, 0.95);
        }),
        stroke(darken(base, 0.3), 0.05),
      );
      c.drawOval(oval(0, -0.8, 0.12, 0.07), fill(darken(base, 0.4)));
      c.drawLine(0, -0.8, 0.12, -0.97, stroke('#6B4A2A', 0.07));
      break;
    case 6: // Orange: peel dots, green calyx, leaf
      pores(c, base, 6);
      leaf(c, 0.04, -0.6, 40, 0.38);
      c.drawCircle(0, -0.6, 0.09, fill('#5C8A2E'));
      break;
    case 7: // Pomegranate: crown + soft highlights
      c.drawOval(oval(0.35, 0.3, 0.35, 0.25), fill('#F2B04C', 0.25));
      c.drawPath(polygon('pomCrown', 6, 0.3), fill(darken(base, 0.3)));
      c.drawCircle(0, 0, 0.17, fill(darken(base, 0.55)));
      break;
    case 8: // Grapefruit, cut in half
      citrusHalf(c, '#FFF1DC', '#F26B6B', 12);
      break;
    case 9: {
      // Coconut: hairy fibers + three eyes
      const rnd = seeded(9);
      clipped(c, () => {
        for (let i = 0; i < 70; i++) {
          const a = rnd() * Math.PI * 2;
          const d = Math.sqrt(rnd()) * 0.95;
          const x = Math.cos(a) * d;
          const y = Math.sin(a) * d;
          const t = (rnd() - 0.5) * 1.2;
          const col = i % 3 ? darken(base, 0.25) : lighten(base, 0.2);
          c.drawLine(x, y, x + Math.cos(t) * 0.16, y + Math.sin(t) * 0.16, stroke(col, 0.035, 0.8));
        }
      });
      for (const [x, y] of [
        [-0.2, -0.2],
        [0.2, -0.2],
        [0, 0.12],
      ]) {
        c.drawCircle(x, y, 0.1, fill('#3A2414'));
      }
      break;
    }
    case 10: // Pumpkin: vertical ribs + stem
      clipped(c, () => {
        for (const rx of [0.3, 0.65]) c.drawOval(oval(0, 0, rx, 1.02), stroke(darken(base, 0.22), 0.05));
        c.drawOval(oval(-0.47, 0, 0.1, 0.7), fill(lighten(base, 0.3), 0.35));
        c.drawOval(oval(0.15, 0, 0.08, 0.75), fill(lighten(base, 0.3), 0.3));
        c.drawRect(Skia.XYWHRect(-0.09, -1, 0.18, 0.3), fill('#5E7A2E'));
      });
      leaf(c, 0.1, -0.72, 70, 0.32);
      break;
  }
}

const DECOR: Record<ThemeId, (c: SkCanvas, tier: number, base: string) => void> = {
  space,
  ocean,
  gems,
  animals,
  sports,
  fruits,
  monkeys: () => {}, // pictures only (pieceImages.ts)
  mimi: () => {}, // pictures only (pieceImages.ts)
  manhattan: () => {}, // pictures only (pieceImages.ts)
};

/** Draw the details of one piece. Canvas must already be in unit space (see render.ts). */
export function drawDecor(c: SkCanvas, theme: ThemeId, tier: number, base: string) {
  DECOR[theme](c, tier, base);
}
