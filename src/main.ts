import './style.css';
import { Game, type Input } from './game';
import { LEVELS } from './levels';
import { Renderer } from './render';
import { getPrefs, setMusic, setSfx, sfx, unlock } from './audio';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

interface Best { stars: number; score: number; time: number; }
const store = {
  get best(): Best[] { try { return JSON.parse(localStorage.getItem('lanternwick.best') || '[]'); } catch { return []; } },
  set best(v: Best[]) { localStorage.setItem('lanternwick.best', JSON.stringify(v)); },
};

/** which levels' moonflowers have been found */
const flowers: boolean[] = (() => { try { const v = JSON.parse(localStorage.getItem('lanternwick.flowers') || '[]'); return Array.isArray(v) ? v.map(Boolean) : []; } catch { return []; } })();
const found = () => LEVELS.filter((_, i) => flowers[i]).length;
// tips, each until you've done it once
const learned = new Set((localStorage.getItem('lanternwick.learned') || (localStorage.getItem('lanternwick.seenHow') ? 'move' : '')).split(','));
function learn(what: string) { if (!learned.has(what)) { learned.add(what); localStorage.setItem('lanternwick.learned', [...learned].filter(Boolean).join()); } }

const canvas = $<HTMLCanvasElement>('scene');
const view = new Renderer(canvas);
const touch = matchMedia('(pointer: coarse)').matches;
let levelIndex = 0;
let game = new Game(LEVELS[0]);
let running = false, paused = false, ended = false;

function resize() { view.resize(window.innerWidth, window.innerHeight, touch && running); view.follow(game, 0, true); }
window.addEventListener('resize', resize);
resize();

// ---------- flow ----------
function start(i: number) {
  levelIndex = i;
  game = new Game(LEVELS[i]);
  running = true; paused = false; ended = false; hidePressed = false; $('t-hide').classList.remove('dark', 'wait');
  hideAll();
  $('hud').hidden = false;
  $('touch').hidden = !touch;
  view.flowerSeen = !!flowers[i]; view.blue = found() === LEVELS.length;
  $('lvl-name').textContent = `${i + 1}. ${LEVELS[i].name}`;
  resize();
  view.follow(game, 0, true);
  banner(LEVELS[i].name);
  lastEmbers = -1; hud();   // the total differs from level to level
}
function banner(text: string) { const b = $('banner'); b.textContent = text; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }

let lastFlames = -1, lastEmbers = -1;
function hud() {
  if (game.flames !== lastFlames) {
    $('flames').innerHTML = [0, 1, 2].map(k => `<i class="flame ${k < game.flames ? '' : 'out'}"></i>`).join('');
    lastFlames = game.flames;
  }
  $('flower').classList.toggle('got', game.flowerGot || !!flowers[levelIndex]);
  if (game.embersGot.size !== lastEmbers) { $('embers').textContent = `${game.embersGot.size}/${game.L.embers.length}`; lastEmbers = game.embersGot.size; }
  const t = Math.floor(game.time);
  $('time').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

function hint() {
  let text = '';
  if (running && !paused && !ended) {
    const f = game.L.flower;
    if (game.waiting) text = learned.has('swap') ? 'Now jump' : `${touch ? 'Now jump ⤒' : 'Now jump'} to ${game.hidden ? 'light' : 'hide'} your flame`;
    else if (!learned.has('move')) text = touch ? '◀ ▶ to walk, ⤒ to jump' : '← → to walk, Space to jump';
    else if (!learned.has('hide') && f && Math.abs(f[0] - game.x) < 8) text = `${touch ? 'Tap 🌙' : 'Press ↓'} to hide your flame. Moon blocks are solid in the dark`;
  }
  if ($('hint').textContent !== text) $('hint').textContent = text;
  $('hint').hidden = !text;
}

function win() {
  ended = true; running = false;
  const L = game.L;
  const got = game.embersGot.size, total = L.embers.length;
  const emberStar = got >= Math.ceil(total * 0.75);
  const timeStar = game.time <= L.par;
  const stars = 1 + (emberStar ? 1 : 0) + (timeStar ? 1 : 0);
  const score = got * 10 + Math.max(0, Math.round((L.par - game.time) * 5)) + (game.deaths === 0 ? 100 : 0);
  const all = store.best;
  const prev = all[levelIndex];
  const isBest = !prev || score > prev.score;
  all[levelIndex] = { stars: Math.max(stars, prev?.stars ?? 0), score: Math.max(score, prev?.score ?? 0), time: Math.min(game.time, prev?.time ?? Infinity) };
  store.best = all;
  $('end-title').textContent = 'Moon gate reached!';
  $('end-stars').innerHTML = '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i>';
  const t = game.time;
  const fmt = (v: number) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  const need = Math.ceil(total * 0.75);
  $('end-text').innerHTML = `<span class="rule on">★ Reached the moon gate</span>`
    + `<span class="rule ${emberStar ? 'on' : ''}">★ Embers ${got}/${total}${emberStar ? '' : ` (need ${need})`}</span>`
    + `<span class="rule ${timeStar ? 'on' : ''}">★ Time ${fmt(t)}${timeStar ? '' : ` (beat ${fmt(L.par)})`}</span>`
    + (L.flower ? `<span class="rule ${game.flowerGot || flowers[levelIndex] ? 'on' : ''}">✿ Moonflower ${game.flowerGot || flowers[levelIndex] ? 'found' : 'not found yet'}</span>` : '')
    + `Score ${score}${game.deaths === 0 ? ' (no-fall bonus +100)' : ''}${isBest ? ' · <b>new best!</b>' : ''}`;
  const next = levelIndex + 1 < LEVELS.length;
  $('end-primary').textContent = next ? 'Next level' : 'Play again';
  endPrimary = () => start(next ? levelIndex + 1 : 0);
  $('end-secondary').textContent = 'Levels'; endSecondary = openLevels;
  if (!next) $('end-title').textContent = 'You reached the last moon gate!';
  setTimeout(() => show('end'), 900);
}

// ---------- overlays ----------
const OVERLAYS = ['menu', 'levels', 'how', 'paused', 'end'];
const anyOpen = () => OVERLAYS.some(o => !$(o).hidden);
function show(id: string) {
  for (const o of OVERLAYS) $(o).hidden = o !== id;
  $('touch').hidden = true;
  if (id === 'end' || id === 'paused') (document.activeElement as HTMLElement | null)?.blur();
  else ($(id).querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true });
  ($(id).querySelector('.panel') as HTMLElement).scrollTop = 0;
}
function hideAll() { for (const o of OVERLAYS) $(o).hidden = true; if (running) $('touch').hidden = !touch; }
let endPrimary = () => {}, endSecondary = () => {};

function syncToggles() {
  const p = getPrefs();
  $('music-btn').setAttribute('aria-pressed', String(p.music)); $('music-btn').textContent = `♪ Music: ${p.music ? 'On' : 'Off'}`;
  $('sfx-btn').setAttribute('aria-pressed', String(p.sfx)); $('sfx-btn').textContent = `🔊 Sound: ${p.sfx ? 'On' : 'Off'}`;
}
function firstUnfinished() { const b = store.best; const i = LEVELS.findIndex((_, k) => !b[k]); return i < 0 ? 0 : i; }
function openMenu() {
  running = false; paused = false;
  $('hud').hidden = true;
  const b = store.best;
  const stars = b.reduce((a, x) => a + (x?.stars || 0), 0);
  const score = b.reduce((a, x) => a + (x?.score || 0), 0);
  $('stars-total').textContent = `★ ${stars}/${LEVELS.length * 3}`;
  $('records').textContent = [score ? `Best total score ${score}` : '', b.length || found() ? `Moonflowers ${found()} of ${LEVELS.length}` : ''].filter(Boolean).join(' · ');
  $('play').textContent = b.length ? (firstUnfinished() === 0 && b[0] ? 'Play from level 1' : `Continue: level ${firstUnfinished() + 1}`) : 'Play';
  syncToggles();
  show('menu');
}
function openLevels() {
  running = false; $('hud').hidden = true;
  const grid = $('level-grid'); grid.innerHTML = '';
  const b = store.best;
  LEVELS.forEach((L, i) => {
    const btn = document.createElement('button');
    btn.className = 'level'; btn.type = 'button';
    btn.disabled = i > 0 && !b[i - 1] && !b[i];
    const s = b[i]?.stars || 0;
    const stars = btn.disabled ? `<span class="lock">🔒 Finish level ${i}</span>` : `<span class="st">${'★'.repeat(s)}<i>${'★'.repeat(3 - s)}</i></span>`;
    btn.innerHTML = `${flowers[i] ? '<i class="bloom" title="Moonflower found"></i>' : ''}<b>${i + 1}</b><span>${L.name}</span><em>${b[i] ? `best ${b[i].score}` : L.brief}</em>${stars}`;
    if (btn.disabled) btn.setAttribute('aria-label', `${L.name}, locked`);
    btn.addEventListener('click', () => { unlock(); sfx('click'); start(i); });
    grid.appendChild(btn);
  });
  show('levels');
}
function pause(on: boolean) {
  if (ended || (!running && on)) return;
  paused = on;
  if (on) show('paused'); else { hideAll(); last = performance.now(); }
}

const click = (id: string, fn: () => void) => $(id).addEventListener('click', () => { unlock(); sfx('click'); fn(); });
click('play', () => start(firstUnfinished()));
click('levels-btn', openLevels);
click('levels-back', openMenu);
click('how-btn', () => show('how'));
click('how-close', () => { localStorage.setItem('lanternwick.seenHow', '1'); openMenu(); });
click('resume', () => pause(false));
click('restart', () => start(levelIndex));
click('quit', openMenu);
click('pause', () => pause(true));
click('end-primary', () => endPrimary());
click('end-secondary', () => endSecondary());
$('music-btn').addEventListener('click', () => { unlock(); setMusic(!getPrefs().music); syncToggles(); });
$('sfx-btn').addEventListener('click', () => { unlock(); setSfx(!getPrefs().sfx); syncToggles(); sfx('click'); });

// ---------- input ----------
const held = { left: false, right: false, jump: false };
let jumpPressed = false, hidePressed = false;
const KEYS: Record<string, keyof typeof held> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'jump', arrowup: 'jump', w: 'jump', z: 'jump' };
window.addEventListener('keydown', e => {
  unlock();
  const k = e.key.toLowerCase();
  if (k === 'escape' || k === 'p') {
    if (!$('how').hidden) { localStorage.setItem('lanternwick.seenHow', '1'); return openMenu(); }
    if (!$('levels').hidden) return openMenu();
    if (running || paused) pause(!paused);
    return;
  }
  if (anyOpen()) {
    if (k === 'enter' && document.activeElement === document.body) {
      if (!$('end').hidden) { e.preventDefault(); $('end-primary').click(); }
      else if (!$('paused').hidden) { e.preventDefault(); pause(false); }
    }
    return;
  }
  if (k === 'arrowdown' || k === 's' || k === 'shift') { e.preventDefault(); if (!e.repeat) hidePressed = true; return; }
  const a = KEYS[k];
  if (!a) return;
  e.preventDefault();
  if (a === 'jump' && !e.repeat) jumpPressed = true;
  held[a] = true;
});
window.addEventListener('keyup', e => { const a = KEYS[e.key.toLowerCase()]; if (a) held[a] = false; });
window.addEventListener('blur', () => { held.left = held.right = held.jump = false; if (running && !paused) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused) pause(true); });

$('t-hide').addEventListener('pointerdown', e => { e.preventDefault(); unlock(); hidePressed = true; });
document.querySelectorAll<HTMLButtonElement>('.touch button[data-act]').forEach(b => {
  const a = b.dataset.act as keyof typeof held;
  b.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); b.setPointerCapture(e.pointerId); b.classList.add('on'); held[a] = true; if (a === 'jump') jumpPressed = true; });
  const up = () => { b.classList.remove('on'); held[a] = false; };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
});

// ---------- loop ----------
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (running && !paused && !ended) {
    const inp: Input = { left: held.left, right: held.right, jump: held.jump, jumpPressed, hidePressed };
    jumpPressed = hidePressed = false;
    // fixed sub-steps keep collisions solid on slow frames
    const steps = Math.ceil(dt / (1 / 120));
    for (let i = 0; i < steps; i++) game.update(dt / steps, i === 0 ? inp : { ...inp, jumpPressed: false, hidePressed: false });
    for (const ev of game.drain()) {
      sfx(ev);
      if (ev === 'jump' && Math.abs(game.vx) > 1) learn('move');
      if (ev === 'hide') learn('hide');
      if (ev === 'hide' || ev === 'show') $('t-hide').classList.toggle('dark', game.hidden);
      if (ev === 'ready' || ev === 'unready') $('t-hide').classList.toggle('wait', game.waiting);
      if ((ev === 'hide' || ev === 'show') && $('t-hide').classList.contains('wait')) { $('t-hide').classList.remove('wait'); learn('swap'); }
      if (ev === 'respawn') $('t-hide').classList.remove('dark', 'wait');
      if (ev === 'flower') { view.burst(game.x, game.y - 0.8, '#dcecff', 26); const isNew = !flowers[levelIndex]; flowers[levelIndex] = true; localStorage.setItem('lanternwick.flowers', JSON.stringify(Array.from(LEVELS, (_, i) => !!flowers[i]))); const n = found(); view.blue = n === LEVELS.length; banner(isNew ? (view.blue ? 'All six! Wick burns blue' : `Moonflower ${n} of ${LEVELS.length}`) : 'Moonflower'); }
      if (ev === 'ember') view.burst(game.x, game.y - 0.5, '#ffc95a', 8);
      if (ev === 'lantern') { view.burst(game.x, game.y - 1, '#ff9a3a', 18); banner('Lantern lit'); }
      if (ev === 'bop') view.burst(game.x, game.y, '#b9a8e8', 14);
      if (ev === 'out') banner(game.lit.size ? 'Out of flames! Back to the last lantern' : 'Out of flames! Back to the start');
      if (ev === 'hurt') view.burst(game.x, game.y - 0.8, '#ff6a3a', 10);
      if (ev === 'win') { view.burst(game.x, game.y - 1, '#e8efff', 30); win(); }
    }
    hud();
  }
  hint();
  view.follow(game, dt);
  view.draw(game, t, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
openMenu();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}

(window as unknown as Record<string, unknown>).__wick = {
  get game() { return game; },
  get running() { return running; },
  start,
};
