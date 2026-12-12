import {
  ClipOp,
  FilterMode,
  MipmapMode,
  PaintStyle,
  Skia,
  type SkCanvas,
  type SkPicture,
} from '@shopify/react-native-skia';
import { color, darken, lighten } from './colors';
import { EFFECTS, WORLD } from './config';
import { drawDecor } from './decor';
import { emojiFor } from './emoji';
import type { Burst, HeldPiece, Piece } from './engine';
import { piecePicture } from './pieceImages';
import type { Scene, Theme } from './themes';

/** How the world maps onto the canvas: world point (x, y) → (offsetX + x*scale, offsetY + y*scale). */
export type Layout = { width: number; height: number; scale: number; offsetX: number; offsetY: number };

export type FrameState = {
  pieces: Piece[];
  held: HeldPiece | null;
  /** Where the aim guide line stops (world y), when a piece is held. */
  guideToY: number;
  bursts: Burst[];
  /** 0 = safe … 1 = game over; makes the danger line blink. */
  danger: number;
  /** Game time in ms, for animations. */
  time: number;
};

/** Ease with a small overshoot: 0 → ~1.1 → 1. */
function easeOutBack(t: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Visual size factor of a piece that just appeared (physics size is always full). */
function popScale(age: number) {
  if (age >= EFFECTS.popMs) return 1;
  return 0.5 + 0.5 * easeOutBack(age / EFFECTS.popMs);
}

const BURST_DOTS = 8;

function drawBurst(c: SkCanvas, b: Burst, theme: Theme) {
  const p = Math.min(1, b.age / EFFECTS.burstMs); // progress 0 → 1
  const fade = 1 - p;
  // Expanding ring
  stroke.setColor(color('#FFFFFF'));
  stroke.setAlphaf(0.6 * fade);
  stroke.setStrokeWidth(Math.max(2, b.r * 0.08) * fade + 1);
  c.drawCircle(b.x, b.y, b.r * (1 + 0.5 * p), stroke);
  // Particles flying outward, in the new piece's color
  fill.setColor(color(theme.tiers[b.tier].color));
  fill.setAlphaf(fade);
  for (let i = 0; i < BURST_DOTS; i++) {
    const a = (i / BURST_DOTS) * Math.PI * 2 + b.tier; // tier offset so bursts don't all look identical
    const d = b.r * (1 + 0.9 * p);
    c.drawCircle(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, Math.max(1.5, b.r * 0.12 * fade), fill);
  }
}

export function computeLayout(width: number, height: number): Layout {
  const scale = Math.min(width / WORLD.width, height / WORLD.height);
  return {
    width,
    height,
    scale,
    offsetX: (width - WORLD.width * scale) / 2,
    offsetY: (height - WORLD.height * scale) / 2,
  };
}

export function screenToWorldX(layout: Layout, screenX: number): number {
  return (screenX - layout.offsetX) / layout.scale;
}

// --- Paints (created once, reused every frame) ---
const fill = Skia.Paint();
fill.setAntiAlias(true);
const stroke = Skia.Paint();
stroke.setAntiAlias(true);
stroke.setStyle(PaintStyle.Stroke);

const RAD_TO_DEG = 180 / Math.PI;
/** Half-size of a non-ball emoji inside the unit circle. */
const EMOJI_HALF = 0.8;
const UNIT_RRECT = Skia.RRectXY(Skia.XYWHRect(-1, -1, 2, 2), 1, 1);

/**
 * One piece: base disc + theme details (rotating with the piece),
 * then outline and a fixed shine (the light doesn't rotate).
 */
function drawPiece(c: SkCanvas, tier: number, x: number, y: number, r: number, angle: number, theme: Theme) {
  const picture = piecePicture(theme.id, tier);
  if (picture) {
    // A picture has its own outline and shading: draw it as is, rolling with the piece.
    const h = r * picture.pad;
    c.save();
    c.translate(x, y);
    c.rotate(angle * RAD_TO_DEG, 0, 0);
    c.drawImageRectOptions(
      picture.image,
      Skia.XYWHRect(0, 0, picture.image.width(), picture.image.height()),
      Skia.XYWHRect(-h, -h, 2 * h, 2 * h),
      FilterMode.Linear,
      MipmapMode.Linear,
      null,
    );
    c.restore();
    return;
  }

  const base = theme.tiers[tier].color;
  const emoji = emojiFor(theme.id, tier);

  c.save();
  c.translate(x, y);
  c.rotate(angle * RAD_TO_DEG, 0, 0);
  c.scale(r, r); // unit space: the piece is a circle of radius 1
  if (emoji) {
    // A ball emoji fills the piece; any other emoji sits on a light disc of the tier color.
    fill.setColor(color(emoji.round ? base : lighten(base, 0.6)));
    c.drawCircle(0, 0, 1, fill);
    const h = emoji.round ? 1 : EMOJI_HALF;
    c.clipRRect(UNIT_RRECT, ClipOp.Intersect, true);
    c.drawImageRectOptions(
      emoji.image,
      Skia.XYWHRect(0, 0, emoji.image.width(), emoji.image.height()),
      Skia.XYWHRect(-h, -h, 2 * h, 2 * h),
      FilterMode.Linear,
      MipmapMode.Linear,
      null,
    );
  } else {
    fill.setColor(color(base));
    c.drawCircle(0, 0, 1, fill);
    drawDecor(c, theme.id, tier, base);
  }
  c.restore();

  // Emoji pieces get a thicker outline in the tier color, so tiers stay easy to tell apart.
  stroke.setStrokeWidth(Math.max(1.5, r * (emoji && !emoji.round ? 0.1 : 0.06)));
  stroke.setColor(color(darken(base, emoji && !emoji.round ? 0.1 : 0.4)));
  c.drawCircle(x, y, r, stroke);

  fill.setColor(color('#FFFFFF'));
  fill.setAlphaf(0.3);
  c.drawCircle(x - r * 0.5, y - r * 0.5, r * 0.15, fill);
}

// ---------- Jar (cartoon toy box) ----------

const INK = '#1E1233';
const inkStroke = Skia.Paint();
inkStroke.setAntiAlias(true);
inkStroke.setStyle(PaintStyle.Stroke);
inkStroke.setColor(color(INK));

/** Rounded rectangle with its own radius for the top and bottom corners. */
function box(x: number, y: number, w: number, h: number, rTop: number, rBottom: number) {
  return {
    rect: Skia.XYWHRect(x, y, w, h),
    topLeft: { x: rTop, y: rTop },
    topRight: { x: rTop, y: rTop },
    bottomRight: { x: rBottom, y: rBottom },
    bottomLeft: { x: rBottom, y: rBottom },
  };
}

/**
 * Default jar for every theme, in the app's cartoon style: a chunky box in the theme's wall
 * color with thick ink outlines, rounded rims on top of the walls and a glassy shine inside.
 * The playfield (WORLD.container) is exactly the inner area; pieces are drawn over it.
 */
function drawJar(c: SkCanvas, scene: Scene) {
  const { left, right, top, floor } = WORLD.container;
  const wall = 12; // visible wall thickness
  const w = right - left;
  const h = floor - top;

  // Outer shell
  fill.setColor(color(scene.wall));
  fill.setAlphaf(1);
  const outer = box(left - wall, top, w + 2 * wall, h + wall + 4, 6, 26);
  c.drawRRect(outer, fill);
  inkStroke.setStrokeWidth(5);
  c.drawRRect(outer, inkStroke);
  // Lighter front face strip under the floor (toy-like depth)
  fill.setColor(color(lighten(scene.wall, 0.25)));
  c.drawRRect(box(left + 10, floor + 4, w - 20, 6, 3, 3), fill);

  // Inside
  fill.setColor(color(scene.container));
  const inner = box(left, top, w, h, 0, 16);
  c.drawRRect(inner, fill);
  // soft shadow at the bottom and a glassy shine on the left
  fill.setColor(color('#000000'));
  fill.setAlphaf(0.12);
  c.drawRRect(box(left, floor - 22, w, 22, 0, 16), fill);
  fill.setColor(color('#FFFFFF'));
  fill.setAlphaf(0.1);
  c.drawRRect(box(left + 10, top + 24, 10, h - 70, 5, 5), fill);
  fill.setAlphaf(0.07);
  c.drawRRect(box(left + 26, top + 24, 4, h - 120, 2, 2), fill);
  fill.setAlphaf(1);
  inkStroke.setStrokeWidth(3);
  c.drawRRect(inner, inkStroke);

  // Rounded rims on top of both walls
  for (const x of [left - wall - 4, right - 4]) {
    const rim = box(x, top - 8, wall + 8, 16, 8, 8);
    fill.setColor(color(lighten(scene.wall, 0.3)));
    c.drawRRect(rim, fill);
    inkStroke.setStrokeWidth(4);
    c.drawRRect(rim, inkStroke);
  }
}

/** Danger line as a row of round dots: calm white when safe, red and pulsing when game over is near. */
function drawDangerDots(c: SkCanvas, state: FrameState) {
  const { left, right } = WORLD.container;
  const y = WORLD.dangerY;
  let radius = 3;
  let dotColor = '#FFFFFF';
  let alpha = 0.55;
  if (state.danger > 0) {
    const speed = 0.008 + 0.02 * state.danger; // radians per ms
    const blink = 0.5 + 0.5 * Math.abs(Math.sin(state.time * speed));
    fill.setColor(color('#FF3B5C'));
    fill.setAlphaf(0.14 * blink * (0.5 + state.danger));
    c.drawRect(Skia.XYWHRect(left, y - 30, right - left, 60), fill); // red glow band
    radius = 3.4 + 1.6 * blink * state.danger;
    dotColor = '#FF3B5C';
    alpha = 1;
  }
  const gap = 18;
  const n = Math.floor((right - left - 12) / gap);
  const start = left + (right - left - n * gap) / 2;
  for (let i = 0; i <= n; i++) {
    const x = start + i * gap;
    fill.setColor(color(INK));
    fill.setAlphaf(alpha);
    c.drawCircle(x, y, radius + 1.6, fill);
    fill.setColor(color(dotColor));
    c.drawCircle(x, y, radius, fill);
  }
  fill.setAlphaf(1);
}

export function drawFrame(state: FrameState, theme: Theme, scene: Scene, layout: Layout): SkPicture {
  const rec = Skia.PictureRecorder();
  const c = rec.beginRecording(Skia.XYWHRect(0, 0, layout.width, layout.height));

  c.drawColor(color(scene.background));
  c.save();
  c.translate(layout.offsetX, layout.offsetY);
  c.scale(layout.scale, layout.scale);

  drawJar(c, scene);
  drawDangerDots(c, state);

  // Aim guide: a soft vertical line from the held piece down to where it will land.
  const h = state.held;
  if (h) {
    fill.setColor(color('rgba(255,255,255,0.18)'));
    const from = h.y + h.r;
    if (state.guideToY > from) c.drawRect(Skia.XYWHRect(h.x - 1.5, from, 3, state.guideToY - from), fill);
  }

  for (const p of state.pieces) drawPiece(c, p.tier, p.x, p.y, p.r * popScale(p.age), p.angle, theme);
  for (const b of state.bursts) drawBurst(c, b, theme);
  if (h) drawPiece(c, h.tier, h.x, h.y, h.r, 0, theme);

  c.restore();
  return rec.finishRecordingAsPicture();
}

/** Pictures stick out past the piece circle (leaves, stems): shrink them to fit a preview box. */
const fitScale = (theme: Theme, tier: number) => 1 / (piecePicture(theme.id, tier)?.pad ?? 1);

/** A single piece centered in a size×size square (for the "Next" preview and menus). */
export function pieceIconPicture(tier: number, theme: Theme, size: number): SkPicture {
  const rec = Skia.PictureRecorder();
  const c = rec.beginRecording(Skia.XYWHRect(0, 0, size, size));
  drawPiece(c, tier, size / 2, size / 2, (size / 2 - 2) * fitScale(theme, tier), 0, theme);
  return rec.finishRecordingAsPicture();
}

/** A row of pieces from small to big, used on the theme cards. */
export function tierStripPicture(tiers: number[], theme: Theme, height: number): SkPicture {
  const width = tiers.length * height;
  const rec = Skia.PictureRecorder();
  const c = rec.beginRecording(Skia.XYWHRect(0, 0, width, height));
  tiers.forEach((tier, i) => {
    const r = (height / 2 - 2) * (0.55 + (0.45 * i) / Math.max(1, tiers.length - 1)) * fitScale(theme, tier);
    drawPiece(c, tier, i * height + height / 2, height / 2, r, 0, theme);
  });
  return rec.finishRecordingAsPicture();
}

export function emptyPicture(): SkPicture {
  const rec = Skia.PictureRecorder();
  rec.beginRecording(Skia.XYWHRect(0, 0, 1, 1));
  return rec.finishRecordingAsPicture();
}
