// All sound is synthesised with Web Audio: no audio files.
// Music: an original music-box waltz in 3/4 over a soft night pad.

let ctx: AudioContext | null = null;
let master: GainNode, sfxBus: GainNode, musicBus: GainNode, verb: ConvolverNode;
const KEY = 'lanternwick';
const prefs = { music: localStorage.getItem(`${KEY}.music`) !== '0', sfx: localStorage.getItem(`${KEY}.sfx`) !== '0' };
const MUSIC_VOL = 0.32;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination);
  verb = ctx.createConvolver();
  const len = ctx.sampleRate * 2.5, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5); }
  verb.buffer = buf;
  const wet = ctx.createGain(); wet.gain.value = 0.4; verb.connect(wet).connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = prefs.sfx ? 0.8 : 0; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = prefs.music ? MUSIC_VOL : 0; musicBus.connect(master); musicBus.connect(verb);
  return ctx;
}
export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
  if (c && !timer) startMusic();
}
export const getPrefs = () => ({ ...prefs });
export function setMusic(on: boolean) {
  prefs.music = on; localStorage.setItem(`${KEY}.music`, on ? '1' : '0');
  if (ctx) musicBus.gain.setTargetAtTime(on ? MUSIC_VOL : 0, ctx.currentTime, 0.1);
}
export function setSfx(on: boolean) {
  prefs.sfx = on; localStorage.setItem(`${KEY}.sfx`, on ? '1' : '0');
  if (ctx) sfxBus.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05);
}

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
function tone(bus: AudioNode, t: number, f: number, vol: number, dur: number, type: OscillatorType = 'sine', f2?: number) {
  const c = ctx!;
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
// music-box tine: sine plus a bright, fast-decaying overtone
function tine(bus: AudioNode, t: number, f: number, vol: number) {
  tone(bus, t, f, vol, 1.4, 'sine');
  tone(bus, t, f * 4.02, vol * 0.25, 0.25, 'sine');
}
function noiseHit(t: number, vol: number, dur: number, freq: number) {
  const c = ctx!;
  const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = c.createBufferSource(); n.buffer = b;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(sfxBus); n.start(t);
}

export type Sfx = 'ready' | 'unready' | 'jump' | 'land' | 'ember' | 'lantern' | 'hurt' | 'bop' | 'splash' | 'win' | 'respawn' | 'step' | 'click' | 'out' | 'hide' | 'show' | 'flower';
let emberStep = 0;
export function sfx(kind: Sfx) {
  const c = ensure(); if (!c || !prefs.sfx) return;
  const t = c.currentTime + 0.005;
  switch (kind) {
    case 'jump': tone(sfxBus, t, 380, 0.09, 0.16, 'triangle', 720); break;
    case 'land': tone(sfxBus, t, 160, 0.12, 0.08, 'sine', 90); break;
    case 'step': noiseHit(t, 0.03, 0.04, 1800); break;
    case 'ember': { const sc = [84, 86, 88, 91, 93, 96]; tine(sfxBus, t, mtof(sc[emberStep++ % sc.length]), 0.08); break; }
    case 'lantern': [72, 76, 79, 84].forEach((m, i) => tine(sfxBus, t + i * 0.09, mtof(m), 0.1)); noiseHit(t, 0.08, 0.3, 900); break;
    case 'hurt': tone(sfxBus, t, 440, 0.14, 0.3, 'square', 150); break;
    case 'bop': tone(sfxBus, t, 520, 0.12, 0.12, 'square', 1040); tine(sfxBus, t + 0.05, mtof(91), 0.06); break;
    case 'splash': noiseHit(t, 0.25, 0.5, 700); tone(sfxBus, t, 300, 0.1, 0.5, 'sine', 80); break;
    case 'respawn': [79, 84].forEach((m, i) => tine(sfxBus, t + i * 0.12, mtof(m), 0.08)); break;
    case 'win': [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => tine(sfxBus, t + i * 0.1, mtof(m), 0.1)); break;
    case 'out': [76, 72, 69, 64].forEach((m, i) => tine(sfxBus, t + 0.15 + i * 0.14, mtof(m), 0.07)); break;
    case 'ready': case 'unready': tone(sfxBus, t, 340, 0.04, 0.1, 'sine', 380); break;
    case 'hide': noiseHit(t, 0.07, 0.18, 1500); tone(sfxBus, t, 420, 0.06, 0.18, 'sine', 210); break;
    case 'show': noiseHit(t, 0.05, 0.1, 2600); tone(sfxBus, t, 260, 0.07, 0.16, 'sine', 560); break;
    case 'flower': [79, 83, 86, 91, 95].forEach((m, i) => tine(sfxBus, t + i * 0.11, mtof(m), 0.09)); break;
    case 'click': tine(sfxBus, t, mtof(88), 0.05); break;
  }
}

// ---- music: waltz, 3 beats per bar, melody in eighths ----
let timer = 0, step = 0, next = 0;
const BPM = 132;
const E8 = 60 / BPM / 2;
// F – Dm – Bb – C, then F – Am – Gm – C
const CHORDS = [[53, 57, 60], [50, 53, 57], [46, 50, 53], [48, 52, 55], [53, 57, 60], [45, 48, 52], [43, 46, 50], [48, 52, 55]];
const MEL = [
  [72, -1, 69, 72, 77, -1], [74, -1, -1, 72, 69, -1], [70, -1, 74, -1, 77, 76], [74, -1, 72, -1, -1, -1],
  [72, -1, 77, -1, 81, 79], [76, -1, 72, -1, 69, -1], [70, 72, 74, -1, 72, 70], [72, -1, -1, -1, -1, -1],
];

function scheduleStep(t: number, s: number) {
  const bar = Math.floor(s / 6) % 8, pos = s % 6;
  const ch = CHORDS[bar];
  if (pos === 0) tone(musicBus, t, mtof(ch[0] - 12), 0.12, E8 * 5, 'sine');
  if (pos === 2 || pos === 4) { tine(musicBus, t, mtof(ch[1] + 12), 0.025); tine(musicBus, t, mtof(ch[2] + 12), 0.025); }
  if (pos === 0) {
    const c = ctx!;
    for (const m of ch) {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.018, t + 0.5); g.gain.linearRampToValueAtTime(0.0001, t + E8 * 6);
      o.connect(g).connect(musicBus); o.start(t); o.stop(t + E8 * 6 + 0.05);
    }
  }
  const cycle = Math.floor(s / 48);
  const n = MEL[bar][pos];
  if (cycle % 3 !== 2 && n > 0) tine(musicBus, t, mtof(n + (cycle % 3 === 1 && bar >= 4 ? 12 : 0)), 0.06);
}
function startMusic() {
  const c = ctx!;
  next = c.currentTime + 0.1;
  timer = window.setInterval(() => {
    if (c.state !== 'running') return;
    while (next < c.currentTime + 0.25) { scheduleStep(next, step++); next += E8; }
  }, 40);
}
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else { ctx.resume(); next = ctx.currentTime + 0.1; }
});
