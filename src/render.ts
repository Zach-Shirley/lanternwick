// Canvas drawing: moonlit paper-lantern forest, tiles, Wick, moths, and the darkness/light pass.
import { ROWS } from './level';
import { LANTERN_LIGHT, LIGHT, type Game } from './game';

function rng(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

interface Tree { x: number; h: number; w: number; lanterns: { dx: number; dy: number; c: string }[]; }

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private dark: HTMLCanvasElement;
  private dctx: CanvasRenderingContext2D;
  private layers: Tree[][] = [];
  private stars: [number, number, number][] = [];
  s = 40;                 // pixels per tile
  camX = 0; camY = 0;
  w = 0; h = 0;
  flowerSeen = false;     // this level's moonflower was found on an earlier run
  blue = false;           // all six found: Wick burns blue
  private lightR = LIGHT;
  bottomPad = 0;          // pixels reserved for touch controls
  private particles: { x: number; y: number; vx: number; vy: number; life: number; c: string }[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.dark = document.createElement('canvas');
    this.dctx = this.dark.getContext('2d')!;
    const r = rng(42);
    for (let i = 0; i < 90; i++) this.stars.push([r(), r() * 0.55, r() * 1.5 + 0.3]);
    const colors = ['#ff7a3d', '#ffb347', '#ff5e7a', '#ffd166'];
    for (let L = 0; L < 3; L++) {
      const trees: Tree[] = [];
      for (let x = 0; x < 60; x++) {
        const lanterns = [];
        const n = r() < 0.6 ? 1 + Math.floor(r() * 2) : 0;
        for (let k = 0; k < n; k++) lanterns.push({ dx: (r() - 0.5) * 1.6, dy: 0.25 + r() * 0.3, c: colors[Math.floor(r() * colors.length)] });
        trees.push({ x: x * (2.2 + L * 0.6) + r(), h: 0.45 + r() * 0.35 + L * 0.08, w: 0.6 + r() * 0.5, lanterns });
      }
      this.layers.push(trees);
    }
  }

  resize(w: number, h: number, touch: boolean) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = w; this.h = h;
    this.canvas.width = w * dpr; this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`; this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dark.width = w; this.dark.height = h;
    this.bottomPad = touch ? 130 : 0;
    const usable = h - this.bottomPad;
    this.s = Math.max(22, Math.min(usable / 12.5, w / (w > h ? 20 : 11)));
  }

  follow(g: Game, dt: number, snap = false) {
    const viewW = this.w / this.s, viewH = (this.h - this.bottomPad) / this.s;
    const tx = Math.max(0, Math.min(g.L.width - viewW, g.x - viewW * 0.42 + g.facing * 1.2));
    let ty: number;
    if (viewH >= ROWS) ty = ROWS - viewH;   // whole level fits: pin the ground to the bottom
    else ty = Math.max(0, Math.min(ROWS - viewH, g.y - viewH * 0.62));
    const k = snap ? 1 : Math.min(1, dt * 6);
    this.camX += (tx - this.camX) * k;
    this.camY += (ty - this.camY) * k;
  }

  burst(x: number, y: number, c: string, n = 12) {
    for (let i = 0; i < n; i++) this.particles.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 6, life: 0.6 + Math.random() * 0.4, c });
  }

  private sx(x: number) { return (x - this.camX) * this.s; }
  private sy(y: number) { return (y - this.camY) * this.s; }

  draw(g: Game, t: number, dt: number) {
    const c = this.ctx, s = this.s;
    // sky
    const sky = c.createLinearGradient(0, 0, 0, this.h);
    sky.addColorStop(0, '#070b24'); sky.addColorStop(0.6, '#13284a'); sky.addColorStop(1, '#1d3b4f');
    c.fillStyle = sky; c.fillRect(0, 0, this.w, this.h);
    for (const [x, y, r] of this.stars) {
      c.globalAlpha = 0.5 + Math.sin(t * 2 + x * 40) * 0.3; c.fillStyle = '#e8f0ff';
      c.beginPath(); c.arc(((x * this.w * 1.3 - this.camX * 2) % this.w + this.w) % this.w, y * this.h, r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    // moon
    const mx = this.w * 0.78, my = this.h * 0.16;
    const mg = c.createRadialGradient(mx, my, 10, mx, my, 140);
    mg.addColorStop(0, 'rgba(230,240,255,0.35)'); mg.addColorStop(1, 'rgba(230,240,255,0)');
    c.fillStyle = mg; c.fillRect(mx - 140, my - 140, 280, 280);
    c.fillStyle = '#eef3ff'; c.beginPath(); c.arc(mx, my, 34, 0, 7); c.fill();
    c.fillStyle = 'rgba(160,175,210,0.35)'; c.beginPath(); c.arc(mx - 10, my - 6, 7, 0, 7); c.arc(mx + 12, my + 9, 5, 0, 7); c.fill();

    // parallax forest with hanging paper lanterns
    const groundY = this.sy(ROWS - 2.6);
    this.layers.forEach((trees, L) => {
      const par = 0.15 + L * 0.2, alpha = 0.35 + L * 0.2;
      const tint = ['#132744', '#0f2036', '#0a1828'][L];
      const span = trees[trees.length - 1].x + 3;
      for (const tr of trees) {
        let x = (tr.x * s * 0.9 - this.camX * s * par) % (span * s * 0.9);
        if (x < -s * 3) x += span * s * 0.9;
        if (x > this.w + s * 3) continue;
        const top = groundY - tr.h * this.h;
        c.fillStyle = tint; c.globalAlpha = 1;
        c.fillRect(x - tr.w * s * 0.18, top, tr.w * s * 0.36, groundY - top + 4);
        c.beginPath(); c.ellipse(x, top, tr.w * s * 1.4, tr.w * s * 0.9, 0, 0, 7); c.fill();
        for (const ln of tr.lanterns) {
          const lx = x + ln.dx * s, ly = top + ln.dy * tr.w * s * 2 + Math.sin(t * 1.3 + tr.x) * 2;
          c.strokeStyle = tint; c.lineWidth = 1; c.beginPath(); c.moveTo(lx, top); c.lineTo(lx, ly); c.stroke();
          c.globalAlpha = alpha;
          const glow = c.createRadialGradient(lx, ly, 0, lx, ly, s * (0.5 + L * 0.2));
          glow.addColorStop(0, ln.c); glow.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = glow; c.fillRect(lx - s, ly - s, s * 2, s * 2);
          c.fillStyle = ln.c; c.beginPath(); c.ellipse(lx, ly, s * (0.09 + L * 0.04), s * (0.12 + L * 0.05), 0, 0, 7); c.fill();
          c.globalAlpha = 1;
        }
      }
    });
    // mist
    const mist = c.createLinearGradient(0, groundY - s * 3, 0, groundY + s);
    mist.addColorStop(0, 'rgba(120,160,200,0)'); mist.addColorStop(1, 'rgba(120,160,200,0.18)');
    c.fillStyle = mist; c.fillRect(0, groundY - s * 3, this.w, s * 4);

    // tiles
    const x0 = Math.max(0, Math.floor(this.camX) - 1), x1 = Math.min(g.L.width - 1, Math.ceil(this.camX + this.w / s) + 1);
    for (let y = 0; y < ROWS; y++) for (let x = x0; x <= x1; x++) {
      const tch = g.L.tiles[y][x];
      if (tch === ' ') continue;
      const px = this.sx(x), py = this.sy(y);
      if (tch === '#') this.stone(px, py, g.L.tiles[y - 1]?.[x] !== '#', x, y);
      else if (tch === '=') this.branch(px, py);
      else if (tch === '^') this.thorn(px, py, t);
      else if (tch === 'w') this.water(px, py, g.L.tiles[y - 1]?.[x] !== 'w', t, x);
      else if (tch === '~') this.shadeBlock(g, px, py, x, y, t);
      else if (tch === '%') this.nightBlock(g, px, py, x, y, t);
    }
    // lilies
    for (const lp of g.lilies) {
      const px = this.sx(lp.x), py = this.sy(lp.y);
      c.fillStyle = '#2f8a57'; c.beginPath(); c.ellipse(px + s, py + s * 0.12, s * 1.05, s * 0.22, 0, 0, 7); c.fill();
      c.fillStyle = '#4fbf7a'; c.beginPath(); c.ellipse(px + s, py + s * 0.06, s * 0.95, s * 0.16, 0, 0, 7); c.fill();
      c.fillStyle = '#ff9ec7'; c.beginPath(); c.arc(px + s * 1.4, py - s * 0.02, s * 0.12, 0, 7); c.fill();
    }
    // embers
    g.L.embers.forEach(([ex, ey], i) => {
      if (g.embersGot.has(i)) return;
      const px = this.sx(ex + 0.5), py = this.sy(ey + 0.5) + Math.sin(t * 3 + i) * s * 0.06;
      const gl = c.createRadialGradient(px, py, 0, px, py, s * 0.4);
      gl.addColorStop(0, 'rgba(255,200,90,0.9)'); gl.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = gl; c.fillRect(px - s * 0.4, py - s * 0.4, s * 0.8, s * 0.8);
      c.fillStyle = '#fff1c2'; c.beginPath(); c.moveTo(px, py - s * 0.16); c.lineTo(px + s * 0.1, py); c.lineTo(px, py + s * 0.16); c.lineTo(px - s * 0.1, py); c.fill();
    });
    // lanterns (checkpoints)
    g.L.lanterns.forEach(([lx, ly], i) => this.lantern(this.sx(lx + 0.5), this.sy(ly), g.lit.has(i), t));
    if (g.L.flower && !g.flowerGot) this.flower(this.sx(g.L.flower[0] + 0.5), this.sy(g.L.flower[1] + 0.5), t, this.flowerSeen);
    // moon gate
    this.gate(this.sx(g.L.gate[0] + 0.5), this.sy(g.L.gate[1] + 1), t);
    // moths
    for (const e of g.enemies) this.moth(e.x, e.y, e.kind, e.alive, e.squish, t, e.vx);
    // Wick
    if (g.respawning <= 0 && !(g.invuln > 0 && Math.floor(t * 12) % 2 === 0)) this.wick(g, t);

    // particles
    this.particles = this.particles.filter(p => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 12 * dt;
      c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = p.c;
      c.beginPath(); c.arc(this.sx(p.x), this.sy(p.y), s * 0.06, 0, 7); c.fill();
    }
    c.globalAlpha = 1;

    // darkness with light holes
    const d = this.dctx;
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, this.w, this.h);
    this.lightR += (g.light - this.lightR) * Math.min(1, dt * 14);
    d.fillStyle = `rgba(4,8,26,${0.62 - 0.14 * (1 - this.lightR / LIGHT)})`; d.fillRect(0, 0, this.w, this.h);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, a = 1) => {
      const gr = d.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.6, `rgba(0,0,0,${a * 0.75})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = gr; d.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const flick = 1 + Math.sin(t * 13) * 0.02 + Math.sin(t * 7.3) * 0.02;
    if (g.respawning <= 0) hole(this.sx(g.x), this.sy(g.y - 0.6), Math.max(1.5, this.lightR) * s * 1.1 * flick);
    if (g.hidden) for (let y = 0; y < ROWS; y++) for (let x = x0; x <= x1; x++) if (g.nightSolid(x, y)) hole(this.sx(x + 0.5), this.sy(y + 0.5), s * 1.1, 0.7);
    if (g.L.flower && !g.flowerGot) hole(this.sx(g.L.flower[0] + 0.5), this.sy(g.L.flower[1] + 0.5), s * 1.5, 0.9);
    g.L.lanterns.forEach(([lx, ly], i) => hole(this.sx(lx + 0.5), this.sy(ly + 0.3), (g.lit.has(i) ? LANTERN_LIGHT * 1.1 : 0.9) * s, g.lit.has(i) ? 1 : 0.4));
    g.L.embers.forEach(([ex, ey], i) => { if (!g.embersGot.has(i)) hole(this.sx(ex + 0.5), this.sy(ey + 0.5), s * 0.9, 0.5); });
    hole(this.sx(g.L.gate[0] + 0.5), this.sy(g.L.gate[1] - 0.2), s * 2.6, 0.9);
    c.drawImage(this.dark, 0, 0, this.w, this.h);
    // warm glow around Wick
    if (g.respawning <= 0 && !g.hidden) {
      c.globalCompositeOperation = 'lighter';
      const wx = this.sx(g.x), wy = this.sy(g.y - 0.9);
      const wg = c.createRadialGradient(wx, wy, 0, wx, wy, s * 2.2);
      wg.addColorStop(0, 'rgba(255,170,80,0.22)'); wg.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = wg; c.fillRect(wx - s * 2.2, wy - s * 2.2, s * 4.4, s * 4.4);
      c.globalCompositeOperation = 'source-over';
    }
  }

  private stone(px: number, py: number, top: boolean, x: number, y: number) {
    const c = this.ctx, s = this.s;
    c.fillStyle = (x + y) % 2 ? '#2a3346' : '#283043';
    c.fillRect(px, py, s + 0.5, s + 0.5);
    c.fillStyle = 'rgba(255,255,255,0.04)'; c.fillRect(px + s * 0.12, py + s * 0.18, s * 0.3, s * 0.12);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(px + s * 0.5, py + s * 0.6, s * 0.34, s * 0.1);
    if (top) {
      c.fillStyle = '#3f7a4f'; c.fillRect(px, py, s + 0.5, s * 0.2);
      c.fillStyle = '#5aa865';
      for (let k = 0; k < 4; k++) { const bx = px + ((x * 7 + k * 11) % 10) / 10 * s; c.beginPath(); c.arc(bx, py + s * 0.18, s * 0.09, 0, 7); c.fill(); }
    }
  }
  private branch(px: number, py: number) {
    const c = this.ctx, s = this.s;
    c.fillStyle = '#6b4a32'; c.beginPath(); c.roundRect(px, py + s * 0.05, s + 0.5, s * 0.28, s * 0.12); c.fill();
    c.fillStyle = '#8a6444'; c.fillRect(px, py + s * 0.08, s + 0.5, s * 0.06);
    c.fillStyle = '#4a9a5a'; c.beginPath(); c.ellipse(px + s * 0.3, py + s * 0.02, s * 0.16, s * 0.07, -0.4, 0, 7); c.fill();
  }
  private thorn(px: number, py: number, t: number) {
    const c = this.ctx, s = this.s;
    c.fillStyle = '#5a1f3d';
    for (let k = 0; k < 3; k++) {
      const bx = px + k * s / 3;
      c.beginPath(); c.moveTo(bx, py + s); c.lineTo(bx + s / 6, py + s * 0.42 + Math.sin(t * 2 + k) * 1.5); c.lineTo(bx + s / 3, py + s); c.fill();
    }
    c.fillStyle = '#b8336a';
    for (let k = 0; k < 3; k++) { const bx = px + k * s / 3 + s / 6; c.beginPath(); c.arc(bx, py + s * 0.46, s * 0.04, 0, 7); c.fill(); }
  }
  private water(px: number, py: number, top: boolean, t: number, x: number) {
    const c = this.ctx, s = this.s;
    c.fillStyle = top ? '#123a4a' : '#0c2a38';
    c.fillRect(px, py, s + 0.5, s + 0.5);
    if (top) {
      c.fillStyle = 'rgba(160,220,255,0.35)';
      const w = Math.sin(t * 2 + x) * s * 0.06;
      c.fillRect(px, py + s * 0.05 + w, s + 0.5, s * 0.06);
    }
  }
  private shadeBlock(g: Game, px: number, py: number, x: number, y: number, t: number) {
    const c = this.ctx, s = this.s;
    const lit = g.isLit(x + 0.5, y + 0.5);
    const dist = Math.hypot(x + 0.5 - g.x, y + 0.5 - (g.y - 0.5));
    if (lit) {
      const a = Math.max(0.55, 1 - dist / (LIGHT * 1.4));
      c.globalAlpha = a;
      const gr = c.createLinearGradient(px, py, px, py + s);
      gr.addColorStop(0, '#c9a8ff'); gr.addColorStop(1, '#6a4fc4');
      c.fillStyle = gr; c.beginPath(); c.roundRect(px + 1, py + 1, s - 2, s - 2, s * 0.15); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5; c.stroke();
      c.globalAlpha = 1;
    } else if (dist < LIGHT * 3.5) {
      // a dotted hint of where shade blocks wait
      c.globalAlpha = 0.5 + Math.sin(t * 2 + x) * 0.12;
      c.fillStyle = 'rgba(150,120,255,0.12)'; c.fillRect(px + 3, py + 3, s - 6, s - 6);
      c.strokeStyle = '#c9b2ff'; c.setLineDash([4, 4]); c.lineWidth = 2;
      c.strokeRect(px + 3, py + 3, s - 6, s - 6); c.setLineDash([]);
      c.globalAlpha = 1;
    }
  }
  /** the opposite of a shade block: pale stone in the dark, a dotted ghost in the light */
  private nightBlock(g: Game, px: number, py: number, x: number, y: number, t: number) {
    const c = this.ctx, s = this.s;
    if (g.nightSolid(x, y) && g.hidden) {
      const gr = c.createLinearGradient(px, py, px, py + s); gr.addColorStop(0, '#e6f3ff'); gr.addColorStop(1, '#5f8fc4');
      c.fillStyle = gr; c.beginPath(); c.roundRect(px + 1, py + 1, s - 2, s - 2, s * 0.15); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = 'rgba(40,80,130,0.55)'; c.beginPath(); c.arc(px + s * 0.5, py + s * 0.5, s * 0.2, 0.6, 5.2); c.arc(px + s * 0.58, py + s * 0.44, s * 0.15, 4.9, 0.9, true); c.fill();
    } else {
      c.globalAlpha = 0.65 + Math.sin(t * 2 + x) * 0.12;
      c.strokeStyle = '#bfe4ff'; c.setLineDash([4, 4]); c.lineWidth = 2; c.strokeRect(px + 3, py + 3, s - 6, s - 6); c.setLineDash([]);
      c.beginPath(); c.arc(px + s * 0.5, py + s * 0.5, s * 0.17, 0.6, 5.2); c.stroke();
      c.globalAlpha = 1;
    }
  }
  private flower(x: number, y: number, t: number, seen: boolean) {
    const c = this.ctx, s = this.s; c.save(); c.translate(x, y + Math.sin(t * 1.8) * s * 0.06); if (seen) c.globalAlpha = 0.45;
    const gl = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.95); gl.addColorStop(0, 'rgba(190,225,255,0.75)'); gl.addColorStop(1, 'rgba(150,190,255,0)'); c.fillStyle = gl; c.fillRect(-s, -s, s * 2, s * 2);
    c.rotate(Math.sin(t) * 0.12);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#cfe4ff'; c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.ellipse(0, -s * 0.22, s * 0.12, s * 0.22, 0, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(0, 0, s * 0.11, 0, 7); c.fill(); c.restore();
  }
  private lantern(px: number, topY: number, lit: boolean, t: number) {
    const c = this.ctx, s = this.s;
    // post
    c.fillStyle = '#3a2a22'; c.fillRect(px - s * 0.05, topY + s * 0.1, s * 0.1, s * 0.9);
    c.fillRect(px - s * 0.25, topY + s * 0.1, s * 0.5, s * 0.06);
    const ly = topY + s * 0.42 + Math.sin(t * 1.5) * 1.5;
    if (lit) {
      const gl = c.createRadialGradient(px, ly, 0, px, ly, s * 1.2);
      gl.addColorStop(0, 'rgba(255,170,70,0.55)'); gl.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = gl; c.fillRect(px - s * 1.2, ly - s * 1.2, s * 2.4, s * 2.4);
    }
    c.fillStyle = lit ? '#ff7a3d' : '#5b3436';
    c.beginPath(); c.ellipse(px, ly, s * 0.24, s * 0.3, 0, 0, 7); c.fill();
    c.strokeStyle = lit ? '#ffd29a' : '#7a5052'; c.lineWidth = 1;
    for (const k of [-0.5, 0, 0.5]) { c.beginPath(); c.ellipse(px, ly, s * 0.24 * Math.abs(Math.cos(k)), s * 0.3, 0, 0, 7); c.stroke(); }
    c.fillStyle = '#2a1a16'; c.fillRect(px - s * 0.12, ly - s * 0.34, s * 0.24, s * 0.06); c.fillRect(px - s * 0.12, ly + s * 0.28, s * 0.24, s * 0.06);
  }
  private gate(px: number, by: number, t: number) {
    const c = this.ctx, s = this.s;
    const cy = by - s * 1.5, r = s * 1.45;
    const gl = c.createRadialGradient(px, cy, r * 0.2, px, cy, r * 1.8);
    gl.addColorStop(0, 'rgba(220,235,255,0.5)'); gl.addColorStop(1, 'rgba(220,235,255,0)');
    c.fillStyle = gl; c.fillRect(px - r * 2, cy - r * 2, r * 4, r * 4);
    c.fillStyle = `rgba(230,240,255,${0.75 + Math.sin(t * 2) * 0.1})`;
    c.beginPath(); c.arc(px, cy, r * 0.82, 0, 7); c.fill();
    c.strokeStyle = '#5b6478'; c.lineWidth = s * 0.28;
    c.beginPath(); c.arc(px, cy, r, 0, 7); c.stroke();
    c.fillStyle = '#4b5366'; c.fillRect(px - r - s * 0.3, by - s * 0.3, r * 2 + s * 0.6, s * 0.3);
  }
  private moth(x: number, y: number, kind: string, alive: boolean, squish: number, t: number, vx: number) {
    if (!alive && squish > 0.6) return;
    const c = this.ctx, s = this.s;
    const px = this.sx(x), py = this.sy(y - (kind === 'flier' ? 0.45 : 0.35));
    c.save(); c.translate(px, py);
    if (!alive) { c.globalAlpha = 1 - squish / 0.6; c.scale(1.3, 0.3); }
    if (vx > 0) c.scale(-1, 1);
    const flap = Math.sin(t * (kind === 'flier' ? 22 : 12)) * 0.5 + 0.5;
    const ws = kind === 'flier' ? 0.5 : 0.36;
    c.fillStyle = kind === 'flier' ? '#9d8cc9' : '#8a7f9e';
    for (const side of [-1, 1]) {
      c.beginPath(); c.ellipse(side * s * ws * 0.55, -s * 0.12, s * ws * (0.4 + flap * 0.4), s * ws * 0.75, side * 0.5, 0, 7); c.fill();
    }
    c.fillStyle = '#4a3f5e'; c.beginPath(); c.ellipse(0, 0, s * 0.13, s * 0.26, 0, 0, 7); c.fill();
    c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(-s * 0.06, -s * 0.16, s * 0.04, 0, 7); c.arc(s * 0.06, -s * 0.16, s * 0.04, 0, 7); c.fill();
    c.strokeStyle = '#4a3f5e'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-s * 0.05, -s * 0.24); c.quadraticCurveTo(-s * 0.15, -s * 0.42, -s * 0.22, -s * 0.38); c.moveTo(s * 0.05, -s * 0.24); c.quadraticCurveTo(s * 0.15, -s * 0.42, s * 0.22, -s * 0.38); c.stroke();
    c.restore();
  }
  private wick(g: Game, t: number) {
    const c = this.ctx, s = this.s;
    const px = this.sx(g.x), py = this.sy(g.y);
    const stretch = g.grounded ? 1 + Math.sin(t * 14) * 0.02 * Math.min(1, Math.abs(g.vx)) : g.vy < 0 ? 1.12 : 0.94;
    const bw = s * 0.5 / Math.sqrt(stretch), bh = s * 0.66 * stretch;
    c.save(); c.translate(px, py);
    // shadow
    if (g.grounded) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(0, 0, s * 0.32, s * 0.06, 0, 0, 7); c.fill(); }
    // wax body
    const body = c.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    body.addColorStop(0, '#fff6e0'); body.addColorStop(1, '#e9d2a8');
    c.fillStyle = body; c.beginPath(); c.roundRect(-bw / 2, -bh, bw, bh, [bw * 0.3, bw * 0.3, bw * 0.18, bw * 0.18]); c.fill();
    // drip
    c.fillStyle = '#fff9ec'; c.beginPath(); c.roundRect(-bw / 2 + bw * 0.12, -bh, bw * 0.2, bh * 0.45, bw * 0.1); c.fill();
    // face
    const look = g.facing * bw * 0.08;
    c.fillStyle = '#3a2a30';
    c.beginPath(); c.ellipse(-bw * 0.17 + look, -bh * 0.58, s * 0.045, s * 0.065, 0, 0, 7); c.ellipse(bw * 0.17 + look, -bh * 0.58, s * 0.045, s * 0.065, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,140,140,0.5)'; c.beginPath(); c.arc(-bw * 0.3 + look, -bh * 0.45, s * 0.04, 0, 7); c.arc(bw * 0.3 + look, -bh * 0.45, s * 0.04, 0, 7); c.fill();
    // wick string
    c.strokeStyle = '#3a2a30'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -bh); c.lineTo(0, -bh - s * 0.08); c.stroke();
    // flame: size shows remaining flames
    const fs = (0.6 + g.flames * 0.18) * (g.waiting ? 0.65 + 0.35 * Math.sin(t * 14) : g.hidden ? 0.3 : 1);   // flutters while a swap waits for the jump
    const fl = Math.sin(t * 18) * 0.06 + Math.sin(t * 11) * 0.05;
    const fx = -g.vx * 0.012 * s, fy = -bh - s * 0.08;
    const og = c.createRadialGradient(fx * 0.5, fy - s * 0.18 * fs, 0, fx * 0.5, fy - s * 0.18 * fs, s * 0.4 * fs);
    og.addColorStop(0, this.blue ? 'rgba(130,200,255,0.8)' : 'rgba(255,200,90,0.8)'); og.addColorStop(1, this.blue ? 'rgba(60,110,255,0)' : 'rgba(255,100,30,0)');
    c.fillStyle = og; c.fillRect(-s * 0.5, fy - s * 0.7, s, s * 0.8);
    c.fillStyle = this.blue ? '#4aa3ff' : '#ff8a2a';
    c.beginPath(); c.moveTo(-s * 0.13 * fs, fy); c.quadraticCurveTo(-s * 0.15 * fs, fy - s * 0.2 * fs, fx, fy - s * (0.42 + fl) * fs); c.quadraticCurveTo(s * 0.15 * fs, fy - s * 0.2 * fs, s * 0.13 * fs, fy); c.closePath(); c.fill();
    c.fillStyle = this.blue ? '#e6f5ff' : '#ffe9a0';
    c.beginPath(); c.moveTo(-s * 0.06 * fs, fy); c.quadraticCurveTo(-s * 0.07 * fs, fy - s * 0.12 * fs, fx * 0.6, fy - s * (0.26 + fl) * fs); c.quadraticCurveTo(s * 0.07 * fs, fy - s * 0.12 * fs, s * 0.06 * fs, fy); c.closePath(); c.fill();
    c.restore();
  }
}
