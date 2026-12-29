// Level format and a tiny builder for writing levels by hand.
// Tiles: '%' night block (solid only in the dark),
// '#' moss stone, '=' one-way branch, '~' shade block (solid only in light), '^' thorns, 'w' water.

export const ROWS = 14;

export interface Lily { x: number; y: number; range: number; speed: number; }
export interface Spawn { kind: 'moth' | 'flier'; x: number; y: number; }
export interface LevelData {
  name: string;
  brief: string;
  par: number;               // seconds for the time star
  tiles: string[][];         // [row][col]
  width: number;
  start: [number, number];
  gate: [number, number];
  embers: [number, number][];
  lanterns: [number, number][];
  lilies: Lily[];
  spawns: Spawn[];
  flower: [number, number] | null;   // the hidden moonflower
}

export class Builder {
  tiles: string[][];
  start: [number, number] = [2, 10];
  gate: [number, number] = [0, 0];
  embers: [number, number][] = [];
  lanterns: [number, number][] = [];
  lilies: Lily[] = [];
  spawns: Spawn[] = [];
  bloom: [number, number] | null = null;
  constructor(public width: number) {
    this.tiles = Array.from({ length: ROWS }, () => Array(width).fill(' '));
  }
  private set(x: number, y: number, c: string) { if (x >= 0 && x < this.width && y >= 0 && y < ROWS) this.tiles[y][x] = c; }
  /** solid ground from column x0 to x1 (inclusive), top surface at row `top` */
  ground(x0: number, x1: number, top = 11) { for (let x = x0; x <= x1; x++) for (let y = top; y < ROWS; y++) this.set(x, y, '#'); return this; }
  /** a floating stone ledge */
  block(x0: number, x1: number, y0: number, y1 = y0) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.set(x, y, '#'); return this; }
  plat(x0: number, x1: number, y: number) { for (let x = x0; x <= x1; x++) this.set(x, y, '='); return this; }
  shade(x0: number, x1: number, y: number) { for (let x = x0; x <= x1; x++) this.set(x, y, '~'); return this; }
  night(x0: number, x1: number, y: number) { for (let x = x0; x <= x1; x++) this.set(x, y, '%'); return this; }
  flower(x: number, y: number) { this.bloom = [x, y]; return this; }
  thorns(x0: number, x1: number, y: number) { for (let x = x0; x <= x1; x++) this.set(x, y, '^'); return this; }
  water(x0: number, x1: number) { for (let x = x0; x <= x1; x++) for (let y = 12; y < ROWS; y++) this.set(x, y, 'w'); return this; }
  ember(x: number, y: number) { this.embers.push([x, y]); return this; }
  embersRow(x0: number, x1: number, y: number, step = 1) { for (let x = x0; x <= x1; x += step) this.ember(x, y); return this; }
  embersArc(x0: number, y: number, n: number) { for (let i = 0; i < n; i++) this.ember(x0 + i, y - Math.round(Math.sin((i / (n - 1)) * Math.PI) * 2)); return this; }
  lantern(x: number, y: number) { this.lanterns.push([x, y]); return this; }
  lily(x: number, y: number, range: number, speed = 2) { this.lilies.push({ x, y, range, speed }); return this; }
  moth(x: number, y: number) { this.spawns.push({ kind: 'moth', x, y }); return this; }
  flier(x: number, y: number) { this.spawns.push({ kind: 'flier', x, y }); return this; }
  begin(x: number, y: number) { this.start = [x, y]; return this; }
  end(x: number, y: number) { this.gate = [x, y]; return this; }
}

export function level(name: string, brief: string, par: number, width: number, build: (b: Builder) => void): LevelData {
  const b = new Builder(width);
  build(b);
  return { name, brief, par, tiles: b.tiles, width, start: b.start, gate: b.gate, embers: b.embers, lanterns: b.lanterns, lilies: b.lilies, spawns: b.spawns, flower: b.bloom };
}
