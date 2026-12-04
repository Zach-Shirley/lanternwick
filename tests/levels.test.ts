import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels';
import { ROWS, type LevelData } from '../src/level';

// Reachability over standing cells, with jump limits a little tighter than the real physics
// (real: about 3.3 tiles high, 4.3 tiles across at full run).
function standable(L: LevelData, extra: Set<string>) {
  const solidTop = (x: number, y: number) => {
    if (y >= ROWS) return false;
    const t = L.tiles[y]?.[x];
    return t === '#' || t === '=' || t === '~';
  };
  return (x: number, y: number) => {
    if (x < 0 || x >= L.width || y < 0 || y >= ROWS) return false;
    const here = L.tiles[y][x];
    if (here === '#' || here === '^' || here === 'w' || here === '~') return false;
    return solidTop(x, y + 1) || extra.has(`${x},${y}`);
  };
}

function reach(L: LevelData) {
  const lilyCells = new Set<string>();
  for (const l of L.lilies) for (let x = l.x; x <= l.x + l.range + 1; x++) lilyCells.add(`${x},${l.y - 1}`);
  const can = standable(L, lilyCells);
  const head = (x: number, y: number) => L.tiles[y]?.[x] !== '#';
  const seen = new Set<string>();
  const q: [number, number][] = [L.start];
  seen.add(L.start.join(','));
  while (q.length) {
    const [x, y] = q.shift()!;
    for (let dx = -5; dx <= 5; dx++) for (let dy = -3; dy <= 10; dy++) {
      const tx = x + dx, ty = y + dy;
      if (!can(tx, ty)) continue;
      const adx = Math.abs(dx);
      const limit = dy <= -3 ? 2 : dy === -2 ? 3 : dy <= 0 ? 4 : Math.min(5, 4 + dy);
      if (adx > limit) continue;
      if (dy < 0 && !(head(x, y - 1) && head(tx, ty - 1))) continue;
      const k = `${tx},${ty}`;
      if (!seen.has(k)) { seen.add(k); q.push([tx, ty]); }
    }
  }
  return seen;
}

describe('levels', () => {
  for (const L of LEVELS) {
    it(`${L.name}: start stands on ground and the moon gate is reachable`, () => {
      const seen = reach(L);
      const [sx, sy] = L.start;
      expect(['#', '=', '~']).toContain(L.tiles[sy + 1][sx]);
      expect(seen.has(L.gate.join(',')), `gate ${L.gate}`).toBe(true);
      for (const lan of L.lanterns) expect(seen.has(lan.join(',')), `lantern ${lan}`).toBe(true);
    });
    it(`${L.name}: embers are not buried in stone`, () => {
      for (const [x, y] of L.embers) expect(L.tiles[y][x], `ember ${x},${y}`).not.toBe('#');
    });
  }
});
