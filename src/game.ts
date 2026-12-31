// Platformer rules: Wick's movement, light, shade blocks, enemies, lilies, embers, lanterns. No DOM.
import { ROWS, type LevelData } from './level';

export const LIGHT = 4.2;          // Wick's light radius in tiles
export const LANTERN_LIGHT = 3.6;
export const HIDDEN_LIGHT = 0;     // with the flame hidden
const GRAV = 62, JUMP_V = 20.5, RUN = 6.6, ACCEL = 60, AIR_ACCEL = 38, FRICTION = 50, MAX_FALL = 22;
const PW = 0.62, PH = 0.86;        // Wick's hitbox

export interface Input { left: boolean; right: boolean; jump: boolean; jumpPressed: boolean; hidePressed?: boolean; }

export interface Enemy { kind: 'moth' | 'flier'; x: number; y: number; vx: number; ox: number; oy: number; t: number; alive: boolean; squish: number; }
export interface LilyState { x0: number; y: number; range: number; speed: number; x: number; dir: number; dx: number; }

export type GameEvent = 'jump' | 'land' | 'ember' | 'lantern' | 'hurt' | 'bop' | 'splash' | 'win' | 'respawn' | 'step' | 'out' | 'hide' | 'show' | 'ready' | 'unready' | 'flower';

export class Game {
  x: number; y: number;          // Wick's feet (centre x, bottom y) in tiles
  vx = 0; vy = 0;
  facing = 1;
  grounded = false;
  flames = 3;
  invuln = 0;
  time = 0;
  deaths = 0;
  embersGot = new Set<number>();
  lit = new Set<number>();
  checkpoint: [number, number];
  enemies: Enemy[];
  lilies: LilyState[];
  won = false;
  hidden = false;                // is Wick hiding the flame?
  waiting = false;               // a swap that happens as Wick's feet leave the block
  flowerGot = false;
  events: GameEvent[] = [];
  private coyote = 0;
  private buffer = 0;
  private onLily = -1;
  private stepT = 0;
  respawning = 0;

  constructor(public L: LevelData) {
    this.x = L.start[0] + 0.5; this.y = L.start[1] + 1;
    this.checkpoint = [this.x, this.y];
    this.enemies = L.spawns.map(s => ({ kind: s.kind, x: s.x + 0.5, y: s.y + 1, vx: s.kind === 'moth' ? -1.6 : 0, ox: s.x + 0.5, oy: s.y + 0.5, t: Math.random() * 6, alive: true, squish: 0 }));
    this.lilies = L.lilies.map(l => ({ x0: l.x, y: l.y, range: l.range, speed: l.speed, x: l.x, dir: 1, dx: 0 }));
  }

  tile(x: number, y: number): string {
    if (x < 0 || x >= this.L.width) return '#';      // level edges are walls
    if (y < 0) return ' ';
    if (y >= ROWS) return ' ';
    return this.L.tiles[y][x];
  }

  get light() { return this.hidden ? HIDDEN_LIGHT : LIGHT; }
  /** Night blocks are the other way round: they only hold you where no light falls. */
  nightSolid(tx: number, ty: number) { return this.tile(tx, ty) === '%' && !this.isLit(tx + 0.5, ty + 0.5); }
  /** a shade block counts as solid only when light reaches it */
  isLit(cx: number, cy: number): boolean {
    if (Math.hypot(cx - this.x, cy - (this.y - 0.5)) < this.light) return true;
    for (const i of this.lit) {
      const [lx, ly] = this.L.lanterns[i];
      if (Math.hypot(cx - (lx + 0.5), cy - (ly + 0.5)) < LANTERN_LIGHT) return true;
    }
    return false;
  }

  private solid(tx: number, ty: number): boolean {
    const t = this.tile(tx, ty);
    if (t === '#') return true;
    if (t === '~') return this.isLit(tx + 0.5, ty + 0.5);
    return false;
  }

  private collideX(): void {
    const top = Math.floor(this.y - PH + 0.01), bot = Math.floor(this.y - 0.01);
    if (this.vx > 0) {
      const tx = Math.floor(this.x + PW / 2);
      for (let ty = top; ty <= bot; ty++) if (this.solid(tx, ty)) { this.x = tx - PW / 2 - 0.001; this.vx = 0; return; }
    } else if (this.vx < 0) {
      const tx = Math.floor(this.x - PW / 2);
      for (let ty = top; ty <= bot; ty++) if (this.solid(tx, ty)) { this.x = tx + 1 + PW / 2 + 0.001; this.vx = 0; return; }
    }
  }

  private collideY(prevY: number): boolean {
    const l = Math.floor(this.x - PW / 2 + 0.01), r = Math.floor(this.x + PW / 2 - 0.01);
    if (this.vy > 0) {
      const ty = Math.floor(this.y);
      for (let tx = l; tx <= r; tx++) {
        const t = this.tile(tx, ty);
        const oneWay = (t === '=' || this.nightSolid(tx, ty)) && prevY <= ty + 0.001;
        if (this.solid(tx, ty) || oneWay) { this.y = ty; this.vy = 0; return true; }
      }
      // lilies
      for (let i = 0; i < this.lilies.length; i++) {
        const lp = this.lilies[i];
        if (this.x + PW / 2 > lp.x && this.x - PW / 2 < lp.x + 2 && prevY <= lp.y + 0.001 && this.y >= lp.y) {
          this.y = lp.y; this.vy = 0; this.onLily = i; return true;
        }
      }
    } else if (this.vy < 0) {
      const ty = Math.floor(this.y - PH);
      for (let tx = l; tx <= r; tx++) if (this.tile(tx, ty) === '#') { this.y = ty + 1 + PH; this.vy = 0; break; }
    }
    return false;
  }

  private swap() { this.hidden = !this.hidden; this.events.push(this.hidden ? 'hide' : 'show'); }
  /** Would the ground under Wick still be there with the flame the other way? */
  private holdsAfterSwap(): boolean {
    if (this.onLily >= 0) return true;
    this.hidden = !this.hidden;
    const ty = Math.floor(this.y + 0.01);
    let holds = false;
    for (let tx = Math.floor(this.x - PW / 2 + 0.01); tx <= Math.floor(this.x + PW / 2 - 0.01); tx++) if (this.solid(tx, ty) || this.tile(tx, ty) === '=' || this.nightSolid(tx, ty)) holds = true;
    this.hidden = !this.hidden;
    return holds;
  }

  hurt() {
    if (this.invuln > 0 || this.respawning > 0) return;
    this.flames--;
    this.invuln = 1.4;
    this.vy = -12; this.vx = -this.facing * 7;
    this.events.push('hurt');
    if (this.flames <= 0) this.die();
  }

  private die() {
    this.deaths++;
    this.respawning = 0.9;
    this.events.push('splash', 'out');
  }

  private respawn() {
    [this.x, this.y] = this.checkpoint;
    this.vx = this.vy = 0;
    if (this.flames <= 0) this.flames = 3;
    this.hidden = this.waiting = false;
    this.invuln = 1.2;
    this.events.push('respawn');
  }

  update(dt: number, inp: Input) {
    if (this.won) return;
    this.time += dt;
    // lilies drift back and forth
    for (const lp of this.lilies) {
      const before = lp.x;
      lp.x += lp.dir * lp.speed * dt;
      if (lp.x > lp.x0 + lp.range) { lp.x = lp.x0 + lp.range; lp.dir = -1; }
      if (lp.x < lp.x0) { lp.x = lp.x0; lp.dir = 1; }
      lp.dx = lp.x - before;
    }
    this.updateEnemies(dt);
    if (this.respawning > 0) {
      this.respawning -= dt;
      if (this.respawning <= 0) this.respawn();
      return;
    }
    if (this.invuln > 0) this.invuln -= dt;

    // ride the lily we stand on
    if (this.grounded && this.onLily >= 0) this.x += this.lilies[this.onLily].dx;

    if (inp.hidePressed) {
      // on a block the swap would melt, it waits for the jump: two calm taps instead of a trick in mid-air
      if (this.waiting) { this.waiting = false; this.events.push('unready'); }
      else if (this.grounded && !this.holdsAfterSwap()) { this.waiting = true; this.events.push('ready'); }
      else this.swap();
    }

    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir) this.facing = dir;
    const acc = this.grounded ? ACCEL : AIR_ACCEL;
    if (dir) this.vx += Math.sign(dir * RUN - this.vx) * Math.min(Math.abs(dir * RUN - this.vx), acc * dt);
    else if (this.grounded) this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), FRICTION * dt);

    if (inp.jumpPressed) this.buffer = 0.13;
    this.buffer -= dt; this.coyote -= dt;
    if (this.buffer > 0 && (this.grounded || this.coyote > 0)) {
      this.vy = -JUMP_V; this.grounded = false; this.coyote = 0; this.buffer = 0; this.onLily = -1;
      this.events.push('jump');
    }
    if (!inp.jump && this.vy < -6) this.vy = -6;     // short hop when jump is released early

    this.vy = Math.min(MAX_FALL, this.vy + GRAV * dt);
    this.x += this.vx * dt;
    this.collideX();
    const prevY = this.y;
    this.y += this.vy * dt;
    const wasGrounded = this.grounded;
    this.onLily = -1;
    this.grounded = this.collideY(prevY);
    if (this.waiting && !this.grounded) { this.waiting = false; this.swap(); }
    if (this.grounded) {
      this.coyote = 0.1;
      if (!wasGrounded && this.vy === 0 && prevY < this.y + 0.001) this.events.push('land');
      if (Math.abs(this.vx) > 1) { this.stepT -= dt; if (this.stepT <= 0) { this.stepT = 0.22; this.events.push('step'); } }
    }

    // thorns and water
    const l = Math.floor(this.x - PW / 2 + 0.1), r = Math.floor(this.x + PW / 2 - 0.1);
    for (let tx = l; tx <= r; tx++) {
      for (let ty = Math.floor(this.y - PH); ty <= Math.floor(this.y - 0.05); ty++) {
        const t = this.tile(tx, ty);
        if (t === '^' && this.y - (ty + 0.45) > 0) this.hurt();
        if (t === 'w') { this.flames = Math.max(0, this.flames - 1); if (this.flames <= 0) this.die(); else { this.events.push('splash'); this.respawning = 0.6; this.deaths++; } return; }
      }
    }
    if (this.y > ROWS + 1.5) { this.flames = Math.max(0, this.flames - 1); if (this.flames <= 0) { this.die(); return; } this.deaths++; this.respawning = 0.6; this.events.push('splash'); return; }

    // embers
    this.L.embers.forEach(([ex, ey], i) => {
      if (this.embersGot.has(i)) return;
      if (Math.abs(ex + 0.5 - this.x) < 0.7 && Math.abs(ey + 0.5 - (this.y - PH / 2)) < 0.8) { this.embersGot.add(i); this.events.push('ember'); }
    });
    const f = this.L.flower;
    if (f && !this.flowerGot && Math.abs(f[0] + 0.5 - this.x) < 0.8 && Math.abs(f[1] + 0.5 - (this.y - PH / 2)) < 0.9) { this.flowerGot = true; this.events.push('flower'); }
    // lanterns: touch to light, becomes the checkpoint
    this.L.lanterns.forEach(([lx, ly], i) => {
      if (this.lit.has(i)) return;
      if (Math.abs(lx + 0.5 - this.x) < 0.9 && Math.abs(ly + 1 - this.y) < 1.2) {
        this.lit.add(i); this.checkpoint = [lx + 0.5, ly + 1]; this.flames = 3; this.events.push('lantern');
      }
    });
    // moon gate
    const [gx, gy] = this.L.gate;
    if (Math.abs(gx + 0.5 - this.x) < 0.8 && Math.abs(gy + 1 - this.y) < 1.5) { this.won = true; this.events.push('win'); }
  }

  private updateEnemies(dt: number) {
    for (const e of this.enemies) {
      if (!e.alive) { e.squish += dt; continue; }
      e.t += dt;
      if (e.kind === 'moth') {
        const nx = e.x + e.vx * dt;
        const ahead = Math.floor(nx + Math.sign(e.vx) * 0.4);
        const footY = Math.floor(e.y + 0.1);
        const wall = this.solid(ahead, Math.floor(e.y - 0.5));
        const floor = this.tile(ahead, footY);
        const hasFloor = floor === '#' || floor === '=' || floor === '~';
        if (wall || !hasFloor) e.vx = -e.vx; else e.x = nx;
      } else {
        e.x = e.ox + Math.sin(e.t * 0.9) * 2.2;
        e.y = e.oy + 0.5 + Math.sin(e.t * 2.1) * 0.7;
      }
      if (this.respawning > 0) continue;
      // touch Wick?
      const ex0 = e.x - 0.4, ex1 = e.x + 0.4, ey0 = e.y - 0.7, ey1 = e.y;
      const px0 = this.x - PW / 2, px1 = this.x + PW / 2, py0 = this.y - PH, py1 = this.y;
      if (px1 > ex0 && px0 < ex1 && py1 > ey0 && py0 < ey1) {
        if (this.vy > 2 && this.y - ey0 < 0.45) {
          e.alive = false; this.vy = -14; this.events.push('bop');
        } else this.hurt();
      }
    }
  }

  drain() { const e = this.events; this.events = []; return e; }
}
