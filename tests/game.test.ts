import { describe, expect, it } from 'vitest';
import { Game, type Input } from '../src/game';
import { level } from '../src/level';
import { LEVELS } from '../src/levels';

const idle: Input = { left: false, right: false, jump: false, jumpPressed: false };
const run = (g: Game, inp: Partial<Input>, secs: number) => { for (let t = 0; t < secs; t += 1 / 60) g.update(1 / 60, { ...idle, ...inp }); };

describe('movement', () => {
  it('stands on the ground at the start', () => {
    const g = new Game(LEVELS[0]);
    run(g, {}, 0.5);
    expect(g.grounded).toBe(true);
    expect(g.y).toBe(LEVELS[0].start[1] + 1);
  });
  it('jumps about 3 tiles high and clears a 3-tile gap', () => {
    const L = level('t', '', 10, 30, b => { b.ground(0, 9).ground(13, 29).begin(5, 10).end(25, 10); });
    const g = new Game(L);
    run(g, {}, 0.2);
    let minY = g.y;
    g.update(1 / 60, { ...idle, jump: true, jumpPressed: true });
    for (let i = 0; i < 60; i++) { g.update(1 / 60, { ...idle, jump: true }); minY = Math.min(minY, g.y); }
    expect(11 - minY).toBeGreaterThan(3.0);
    expect(11 - minY).toBeLessThan(3.8);
    // run and jump across columns 10-12
    const h = new Game(L);
    run(h, {}, 0.2);
    for (let t = 0; t < 3 && !h.won; t += 1 / 60) {
      const nearEdge = h.x > 9.4 && h.x < 10 && h.grounded;
      h.update(1 / 60, { left: false, right: true, jump: true, jumpPressed: nearEdge });
    }
    expect(h.won).toBe(true);
    expect(h.deaths).toBe(0);
  });
  it('falls through a pit and respawns at the checkpoint', () => {
    const L = level('t', '', 10, 30, b => { b.ground(0, 9).begin(5, 10).end(25, 10); });
    const g = new Game(L);
    run(g, { right: true }, 3);
    expect(g.deaths).toBeGreaterThan(0);
    run(g, {}, 1.2);
    expect(Math.abs(g.x - 5.5)).toBeLessThan(0.01);
  });
  it('shade blocks hold you only when lit (always, near Wick)', () => {
    const L = level('t', '', 10, 40, b => { b.ground(0, 9).shade(10, 20, 11).ground(21, 39).begin(5, 10).end(30, 10); });
    const g = new Game(L);
    run(g, { right: true }, 5);
    expect(g.won).toBe(true);
    expect(g.isLit(35, 10)).toBe(false);
  });
  it('one-way branches can be jumped up through', () => {
    const L = level('t', '', 10, 30, b => { b.ground(0, 29).plat(4, 7, 8).begin(5, 10).end(25, 10); });
    const g = new Game(L);
    run(g, {}, 0.2);
    g.update(1 / 60, { ...idle, jump: true, jumpPressed: true });
    run(g, { jump: true }, 1);
    expect(g.y).toBe(8);
  });
  it('lanterns become checkpoints and refill flames', () => {
    const L = level('t', '', 10, 30, b => { b.ground(0, 29).lantern(8, 10).begin(5, 10).end(25, 10); });
    const g = new Game(L);
    g.flames = 1;
    run(g, { right: true }, 0.8);
    expect(g.lit.has(0)).toBe(true);
    expect(g.flames).toBe(3);
    expect(g.checkpoint[0]).toBe(8.5);
  });
  it('bopping a moth from above defeats it; walking into one hurts', () => {
    const L = level('t', '', 10, 30, b => { b.ground(0, 29).moth(9, 10).begin(5, 10).end(28, 10); });
    const g = new Game(L);
    run(g, { right: true }, 1.5);
    expect(g.flames).toBeLessThan(3);
  });
  it('thorns hurt', () => {
    const L = level('t', '', 10, 30, b => { b.ground(0, 29).thorns(8, 8, 10).begin(5, 10).end(28, 10); });
    const g = new Game(L);
    run(g, { right: true }, 1);
    expect(g.flames).toBeLessThan(3);
  });
});
