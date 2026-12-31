import { describe, expect, it } from 'vitest';
import { Game, LANTERN_LIGHT, type Input } from '../src/game';
import { level } from '../src/level';
import { LEVELS } from '../src/levels';

const STEP = 1 / 60;
const idle: Input = { left: false, right: false, jump: false, jumpPressed: false };

/** Search real play (walk, jump, hide or show the flame at any moment) from the ground near the flower. */
function canPick(full: typeof LEVELS[number], hiding: boolean, calm = false) {
  const L = { ...full, embers: [], lanterns: [], spawns: [] };   // nothing the search needs
  const [fx] = L.flower!;
  const clone = (g: Game) => {
    const c = Object.assign(Object.create(Game.prototype), g) as Game;
    c.events = []; c.lit = new Set(g.lit); c.embersGot = new Set(g.embersGot); c.lilies = g.lilies.map(l => ({ ...l }));
    return c;
  };
  const queue: Game[] = [];
  const add = (x: number, y: number) => { const g = new Game(L); g.enemies = []; g.x = x + 0.5; g.y = y; g.checkpoint = [g.x, g.y]; queue.push(g); };
  for (let x = Math.max(0, fx - 11); x < Math.min(L.width, fx + 11); x++) for (let y = 9; y <= 11; y++) if (L.tiles[y][x] === '#' && L.tiles[y - 1][x] === ' ') { add(x, y); break; }
  const seen = new Set<string>();
  for (let n = 0; n < queue.length && n < 60000; n++) {
    const g = queue[n];
    for (const dir of [0, 1, -1]) for (const jump of g.grounded ? [false, true] : [false]) for (const hide of hiding && !(calm && (!g.grounded || jump)) ? [false, true] : [false]) {
      const c = clone(g);
      for (let i = 0; i < 6; i++) c.update(STEP, { left: dir < 0, right: dir > 0, jump: true, jumpPressed: jump && i === 0, hidePressed: hide && i === 0 });
      if (c.flowerGot) return true;
      if (c.deaths || c.flames < 3 || Math.abs(c.x - fx) > 13) continue;
      const k = [Math.round(c.x * 2), Math.round(c.y * 2), Math.round(c.vx / 3), Math.round(c.vy / 5), c.hidden, c.waiting, c.grounded].join();
      if (!seen.has(k)) { seen.add(k); queue.push(c); }
    }
  }
  return false;
}

describe('hiding the flame', () => {
  const L = level('t', '', 10, 30, b => { b.ground(0, 9).night(10, 15, 11).ground(16, 29).begin(5, 10).end(25, 10); });
  const walk = (g: Game) => { for (let t = 0; t < 4 && !g.won; t += STEP) g.update(STEP, { ...idle, right: true }); };
  it('moon blocks hold you in the dark and not in the light', () => {
    const lit = new Game(L); walk(lit);
    expect(lit.deaths).toBeGreaterThan(0);
    const dark = new Game(L); dark.update(STEP, { ...idle, hidePressed: true }); walk(dark);
    expect(dark.won).toBe(true); expect(dark.deaths).toBe(0);
  });
  it('shade blocks let go when the flame is hidden', () => {
    const S = level('t', '', 10, 30, b => { b.ground(0, 9).shade(10, 15, 11).ground(16, 29).begin(5, 10).end(25, 10); });
    const g = new Game(S); g.update(STEP, { ...idle, hidePressed: true }); walk(g);
    expect(g.deaths).toBeGreaterThan(0);
  });
});

describe('a swap on a block that would vanish', () => {
  const L = level('t', '', 10, 30, b => { b.ground(0, 3).shade(4, 12, 11).ground(13, 29).begin(1, 10).end(25, 10); });
  const onShade = () => { const g = new Game(L); g.x = 7; g.y = 11; g.update(STEP, idle); expect(g.grounded).toBe(true); return g; };
  it('waits, and happens as Wick jumps', () => {
    const g = onShade(); g.update(STEP, { ...idle, hidePressed: true });
    for (let i = 0; i < 30; i++) g.update(STEP, idle);
    expect(g.waiting).toBe(true); expect(g.hidden).toBe(false); expect(g.grounded).toBe(true);
    g.update(STEP, { ...idle, jump: true, jumpPressed: true });
    expect(g.hidden).toBe(true); expect(g.waiting).toBe(false);
  });
  it('a second tap calls it off, and on firm ground there is no wait', () => {
    const g = onShade(); g.update(STEP, { ...idle, hidePressed: true }); g.update(STEP, { ...idle, hidePressed: true });
    expect(g.waiting).toBe(false); expect(g.hidden).toBe(false);
    const f = new Game(L); f.update(STEP, idle); f.update(STEP, { ...idle, hidePressed: true });
    expect(f.hidden).toBe(true);
  });
});

describe('moonflowers', () => {
  it('no lantern shines on a moon block', () => {
    for (const L of LEVELS) L.tiles.forEach((row, y) => [...row].forEach((t, x) => {
      if (t === '%') for (const [lx, ly] of L.lanterns) expect(Math.hypot(x - lx, y - ly)).toBeGreaterThan(LANTERN_LIGHT);
    }));
  });
  for (const L of LEVELS) it(`${L.name}: can be reached, but only by hiding the flame`, () => {
    expect(L.flower).not.toBeNull();
    expect(canPick(L, true)).toBe(true);
    expect(canPick(L, false)).toBe(false);
  }, 120000);
  for (const L of LEVELS) it(`${L.name}: can be reached without ever swapping in mid-air`, () => { expect(canPick(L, true, true)).toBe(true); }, 120000);
});
