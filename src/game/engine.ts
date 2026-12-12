import Matter from 'matter-js';
import {
  DROP_COOLDOWN_MS,
  EFFECTS,
  GAME_OVER,
  PHYSICS,
  randomDropTier,
  SCORING,
  TIER_COUNT,
  TIER_RADII,
  WORLD,
} from './config';

export type GameState = 'playing' | 'paused' | 'over';

export type Piece = {
  id: number;
  tier: number;
  x: number;
  y: number;
  angle: number;
  r: number;
  /** ms since this piece appeared (drives the merge pop animation). */
  age: number;
};

/** The piece waiting at the top, following the player's finger. */
export type HeldPiece = { tier: number; x: number; y: number; r: number };

/** Short-lived visual effect at a merge location. */
export type Burst = { x: number; y: number; r: number; tier: number; age: number };

export type GameEvent =
  | { type: 'next' } // nextTier changed
  | { type: 'merge'; tier: number; combo: number; points: number }
  | { type: 'drop'; tier: number }
  | { type: 'danger'; level: number } // a piece stays over the line; sent every DANGER_BEEP_MS, level 0..1
  | { type: 'state' } // playing / paused / over changed
  | { type: 'reset' };

/** Interval between the warning beeps while a piece is over the danger line. */
const DANGER_BEEP_MS = 400;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const MAX_TIER = TIER_COUNT - 1;

/** Owns the physics world and the game rules. Knows nothing about rendering or React. */
export class GameEngine {
  private engine: Matter.Engine;
  private tierOf = new Map<number, number>(); // body.id → tier
  private bornAt = new Map<number, number>(); // body.id → time it appeared
  private listeners = new Set<(e: GameEvent) => void>();
  private time = 0; // ms of simulated time

  // --- Drop state ---
  /** Tier of the piece in hand, or null while waiting for the cooldown. */
  private heldTier: number | null = randomDropTier();
  /** Tier that goes into the hand once the cooldown is over. */
  private pendingTier: number | null = null;
  private cooldownLeft = 0;
  private aimX = (WORLD.container.left + WORLD.container.right) / 2;

  // --- Merge state ---
  private contacts: [Matter.Body, Matter.Body][] = [];
  private lastMergeAt = -Infinity;
  private bursts: { x: number; y: number; r: number; tier: number; born: number }[] = [];

  /** Shown in the "Next" preview. */
  nextTier = randomDropTier();
  score = 0;
  combo = 0;
  highestTier = 0;
  state: GameState = 'playing';
  /** How long a piece has been completely above the danger line (0 = safe). */
  private overTime = 0;
  /** A settled piece overlaps the danger line (shown in red, no countdown yet). */
  private onLine = false;

  constructor() {
    this.engine = Matter.Engine.create({ positionIterations: 8, velocityIterations: 6 });
    this.engine.gravity.y = PHYSICS.gravity;
    this.addWalls();
    // Record touching pairs; they are merged after the physics step, never during it.
    const collect = (e: Matter.IEventCollision<Matter.Engine>) => {
      for (const p of e.pairs) this.contacts.push([p.bodyA, p.bodyB]);
    };
    Matter.Events.on(this.engine, 'collisionStart', collect);
    Matter.Events.on(this.engine, 'collisionActive', collect);
  }

  /** Listen to game events. Returns an unsubscribe function. */
  subscribe(fn: (e: GameEvent) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(e: GameEvent) {
    this.listeners.forEach((fn) => fn(e));
  }

  private addWalls() {
    const { left, right, top, floor } = WORLD.container;
    const t = WORLD.wallThickness;
    // Walls reach well above the jar so pieces can never fly out.
    const wallH = floor - top + 600;
    const wallCenterY = floor - wallH / 2;
    const opts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      friction: PHYSICS.wallFriction,
      restitution: 0,
    };
    Matter.Composite.add(this.engine.world, [
      Matter.Bodies.rectangle(left - t / 2, wallCenterY, t, wallH, opts),
      Matter.Bodies.rectangle(right + t / 2, wallCenterY, t, wallH, opts),
      Matter.Bodies.rectangle((left + right) / 2, floor + t / 2, right - left + 2 * t, t, opts),
    ]);
  }

  private clampX(x: number, tier: number) {
    const r = TIER_RADII[tier];
    return clamp(x, WORLD.container.left + r, WORLD.container.right - r);
  }

  private spawn(x: number, y: number, tier: number): Matter.Body {
    const r = TIER_RADII[tier];
    const body = Matter.Bodies.circle(this.clampX(x, tier), Math.min(y, WORLD.container.floor - r), r, {
      restitution: PHYSICS.restitution,
      friction: PHYSICS.friction,
      frictionAir: PHYSICS.frictionAir,
      density: PHYSICS.density,
    });
    this.tierOf.set(body.id, tier);
    this.bornAt.set(body.id, this.time);
    this.highestTier = Math.max(this.highestTier, tier);
    Matter.Composite.add(this.engine.world, body);
    return body;
  }

  private removeBody(b: Matter.Body) {
    Matter.Composite.remove(this.engine.world, b);
    this.tierOf.delete(b.id);
    this.bornAt.delete(b.id);
  }

  /** Move the held piece to world x. */
  aim(x: number) {
    this.aimX = x;
  }

  /** Drop the held piece. Returns false if nothing is in hand (cooldown). */
  release(): boolean {
    if (this.state !== 'playing' || this.heldTier === null) return false;
    const dropped = this.heldTier;
    this.spawn(this.aimX, WORLD.dropY, dropped);
    this.heldTier = null;
    this.pendingTier = this.nextTier;
    this.nextTier = randomDropTier();
    this.cooldownLeft = DROP_COOLDOWN_MS;
    this.emit({ type: 'drop', tier: dropped });
    this.emit({ type: 'next' });
    return true;
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.emit({ type: 'state' });
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.emit({ type: 'state' });
  }

  /** 0 = safe, 1 = game over. Used to make the danger line blink. */
  danger(): number {
    return Math.min(1, this.overTime / GAME_OVER.limitMs);
  }

  /** True while a settled piece touches the danger line. */
  touchingLine(): boolean {
    return this.onLine;
  }

  /** Simulated time in ms (stops while paused). */
  now(): number {
    return this.time;
  }

  step(ms: number) {
    if (this.state !== 'playing') return; // frozen while paused or after game over
    this.time += ms;
    Matter.Engine.update(this.engine, ms);
    this.resolveMerges();
    this.checkGameOver(ms);
    if (this.state !== 'playing') return;

    if (this.heldTier === null && this.pendingTier !== null) {
      this.cooldownLeft -= ms;
      if (this.cooldownLeft <= 0) {
        this.heldTier = this.pendingTier;
        this.pendingTier = null;
      }
    }
    if (this.combo > 0 && this.time - this.lastMergeAt > SCORING.comboWindowMs) this.combo = 0;
    this.bursts = this.bursts.filter((b) => this.time - b.born < EFFECTS.burstMs);
  }

  private checkGameOver(ms: number) {
    // Game over only counts pieces entirely above the line; touching it just turns it red.
    let above = false;
    let touching = false;
    for (const b of Matter.Composite.allBodies(this.engine.world)) {
      const tier = this.tierOf.get(b.id);
      if (tier === undefined) continue;
      if (this.time - (this.bornAt.get(b.id) ?? 0) < GAME_OVER.graceMs) continue;
      if (b.position.y - TIER_RADII[tier] < WORLD.dangerY) touching = true;
      if (b.position.y + TIER_RADII[tier] < WORLD.dangerY) {
        above = true;
        break;
      }
    }
    this.onLine = touching;
    const before = this.overTime;
    this.overTime = above ? this.overTime + ms : 0;
    const beep = before === 0 || Math.floor(this.overTime / DANGER_BEEP_MS) > Math.floor(before / DANGER_BEEP_MS);
    if (above && beep && this.overTime < GAME_OVER.limitMs)
      this.emit({ type: 'danger', level: Math.min(1, this.overTime / GAME_OVER.limitMs) });
    if (this.overTime >= GAME_OVER.limitMs) {
      this.state = 'over';
      this.emit({ type: 'state' });
    }
  }

  private resolveMerges() {
    const used = new Set<number>(); // a body merges at most once per step
    for (const [a, b] of this.contacts) {
      if (used.has(a.id) || used.has(b.id)) continue;
      const tier = this.tierOf.get(a.id);
      if (tier === undefined || tier !== this.tierOf.get(b.id)) continue; // wall, or different tiers
      used.add(a.id);
      used.add(b.id);

      const x = (a.position.x + b.position.x) / 2;
      const y = (a.position.y + b.position.y) / 2;
      this.removeBody(a);
      this.removeBody(b);

      this.combo = this.time - this.lastMergeAt <= SCORING.comboWindowMs ? this.combo + 1 : 1;
      this.lastMergeAt = this.time;
      const multiplier = Math.min(1 + (this.combo - 1) * SCORING.comboStep, SCORING.comboMaxMultiplier);

      let base: number;
      let newTier: number;
      if (tier === MAX_TIER) {
        base = SCORING.maxMergeBonus; // both vanish
        newTier = MAX_TIER;
      } else {
        newTier = tier + 1;
        const merged = this.spawn(x, y, newTier);
        used.add(merged.id);
        Matter.Body.setVelocity(merged, {
          x: (a.velocity.x + b.velocity.x) / 4,
          y: (a.velocity.y + b.velocity.y) / 4,
        });
        base = SCORING.forTier(newTier);
      }
      const points = Math.round(base * multiplier);
      this.score += points;
      this.highestTier = Math.max(this.highestTier, newTier);
      this.bursts.push({ x, y, r: TIER_RADII[newTier], tier: newTier, born: this.time });
      this.emit({ type: 'merge', tier: newTier, combo: this.combo, points });
    }
    this.contacts = [];
  }

  held(): HeldPiece | null {
    if (this.heldTier === null) return null;
    return {
      tier: this.heldTier,
      x: this.clampX(this.aimX, this.heldTier),
      y: WORLD.dropY,
      r: TIER_RADII[this.heldTier],
    };
  }

  pieces(): Piece[] {
    const out: Piece[] = [];
    for (const b of Matter.Composite.allBodies(this.engine.world)) {
      const tier = this.tierOf.get(b.id);
      if (tier === undefined) continue; // walls
      out.push({
        id: b.id,
        tier,
        x: b.position.x,
        y: b.position.y,
        angle: b.angle,
        r: TIER_RADII[tier],
        age: this.time - (this.bornAt.get(b.id) ?? 0),
      });
    }
    return out;
  }

  effects(): Burst[] {
    return this.bursts.map((b) => ({ x: b.x, y: b.y, r: b.r, tier: b.tier, age: this.time - b.born }));
  }

  /** Y of the first surface straight below x (top of a piece, or the floor). Used for the aim guide. */
  surfaceBelow(x: number, pieces: Piece[]): number {
    let y = WORLD.container.floor;
    for (const p of pieces) {
      const dx = Math.abs(p.x - x);
      if (dx < p.r) y = Math.min(y, p.y - Math.sqrt(p.r * p.r - dx * dx));
    }
    return y;
  }

  reset() {
    for (const b of Matter.Composite.allBodies(this.engine.world)) {
      if (this.tierOf.has(b.id)) this.removeBody(b);
    }
    this.contacts = [];
    this.bursts = [];
    this.heldTier = randomDropTier();
    this.pendingTier = null;
    this.nextTier = randomDropTier();
    this.score = 0;
    this.combo = 0;
    this.highestTier = 0;
    this.lastMergeAt = -Infinity;
    this.overTime = 0;
    this.onLine = false;
    this.state = 'playing';
    this.emit({ type: 'reset' });
  }
}
