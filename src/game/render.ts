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
import { PIECE_IMAGE_PAD, pieceImage } from './pieceImages';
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
const dashed = Skia.Paint();
dashed.setAntiAlias(true);
dashed.setStyle(PaintStyle.Stroke);
dashed.setStrokeWidth(2);
dashed.setPathEffect(Skia.PathEffect.MakeDash([10, 8], 0));

const RAD_TO_DEG = 180 / Math.PI;
/** Half-size of a non-ball emoji inside the unit circle. */
const EMOJI_HALF = 0.8;
const UNIT_RRECT = Skia.RRectXY(Skia.XYWHRect(-1, -1, 2, 2), 1, 1);

/**
 * One piece: base disc + theme details (rotating with the piece),
 * then outline and a fixed shine (the light doesn't rotate).
 */
function drawPiece(c: SkCanvas, tier: number, x: number, y: number, r: number, angle: number, theme: Theme) {
  const picture = pieceImage(theme.id, tier);
  if (picture) {
    // A picture has its own outline and shading: draw it as is, rolling with the piece.
    const h = r * PIECE_IMAGE_PAD;
    c.save();
    c.translate(x, y);
    c.rotate(angle * RAD_TO_DEG, 0, 0);
    c.drawImageRectOptions(
      picture,
      Skia.XYWHRect(0, 0, picture.width(), picture.height()),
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

export function drawFrame(state: FrameState, theme: Theme, scene: Scene, layout: Layout): SkPicture {
  const rec = Skia.PictureRecorder();
  const c = rec.beginRecording(Skia.XYWHRect(0, 0, layout.width, layout.height));

  c.drawColor(color(scene.background));
  c.save();
  c.translate(layout.offsetX, layout.offsetY);
  c.scale(layout.scale, layout.scale);

  // Jar
  const { left, right, top, floor } = WORLD.container;
  fill.setColor(color(scene.container));
  c.drawRect(Skia.XYWHRect(left, top, right - left, floor - top), fill);
  fill.setColor(color(scene.wall));
  const wt = 8;
  c.drawRect(Skia.XYWHRect(left - wt, top, wt, floor - top + wt), fill);
  c.drawRect(Skia.XYWHRect(right, top, wt, floor - top + wt), fill);
  c.drawRect(Skia.XYWHRect(left - wt, floor, right - left + 2 * wt, wt), fill);

  // Danger line: calm when safe, blinking faster and redder as game over approaches.
  if (state.danger > 0) {
    const speed = 0.008 + 0.02 * state.danger; // radians per ms
    const blink = 0.5 + 0.5 * Math.abs(Math.sin(state.time * speed));
    fill.setColor(color('#FF3030'));
    fill.setAlphaf(0.12 * blink * (0.5 + state.danger));
    c.drawRect(Skia.XYWHRect(left, WORLD.dangerY - 30, right - left, 60), fill); // red glow band
    dashed.setColor(color('#FF3030'));
    dashed.setAlphaf(blink);
    dashed.setStrokeWidth(3);
  } else {
    dashed.setColor(color('rgba(255,80,80,0.55)'));
    dashed.setStrokeWidth(2);
  }
  c.drawLine(left, WORLD.dangerY, right, WORLD.dangerY, dashed);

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
const fitScale = (theme: Theme, tier: number) => (pieceImage(theme.id, tier) ? 1 / PIECE_IMAGE_PAD : 1);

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
