import {
  ClipOp,
  FilterMode,
  MipmapMode,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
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

/** Jelly wobble after a piece appears: >0 = wider and flatter, <0 = taller. Fades out. */
function jelly(age: number) {
  if (age >= EFFECTS.jellyMs) return 0;
  const t = age / EFFECTS.jellyMs;
  return 0.16 * Math.sin(t * Math.PI * 3) * (1 - t) * (1 - t);
}

/** Four-point cartoon sparkle. */
function drawSparkle(c: SkCanvas, x: number, y: number, size: number, rot: number) {
  const b = Skia.PathBuilder.Make();
  const w = size * 0.28;
  for (let i = 0; i < 4; i++) {
    const a = rot + (i * Math.PI) / 2;
    const tip = [x + Math.cos(a) * size, y + Math.sin(a) * size];
    const side = [x + Math.cos(a + Math.PI / 4) * w, y + Math.sin(a + Math.PI / 4) * w];
    if (i === 0) b.moveTo(tip[0], tip[1]);
    else b.lineTo(tip[0], tip[1]);
    b.lineTo(side[0], side[1]);
  }
  b.close();
  const path = b.build();
  c.drawPath(path, fill);
  inkStroke.setStrokeWidth(Math.max(1.2, size * 0.14));
  c.drawPath(path, inkStroke);
}

/** Screen shake from recent big merges, in world units. */
function shakeOffset(bursts: Burst[], time: number): [number, number] {
  let amp = 0;
  for (const b of bursts) {
    if (b.tier < EFFECTS.shakeFromTier) continue;
    const p = b.age / EFFECTS.burstMs;
    amp = Math.max(amp, (1 - p) * (1 - p) * (2 + (b.tier - EFFECTS.shakeFromTier) * 2.2));
  }
  if (amp < 0.2) return [0, 0];
  return [Math.sin(time * 0.09) * amp, Math.cos(time * 0.071) * amp * 0.7];
}

const AMBIENT = 18;
/** Soft dots slowly drifting up behind the jar (bubbles, dust, stars depending on the colors). */
function drawAmbient(c: SkCanvas, scene: Scene, time: number) {
  fill.setColor(color(scene.wall));
  for (let i = 0; i < AMBIENT; i++) {
    const seed = Math.sin(i * 91.7) * 43758.5453;
    const rnd = seed - Math.floor(seed);
    const speed = 0.006 + rnd * 0.01; // world units per ms
    const x = ((i * 0.618 + rnd * 0.3) % 1) * WORLD.width + Math.sin(time * 0.0009 + i) * 8;
    const span = WORLD.height + 40;
    const y = WORLD.height + 20 - ((time * speed + rnd * span) % span);
    const twinkle = 0.5 + 0.5 * Math.sin(time * 0.003 + i * 2.1);
    fill.setAlphaf(0.1 + 0.12 * twinkle);
    c.drawCircle(x, y, 2 + rnd * 4, fill);
  }
  fill.setAlphaf(1);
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
  // Sparkles popping around: grow then shrink, more for bigger pieces
  const n = 3 + Math.min(5, b.tier);
  fill.setColor(color('#FFE14D'));
  fill.setAlphaf(1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + b.tier * 0.7 + 0.4;
    const d = b.r * (0.7 + 0.8 * p) * (i % 2 ? 1 : 1.2);
    const size = Math.max(3, b.r * 0.22) * Math.sin(Math.min(1, p * 1.3) * Math.PI);
    if (size > 0.5) drawSparkle(c, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, size, p * 2 + i);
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

/** True for dark backgrounds, where a black line needs a light edge to stay visible. */
function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 110;
}
const halo = Skia.Paint();
halo.setAntiAlias(true);
halo.setStyle(PaintStyle.Stroke);
halo.setStrokeCap(StrokeCap.Round);
halo.setStrokeJoin(StrokeJoin.Round);
halo.setColor(color('#FFFFFF'));

/** Default jar for every theme: the play area with a thick black U-shaped outline. */
function drawJar(c: SkCanvas, scene: Scene) {
  const { left, right, top, floor } = WORLD.container;
  fill.setColor(color(scene.container));
  fill.setAlphaf(1);
  c.drawRect(Skia.XYWHRect(left, top, right - left, floor - top), fill);

  const t = 8; // line width; drawn outside the play area so pieces never cover it
  const o = t / 2;
  const u = Skia.PathBuilder.Make();
  u.moveTo(left - o, top - 6);
  u.lineTo(left - o, floor + o);
  u.lineTo(right + o, floor + o);
  u.lineTo(right + o, top - 6);
  const path = u.build();
  if (isDark(scene.background)) {
    halo.setAlphaf(0.45);
    halo.setStrokeWidth(t + 4);
    halo.setPathEffect(null);
    c.drawPath(path, halo);
  }
  inkStroke.setStrokeWidth(t);
  c.drawPath(path, inkStroke);
}

const dangerDash = Skia.Paint();
dangerDash.setAntiAlias(true);
dangerDash.setStyle(PaintStyle.Stroke);
dangerDash.setStrokeCap(StrokeCap.Round);
const DASH = Skia.PathEffect.MakeDash([14, 14], 0);
dangerDash.setPathEffect(DASH);

/** Danger line: thick black dashes; red and blinking when game over is near. */
function drawDangerDots(c: SkCanvas, state: FrameState, scene: Scene) {
  const { left, right } = WORLD.container;
  const y = WORLD.dangerY;
  dangerDash.setColor(color(INK));
  dangerDash.setAlphaf(1);
  dangerDash.setStrokeWidth(5);
  if (state.danger > 0) {
    const speed = 0.008 + 0.02 * state.danger; // radians per ms
    const blink = 0.5 + 0.5 * Math.abs(Math.sin(state.time * speed));
    dangerDash.setColor(color('#FF3B5C'));
    dangerDash.setAlphaf(0.5 + 0.5 * blink);
    dangerDash.setStrokeWidth(5 + 2 * state.danger);
  }
  if (state.danger <= 0 && isDark(scene.container)) {
    halo.setAlphaf(0.4);
    halo.setStrokeWidth(8);
    halo.setPathEffect(DASH);
    c.drawLine(left + 10, y, right - 10, y, halo);
    halo.setPathEffect(null);
  }
  c.drawLine(left + 10, y, right - 10, y, dangerDash);
}

export function drawFrame(state: FrameState, theme: Theme, scene: Scene, layout: Layout): SkPicture {
  const rec = Skia.PictureRecorder();
  const c = rec.beginRecording(Skia.XYWHRect(0, 0, layout.width, layout.height));

  c.drawColor(color(scene.background));
  c.save();
  const [sx, sy] = shakeOffset(state.bursts, state.time);
  c.translate(layout.offsetX + sx * layout.scale, layout.offsetY + sy * layout.scale);
  c.scale(layout.scale, layout.scale);

  drawAmbient(c, scene, state.time);

  drawJar(c, scene);
  drawDangerDots(c, state, scene);

  // Aim guide: a soft vertical line from the held piece down to where it will land.
  const h = state.held;
  if (h) {
    fill.setColor(color('rgba(255,255,255,0.18)'));
    const from = h.y + h.r;
    if (state.guideToY > from) c.drawRect(Skia.XYWHRect(h.x - 1.5, from, 3, state.guideToY - from), fill);
  }

  for (const p of state.pieces) {
    const j = jelly(p.age);
    if (j === 0) {
      drawPiece(c, p.tier, p.x, p.y, p.r * popScale(p.age), p.angle, theme);
      continue;
    }
    c.save();
    c.translate(p.x, p.y);
    c.scale(1 + j, 1 - j);
    drawPiece(c, p.tier, 0, 0, p.r * popScale(p.age), p.angle, theme);
    c.restore();
  }
  for (const b of state.bursts) drawBurst(c, b, theme);
  if (h) {
    // The held piece bobs and sways a little, waiting to be dropped.
    const bob = Math.sin(state.time * 0.005) * 2.5;
    const sway = Math.sin(state.time * 0.0035) * 0.12;
    drawPiece(c, h.tier, h.x, h.y + bob, h.r, sway, theme);
  }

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
