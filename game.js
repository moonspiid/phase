/* PHASE 1.0 — one tap, two worlds */
(() => {
'use strict';

// ---------------------------------------------------------------- constants
let H = 1440, GY = 1180, PY = 1104, TOWER_H = 330;
const NOOBS = /[?&]noobs\b/.test(location.search);
const PX = 120, PR = 34, HIT_R = 26;
const BASE_SPEED = 380, MAX_ADD = 330;
const STREAK_WINDOW = 4;
const PERFECT_WINDOW = 0.20;
const BEST_KEY = 'phase-best-v1';
const MUTE_KEY = 'phase-mute-v1';
// Storage blocked (cookies off, sandboxed iframe) must not stop the game booting.
const store = (() => {
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return localStorage; }
  catch (e) {
    const m = new Map();
    return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  }
})();
let W = 810;

const PAL = [
  { rgb: '95,233,255', b0: '#ffffff', b1: '#86d8ff', soft: '#9df1ff' },
  { rgb: '255,122,224', b0: '#fff2fd', b1: '#b96bff', soft: '#eeb0ff' }
];
const rgba = (l, a) => `rgba(${PAL[l].rgb},${a})`;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const fmt = n => Math.floor(n).toLocaleString('fr-FR');

// ---------------------------------------------------------------- canvas
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let qPending = false;
let PR_ = 1, PRbase = 1, qMul = 1;

const stage = document.getElementById('stage');
const el = {
  score: document.querySelector('#score b'),
  best: document.querySelector('#best b'),
  combo: document.getElementById('combo'),
  comboX: document.querySelector('#combo .x'),
  comboBar: document.querySelector('#combo .bar b'),
  layL: document.querySelector('#layers .l'),
  layD: document.querySelector('#layers .d'),
  tapzone: document.getElementById('tapzone'),
  border: document.getElementById('border'),
  border2: document.getElementById('border2'),
  title: document.getElementById('title'),
  over: document.getElementById('over'),
  pause: document.getElementById('pause'),
  oScore: document.getElementById('oScore'),
  oRec: document.getElementById('oRec'),
  tBest: document.getElementById('tBest'),
  tChal: document.getElementById('tChal'),
  tChalVal: document.getElementById('tChalVal'),
  share: document.getElementById('share'),
  mute: document.getElementById('mute'),
  pausebtn: document.getElementById('pausebtn'),
  home: document.getElementById('homebtn'),
  resume: document.getElementById('resume'),
  restart: document.getElementById('restart')
};

// ---------------------------------------------------------------- state
const G = {
  state: 'title',
  layer: 0,
  worldX: 0,
  speed: BASE_SPEED,
  score: 0,
  streak: 0,
  streakT: 0,
  obstacles: [],
  parts: [],
  nextSpawn: 0,
  t: 0,
  now: 0,
  hudT: 0,
  slow: 1,
  shake: 0,
  flash: 0,
  flashCol: '255,255,255',
  deadAt: 0,
  overShown: false,
  sq: 0,
  rot: 0,
  blink: 0,
  blinkT: 3,
  paused: false,
  best: +(store.getItem(BEST_KEY) || 0),
  target: null
};

// ---------------------------------------------------------------- layout
let sky = null;
let vignette = null;

function buildSky() {
  const c = document.createElement('canvas');
  c.width = Math.round(W * PR_); c.height = Math.round(H * PR_);
  const x = c.getContext('2d');
  x.scale(PR_, PR_);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0716'); g.addColorStop(.35, '#1a1035');
  g.addColorStop(.62, '#2d1650'); g.addColorStop(.85, '#150d2b'); g.addColorStop(1, '#0a0718');
  x.fillStyle = g; x.fillRect(0, 0, W, H);

  const mx = W * .72, my = H * .528, mr = H * .117;
  const mg = x.createRadialGradient(mx - mr * .36, my - mr * .36, 10, mx, my, mr * 1.02);
  mg.addColorStop(0, '#fffdf0'); mg.addColorStop(.42, '#ffdf7d'); mg.addColorStop(.78, '#f7bf3e'); mg.addColorStop(1, '#c98615');
  x.fillStyle = mg; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill();
  x.globalAlpha = .22; x.fillStyle = '#a86f0d';
  [[-40, -48, 30], [38, 22, 44], [-24, 60, 22], [56, -60, 16]].forEach(([dx, dy, r]) => {
    x.beginPath(); x.arc(mx + dx * mr / 168, my + dy * mr / 168, r * mr / 168, 0, 7); x.fill();
  });
  x.globalAlpha = 1;
  x.strokeStyle = 'rgba(255,248,214,.55)'; x.lineWidth = 2;
  x.beginPath(); x.arc(mx, my, mr, 0, 7); x.stroke();

  let seed = 7;
  const r2 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#ffffff';
  const n = Math.round(W / 13);
  for (let i = 0; i < n; i++) {
    const sx = r2() * W, sy = r2() * H * .62, r = .9 + r2() * 1.8;
    x.globalAlpha = .25 + r2() * .55;
    x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  return c;
}

const rotBtn = document.getElementById('rotbtn');
const skycv = document.getElementById('skycv');
let toastT = 0;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('on'), 2400);
}

function applySize() {
  PR_ = Math.max(.6, PRbase * qMul);
  cv.width = Math.round(W * PR_);
  cv.height = Math.round(H * PR_);
  skycv.width = cv.width; skycv.height = cv.height;
  if (sky) {
    const sc = skycv.getContext('2d');
    sc.setTransform(PR_, 0, 0, PR_, 0, 0);
    sc.clearRect(0, 0, W, H);
    sc.drawImage(sky, 0, 0, W, H);
  }
}

function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const land = vw > vh;
  const nH = land ? 760 : 1440;
  const nW = Math.round(clamp(nH * vw / vh, land ? 900 : 700, land ? 2600 : 1280));
  const nGY = nH - Math.round(nH * .18);
  const nT = Math.round(nH * .23);
  const changed = nW !== W || nH !== H;

  H = nH; W = nW; GY = nGY; PY = nGY - 76; TOWER_H = nT;
  stage.classList.toggle('land', land);

  const s = Math.min(vw / W, vh / H);
  let pr = clamp((window.devicePixelRatio || 1) * s, 1, 1.75);
  const MAXPX = 1.5e6;
  if (W * H * pr * pr > MAXPX) pr = Math.sqrt(MAXPX / (W * H));
  PRbase = pr;
  PR_ = Math.max(.6, pr * qMul);

  if (changed || !sky) {
    sky = buildSky();
    vignette = ctx.createRadialGradient(W / 2, H * .45, 320, W / 2, H * .45, 950);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(3,1,8,.62)');
    if (G.obstacles) for (const o of G.obstacles) {
      for (const t of o.sp) {
        t.top = GY - TOWER_H * t.hf;
        t.g = towerGrad(o.layer, t.top);
      }
    }
  }

  stage.style.width = W + 'px';
  stage.style.height = H + 'px';
  applySize();
  stage.style.transform =
    `translate(${(vw - W * s) / 2}px, ${(vh - H * s) / 2}px) scale(${s})`;
}

window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 120));
if (window.screen && screen.orientation && screen.orientation.addEventListener) {
  screen.orientation.addEventListener('change', () => setTimeout(layout, 120));
}
layout();

// ---------------------------------------------------------------- sound
let actx = null;
try { actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { }
let muted = store.getItem(MUTE_KEY) === '1';
function audio() {
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(freq, dur, type, vol, to) {
  if (muted) return;
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, a.currentTime);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(40, to), a.currentTime + dur);
  g.gain.setValueAtTime(0.0001, a.currentTime);
  g.gain.exponentialRampToValueAtTime(vol || 0.07, a.currentTime + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g); g.connect(a.destination);
  o.start(); o.stop(a.currentTime + dur + 0.02);
}
function noise(dur, vol) {
  if (muted) return;
  const a = audio(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, n, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const src = a.createBufferSource(); src.buffer = buf;
  const g = a.createGain(); g.gain.value = vol || 0.18;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  src.connect(f); f.connect(g); g.connect(a.destination); src.start();
}
el.mute.addEventListener('click', e => {
  e.stopPropagation();
  muted = !muted;
  store.setItem(MUTE_KEY, muted ? '1' : '0');
  el.mute.classList.toggle('muted', muted);
  if (!muted) { tone(660, .08, 'sine', .06); musicStart(); musicLevel(MUS_VOL); }
  else musicLevel(0);
});
el.mute.classList.toggle('muted', muted);

// ---------------------------------------------------------------- music
const BPM = 128, BEAT = 60 / BPM, STEP = BEAT / 4;
const CHORDS = [
  { root: 45, arp: [57, 60, 64, 72], lead: 76 },
  { root: 41, arp: [53, 57, 60, 69], lead: 72 },
  { root: 38, arp: [50, 53, 57, 65], lead: 74 },
  { root: 40, arp: [52, 56, 59, 68], lead: 71 }
];
const ARP = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 2, 1, 3];
const LOOP = 64;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

let musFilter = null, musGain = null, noiseBuf = null;
const MUS = { on: false, next: 0, step: 0 };
const MUS_VOL = .5;

function musicInit() {
  if (!actx || musGain) return;
  musFilter = actx.createBiquadFilter();
  musFilter.type = 'lowpass';
  musFilter.frequency.value = 2600;
  musFilter.Q.value = .7;
  musGain = actx.createGain();
  musGain.gain.value = 0;
  musFilter.connect(musGain);
  musGain.connect(actx.destination);
}

function musNoise() {
  if (!noiseBuf) {
    noiseBuf = actx.createBuffer(1, Math.floor(actx.sampleRate * .2), actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function chipKick(t) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(46, t + .07);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(.22, t + .005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + .18);
  o.connect(g); g.connect(musGain);
  o.start(t); o.stop(t + .2);
}

function chipHat(t) {
  const n = actx.createBufferSource(); n.buffer = musNoise();
  const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
  const g = actx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(.02, t + .003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + .04);
  n.connect(hp); hp.connect(g); g.connect(musGain);
  n.start(t); n.stop(t + .05);
}

function chipBass(m, t) {
  const o = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain();
  o.type = 'square';
  o.frequency.value = hz(m);
  f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 2;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(.13, t + .01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + .17);
  o.connect(f); f.connect(g); g.connect(musFilter);
  o.start(t); o.stop(t + .19);
}

function chipArp(m, t, v) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'square';
  o.frequency.value = hz(m);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + .004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + .11);
  o.connect(g); g.connect(musFilter);
  o.start(t); o.stop(t + .12);
}

function chipLead(m, t) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'triangle';
  o.frequency.value = hz(m);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(.075, t + .008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + .85);
  o.connect(g); g.connect(musFilter);
  o.start(t); o.stop(t + .88);
}

function scheduleStep(step, t) {
  const ch = CHORDS[Math.floor(step / 16) % 4];
  const i = step % 16;
  if (i % 4 === 0) chipKick(t);
  if (i % 2 === 1) chipHat(t);
  if (i % 2 === 0) chipBass(ch.root + ((i === 6 || i === 14) ? 12 : 0), t);
  chipArp(ch.arp[ARP[i]], t, i % 4 === 0 ? .055 : .04);
  if (i === 0) chipLead(ch.lead, t);
}

function musicTick() {
  if (!MUS.on || !musGain || !actx || muted || G.paused) return;
  const now = actx.currentTime;
  if (MUS.next < now) MUS.next = now + .1;
  let guard = 0;
  while (MUS.next < now + .3 && guard++ < 8) {
    scheduleStep(MUS.step, MUS.next);
    MUS.next += STEP;
    MUS.step = (MUS.step + 1) % LOOP;
  }
}

function musicStop() {
  MUS.on = false;
  if (!musGain || !actx) return;
  const now = actx.currentTime, g = musGain.gain;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(0, now + .18);
}

function musicStart() {
  musicInit();
  if (!actx || !musGain || muted) return;
  MUS.on = true;
  MUS.next = actx.currentTime + .12;
  musGain.gain.cancelScheduledValues(actx.currentTime);
  musGain.gain.setValueAtTime(Math.max(.0001, musGain.gain.value), actx.currentTime);
  musGain.gain.linearRampToValueAtTime(MUS_VOL, actx.currentTime + 1.2);
}

function musicLevel(v) {
  if (!musGain || !actx) return;
  musGain.gain.setTargetAtTime(v, actx.currentTime, .18);
}

function tuneMusic() {
  if (!musFilter || !actx) return;
  musFilter.frequency.setTargetAtTime(G.layer === 0 ? 2600 : 1900, actx.currentTime, .4);
}

// ---- effects
function sfxBlip(up) {
  if (muted) return;
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = 'square';
  o.frequency.setValueAtTime(up ? 900 : 640, a.currentTime);
  o.frequency.exponentialRampToValueAtTime(up ? 1220 : 470, a.currentTime + .05);
  g.gain.setValueAtTime(0.0001, a.currentTime);
  g.gain.exponentialRampToValueAtTime(.04, a.currentTime + .004);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + .07);
  o.connect(g); g.connect(a.destination);
  o.start(); o.stop(a.currentTime + .08);
}

function sfxPerfect() {
  if (muted) return;
  const a = audio(); if (!a) return;
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
    const t = a.currentTime + i * .05;
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(.05, t + .005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + .26);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + .28);
  });
}

function sfxOver() {
  if (muted) return;
  const a = audio(); if (!a) return;
  [659, 554, 466, 349].forEach((f, i) => {
    const t = a.currentTime + .05 + i * .11;
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(.05, t + .008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + .2);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + .22);
  });
}

// ---------------------------------------------------------------- scenery
const stars = [];
let starMark = 0;

function shootStar() {
  const right = Math.random() < .5;
  const ang = rnd(.26, .58);
  const sp = rnd(780, 1180), len = rnd(170, 300);
  const g = ctx.createLinearGradient(0, 0, -len, 0);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(.12, 'rgba(214,246,255,.85)');
  g.addColorStop(.45, 'rgba(150,225,255,.34)');
  g.addColorStop(1, 'rgba(140,210,255,0)');
  const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
  hg.addColorStop(0, 'rgba(255,255,255,.95)');
  hg.addColorStop(.3, 'rgba(190,238,255,.5)');
  hg.addColorStop(1, 'rgba(140,210,255,0)');
  stars.push({
    x: right ? rnd(-40, W * .5) : rnd(W * .5, W + 40),
    y: rnd(-30, H * .2),
    vx: (right ? 1 : -1) * Math.cos(ang) * sp,
    vy: Math.sin(ang) * sp,
    len, g, hg, t: 0, life: rnd(.85, 1.15)
  });
}

function updateStars(dt) {
  const d = Math.floor(G.score);
  if (d >= starMark + 100) {
    starMark = Math.floor(d / 100) * 100;
    shootStar();
  }
  for (let i = stars.length - 1; i >= 0; i--) {
    const s = stars[i];
    s.t += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.t >= s.life) stars.splice(i, 1);
  }
}

const SHOW = new URLSearchParams(location.search).has('show');

function drawStars() {
  for (const s of stars) {
    const k = s.t / s.life;
    const a = Math.min(1, k * 7) * (1 - k);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.atan2(s.vy, s.vx));
    ctx.globalAlpha = a;
    ctx.fillStyle = s.hg;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill();
    ctx.strokeStyle = s.g;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s.len, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 7);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function ridge(off, amp, base, color, k1, k2) {
  ctx.beginPath();
  ctx.moveTo(-20, H);
  for (let x = -20; x <= W + 20; x += 14) {
    const u = x + off;
    const y = base - amp * (0.62 + 0.38 * Math.sin(u * k1)) - amp * 0.34 * Math.sin(u * k2 + 1.3);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 20, H);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

let groundG = null, edgeG = null, gW = 0, gH = 0;
function drawGround() {
  if (!groundG || gW !== W || gH !== H) {
    groundG = ctx.createLinearGradient(0, GY, 0, H);
    groundG.addColorStop(0, '#1c1335'); groundG.addColorStop(1, '#07050f');
    edgeG = ctx.createLinearGradient(0, 0, W, 0);
    edgeG.addColorStop(0, 'rgba(75,46,168,.15)');
    edgeG.addColorStop(.5, 'rgba(154,120,255,.95)');
    edgeG.addColorStop(1, 'rgba(75,46,168,.15)');
    gW = W; gH = H;
  }
  ctx.fillStyle = groundG; ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = edgeG; ctx.fillRect(0, GY - 3, W, 6);

  ctx.strokeStyle = 'rgba(61,44,120,.55)'; ctx.lineWidth = 2;
  const off = (G.worldX * 1.0) % 150;
  for (let i = -1; i * 150 - off < W + 150; i++) {
    const x0 = i * 150 - off;
    ctx.beginPath();
    ctx.moveTo(x0, GY);
    ctx.lineTo(W / 2 + (x0 - W / 2) * 1.85, H);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(61,44,120,.4)';
  const gh = H - GY;
  ctx.beginPath(); ctx.moveTo(0, GY + gh * .32); ctx.lineTo(W, GY + gh * .32); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, GY + gh * .66); ctx.lineTo(W, GY + gh * .66); ctx.stroke();
}

// ---------------------------------------------------------------- obstacles

function makeTowers(w) {
  const n = w > 150 ? 3 : (w > 95 ? 2 : 1);
  const out = [];
  let x = 0;
  for (let i = 0; i < n; i++) {
    const sw = (i === n - 1) ? w - x : Math.max(22, Math.round(w * (n === 2 ? rnd(.38, .5) : rnd(.3, .42))));
    const hf = rnd(.62, 1);
    const top = GY - TOWER_H * hf;
    const h = GY - top;
    const cols = Math.max(1, Math.floor((sw - 12) / 22));
    const rows = Math.max(2, Math.floor((h - 44) / 38));
    const pw = (sw - 12) / cols;
    const dim = [], lit = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = 6 + c * pw + (pw - 11) / 2;
        const wy = 26 + r * 38;
        (Math.random() < .34 ? lit : dim).push([wx, wy, 11, 15]);
      }
    }
    out.push({ x0: x, x1: x + sw, top, hf, wins: { dim, lit }, ant: false });
    x += sw;
  }
  let tallest = out[0];
  for (const t of out) if (t.top < tallest.top) tallest = t;
  if (Math.random() < .5) tallest.ant = true;
  return out;
}

function towerGrad(l, top) {
  const g = ctx.createLinearGradient(0, top, 0, GY);
  if (l === 0) {
    g.addColorStop(0, '#b3e6ff'); g.addColorStop(.35, '#5fb2e0'); g.addColorStop(1, '#1f4a6b');
  } else {
    g.addColorStop(0, '#f0a6ff'); g.addColorStop(.35, '#a94cf0'); g.addColorStop(1, '#3d1560');
  }
  return g;
}

const glow = [null, null];
function makeGlow(l) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, rgba(l, .42)); g.addColorStop(.45, rgba(l, .13)); g.addColorStop(1, rgba(l, 0));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return c;
}
glow[0] = makeGlow(0); glow[1] = makeGlow(1);

function spawn() {
  if (NOOBS) return;
  while (G.nextSpawn < G.worldX + W + 340) {
    const s = G.speed;
    const t = clamp(G.score / 420, 0, 1);
    const gap = s * lerp(1.15, 0.66, t);
    const r = Math.random();
    let kind = 'single';
    if (G.score > 90 && r < 0.30) kind = 'pair';
    else if (G.score > 230 && r < 0.44) kind = 'triple';
    else if (r < 0.68) kind = 'single';
    else kind = 'wide';

    const L0 = Math.random() < .5 ? 0 : 1;
    const group = [];
    if (kind === 'single') {
      group.push({ x: G.nextSpawn, w: rnd(74, 116), layer: L0 });
    } else if (kind === 'wide') {
      group.push({ x: G.nextSpawn, w: rnd(150, 210), layer: L0 });
    } else if (kind === 'pair') {
      group.push({ x: G.nextSpawn, w: 80, layer: L0 });
      group.push({ x: G.nextSpawn + 80 + s * 0.34, w: 80, layer: 1 - L0 });
    } else {
      group.push({ x: G.nextSpawn, w: 76, layer: L0 });
      group.push({ x: G.nextSpawn + 76 + s * 0.30, w: 76, layer: 1 - L0 });
      group.push({ x: G.nextSpawn + 2 * (76 + s * 0.30), w: 76, layer: L0 });
    }
    let last = G.nextSpawn;
    for (const o of group) {
      const towers = makeTowers(o.w);
      for (const k of towers) k.g = towerGrad(o.layer, k.top);
      G.obstacles.push({ x: o.x, w: o.w, layer: o.layer, sp: towers });
      last = Math.max(last, o.x + o.w);
    }
    G.nextSpawn = last + gap;
  }
}

function drawObstacle(o) {
  const sx = o.x - G.worldX;
  if (sx > W + 160 || sx + o.w < -160) return;

  if (o.layer !== G.layer) {
    ctx.fillStyle = rgba(o.layer, .05);
    ctx.strokeStyle = rgba(o.layer, .3);
    ctx.lineWidth = 2.5;
    for (const t of o.sp) {
      const bx = sx + t.x0, bw = t.x1 - t.x0;
      ctx.fillRect(bx, t.top, bw, GY - t.top);
      ctx.beginPath();
      ctx.moveTo(bx + 1, GY - 1);
      ctx.lineTo(bx + 1, t.top + 1);
      ctx.lineTo(bx + bw - 1, t.top + 1);
      ctx.lineTo(bx + bw - 1, GY - 1);
      ctx.stroke();
    }
    return;
  }

  const on = o.layer === 0 ? 'rgba(220,248,255,.95)' : 'rgba(255,214,250,.95)';
  const off = o.layer === 0 ? 'rgba(8,20,36,.6)' : 'rgba(18,4,32,.62)';

  for (const t of o.sp) {
    const bx = sx + t.x0, bw = t.x1 - t.x0, top = t.top, h = GY - top;

    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow[o.layer], bx - bw * .6, top - 60, bw * 2.2, h + 120);
    ctx.globalCompositeOperation = 'source-over';

    ctx.fillStyle = t.g;
    ctx.fillRect(bx, top, bw, h);

    const maxY = h - 14;
    ctx.fillStyle = off;
    ctx.beginPath();
    for (const d of t.wins.dim) if (d[1] < maxY) ctx.rect(bx + d[0], top + d[1], d[2], d[3]);
    ctx.fill();

    ctx.fillStyle = on;
    ctx.beginPath();
    for (const d of t.wins.lit) if (d[1] < maxY) ctx.rect(bx + d[0], top + d[1], d[2], d[3]);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fillRect(bx, top, 4, h);

    if (t.ant) {
      ctx.strokeStyle = rgba(o.layer, .95);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2, top);
      ctx.lineTo(bx + bw / 2, top - 32);
      ctx.stroke();
      ctx.fillStyle = on;
      ctx.beginPath(); ctx.arc(bx + bw / 2, top - 35, 5, 0, 7); ctx.fill();
    }

    ctx.strokeStyle = rgba(o.layer, 1);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + 1.5, top + h - 1.5);
    ctx.lineTo(bx + 1.5, top + 1.5);
    ctx.lineTo(bx + bw - 1.5, top + 1.5);
    ctx.lineTo(bx + bw - 1.5, top + h - 1.5);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillRect(bx + 3, top + 2, bw - 6, 3);
  }
}

// ---------------------------------------------------------------- particles
function puff(x, y, n, l, spread, up) {
  for (let i = 0; i < n; i++) {
    G.parts.push({
      k: 'p', x, y,
      vx: rnd(-spread, -spread * .15),
      vy: rnd(-up, up * .4),
      r: rnd(2, 6), life: rnd(.35, .9), t: 0, l
    });
  }
}
function ring(x, y, l) {
  G.parts.push({ k: 'r', x, y, r: 20, life: .45, t: 0, l });
}
function drawParticles() {
  for (const p of G.parts) {
    const k = 1 - p.t / p.life;
    if (p.k === 'p') {
      ctx.globalAlpha = k * .8;
      ctx.fillStyle = rgba(p.l, 1);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + k * .6), 0, 7); ctx.fill();
    } else {
      ctx.globalAlpha = k * .55;
      ctx.strokeStyle = rgba(p.l, 1);
      ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + (1 - k) * 90, 0, 7); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- character
function wisp(c, x, y, l, t, sc, sq, rot, eyeH) {
  const R = 37;
  c.save();
  c.translate(x, y);
  c.scale(sc, sc);

  const gg = c.createRadialGradient(0, 0, 0, 0, 0, 106);
  gg.addColorStop(0, rgba(l, .5));
  gg.addColorStop(1, rgba(l, 0));
  c.fillStyle = gg;
  c.beginPath(); c.arc(0, 0, 106, 0, 7); c.fill();

  c.rotate(rot + Math.sin(t * 3.4 + 1.1) * .06);
  c.scale(1 + .13 * sq, 1 - .13 * sq);

  c.beginPath();
  c.arc(0, 0, R, Math.PI, 0);
  c.lineTo(R, R * .45);
  const steps = 3, span = 2 * R / steps;
  for (let i = 0; i < steps; i++) {
    const x0 = R - i * span, x1 = R - (i + 1) * span;
    const dir = i % 2 ? -1 : 1;
    c.quadraticCurveTo((x0 + x1) / 2, R * .45 + dir * R * .42, x1, R * .45);
  }
  c.lineTo(-R, 0);
  c.closePath();

  const bg = c.createRadialGradient(-12, -16, 4, 0, 4, R * 1.5);
  bg.addColorStop(0, PAL[l].b0); bg.addColorStop(.6, PAL[l].b1);
  bg.addColorStop(1, l === 0 ? '#63bde9' : '#8c46d6');
  c.shadowColor = rgba(l, .95); c.shadowBlur = 26;
  c.fillStyle = bg;
  c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = l === 0 ? 'rgba(255,255,255,.9)' : 'rgba(255,230,251,.9)';
  c.lineWidth = 3;
  c.stroke();

  c.beginPath();
  c.arc(-13, -15, 13, Math.PI * 1.05, Math.PI * 1.62);
  c.strokeStyle = 'rgba(255,255,255,.75)';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.stroke();

  const eye = (ex) => {
    c.beginPath();
    c.ellipse(ex, -5, 6.5, 8.5 * eyeH, 0, 0, 7);
    c.fillStyle = '#101a2e';
    c.fill();
    if (eyeH > .5) {
      c.beginPath();
      c.arc(ex + 2, -8, 2.6, 0, 7);
      c.fillStyle = '#ffffff';
      c.fill();
    }
  };
  eye(-11); eye(11);

  c.globalAlpha = .28;
  c.fillStyle = l === 0 ? '#7fe6ff' : '#ff9bf2';
  c.beginPath(); c.arc(-19, 6, 5, 0, 7); c.fill();
  c.beginPath(); c.arc(19, 6, 5, 0, 7); c.fill();
  c.globalAlpha = 1;

  c.restore();
}

// ---------------------------------------------------------------- loop
function reset() {
  G.layer = 0; G.worldX = 0; G.speed = BASE_SPEED; G.score = 0;
  G.streak = 0; G.streakT = 0;
  G.obstacles = []; G.parts = []; G.nextSpawn = W + 480;
  G.slow = 1; G.shake = 0; G.flash = 0; G.sq = 0; G.rot = 0;
  starMark = Math.floor(G.score / 100) * 100; stars.length = 0;
  el.combo.classList.remove('on');
  el.layL.classList.add('on'); el.layD.classList.remove('on');
  el.border2.classList.remove('on');
  stage.classList.remove('dark');
}

function start() {
  if (qPending) { qPending = false; applySize(); }
  reset();
  G.state = 'play';
  stage.classList.remove('titlemode', 'overmode', 'pausemode');
  el.title.classList.add('hide');
  el.over.classList.add('hide');
  el.pause.classList.add('hide');
  G.paused = false;
  musicStart();
  tuneMusic();
  tone(520, .1, 'triangle', .07, 780);
}

function goHome() {
  reset();
  G.state = 'title';
  G.paused = false;
  stage.classList.add('titlemode');
  stage.classList.remove('overmode', 'pausemode');
  el.title.classList.remove('hide');
  el.over.classList.add('hide');
  el.pause.classList.add('hide');
  el.tBest.textContent = fmt(G.best) + ' m';
  el.best.textContent = fmt(G.best) + ' m';
  musicStop();
  tone(520, .09, 'triangle', .05, 380);
}

function die() {
  if (SHOW || NOOBS) return;
  if (G.state !== 'play') return;
  G.state = 'dead';
  G.deadAt = G.now;
  G.overShown = false;
  G.shake = 1;
  G.flash = .55;
  G.flashCol = '255,60,120';
  puff(PX, PY, 34, G.layer, 340, 300);
  noise(.3, .2);
  sfxOver();

  const sc = Math.floor(G.score);
  const isNew = sc > G.best;
  if (isNew) { G.best = sc; store.setItem(BEST_KEY, String(sc)); }

  el.best.textContent = fmt(G.best) + ' m';
  el.oScore.innerHTML = fmt(sc) + '<small>m</small>';
  el.oRec.textContent = isNew ? 'NEW BEST!' : 'BEST ' + fmt(G.best) + ' m';
  el.oRec.classList.toggle('new', isNew);
  el.share.textContent = 'COPY CHALLENGE';
}

function tap() {
  if (G.paused) return;
  if (G.state === 'title') { start(); return; }
  if (G.state === 'dead') {
    if (G.now - G.deadAt < 0.5) return;
    start(); return;
  }

  let best = Infinity;
  for (const o of G.obstacles) {
    if (o.layer !== G.layer) continue;
    const d = (o.x - G.worldX) - PX - o.w / 2;
    if (d > -14 && d < G.speed * PERFECT_WINDOW && d < best) best = d;
  }

  G.layer = 1 - G.layer;
  G.sq = 1;
  G.rot = (G.layer === 0 ? -1 : 1) * .22;
  ring(PX, PY, G.layer);
  puff(PX - 10, PY, 7, 1 - G.layer, 130, 90);
  G.flash = .12;
  G.flashCol = G.layer === 0 ? '140,235,255' : '255,130,235';
  el.border2.classList.toggle('on', G.layer === 1);
  stage.classList.toggle('dark', G.layer === 1);
  tuneMusic();
  el.layL.classList.toggle('on', G.layer === 0);
  el.layD.classList.toggle('on', G.layer === 1);

  el.tapzone.classList.add('press');

  if (best < Infinity) {
    G.streak = Math.min(5, G.streak + 1);
    G.streakT = STREAK_WINDOW;
    const bonus = 40 * G.streak;
    G.score += bonus;
    el.combo.classList.add('on');
    el.comboX.textContent = '+' + bonus;
    el.comboBar.style.width = '100%';
    sfxPerfect();
    G.flash = .3;
    G.flashCol = '255,215,120';
  } else {
    sfxBlip(G.layer === 0);
  }
}

// ---------------------------------------------------------------- pause
function setPaused(on) {
  if (G.state !== 'play' && on) return;
  G.paused = on;
  musicLevel(on ? MUS_VOL * .18 : MUS_VOL);
  el.pause.classList.toggle('hide', !on);
  stage.classList.toggle('pausemode', on);
  if (on) tone(300, .07, 'sine', .05);
  else { tone(520, .07, 'sine', .05); last = performance.now(); }
}
rotBtn.addEventListener('click', async e => {
  e.stopPropagation();
  if (document.fullscreenElement) {
    try { screen.orientation.unlock(); } catch (err) { }
    try { await document.exitFullscreen(); } catch (err) { }
    rotBtn.classList.remove('on');
    setTimeout(layout, 150);
    return;
  }
  try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (err) { }
  let locked = false;
  try { await screen.orientation.lock('landscape'); locked = true; } catch (err) { }
  rotBtn.classList.toggle('on', locked);
  if (!locked) toast('ROTATE YOUR PHONE');
  setTimeout(layout, 250);
});
el.pausebtn.addEventListener('click', e => {
  e.stopPropagation();
  if (G.state === 'play') setPaused(!G.paused);
});
el.home.addEventListener('click', e => { e.stopPropagation(); goHome(); });
el.resume.addEventListener('click', e => { e.stopPropagation(); setPaused(false); });
el.restart.addEventListener('click', e => { e.stopPropagation(); setPaused(false); start(); });

// ---------------------------------------------------------------- input
function onPointer(e) {
  if (e.target.closest && e.target.closest('button, a')) return;
  e.preventDefault();
  audio();
  tap();
}
function releasePress() { el.tapzone.classList.remove('press'); }
if (window.PointerEvent) {
  stage.addEventListener('pointerdown', onPointer, { passive: false });
  window.addEventListener('pointerup', releasePress);
  window.addEventListener('pointercancel', releasePress);
} else {
  stage.addEventListener('touchstart', e => {
    if (e.target.closest && e.target.closest('button, a')) return;
    if (e.touches && e.touches.length > 1) return;
    e.preventDefault(); audio(); tap();
    el.tapzone.classList.remove('press');
  }, { passive: false });
  stage.addEventListener('mousedown', onPointer, { passive: false });
}
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ' || e.code === 'Enter') {
    e.preventDefault(); audio(); tap();
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault();
    if (G.state === 'play') setPaused(!G.paused);
  }
  if (e.code === 'KeyM') el.mute.click();
});
window.addEventListener('contextmenu', e => e.preventDefault());

el.share.addEventListener('click', async e => {
  e.stopPropagation();
  const url = location.origin + location.pathname + '#s=' + Math.floor(G.score);
  try {
    await navigator.clipboard.writeText(url);
    el.share.textContent = 'LINK COPIED ✓';
  } catch (err) {
    window.prompt('Copy this link:', url);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'play' && !G.paused) setPaused(true);
});
window.addEventListener('blur', () => { if (G.state === 'play' && !G.paused) setPaused(true); });

// ---------------------------------------------------------------- update
function update(dt) {
  G.t += dt;
  G.now += dt;

  if (G.slow < 1) G.slow = Math.min(1, G.slow + dt * 2.2);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.4);
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.6);
  if (G.sq > 0) G.sq = Math.max(0, G.sq - dt * 5);
  G.rot += (0 - G.rot) * Math.min(1, dt * 9);
  if (G.blink > 0) G.blink -= dt;
  G.blinkT -= dt;
  if (G.blinkT <= 0) { G.blinkT = rnd(2.2, 4.6); G.blink = .16; }

  if (G.state === 'dead' && !G.overShown && G.now - G.deadAt > 0.62) {
    G.overShown = true;
    stage.classList.add('overmode');
    el.over.classList.remove('hide');
  }

  if (G.state === 'play') {
    updateStars(dt);
    if (SHOW) {
      let dcur = 1e9, doth = 1e9;
      for (const o of G.obstacles) {
        const d = (o.x - G.worldX) - PX - o.w / 2;
        if (d < -30 || d > 400) continue;
        if (o.layer === G.layer) dcur = Math.min(dcur, d); else doth = Math.min(doth, d);
      }
      if (dcur < 150 && dcur > -20 && doth > 80) tap();
    }
    const e = dt * G.slow;
    G.speed = BASE_SPEED + Math.min(MAX_ADD, G.score * 1.35);
    G.worldX += G.speed * e;
    G.score += G.speed * e / 10;
    spawn();

    if (G.streakT > 0) {
      G.streakT -= dt;
      const pct = Math.max(0, Math.round(G.streakT / STREAK_WINDOW * 100));
      if (pct !== lastPct) { lastPct = pct; el.comboBar.style.width = pct + '%'; }
      if (G.streakT <= 0) { G.streak = 0; el.combo.classList.remove('on'); }
    }

    if (Math.random() < .55) {
      G.parts.push({
        k: 'p', x: PX - 26, y: PY + rnd(-16, 20), vx: rnd(-260, -150),
        vy: rnd(-30, 30), r: rnd(2, 5), life: rnd(.3, .6), t: 0, l: G.layer
      });
    }

    const py = PY + Math.sin(G.t * 3.4) * 7;
    for (const o of G.obstacles) {
      if (o.layer !== G.layer) continue;
      const sx = o.x - G.worldX;
      if (sx > PX + 90 || sx + o.w < PX - 90) continue;
      const cx = clamp(PX, sx + 6, sx + o.w - 6);
      const cy = clamp(py, GY - TOWER_H + 6, GY - 4);
      const dx = PX - cx, dy = py - cy;
      if (dx * dx + dy * dy < HIT_R * HIT_R) { die(); break; }
    }
  }

  for (let i = G.parts.length - 1; i >= 0; i--) {
    const p = G.parts[i];
    p.t += dt;
    if (p.t >= p.life) { G.parts.splice(i, 1); continue; }
    if (p.k === 'p') { p.x += p.vx * dt; p.y += p.vy * dt; }
  }

  if (G.obstacles.length > 26) {
    G.obstacles = G.obstacles.filter(o => o.x - G.worldX > -320);
  }
  G.hudT += dt;
  if (G.hudT > .1) {
    G.hudT = 0;
    const st = fmt(G.score);
    if (st !== lastScore) { lastScore = st; el.score.textContent = st; }
  }
}

// ---------------------------------------------------------------- draw
function draw() {
  ctx.setTransform(PR_, 0, 0, PR_, 0, 0);
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  if (G.shake > 0) {
    const m = G.shake * 16;
    ctx.translate(rnd(-m, m), rnd(-m, m));
  }

  ridge(G.worldX * .10, H * .174, H * .70, '#1a1136', .0031, .0071);
  ridge(G.worldX * .22, H * .104, H * .75, '#110b23', .0047, .0093);
  drawGround();
  drawStars();

  for (const o of G.obstacles) if (o.layer !== G.layer) drawObstacle(o);
  for (const o of G.obstacles) if (o.layer === G.layer) drawObstacle(o);

  drawParticles();

  ctx.restore();

  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);

  // above the vignette: character brightness independent of its screen position
  if (G.state === 'play') {
    ctx.save();
    if (G.shake > 0) {
      const m = G.shake * 16;
      ctx.translate(rnd(-m, m), rnd(-m, m));
    }
    wisp(ctx, PX, PY + Math.sin(G.t * 3.4) * 7, G.layer, G.t, 1, G.sq, G.rot, G.blink > 0 ? .14 : 1);
    ctx.restore();
  }

  if (G.flash > 0) {
    ctx.fillStyle = `rgba(${G.flashCol},${G.flash * .55})`;
    ctx.fillRect(0, 0, W, H);
  }
}

const mcv = document.getElementById('mascot');
const mctx = mcv.getContext('2d');
const M = { l: 0, t: 0, next: 3.2, sq: 0, rot: 0, blinkT: 2.6, blink: 0 };

function updateMascot(dt) {
  M.t += dt;
  M.next -= dt;
  if (M.next <= 0) {
    M.next = rnd(2.8, 4.4);
    M.l = 1 - M.l;
    M.sq = 1;
    M.rot = (M.l === 0 ? -1 : 1) * .22;
  }
  if (M.sq > 0) M.sq = Math.max(0, M.sq - dt * 5);
  M.rot += (0 - M.rot) * Math.min(1, dt * 9);
  M.blinkT -= dt;
  if (M.blinkT <= 0) { M.blinkT = rnd(2.2, 4.6); M.blink = .16; }
  if (M.blink > 0) M.blink -= dt;
}

function drawMascot() {
  mctx.setTransform(2, 0, 0, 2, 0, 0);
  mctx.clearRect(0, 0, 264, 264);
  wisp(mctx, 132, 134 + Math.sin(M.t * 3.4) * 6, M.l, M.t, 1.2, M.sq, M.rot, M.blink > 0 ? .14 : 1);
}

let lastScore = '';
let lastPct = -1;
let last = 0;
let ftAvg = 16, ftN = 0;
function frame(ts) {
  const raw = ts - last;
  const dt = Math.min(.05, raw / 1000 || 0);
  last = ts;

  if (raw > 0 && raw < 200) {
    ftAvg = ftAvg * .92 + raw * .08;
    if (++ftN > 90) {
      ftN = 0;
      if (ftAvg > 23 && qMul > .62) {
        qMul = Math.max(.62, qMul - .13);
        if (G.state === 'play' && !G.paused) qPending = true;
        else applySize();
      }
    }
  }
  if (!G.paused) {
    if (G.state === 'title') { updateMascot(dt); drawMascot(); }
    update(dt); draw();
    musicTick();
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- init
el.tBest.textContent = fmt(G.best) + ' m';
el.best.textContent = fmt(G.best) + ' m';
const m = location.hash.match(/s=(\d+)/);
if (m) {
  G.target = +m[1];
  el.tChalVal.textContent = fmt(G.target);
  el.tChal.classList.remove('hide');
}
stage.classList.add('titlemode');
if (SHOW) start();
requestAnimationFrame(frame);

window.__phase = {
  tap,
  star: shootStar,
  stars: () => stars.length,
  step: (dt, d = true) => { update(dt); if (d) draw(); },
  pause: setPaused,
  info: () => ({
    state: G.state, layer: G.layer, px: PX, speed: G.speed, score: G.score,
    w: W, paused: G.paused,
    obs: G.obstacles.map(o => ({ x: o.x - G.worldX, w: o.w, layer: o.layer }))
  })
};
})();
