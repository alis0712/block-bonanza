/* BLOCK BONANZA - web edition. Single-file canvas game, no dependencies.
 * Copyright (c) 2026 goneRogue Entertainment. All rights reserved.
 * Proprietary and confidential: no permission is granted to copy, modify or redistribute this code,
 * its music or its artwork. See LICENSE. */
'use strict';
(function () {
const COPYRIGHT = '\u00a9 2026 goneRogue Entertainment. All rights reserved.';
// ---------------------------------------------------------------- setup
const cv = document.getElementById('c');
let ctx = cv.getContext('2d', { alpha: false }); // v32: briefly retargeted while the playfield is painted into the jelly layer
const safeEl = document.getElementById('safe');
let W = 0, H = 0, DPR = 1;
const safe = { t: 0, r: 0, b: 0, l: 0 };
const L = {};
const COLS = 10, ROWS = 22, HID = 2, VIS = 20;
const CLEAR_T = 0.32, LOCK_T = 0.5, DAS = 0.16, ARR = 0.05;
const COLORS = ['#1ae6ff', '#ffd91a', '#b84dff', '#40f259', '#ff4050', '#4073ff', '#ff8c1a'];
const WHITE = 7;
// cells use y-down coordinates inside an n x n rotation box (SRS spawn orientation)
const SHAPES = [
  [[0, 1], [1, 1], [2, 1], [3, 1]], // I
  [[0, 0], [1, 0], [0, 1], [1, 1]], // O
  [[1, 0], [0, 1], [1, 1], [2, 1]], // T
  [[1, 0], [2, 0], [0, 1], [1, 1]], // S
  [[0, 0], [1, 0], [1, 1], [2, 1]], // Z
  [[0, 0], [0, 1], [1, 1], [2, 1]], // J
  [[2, 0], [0, 1], [1, 1], [2, 1]], // L
  [[0, 0]], // bomb (power-up)
];
const BOX = [4, 2, 3, 3, 3, 3, 3, 1];
const ROT = SHAPES.map((s, t) => {
  const n = BOX[t], r = [s];
  for (let i = 1; i < 4; i++) r.push(r[i - 1].map(([x, y]) => [n - 1 - y, x]));
  return r;
});
// SRS wall kicks (x right, y UP as in the guideline tables)
const KJ = {
  '01': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '10': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '12': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '21': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '23': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '32': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '30': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '03': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};
const KI = {
  '01': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '10': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '12': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '21': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '23': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '32': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '30': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '03': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};
const LINE_PTS = [0, 100, 300, 500, 800];
const FONT = "'Chalkboard SE','Comic Sans MS','Marker Felt','Arial Rounded MT Bold','Arial Black',Impact,system-ui,sans-serif";
const NFONT = "'Arial Rounded MT Bold','Arial Black',Impact,system-ui,sans-serif";

const STAGES = [
  { name: 'TROPICAL TIDES', bpm: 120, c1: '#ffb703', c2: '#00d4ff', root: 45, prog: [0, 0, -4, -2], chord: [0, 7, 12, 15, 12, 7, 3, 7],
    kick: 'x...x...x...x...', hat: '..o...o...o...o.', clap: '....x.......x...', bass: 'x.xox.xox.xox.xo', perc: '................',
    arp: 'x.xxx.xxx.xxx.xx', bw: 'sawtooth', aw: 'square', alp: 1800 },
  { name: 'SEWER LAIR', bpm: 126, c1: '#7cff4f', c2: '#d9c36a', root: 38, prog: [0, 3, -2, 5], chord: [0, 7, 10, 14, 19, 14, 10, 7],
    kick: 'x.......x.....x.', hat: 'x.x.x.x.x.x.x.x.', clap: '........x.......', bass: 'x...x.o.x...x.o.', perc: '................',
    arp: 'x..x..x..x..x.x.', bw: 'triangle', aw: 'sine', alp: 3000, echo: true },
  { name: 'NEO METROPOLIS', bpm: 130, c1: '#00e5ff', c2: '#ff3df2', root: 40, prog: [0, 0, 3, 5], chord: [0, 3, 7, 10, 12, 10, 7, 3],
    kick: 'x..x..x...x..x..', hat: 'xxoxxxoxxxoxxxox', clap: '....x.......x...', bass: 'x..xo..x..x.o..x', perc: '..x..x...x..x.x.',
    arp: 'xx.xx.xx.xx.xx.x', bw: 'square', aw: 'triangle', alp: 2200 },
  { name: 'SUNNY', c1: '#ffb347', c2: '#5ee7ff', boss: 'surfer' },
  { name: 'STORM PLANET', bpm: 136, c1: '#b388ff', c2: '#3dffd8', root: 36, prog: [0, 1, 0, -2], chord: [0, 1, 7, 12, 13, 12, 7, 1],
    kick: 'x...x...x...x.x.', hat: '..o...o...o...o.', clap: '....x.......x...', bass: 'xxoxxxoxxxoxxxox', perc: 'x.......x.......',
    arp: 'x.x.x.x.x.x.x.x.', bw: 'sawtooth', aw: 'sawtooth', alp: 1400 },
  { name: 'EVENT HORIZON', bpm: 145, c1: '#ff9e3d', c2: '#c77dff', root: 42, prog: [0, -5, 2, -3], chord: [0, 12, 3, 15, 7, 19, 10, 22],
    kick: 'x...x...x...x...', hat: 'xxxxxxxxxxxxxxxx', clap: '....x..x....x...', bass: 'x.x.x.xox.x.x.xo', perc: '...x......x..x..',
    arp: 'xxxxxxxxxxxxxxxx', bw: 'square', aw: 'square', alp: 2600, glitch: true },
  { name: 'DEEP SEA ABYSS', c1: '#2bd9ff', c2: '#7dffd0' },
  { name: 'GAZZA', c1: '#8dff5a', c2: '#ffd23d', boss: 'gator' },
  { name: 'CRYSTAL CAVERNS', c1: '#d77dff', c2: '#7df9ff' },
  { name: 'CLOCKWORK FACTORY', c1: '#ffb347', c2: '#ffd98a' },
  { name: 'HAUNTED FOREST', c1: '#9dff6a', c2: '#c9a6ff' },
  { name: 'TOMORROW PARK', c1: '#ff4fd8', c2: '#7cf7ff' },
  { name: 'SUNKEN SIXTIES', c1: '#ff9ad5', c2: '#7dfff0' },
  { name: 'MAW', c1: '#ff4fd8', c2: '#7cf7ff', boss: 'maw' },
  { name: 'SOLARIS KEEP', c1: '#ffb347', c2: '#ff5a6a' },
  { name: "VAMPIRE'S TOMB", c1: '#ff3355', c2: '#ffb3c1' },
  { name: 'VAMPIRE', c1: '#ff3355', c2: '#ffd56a', boss: 'vamp' },
];
const BOSS = 16, LAST_STAGE = 16; // v57: 17 stages. Each boss sits right after its own world.
// Old puzzle index for vaporwave loops and the old twist rules. -1 is a boss-only stage.
const STAGE_OLD = [0, 1, 2, 2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 10, 11, 12, 12];
const STAGE_MECH = [0, 1, 2, -1, 3, 4, 5, -1, 6, 7, 8, 9, 10, -1, 11, 15, -1];
const BOSS_OF = { 3: 'surfer', 7: 'gator', 13: 'maw', 16: 'vamp' };
const mechOf = (st) => STAGE_MECH[st] | 0;
const mech = () => mechOf(g.stage);
function popsStage(ep) {
  const n = Math.floor(ep / STAGE_POPS);
  if (n >= 13) return 16;
  if (n >= 12) return 15;
  return [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 14][n] || 0;
}
// Pop count that belongs to this stage, so clearing it opens the next one and nothing is skipped.
const STAGE_EP = [0, 150, 300, 450, 450, 600, 750, 900, 900, 1050, 1200, 1350, 1500, 1650, 1650, 1800, 1950];
const TEAL = ['#00E5FF', '#1DE9B6'], AQUA = ['#1DE9B6', '#2979FF'], OCEAN = ['#00E5FF', '#2979FF'], DEEP = ['#00B8D4', '#1DE9B6', '#2979FF'];
const LOGO = ['#00E5FF', '#1DE9B6', '#64FFDA', '#2979FF', '#18FFFF', '#00BFA5', '#448AFF'];
const TAGLINES = [
  'Now with 37% more blocks!', 'Gravity: still undefeated.', 'Certified rectangle-adjacent.',
  'Your thumbs called. They want a workout.', 'Warning: may cause fist pumps.', 'Blocks fall. You don\'t. Hopefully.',
  'Rated E for Excessively Square.', 'Lines go in. Points come out.', 'Handcrafted by tiny block elves.',
  'Side effects include MEGA POP!', 'Optimized for mobile play',
];
const OVER_JOKES = ['The blocks send their regards.', 'Gravity wins again.', 'That was... a choice.', 'So close! (Probably.)',
  'The stack has achieved sentience.', 'Have you tried NOT stacking to the top?'];

// ---------------------------------------------------------------- storage
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
};
const SET_DEF = { vMusic: 70, vSfx: 70, vAmb: 70 }; // slider defaults (the v12 mix lives in the bus gains, BUS below)
const settings = (() => { const st = store.get('bb_settings', {}), o = Object.assign({ sound: true, buttons: true, vMusic: 70, vSfx: 70, vAmb: 70, vibrate: true, shake: 2, fx: 'full', ghost: true, cb: false, hand: 'right', fps: false, vVox: 70, rm: false, hap: 2 }, st);
  if (st.music === false && st.vMusic == null) o.vMusic = 0; // the old MUSIC: OFF toggle becomes a 0% music slider
  if ((st.sv || 1) < 2) { // v12 rebalanced mix: untouched old defaults (70/70/70) move to the new defaults; deliberate changes are kept
    if ((st.vMusic == null && st.music !== false) || +st.vMusic === 70) o.vMusic = SET_DEF.vMusic; if (st.vSfx == null || +st.vSfx === 70) o.vSfx = SET_DEF.vSfx; if (st.vAmb == null || +st.vAmb === 70) o.vAmb = SET_DEF.vAmb; }
  if (st.sv !== 2) { o.sv = 2; try { store.set('bb_settings', o); } catch (e) { /* ignore */ } }
  delete o.music; if (st.hap == null && st.vibrate === false) o.hap = 0; ['vMusic', 'vSfx', 'vAmb', 'vVox'].forEach((k) => { o[k] = Math.max(0, Math.min(100, Math.round(+o[k] || 0))); }); return o; })();
const volK = (v) => (v <= 0 ? 0 : Math.pow(v / 70, 1.6)); // slider % -> gain (70% = the original mix, 100% = +5 dB)
// A bought genre is the thing you came to hear. Stage beds (waves, drips, wind,
// the crowd) drop about 7 dB while one is playing, so they stay audible under
// the song. Gameplay hits stay on A.sfx.
let ambAimed = -1;
function ambGain() {
  let duck = 1;
  try { if (typeof genreKey === 'function' && genreKey()) duck = 0.45; } catch (e) { /* still on vaporwave */ }
  return BUS.amb * volK(settings.vAmb) * duck;
}
function aimAmb() {
  if (!A.ctx || !A.amb) return;
  const want = ambGain();
  if (Math.abs(want - ambAimed) < 0.0005) return;
  ambAimed = want;
  const t = A.ctx.currentTime;
  A.amb.gain.cancelScheduledValues(t);
  A.amb.gain.setTargetAtTime(want, t, 0.08);
}
function applyVolumes() { if (!A.ctx) return; const t = A.ctx.currentTime, set = (n, v) => { if (n) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(v, t, 0.03); } };
  set(A.mus, BUS.mus * volK(settings.vMusic)); set(A.sfx, BUS.sfx * volK(settings.vSfx)); aimAmb(); set(A.vox, volK(settings.vVox)); }
const BUS = { mus: 0.21, sfx: 1.6, amb: 0.84 }; // v12 mix: music -6 dB, SFX +5 dB, ambient +6 dB vs v11 (0.42 / 0.9 / 0.42)
const CAN_VIB = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
let userGestured = false; // v27: set by audioUnlock (runs inside every touch/click/key handler)
const gestured = () => userGestured || !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
function vib(p) { const k = [0, 0.5, 1, 1.6][settings.hap | 0] || 0; if (k && CAN_VIB && gestured()) { try { navigator.vibrate(Array.isArray(p) ? p.map((v, i) => (i % 2 ? v : Math.round(v * k))) : Math.round(p * k)); } catch (e) { /* ignore */ } } }
let autoLow = false, qual = 0, slowHold = 0, fastHold = 0; // qual 1/2: adaptive mobile quality when frames stay slow
const phoneScreen = () => IS_TOUCH || (W > 0 && W <= 520);
const fxLow = () => settings.fx === 'low' || autoLow || qual >= 1; // v28: auto lower-detail when frames get slow
const RM = () => !!settings.rm; // v28 reduce motion: no bounce / trails / shake / slow-mo. v32: also freezes the playfield wobble
const saveSettings = () => store.set('bb_settings', settings);
let scores = store.get('bb_scores_v2', []);
if (!Array.isArray(scores)) scores = [];
let reach = 0; // highest stage index the stage select may start (0 = stage 1). Filled in after stats load.
// v34: ?stage=N and ?unlock=all are page-load tests. They never write bb_reach, the wallet, or scores.
const TEST_Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();
const TEST_STAGE = (() => { const n = parseInt(TEST_Q.get('stage'), 10); return n >= 1 && n <= LAST_STAGE + 1 ? n : 0; })();
const UNLOCK_ALL = TEST_Q.get('unlock') === 'all';
const TEST_MUSIC = (() => { const m = TEST_Q.get('music'); return m === 'rock' || m === 'techno' || m === 'classical' || m === 'pop' ? m : ''; })(); // page-load music test. classical and pop fall back to vaporwave.
const SANDBOX = TEST_STAGE > 0 || UNLOCK_ALL || !!TEST_Q.get('boss') || !!TEST_MUSIC; // v44: ?boss= is a test link too, so it must not write saves
const stageOpen = (i) => UNLOCK_ALL || i <= reach;
function noteReach(i) { if (SANDBOX) return; i = i | 0; if (i > reach && i <= LAST_STAGE) { reach = i; store.set('bb_reach', reach); } }
let lastInit = String(store.get('bb_init', 'AAA')).slice(0, 3).padEnd(3, 'A');

// ---------------------------------------------------------------- helpers
const rand = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, k) => a + (b - a) * k;
const easeOutBack = (k) => { const c = 1.70158; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const fmt = (n) => Math.floor(n).toLocaleString('en-US');
const money = (n) => '$' + fmt(n); // scores are stored as plain integers (dollars) so a store can spend them
const mf = (n) => 440 * Math.pow(2, (n - 69) / 12);
const font = (sz, f) => 'bold ' + Math.max(1, Math.round(sz)) + 'px ' + (f || FONT);
function txt(s, x, y, size, fill, stroke, align, f, lw) {
  ctx.font = font(size, f); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = lw || Math.max(2, size * 0.16); ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function fitTxt(s, x, y, size, maxW, fill, stroke, align, f) {
  ctx.font = font(size, f);
  const w = ctx.measureText(s).width;
  if (w > maxW) size *= maxW / w;
  txt(s, x, y, size, fill, stroke, align, f);
}
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
// ---------------------------------------------------------------- audio (Web Audio, all procedural)
const A = { ctx: null, master: null, mus: null, sfx: null, noise: null, unlocked: false };
let silentEl = null;
function silentWavURI() {
  const sr = 8000, n = 4000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * 2, true);
  const b = new Uint8Array(buf); let str = ''; for (let i = 0; i < b.length; i++) str += String.fromCharCode(b[i]);
  return 'data:audio/wav;base64,' + btoa(str);
}
// Called synchronously from every touchend / pointerup / click / keydown handler.
function audioUnlock() {
  userGestured = true;
  try {
    // iOS 17+: treat the page as media playback so sound plays even with the ringer switch on silent
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') { try { navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ } }
    if (!A.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = new AC();
      A.ctx = c;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
      A.master = c.createGain(); A.master.gain.value = settings.sound ? 0.8 : 0;
      A.mus = c.createGain(); A.mus.gain.value = BUS.mus;
      A.sfx = c.createGain(); A.sfx.gain.value = BUS.sfx;
      A.amb = c.createGain(); A.amb.gain.value = BUS.amb; A.vox = c.createGain(); A.vox.gain.value = 1; A.musHs = c.createBiquadFilter(); A.musHs.type = 'highshelf'; A.musHs.frequency.value = 7000; A.musHs.gain.value = -7; A.musLp = c.createBiquadFilter(); A.musLp.type = 'lowpass'; A.musLp.frequency.value = 13000; A.musLp.Q.value = 0.5; A.mus.connect(A.musHs); A.musHs.connect(A.musLp); A.musLp.connect(A.master); /* v24 de-hiss: the music loops carry a steady 6-16 kHz floor; shelve it down, keep hat attack */ A.sfx.connect(A.master); A.amb.connect(A.master); A.master.connect(comp);
      const lim = c.createDynamicsCompressor(); // brick-wall-ish safety limiter so nothing clips
      lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
      const clip = c.createWaveShaper(), cn = 2048, cv2 = new Float32Array(cn); // v14: last-ditch soft clip (transparent below 0.85) so stacked boss cries can never overshoot 0 dBFS
      for (let i = 0; i < cn; i++) { const x = i / (cn - 1) * 2 - 1, ax = Math.abs(x); cv2[i] = Math.sign(x) * (ax <= 0.85 ? ax : 0.85 + 0.13 * Math.tanh((ax - 0.85) / 0.13)); }
      clip.curve = cv2; comp.connect(lim); lim.connect(clip); clip.connect(c.destination); A.preClip = lim; A.vox.connect(A.preClip); // voices sit after the music compressor, so kicks and pops do not duck a line mid-word
      const len = c.sampleRate | 0, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      A.noise = buf;
      c.onstatechange = () => { if (c.state === 'running') { M.next = 0; } };
      applyVolumes();
      try { xmPrefetch(0); xmPrefetch(1); xmPrefetch(10); xmPrefetch(16); voxWarm('vamp'); } catch (e) { /* optional */ }
    }
    // 'suspended' or iOS 'interrupted' (phone call, Siri, other app): resume inside this gesture
    if (A.ctx.state !== 'running') { const p = A.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    if (!A.unlocked) { // play a silent buffer inside the gesture
      const s = A.ctx.createBufferSource(); s.buffer = A.ctx.createBuffer(1, 1, 22050); s.connect(A.ctx.destination); s.start(0);
      A.unlocked = true;
    }
    // silent looping <audio>: moves iOS into the "playback" audio category (ignores the silent switch on older iOS)
    if (settings.sound && !document.hidden) {
      if (!silentEl) { silentEl = document.createElement('audio'); silentEl.src = silentWavURI(); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); silentEl.setAttribute('x-webkit-airplay', 'deny'); silentEl.preload = 'auto'; }
      if (silentEl.paused) { const p = silentEl.play(); if (p && p.catch) p.catch(() => {}); }
    }
  } catch (e) { /* audio is optional */ }
}
let aokTry = 0;
const aok = () => {
  if (!A.ctx || !settings.sound) return false;
  if (A.ctx.state !== 'running') { const n = Date.now(); if (n - aokTry > 500) { aokTry = n; try { const p = A.ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } } return false; }
  return true;
};
const anow = () => A.ctx.currentTime;
function tone(f, d, type, v, o) {
  if (!aok()) return;
  o = o || {};
  const c = A.ctx, t = o.when || c.currentTime;
  const os = c.createOscillator(), gn = c.createGain();
  os.type = type || 'square';
  os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.005));
  gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let node = os;
  if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = o.q || 1; os.connect(fl); node = fl; }
  node.connect(gn); gn.connect(o.dest || A.sfx); if (!o.dest && v >= 0.06) xmSfxDuck();
  os.start(t); os.stop(t + d + 0.03);
}
function noise(d, v, type, freq, o) {
  if (!aok()) return;
  o = o || {};
  const c = A.ctx, t = o.when || c.currentTime;
  const s = c.createBufferSource(); s.buffer = A.noise;
  const fl = c.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.value = freq || 1000; fl.Q.value = o.q || 0.8;
  const gn = c.createGain();
  gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl); fl.connect(gn); gn.connect(o.dest || A.sfx); if (!o.dest && v >= 0.1) xmSfxDuck();
  if (d > 0.45) s.loop = true;
  s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
}
const sfx = {
  move() { tone(170, 0.045, 'square', 0.07, { lp: 900 }); noise(0.025, 0.05, 'bandpass', 2500); },
  rotate() { tone(480, 0.07, 'triangle', 0.13, { to: 820 }); noise(0.02, 0.06, 'highpass', 4000); },
  lock() { tone(120, 0.14, 'sine', 0.4, { to: 42 }); noise(0.09, 0.22, 'lowpass', 700); tone(70, 0.1, 'square', 0.06, { lp: 250, to: 40 }); },
  slam() { tone(95, 0.3, 'sine', 0.65, { to: 28 }); tone(55, 0.25, 'sawtooth', 0.12, { lp: 320, to: 30 }); noise(0.25, 0.5, 'lowpass', 1100); noise(0.05, 0.2, 'bandpass', 3000); },
  line(n) {
    if (!aok()) return;
    const t = anow(), base = [72, 76, 79, 84], up = (g.level - 1) % 5;
    for (let i = 0; i < n; i++) {
      tone(mf(base[i] + up), 0.42, 'triangle', 0.22, { when: t + i * 0.07 });
      tone(mf(base[i] + up + 12), 0.28, 'sine', 0.08, { when: t + i * 0.07 });
    }
    noise(0.3, 0.1, 'highpass', 6000);
  },
  quad() {
    if (!aok()) return;
    const t = anow();
    [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((n, i) => {
      tone(mf(n), i === 8 ? 0.7 : 0.13, 'square', 0.12, { when: t + i * 0.075, lp: 3500 });
      tone(mf(n - 12), 0.12, 'sawtooth', 0.06, { when: t + i * 0.075, lp: 1200 });
    });
    sfx.slam();
  },
  level() { if (!aok()) return; tone(180, 0.6, 'sawtooth', 0.13, { to: 1800, lp: 4000 }); tone(360, 0.6, 'square', 0.05, { to: 2400, lp: 3000, when: anow() + 0.05 }); },
  over() {
    if (!aok()) return;
    const c = A.ctx, t = c.currentTime + 0.05;
    [55, 54, 53, 52].forEach((n, i) => { // sad trombone wah-wah
      const st = t + i * 0.42, d = i === 3 ? 1.15 : 0.38;
      const o = c.createOscillator(), f = c.createBiquadFilter(), gn = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(mf(n), st);
      if (i === 3) {
        const lfo = c.createOscillator(), lg = c.createGain();
        lfo.frequency.value = 6; lg.gain.value = mf(n) * 0.03; lfo.connect(lg); lg.connect(o.frequency); lfo.start(st); lfo.stop(st + d);
        o.frequency.linearRampToValueAtTime(mf(n) * 0.92, st + d);
      }
      f.type = 'lowpass'; f.Q.value = 9;
      f.frequency.setValueAtTime(250, st); f.frequency.exponentialRampToValueAtTime(1800, st + d * 0.35); f.frequency.exponentialRampToValueAtTime(300, st + d);
      gn.gain.setValueAtTime(0.0001, st); gn.gain.exponentialRampToValueAtTime(0.3, st + 0.03);
      gn.gain.setValueAtTime(0.3, st + d * 0.75); gn.gain.exponentialRampToValueAtTime(0.0001, st + d);
      o.connect(f); f.connect(gn); gn.connect(A.sfx); o.start(st); o.stop(st + d + 0.05);
    });
  },
  punch() { noise(0.16, 0.7, 'lowpass', 1600); tone(160, 0.2, 'sine', 0.8, { to: 38 }); tone(900, 0.05, 'square', 0.12, { to: 180 }); },
  bonk(v) { tone(260 + Math.random() * 140, 0.09, 'sine', 0.07 * v, { to: 120 }); },
  blip() { tone(660, 0.05, 'square', 0.07, { lp: 2500 }); },
  pause() { if (!aok()) return; tone(520, 0.08, 'square', 0.08, { lp: 2000 }); tone(390, 0.1, 'square', 0.08, { lp: 2000, when: anow() + 0.09 }); },
  pop(chain, count) {
    if (!aok()) return;
    const t = anow(), base = 64 + Math.min(chain - 1, 6) * 3;
    noise(0.12, 0.45, 'lowpass', 1400); tone(150, 0.16, 'sine', 0.55, { to: 50 });
    [0, 4, 7, 12].forEach((n, i) => tone(mf(base + n), 0.32, 'triangle', 0.18, { when: t + 0.03 + i * 0.055 }));
    if (count >= 6) tone(mf(base + 19), 0.4, 'sine', 0.1, { when: t + 0.25 });
  },
  crack() { noise(0.18, 0.4, 'bandpass', 900, { q: 3 }); tone(300, 0.12, 'square', 0.08, { to: 90, lp: 900 }); },
  land() { tone(110, 0.08, 'sine', 0.18, { to: 60 }); },
  rise(kind) { tone(kind === 'lava' ? 60 : 90, 0.5, 'sawtooth', 0.2, { to: 140, lp: 500 }); noise(0.4, 0.35, 'lowpass', 400); },
  rumble() { if (!aok()) return; for (let i = 0; i < 5; i++) { tone(45 + i * 3, 0.5, 'sawtooth', 0.12, { lp: 180, when: anow() + i * 0.45 }); noise(0.4, 0.2, 'lowpass', 200, { when: anow() + i * 0.45 }); } },
  glitchWarn() { if (!aok()) return; tone(520, 1.25, 'sine', 0.09, { to: 70 }); tone(780, 1.2, 'triangle', 0.035, { to: 110 }); noise(1.2, 0.08, 'bandpass', 600, { q: 4 }); }, // gravity warp wind-up
  glitch() { if (!aok()) return; tone(60, 0.35, 'sine', 0.3, { to: 900 }); for (let i = 0; i < 5; i++) tone(rand(300, 1600), 0.05, 'triangle', 0.06, { when: anow() + i * 0.03 }); noise(0.25, 0.18, 'highpass', 2500); },
  thunder(delay) { // low procedural thunder: crack + long rumble, delayed after the flash
    if (!aok() || settings.vAmb <= 0) return false;
    const t = anow() + delay;
    const d = A.amb || A.sfx; noise(0.3, 0.09, 'lowpass', 1600, { when: t, dest: d }); noise(2.8, 0.16, 'lowpass', 170, { when: t + 0.04, q: 0.6, dest: d }); noise(2.2, 0.11, 'lowpass', 90, { when: t + 0.35, dest: d }); tone(46, 1.8, 'sine', 0.07, { when: t + 0.1, to: 30, dest: d }); tone(70, 1.4, 'triangle', 0.05, { when: t + 0.1, to: 40, lp: 300, dest: d }); // on the ambience bus
    return true;
  },
  danger() { if (!aok()) return; const t = anow(); [0, 0.16, 0.32].forEach((d, i) => tone(i % 2 ? 660 : 880, 0.12, 'square', 0.07, { when: t + d, lp: 3000 })); },
  chaching() { // cash register: drawer slam + two bright bells + coin shimmer
    if (!aok()) return; const t = anow() + 0.02;
    noise(0.06, 0.25, 'bandpass', 2500, { when: t, q: 2 }); tone(180, 0.08, 'square', 0.08, { when: t, to: 90, lp: 1500 });
    tone(2093, 0.5, 'triangle', 0.12, { when: t + 0.07 }); tone(2637, 0.6, 'triangle', 0.12, { when: t + 0.16 }); tone(5274, 0.3, 'sine', 0.03, { when: t + 0.16 });
    for (let i = 0; i < 6; i++) tone(rand(3000, 5200), 0.06, 'sine', 0.025, { when: t + 0.2 + i * 0.045 });
  },
  cheer() { if (!aok()) return; const t = anow(); [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => tone(mf(n), 0.25, 'square', 0.09, { when: t + i * 0.06, lp: 4000 })); },
  light() { if (!aok()) return; const t = anow(); tone(1320, 0.5, 'sine', 0.12, { when: t }); tone(1980, 0.4, 'sine', 0.05, { when: t + 0.05 }); tone(660, 0.35, 'triangle', 0.06, { when: t, to: 990 }); }, // dim block lights up (sonar-ish ping)
  ice() { noise(0.12, 0.35, 'highpass', 3500, { q: 2 }); tone(2400, 0.2, 'triangle', 0.08, { to: 1800 }); tone(3200, 0.25, 'sine', 0.05); }, // frozen block cracks
  shatter() { if (!aok()) return; const t = anow(); noise(0.3, 0.4, 'highpass', 2500); for (let i = 0; i < 6; i++) tone(rand(2600, 5200), 0.18, 'sine', 0.05, { when: t + i * 0.03 }); },
  gears() { if (!aok()) return; const t = anow(); for (let i = 0; i < 10; i++) { noise(0.025, 0.22, 'bandpass', 1800 + (i % 2) * 600, { when: t + i * 0.13, q: 4 }); tone(i % 2 ? 210 : 160, 0.05, 'square', 0.04, { when: t + i * 0.13, lp: 900 }); } tone(70, 1.2, 'sawtooth', 0.06, { lp: 260, when: t, to: 110 }); },
  clunk() { tone(90, 0.25, 'square', 0.16, { lp: 600, to: 55 }); noise(0.18, 0.3, 'bandpass', 900, { q: 2 }); noise(0.5, 0.08, 'highpass', 4000); }, // conveyor shifts + steam hiss
  whoosh() { if (!aok()) return; const c = A.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain(); s.buffer = A.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.8); f.frequency.exponentialRampToValueAtTime(250, t + 1.8); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.22, t + 0.6); g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.9); s.connect(f); f.connect(g2); g2.connect(A.sfx); s.start(t); s.stop(t + 2); tone(220, 1.6, 'sine', 0.035, { when: t + 0.2, to: 180 }); }, // ghostly fog
  laugh() { return; },
  surfCrash(v, d) { if (!aok()) return false; surfCrash(A.ctx, anow() + 0.02 + (d || 0), A.sfx, A.noise, v || 1); xmSfxDuck(); return true; },
  womp(d) { if (!aok()) return false; wompWomp(A.ctx, anow() + 0.02 + (d || 0), A.sfx, 0.3); return true; },
  waveWhoosh(v) { if (!aok()) return false; waveWhoosh(A.ctx, anow() + 0.02, A.sfx, v || 0.55); return true; },
  growl(key, d) { if (!aok()) return false; voxPlay('maw', key === 'snarl' ? 'snarl' : 'growl', d || 0); return true; },
  glide() { if (!aok()) return false; mawGlide(A.ctx, anow() + 0.01, A.sfx); return true; },
  slap() { if (!aok()) return false; mawSlap(A.ctx, anow() + 0.01, A.sfx); return true; },
  bubbles() { if (!aok()) return false; mawBubbles(A.ctx, anow() + 0.01, A.sfx); return true; },
  weld() { if (!aok()) return false; weldCrackle(A.ctx, anow() + 0.01, A.sfx); return true; },
  stalk() { if (!aok()) return false; const t0 = anow() + 0.01; for (const [dt2, f] of [[0, 46.2], [0.2, 49], [0.34, 46.2], [0.46, 49], [0.55, 46.2]]) { tone(f, 0.12, 'sawtooth', 0.05, { when: t0 + dt2 }); tone(f * 2, 0.1, 'triangle', 0.03, { when: t0 + dt2 }); } return true; }, // v22: a low two-note pulse that speeds up as he surges (the tell)
  chomp(v) { if (!aok()) return false; gatorChomp(A.ctx, anow() + 0.01, A.sfx, A.noise, v || 1); xmSfxDuck(); return true; },
  clank(v) { if (!aok()) return false; metalClank(A.ctx, anow() + 0.01, A.sfx, A.noise, v || 1); xmSfxDuck(); return true; },
  mwaha(kind) { if (!aok()) return false; vampLaugh3(A.ctx, anow() + 0.02, A.sfx, kind || 'cackle'); return true; },
  ouch(q) { if (!aok()) return false; vampOuch(A.ctx, anow() + 0.01, A.sfx, q); return true; },
  bats() { if (!aok()) return; const t = anow(); for (let i = 0; i < 7; i++) tone(rand(3200, 5600), 0.06, 'sine', 0.05, { when: t + i * 0.07, to: rand(1800, 2600) }); noise(0.6, 0.12, 'bandpass', 900, { q: 3 }); }, // screeching bat swarm + wing flutter
  web() { noise(0.15, 0.25, 'bandpass', 600, { q: 3 }); tone(140, 0.12, 'sine', 0.12, { to: 90 }); },
  hurt() { if (!aok()) return; const c = A.ctx, t = anow(), o = c.createOscillator(), f = c.createBiquadFilter(), g2 = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(85, t + 0.28); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 3; g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(f); f.connect(g2); g2.connect(A.sfx); o.start(t); o.stop(t + 0.32); }, // vampire grunt when hit
  wave() { if (!aok()) return; const c = A.ctx, t = anow(), s = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain(); s.buffer = A.noise; s.loop = true; f.type = 'lowpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(1300, t + 0.45); f.frequency.exponentialRampToValueAtTime(220, t + 1.4); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.32, t + 0.4); g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); s.connect(f); f.connect(g2); g2.connect(A.sfx); s.start(t); s.stop(t + 1.6); }, // v16 surfer: wave whoosh
  ball() { if (!aok()) return; const t = anow(); tone(260, 0.16, 'triangle', 0.2, { when: t, to: 520 }); tone(330, 0.14, 'triangle', 0.14, { when: t + 0.95, to: 180 }); tone(240, 0.1, 'sine', 0.12, { when: t + 1.12, to: 140 }); }, // boing + bounce
  splash(v) { if (!aok()) return; const t = anow(), k = v || 1; noise(0.5, 0.32 * k, 'lowpass', 1400, { when: t }); tone(420, 0.16, 'sine', 0.14 * k, { when: t + 0.03, to: 160 }); tone(700, 0.08, 'sine', 0.06 * k, { when: t + 0.16, to: 1100 }); }, // v16 gator: tail splash / bloop
  miniDefeat(kind) { if (!aok()) return; const t = anow(); noise(0.9, 0.34, 'lowpass', kind === 'gator' ? 700 : 1600, { when: t + 0.05 }); tone(kind === 'gator' ? 90 : 160, 0.8, 'sine', 0.3, { when: t + 0.05, to: kind === 'gator' ? 40 : 70 }); for (let i = 0; i < 6; i++) tone(rand(300, 700), 0.08, 'sine', 0.05, { when: t + 0.5 + i * 0.12, to: rand(700, 1100) }); }, // splash-down + bubbles
  defeat() { // vampire's last cry: "NOOOO... AAARGH!" + bats bursting out + big thud
    if (!aok()) return;
    vampDefeatCry();
    setTimeout(() => { if (!aok()) return; sfx.bats(); tone(60, 0.9, 'sine', 0.5, { to: 28 }); noise(0.8, 0.3, 'lowpass', 500); }, 1400);
  },
};

// ---------------------------------------------------------------- music engine (procedural electro techno)
// One engine per AudioContext (live or offline). All drums are pre-rendered into small buffers once,
// synths use short-lived oscillators with a global voice cap, effects are shared nodes reused forever.
const TRACKS = [
  { name: 'TITLE', bpm: 128, root: 33, swing: 0, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', hat16: 'xxoxxxoxxxoxxxox', perc: '................',
    bass: 'rolling', bpat: '.x.x.x.x.x.x.x.x', acid: false, apat: 'x.xa.xx.xa.x.xxa', anotes: [0, 0, 12, 0, 3, 0, 7, 12, 0, 0, 12, 10, 0, 7, 3, 12],
    arp: 'xxxxxxxxxxxxxxxx', arpOrder: [0, 1, 2, 3, 2, 1, 4, 2], fm: [2, 1.6], pad: 'sus', padGate: null,
    lead: 'x..x..x.x.x.x...', leadDeg: [4, 3, 2, 3, 4, 5, 4, 2], leadV: 5, leadCut: 5200, kickType: 0, duck: 0.22,
    dly: 0.75, fb: 0.38, rev: 0.32, zap: 0.35, glitch: 0.15, drive: 0, alarm: [24, 27] },
  { name: 'TROPICAL TIDES', bpm: 120, root: 33, swing: 0, chords: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', hat16: 'x.oxx.ox x.oxx.ox'.replace(/ /g, ''), perc: '......x.......x.',
    bass: 'octave', bpat: 'xoxoxoxoxoxoxoxo', acid: false, apat: 'x..x..x.x..x..x.', anotes: [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 0, 3, 0, 7, 0],
    arp: 'x.xxx.xxx.xxx.xx', arpOrder: [0, 2, 1, 3, 2, 4], fm: [1, 2.2], pad: 'gate', padGate: 'x.x.xxx.x.x.xx.x',
    lead: 'x...x.x...x.x.x.', leadDeg: [3, 2, 1, 2, 3, 4], leadV: 3, leadCut: 3600, kickType: 0, duck: 0.3,
    dly: 0.75, fb: 0.32, rev: 0.4, zap: 0.15, glitch: 0.08, drive: 0, alarm: [24, 31] },
  { name: 'SEWER LAIR', bpm: 126, root: 38, swing: 0, chords: [[0, 3, 7], [3, 7, 10], [-2, 2, 5], [5, 8, 12]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..o...o...o...o.', hat16: 'xxxxxxxxxxxxxxxx', perc: '...x.......x....',
    bass: 'rolling', bpat: '.xxx.xxx.xxx.xxx', acid: false, apat: 'x.x.x.xax.x.x.xa', anotes: [0, 12, 0, 12, 0, 12, 0, 15, 0, 12, 0, 12, 0, 12, 7, 12],
    arp: 'x..x..x..x..x.x.', arpOrder: [0, 2, 4, 3, 1, 4, 2, 5], fm: [3, 1.2], pad: 'gate', padGate: 'x.xx.xx.x.xx.x.x',
    lead: 'x.xx.xx.x.xx.x.x', leadDeg: [4, 4, 3, 4, 5, 4, 3, 2], leadV: 5, leadCut: 4800, kickType: 0, duck: 0.18,
    dly: 0.75, fb: 0.5, rev: 0.55, zap: 0.25, glitch: 0.1, drive: 0, alarm: [26, 29] },
  { name: 'NEO METROPOLIS', bpm: 130, root: 40, swing: 0.14, chords: [[0, 3, 7], [0, 3, 7], [3, 7, 10], [5, 9, 12]],
    kick: 'x.....x...x.....', snare: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xx', hat16: 'xxoxxxoxxxoxxoxx', perc: '..x..x...x..x.x.',
    bass: 'sub', bpat: 'x.........x.....', acid: true, apat: 'x.xa.xxsx.ax.xsa', anotes: [0, 0, 12, 0, 3, 0, 0, 7, 0, 10, 12, 0, 3, 0, 7, 12],
    arp: 'xx.xx.xx.xx.xx.x', arpOrder: [0, 1, 2, 1, 3, 2], fm: [3.5, 2.5], pad: 'sus', padGate: null,
    lead: 'x..x...x..x.x...', leadDeg: [2, 4, 3, 1, 2], leadV: 3, leadCut: 3000, kickType: 1, duck: 0.35,
    dly: 0.5, fb: 0.35, rev: 0.3, zap: 0.3, glitch: 0.12, drive: 0.3, alarm: [24, 30] },
  { name: 'STORM PLANET', bpm: 136, root: 36, swing: 0, chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 2, 5]],
    kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: '..x...x...x...x.', hat16: 'x.xxx.xxx.xxx.xx', perc: '.x.x.x.x.x.x.x.x',
    bass: 'sub', bpat: 'x...x...x...x...', acid: true, apat: 'xxaxxsxaxxaxxsxa', anotes: [0, 0, 1, 0, 12, 0, 1, 0, 0, 0, 13, 0, 12, 7, 1, 0],
    arp: 'x.x.x.x.x.x.x.x.', arpOrder: [0, 1, 0, 2, 0, 3], fm: [1.41, 4], pad: 'sus', padGate: null,
    lead: 'x.x...x.x.x...x.', leadDeg: [1, 2, 1, 0, 3, 2], leadV: 3, leadCut: 2400, kickType: 2, duck: 0.3,
    dly: 0.375, fb: 0.3, rev: 0.35, zap: 0.2, glitch: 0.12, drive: 0.75, alarm: [24, 25] },
  { name: 'EVENT HORIZON', bpm: 145, root: 42, swing: 0, chords: [[0, 3, 7], [-5, -2, 2], [2, 5, 9], [-3, 0, 4]],
    kick: 'x...x...x...x...', snare: '....x..x....x...', hat: 'xxxxxxxxxxxxxxxx', hat16: 'xxxxxxxxxxxxxxxx', perc: '...x......x..x..',
    bass: 'rolling', bpat: '.x.x.x.x.x.x.x.x', acid: true, apat: 'xaxxsaxxxaxsxaxx', anotes: [0, 12, 0, 7, 0, 12, 3, 0, 0, 12, 0, 10, 0, 12, 7, 15],
    arp: 'xxxxxxxxxxxxxxxx', arpOrder: [0, 4, 1, 5, 2, 6, 3, 7], fm: [5.01, 3], pad: 'gate', padGate: 'xx.xx.x.xx.x.xx.',
    lead: 'x.x.xx.x..x.x.xx', leadDeg: [4, 6, 3, 5, 2, 4, 1], leadV: 3, leadCut: 4200, kickType: 3, duck: 0.25,
    dly: 0.375, fb: 0.42, rev: 0.3, zap: 0.5, glitch: 0.35, drive: 0.4, alarm: [24, 36] },
  // 6: dub techno from the deep: offbeat chord stabs drowned in echo, sonar pings, sub bass, glassy FM bells
  { name: 'DEEP SEA ABYSS', bpm: 122, root: 35, swing: 0, chords: [[0, 3, 7], [0, 3, 7], [-2, 2, 5], [-4, 0, 3]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', hat16: 'x.oxx.oxx.oxx.ox', perc: '.......x.......x', percType: 'sonar',
    bass: 'sub', bpat: 'x.....x...x.....', acid: false, apat: 'x...............', anotes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    arp: 'x..x..x..x..x...', arpOrder: [0, 2, 4, 2, 1, 3], fm: [3.5, 1.4], pad: 'gate', padGate: '..x...x...x..xx.',
    lead: 'x.......x...x...', leadDeg: [4, 3, 2, 1, 2, 3], leadV: 3, leadCut: 2200, kickType: 0, duck: 0.3,
    dly: 0.75, fb: 0.55, rev: 0.6, zap: 0.06, glitch: 0.05, drive: 0, alarm: [24, 27] },
  // 7: sparkling trance-techno: crystal FM bell arps, glass percussion, octave bass
  { name: 'CRYSTAL CAVERNS', bpm: 132, root: 40, swing: 0, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', hat16: 'xxoxxxoxxxoxxxox', perc: 'x..x..x...x..x..', percType: 'bell',
    bass: 'octave', bpat: 'xoxoxoxoxoxoxoxo', acid: false, apat: 'x...............', anotes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    arp: 'xxxxxxxxxxxxxxxx', arpOrder: [0, 1, 2, 3, 4, 3, 2, 1], fm: [7.0, 1.8], pad: 'sus', padGate: null,
    lead: 'x..x..x.x..x..x.', leadDeg: [4, 5, 6, 5, 4, 3], leadV: 5, leadCut: 6000, kickType: 1, duck: 0.25,
    dly: 0.375, fb: 0.45, rev: 0.55, zap: 0.2, glitch: 0.08, drive: 0, alarm: [28, 31] },
  // 8: industrial techno: distorted kick, tick-tock clockwork percussion, metallic clangs, gritty acid
  { name: 'CLOCKWORK FACTORY', bpm: 138, root: 37, swing: 0, chords: [[0, 3, 7], [0, 3, 7], [1, 5, 8], [-2, 2, 5]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', hat16: 'x.xxx.xxx.xxx.xx', perc: 'x..x..x..x..x.x.', tick: true,
    bass: 'rolling', bpat: '.xxx.xxx.xxx.xxx', acid: true, apat: 'x.xsx.axx.xsx.ax', anotes: [0, 0, 12, 0, 1, 0, 12, 0, 0, 0, 12, 13, 0, 7, 12, 0],
    arp: 'x.x.x.x.x.x.x.x.', arpOrder: [0, 1, 2, 1], fm: [1.41, 5], pad: 'gate', padGate: 'x..x..x..x..x.x.',
    lead: 'x...x.x.x...x.x.', leadDeg: [2, 3, 2, 1, 0, 1], leadV: 3, leadCut: 2600, kickType: 2, duck: 0.28,
    dly: 0.375, fb: 0.3, rev: 0.25, zap: 0.2, glitch: 0.2, drive: 0.7, alarm: [24, 25] },
  // 9: eerie minor techno: ghostly 'ooh' choir pad, swung hats, creeping acid, harmonic-minor turn
  { name: 'HAUNTED FOREST', bpm: 126, root: 37, swing: 0.1, chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [7, 11, 14]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', hat16: 'x.xxx.xxx.xxx.xx', perc: '...x......x.....',
    bass: 'sub', bpat: 'x...x...x...x...', acid: true, apat: 'x..sx.a.x..sx.a.', anotes: [0, 0, 12, 0, 3, 0, 7, 0, 0, 0, 12, 0, 8, 0, 7, 0],
    arp: 'x.xx.xx.x.xx.xx.', arpOrder: [0, 2, 1, 3, 2, 4], fm: [2.01, 3], pad: 'sus', padGate: null, choir: 'ooh',
    lead: 'x..x..x...x.x...', leadDeg: [4, 3, 2, 3, 1, 2], leadV: 3, leadCut: 2400, kickType: 0, duck: 0.3,
    dly: 0.5, fb: 0.48, rev: 0.5, zap: 0.1, glitch: 0.15, drive: 0.2, alarm: [25, 26] },
  // 10: FINAL BOSS - spooky techno: pipe organ toccata riff, creepy 'aah' choir, hard kick, evil vampire laughs
  { name: "VAMPIRE'S TOMB", bpm: 140, root: 38, swing: 0, chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [7, 11, 14]],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', hat16: 'xxxxxxxxxxxxxxxx', perc: '..x...x...x..x.x',
    bass: 'rolling', bpat: '.x.x.x.x.x.x.x.x', acid: true, apat: 'xaxsx.axxaxsx.ax', anotes: [0, 12, 0, 1, 0, 12, 0, 7, 0, 12, 0, 8, 0, 12, 7, 0],
    arp: 'x.xxx.xxx.xxx.xx', arpOrder: [0, 1, 2, 3, 2, 1], fm: [2, 2], pad: 'sus', padGate: 'x..x..x...x..x..', choir: 'aah', organ: true, laugh: true,
    organRiff: [19, 17, 19, null, null, null, 17, 15, 14, 12, 11, 12, null, null, null, null],
    lead: 'x..x..x...x..x..', leadDeg: [4, 3, 2, 3], leadV: 3, leadCut: 3000, kickType: 3, duck: 0.3,
    dly: 0.5, fb: 0.4, rev: 0.55, zap: 0.1, glitch: 0.2, drive: 0.3, alarm: [26, 27] },
];
// 56-bar arrangement, then loops from bar 4 (build). Each pass through the loop flips the lead variant.
const SECTIONS = [['intro', 4], ['build', 8], ['drop', 16], ['break', 8], ['build', 4], ['drop', 16]];
const SEC_BAR = []; SECTIONS.forEach(([n, len]) => { for (let i = 0; i < len; i++) SEC_BAR.push([n, i, len]); });
function secAt(bar) {
  const loopLen = SEC_BAR.length - 4;
  const b = bar < SEC_BAR.length ? bar : 4 + ((bar - 4) % loopLen);
  const pass = bar < 4 ? 0 : Math.floor((bar - 4) / loopLen);
  const s = SEC_BAR[b];
  return { name: s[0], i: s[1], len: s[2], pass, alt: (pass + (b >= 36 ? 1 : 0)) % 2 };
}
const DROP_BAR = 12;
// tiny DSP helpers for pre-rendering drum buffers
function mkBuf(c, secs, fn) {
  const sr = c.sampleRate, n = Math.max(1, (secs * sr) | 0), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
  fn(d, sr, n);
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
  if (pk > 0.98) { const k = 0.98 / pk; for (let i = 0; i < n; i++) d[i] *= k; }
  return b;
}
function biq(d, sr, type, f, q) { // in-place RBJ biquad
  const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), cs = Math.cos(w);
  let b0, b1, b2; const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
  if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) { const x = d[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
}
const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];
function metal(d, sr, mul, dec, hp) {
  const ph = METAL.map(() => Math.random());
  for (let i = 0; i < d.length; i++) {
    let s = 0;
    for (let k = 0; k < 6; k++) { ph[k] += METAL[k] * mul / sr; s += (ph[k] % 1) < 0.5 ? 1 : -1; }
    d[i] = (s / 6 * 0.8 + (Math.random() * 2 - 1) * 0.35);
  }
  biq(d, sr, 'hp', hp, 0.7); biq(d, sr, 'hp', hp, 0.7);
  for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] *= Math.exp(-t / dec) * Math.min(1, i / 20); }
}
function kickBuf(c, type) {
  // type 0 punchy club, 1 tight break kick, 2 industrial (distorted), 3 hard/gabber-ish
  const drive = [1.2, 1.6, 4.5, 3.2][type], tail = [0.42, 0.3, 0.38, 0.5][type], f0 = [190, 220, 160, 240][type], f1 = [46, 52, 42, 48][type];
  return mkBuf(c, 0.75, (d, sr, n) => {
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = f1 + (f0 - f1) * Math.exp(-t / 0.035);
      ph += f / sr;
      const body = Math.sin(2 * Math.PI * ph) * Math.exp(-t / 0.16);
      const sub = Math.sin(2 * Math.PI * ph) * 0.65 * Math.exp(-t / tail) * Math.min(1, t / 0.02);
      const click = (Math.random() * 2 - 1) * Math.exp(-t / 0.0025) * 0.5;
      d[i] = Math.tanh((body + sub + click) * drive) * Math.min(1, (n - i) / 400);
    }
    if (type === 2) for (let i = 0; i < n; i++) { const t = i / sr; d[i] += (Math.random() * 2 - 1) * 0.12 * Math.exp(-t / 0.06); }
  });
}
function snareBuf(c, rough) {
  return mkBuf(c, 0.4, (d, sr, n) => {
    const nz = new Float32Array(n); for (let i = 0; i < n; i++) nz[i] = Math.random() * 2 - 1;
    biq(nz, sr, 'hp', 1200, 0.7);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; ph += (185 + 60 * Math.exp(-t / 0.02)) / sr;
      d[i] = Math.sin(2 * Math.PI * ph) * 0.6 * Math.exp(-t / 0.05) + nz[i] * 0.8 * Math.exp(-t / (rough ? 0.12 : 0.09));
      if (rough) d[i] = Math.tanh(d[i] * 2.5);
    }
  });
}
function clapBuf(c) {
  return mkBuf(c, 0.45, (d, sr, n) => {
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let e = Math.exp(-t / 0.11) * 0.7;
      for (let k = 0; k < 3; k++) { const tk = t - k * 0.011; if (tk >= 0 && tk < 0.011) e = Math.max(e, Math.exp(-tk / 0.004)); }
      d[i] = (Math.random() * 2 - 1) * e;
    }
    biq(d, sr, 'bp', 1400, 1.1); biq(d, sr, 'hp', 600, 0.7);
  });
}
function crashBuf(c) {
  return mkBuf(c, 2.2, (d, sr, n) => {
    const m = new Float32Array(n); metal(m, sr, 2.4, 0.9, 5000);
    const nz = new Float32Array(n); for (let i = 0; i < n; i++) nz[i] = Math.random() * 2 - 1;
    biq(nz, sr, 'hp', 4000, 0.6);
    for (let i = 0; i < n; i++) { const t = i / sr; d[i] = m[i] * 0.6 + nz[i] * 0.6 * Math.exp(-t / 0.7) * Math.min(1, t / 0.004); }
  });
}
function irBuf(c, secs) { // stereo reverb impulse, darkened exponential noise
  const sr = c.sampleRate, n = (secs * sr) | 0, b = c.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    biq(d, sr, 'lp', 6500, 0.7); biq(d, sr, 'hp', 180, 0.7);
  }
  return b;
}
function makeMusic(c, out, fanOut) {
  const E = { c, voices: [], stats: { notes: 0, skipped: 0, fills: 0, risers: 0, uplifts: 0, zaps: 0, fanfares: 0 }, danger: false };
  const G = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const pan = (p, to) => { if (c.createStereoPanner) { const n = c.createStereoPanner(); n.pan.value = p; n.connect(to); return n; } return G(1, to); };
  // --- buses: everything -> pre -> (clean | bitcrush) -> gate (stutter) -> bus compressor -> out
  const glue = c.createDynamicsCompressor();
  glue.threshold.value = -10; glue.knee.value = 6; glue.ratio.value = 3; glue.attack.value = 0.01; glue.release.value = 0.12;
  glue.connect(out);
  E.gate = G(1, glue);
  E.clean = G(1, E.gate);
  E.crushAmt = G(0, E.gate);
  const crush = c.createWaveShaper(); const cv = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; cv[i] = Math.round(x * 7) / 7; }
  crush.curve = cv; crush.connect(E.crushAmt);
  E.pre = G(1); E.pre.connect(E.clean); E.pre.connect(crush);
  // sidechain duck: bass, synths and effect returns pump on every kick
  E.duck = G(1, E.pre);
  E.drums = G(0.95, E.pre);
  E.hats = pan(-0.22, E.drums); E.perc = pan(0.28, E.drums);
  E.bass = G(0.9, E.duck);
  const dshape = c.createWaveShaper(); const dc = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; dc[i] = Math.tanh(x * 4) / Math.tanh(4); }
  dshape.curve = dc; dshape.oversample = 'none';
  E.driveIn = G(0.6); E.driveIn.connect(dshape); E.driveOut = G(0.55, E.duck); dshape.connect(E.driveOut);
  E.synth = G(1); E.normXf = G(1, E.duck); E.synth.connect(E.normXf);
  E.dang = G(1); E.dangXf = G(0, E.duck); E.dang.connect(E.dangXf);
  E.fx = G(0.9, E.pre);
  // ping-pong delay (L -> R -> L ...), darkened feedback
  E.dSend = G(0.25); const dl = c.createDelay(2), dr = c.createDelay(2), fb1 = G(0.35), fb2 = G(0.35), dlp = c.createBiquadFilter();
  dlp.type = 'lowpass'; dlp.frequency.value = 3800;
  const merge = c.createChannelMerger(2), dRet = G(0.7, E.duck);
  E.dSend.connect(dlp); dlp.connect(dl); dl.connect(merge, 0, 0); dl.connect(fb1); fb1.connect(dr); dr.connect(merge, 0, 1); dr.connect(fb2); fb2.connect(dl);
  merge.connect(dRet); E.dl = dl; E.dr = dr; E.fb1 = fb1; E.fb2 = fb2;
  // convolution reverb
  E.rSend = G(0.3); const conv = c.createConvolver(); conv.buffer = irBuf(c, 1.9); E.rSend.connect(conv); conv.connect(G(0.6, E.duck));
  E.drumRev = G(0.12, E.rSend); E.drums.connect(E.drumRev);
  E.synth.connect(E.dSend); E.synth.connect(E.rSend); E.dang.connect(E.dSend);
  E.fx.connect(E.dSend); E.fx.connect(E.rSend);
  E.fan = G(1, fanOut || out); E.fanRev = G(0.5, E.rSend); E.fan.connect(E.fanRev);
  // noise + drum buffers (rendered once)
  const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  E.noise = nb;
  E.kicks = [0, 1, 2, 3].map((t) => kickBuf(c, t));
  E.snare = snareBuf(c, false); E.snareR = snareBuf(c, true); E.clap = clapBuf(c);
  E.hatC = mkBuf(c, 0.09, (d, sr) => metal(d, sr, 1.6, 0.022, 7500));
  E.hatO = mkBuf(c, 0.5, (d, sr) => metal(d, sr, 1.6, 0.16, 7000));
  E.ride = mkBuf(c, 1.3, (d, sr) => { metal(d, sr, 3.1, 0.5, 4500); for (let i = 0; i < d.length; i++) d[i] += Math.sin(i / sr * 2 * Math.PI * 3200) * 0.18 * Math.exp(-i / sr / 0.4); });
  E.crash = crashBuf(c);
  // pipe organ: one oscillator per note with a drawbar-style periodic wave, through a shared tremolo bus
  { const n = 10, re = new Float32Array(n), im = new Float32Array(n); [0, 1, 0.85, 0.55, 0.6, 0, 0.35, 0, 0.3, 0].forEach((v, i) => { im[i] = v; }); E.organWave = c.createPeriodicWave(re, im); }
  E.organBus = G(0.8, E.synth); const olfo = c.createOscillator(), olg = G(0.22, E.organBus.gain); olfo.frequency.value = 5.6; olfo.connect(olg); olfo.start(0);
  E.track = 0;
  E.setTrack = function (i, t) {
    const tr = TRACKS[i], spb = 60 / tr.bpm;
    E.track = i;
    E.dl.delayTime.setValueAtTime(spb * tr.dly, t); E.dr.delayTime.setValueAtTime(spb * tr.dly, t);
    E.fb1.gain.setValueAtTime(tr.fb, t); E.fb2.gain.setValueAtTime(tr.fb, t);
    E.rSend.gain.setValueAtTime(tr.rev, t);
  };
  E.setTrack(0, 0);
  return E;
}
// --- voice management: cap simultaneous oscillators (prio 0 = essential, 1 = normal, 2 = decoration)
const VCAP = [72, 44, 30];
function vAlloc(E, t, end, n, prio) {
  const v = E.voices;
  for (let i = v.length - 1; i >= 0; i--) if (v[i] < t) { v[i] = v[v.length - 1]; v.pop(); }
  if (v.length + n > VCAP[prio]) { E.stats.skipped++; return false; }
  for (let i = 0; i < n; i++) v.push(end);
  E.stats.notes++;
  return true;
}
function smp(E, buf, t, v, dest, rate) {
  const s = E.c.createBufferSource(); s.buffer = buf; if (rate) s.playbackRate.value = rate;
  const g = E.c.createGain(); g.gain.value = v; s.connect(g); g.connect(dest); s.start(t);
}
// detuned supersaw stack through one resonant filter + one amp envelope
function supersaw(E, notes, t, d, o) {
  const n = o.n || 5, c = E.c;
  if (!vAlloc(E, t, t + d + (o.rel || 0.1), notes.length * n, o.prio == null ? 1 : o.prio)) return;
  const fl = c.createBiquadFilter(), g = c.createGain();
  fl.type = 'lowpass'; fl.Q.value = o.q || 1.5;
  const c0 = o.cut || 3000, c1 = o.cutEnd || c0 * 0.4, att = o.att || 0.01, rel = o.rel || 0.1, v = (o.v || 0.1) / Math.sqrt(notes.length * n);
  fl.frequency.setValueAtTime(o.cutStart || c0, t);
  if (o.cutStart) fl.frequency.exponentialRampToValueAtTime(c0, t + (o.cutAtt || 0.05));
  fl.frequency.exponentialRampToValueAtTime(Math.max(150, c1), t + d + rel);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + att);
  g.gain.setValueAtTime(v, t + Math.max(att, d)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + rel);
  fl.connect(g); g.connect(o.dest || E.synth);
  const spread = o.det || 18;
  for (const m of notes) {
    const f = mf(m);
    for (let k = 0; k < n; k++) {
      const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f, t);
      os.detune.value = n === 1 ? 0 : (k / (n - 1) - 0.5) * 2 * spread;
      if (o.glideTo) os.frequency.exponentialRampToValueAtTime(mf(o.glideTo), t + d);
      os.connect(fl); os.start(t); os.stop(t + d + rel + 0.02);
    }
  }
}
// 2-operator FM pluck / bell
function fmPluck(E, m, t, d, ratio, index, v, dest, prio) {
  if (!vAlloc(E, t, t + d, 2, prio == null ? 1 : prio)) return;
  const c = E.c, f = mf(m), car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
  car.frequency.value = f; mod.frequency.value = f * ratio;
  mg.gain.setValueAtTime(f * index, t); mg.gain.exponentialRampToValueAtTime(f * 0.05 + 1, t + d * 0.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(dest || E.synth);
  car.start(t); mod.start(t); car.stop(t + d + 0.02); mod.stop(t + d + 0.02);
}
// 303-style acid: saw -> resonant lowpass with accent-driven envelope, optional slide from previous note
function acid(E, m, t, d, accent, slideFrom, drive) {
  if (!vAlloc(E, t, t + d + 0.05, 1, 0)) return;
  const c = E.c, os = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
  os.type = 'sawtooth';
  if (slideFrom != null) { os.frequency.setValueAtTime(mf(slideFrom), t); os.frequency.exponentialRampToValueAtTime(mf(m), t + 0.06); } else os.frequency.setValueAtTime(mf(m), t);
  fl.type = 'lowpass'; fl.Q.value = accent ? 17 : 11;
  const peak = accent ? 3200 : 1500;
  fl.frequency.setValueAtTime(peak, t); fl.frequency.exponentialRampToValueAtTime(accent ? 260 : 200, t + d + (accent ? 0.12 : 0.04));
  const v = accent ? 0.2 : 0.13;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004);
  g.gain.setValueAtTime(v, t + d * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.04);
  os.connect(fl); fl.connect(g); g.connect(drive ? E.driveIn : E.bass);
  os.start(t); os.stop(t + d + 0.06);
}
function bassNote(E, m, t, d, type, v, cut) {
  if (!vAlloc(E, t, t + d, type === 'sub' ? 1 : 2, 0)) return;
  const c = E.c, g = c.createGain(), fl = c.createBiquadFilter();
  fl.type = 'lowpass'; fl.Q.value = 2; fl.frequency.setValueAtTime(cut, t); fl.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005);
  g.gain.setValueAtTime(v, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  fl.connect(g); g.connect(E.bass);
  const o1 = c.createOscillator(); o1.type = type === 'sub' ? 'sine' : 'sawtooth'; o1.frequency.value = mf(m); o1.connect(fl); o1.start(t); o1.stop(t + d + 0.02);
  if (type !== 'sub') { const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.value = mf(m) * 0.5; o2.detune.value = 6; o2.connect(fl); o2.start(t); o2.stop(t + d + 0.02); }
}
function laser(E, t, v) {
  if (!vAlloc(E, t, t + 0.2, 1, 2)) return;
  E.stats.zaps++;
  const c = E.c, os = c.createOscillator(), g = c.createGain();
  os.type = 'square'; const f0 = 1800 + Math.random() * 2400;
  os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(90, t + 0.17);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  os.connect(g); g.connect(E.fx); os.start(t); os.stop(t + 0.2);
}
// white-noise uplifter (band-pass sweep up + swell) ending at tEnd
function uplifter(E, t0, tEnd, v) {
  const c = E.c, d = Math.max(0.3, tEnd - t0);
  E.stats.uplifts++;
  const s = c.createBufferSource(); s.buffer = E.noise; s.loop = true;
  const fl = c.createBiquadFilter(), g = c.createGain();
  fl.type = 'bandpass'; fl.Q.value = 1.8;
  fl.frequency.setValueAtTime(350, t0); fl.frequency.exponentialRampToValueAtTime(6500, tEnd); // v24: was 9500 (hissy top)
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v || 0.3, tEnd - 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tEnd + 0.08);
  s.connect(fl); fl.connect(g); g.connect(E.fx); s.start(t0); s.stop(tEnd + 0.1);
  return d;
}
// pipe organ chord/notes (one oscillator per note, drawbar wave), sustained with a soft click
function organ(E, notes, t, d, v, prio) {
  if (!vAlloc(E, t, t + d + 0.1, notes.length, prio == null ? 1 : prio)) return;
  const c = E.c, g = c.createGain(), vv = v / Math.sqrt(notes.length);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vv, t + 0.012); g.gain.setValueAtTime(vv, t + Math.max(0.015, d)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.09);
  g.connect(E.organBus);
  for (const m of notes) { const os = c.createOscillator(); os.setPeriodicWave(E.organWave); os.frequency.value = mf(m); os.connect(g); os.start(t); os.stop(t + d + 0.12); }
}
// formant choir: two detuned saws per note through three vowel band-passes, slow swell + vibrato
const VOWELS = { aah: [[800, 1], [1150, 0.5], [2900, 0.22]], ooh: [[350, 1], [620, 0.45], [2400, 0.08]] };
function choir(E, notes, t, d, v, vowel, dest) {
  if (!vAlloc(E, t, t + d + 0.6, notes.length * 2 + 1, 1)) return;
  const c = E.c, out = c.createGain(), mix = c.createGain(), att = Math.min(0.6, d * 0.4), vv = v / Math.sqrt(notes.length);
  out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vv, t + att); out.gain.setValueAtTime(vv, t + Math.max(att, d)); out.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.55);
  out.connect(dest || E.synth);
  for (const [f, gv] of VOWELS[vowel] || VOWELS.aah) { const bp = c.createBiquadFilter(), bg = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 7; bg.gain.value = gv * 2.2; mix.connect(bp); bp.connect(bg); bg.connect(out); }
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 14; lfo.connect(lg); lfo.start(t); lfo.stop(t + d + 0.6);
  for (const m of notes) for (let k = 0; k < 2; k++) { const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mf(m); os.detune.value = k ? 9 : -9; lg.connect(os.detune); os.connect(mix); os.start(t); os.stop(t + d + 0.6); }
}
// ---- v14 boss voices: a small formant "vocal" synth (original, no samples). A glottal buzz (two detuned saws +
// a sub) and breath noise go through four band-pass formants whose frequencies glide between vowels, so it can say
// "MWAH-HA-HA-HA", "OUCH!" and "NOOOO-AARGH". Each voice is described as keyframes [time, value] on the pitch,
// vowel, loudness and breath, plus short "ch" consonant bursts.
const VF = {
  a: [[730, 1], [1090, 0.5], [2440, 0.28], [3400, 0.1]], o: [[540, 1], [840, 0.45], [2410, 0.16], [3300, 0.06]],
  u: [[320, 1], [800, 0.32], [2240, 0.1], [3300, 0.04]], e: [[530, 1], [1840, 0.5], [2480, 0.28], [3500, 0.1]],
  i: [[290, 1], [2250, 0.42], [3010, 0.25], [3700, 0.1]], m: [[260, 1], [1000, 0.07], [2300, 0.03], [3300, 0.01]],
  n: [[290, 1], [1500, 0.08], [2500, 0.04], [3300, 0.01]], r: [[480, 1], [1300, 0.5], [1650, 0.35], [3200, 0.08]],
};
const VQ = [7, 9, 13, 16];
function kfp(p, t, arr, exp) { // keyframes -> AudioParam
  p.setValueAtTime(arr[0][1], t + arr[0][0]);
  for (let i = 1; i < arr.length; i++) { const [dt, v] = arr[i]; if (exp && v > 0 && arr[i - 1][1] > 0) p.exponentialRampToValueAtTime(v, t + dt); else p.linearRampToValueAtTime(v, t + dt); }
}
function formantVoice(c, t, dest, o, noiseBuf) {
  if (A.vox && dest === A.sfx) dest = A.vox; // v28: boss voices get their own VOICE slider
  const end = t + o.dur + 0.05, fs = o.fs || 1, mk = (type) => { const x = c.createOscillator(); x.type = type; return x; };
  const s1 = mk('sawtooth'), s2 = mk('sawtooth'), sub = mk('sine'), src = c.createGain(), amp = c.createGain(), out = c.createGain(), lp = c.createBiquadFilter();
  for (const [x, k] of [[s1, 1], [s2, 1.004], [sub, 0.5]]) kfp(x.frequency, t, o.f0.map(([d, f]) => [d, f * k]), true);
  s2.detune.value = 8; src.gain.value = 0.5; out.gain.value = o.v;
  const sg = c.createGain(); sg.gain.value = 0.55; const vg0 = c.createGain(); kfp(vg0.gain, t, o.voi || [[0, 1]]); s1.connect(vg0); s2.connect(sg); sg.connect(vg0); vg0.connect(src); // voicing (0 = whispered wheeze)
  const vib = mk('sine'), vg = c.createGain(); vib.frequency.value = o.vib ? o.vib[0] : 5.5; vib.connect(vg); vg.connect(s1.detune); vg.connect(s2.detune);
  kfp(vg.gain, t, o.vibD || [[0, o.vib ? o.vib[1] : 20]]);
  const wob = mk('sine'), wg = c.createGain(); wob.frequency.value = 1.7; wg.gain.value = 9; wob.connect(wg); wg.connect(s1.detune); // slow drift (less robotic)
  let nz = null; const br = c.createGain();
  if (noiseBuf) { nz = c.createBufferSource(); nz.buffer = noiseBuf; nz.loop = true; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 400; const blp = c.createBiquadFilter(); blp.type = 'lowpass'; blp.frequency.value = 3200; nz.connect(hp); hp.connect(blp); blp.connect(br); br.connect(src); kfp(br.gain, t, (o.br || [[0, 0.05]]).map(([a, b]) => [a, b * 0.55])); /* v24 de-hiss: breath lowpassed + quieter */ }
  // the formant bank: each band glides through the vowel keyframes
  for (let k = 0; k < 4; k++) {
    const bp = c.createBiquadFilter(), bg = c.createGain(); bp.type = 'bandpass'; bp.Q.value = VQ[k];
    kfp(bp.frequency, t, o.vow.map(([d, v]) => [d, VF[v][k][0] * fs])); kfp(bg.gain, t, o.vow.map(([d, v]) => [d, VF[v][k][1] * 3.2]));
    src.connect(bp); bp.connect(bg); bg.connect(amp);
  }
  const sgain = c.createGain(), sv = c.createGain(); sgain.gain.value = o.sub || 0.12; kfp(sv.gain, t, o.voi || [[0, 1]]); sub.connect(sgain); sgain.connect(sv); sv.connect(amp); // chest
  kfp(amp.gain, t, o.amp);
  let rz = null; const rg = c.createGain(); rg.gain.value = 1; amp.connect(rg);
  if (o.rasp) { rz = mk('triangle'); rz.frequency.value = o.raspHz || 46; const rd = c.createGain(); kfp(rd.gain, t, o.rasp.map(([d, v]) => [d, v * 0.55])); rz.connect(rd); rd.connect(rg.gain); } // raspy growl (fast AM)
  lp.type = 'lowpass'; lp.frequency.value = o.lp || 5200; lp.Q.value = 0.5; rg.connect(lp); lp.connect(out); out.connect(dest);
  if (o.echo) { const d = c.createDelay(1), fb = c.createGain(), el = c.createBiquadFilter(), es = c.createGain(); d.delayTime.value = o.echo[0]; fb.gain.value = o.echo[1]; el.type = 'lowpass'; el.frequency.value = 1800; es.gain.value = o.echo[2]; out.connect(es); es.connect(d); d.connect(el); el.connect(fb); fb.connect(d); el.connect(dest); }
  for (const [d0, dd, lv, f] of o.ch || []) { // "ch" / "h" consonant bursts
    if (!noiseBuf) break; const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); n.buffer = noiseBuf; nf.type = 'bandpass'; nf.frequency.value = f || 3800; nf.Q.value = 1.4;
    ng.gain.setValueAtTime(0.0001, t + d0); ng.gain.exponentialRampToValueAtTime(lv * o.v, t + d0 + 0.012); ng.gain.exponentialRampToValueAtTime(0.0001, t + d0 + dd);
    n.connect(nf); nf.connect(ng); ng.connect(dest); n.start(t + d0, Math.random() * 0.4); n.stop(t + d0 + dd + 0.02);
  }
  for (const x of [s1, s2, sub, vib, wob].concat(rz ? [rz] : [])) { x.start(t); x.stop(end); }
  if (nz) { nz.start(t, Math.random() * 0.5); nz.stop(end); }
  return o.dur;
}
// "MWAH-HA-HA-HA-HAAA": syllable onsets/lengths are shared with the background vampire's jaw animation
const LAUGH_SYL = [[0, 0.42, 1.0], [0.52, 0.17, 1.24], [0.73, 0.17, 1.19], [0.94, 0.17, 1.12], [1.15, 0.19, 1.05], [1.4, 0.62, 0.95]], LAUGH_DUR = 2.15;
function laughSpec(base, v) {
  base = base || 108; const f0 = [], vow = [], amp = [[0, 0]], br = [[0, 0]], ch = [];
  LAUGH_SYL.forEach(([o, d, p], i) => {
    const f = base * p;
    f0.push([o, f * 1.1], [o + d * 0.3, f * 1.04], [o + d, f * (i === 5 ? 0.62 : 0.84)]);
    if (i === 0) { vow.push([0, 'm'], [0.06, 'm'], [0.11, 'u'], [0.19, 'a'], [d, 'a']); amp.push([0.02, 0.55], [0.07, 0.45], [0.16, 1], [d * 0.75, 0.85], [d, 0]); }
    else { vow.push([o, 'a'], [o + d, i === 5 ? 'o' : 'a']); ch.push([o - 0.035, 0.07, 0.35, 1500]); amp.push([o, 0], [o + 0.03, 1], [o + d * (i === 5 ? 0.5 : 0.55), i === 5 ? 0.85 : 0.75], [o + d, 0]); }
    br.push([o, 0.25], [o + 0.04, 0.04], [o + d, 0.02]);
  });
  return { dur: LAUGH_DUR, f0, vow, amp, br, ch, v: v || 0.5, vib: [6.2, 0], vibD: [[0, 12], [1.4, 18], [2.0, 70]], echo: [0.21, 0.32, 0.28], sub: 0.18, fs: 0.92 };
}
// v15: three theatrical laughs built from syllable tables (shared with the background vampire's jaw):
//   [onset, length, pitch start, pitch peak, pitch end, loudness, vowels, h-burst, rasp, breath, voicing, vibrato cents]
// smug  = closed-mouth "mm-hm-hm" chuckle, "heh-heh", contented "hehhh" sigh (idle)
// cackle = quiet rising "heh-heh-heh-heh" build-up, a sharp gasp, a swooping "MWAH", accelerating then slowing "HA"s with
//          a wandering pitch contour, a huge raspy "HAAAAA" swoop down, a delighted wheeze and a sigh (bat swarms, top-outs)
// gloat = low "hoo-hoo-hoo", descending "HA-HA-HAAAA", a pleased "mmmm" hum (after HE'S FURIOUS!)
const LAUGHS = {
  smug: { dur: 1.8, syl: [
    [0, 0.16, 0.95, 1.0, 0.9, 0.42, 'm', 0, 0.1, 0.05, 1, 10], [0.22, 0.12, 1.0, 1.06, 0.92, 0.5, 'm', 0.12, 0.12, 0.05, 1, 10], [0.4, 0.12, 1.02, 1.1, 0.93, 0.55, 'm', 0.12, 0.15, 0.05, 1, 12],
    [0.6, 0.14, 1.1, 1.2, 1.0, 0.78, 'e', 0.3, 0.25, 0.08, 1, 14], [0.82, 0.17, 1.16, 1.28, 0.98, 0.88, 'ea', 0.32, 0.3, 0.08, 1, 18],
    [1.1, 0.6, 1.05, 1.1, 0.78, 0.42, 'eu', 0.4, 0.05, 0.75, 0.35, 30]] },
  cackle: { dur: 5.0, syl: [
    [0, 0.11, 0.85, 0.9, 0.8, 0.34, 'e', 0.2, 0.1, 0.1, 1, 8], [0.2, 0.11, 0.92, 0.98, 0.86, 0.44, 'e', 0.22, 0.12, 0.1, 1, 8], [0.38, 0.11, 1.0, 1.06, 0.93, 0.54, 'e', 0.25, 0.15, 0.1, 1, 10], [0.54, 0.11, 1.08, 1.16, 1.0, 0.64, 'e', 0.28, 0.2, 0.1, 1, 12],
    [0.7, 0.24, 1.3, 1.4, 1.5, 0.32, 'i', 0, 0, 1, 0.05, 0],                                     // sharp gasp (inhale)
    [1.0, 0.5, 1.0, 1.58, 1.25, 1.0, 'mua', 0, 0.45, 0.15, 1, 30],                               // "MWAH" with a big swoop up
    [1.58, 0.2, 1.62, 1.72, 1.32, 0.95, 'a', 0.4, 0.4, 0.2, 1, 25], [1.82, 0.17, 1.52, 1.62, 1.28, 0.9, 'a', 0.38, 0.4, 0.2, 1, 25],
    [2.02, 0.15, 1.72, 1.84, 1.42, 1.0, 'a', 0.4, 0.45, 0.2, 1, 30], [2.2, 0.14, 1.48, 1.58, 1.25, 0.86, 'a', 0.36, 0.4, 0.2, 1, 25],
    [2.37, 0.14, 1.66, 1.78, 1.36, 0.96, 'a', 0.4, 0.45, 0.2, 1, 30], [2.55, 0.16, 1.44, 1.52, 1.2, 0.86, 'a', 0.36, 0.4, 0.22, 1, 30],
    [2.77, 0.19, 1.56, 1.66, 1.26, 0.9, 'ao', 0.38, 0.45, 0.22, 1, 35], [3.03, 0.23, 1.36, 1.44, 1.1, 0.82, 'a', 0.36, 0.45, 0.25, 1, 40],
    [3.33, 0.74, 1.6, 1.9, 0.72, 1.0, 'ao', 0.45, 0.6, 0.25, 1, 85],                              // the huge raspy "HAAAAA" swooping down
    [4.12, 0.34, 1.6, 1.7, 1.5, 0.42, 'i', 0, 0, 1, 0.08, 0],                                     // delighted wheeze
    [4.5, 0.46, 0.85, 0.9, 0.6, 0.34, 'au', 0.2, 0.1, 0.6, 0.45, 25]] },                          // ...and a sigh
  gloat: { dur: 2.8, syl: [
    [0, 0.2, 0.8, 0.88, 0.74, 0.7, 'o', 0.25, 0.25, 0.1, 1, 15], [0.28, 0.18, 0.84, 0.92, 0.76, 0.75, 'o', 0.25, 0.25, 0.1, 1, 15], [0.52, 0.18, 0.88, 0.96, 0.78, 0.8, 'ou', 0.25, 0.3, 0.1, 1, 18],
    [0.82, 0.2, 1.36, 1.46, 1.2, 1.0, 'a', 0.4, 0.4, 0.15, 1, 25], [1.1, 0.2, 1.24, 1.32, 1.08, 0.95, 'a', 0.38, 0.4, 0.15, 1, 25],
    [1.38, 0.62, 1.18, 1.3, 0.68, 1.0, 'ao', 0.4, 0.5, 0.2, 1, 70],
    [2.1, 0.55, 0.85, 0.95, 0.8, 0.5, 'm', 0, 0.05, 0.05, 1, 30]] },
};
function laughSpec2(kind, base, v) {
  const L = LAUGHS[kind] || LAUGHS.cackle; base = base || 104;
  const f0 = [[0, base * L.syl[0][2]]], vow = [], amp = [[0, 0]], br = [[0, 0.05]], ch = [], voi = [[0, 1]], rasp = [[0, 0]], vibD = [[0, 10]];
  for (const [o, d, p0, pk, p1, a, vs, h, r, b, vo, vb] of L.syl) {
    f0.push([o, base * p0], [o + d * 0.28, base * pk], [o + d, base * p1]);
    const n = vs.length, sp = n > 2 ? Math.min(d, 0.16) : d * 0.7; for (let k = 0; k < n; k++) vow.push([o + (n === 1 ? 0 : k / (n - 1)) * sp, vs[k]]); vow.push([o + d, vs[n - 1]]);
    amp.push([o, 0], [o + Math.min(0.03, d * 0.2), a], [o + d * (d > 0.4 ? 0.7 : 0.58), a * 0.85], [o + d, 0]);
    br.push([o, b + h * 0.6], [o + 0.04, b], [o + d, b]); voi.push([o, vo], [o + d, vo]); rasp.push([o, r], [o + d, r * 0.8]); vibD.push([o, vb], [o + d, vb]);
    if (h > 0) ch.push([Math.max(0, o - 0.03), 0.06, h, 1500]);
  }
  vow.sort((x, y) => x[0] - y[0]);
  return { dur: L.dur, f0, vow, amp, br, ch, voi, rasp, raspHz: 46, v: v || 0.5, vib: [6.4, 0], vibD, echo: [0.21, 0.3, 0.26], sub: 0.18, fs: 0.92 };
}
// jaw openness for the background vampire at time lt into laugh `kind` (closed "m"s, half-open "e"/"i", wide "a"/"o")
function laughJaw(kind, lt) {
  const L = LAUGHS[kind] || LAUGHS.cackle;
  for (const [o, d, , , , a, vs] of L.syl) if (lt >= o && lt < o + d) { const n = vs.length, sp = n > 2 ? Math.min(d, 0.16) : d * 0.7, c = vs[n > 1 ? Math.min(n - 1, Math.round((lt - o) / sp * (n - 1))) : 0]; return Math.sin(Math.PI * (lt - o) / d) * Math.min(1, a * 1.1) * (c === 'm' ? 0.12 : c === 'e' || c === 'i' ? 0.55 : 1); }
  return 0;
}
const LAUGH_V = { smug: 1.35, cackle: 1.0, gloat: 1.15 }; // matched loudness
function vampLaugh3(c, t, dest, kind) { const key = kind === 'cackle' || kind === 'gloat' ? 'laugh' : 'chuckle'; creepPlay(key); return voxDur('vamp', key); }
// cartoony "OUCH!" at each quarter of the boss's health: q = 1 (75%), 2 (50%), 3 (25%), each sillier + higher
function ouchSpec(q, v) {
  const fs = 1.1 + q * 0.06;
  if (q === 1) return { dur: 0.5, fs, v: v || 0.55, vib: [7, 25],
    f0: [[0, 190], [0.07, 290], [0.3, 165], [0.42, 150]], vow: [[0, 'a'], [0.1, 'a'], [0.3, 'u'], [0.42, 'u']],
    amp: [[0, 0], [0.02, 1], [0.24, 0.8], [0.33, 0], [0.5, 0]], br: [[0, 0.3], [0.04, 0.03]], ch: [[0.31, 0.13, 0.55, 3600]] };
  if (q === 2) return { dur: 0.82, fs, v: v || 0.55, vib: [8, 35],
    f0: [[0, 240], [0.05, 340], [0.17, 230], [0.27, 280], [0.36, 420], [0.6, 210], [0.72, 190]], vow: [[0, 'a'], [0.08, 'a'], [0.17, 'u'], [0.26, 'a'], [0.38, 'a'], [0.58, 'u'], [0.72, 'u']],
    amp: [[0, 0], [0.02, 0.9], [0.15, 0.6], [0.19, 0], [0.27, 0], [0.3, 1], [0.54, 0.85], [0.62, 0], [0.82, 0]], br: [[0, 0.3], [0.04, 0.03], [0.27, 0.3], [0.31, 0.03]], ch: [[0.6, 0.15, 0.6, 3700]] };
  return { dur: 1.25, fs, v: v || 0.55, vib: [9, 45], // "OW-OW-OUCHIEEE!"
    f0: [[0, 300], [0.05, 390], [0.15, 300], [0.19, 340], [0.24, 450], [0.34, 330], [0.4, 380], [0.48, 560], [0.6, 470], [0.7, 300], [0.86, 520], [1.1, 680], [1.2, 640]],
    vow: [[0, 'a'], [0.07, 'a'], [0.15, 'u'], [0.19, 'a'], [0.27, 'a'], [0.34, 'u'], [0.4, 'a'], [0.55, 'a'], [0.7, 'u'], [0.86, 'i'], [1.2, 'i']],
    amp: [[0, 0], [0.02, 0.85], [0.13, 0.5], [0.16, 0], [0.19, 0], [0.21, 0.9], [0.31, 0.5], [0.34, 0], [0.4, 0], [0.42, 1], [0.64, 0.85], [0.71, 0], [0.86, 0], [0.88, 0.8], [1.12, 0.6], [1.22, 0]],
    br: [[0, 0.3], [0.04, 0.03], [0.19, 0.3], [0.22, 0.03], [0.4, 0.3], [0.43, 0.03]], ch: [[0.71, 0.14, 0.6, 3800]] };
}
// the vampire's last cry: "NOOOOOOO..." sliding down with a growing wobble, then a strangled "AAARGH!" and a gasp
function defeatSpec(v) {
  return { dur: 3.4, v: v || 0.55, fs: 0.95, vib: [5.5, 0], vibD: [[0, 20], [1.0, 40], [2.0, 120], [2.2, 30], [3.0, 60]], echo: [0.27, 0.38, 0.35], sub: 0.2,
    f0: [[0, 250], [0.15, 270], [0.5, 290], [1.4, 180], [2.05, 85], [2.15, 380], [2.3, 430], [2.8, 200], [3.05, 120]],
    vow: [[0, 'n'], [0.12, 'n'], [0.22, 'o'], [1.2, 'o'], [2.0, 'u'], [2.12, 'a'], [2.6, 'a'], [2.85, 'r'], [3.05, 'r']],
    amp: [[0, 0], [0.05, 0.6], [0.2, 1], [1.5, 0.9], [2.0, 0.35], [2.1, 0.1], [2.16, 1], [2.7, 0.9], [3.0, 0.2], [3.1, 0], [3.4, 0]],
    br: [[0, 0.05], [2.1, 0.08], [2.2, 0.35], [2.9, 0.25], [3.05, 0.1]], ch: [[3.12, 0.28, 0.35, 1400]] };
}
function vampLaugh2() { creepPlay('laugh'); return voxDur('vamp', 'laugh'); }
function vampOuch() { return 0.4; }
function vampDefeatCry() { creepPlay('shriek', true); return voxDur('vamp', 'shriek'); }
// ---- v16 mid-bosses: a tiny phoneme sequencer on top of formantVoice, so the surfer and the gator can say their lines.
// Each line is a list of tokens [phoneme, length, pitch start, pitch end, loudness, pitch peak] (pitch relative to the
// speaker's base). Vowels/sonorants glide through the formant bank, plosives are a closure + burst, fricatives are noise
// bursts, 'h' is a whispered onset. Accents come from vowel choices and melody: the surfer drawls long fronted "uu"s with
// a rising-then-falling surfer lilt; the gator has a big deep raspy voice, broad "ai" diphthongs and an Aussie rising lilt.
Object.assign(VF, {
  ae: [[680, 1], [1720, 0.5], [2410, 0.25], [3400, 0.08]], uh: [[620, 1], [1200, 0.5], [2550, 0.2], [3400, 0.06]],
  er: [[490, 1], [1350, 0.45], [1690, 0.3], [3300, 0.06]], ih: [[400, 1], [1920, 0.45], [2560, 0.25], [3500, 0.08]],
  aw: [[580, 1], [860, 0.5], [2400, 0.15], [3300, 0.05]], uu: [[330, 1], [1500, 0.35], [2300, 0.12], [3300, 0.04]],
  w: [[300, 1], [620, 0.25], [2200, 0.05], [3300, 0.01]], l: [[360, 1], [1300, 0.2], [2700, 0.1], [3300, 0.03]],
});
const PH_PLO = { b: [900, 0.22], d: [3400, 0.28], g: [1900, 0.3], p: [900, 0.45], t: [4000, 0.5], k: [2000, 0.5], j: [2300, 0.4] };
const PH_FRI = { s: [6000, 0.34], sh: [2800, 0.36], f: [5000, 0.2], th: [4600, 0.16], z: [5500, 0.22], v: [4000, 0.14], zh: [2400, 0.2] };
const PH_SON = { m: 0.5, n: 0.5, l: 0.6, r: 0.65, w: 0.6, y: 0.55 };
VF.y = [[300, 1], [2000, 0.42], [2700, 0.18], [3400, 0.05]];
function phraseSpec(P, v) {
  const base = P.base, B0 = P.br || 0.05, f0 = [], vow = [], amp = [[0, 0]], br = [[0, B0]], ch = [], voi = [[0, 1]];
  let t = 0.02; const toks = P.toks;
  for (let i = 0; i < toks.length; i++) {
    const [ph, d, p0 = 1, p1 = p0, a = 1, pk] = toks[i];
    f0.push([t, base * p0]); if (pk) f0.push([t + d * 0.4, base * pk]); f0.push([t + d, base * p1]);
    if (PH_PLO[ph]) { amp.push([t + Math.min(0.012, d * 0.3), 0], [t + d, 0]); ch.push([t + d * 0.6, 0.05, PH_PLO[ph][1], PH_PLO[ph][0]]); }
    else if (PH_FRI[ph]) { const [f, lv] = PH_FRI[ph]; amp.push([t + 0.012, 0], [t + d, 0]); for (let k = 0; k < d - 0.01; k += 0.06) ch.push([t + k, Math.min(0.09, d - k + 0.02), lv * (k ? 0.8 : 1), f]); }
    else if (ph === '_') amp.push([t + Math.min(0.015, d * 0.3), 0], [t + d, 0]);
    else if (ph === 'h') { // whispered onset shaped like the next vowel
      const nx = toks[i + 1] && VF[toks[i + 1][0]] ? toks[i + 1][0] : 'a'; vow.push([t, nx]);
      amp.push([t + 0.01, 0.5 * a], [t + d, 0.5 * a]); voi.push([t, 1], [t + 0.008, 0], [t + d - 0.008, 0], [t + d, 1]); br.push([t, B0], [t + 0.01, 0.95], [t + d, 0.6], [t + d + 0.03, B0]);
    } else { const vv = VF[ph] ? ph : 'a', av = (PH_SON[ph] || 1) * a; vow.push([t + Math.min(0.035, d * 0.35), vv], [t + d, vv]); amp.push([t + Math.min(0.025, d * 0.3), av], [t + d - Math.min(0.02, d * 0.2), av * 0.9]); }
    t += d;
  }
  amp.push([t + 0.04, 0]);
  if (!vow.length) vow.push([0, 'a']); vow.sort((x, y) => x[0] - y[0]); vow.unshift([0, vow[0][1]]);
  br.sort((x, y) => x[0] - y[0]);
  const o = { dur: t + 0.12, f0, vow, amp, br, ch, voi, v: v || P.v || 0.5, vib: [P.vibHz || 5.5, 0], vibD: [[0, P.vib || 14], [t, P.vibEnd || P.vib || 14]], sub: P.sub || 0.14, fs: P.fs || 1, lp: P.lp, echo: P.echo };
  if (P.rasp) { o.rasp = [[0, P.rasp], [t, P.rasp]]; o.raspHz = P.raspHz || 46; }
  return o;
}
// jaw openness for a spoken/laughed line at time lt (loudness x how open the current vowel is)
const JAW_OPEN = { a: 1, ae: 1, aw: 0.95, o: 0.8, uh: 0.7, e: 0.6, er: 0.5, ih: 0.45, i: 0.4, r: 0.45, l: 0.4, u: 0.35, uu: 0.35, w: 0.25, n: 0.2, m: 0.08 };
function specJaw(o, lt) {
  if (!o || lt < 0 || lt > o.dur) return 0;
  const A = o.amp; let a = 0; for (let i = 1; i < A.length; i++) if (lt <= A[i][0]) { const [t0, v0] = A[i - 1], [t1, v1] = A[i]; a = t1 > t0 ? v0 + (v1 - v0) * (lt - t0) / (t1 - t0) : v1; break; }
  let vw = 'a'; for (const [tv, vv] of o.vow) { if (tv > lt) break; vw = vv; }
  return Math.max(0, Math.min(1, a * 1.1)) * (JAW_OPEN[vw] == null ? 0.6 : JAW_OPEN[vw]);
}
// the two mid-boss voices. Surfer: ~130 Hz, breathy, slow drawl. Gator: ~80 Hz, bigger vocal tract (fs < 1), gravelly.
const SURF_V = { base: 132, fs: 1.04, br: 0.09, vib: 12, vibHz: 4.8, sub: 0.12, echo: [0.16, 0.22, 0.2] };
const GATOR_V = { base: 80, fs: 0.86, br: 0.06, vib: 16, vibHz: 5.2, sub: 0.22, rasp: 0.32, raspHz: 38, lp: 4200, echo: [0.24, 0.26, 0.24] };
const DUDE = [['d', 0.05, 1.05], ['uu', 0.62, 1.0, 0.84, 1, 1.32], ['d', 0.06, 0.84]];
const GNARLY = [['n', 0.08, 1.1], ['a', 0.34, 1.12, 1.0, 1, 1.28], ['r', 0.12, 1.0], ['l', 0.06, 1.05], ['i', 0.34, 1.18, 0.95, 0.9, 1.3]];
const BRO = [['b', 0.04, 1.1], ['r', 0.06, 1.15], ['o', 0.3, 1.2, 1.02, 1, 1.42], ['uu', 0.16, 1.0, 0.92, 0.7]];
const HEHS = (n, p) => { const r = []; for (let i = 0; i < n; i++) r.push(['h', 0.06, p + i * 0.06], ['e', 0.12, p + i * 0.06 + 0.08, p + i * 0.06 - 0.04, 0.8 - i * 0.05], ['_', 0.08, p]); return r; };
const GDAY = [['g', 0.05, 1.0], ['uh', 0.05, 1.0, 1.0, 0.6], ['d', 0.04, 1.0], ['a', 0.22, 1.0, 1.15, 1], ['i', 0.26, 1.15, 1.38, 0.9]];
const MATE = [['m', 0.08, 1.2], ['a', 0.18, 1.22, 1.12, 1], ['i', 0.14, 1.12, 1.3, 0.85], ['t', 0.07, 1.3]];
const CRIKEY = [['k', 0.06, 1.3], ['r', 0.07, 1.32], ['a', 0.2, 1.35, 1.25, 1, 1.5], ['i', 0.08, 1.25], ['k', 0.06, 1.1], ['i', 0.34, 1.05, 1.32, 0.95, 0.98]];
const STREWTH = [['s', 0.14, 1.2], ['t', 0.03, 1.2], ['r', 0.07, 1.25], ['u', 0.38, 1.3, 0.95, 1, 1.42], ['th', 0.16, 0.95]];
const FAIRDINKUM = [['f', 0.1, 1.0], ['e', 0.22, 1.05, 1.0, 1, 1.15], ['er', 0.12, 1.0], ['_', 0.04], ['d', 0.04, 1.1], ['ih', 0.1, 1.15], ['n', 0.06, 1.1], ['k', 0.06, 1.05], ['uh', 0.08, 1.0], ['m', 0.08, 0.95], ['_', 0.05]];
const TASTY = [['t', 0.05, 1.2], ['a', 0.16, 1.25, 1.32, 1], ['i', 0.1, 1.32], ['s', 0.12, 1.25], ['t', 0.04, 1.3], ['i', 0.34, 1.38, 1.1, 0.95, 1.55]];
const ME = [['m', 0.06, 1.3], ['i', 0.12, 1.35, 1.3, 0.9]];
const HURS = (n, p) => { const r = []; for (let i = 0; i < n; i++) { const last = i === n - 1; r.push(['h', 0.07, p], ['er', last ? 0.46 : 0.17, p + 0.08 - i * 0.03, last ? p - 0.3 : p - 0.05, 1 - i * 0.05]); if (!last) r.push(['_', 0.07, p]); } return r; };
const BOSS_LINES = {
  surfer: {
    intro: { t: [...DUDE, ['_', 0.18], ['s', 0.1, 1.1], ['er', 0.26, 1.15, 1.25, 1], ['f', 0.08, 1.2], ['s', 0.08, 1.2], ['uh', 0.16, 1.25, 1.45, 1], ['p', 0.06, 1.4]], text: "DUUUDE! SURF'S UP!" },
    chill: { t: [...HEHS(3, 1.0), ['_', 0.06], ['h', 0.08, 0.95], ['uh', 0.32, 0.98, 0.82, 0.6], ['_', 0.14], ...DUDE], text: 'HEH HEH... DUUUDE.' },
    stoked: { t: [['w', 0.08, 1.0], ['o', 0.36, 1.05, 1.25, 1, 1.6], ['h', 0.05, 1.4], ['o', 0.14, 1.45, 1.3, 0.9], ['h', 0.05, 1.35], ['o', 0.22, 1.4, 1.1, 0.85], ['_', 0.14], ...GNARLY], text: 'WHOA-HO-HO! GNARLY!' },
    loose: { t: [['h', 0.06, 1.1], ['ae', 0.26, 1.15, 1.05, 1, 1.3], ['n', 0.12, 1.05], ['_', 0.04], ['l', 0.07, 1.05], ['uu', 0.3, 1.1, 1.0, 1, 1.25], ['s', 0.14, 1.0], ['_', 0.06], ...BRO, ['_', 0.1], ...HEHS(2, 1.05)], text: 'HANG LOOSE, BRO! HEH HEH' },
    ouch1: { t: [['w', 0.07, 1.3], ['o', 0.34, 1.4, 1.15, 1, 1.75], ['_', 0.1], ...GNARLY.map((x) => [x[0], x[1], (x[2] || 1) * 1.08, (x[3] || x[2] || 1) * 1.08, x[4], x[5] ? x[5] * 1.1 : 0]), ['_', 0.08], ...DUDE.map((x) => [x[0], x[1] * 0.75, (x[2] || 1) * 1.12, (x[3] || x[2] || 1) * 1.12, x[4], x[5] ? x[5] * 1.12 : 0])], text: 'WHOA! GNARLY, DUDE!' },
    ouch2: { t: [['n', 0.09, 1.2], ['a', 0.78, 1.25, 1.05, 1, 1.6], ['r', 0.14, 1.05], ['l', 0.06, 1.1], ['i', 0.36, 1.25, 1.0, 0.9, 1.4], ['_', 0.22], ...BRO.map((x) => [x[0], x[1], (x[2] || 1) * 1.2, (x[3] || x[2] || 1) * 1.2, x[4], x[5] ? x[5] * 1.25 : 0])], text: 'GNAAARLY... BRO!' },
    ouch3: { t: [['t', 0.04, 1.4], ['o', 0.14, 1.45, 1.4], ['d', 0.03, 1.4], ['uh', 0.07, 1.35], ['l', 0.05, 1.3], ['i', 0.12, 1.3, 1.25], ['_', 0.05], ...GNARLY.map((x) => [x[0], x[1] * 0.9, (x[2] || 1) * 1.3, (x[3] || x[2] || 1) * 1.3, x[4], x[5] ? x[5] * 1.3 : 0]), ['_', 0.06], ['w', 0.06, 1.5], ['a', 0.16, 1.6, 1.7, 1], ['i', 0.1, 1.7], ['p', 0.05, 1.6], ['a', 0.3, 1.75, 1.4, 1, 2.0], ['uu', 0.12, 1.4], ['t', 0.06, 1.3]], text: 'TOTALLY GNARLY WIPEOUT!' },
    defeat: { t: [['w', 0.07, 1.4], ['a', 0.16, 1.5, 1.6, 1], ['i', 0.1, 1.6], ['p', 0.05, 1.5], ['a', 0.22, 1.6, 1.3, 1, 1.85], ['uu', 0.1, 1.3], ['t', 0.06, 1.2], ['_', 0.3], ['g', 0.04, 0.95], ['l', 0.06, 0.95], ['uh', 0.16, 0.95, 0.85, 0.8], ['b', 0.05, 0.85], ['_', 0.18], ['g', 0.04, 0.85], ['l', 0.06, 0.85], ['uh', 0.2, 0.85, 0.7, 0.65], ['b', 0.05, 0.7]], text: 'WIPEOUT! GLUB... GLUB...' },
  },
  gator: {
    intro: { t: [...GDAY, ['_', 0.08], ...MATE], text: "G'DAY, MATE!" },
    chuckle: { t: HURS(3, 1.05), text: 'HUR HUR HURRR' },
    crikey: { t: [['h', 0.05, 1.3], ['a', 0.13, 1.35, 1.2, 0.9], ['h', 0.05, 1.3], ['a', 0.13, 1.3, 1.15, 0.9], ['h', 0.06, 1.25], ['a', 0.36, 1.35, 0.95, 1, 1.6], ['_', 0.14], ...CRIKEY], text: 'HA-HA-HAAA! CRIKEY!' },
    gday: { t: [...GDAY, ['_', 0.06], ...MATE, ['_', 0.14], ...HURS(2, 1.0)], text: "G'DAY, MATE! HUR HUR" },
    // v21 chase: chewing bits off your boat, then breaking a tooth on something hard each quarter (same original voice)
    tasty: { t: [['h', 0.05, 1.1], ['a', 0.14, 1.15, 1.05, 0.8], ['_', 0.08], ...TASTY], text: 'HA! TASTY!' },
    tasty2: { t: [['m', 0.34, 1.0, 1.25, 0.8, 1.3], ['_', 0.1], ...TASTY, ['_', 0.06], ...MATE], text: 'MMM, TASTY, MATE!' },
    ouch1: { t: [...CRIKEY.map((x) => [x[0], x[1], (x[2] || 1) * 1.15, (x[3] || x[2] || 1) * 1.15, x[4], x[5] ? x[5] * 1.2 : 0]), ['_', 0.08], ...ME, ['t', 0.04, 1.45], ['u', 0.38, 1.55, 1.2, 1, 1.75], ['th', 0.14, 1.2]], text: 'CRIKEY, ME TOOTH!' },
    ouch2: { t: [...STREWTH.map((x) => [x[0], x[1], (x[2] || 1) * 1.15, (x[3] || x[2] || 1) * 1.15, x[4], x[5] ? x[5] * 1.2 : 0]), ['_', 0.1], ...ME, ['f', 0.08, 1.4], ['ae', 0.32, 1.45, 1.25, 1, 1.62], ['n', 0.12, 1.25], ['g', 0.04, 1.2]], text: 'STREWTH! ME FANG!' },
    ouch3: { t: [['o', 0.16, 1.5, 1.6, 1], ['i', 0.14, 1.6, 1.4, 0.9], ['_', 0.08], ...ME, ['t', 0.03, 1.45], ['sh', 0.08, 1.45], ['o', 0.18, 1.5, 1.4, 1, 1.65], ['m', 0.06, 1.35], ['p', 0.04, 1.3], ['er', 0.14, 1.3, 1.25], ['z', 0.1, 1.2], ['_', 0.06], ...MATE.map((x) => [x[0], x[1], (x[2] || 1) * 1.25, (x[3] || x[2] || 1) * 1.3, x[4], x[5] ? x[5] * 1.3 : 0])], text: 'OI! ME CHOMPERS, MATE!' },
    defeat: { t: [...STREWTH.map((x) => [x[0], x[1] * 1.2, (x[2] || 1) * 1.1, (x[3] || x[2] || 1) * 0.95, x[4], x[5] || 0]), ['_', 0.28], ['n', 0.07, 1.0], ['o', 0.22, 1.0, 0.9, 0.85], ['_', 0.05], ['t', 0.04, 0.95], ['i', 0.3, 0.95, 0.85, 0.85], ['th', 0.14, 0.85], ['_', 0.3], ['a', 0.14, 0.9], ['i', 0.06, 0.88], ['g', 0.04, 0.88], ['ih', 0.1, 0.88], ['v', 0.06, 0.85], ['uh', 0.14, 0.85, 0.8, 0.8], ['p', 0.06, 0.8], ['_', 0.08], ['m', 0.08, 0.82], ['a', 0.2, 0.82, 0.74, 0.75], ['i', 0.26, 0.74, 0.56, 0.6], ['t', 0.08, 0.55]], text: 'STREWTH... NO TEETH... I GIVE UP, MATE!' },
  },
  // v36: Solaris's lines are pre-rendered. The formant synth no longer speaks for him.
  solaris: {
    a1: { text: 'Patience, friend. Even castles were built one stone at a time.' },
    a2: { text: 'A steady hand beats a hurried one. Mostly.' },
    a3: { text: 'Mind the gap between the plan and the drop.' },
    a4: { text: 'Courage is just kindness that refused to sit down.' },
    a5: { text: 'If the stack looks grim, find the line you have not seen.' },
    a6: { text: 'Tea would help. We are fresh out. Carry on.' },
    a7: { text: 'You cannot stack worry. It does not fit the grid.' },
    a8: { text: 'Four in a line. That is the trick, and also not.' },
    a9: { text: 'I once charged a dragon. It was a goose. Still counts.' },
    a10: { text: 'Rest is not retreat. Even knights oil their hinges.' },
    a11: { text: 'The moat is only water with opinions.' },
    a12: { text: 'Be gentle with yourself. The blocks will not.' },
    a13: { text: 'One good match is worth three panicked spins.' },
    a14: { text: 'I lost my helmet once. A better thought was under it.' },
    a15: { text: 'Sunset, torches, and you. Not a bad little kingdom.' },
    a16: { text: 'If you must rush, rush toward the obvious line.' },
    a17: { text: 'A banner is just a brave rectangle. You have several.' },
    a18: { text: 'Nearly there, friend. Nearly comes with a kettle.' },
  },
  maw: {
    intro: { text: 'GRRRRAAAH!' },
    rumble: { text: 'GRRRR...' },
    snarl: { text: 'HRRRRNN!' },
    deep: { text: 'GROOOOWL' },
    ouch1: { text: 'GRR-AAH!' },
    ouch2: { text: 'HRRRK!' },
    ouch3: { text: 'GRAAAH!' },
    defeat: { text: 'GLUB... GRRR...' },
  },
};
const SOL_ORDER = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'a11', 'a12', 'a13', 'a14', 'a15', 'a16', 'a17', 'a18'];
const BOSS_VOX = { surfer: SURF_V, gator: GATOR_V };
const LINE_V = { surfer: 0.62, gator: 0.6 };
const SPEC_CACHE = {};
function bossLineSpec(kind, key) {
  if (kind === 'solaris' || kind === 'maw') return null;
  const line = BOSS_LINES[kind] && BOSS_LINES[kind][key];
  if (!line || !line.t) return null; // v60 dropped the spoken lines; callers fall back to the recorded sounds
  const k = kind + ':' + key;
  return SPEC_CACHE[k] || (SPEC_CACHE[k] = phraseSpec(Object.assign({ toks: line.t.map((x) => x.filter((y, i) => i < 5 || y)) }, BOSS_VOX[kind]), LINE_V[kind]));
}
function bossSay(c, t, dest, kind, key) { const who = kind === 'solaris' ? 'sol' : kind; const clip = bossClip(who, key); return clip ? voxPlay(who, clip) : 0; }
// v21 gator chase: a woody CHOMP (jaw snap + crunchy splinter crackle + thump) and a metallic CLANK with a tooth pinging
// off (inharmonic struck-metal partials). Original synthesis.
function gatorChomp(c, t, dest, nb, v) {
  v = v || 1; const o = c.createOscillator(), g0 = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.04);
  g0.gain.setValueAtTime(0.0001, t); g0.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.004); g0.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); o.connect(g0); g0.connect(dest); o.start(t); o.stop(t + 0.08);
  const th = c.createOscillator(), g1 = c.createGain(); th.frequency.setValueAtTime(130, t); th.frequency.exponentialRampToValueAtTime(45, t + 0.22); g1.gain.setValueAtTime(0.0001, t); g1.gain.exponentialRampToValueAtTime(0.4 * v, t + 0.01); g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); th.connect(g1); g1.connect(dest); th.start(t); th.stop(t + 0.3);
  for (let i = 0; i < 9; i++) { const tt = t + 0.01 + i * 0.022 + Math.random() * 0.015, n = c.createBufferSource(), bp = c.createBiquadFilter(), g2 = c.createGain(); n.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = 1400 + Math.random() * 2600; bp.Q.value = 3;
    g2.gain.setValueAtTime(0.0001, tt); g2.gain.exponentialRampToValueAtTime((0.3 - i * 0.025) * v, tt + 0.003); g2.gain.exponentialRampToValueAtTime(0.0001, tt + 0.03 + Math.random() * 0.03); n.connect(bp); bp.connect(g2); g2.connect(dest); n.start(tt, Math.random() * 0.5); n.stop(tt + 0.08); }
  return t + 0.3;
}
function metalClank(c, t, dest, nb, v) {
  v = v || 1; for (const [f, a, d] of [[523, 0.22, 0.7], [1271, 0.16, 0.5], [1987, 0.12, 0.35], [2731, 0.09, 0.25], [3511, 0.06, 0.18]]) {
    const o = c.createOscillator(), g0 = c.createGain(); o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.01); g0.gain.setValueAtTime(0.0001, t); g0.gain.exponentialRampToValueAtTime(a * v, t + 0.002); g0.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g0); g0.connect(dest); o.start(t); o.stop(t + d + 0.02); }
  const n = c.createBufferSource(), hp = c.createBiquadFilter(), g1 = c.createGain(); n.buffer = nb; hp.type = 'highpass'; hp.frequency.value = 3000; g1.gain.setValueAtTime(0.3 * v, t); g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); n.connect(hp); hp.connect(g1); g1.connect(dest); n.start(t); n.stop(t + 0.06);
  for (let i = 0; i < 3; i++) { const tt = t + 0.18 + i * (0.16 - i * 0.04), o = c.createOscillator(), g2 = c.createGain(); o.frequency.setValueAtTime(3100 + i * 150, tt); g2.gain.setValueAtTime(0.0001, tt); g2.gain.exponentialRampToValueAtTime(0.07 * v * (1 - i * 0.25), tt + 0.002); g2.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07); o.connect(g2); g2.connect(dest); o.start(tt); o.stop(tt + 0.09); } // the tooth pings away
  return t + 0.75;
}
// v18: a big wave crashing (rumble + white-water hiss + low thump), original synthesis
function surfCrash(c, t, dest, nb, v) {
  v = v || 1; const n = c.createBufferSource(), lp = c.createBiquadFilter(), g1 = c.createGain(); n.buffer = nb; n.loop = true;
  lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(250, t); lp.frequency.exponentialRampToValueAtTime(3800, t + 0.28); lp.frequency.exponentialRampToValueAtTime(500, t + 1.6);
  g1.gain.setValueAtTime(0.0001, t); g1.gain.exponentialRampToValueAtTime(0.42 * v, t + 0.22); g1.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
  n.connect(lp); lp.connect(g1); g1.connect(dest); n.start(t, Math.random() * 0.4); n.stop(t + 1.75);
  const h = c.createBufferSource(), hp = c.createBiquadFilter(), g2 = c.createGain(); h.buffer = nb; h.loop = true; hp.type = 'highpass'; hp.frequency.value = 3500;
  g2.gain.setValueAtTime(0.0001, t + 0.2); g2.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.3); g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  h.connect(hp); hp.connect(g2); g2.connect(dest); h.start(t + 0.2, Math.random() * 0.4); h.stop(t + 1.25);
  const o = c.createOscillator(), g3 = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(85, t + 0.2); o.frequency.exponentialRampToValueAtTime(38, t + 0.75);
  g3.gain.setValueAtTime(0.0001, t + 0.2); g3.gain.exponentialRampToValueAtTime(0.38 * v, t + 0.23); g3.gain.exponentialRampToValueAtTime(0.0001, t + 0.8); o.connect(g3); g3.connect(dest); o.start(t + 0.2); o.stop(t + 0.85);
  return t + 1.75;
}
// v41: louder wave (+8 dB vs v40) with mid body so a phone speaker can carry it. Sines only, cut off at 1.6 kHz.
function waveWhoosh(c, t, dest, v) {
  v = v || 0.55;
  const dur = 5.6;
  const bus = c.createGain(); bus.gain.value = 1;
  const clip = c.createWaveShaper(), n = 1024, curve = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curve[i] = Math.tanh(x * 1.15) * 0.8; }
  clip.curve = curve; bus.connect(clip); clip.connect(dest);
  const layer = (f0, f1, amp, lpHz) => {
    const o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sine'; o2.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o2.frequency.setValueAtTime(f0 * 1.01, t); o2.frequency.exponentialRampToValueAtTime(f1 * 0.99, t + dur);
    lp.type = 'lowpass'; lp.frequency.value = lpHz; lp.Q.value = 0.7;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(amp * v, t + 0.9);
    g.gain.setValueAtTime(amp * v * 0.85, t + 3.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(bus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  };
  layer(78, 46, 0.9, 320);
  layer(42, 30, 0.5, 180);
  layer(260, 160, 0.55, 1400);
  layer(480, 310, 0.32, 1600);
  const roll = c.createOscillator(), rg = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), lp = c.createBiquadFilter();
  roll.type = 'sine'; roll.frequency.setValueAtTime(180, t); roll.frequency.exponentialRampToValueAtTime(96, t + dur);
  lfo.frequency.value = 0.7; lg.gain.value = 0.08 * v;
  rg.gain.setValueAtTime(0.0001, t); rg.gain.exponentialRampToValueAtTime(0.36 * v, t + 1.0); rg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  lfo.connect(lg); lg.connect(rg.gain);
  lp.type = 'lowpass'; lp.frequency.value = 700;
  roll.connect(lp); lp.connect(rg); rg.connect(bus);
  roll.start(t); lfo.start(t); roll.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  return t + dur;
}
// v18: sad-trombone "womp womp (womp wommmp)": four falling notes from a brassy saw pair through a wah filter,
// the last one long with a wobbly vibrato. Original synthesis (a generic chromatic fall, no samples).
function wompWomp(c, t, dest, v) {
  v = v || 0.3; const base = 233.08, notes = [[0, 0.36, 0], [0.44, 0.36, -1], [0.88, 0.36, -2], [1.32, 1.55, -3]];
  for (const [o, d, st] of notes) {
    const t0 = t + o, f = base * Math.pow(2, st / 12), last = d > 1, a = c.createOscillator(), b = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    a.type = 'sawtooth'; b.type = 'sawtooth'; a.frequency.setValueAtTime(f * 1.01, t0); a.frequency.exponentialRampToValueAtTime(f * (last ? 0.94 : 0.985), t0 + d); b.frequency.setValueAtTime(f * 0.996, t0); b.frequency.exponentialRampToValueAtTime(f * (last ? 0.935 : 0.98), t0 + d);
    lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(350, t0); lp.frequency.exponentialRampToValueAtTime(1900, t0 + 0.09); lp.frequency.exponentialRampToValueAtTime(700, t0 + Math.min(d, 0.35));
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.04); g.gain.setValueAtTime(v * 0.85, t0 + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    if (last) { // the wobble: vibrato on pitch + a wah on the filter
      const l = c.createOscillator(), lg = c.createGain(), l2 = c.createGain(); l.frequency.setValueAtTime(5.2, t0); l.frequency.linearRampToValueAtTime(6.5, t0 + d); lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(f * 0.025, t0 + 0.35); l2.gain.setValueAtTime(0, t0); l2.gain.linearRampToValueAtTime(500, t0 + 0.35);
      l.connect(lg); lg.connect(a.frequency); lg.connect(b.frequency); l.connect(l2); l2.connect(lp.frequency); l.start(t0); l.stop(t0 + d + 0.05);
      lp.frequency.setValueAtTime(900, t0 + 0.36);
    }
    a.connect(lp); b.connect(lp); lp.connect(g); g.connect(dest); a.start(t0); b.start(t0); a.stop(t0 + d + 0.05); b.stop(t0 + d + 0.05);
  }
  return t + 1.32 + 1.55;
}
// procedural evil vampire laugh: "MWAH-HA-HA-HA-HA" - a deep voice (saw + sub) through vowel formants,
// per-syllable pitch + amplitude envelopes, breathy 'h' noise at each syllable, wobbly vibrato
function vampLaugh(c, t, dest, base, v, noiseBuf) {
  base = base || 98; v = v || 0.5;
  const syl = [[0, 0.34, 1.0], [0.42, 0.15, 1.22], [0.62, 0.15, 1.17], [0.82, 0.15, 1.1], [1.02, 0.17, 1.02], [1.25, 0.3, 0.9]];
  const end = t + 1.65, os = c.createOscillator(), sub = c.createOscillator(), mix = c.createGain(), amp = c.createGain(), lp = c.createBiquadFilter();
  os.type = 'sawtooth'; sub.type = 'square'; lp.type = 'lowpass'; lp.Q.value = 1;
  amp.gain.setValueAtTime(0.0001, t);
  lp.frequency.setValueAtTime(350, t); lp.frequency.exponentialRampToValueAtTime(4200, t + 0.12);
  for (const [o, d, p] of syl) {
    const st = t + o, f = base * p;
    os.frequency.setValueAtTime(f * 1.06, st); os.frequency.exponentialRampToValueAtTime(f * 0.86, st + d);
    sub.frequency.setValueAtTime(f * 0.53, st); sub.frequency.exponentialRampToValueAtTime(f * 0.43, st + d);
    amp.gain.setValueAtTime(0.0001, st); amp.gain.exponentialRampToValueAtTime(v, st + 0.025); amp.gain.setValueAtTime(v * 0.8, st + d * 0.6); amp.gain.exponentialRampToValueAtTime(0.0001, st + d);
    if (noiseBuf && o > 0) { const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); n.buffer = noiseBuf; nf.type = 'bandpass'; nf.frequency.value = 1700; nf.Q.value = 1.2; ng.gain.setValueAtTime(v * 0.5, st - 0.03); ng.gain.exponentialRampToValueAtTime(0.0001, st + 0.05); n.connect(nf); nf.connect(ng); ng.connect(dest); n.start(st - 0.03, Math.random() * 0.5); n.stop(st + 0.06); }
  }
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 7.5; lg.gain.value = 35; lfo.connect(lg); lg.connect(os.detune);
  const sg = c.createGain(); sg.gain.value = 0.35; sub.connect(sg); sg.connect(mix); os.connect(mix);
  for (const [f, gv] of [[750, 1], [1180, 0.6], [2600, 0.25]]) { const bp = c.createBiquadFilter(), bg = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 5; bg.gain.value = gv * 2.4; mix.connect(bp); bp.connect(bg); bg.connect(lp); }
  lp.connect(amp); amp.connect(dest);
  os.start(t); sub.start(t); lfo.start(t); os.stop(end); sub.stop(end); lfo.stop(end);
  return 1.65;
}
// pitch riser (detuned saws gliding up an octave or two)
function riser(E, root, t0, tEnd) {
  E.stats.risers++;
  supersaw(E, [root + 24], t0, tEnd - t0, { n: 3, det: 30, v: 0.07, att: tEnd - t0 - 0.02, cut: 6000, cutStart: 400, cutAtt: tEnd - t0, rel: 0.05, glideTo: root + 48, dest: E.fx, prio: 2 });
}
// schedule one 16th step of track ti at time t
function chordAt(tr, bar) { return tr.chords[bar % tr.chords.length]; }
function chordTone(tr, bar, deg, base) { const ch = chordAt(tr, bar); const o = Math.floor(deg / 3); return tr.root + base + ch[((deg % 3) + 3) % 3] + o * 12; }
function musicStep(E, ti, step, t) {
  const tr = TRACKS[ti], spb = 60 / tr.bpm / 4, s = step % 16, bar = Math.floor(step / 16), beat = s >> 2;
  const sec = secAt(bar), nm = sec.name, drop = nm === 'drop', build = nm === 'build', brk = nm === 'break', intro = nm === 'intro';
  const lastBar = sec.i === sec.len - 1, nextIsDrop = (build && lastBar) || (bar === DROP_BAR - 1);
  const sw = (s & 1) ? spb * tr.swing : 0, ts = t + sw;
  const ch = chordAt(tr, bar), r = tr.root;
  const fill16 = bar % 16 === 15, fill8 = bar % 8 === 7;
  const inFill = (fill16 && s >= 8) || (fill8 && s >= 12);
  // ---- drums
  const kickOn = !brk && !(nextIsDrop && s >= 12) && !(intro && ti === 0 && bar < 2);
  if (kickOn && tr.kick[s] === 'x') {
    smp(E, E.kicks[tr.kickType], t, 0.95, E.drums);
    const dk = E.duck.gain; dk.setTargetAtTime(tr.duck, t, 0.004); dk.setTargetAtTime(1, t + 0.03, 60 / tr.bpm * 0.17);
  }
  if (brk && s === 0 && sec.i % 2 === 0) smp(E, E.kicks[tr.kickType], t, 0.35, E.drumRev); // distant boom
  if (!intro || sec.i >= 2) {
    if (!brk && tr.snare[s] === 'x') { smp(E, tr.drive > 0.5 ? E.snareR : E.snare, ts, 0.5, E.drums); if (ti !== 3) smp(E, E.clap, ts + 0.004, 0.42, E.drums); }
    if (ti === 3 && !brk && (s === 7 || s === 10) && bar % 2) smp(E, E.snare, ts, 0.16, E.drums); // ghost notes (breakbeat)
  }
  // snare roll building into drops
  if (nextIsDrop && (build || bar === DROP_BAR - 1)) {
    const dens = s < 8 ? (s % 2 === 0) : true;
    if (dens) smp(E, E.snare, ts, 0.12 + 0.3 * s / 16, E.drums);
  } else if (build && sec.i === sec.len - 2 && s % 4 === 0) smp(E, E.snare, ts, 0.2, E.drums);
  const hp = drop ? tr.hat16 : tr.hat, hv = drop ? 1 : (brk ? 0.5 : 0.8);
  if (!(brk && sec.i < 4)) {
    const hc = hp[s];
    if (hc === 'x') smp(E, E.hatC, ts, (s % 4 === 2 ? 0.34 : 0.2) * hv, E.hats);
    else if (hc === 'o') smp(E, E.hatO, ts, 0.26 * hv, E.hats);
  }
  if (drop && s % 4 === 0) smp(E, E.ride, t, 0.17, E.perc);
  if ((drop || build) && tr.perc[s] === 'x' && tr.percType) {
    if (tr.percType === 'sonar') fmPluck(E, r + 60 + (bar % 2 ? 7 : 0), ts, 0.6, 1, 0.4, 0.07, E.fx, 2); // sonar ping into the echoes
    else fmPluck(E, r + 48 + [0, 7, 12, 3][(step >> 1) % 4], ts, 0.4, 7.0, 2.6, 0.05, E.perc, 2); // glassy crystal bell
  } else if ((drop || build) && tr.perc[s] === 'x') {
    if (tr.drive > 0.5) fmPluck(E, r + 36, ts, 0.16, 1.41, 9, 0.09, E.perc, 2); // metallic clang
    else if (ti === 5) fmPluck(E, r + 36 + ((step * 7) % 24), ts, 0.07, 5.01, 6, 0.06, E.perc, 2); // glitch bleep
    else fmPluck(E, r + 24 + (s % 3) * 5, ts, 0.12, 1, 2.5, 0.12, E.perc, 2); // tom/conga
  }
  if (s === 0 && (sec.i === 0 && (drop || (nm === 'build' && bar > 4)) || bar === 0)) smp(E, E.crash, t, 0.38, E.perc);
  if (tr.tick && !intro && (s & 3) !== 1 && (s & 3) !== 3) fmPluck(E, r + ((s & 3) ? 55 : 62), ts, 0.035, 3.5, 5, (s & 3) ? 0.035 : 0.05, E.perc, 2); // tick-tock clockwork
  // ---- bass
  if (!brk) {
    const bc = tr.bpat[s];
    if (bc !== '.' && (tr.bass !== 'sub' || !intro || sec.i >= 1)) {
      const m = r + ch[0] + (bc === 'o' ? 12 : 0);
      const cut = intro ? 500 : (build ? 600 + sec.i * 120 : 1300);
      if (tr.bass === 'sub') bassNote(E, m, t, spb * 6, 'sub', 0.5, 300);
      else bassNote(E, m, ts, spb * (tr.bass === 'rolling' ? 0.9 : 0.85), tr.bass, 0.32, cut);
    }
    if (tr.acid && (drop || (build && sec.i >= 2)) && tr.apat[s] !== '.') {
      const ac = tr.apat[s], prev = tr.apat[(s + 15) % 16];
      const m = r + 12 + ch[0] + tr.anotes[s] + (sec.alt && s >= 8 ? 0 : 0);
      const slide = prev === 's' ? r + 12 + ch[0] + tr.anotes[(s + 15) % 16] : null;
      acid(E, m, ts, spb * (ac === 's' ? 1.05 : 0.7), ac === 'a', slide, tr.drive > 0);
    }
  } else if (s === 0) bassNote(E, r + ch[0], t, spb * 16, 'sub', 0.32, 200);
  // ---- pads (supersaw chord once per bar; gated variants use 8th/16th stabs from the same stack)
  const padOn = !intro || sec.i >= 2;
  if (padOn) {
    const notes = ch.map((x) => r + 24 + x).concat(drop || brk ? [r + 36 + ch[0]] : []);
    if (tr.pad === 'gate' && (drop || build) && tr.padGate) {
      if (tr.padGate[s] === 'x') supersaw(E, notes, t, spb * 0.8, { n: 3, det: 22, v: drop ? 0.16 : 0.1, cut: drop ? 3400 : 1400 + sec.i * 250, cutEnd: 900, att: 0.005, rel: 0.05, q: 2 });
    } else if (s === 0 && tr.choir) choir(E, ch.map((x) => r + 36 + x), t, spb * 15.5, brk ? 0.2 : (drop ? 0.16 : 0.11), tr.choir);
    else if (s === 0) supersaw(E, notes, t, spb * 15, { n: 3, det: 20, v: brk ? 0.14 : 0.1, cut: brk ? 2200 : (drop ? 2600 : 1200), cutEnd: brk ? 900 : 700, att: brk ? 0.5 : 0.08, rel: 0.4, prio: 1 });
  }
  // ---- arpeggio (FM plucks)
  if ((build || drop || brk) && tr.arp[s] === 'x') {
    const deg = tr.arpOrder[step % tr.arpOrder.length] + (sec.alt ? 1 : 0);
    const m = chordTone(tr, bar, deg, 36) + (ti === 5 && hash(step * 7.7) < 0.2 ? 12 : 0);
    fmPluck(E, m, ts, spb * 1.8, tr.fm[0], tr.fm[1] * (brk ? 0.6 : 1), drop ? 0.075 : 0.06, E.synth, 1);
  }
  // ---- lead (big detuned supersaw)
  if (tr.organ) {
    if (drop) {
      const rn = tr.organRiff[s];
      if (bar % 4 < 2) { if (rn != null) organ(E, [r + 24 + rn, r + 36 + rn], ts, spb * 0.92, 0.2, 1); }
      else if (tr.padGate[s] === 'x') organ(E, ch.map((x) => r + 36 + x).concat([r + 24 + ch[0]]), ts, spb * 1.7, 0.17, 1);
    } else if ((brk || build) && s === 0) organ(E, ch.map((x) => r + 36 + x).concat([r + 24 + ch[0]]), t, spb * (brk ? 15 : 7), brk ? 0.15 : 0.1, 1);
    else if (build && s === 8 && sec.i >= 2) organ(E, ch.map((x) => r + 36 + x), t, spb * 7, 0.1, 1);
  }
  if (tr.laugh && drop && bar % 8 === 6 && s === 6) { vampLaugh(E.c, ts, E.fx, 92 + (bar % 16 === 6 ? 0 : 8), 0.32, E.noise); E.stats.laughs = (E.stats.laughs || 0) + 1; }
  if (!tr.organ && (drop || (brk && sec.i >= 4)) && tr.lead[s] === 'x') {
    let k = 0; for (let i = 0; i < s; i++) if (tr.lead[i] === 'x') k++;
    let nx = 1; while (nx < 8 && tr.lead[(s + nx) % 16] !== 'x') nx++;
    const deg = tr.leadDeg[(k + (bar % 2) * 3) % tr.leadDeg.length] + (sec.alt ? 2 : 0);
    const m = chordTone(tr, bar, deg, 36);
    supersaw(E, [m, m + 12 * (ti === 0 || ti === 2 ? 1 : 0)].slice(0, ti === 0 || ti === 2 ? 2 : 1), ts, spb * Math.min(nx, 4) * 0.92,
      { n: tr.leadV, det: 24, v: brk ? 0.08 : 0.14, cut: brk ? 1600 : tr.leadCut, cutEnd: tr.leadCut * 0.35, att: 0.006, rel: 0.09, q: 3, dest: tr.drive > 0.5 ? E.driveIn : E.synth, prio: 1 });
  }
  // ---- effects: laser zaps, risers + uplifters before drops, glitch/bitcrush fills every 8/16 bars
  if (drop && (s === 14 || s === 6) && hash(step * 1.37 + ti) < tr.zap) laser(E, ts, 0.06);
  if (s === 0 && nextIsDrop) { const tEnd = t + spb * 16; uplifter(E, t, tEnd, 0.22); riser(E, r, t, tEnd); }
  if (s === 0 && brk && lastBar) uplifter(E, t, t + spb * 16, 0.16);
  if (!brk && !intro && inFill && s === (fill16 ? 8 : 12)) {
    const len = spb * (fill16 ? 8 : 4);
    E.stats.fills++;
    const cr = E.crushAmt.gain, cl = E.clean.gain, gt = E.gate.gain;
    if (fill16 || hash(bar * 3.3 + ti) < 0.5 + tr.glitch) { cr.setValueAtTime(1, t); cl.setValueAtTime(0, t); cr.setValueAtTime(0, t + len); cl.setValueAtTime(1, t + len); }
    // stutter: chop the whole mix on 32nds, accelerating
    const st0 = t + len * 0.5, n = fill16 ? 8 : 4;
    for (let i = 0; i < n; i++) { const a = st0 + i * len / (2 * n); gt.setValueAtTime(0.08, a + len / (4 * n)); gt.setValueAtTime(1, a + len / (2 * n) - 0.002); }
    for (let i = 0; i < n; i++) smp(E, E.snare, st0 + i * len / (2 * n), 0.18, E.drums, 1 + i * 0.06);
    if (fill16) { laser(E, t, 0.07); laser(E, t + spb * 2, 0.07); }
  }
  // ---- danger layer: two-tone alarm + open-hat rush (crossfaded via E.dangXf)
  if (E.danger) {
    if (s % 4 === 0) supersaw(E, [r + tr.alarm[beat % 2]], t, spb * 3.6, { n: 2, det: 12, v: 0.09, cut: 2600, cutEnd: 1200, att: 0.01, rel: 0.05, q: 6, dest: E.dang, prio: 1 });
    if (s % 2 === 1) smp(E, E.hatO, ts, 0.12, E.dang);
  }
}
// comeback fanfare: synth-brass stab on t, rising arpeggio for 2 beats, crash + impact on t + 2 beats
function fanfare(E, ti, t) {
  const tr = TRACKS[ti], beat = 60 / tr.bpm, r = tr.root + 24, f = E.fan;
  E.stats.fanfares++;
  const maj = [0, 4, 7, 12];
  supersaw(E, maj.map((x) => r + 12 + x), t, beat * 0.9, { n: 4, det: 16, v: 0.34, cutStart: 300, cut: 5200, cutAtt: 0.06, cutEnd: 900, att: 0.012, rel: 0.25, q: 2, dest: f, prio: 0 });
  supersaw(E, [r], t, beat * 0.9, { n: 3, det: 10, v: 0.18, cut: 1500, cutEnd: 300, att: 0.01, rel: 0.2, dest: f, prio: 0 });
  const arp = [0, 4, 7, 12, 16, 19, 24, 28];
  arp.forEach((x, i) => fmPluck(E, r + 24 + x, t + beat * 0.25 * i + beat * 0.0, beat * 0.5, 2, 2.2, 0.14, f, 0));
  arp.forEach((x, i) => supersaw(E, [r + 12 + x], t + beat * 0.25 * i, beat * 0.22, { n: 3, det: 14, v: 0.09, cut: 4000, cutEnd: 1500, att: 0.004, rel: 0.05, dest: f, prio: 0 }));
  const hit = t + beat * 2;
  smp(E, E.crash, hit, 0.6, f); smp(E, E.kicks[2], hit, 0.9, f, 0.7); smp(E, E.snareR, hit, 0.5, f);
  supersaw(E, [r + 12, r + 16, r + 19, r + 24, r + 31], hit, beat * 1.6, { n: 4, det: 20, v: 0.3, cutStart: 500, cut: 6000, cutAtt: 0.05, cutEnd: 1200, att: 0.01, rel: 0.6, q: 1.5, dest: f, prio: 0 });
  return hit;
}

// ---------------------------------------------------------------- v7 streamed "vapor-funk" soundtrack
// Pre-rendered seamless loops (music/loop-NN.b64 = base64 MP3: 0.5 s pre-roll + 18-bar loop + 0.5 s post-roll, periodic
// across the whole file so the loop window is click-free whatever the codec priming). Lazy-loaded per stage, next stage
// preloaded, played on the same bar grid as the sequencer (M), danger layer + comeback fanfare are matching buffers.
// If a file can't load the old procedural engine (makeMusic) plays that track instead.
const XM_BPM = [123, 122, 121, 124, 123, 120, 121, 124, 125, 123, 126, 118, 120, 128, 122, 110, 96], XM_BARS = 18, XM_PAD = 0.5, XM_DBARS = 4, XM_V = 13, XM_MARK = 0.25;
const XM = { on: true, gain: 2.2, sd: null, sdT: 0, prime: null, raw: {}, dec: {}, buf: {}, failed: {}, bus: null, duck: null, src: null, srcG: null, track: -1, t0: 0, dly: {}, dSrc: null, dG: null, dOn: false, want: -1, plays: 0, fans: 0, lastErr: null };
const xmKey = (kind, i) => kind + '-' + String(i).padStart(2, '0');
const xmLoopLen = (i) => XM_BARS * 240 / XM_BPM[i];
function xmFetch(key) {
  if (XM.raw[key]) return XM.raw[key];
  const b64ToBuf = (t) => { // base64 -> ArrayBuffer; fetch(data:) decodes natively (no main-thread loop), atob fallback
    const clean = t.replace(/\s+/g, '');
    return fetch('data:application/octet-stream;base64,' + clean).then((r) => r.arrayBuffer()).catch(() => { const bin = atob(clean), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; });
  };
  XM.raw[key] = fetch('music/' + key + '.b64?v=' + XM_V).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + key); return r.text(); }).then(b64ToBuf)
    .catch((e) => { XM.failed[key] = true; XM.lastErr = String(e && e.message || e); delete XM.raw[key]; throw e; });
  return XM.raw[key];
}
function xmDecode(key) {
  if (XM.buf[key]) return Promise.resolve(XM.buf[key]);
  if (XM.dec[key]) return XM.dec[key];
  if (!A.ctx) return xmFetch(key).then(() => null);
  XM.dec[key] = xmFetch(key).then((ab) => new Promise((res, rej) => A.ctx.decodeAudioData(ab.slice(0), res, rej))).then((b) => {
    XM.dly[key] = xmFindMark(b); // where the decoder really put t = 0 (MP3 encoder priming differs per browser)
    XM.buf[key] = b; delete XM.dec[key]; xmEvict(); return b;
  }).catch((e) => { XM.failed[key] = true; XM.lastErr = String(e && e.message || e); delete XM.dec[key]; return null; });
  return XM.dec[key];
}
// Every file starts with a 0.5 s pre-roll that is never played and holds one click at exactly 0.25 s. Its position in the
// decoded buffer tells us the decoder's start offset, so loops sit sample-accurately on the bar grid in every browser.
function xmFindMark(b) {
  const d = b.getChannelData(0), sr = b.sampleRate, n = Math.min(d.length, Math.round(0.42 * sr)); let mi = 0, mv = 0;
  for (let i = 0; i < n; i++) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > mv) { mv = v; mi = i; } }
  if (mv < 0.08) return XM.prime != null ? XM.prime : 0; // no marker found: fall back to the last measured offset
  const off = Math.max(-0.05, Math.min(0.1, mi / sr - XM_MARK)); XM.prime = off; return off;
}
// Track map: 1-9 stages 1-9, 10 vampire (stage 13), 11 Sunny, 12 Gazza, 13 park, 14 sunken sixties, 15 castle.
function stageTrack(st) { const o = STAGE_OLD[st] | 0; return o >= 12 ? 10 : o === 9 ? 13 : o === 10 ? 14 : o === 11 ? 15 : o + 1; }
const XM_NEXT = (i) => (i === 3 ? [4, 11] : i === 6 ? [7, 12] : i === 9 ? [13] : i === 11 ? [4] : i === 12 ? [7] : i === 13 ? [14] : i === 14 ? [15] : i === 15 ? [10] : i === 16 ? [0] : i === 10 ? [] : [Math.min(9, i + 1)]);
function xmEvict() { // keep memory bounded on phones: title, current, next (+ their danger/fanfare) only
  const keep = new Set(), cur = Math.max(0, XM.track);
  for (const i of cur === 0 ? [0, 1, Math.max(0, XM.want)] : [cur, ...XM_NEXT(cur), Math.max(0, XM.want)]) { keep.add(xmKey('loop', i)); keep.add(xmKey('danger', i)); keep.add(xmKey('fanfare', i)); }
  for (const k in XM.buf) if (!keep.has(k)) delete XM.buf[k];
}
function xmPrefetch(i) { if (i < 0 || i > 16) return; xmDecode(xmKey('loop', i)); if (i > 0) { xmDecode(xmKey('danger', i)); xmDecode(xmKey('fanfare', i)); } }
function xmGraph() {
  if (XM.bus || !A.ctx) return;
  const c = A.ctx; XM.bus = c.createGain(); XM.bus.gain.value = XM.gain; XM.bus.connect(A.mus);
  XM.sd = c.createGain(); XM.sd.connect(XM.bus); XM.duck = c.createGain(); XM.duck.connect(XM.sd);
}
const xmUsable = (i) => XM.on && !XM.failed[xmKey('loop', i)];
// start track i so that loop position 0 (start of drop A) lands exactly on `when` (a bar line of M's grid)
function xmPlay(i, when) {
  if (genreWanted()) { XM.want = i; return; }
  if (!A.ctx) return; xmGraph();
  const key = xmKey('loop', i), b = XM.buf[key], c = A.ctx;
  XM.want = i; xmPrefetch(i); for (const j of XM_NEXT(i)) xmPrefetch(j);
  if (!b) { xmDecode(key).then((bb) => { if (bb && XM.want === i && M.timer && M.track === i) xmPlay(i, nextBarTime(0.08)); }); return; } // keep the old loop going until this one is decoded
  XM.track = i;
  const d = XM.dly[key] || 0, L = xmLoopLen(i), s = c.createBufferSource(), g = c.createGain();
  s.buffer = b; s.loop = true; s.loopStart = XM_PAD + d; s.loopEnd = XM_PAD + d + L;
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(1, when + 0.012);
  s.connect(g); g.connect(XM.duck); xmStopLoop(when); s.start(when, XM_PAD + d);
  XM.src = s; XM.srcG = g; XM.t0 = when; XM.plays++;
  if (XM.dOn) { xmDangerStop(when, true); xmDanger(true, when); }
}
// sound effects duck the streamed music for a moment (-8 dB, ~300 ms) so pops, locks and cheers cut through
function xmSfxDuck() {
  if (!XM.sd || !XM.src) return; const t = A.ctx.currentTime; if (t - XM.sdT < 0.05) return; XM.sdT = t;
  const gn = XM.sd.gain; gn.cancelScheduledValues(t); gn.setValueAtTime(gn.value, t); gn.linearRampToValueAtTime(0.4, t + 0.01); gn.setTargetAtTime(1, t + 0.2, 0.15);
}
function xmStopLoop(when, fade) {
  const s = XM.src, g = XM.srcG; if (!s) return; XM.src = null; XM.srcG = null;
  const t = Math.max(when || 0, A.ctx.currentTime), f = fade || 0.05;
  try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + f); s.stop(t + f + 0.05); } catch (e) { /* already stopped */ }
}
function xmDanger(on, at) {
  if (!A.ctx || !XM.bus) return; const c = A.ctx, i = XM.track, t = Math.max(at || 0, c.currentTime + 0.03);
  if (!on) { XM.dOn = false; xmDangerStop(t); XM.duck.gain.cancelScheduledValues(t); XM.duck.gain.setTargetAtTime(1, t, 0.5); return; }
  XM.dOn = true; if (i < 1 || XM.dSrc) return;
  const key = xmKey('danger', i), b = XM.buf[key];
  if (!b) { xmDecode(key).then((bb) => { if (bb && XM.dOn && !XM.dSrc && XM.track === i) xmDanger(true); }); return; }
  const d = XM.dly[key] || 0, Ld = XM_DBARS * 240 / XM_BPM[i], pos = (((t - XM.t0) % Ld) + Ld) % Ld, s = c.createBufferSource(), g = c.createGain();
  s.buffer = b; s.loop = true; s.loopStart = XM_PAD + d; s.loopEnd = XM_PAD + d + Ld;
  g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(0.9, t, 0.35); s.connect(g); g.connect(XM.bus); s.start(t, XM_PAD + d + pos);
  XM.dSrc = s; XM.dG = g; XM.duck.gain.cancelScheduledValues(t); XM.duck.gain.setTargetAtTime(0.78, t, 0.4);
}
function xmDangerStop(t, instant) { const s = XM.dSrc, g = XM.dG; if (!s) return; XM.dSrc = null; XM.dG = null; const f = instant ? 0.03 : 0.6;
  try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, f / 3); s.stop(t + f + 0.3); } catch (e) { /* ignore */ } }
// comeback / victory fanfare on time t; returns the impact time (one beat later) or 0 if not available
// fanfares are achievements: +6 dB (gain 2) to sit above the quieter v12 music
function xmFanfare(i, t, alone) {
  if (!A.ctx) return 0; xmGraph(); const key = xmKey('fanfare', Math.max(1, i)), b = XM.buf[key]; if (!b) { xmDecode(key); return 0; }
  const s = A.ctx.createBufferSource(), g = A.ctx.createGain(), beat = 60 / XM_BPM[Math.max(1, i)];
  s.buffer = b; g.gain.value = alone ? 2 : 1.9; s.connect(g); g.connect(XM.bus); s.start(t, XM_PAD + (XM.dly[key] || 0)); XM.fans++;
  XM.dOn = false; xmDangerStop(t, true);
  if (!alone) { const dg = XM.duck.gain; dg.cancelScheduledValues(t); dg.setTargetAtTime(0.3, t, 0.03); dg.setTargetAtTime(1, t + beat * 3, 0.6); }
  return t + beat;
}
function xmStopAll() { if (!A.ctx || !XM.bus) return; const t = A.ctx.currentTime; xmStopLoop(t, 0.12); xmDangerStop(t, true); XM.dOn = false; XM.want = -1; XM.duck.gain.cancelScheduledValues(t); XM.duck.gain.setValueAtTime(1, t); }
// ---------------------------------------------------------------- stage ambience (own bus A.amb, own volume slider)
// Every stage gets a gentle procedural layer under the music. Rules for phone speakers: no white noise. Noise is always
// brown (deep) and low-passed or narrowly band-passed; the rest is tonal (sines, triangles, filtered saws).
// Layers crossfade with the background visuals and events follow them where it's easy (drips, gator, lightning).
const AMB = { L: null, kind: null, level: 1, events: 0, waves: 0, preview: 0, buf: null, last: {} };
const AMB_KIND = { 0: 'waves', 1: 'sewer', 2: 'city', 3: 'storm', 4: 'cosmic', 9: 'deep', 10: 'cave', 11: 'clock', 12: 'forest', 13: 'tomb', 14: 'waves', 15: 'sewer', 16: 'park', 17: 'retrosea', 18: 'castle' };
function ambBuffer(c) { // 8 s seamless stereo brown noise
  const sr = c.sampleRate, n = Math.round(8 * sr), x = Math.round(0.5 * sr), b = c.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), tmp = new Float32Array(n + x); let y = 0;
    for (let i = 0; i < n + x; i++) { y = (y + 0.02 * (Math.random() * 2 - 1)) / 1.02; tmp[i] = y * 3.5; }
    for (let i = 0; i < n; i++) d[i] = tmp[i]; for (let i = 0; i < x; i++) { const k = i / x; d[i] = tmp[n + i] * (1 - k) + tmp[i] * k; } }
  return b;
}
const aPan = (c, p, dest) => { if (c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = Math.max(-1, Math.min(1, p)); s.connect(dest); return s; } return dest; };
function aBed(L, o) { // looping brown-noise bed -> highpass -> lowpass/bandpass -> gain
  const c = A.ctx, s = c.createBufferSource(); s.buffer = AMB.buf; s.loop = true;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = o.hp || 60;
  const f = c.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.value = o.f; f.Q.value = o.q || 0.5;
  const g = c.createGain(); g.gain.value = o.g; s.connect(hp); hp.connect(f); f.connect(g); g.connect(o.dest || L.out);
  s.start(c.currentTime, Math.random() * 7); L.srcs.push(s); return { f, g };
}
function aPing(L, t, f0, f1, d, v, o) { // pitched one-shot (oscillator with exponential decay)
  o = o || {}; const c = A.ctx, os = c.createOscillator(), g = c.createGain(); os.type = o.type || 'sine';
  os.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) os.frequency.exponentialRampToValueAtTime(f1, t + (o.glide || d));
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let n = os; if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; os.connect(fl); n = fl; }
  n.connect(g); const dst = aPan(c, o.pan || 0, L.out); g.connect(dst); if (o.send) g.connect(o.send);
  os.start(t); os.stop(t + d + 0.05); AMB.events++;
}
function aBurst(L, t, d, v, o) { // shaped brown-noise one-shot through a band/lowpass (wind gust, whoosh, rustle, steam)
  const c = A.ctx, s = c.createBufferSource(); s.buffer = AMB.buf;
  const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.8; f.frequency.setValueAtTime(o.f, t);
  if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + d * (o.mid || 0.5)); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d);
  const g = c.createGain(), a = o.a || 0.05; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let dst = L.out; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.setValueAtTime(o.pan || 0, t); if (o.pan1 != null) p.pan.linearRampToValueAtTime(o.pan1, t + d); p.connect(L.out); dst = p; }
  s.connect(f); f.connect(g); g.connect(dst); if (o.send) g.connect(o.send);
  if (o.flutter) { const lfo = c.createOscillator(), lg = c.createGain(), am = c.createGain(); lfo.type = 'square'; lfo.frequency.value = o.flutter; lg.gain.value = 0.5; am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain); g.disconnect(); g.connect(am); am.connect(dst); lfo.start(t); lfo.stop(t + d + 0.05); }
  s.start(t, Math.random() * 7); s.stop(t + d + 0.05); AMB.events++;
}
function aEcho(L, time, fb, lp) { // feedback delay send (sewer pipes, caves, factory hall)
  const c = A.ctx, i = c.createGain(), dl = c.createDelay(2), f = c.createBiquadFilter(), g = c.createGain();
  dl.delayTime.value = time; f.type = 'lowpass'; f.frequency.value = lp; g.gain.value = fb; i.connect(dl); dl.connect(f); f.connect(g); g.connect(dl); f.connect(L.out); return i;
}
function aOsc(L, type, f, v, dest) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(dest || L.out); o.start(); L.srcs.push(o); return { o, g }; }
function aLfo(L, rate, depth, param) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); L.srcs.push(o); }
const PENTA = [1318.5, 1480, 1661.2, 1976, 2217.5, 2637];
const AMB_DEF = {
  waves: { lvl: 1.1, init(L) { L.w = aBed(L, { hp: 150, f: 300, q: 0.3, g: 0.0001 }); },
    ev: { wave: [0, 0, (L, t) => { const pk = 0.6 + Math.random() * 0.4, r = 2.4 + Math.random() * 1.2, fall = 3.6 + Math.random() * 1.6, g = L.w.g.gain, f = L.w.f.frequency;
      g.setTargetAtTime(pk, t, r / 2.6); f.setTargetAtTime(600 + 600 * pk, t, r / 2.6); g.setTargetAtTime(0.14, t + r, fall / 3); f.setTargetAtTime(300, t + r, fall / 3); AMB.waves++; AMB.events++;
      return r + fall * (0.75 + Math.random() * 0.25); }] },
    crash(L, t) { const g = L.w.g.gain, f = L.w.f.frequency; g.cancelScheduledValues(t); f.cancelScheduledValues(t); g.setTargetAtTime(0.8, t, 0.3); f.setTargetAtTime(1000, t, 0.3); g.setTargetAtTime(0.14, t + 1, 1.1); f.setTargetAtTime(300, t + 1, 1.1); AMB.events++; AMB.crashes = (AMB.crashes || 0) + 1; } }, // soft wave crash when a surfer catches a breaking wave
  sewer: { lvl: 1.35, init(L) { aBed(L, { hp: 60, f: 230, g: 0.3 }); L.echo = aEcho(L, 0.27, 0.4, 1800); },
    drip(L, t, p) { const f = 900 + Math.random() * 700; aPing(L, t, f, f * 0.55, 0.08, 0.1, { pan: p, send: L.echo }); },
    ev: { drip: [1.4, 3.2, (L, t) => AMB_DEF.sewer.drip(L, t, Math.random() * 1.6 - 0.8)], gator: [14, 24, (L, t) => AMB_DEF.sewer.gator(L, t)] },
    gator(L, t) { const c = A.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), base = 52 + Math.random() * 12; o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 0.85, t + 2);
      f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 2; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.4); g.gain.setTargetAtTime(0.0001, t + 1.2, 0.35);
      const tr = c.createOscillator(), tg = c.createGain(), am = c.createGain(); tr.frequency.value = 7; tg.gain.value = 0.4; am.gain.value = 0.6; tr.connect(tg); tg.connect(am.gain);
      o.connect(f); f.connect(am); am.connect(g); g.connect(L.out); g.connect(L.echo); o.start(t); tr.start(t); o.stop(t + 2.6); tr.stop(t + 2.6); AMB.events++; } },
  city: { lvl: 1.6, init(L) { aBed(L, { hp: 120, f: 450, g: 0.28 }); const hf = A.ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 320; hf.connect(L.out); aOsc(L, 'sawtooth', 110, 0.03, hf); aOsc(L, 'sawtooth', 165.4, 0.018, hf); },
    ev: { car: [3.5, 8, (L, t) => { const d = 1.4 + Math.random() * 0.8, dir = Math.random() < 0.5 ? -1 : 1, v = 0.35 + Math.random() * 0.3;
      aBurst(L, t, d, v, { f: 320, f1: 1100, f2: 300, q: 1.1, a: d * 0.45, pan: -0.85 * dir, pan1: 0.85 * dir }); aPing(L, t + d * 0.2, 430, 300, d * 0.75, 0.014, { a: d * 0.3, type: 'triangle', pan: 0 }); }] } },
  storm: { lvl: 3, init(L) { L.wind = aBed(L, { type: 'bandpass', hp: 120, f: 420, q: 0.7, g: 0.16 }); },
    ev: { gust: [4, 9, (L, t) => { const g = L.wind.g.gain, f = L.wind.f.frequency, pk = 0.45 + Math.random() * 0.4; g.setTargetAtTime(pk, t, 0.5); f.setTargetAtTime(650 + Math.random() * 250, t, 0.6); g.setTargetAtTime(0.16, t + 1.6, 0.8); f.setTargetAtTime(420, t + 1.6, 0.9); AMB.events++; }] } }, // thunder comes from the lightning visuals
  cosmic: { lvl: 1, init(L) { const c = A.ctx, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 650; f.Q.value = 0.8; f.connect(L.out); aLfo(L, 0.05, 250, f.frequency);
      aOsc(L, 'triangle', 110, 0.07, f); aOsc(L, 'sine', 164.8, 0.05, f); aOsc(L, 'sine', 220.4, 0.035, f); aOsc(L, 'triangle', 329.9, 0.012, f); L.echo = aEcho(L, 0.42, 0.5, 4000); },
    ev: { shimmer: [5, 11, (L, t) => { for (let i = 0; i < 4; i++) aPing(L, t + i * 0.13, PENTA[(Math.random() * 6) | 0], 0, 2.2, 0.022, { a: 0.05, pan: (i - 1.5) * 0.4, send: L.echo }); }] } },
  deep: { lvl: 1.3, init(L) { const b = aBed(L, { hp: 50, f: 260, g: 0.32 }); aLfo(L, 0.07, 0.1, b.g.gain); L.echo = aEcho(L, 0.5, 0.35, 1200); },
    bubbles(L, t, p) { const n = 3 + ((Math.random() * 5) | 0); let tt = t; for (let i = 0; i < n; i++) { const f = 350 + Math.random() * 380; aPing(L, tt, f, f * 2.2, 0.05, 0.045, { pan: p }); tt += 0.06 + Math.random() * 0.09; } },
    ev: { bubbles: [1.6, 4, (L, t) => AMB_DEF.deep.bubbles(L, t, Math.random() * 1.4 - 0.7)], whale: [14, 24, (L, t) => { const c = A.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), b = 170 + Math.random() * 40;
      o.type = 'triangle'; o.frequency.setValueAtTime(b, t); o.frequency.linearRampToValueAtTime(b * 1.4, t + 1.2); o.frequency.linearRampToValueAtTime(b * 0.8, t + 3); aLfo(L, 4, 3, o.frequency);
      f.type = 'lowpass'; f.frequency.value = 700; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.8); g.gain.setValueAtTime(0.09, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      o.connect(f); f.connect(g); g.connect(aPan(c, Math.random() - 0.5, L.out)); g.connect(L.echo); o.start(t); o.stop(t + 3.3); AMB.events++; }] } },
  cave: { lvl: 2.5, init(L) { aBed(L, { hp: 60, f: 200, g: 0.12 }); L.echo = aEcho(L, 0.31, 0.5, 2500); },
    drip(L, t, p) { const f = 1100 + Math.random() * 800; aPing(L, t, f, f * 0.6, 0.07, 0.09, { pan: p, send: L.echo }); },
    ev: { drip: [3, 6, (L, t) => AMB_DEF.cave.drip(L, t, Math.random() - 0.5)], chime: [3, 7, (L, t) => { const f = PENTA[(Math.random() * 6) | 0], p = Math.random() - 0.5;
      aPing(L, t, f, 0, 1.8, 0.03, { type: 'triangle', pan: p, send: L.echo }); aPing(L, t, f * 2.76, 0, 0.9, 0.008, { pan: p, send: L.echo }); }] } },
  clock: { lvl: 2.6, init(L) { aBed(L, { hp: 60, f: 220, g: 0.14 }); L.echo = aEcho(L, 0.18, 0.3, 2200); L.tk = 0; },
    ev: { tick: [0, 0, (L, t) => { const tock = (L.tk++) & 1; aPing(L, t, tock ? 1500 : 2000, 0, 0.03, 0.035, { pan: tock ? 0.3 : -0.3 }); aPing(L, t, tock ? 420 : 560, 0, 0.05, 0.03, { type: 'triangle' });
      const beat = 60 / (XM_BPM[Math.max(1, M.track)] || 125); return beat * 2; }, true],
      steam: [7, 14, (L, t) => aBurst(L, t, 1.1, 0.07, { f: 1700, f1: 1250, q: 0.9, a: 0.18, pan: Math.random() - 0.5 })],
      clank: [4, 9, (L, t) => { const f = 180 + Math.random() * 140, p = Math.random() - 0.5; [[1, 0.05], [2.76, 0.03], [5.4, 0.018], [8.93, 0.008]].forEach(([k, v]) => aPing(L, t, f * k, 0, 0.6 / Math.sqrt(k), v, { pan: p, send: L.echo })); }] } },
  forest: { lvl: 2, init(L) { const w = aBed(L, { type: 'bandpass', hp: 120, f: 380, q: 0.8, g: 0.3 }); aLfo(L, 0.08, 0.15, w.g.gain); },
    ev: { crickets: [0.9, 1.6, (L, t) => { const two = Math.random() < 0.4; for (let i = 0; i < 3; i++) aPing(L, t + i * 0.045, 4300, 0, 0.025, 0.01, { pan: -0.5 }); if (two) for (let i = 0; i < 3; i++) aPing(L, t + 0.3 + i * 0.05, 3900, 0, 0.025, 0.008, { pan: 0.55 }); }],
      owl: [10, 18, (L, t) => { const p = Math.random() < 0.5 ? -0.6 : 0.6; aPing(L, t, 410, 385, 0.38, 0.07, { a: 0.06, lp: 900, pan: p }); aPing(L, t + 0.5, 385, 330, 0.6, 0.065, { a: 0.07, lp: 900, pan: p }); }],
      rustle: [5, 11, (L, t) => aBurst(L, t, 0.8, 0.06, { f: 1300, f1: 900, q: 0.6, a: 0.2, pan: Math.random() - 0.5, flutter: 11 })] } },
  tomb: { lvl: 3, init(L) { const c = A.ctx, f = c.createBiquadFilter(), sw = c.createGain(); f.type = 'lowpass'; f.frequency.value = 600; sw.gain.value = 0.7; f.connect(sw); sw.connect(L.out); aLfo(L, 0.06, 0.3, sw.gain);
      for (const [fr, v] of [[146.8, 0.022], [174.6, 0.018], [220, 0.016], [293.7, 0.008]]) aOsc(L, 'sine', fr, v, f); aBed(L, { type: 'bandpass', hp: 150, f: 500, q: 1, g: 0.06, dest: sw }); },
    ev: { bats: [6, 12, (L, t) => { const dir = Math.random() < 0.5 ? -1 : 1; aBurst(L, t, 0.7, 0.12, { f: 800, q: 2, a: 0.08, pan: -0.7 * dir, pan1: 0.7 * dir, flutter: 16 }); }],
      creak: [8, 15, (L, t) => { const c = A.ctx, o = c.createOscillator(), am = c.createOscillator(), ag = c.createGain(), mix = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(115, t + 0.9); am.type = 'square'; am.frequency.setValueAtTime(30, t); am.frequency.linearRampToValueAtTime(45, t + 0.9); ag.gain.value = 0.5; mix.gain.value = 0.5;
        am.connect(ag); ag.connect(mix.gain); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 3; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
        o.connect(mix); mix.connect(f); f.connect(g); g.connect(aPan(c, Math.random() - 0.5, L.out)); o.start(t); am.start(t); o.stop(t + 1); am.stop(t + 1); AMB.events++; }] } }, // thunder comes from the lightning visuals
  park: { lvl: 1.15, init(L) { const f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(L.out); aOsc(L, 'triangle', 220, 0.02, f); aOsc(L, 'sine', 277.2, 0.014, f); aOsc(L, 'sine', 329.6, 0.01, f); },
    ev: { rail: [6, 11, (L, t) => aBurst(L, t, 1.3, 0.09, { f: 420, f1: 1400, f2: 380, q: 1.2, a: 0.35, pan: -0.8, pan1: 0.8 })],
      chime: [4, 8, (L, t) => { const f = PENTA[(Math.random() * 6) | 0]; aPing(L, t, f, 0, 1.1, 0.02, { type: 'triangle', pan: Math.random() - 0.5 }); }] } },
  retrosea: { lvl: 1.2, init(L) { const b = aBed(L, { hp: 80, f: 420, g: 0.16 }); aLfo(L, 0.06, 0.06, b.g.gain); L.echo = aEcho(L, 0.38, 0.4, 2200); aOsc(L, 'sine', 196, 0.02, L.out); aOsc(L, 'sine', 247, 0.012, L.out); },
    ev: { bubbles: [1.4, 3.2, (L, t) => { let tt = t; for (let i = 0; i < 4; i++) { const f = 480 + Math.random() * 520; aPing(L, tt, f, f * 1.8, 0.05, 0.04, { pan: Math.random() - 0.5, send: L.echo }); tt += 0.07 + Math.random() * 0.08; } }] } },
  castle: { lvl: 1.25, init(L) { aBed(L, { hp: 70, f: 240, g: 0.14 }); const f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; f.connect(L.out); aOsc(L, 'triangle', 146.8, 0.02, f); aOsc(L, 'sine', 220, 0.012, f); },
    ev: { torch: [2.4, 4.2, (L, t) => aBurst(L, t, 0.35, 0.05, { f: 900, f1: 500, q: 0.7, a: 0.08, pan: Math.random() * 1.2 - 0.6 })],
      banner: [7, 13, (L, t) => aBurst(L, t, 0.9, 0.05, { f: 500, f1: 280, q: 0.6, a: 0.2, pan: Math.random() - 0.5 })] } },
};
function ambStart(kind) {
  const c = A.ctx, t = c.currentTime, def = AMB_DEF[kind]; if (!AMB.buf) AMB.buf = ambBuffer(c);
  const L = { kind, out: c.createGain(), srcs: [], next: {} }; L.out.gain.setValueAtTime(0, t); L.out.gain.linearRampToValueAtTime(def.lvl, t + 1.5); L.out.connect(A.amb);
  def.init(L); for (const k in def.ev) { const [a, b, , grid] = def.ev[k]; L.next[k] = grid ? 0 : t + (a || b ? a * 0.3 + Math.random() * b * 0.4 : 0.3); }
  AMB.L = L; AMB.kind = kind;
}
function ambStop(fade) {
  const L = AMB.L; if (!L) return; AMB.L = null; AMB.kind = null; const t = A.ctx.currentTime, f = fade || 1.2;
  try { L.out.gain.cancelScheduledValues(t); L.out.gain.setValueAtTime(L.out.gain.value, t); L.out.gain.linearRampToValueAtTime(0, t + f); for (const s of L.srcs) s.stop(t + f + 0.1); } catch (e) { /* ignore */ }
  setTimeout(() => { try { L.out.disconnect(); } catch (e) { /* ignore */ } }, (f + 0.5) * 1000);
}
function ambTick() {
  const L = AMB.L; if (!L) return; const now = A.ctx.currentTime, def = AMB_DEF[L.kind];
  for (const k in def.ev) { const [a, b, fn, grid] = def.ev[k]; let guard = 0;
    if (grid && L.next[k] === 0) { const per = 60 / (XM_BPM[Math.max(1, M.track)] || 125) * 2, t0 = XM.src ? XM.t0 : now; L.next[k] = t0 + Math.ceil((now + 0.05 - t0) / per) * per; } // ticks sit on the music's beat grid
    while (L.next[k] < now + 0.6 && guard++ < 8) { const t = Math.max(L.next[k], now + 0.02), r = fn(L, t); L.next[k] = (typeof r === 'number' ? (grid ? L.next[k] : t) + r : t + a + Math.random() * (b - a)); }
  }
}
// events from the background visuals (drips landing, gator surfacing, ...): throttled so they never pile up
function ambEv(kind, name, x) {
  const L = AMB.L; if (!L || L.kind !== kind || !A.ctx) return; const now = A.ctx.currentTime, gap = { drip: 0.6, gator: 6, bubbles: 1.2, crash: 4 }[name] || 1;
  if (now - (AMB.last[name] || 0) < gap) return; AMB.last[name] = now; const def = AMB_DEF[kind], p = x != null ? Math.max(-0.8, Math.min(0.8, (x / W) * 2 - 1)) : 0;
  if (def[name]) { def[name](L, now + 0.01, p); if (def.ev[name]) L.next[name] = now + def.ev[name][1]; }
}
function ambSync() {
  if (!A.ctx || !A.amb) return;
  aimAmb();
  const prev = AMB.preview > performance.now(), live = state === 'play' && !paused;
  const want = settings.sound && settings.vAmb > 0 && (live || prev) ? AMB_KIND[state === 'play' ? bgCur : 0] || (prev ? 'waves' : null) : null;
  if (want !== AMB.kind) { ambStop(); if (want) ambStart(want); }
  ambTick();
}
// the sequencer grid follows the new tempos
TRACKS.push(Object.assign({}, TRACKS[3], { name: 'GOLDEN COAST SWELL' }), Object.assign({}, TRACKS[6], { name: 'BILLABONG BOOGIE' })); // v16 mid-boss tracks (procedural fallback)
TRACKS.push(Object.assign({}, TRACKS[1], { name: 'WORLD OF TOMORROW' }), Object.assign({}, TRACKS[6], { name: 'SUNKEN SIXTIES' }), Object.assign({}, TRACKS[7], { name: 'TORCHLIGHT KEEP' }), Object.assign({}, TRACKS[1], { name: 'MENU DRIFT' })); // v35 vaporwave fallbacks
for (let i = 0; i < TRACKS.length && i < XM_BPM.length; i++) TRACKS[i].bpm = XM_BPM[i];
xmFetch(xmKey('loop', 0)).catch(() => {}); xmFetch('start-00').catch(() => {}); try { const q = new URLSearchParams(location.search), n = parseInt(q.get('stage'), 10) || 0, bk = { surfer: 11, gator: 12, vampire: 10, maw: 14 }[q.get('boss')] || 0; const st = n > 1 ? stageTrack(Math.min(LAST_STAGE, n - 1)) : 0; for (const i of [st, bk, 16]) if (i > 0 && i <= 16) xmFetch(xmKey('loop', i)).catch(() => {}); } catch (e) { /* ignore */ } // v27: ?stage=/?boss= links fetch their loop up front // + the start-screen theme // start downloading the title loop right away (decoded after the first tap)
// live sequencer: look-ahead scheduler (setInterval 25 ms, schedules 150 ms ahead), bar-quantized track switches
const M = { timer: null, next: 0, step: 0, stage: 0, track: 0, E: null, pending: null, danger: false, sched: new Array(17).fill(0), lastT: [0, 0], fanAt: 0 };
function ensureEngine() { if (!M.E && A.ctx) { M.E = makeMusic(A.ctx, A.mus, A.sfx); M.E.setTrack(M.track, A.ctx.currentTime); } return M.E; }
const stepDur = (ti) => 60 / TRACKS[ti].bpm / 4;
// v49: a bought rock selection replaces the vaporwave bed on the start screen, the menu, the map and every stage.
// Rock and techno are several performed recordings.
const GP = { live: false, next: 0, step: 0, bus: null, id: '' };
function fileTune() { const id = tuneId(); return id === 'rock' || id === 'techno'; }
// Menu is the BaDoink riff with the sung part removed. Sunny has his own guitar, bass and drum track. The other bosses reuse their world's file.
const ROCK_FILE = {
  title: 'rock-title', menu: 'rock-menu',
  s01: 'rock-s01', s02: 'rock-s02', s03: 'rock-s03', s04: 'rock-s04', s05: 'rock-s05',
  s06: 'rock-s06', s07: 'rock-s07', s08: 'rock-s08', s09: 'rock-s09', s10: 'rock-s10',
  s11: 'rock-s11', s12: 'rock-s12', s13: 'rock-s13', s14: 'rock-s14',
};
const GR = { buf: {}, pend: {}, src: null, g: null, key: '', fade: null };
function tuneId() { const id = wallet.music || 'vapor'; return wallet.tunes && wallet.tunes.indexOf(id) >= 0 ? id : 'vapor'; }
const ROCK_BY_STAGE = ['s01', 's02', 's03', 's14', 's04', 's05', 's06', 's06', 's07', 's08', 's09', 's10', 's11', 's11', 's12', 's13', 's13'];
// Techno: title, menu, and every stage including each boss have their own file.
const TECHNO_FILE = {
  title: 'techno-title', menu: 'techno-menu',
  s01: 'techno-s01', s02: 'techno-s02', s03: 'techno-s03', s04: 'techno-s04', s05: 'techno-s05',
  s06: 'techno-s06', s07: 'techno-s07', s08: 'techno-s08', s09: 'techno-s09', s10: 'techno-s10',
  s11: 'techno-s11', s12: 'techno-s12', s13: 'techno-s13', s14: 'techno-s14', s15: 'techno-s15',
  s16: 'techno-s16', s17: 'techno-s17',
};
const TECHNO_BY_STAGE = ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10', 's11', 's12', 's13', 's14', 's15', 's16', 's17'];
function rockSlot() {
  if (state === 'start') return 'title';
  if (state === 'play' || state === 'dying') return ROCK_BY_STAGE[Math.max(0, Math.min(LAST_STAGE, (g && g.stage) | 0))];
  return 'menu';
}
function technoSlot() {
  if (state === 'start') return 'title';
  if (state === 'play' || state === 'dying') return TECHNO_BY_STAGE[Math.max(0, Math.min(LAST_STAGE, (g && g.stage) | 0))];
  return 'menu';
}
function genreKey() {
  const id = tuneId();
  if (id === 'vapor') return '';
  if (id === 'rock') return 'rock:' + rockSlot();
  if (id === 'techno') return 'techno:' + technoSlot();
  return '';
}
function genreWanted() { return !!genreKey(); }
function genreFileName(key) {
  if (key.indexOf('rock:') === 0) return ROCK_FILE[key.slice(5)] || '';
  if (key.indexOf('techno:') === 0) return TECHNO_FILE[key.slice(7)] || '';
  return '';
}
function genreStopOne(src, g, fade) {
  if (!src || !A.ctx) return;
  const t = A.ctx.currentTime, f = fade == null ? 0.08 : fade;
  try {
    if (g) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.linearRampToValueAtTime(0.0001, t + f); }
    src.stop(t + f + 0.05);
  } catch (e) { try { src.stop(); } catch (e2) { /* ended */ } }
}
function genreStopFile(fade) {
  genreStopOne(GR.src, GR.g, fade);
  if (GR.fade) genreStopOne(GR.fade.src, GR.fade.g, fade);
  GR.src = null; GR.g = null; GR.key = ''; GR.fade = null;
}
function genreStop() { GP.live = false; GP.next = 0; genreStopFile(0.2); }
function genreFileStart(key) {
  if (!A.ctx || !GR.buf[key] || genreKey() !== key) return;
  if (GR.key === key && GR.src) return;
  if (GR.fade) { genreStopOne(GR.fade.src, GR.fade.g, 0.12); GR.fade = null; }
  const prev = GR.src, prevG = GR.g;
  const src = A.ctx.createBufferSource(), g = A.ctx.createGain();
  const t = A.ctx.currentTime, fade = prev ? 0.45 : 0.2;
  src.buffer = GR.buf[key]; src.loop = true;
  // Rock and techno files are mastered near -12 LUFS. 2.2 matches the vaporwave bus (XM.gain).
  const lvl = 2.2;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(lvl, t + fade);
  src.connect(g); g.connect(A.mus);
  src.start();
  if (prev) { genreStopOne(prev, prevG, fade); GR.fade = { src: prev, g: prevG }; }
  GR.src = src; GR.g = g; GR.key = key; GP.live = true;
}
function genreFilePlay(key) {
  if (!A.ctx || !genreFileName(key)) return;
  if (GR.buf[key]) { genreFileStart(key); return; }
  if (GR.pend[key]) return;
  const base = 'music/' + genreFileName(key);
  const grab = (ext) => fetch(base + '.' + ext + '?v=66').then((r) => { if (!r.ok) throw new Error(ext); return r.arrayBuffer(); });
  GR.pend[key] = grab('ogg').catch(() => grab('mp3')).then((ab) => new Promise((res, rej) => {
    A.ctx.decodeAudioData(ab.slice(0), res, rej);
  })).then((b) => {
    GR.buf[key] = b; delete GR.pend[key];
    if (genreKey() === key) genreFileStart(key);
  }).catch(() => { delete GR.pend[key]; });
}
function genreTick(now) {
  const key = genreKey();
  if (!key) return;
  GP.live = true; GP.next = 0;
  if (GR.key !== key || !GR.src) genreFilePlay(key);
}
function musicTick() {
  if (!A.ctx || A.ctx.state !== 'running' || !M.E) return;
  const now = A.ctx.currentTime;
  if (genreWanted()) {
    if (XM.src) xmStopLoop(now, 0.4);
    genreTick(now);
    if (M.next < now - 0.2) M.next = now + 0.05;
    let guard = 0; const sd = 60 / 120 / 4;
    while (M.next < now + 0.15 && guard++ < 32) { M.next += sd; M.step++; }
    return;
  }
  if (GP.live) genreStop();
  if (M.next < now - 0.2) { // the scheduler fell behind (tab stall, context resumed): re-anchor
    if (XM.src && XM.track === M.track && !M.pending) { const sd = stepDur(M.track), k = Math.ceil((now + 0.05 - XM.t0) / sd); M.next = XM.t0 + k * sd; M.step = k; } // stay on the loop's own grid
    else M.next = now + 0.05;
  }
  let guard = 0;
  while (M.next < now + 0.15 && guard++ < 64) {
    if (M.pending && M.next >= M.pending.at - 0.001) {
      M.track = Math.max(0, Math.min(TRACKS.length - 1, M.pending.track | 0)); M.step = M.pending.bar * 16; M.E.setTrack(M.track, M.next); M.pending = null; M.lastSwitch = M.next;
      if (xmUsable(M.track)) xmPlay(M.track, M.next); else { xmStopLoop(M.next); smp(M.E, M.E.crash, M.next, 0.5, M.E.perc); }
    }
    if (!xmUsable(M.track)) musicStep(M.E, M.track, M.step, M.next);
    M.sched[M.track]++; M.lastT[0] = M.lastT[1]; M.lastT[1] = M.next;
    M.next += stepDur(M.track); M.step++;
  }
}
function musicStart() {
  if (!A.ctx || M.timer) return;
  ensureEngine();
  M.next = A.ctx.currentTime + 0.08; M.step = 0; M.pending = null;
  M.track = desiredTrack(); M.E.setTrack(M.track, M.next);
  if (!genreWanted() && xmUsable(M.track)) xmPlay(M.track, M.next);
  M.timer = setInterval(musicTick, 25); musicTick();
}
function musicStop() { if (M.timer) { clearInterval(M.timer); M.timer = null; } M.pending = null; if (M.E) setDanger(false, true); xmStopAll(); genreStop(); }
function desiredTrack() {
  if (state === 'play' || state === 'dying') return isMini() ? MINI[g.boss.kind].track : stageTrack(Math.min(LAST_STAGE, g.stage || 0));
  if (state === 'store' || state === 'stages' || state === 'howto' || state === 'scores' || state === 'stats') return 16; // a different vaporwave bed from the title
  return 0;
}
// time of the next bar line that is at least minLead seconds away
function nextBarTime(minLead) {
  const spb = stepDur(M.track), now = A.ctx.currentTime;
  let t = M.next + ((16 - (M.step % 16)) % 16) * spb;
  while (t - now < minLead) t += spb * 16;
  return t;
}
function nextBeatTime() {
  const spb = stepDur(M.track), now = A.ctx.currentTime;
  let t = M.next + ((4 - (M.step % 4)) % 4) * spb;
  while (t - now < 0.06) t += spb * 4;
  return t;
}
function requestTrack(ti, startBar, minLead, lift) {
  if (!M.timer || !M.E) return 0;
  const at = nextBarTime(minLead);
  M.pending = { track: ti, at, bar: startBar };
  if (xmUsable(ti)) xmPrefetch(ti);
  if (lift) { const t0 = Math.max(A.ctx.currentTime + 0.05, at - Math.min(3, stepDur(M.track) * 32)); uplifter(M.E, t0, at, 0.3); riser(M.E, TRACKS[M.track].root, t0, at); }
  return at;
}
// stage changes: noise uplifter rises into the next bar line, then the new stage track drops in with the banner
let pendBanner = null;
function stageBanner(i, queued) {
  const show = () => showBanner('STAGE ' + (i + 1), STAGES[i].name, STAGES[i].c1, TWISTS[i]);
  if (queued || fileTune()) show(); // rock and techno crossfade on their own, no synth riser
  else if (M.timer && aok()) { const at = requestTrack(stageTrack(i), DROP_BAR, 1.2, true); pendBanner = { at, show }; } else show();
}
function syncTrack() {
  if (fileTune()) return; // the rock or techno file for this stage is chosen in genreTick
  if (!M.timer || M.pending || pendBanner || (g && g.handoff)) return;
  const want = desiredTrack();
  if (want !== M.track) requestTrack(want, want === 0 || state === 'play' && g.popped === 0 ? 0 : DROP_BAR, 0.15, false);
}
function setDanger(on, instant) {
  M.danger = on;
  if (XM.bus && (on ? M.timer && xmUsable(M.track) : true)) xmDanger(on);
  if (!M.E) return;
  const c = A.ctx, t = c.currentTime, E = M.E;
  E.danger = on;
  E.dangXf.gain.cancelScheduledValues(t); E.normXf.gain.cancelScheduledValues(t);
  E.dangXf.gain.setTargetAtTime(on ? 1 : 0, t, instant ? 0.01 : (on ? 0.4 : 0.6));
  E.normXf.gain.setTargetAtTime(on ? 0.5 : 1, t, instant ? 0.01 : (on ? 0.4 : 0.6));
}
// ---- offline previews (used by tests and to export WAVs)
function renderPreview(ti, secs, startBar) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const sr = 44100, oc = new OAC(2, Math.round(sr * secs), sr);
  const comp = oc.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
  const lim = oc.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  const master = oc.createGain(); master.gain.value = 0.8; const mus = oc.createGain(); mus.gain.value = 0.42 * 1.6; // preview a bit hotter to stress the limiter
  mus.connect(master); master.connect(comp); comp.connect(lim); lim.connect(oc.destination);
  const E = makeMusic(oc, mus, master); E.setTrack(ti, 0);
  const spb = stepDur(ti); let t = 0.02, step = (startBar || 0) * 16;
  while (t < secs) { musicStep(E, ti, step, t); t += spb; step++; }
  return oc.startRendering().then((buf) => {
    const L0 = buf.getChannelData(0), R0 = buf.getChannelData(1), n = buf.length;
    let peak = 0, clip = 0; const rms = [];
    for (let sIdx = 0; sIdx < Math.floor(secs); sIdx++) {
      let acc = 0; for (let i = sIdx * sr; i < (sIdx + 1) * sr && i < n; i++) acc += L0[i] * L0[i] + R0[i] * R0[i];
      rms.push(Math.sqrt(acc / (2 * sr)));
    }
    for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(L0[i]), Math.abs(R0[i])); if (a > peak) peak = a; if (a >= 0.999) clip++; }
    const wav = new DataView(new ArrayBuffer(44 + n * 4)), ws = (o, s) => { for (let i = 0; i < s.length; i++) wav.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); wav.setUint32(4, 36 + n * 4, true); ws(8, 'WAVE'); ws(12, 'fmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 2, true);
    wav.setUint32(24, sr, true); wav.setUint32(28, sr * 4, true); wav.setUint16(32, 4, true); wav.setUint16(34, 16, true); ws(36, 'data'); wav.setUint32(40, n * 4, true);
    for (let i = 0, o = 44; i < n; i++, o += 4) { wav.setInt16(o, Math.max(-1, Math.min(1, L0[i])) * 32767, true); wav.setInt16(o + 2, Math.max(-1, Math.min(1, R0[i])) * 32767, true); }
    const bytes = new Uint8Array(wav.buffer); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return { peak, clip, rms, stats: E.stats, wav: btoa(bin) };
  });
}
// ---------------------------------------------------------------- danger zone + comeback
const DANGER_IN = 15, DANGER_OUT = 11, DANGER_MIN = 3;
let pendFX = null;
function stackHeight() { for (let y = 0; y < ROWS; y++) { const r = g.board[y]; for (let x = 0; x < COLS; x++) if (r[x]) return ROWS - y; } return 0; }
function updateDanger(dt) {
  if (g.danger) { g.dangerT += dt; if (!M.danger && M.timer) setDanger(true); }
  if (g.res) return; // judge only a settled board
  const h = stackHeight();
  if (!g.danger && h >= DANGER_IN) { g.danger = true; g.dangerT = 0; g.dangerCount++; setDanger(true); sfx.danger(); if (g.boss) setTimeout(() => bossLaugh('danger'), 700); }
  else if (g.danger && h <= DANGER_OUT) {
    g.danger = false;
    if (g.dangerT >= DANGER_MIN) comeback(); else setDanger(false);
  }
}
function comeback() {
  g.comebacks++;
  const bonus = 500 * g.level;
  const fire = () => {
    if (state !== 'play') return;
    addScore(bonus); g.pop = 1;
    showBanner('COMEBACK!', '+' + money(bonus) + ' BONUS', '#2bf0ff'); sfx.chaching(); coinBurst(cx0(), cy0(), 26);
    const c = L.cell, cx = L.bx + c * 5, cy = L.by + c * 10;
    floatText('+' + money(bonus), cx, cy + c * 2.5, '#7dffb0', Math.min(c * 1.3, W * 0.1), 1.8);
    flashA = 0.5; shake(0.35, 9);
    const cols = ['#2bf0ff', '#3dff7a', '#7dffb0', '#00E5FF', '#1DE9B6', '#ffffff'];
    for (let i = 0; i < 110; i++) { const a = rand(0, 6.28), v = rand(160, 640); part(cx, cy, Math.cos(a) * v, Math.sin(a) * v - 120, rand(0.6, 1.3), rand(4, 9), cols[i % 6], 420, i % 3 === 0 ? 1 : 0); }
    ring(cx, cy, c * 10, 0, '#3dff7a'); ring(cx, cy, c * 6, 0, '#2bf0ff');
  };
  if (aok() && ensureEngine()) {
    const t = M.timer ? nextBeatTime() : A.ctx.currentTime + 0.05;
    const hit = (xmUsable(M.track) && xmFanfare(M.track, t)) || fanfare(M.E, M.track, t);
    M.fanAt = t; M.E.danger = false; M.danger = false;
    // crossfade back to the normal track once the impact lands
    const E = M.E; E.dangXf.gain.cancelScheduledValues(t); E.normXf.gain.cancelScheduledValues(t);
    E.normXf.gain.setTargetAtTime(0.25, t, 0.03); E.dangXf.gain.setTargetAtTime(0, t, 0.05);
    E.normXf.gain.setTargetAtTime(1, hit, 0.7);
    pendFX = { at: t, fire };
  } else { setDanger(false); fire(); }
}
function updatePending() {
  const now = A.ctx ? A.ctx.currentTime : 0;
  if (pendBanner && (!A.ctx || !M.timer || now >= pendBanner.at - 0.03)) { const p = pendBanner; pendBanner = null; p.show(); }
  if (pendFX && (!A.ctx || now >= pendFX.at - 0.02)) { const p = pendFX; pendFX = null; p.fire(); }
}
function drawDanger() {
  if (!g.danger || state !== 'play') return;
  const c = L.cell, x = L.bx, y = L.by, w = c * COLS, h = c * VIS, k = 0.5 + 0.5 * Math.sin(T * 9);
  ctx.save();
  const gr = ctx.createLinearGradient(0, y, 0, y + c * 5);
  gr.addColorStop(0, 'rgba(255,40,60,' + (0.18 + 0.22 * k) + ')'); gr.addColorStop(1, 'rgba(255,40,60,0)');
  ctx.fillStyle = gr; ctx.fillRect(x, y, w, c * 5);
  ctx.restore();
  paintFrame(true, k);
  txt('DANGER!', x + w / 2, y + c * 1.1, Math.min(c * 0.95, 30) * (1 + 0.06 * k), '#ff4050', '#2a0008');
}
// ---------------------------------------------------------------- layout + caches
let sprites = [];
const cache = {};
function layout() {
  W = window.innerWidth; H = window.innerHeight;
  const dprCap = qual >= 2 ? 1 : qual >= 1 ? 1.5 : 2; // phones stay near 2; adaptive steps drop the backing store
  DPR = Math.min(window.devicePixelRatio || 1, dprCap);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const cs = getComputedStyle(safeEl);
  safe.t = parseFloat(cs.paddingTop) || 0; safe.r = parseFloat(cs.paddingRight) || 0;
  safe.b = parseFloat(cs.paddingBottom) || 0; safe.l = parseFloat(cs.paddingLeft) || 0;
  L.top = safe.t + 6; L.bot = H - safe.b - 6; L.left = safe.l + 8; L.right = W - safe.r - 8;
  L.hudH = Math.max(50, Math.min(64, H * 0.075));
  L.ctrlH = settings.buttons ? Math.max(56, Math.min(78, H * 0.09)) : 0;
  const availW = L.right - L.left;
  const availH = (L.bot - L.ctrlH - (L.ctrlH ? 10 : 0)) - (L.top + L.hudH) - 6;
  const cell = Math.max(8, Math.floor(Math.min(availW / (COLS + 3.8), availH / VIS)));
  L.cell = cell;
  const bw = cell * COLS, sw = cell * 3.8, bh = cell * VIS;
  L.bx = Math.round(L.left + (availW - (bw + sw)) / 2);
  L.by = Math.round(L.top + L.hudH + (availH - bh) / 2);
  L.sx = L.bx + bw + cell * 0.45; L.sw = cell * 3.35;
  buildSprites(); makeCaches();
  for (const k in wobbleW) delete wobbleW[k];
  for (const k in letterCache) delete letterCache[k];
  for (const k in btnCache) delete btnCache[k];
  for (const k in textCache) delete textCache[k];
  for (const k in warmedWords) delete warmedWords[k];
  neonStatic = null; cache.neonGrid = null; cache.startGrid = null;
}
function buildSprites() { const s = Math.max(4, Math.round(L.cell * DPR)); const st = makeSpriteSet(wallet.skin, s); if (settings.cb) cbSymbols(st, s); sprites = roundSet(st, s); cache.sock = null; }
function roundSet(set, s) { // v28 circular look: every cell sprite becomes a round glossy bubble (symbols stay centered and readable)
  return set.map((o) => { const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), m = s / 2, r = s * 0.47;
    x.save(); x.beginPath(); x.arc(m, m, r, 0, 7); x.clip(); x.drawImage(o, -s * 0.04, -s * 0.04, s * 1.08, s * 1.08);
    const gr = x.createRadialGradient(m - r * 0.38, m - r * 0.42, r * 0.04, m, m, r); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.1)'); gr.addColorStop(0.78, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.38)');
    x.fillStyle = gr; x.fillRect(0, 0, s, s); x.restore();
    x.lineWidth = Math.max(1, s * 0.045); x.strokeStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.arc(m, m, r, 0, 7); x.stroke(); return c; }); }
function sockets(c) { // cached circular cell sockets for the board
  if (cache.sock && cache.sock.c === c) return cache.sock.cv; const cv2 = document.createElement('canvas'), d = DPR; cv2.width = Math.ceil(c * COLS * d); cv2.height = Math.ceil(c * VIS * d);
  const x = cv2.getContext('2d'); x.scale(d, d); x.lineWidth = 1;
  for (let yy = 0; yy < VIS; yy++) for (let xx = 0; xx < COLS; xx++) { x.beginPath(); x.arc(xx * c + c / 2, yy * c + c / 2, c * 0.43, 0, 7); x.fillStyle = 'rgba(0,0,0,0.28)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.08)'; x.stroke(); }
  cache.sock = { c, cv: cv2 }; return cv2; }
function makeSpriteSet(skin, s) {
  const base = ['#3D8BFF', '#FFD23F', '#FF4FA3', '#2EE6A6', '#FF8A1F', 'RAINBOW', '#8d99a6', '#2a2140', '#ffffff'];
  const set = base.map((c, idx) => {
    if (idx <= 4 && skin && skin !== 'classic') return skinBlock(skin, c, idx, s);
    const o = document.createElement('canvas'); o.width = o.height = s;
    const x = o.getContext('2d'), b = Math.max(2, s * 0.14), m = s / 2;
    if (c === 'RAINBOW') {
      const rc = ['#ff4050', '#ff8c1a', '#ffd91a', '#40f259', '#1ae6ff', '#b84dff'];
      rc.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * s / 6, s, s / 6 + 1); });
    } else { x.fillStyle = c; x.fillRect(0, 0, s, s); }
    x.fillStyle = 'rgba(255,255,255,0.42)';
    x.beginPath(); x.moveTo(0, 0); x.lineTo(s, 0); x.lineTo(s - b, b); x.lineTo(b, b); x.lineTo(b, s - b); x.lineTo(0, s); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.35)';
    x.beginPath(); x.moveTo(s, s); x.lineTo(0, s); x.lineTo(b, s - b); x.lineTo(s - b, s - b); x.lineTo(s - b, b); x.lineTo(s, 0); x.fill();
    // colorblind-friendly symbol per color
    x.save(); x.translate(m, m); const r = s * 0.2;
    x.fillStyle = 'rgba(0,0,0,0.38)'; x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = Math.max(1, s * 0.035);
    const star = (pts, ro, ri) => { x.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pts, rr2 = i % 2 ? ri : ro; x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } x.closePath(); };
    switch (idx) {
      case 0: x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); break;
      case 1: x.beginPath(); x.moveTo(0, -r * 1.1); x.lineTo(r * 1.05, r * 0.8); x.lineTo(-r * 1.05, r * 0.8); x.closePath(); break;
      case 2: x.beginPath(); x.moveTo(0, -r * 1.15); x.lineTo(r * 0.85, 0); x.lineTo(0, r * 1.15); x.lineTo(-r * 0.85, 0); x.closePath(); break;
      case 3: x.beginPath(); { const a = r * 0.38, bb = r * 1.05; x.moveTo(-a, -bb); x.lineTo(a, -bb); x.lineTo(a, -a); x.lineTo(bb, -a); x.lineTo(bb, a); x.lineTo(a, a); x.lineTo(a, bb); x.lineTo(-a, bb); x.lineTo(-a, a); x.lineTo(-bb, a); x.lineTo(-bb, -a); x.lineTo(-a, -a); x.closePath(); } break;
      case 4: star(5, r * 1.15, r * 0.5); break;
      case 5: x.fillStyle = 'rgba(255,255,255,0.9)'; x.strokeStyle = 'rgba(0,0,0,0.6)'; star(5, r * 1.25, r * 0.55); break;
      case 6: x.restore(); x.save(); { // steel girder: I-beam with an X truss and rivets
        x.fillStyle = '#5b6672'; x.fillRect(0, s * 0.12, s, s * 0.12); x.fillRect(0, s * 0.76, s, s * 0.12);
        x.strokeStyle = '#46505b'; x.lineWidth = Math.max(1.5, s * 0.08);
        x.beginPath(); x.moveTo(s * 0.12, s * 0.24); x.lineTo(s * 0.88, s * 0.76); x.moveTo(s * 0.88, s * 0.24); x.lineTo(s * 0.12, s * 0.76); x.stroke();
        x.fillStyle = '#d5dde5'; [[0.18, 0.18], [0.82, 0.18], [0.18, 0.82], [0.82, 0.82]].forEach(([u, v]) => { x.beginPath(); x.arc(s * u, s * v, s * 0.045, 0, 7); x.fill(); });
      } x.restore(); x.save(); x.beginPath(); break;
      case 7: x.restore(); x.save(); { // storm rock: dark slate with glowing electric cracks
        x.fillStyle = 'rgba(255,255,255,0.06)'; x.beginPath(); x.moveTo(s * 0.2, s * 0.15); x.lineTo(s * 0.5, s * 0.3); x.lineTo(s * 0.3, s * 0.55); x.fill();
        x.shadowColor = '#3dffd8'; x.shadowBlur = s * 0.15; x.strokeStyle = '#7cf7ff'; x.lineWidth = Math.max(1.2, s * 0.06);
        x.beginPath(); x.moveTo(s * 0.12, s * 0.35); x.lineTo(s * 0.42, s * 0.48); x.lineTo(s * 0.36, s * 0.86); x.moveTo(s * 0.42, s * 0.48); x.lineTo(s * 0.78, s * 0.3); x.lineTo(s * 0.9, s * 0.66); x.stroke();
      } x.restore(); x.save(); x.beginPath(); break;
      default: x.beginPath();
    }
    if (idx <= 5) { x.fill(); x.stroke(); }
    x.restore();
    x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = Math.max(1, s * 0.05); x.strokeRect(0, 0, s, s);
    return o;
  });
  set.push(bombSprite(s));
  extraSprites(set, base, s);
  return set;
}
// stage 6-10 cell sprites, derived from the current skin so they stay readable on every skin
// 10-14 dim (deep sea), 15-19 frozen, 20-24 cracked frozen, 25 spider web, 26 gear icon, 27 fog-hidden, 28 bat icon
function extraSprites(set, base, s) {
  const mk = (fn) => { const o = document.createElement('canvas'); o.width = o.height = s; fn(o.getContext('2d')); return o; };
  const lw = Math.max(1, s * 0.06);
  for (let i = 0; i < 5; i++) set.push(mk((x) => { // dim: sunk in darkness, faint dashed outline in its future color
    x.drawImage(set[i], 0, 0, s, s); x.fillStyle = 'rgba(1,6,24,0.74)'; x.fillRect(0, 0, s, s);
    x.setLineDash([s * 0.14, s * 0.1]); x.strokeStyle = base[i]; x.globalAlpha = 0.75; x.lineWidth = lw; x.strokeRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8); x.setLineDash([]); x.globalAlpha = 1;
    x.fillStyle = 'rgba(160,240,255,0.55)'; x.beginPath(); x.arc(s * 0.78, s * 0.22, s * 0.05, 0, 7); x.fill();
  }));
  const ice = (x, i, cracked) => {
    x.drawImage(set[i], 0, 0, s, s); x.fillStyle = 'rgba(200,245,255,0.5)'; x.fillRect(0, 0, s, s);
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.moveTo(s * 0.12, s * 0.5); x.lineTo(s * 0.5, s * 0.12); x.lineTo(s * 0.62, s * 0.12); x.lineTo(s * 0.12, s * 0.62); x.fill();
    x.beginPath(); x.moveTo(s * 0.55, s * 0.88); x.lineTo(s * 0.88, s * 0.55); x.lineTo(s * 0.88, s * 0.62); x.lineTo(s * 0.62, s * 0.88); x.fill();
    x.strokeStyle = '#e6fbff'; x.lineWidth = Math.max(1.5, s * 0.09); x.strokeRect(s * 0.05, s * 0.05, s * 0.9, s * 0.9);
    x.strokeStyle = 'rgba(40,120,170,0.8)'; x.lineWidth = Math.max(1, s * 0.035); x.strokeRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8);
    if (cracked) { x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1.2, s * 0.06); x.beginPath(); x.moveTo(s * 0.18, s * 0.2); x.lineTo(s * 0.45, s * 0.45); x.lineTo(s * 0.38, s * 0.7); x.lineTo(s * 0.55, s * 0.9); x.moveTo(s * 0.45, s * 0.45); x.lineTo(s * 0.8, s * 0.32); x.moveTo(s * 0.45, s * 0.45); x.lineTo(s * 0.7, s * 0.66); x.stroke(); x.strokeStyle = 'rgba(20,60,90,0.7)'; x.lineWidth = Math.max(1, s * 0.025); x.stroke(); }
  };
  for (let i = 0; i < 5; i++) set.push(mk((x) => ice(x, i, false)));
  for (let i = 0; i < 5; i++) set.push(mk((x) => ice(x, i, true)));
  set.push(mk((x) => { // spider web
    x.fillStyle = '#191626'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(230,230,255,0.85)'; x.lineWidth = Math.max(0.8, s * 0.03); const m = s / 2;
    x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.moveTo(m, m); x.lineTo(m + Math.cos(a) * s * 0.7, m + Math.sin(a) * s * 0.7); } x.stroke();
    for (const r of [0.14, 0.26, 0.38]) { x.beginPath(); for (let k = 0; k <= 8; k++) { const a = k * Math.PI / 4, a2 = (k - 0.5) * Math.PI / 4; if (k) x.quadraticCurveTo(m + Math.cos(a2) * s * r * 0.75, m + Math.sin(a2) * s * r * 0.75, m + Math.cos(a) * s * r, m + Math.sin(a) * s * r); else x.moveTo(m + s * r, m); } x.stroke(); }
    x.fillStyle = '#000'; x.beginPath(); x.arc(s * 0.68, s * 0.3, s * 0.08, 0, 7); x.fill(); x.fillStyle = '#ff3355'; x.fillRect(s * 0.66, s * 0.29, s * 0.04, s * 0.03);
    x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = Math.max(1, s * 0.05); x.strokeRect(0, 0, s, s);
  }));
  set.push(mk((x) => { // gear icon
    x.fillStyle = '#2a1a0e'; x.fillRect(0, 0, s, s); x.translate(s / 2, s / 2); x.fillStyle = '#ffb347'; x.beginPath();
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, r = k % 2 ? s * 0.3 : s * 0.42; x.lineTo(Math.cos(a - 0.12) * r, Math.sin(a - 0.12) * r); x.lineTo(Math.cos(a + 0.12) * r, Math.sin(a + 0.12) * r); }
    x.closePath(); x.fill(); x.fillStyle = '#2a1a0e'; x.beginPath(); x.arc(0, 0, s * 0.12, 0, 7); x.fill(); x.setTransform(1, 0, 0, 1, 0, 0);
  }));
  set.push(mk((x) => { // fog-hidden block
    x.fillStyle = '#56636b'; x.fillRect(0, 0, s, s); x.fillStyle = 'rgba(220,240,230,0.35)';
    for (const [a, b, r] of [[0.3, 0.35, 0.22], [0.62, 0.3, 0.2], [0.5, 0.62, 0.26]]) { x.beginPath(); x.arc(s * a, s * b, s * r, 0, 7); x.fill(); }
    x.font = 'bold ' + Math.round(s * 0.55) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(20,30,35,0.55)'; x.fillText('?', s / 2, s * 0.54);
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = Math.max(1, s * 0.05); x.strokeRect(0, 0, s, s);
  }));
  set.push(mk((x) => { x.fillStyle = '#2a0614'; x.fillRect(0, 0, s, s); x.translate(s / 2, s * 0.55); batPath(x, s * 0.42, 0.6); x.fillStyle = '#0a0006'; x.fill(); x.fillStyle = '#ff3355'; x.fillRect(-s * 0.07, -s * 0.06, s * 0.04, s * 0.04); x.fillRect(s * 0.03, -s * 0.06, s * 0.04, s * 0.04); x.setTransform(1, 0, 0, 1, 0, 0); }));
}
// bat silhouette centered at the origin, span 2*r, flap 0..1 (wing tips up/down)
function batPath(x, r, flap) {
  const up = (flap - 0.5) * r * 1.1;
  x.beginPath(); x.moveTo(0, -r * 0.18);
  x.quadraticCurveTo(r * 0.35, -r * 0.3 - up * 0.4, r, -up); x.quadraticCurveTo(r * 0.8, r * 0.05 - up * 0.3, r * 0.62, r * 0.12 - up * 0.2);
  x.quadraticCurveTo(r * 0.45, r * 0.02, r * 0.32, r * 0.2); x.quadraticCurveTo(r * 0.2, r * 0.1, 0, r * 0.3);
  x.quadraticCurveTo(-r * 0.2, r * 0.1, -r * 0.32, r * 0.2); x.quadraticCurveTo(-r * 0.45, r * 0.02, -r * 0.62, r * 0.12 - up * 0.2);
  x.quadraticCurveTo(-r * 0.8, r * 0.05 - up * 0.3, -r, -up); x.quadraticCurveTo(-r * 0.35, -r * 0.3 - up * 0.4, 0, -r * 0.18);
  x.moveTo(-r * 0.12, -r * 0.16); x.lineTo(-r * 0.08, -r * 0.34); x.lineTo(-r * 0.02, -r * 0.18); x.lineTo(r * 0.02, -r * 0.18); x.lineTo(r * 0.08, -r * 0.34); x.lineTo(r * 0.12, -r * 0.16); x.closePath();
}
function lg(y0, y1, stops) { const gr = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, c]) => gr.addColorStop(k, c)); return gr; }
function makeCaches() {
  cache.neon = lg(0, H * 0.62, [[0, '#0d0221'], [0.55, '#3a0b5e'], [1, '#ff2bd6']]);
  cache.sun = lg(H * 0.4, H * 0.62, [[0, '#ffe66d'], [1, '#ff2b8a']]);
  cache.menuWash = lg(0, H, [[0, 'rgba(0,229,255,0.28)'], [0.5, 'rgba(29,233,182,0.18)'], [1, 'rgba(41,121,255,0.32)']]);
  cache.space = lg(0, H, [[0, '#02010a'], [0.6, '#0b0b2e'], [1, '#1d0b3a']]);
  cache.jungle = lg(0, H, [[0, '#021a0e'], [0.5, '#063b1f'], [1, '#0b5a28']]);
  cache.volc = lg(0, H, [[0, '#120000'], [0.55, '#4a0800'], [1, '#c43500']]);
  cache.lava = lg(H * 0.85, H, [[0, '#ffb000'], [1, '#ff3b00']]);
  const pc = ctx.createRadialGradient(W * 0.78 - 20, H * 0.18 - 20, 5, W * 0.78, H * 0.18, Math.min(W, H) * 0.14);
  pc.addColorStop(0, '#d9a3ff'); pc.addColorStop(1, '#3b1a6b'); cache.planet = pc;
  const p = document.createElement('canvas'); p.width = 4; p.height = 4;
  const px = p.getContext('2d'); px.fillStyle = 'rgba(0,0,0,0.35)'; px.fillRect(0, 2, 4, 2);
  cache.scan = ctx.createPattern(p, 'repeat');
  initBG();
}
function drawBlock(i, x, y, s) { ctx.drawImage(sprites[i], x, y, s, s); }

// ---------------------------------------------------------------- wallet, editions, store catalog
// Scores are dollars. Each game's dollars are banked into a persistent wallet at game over.
const PU = [
  { id: 'wipe', name: 'ROW WIPE', desc: 'Laser-sweeps the bottom row away', price: 1000 },
  { id: 'bomb', name: 'BOMB BLOCK', desc: 'Next piece is a bomb: blasts 3x3', price: 2000 },
];
const SHOP_BG = [
  { id: 'auto', name: 'STAGE THEMES', price: 0, bg: -1 }, { id: 'tropical', name: 'TROPICAL TIDES', price: 0, bg: 0 },
  { id: 'sewer', name: 'SEWER LAIR', price: 5000, bg: 1 }, { id: 'metro', name: 'NEO METROPOLIS', price: 7500, bg: 2 },
  { id: 'storm', name: 'STORM PLANET', price: 10000, bg: 3 }, { id: 'hole', name: 'EVENT HORIZON', price: 12500, bg: 4 },
  { id: 'abyss', name: 'DEEP SEA ABYSS', price: 15000, bg: 9 }, { id: 'caverns', name: 'CRYSTAL CAVERNS', price: 17500, bg: 10 },
  { id: 'clock', name: 'CLOCKWORK FACTORY', price: 20000, bg: 11 },   { id: 'haunted', name: 'HAUNTED FOREST', price: 22500, bg: 12 },
  { id: 'park', name: 'TOMORROW PARK', price: 26000, bg: 16 },
  { id: 'aqua', name: 'SUNKEN SIXTIES', price: 29000, bg: 17 },
  { id: 'castle', name: 'SOLARIS KEEP', price: 32000, bg: 18 },
  { id: 'tomb', name: "VAMPIRE'S TOMB", price: 35000, bg: 13 },
  { id: 'candy', name: 'CANDY LAND', price: 20000, bg: 6, ex: 1 }, { id: 'arcade', name: 'RETRO ARCADE', price: 25000, bg: 7, ex: 1 },
  { id: 'desert', name: 'SUNSET DESERT', price: 30000, bg: 8, ex: 1 },
];
const SHOP_SKIN = [
  { id: 'classic', name: 'CLASSIC GLOSSY', price: 0 }, { id: 'neon', name: 'NEON OUTLINE', price: 8000 },
  { id: 'pixel', name: 'PIXEL RETRO', price: 10000 }, { id: 'jelly', name: 'JELLY', price: 15000 }, { id: 'gem', name: 'GEMSTONE', price: 40000 },
];
const START_CASH = { free: 0, full: 1000 };
const GENRES = [
  { id: 'vapor', name: 'VAPORWAVE', price: 0, blurb: 'The per-stage soundtrack' },
  { id: 'rock', name: 'INDIE ROCK', price: 8000, blurb: 'Each world keeps its own rock song' },
  { id: 'techno', name: 'TECHNO', price: 15000, blurb: 'Each screen and stage keeps its own electropop song' },
];
function loadWallet() {
  const w = Object.assign({ cash: 0, edition: 'free', grants: {}, inv: {}, bgs: [], bg: 'auto', skins: [], skin: 'classic', banked: 0, games: 0, tunes: ['vapor'], music: 'vapor' }, store.get('bb_wallet', {}));
  w.cash = Math.max(0, Math.floor(+w.cash || 0)); w.inv = Object.assign({ wipe: 0, bomb: 0 }, w.inv); w.grants = w.grants || {};
  ['auto', 'tropical'].forEach((id) => { if (w.bgs.indexOf(id) < 0) w.bgs.push(id); }); if (w.skins.indexOf('classic') < 0) w.skins.push('classic');
  if (!Array.isArray(w.tunes)) w.tunes = ['vapor']; if (w.tunes.indexOf('vapor') < 0) w.tunes.unshift('vapor');
  w.tunes = w.tunes.filter((id) => id !== 'classical' && id !== 'pop');
  if (w.music === 'classical' || w.music === 'pop' || !GENRES.some((g0) => g0.id === w.music)) w.music = 'vapor';
  if (w.edition !== 'full') w.edition = 'free';
  return w;
}
let wallet = loadWallet();
const saveWallet = () => { if (SANDBOX) return; store.set('bb_wallet', wallet); };
// ---- edition hooks (no real payments or ads exist yet)
// v27: editions can't be switched from the URL or the logo on the live site. DEV_HOST (localhost / 127.0.0.1 / file://) keeps
// the old ?edition= and 5-tap test paths. Anywhere, ?preview=full previews the FULL edition for this page load only:
// nothing is saved, no $1,000 bonus, no ads; the badge reads PREVIEW.
const DEV_HOST = (() => { try { return location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); } catch (e) { return false; } })();
const PREVIEW_FULL = (() => { try { return new URLSearchParams(location.search).get('preview') === 'full'; } catch (e) { return false; } })();
function isFullEdition() { return wallet.edition === 'full' || PREVIEW_FULL; }
// One-time FULL starting bonus. Also called when a FREE player upgrades. Safe to call repeatedly.
function grantFullEditionBonus() { if (wallet.grants.full) return false; wallet.grants.full = true; wallet.cash += START_CASH.full; saveWallet(); return true; }
function applyEditionGrant() {
  if (wallet.edition === 'full') return grantFullEditionBonus(); // the real edition only, never the preview
  if (!wallet.grants.free) { wallet.grants.free = true; wallet.cash += START_CASH.free; saveWallet(); }
  return false;
}
function setEdition(e) { wallet.edition = e === 'full' ? 'full' : 'free'; const granted = applyEditionGrant(); saveWallet(); return granted; }
const IAP = { // v28: editions come from store purchases only (Unity: IStoreService). The web build has no store: buy in the app,
  // or use ?preview=full to try FULL for one page load. restore() asks the store for owned products.
  available: false, product: 'full_edition',
  purchaseFullEdition() { return Promise.resolve(false); },
  restore() { return Promise.resolve(false); },
};
function maybeShowAd(where) { // v28: FREE = one skippable ad card at game over only (never during play or bosses); FULL = no ads
  if (isFullEdition() || where !== 'gameover') return false;
  BB_ADS.requests++; BB_ADS.last = where; return false;
}
const BB_ADS = { requests: 0, last: null, shown: 0 };
let adSkip = 2, adT = 0;
(function initEdition() {
  if (DEV_HOST) { try { const q = new URLSearchParams(location.search).get('edition'); if (q === 'full' || q === 'free') wallet.edition = q; } catch (e) { /* ignore */ } } // v27: dev hosts only
  applyEditionGrant(); saveWallet();
  // ?music=rock or ?music=techno selects that bed and the full edition for this visit only. saveWallet is a no-op while SANDBOX.
  // ?music=classical and ?music=pop are gone: fall back to vaporwave for this visit.
  if (TEST_MUSIC === 'rock' || TEST_MUSIC === 'techno') {
    wallet.edition = 'full';
    if (wallet.tunes.indexOf(TEST_MUSIC) < 0) wallet.tunes.push(TEST_MUSIC);
    wallet.music = TEST_MUSIC;
  } else if (TEST_MUSIC === 'classical' || TEST_MUSIC === 'pop') {
    wallet.music = 'vapor';
  }
})();
function canAfford(p) { return wallet.cash >= p; }
let shop = { tab: 0, shake: 0, msg: null, modal: null, thumbs: {}, thumbQ: [] };
function noCash() {
  shop.shake = 0.5; shop.msg = { t: 0, text: 'Not enough cash!' }; shake(0.3, 6);
  if (aok()) { tone(150, 0.18, 'sawtooth', 0.14, { lp: 700 }); tone(110, 0.3, 'sawtooth', 0.14, { lp: 600, when: anow() + 0.16 }); }
}
function spend(p) {
  if (!canAfford(p)) { noCash(); return false; }
  wallet.cash -= p; saveWallet(); sfx.chaching(); shop.msg = { t: 0, text: '-' + money(p), good: true };
  return true;
}
function buyPU(id) { const it = PU.find((p) => p.id === id); if (!spend(it.price)) return false; wallet.inv[id]++; saveWallet(); return true; }
function buyBG(id) {
  const it = SHOP_BG.find((b) => b.id === id);
  if (wallet.bgs.indexOf(id) >= 0) { wallet.bg = id; saveWallet(); sfx.blip(); return true; }
  if (!spend(it.price)) return false; wallet.bgs.push(id); wallet.bg = id; saveWallet(); return true;
}
function buySkin(id) {
  const it = SHOP_SKIN.find((b) => b.id === id);
  if (wallet.skins.indexOf(id) < 0) { if (!spend(it.price)) return false; wallet.skins.push(id); } else sfx.blip();
  wallet.skin = id; saveWallet(); buildSprites(); return true;
}
function buyTune(id) {
  const it = GENRES.find((g0) => g0.id === id); if (!it) return false;
  const owned = wallet.tunes.indexOf(id) >= 0;
  if (!owned) {
    if (wallet.edition !== 'full') { shop.shake = 0.6; shop.msg = { t: 0, text: 'REQUIRES FULL VERSION' }; sfx.blip(); return false; }
    if (!spend(it.price)) return false; wallet.tunes.push(id);
  } else sfx.blip();
  wallet.music = id; saveWallet();
  if (id === 'vapor' && GP.live) { genreStop(); if (XM.src) xmStopLoop(A.ctx.currentTime, 0.1); }
  return true;
}
const STAGE_BG = [0, 1, 2, 14, 3, 4, 9, 15, 10, 11, 12, 16, 17, 17, 18, 13, 13]; // boss stages reuse their world's backdrop
function bgFor(stageIdx) { const it = SHOP_BG.find((b) => b.id === wallet.bg); return it && it.bg >= 0 ? it.bg : STAGE_BG[stageIdx] || 0; }
function bankRun() {
  if (SANDBOX) { g.bank = null; return; } // test links leave the real wallet alone
  const amt = Math.max(0, Math.floor(g.score));
  const from = wallet.cash;
  wallet.cash += amt; wallet.banked += amt; wallet.games++; saveWallet();
  g.bank = { amt, from, t: 0 };
  maybeShowAd('gameover');
}
// ---- block skins (symbols stay on every skin so colors remain readable)
function shadeHex(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  return 'rgb(' + f(r) + ',' + f(gg) + ',' + f(b) + ')';
}
function symPath(x, idx, r) {
  const star = (pts, ro, ri) => { x.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pts, rr2 = i % 2 ? ri : ro; x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } x.closePath(); };
  switch (idx) {
    case 0: x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); break;
    case 1: x.beginPath(); x.moveTo(0, -r * 1.1); x.lineTo(r * 1.05, r * 0.8); x.lineTo(-r * 1.05, r * 0.8); x.closePath(); break;
    case 2: x.beginPath(); x.moveTo(0, -r * 1.15); x.lineTo(r * 0.85, 0); x.lineTo(0, r * 1.15); x.lineTo(-r * 0.85, 0); x.closePath(); break;
    case 3: x.beginPath(); { const a = r * 0.38, bb = r * 1.05; x.moveTo(-a, -bb); x.lineTo(a, -bb); x.lineTo(a, -a); x.lineTo(bb, -a); x.lineTo(bb, a); x.lineTo(a, a); x.lineTo(a, bb); x.lineTo(-a, bb); x.lineTo(-a, a); x.lineTo(-bb, a); x.lineTo(-bb, -a); x.lineTo(-a, -a); x.closePath(); } break;
    case 4: star(5, r * 1.15, r * 0.5); break;
    default: star(5, r * 1.25, r * 0.55);
  }
}
function skinBlock(skin, c, idx, s) {
  const o = document.createElement('canvas'); o.width = o.height = s;
  const x = o.getContext('2d'), m = s / 2, r = s * 0.2;
  if (skin === 'neon') {
    x.fillStyle = '#0b0a1c'; x.fillRect(0, 0, s, s);
    x.shadowColor = c; x.shadowBlur = s * 0.22; x.strokeStyle = c; x.lineWidth = Math.max(1.5, s * 0.1);
    x.strokeRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8);
    x.translate(m, m); symPath(x, idx, r * 1.05); x.fillStyle = shadeHex(c, -0.35); x.fill(); x.lineWidth = Math.max(1.2, s * 0.07); x.stroke();
  } else if (skin === 'pixel') {
    const n = 10, p = document.createElement('canvas'); p.width = p.height = n; const q = p.getContext('2d');
    q.fillStyle = c; q.fillRect(0, 0, n, n);
    q.fillStyle = shadeHex(c, 0.45); q.fillRect(0, 0, n, 1); q.fillRect(0, 0, 1, n);
    q.fillStyle = shadeHex(c, -0.45); q.fillRect(0, n - 1, n, 1); q.fillRect(n - 1, 0, 1, n);
    q.translate(n / 2, n / 2); symPath(q, idx, n * 0.24); q.fillStyle = 'rgba(0,0,0,0.5)'; q.fill();
    x.imageSmoothingEnabled = false; x.drawImage(p, 0, 0, s, s);
  } else if (skin === 'jelly') {
    const gr = x.createRadialGradient(m * 0.8, m * 0.7, s * 0.05, m, m, s * 0.75); gr.addColorStop(0, shadeHex(c, 0.35)); gr.addColorStop(1, shadeHex(c, -0.25));
    rrx(x, s * 0.04, s * 0.04, s * 0.92, s * 0.92, s * 0.3); x.fillStyle = gr; x.fill(); x.strokeStyle = shadeHex(c, -0.5); x.lineWidth = Math.max(1, s * 0.05); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.ellipse(s * 0.34, s * 0.24, s * 0.2, s * 0.09, -0.4, 0, 7); x.fill();
    x.beginPath(); x.arc(s * 0.72, s * 0.74, s * 0.045, 0, 7); x.fill();
    x.translate(m, m + s * 0.03); symPath(x, idx, r); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fill(); x.strokeStyle = shadeHex(c, -0.55); x.lineWidth = Math.max(1, s * 0.035); x.stroke();
  } else { // gemstone: faceted cut
    const i0 = s * 0.24, i1 = s - i0;
    const facet = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
    facet([[0, 0], [s, 0], [i1, i0], [i0, i0]], shadeHex(c, 0.5));
    facet([[0, 0], [i0, i0], [i0, i1], [0, s]], shadeHex(c, 0.22));
    facet([[s, 0], [s, s], [i1, i1], [i1, i0]], shadeHex(c, -0.22));
    facet([[0, s], [i0, i1], [i1, i1], [s, s]], shadeHex(c, -0.42));
    facet([[i0, i0], [i1, i0], [i1, i1], [i0, i1]], shadeHex(c, 0.1));
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1; x.strokeRect(i0, i0, i1 - i0, i1 - i0);
    x.save(); x.translate(m, m); symPath(x, idx, r * 0.85); x.fillStyle = 'rgba(0,0,0,0.4)'; x.fill(); x.restore();
    x.fillStyle = '#fff'; x.save(); x.translate(s * 0.76, s * 0.2); x.fillRect(-s * 0.09, -0.6, s * 0.18, 1.2); x.fillRect(-0.6, -s * 0.09, 1.2, s * 0.18); x.restore();
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.shadowBlur = 0;
  if (skin !== 'jelly') { x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = Math.max(1, s * 0.05); x.strokeRect(0, 0, s, s); }
  return o;
}
function rrx(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function bombSprite(s) {
  const o = document.createElement('canvas'); o.width = o.height = s; const x = o.getContext('2d'), m = s / 2;
  x.fillStyle = '#3a0010'; x.fillRect(0, 0, s, s);
  x.strokeStyle = '#ff4050'; x.lineWidth = Math.max(1.5, s * 0.08); x.strokeRect(s * 0.06, s * 0.06, s * 0.88, s * 0.88);
  const gr = x.createRadialGradient(m * 0.8, m * 0.85, s * 0.03, m, m * 1.1, s * 0.36); gr.addColorStop(0, '#666'); gr.addColorStop(1, '#0a0a0a');
  x.fillStyle = gr; x.beginPath(); x.arc(m, m * 1.12, s * 0.3, 0, 7); x.fill();
  x.fillStyle = '#444'; x.fillRect(m - s * 0.08, m * 1.12 - s * 0.38, s * 0.16, s * 0.1);
  x.strokeStyle = '#d9b26a'; x.lineWidth = Math.max(1, s * 0.05); x.beginPath(); x.moveTo(m, m * 1.12 - s * 0.38); x.quadraticCurveTo(m + s * 0.15, s * 0.1, m + s * 0.26, s * 0.14); x.stroke();
  x.fillStyle = '#ffe23d'; x.beginPath(); x.arc(m + s * 0.27, s * 0.14, s * 0.07, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.arc(m - s * 0.1, m * 1.0, s * 0.06, 0, 7); x.fill();
  return o;
}
// ---------------------------------------------------------------- backgrounds (one per stage + title)
// Static scenery is pre-rendered once per layout into offscreen canvases (BG.L); only moving parts are drawn per frame.
const BG = { stars: [], bld: [[], []], L: {}, lt: new Array(19).fill(0), draws: new Array(19).fill(0) };
const BSC = () => Math.min(DPR, 1.5);
function mkLayer(w, h, fn) {
  const s = BSC(), o = document.createElement('canvas');
  o.width = Math.max(1, Math.ceil(w * s)); o.height = Math.max(1, Math.ceil(h * s));
  const x = o.getContext('2d'); x.scale(s, s); fn(x, w, h); return o;
}
const lay = (key, w, h, fn) => BG.L[key] || (BG.L[key] = mkLayer(w, h, fn));
const lgx = (x, y0, y1, stops) => { const gr = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, c]) => gr.addColorStop(k, c)); return gr; };
const rgx = (x, cx, cy, r0, r1, stops) => { const gr = x.createRadialGradient(cx, cy, r0, cx, cy, r1); stops.forEach(([k, c]) => gr.addColorStop(k, c)); return gr; };
function bgDt(i, t) { const d = Math.max(0, Math.min(0.1, t - BG.lt[i])); BG.lt[i] = t; BG.draws[i]++; return d; }
const colX = () => (L.sx ? L.sx + L.sw / 2 : W * 0.85);
function initBG() {
  BG.L = {}; BG.water = null; BG.sprinkles = BG.pix = BG.sand = null; if (typeof shop !== 'undefined') shop.thumbs = {};
  BG.stars = []; for (let i = 0; i < 150; i++) BG.stars.push({ x: Math.random(), y: Math.random(), z: rand(0.2, 1) });
  for (let l = 0; l < 2; l++) {
    const arr = []; let x = 0;
    while (x < W * 2 + 100) { const w = rand(30, 70) * (l ? 1.2 : 1); arr.push({ x, w, h: rand(0.1, 0.3) * H * (l ? 0.8 : 1.1) }); x += w + rand(2, 10); }
    arr.total = x; BG.bld[l] = arr;
  }
  // tropical
  BG.clouds = []; for (let i = 0; i < 6; i++) BG.clouds.push({ x: Math.random(), y: rand(0.015, 0.2), s: rand(0.6, 1.2), v: rand(5, 14), i: i % 3 });
  BG.spark = []; for (let i = 0; i < 28; i++) BG.spark.push({ x: Math.random(), y: rand(0.03, 0.95), p: rand(0, 6.28), f: rand(1.5, 3.5) });
  // sewer
  const wy = H * 0.8;
  BG.drips = [W * 0.07, W * 0.29, W * 0.5, W * 0.7, W * 0.9, W * 0.985].map((x, i) => ({ x, y0: i === 5 ? H * 0.6 + 8 : 41, y: 0, vy: 0, r: 0, ph: 'grow', w: rand(0.2, 2), gr: rand(0.8, 2.2) }));
  BG.rings = []; BG.splash = [];
  BG.gator = { x: colX(), wy, state: 'up', t: 0, nextBlink: rand(1.5, 3.5), blink: null, blinks: 0, doubles: 0, sinks: 0, nextSink: rand(16, 26), dy: 0 };
  // metropolis
  BG.cars = [];
  [[0.055, 0.5, 70], [0.2, 0.65, -110], [0.64, 0.8, 150], [0.93, 1, -210]].forEach(([y, s, v], li) => {
    for (let k = 0; k < 3; k++) BG.cars.push({ x: rand(0, W + 200) - 100, y: H * y + rand(-6, 6) * s, s, v: v * rand(0.85, 1.2), c: (li + k) % 2, lane: li });
  });
  BG.twinkle = [];
  // storm
  BG.dust = []; for (let i = 0; i < 70; i++) BG.dust.push({ x: Math.random() * W, y: Math.random() * H, v: rand(260, 720), len: rand(8, 30), a: i % 2 });
  BG.debris = []; for (let i = 0; i < 8; i++) BG.debris.push({ x: Math.random() * W, y: rand(0.3, 0.95) * H, v: rand(380, 760), r: rand(0, 6), vr: rand(-12, 12), s: rand(2.5, 6), p: rand(0, 6) });
  BG.plants = [];
  [[0.04, 70], [0.2, 46], [0.42, 60], [0.66, 52], [colX() / W - 0.06, 84], [colX() / W + 0.07, 58], [0.97, 66]].forEach(([x, h], i) => BG.plants.push({ x: x * W, h: h * Math.min(1.3, H / 664), p: i * 1.7, c: i % 2 }));
  BG.storm = BG.storm || { flashes: 0, thunders: 0 };
  BG.storm.next = BG.lt[3] + rand(2.5, 5); BG.storm.bolt = null; BG.storm.age = 9;
  // black hole
  BG.fall = []; for (let i = 0; i < 80; i++) BG.fall.push(newFaller(true));
  BG.hole = BG.hole || { pulse: 0, eaten: 0 };
  initBG2();
}
// surfers riding the swells (v13): paddle out, pop up, carve a breaking wave, then kick out or wipe out
const SURF_COL = [['#ff8a3d', '#fff3b0', '#ff3d7f'], ['#ffe23d', '#ff4f8b', '#1ae6ff'], ['#4dfff3', '#ffffff', '#ff8a3d'], ['#b46bff', '#ffe23d', '#40f259']];
function surfInit() {
  const n = fxLow() ? 2 : 3; BG.surf = { list: [], rides: 0, wipes: 0, crashes: 0, spray: [] };
  for (let i = 0; i < n; i++) BG.surf.list.push({ i, band: i === 1 ? 2 : 1, x: (0.15 + 0.7 * ((i * 0.37 + 0.2) % 1)) * W, dir: i % 2 ? -1 : 1, st: i === 0 ? 'ride' : 'paddle', t: 0, dur: i === 0 ? rand(3, 5) : rand(1.5, 4.5), sp: 0, ph: rand(0, 6), col: SURF_COL[i % SURF_COL.length] });
}
function surfStep(s, dt, u) {
  s.t += dt; const k = s.band === 2 ? 1 : 0.75;
  if (s.st === 'paddle') { s.sp = 13 * k; if (s.t > s.dur) { s.st = 'pop'; s.t = 0; s.dur = 0.4; } }
  else if (s.st === 'pop') { s.sp = 30 * k; if (s.t > s.dur) { s.st = 'ride'; s.t = 0; s.dur = rand(3.5, 6.5); BG.surf.rides++; ambEv('waves', 'crash', s.x); if (AMB.L && AMB.L.kind === 'waves') BG.surf.crashes++; } }
  else if (s.st === 'ride') { s.sp = (58 + 14 * Math.sin(s.t * 1.3 + s.ph)) * k; if (s.t > s.dur) { s.t = 0; if (Math.random() < 0.35) { s.st = 'wipe'; s.dur = 1; BG.surf.wipes++; } else { s.st = 'paddle'; s.dur = rand(3, 6); if (Math.random() < 0.5) s.dir = -s.dir; } } }
  else if (s.st === 'wipe') { s.sp = 18 * k * (1 - s.t); if (s.t > s.dur) { s.st = 'under'; s.t = 0; s.dur = 1.2; } }
  else if (s.st === 'under') { s.sp = 4; if (s.t > s.dur) { s.st = 'paddle'; s.t = 0; s.dur = rand(3, 6); s.dir = -s.dir; } }
  s.x += s.dir * s.sp * dt; const m = 8 * u; if (s.x < -m) s.x = W + m; if (s.x > W + m) s.x = -m;
}
function surfDraw(band, yAt, dt, t) {
  if (!BG.surf || BG.surf.w !== W) { surfInit(); BG.surf.w = W; }
  const S = BG.surf, low = fxLow();
  for (const s of S.list) {
    if (s.band !== band) continue;
    const k = band === 2 ? 1 : 0.75, u = Math.max(3.2, Math.min(W, H) * 0.0135) * k; surfStep(s, dt, u);
    const x = s.x, y0 = yAt(x), slope = (yAt(x + 4) - yAt(x - 4)) / 8;
    let lift = 0, ang = Math.atan(slope) * 0.8;
    if (s.st === 'ride' || s.st === 'pop') { // the breaking crest it rides: a white curl just behind the surfer
      const pr = s.st === 'pop' ? s.t / s.dur * 0.3 : Math.min(1, s.t / 0.6) * Math.min(1, (s.dur - s.t) / 0.6), cw = 16 * u * (0.5 + 0.5 * pr), ch = 3.2 * u * pr;
      lift = ch * 0.75 + Math.sin(s.t * 2.4 + s.ph) * u * 0.5; ang += Math.cos(s.t * 2.4 + s.ph) * 0.18 * pr - s.dir * 0.12 * pr;
      if (ch > 0.5) { ctx.save(); ctx.translate(x, y0); ctx.scale(s.dir, 1);
        ctx.fillStyle = band === 2 ? '#0f96c6' : '#1fbcd9'; ctx.beginPath(); ctx.moveTo(-cw, 1); ctx.quadraticCurveTo(-cw * 0.45, -ch * 1.3, 2 * u, -ch * 0.2); ctx.quadraticCurveTo(cw * 0.35, 0, cw * 0.6, 1); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1.2, u * 0.45); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-cw * 0.85, -ch * 0.35); ctx.quadraticCurveTo(-cw * 0.45, -ch * 1.3, -cw * 0.1, -ch * 1.05); ctx.quadraticCurveTo(-cw * 0.02, -ch * 0.7, -cw * 0.16, -ch * 0.45); ctx.stroke(); ctx.lineCap = 'butt';
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let j = 0; j < 5; j++) { const fx = -cw * (0.2 + j * 0.15), fy = -ch * (0.3 + 0.6 * Math.abs(Math.sin(t * 6 + j * 1.7))); ctx.fillRect(fx, fy, u * 0.5, u * 0.5); }
        ctx.restore();
        if (!low && Math.random() < dt * 14 && S.spray.length < 40) S.spray.push({ x: x - s.dir * u * 3, y: y0 - lift, vx: -s.dir * rand(10, 40) * k, vy: -rand(20, 60) * k, t: 0, r: u * 0.3 }); } }
    ctx.save(); ctx.translate(x, y0 - lift); ctx.rotate(ang); ctx.scale(s.dir * u, u);
    const [bc, stripe, shorts] = s.col, ink = '#123a4f';
    const board = () => { ctx.fillStyle = bc; ctx.beginPath(); ctx.moveTo(-3.6, -0.3); ctx.quadraticCurveTo(-3.6, 0.45, -2.6, 0.45); ctx.lineTo(2.8, 0.45); ctx.quadraticCurveTo(4.2, 0.1, 4.3, -0.7); ctx.quadraticCurveTo(3, -0.35, -2.6, -0.4); ctx.closePath(); ctx.fill(); ctx.fillStyle = stripe; ctx.fillRect(-2.2, -0.12, 4.6, 0.22); };
    const limb = (pts, w) => { ctx.lineWidth = w || 1.05; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke(); };
    ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (s.st === 'wipe' || s.st === 'under') {
      const q = s.st === 'wipe' ? Math.min(1, s.t / s.dur) : 1;
      ctx.save(); ctx.translate(2.5 * q, -Math.sin(Math.min(1, q * 1.3) * Math.PI) * 5 + (s.st === 'under' ? 0.3 : 0)); ctx.rotate(q * Math.PI * (s.st === 'under' ? 1 : 3.2)); board(); ctx.restore();
      if (s.st === 'wipe' && q < 0.75) { ctx.save(); ctx.translate(-1.5 * q, -3 + q * 4.5); ctx.rotate(-q * 4); ctx.globalAlpha = 1 - q / 0.75;
        limb([[-1.4, 1.6], [0, 0], [1.3, 1.8]]); limb([[0, 0], [0, -2.4]]); limb([[-1.8, -3.4], [0, -2.2], [1.9, -3.2]]); ctx.fillStyle = shorts; ctx.fillRect(-0.7, -0.6, 1.4, 0.9); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0, -3.2, 0.75, 0, 7); ctx.fill(); ctx.restore(); }
      if (q > 0.45 && q < 1 || s.st === 'under') { ctx.strokeStyle = 'rgba(255,255,255,' + (s.st === 'under' ? 0.5 * (1 - s.t / s.dur) : 0.9) + ')'; ctx.lineWidth = 0.4; const rr2 = s.st === 'under' ? 2 + s.t * 3 : (q - 0.45) * 7; ctx.beginPath(); ctx.ellipse(0, 0.4, rr2 * 1.6, rr2 * 0.35, 0, 0, 7); ctx.stroke(); }
      if (s.st === 'under' && s.t > s.dur * 0.6) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(-1, 0.1, 0.7, Math.PI, 0); ctx.fill(); } // head pops back up
      if (s.st === 'wipe' && q > 0.5 && q < 0.6 && !low) for (let j = 0; j < 6 && S.spray.length < 40; j++) S.spray.push({ x, y: y0, vx: rand(-40, 40) * k, vy: -rand(40, 90) * k, t: 0, r: u * 0.35 });
    } else {
      board();
      const sw = Math.sin(t * 5 + s.ph);
      const prone = { hd: [2.2, -1.25], sh: [1.3, -0.95], hip: [-1.2, -0.75], kn: [-2.4, -0.7], ft: [-3.3, -0.95], hb: [1.3 + Math.cos(t * 5 + s.ph) * 1.2, -0.6 + Math.sin(t * 5 + s.ph) * 0.9], hf: [1.3 - Math.cos(t * 5 + s.ph) * 1.2, -0.6 - Math.sin(t * 5 + s.ph) * 0.9] };
      const c = 0.35 + 0.25 * Math.sin(t * 2.4 + s.ph), stand = { hd: [1.15, -5.7 + c], sh: [0.75, -4.7 + c], hip: [-0.15, -2.9 + c * 0.8], kn: [0.9, -1.7 + c * 0.5], ft: [1.35, -0.45], kb: [-1.25, -1.7 + c * 0.5], fb: [-1.65, -0.45], hb: [-2.1, -4.3 + sw * 0.5], hf: [2.9, -4.5 - sw * 0.5] };
      const pk = s.st === 'pop' ? Math.min(1, s.t / s.dur) : s.st === 'ride' ? 1 : 0, e = pk * pk * (3 - 2 * pk), P = (a, b) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
      const hd = P(prone.hd, stand.hd), sh = P(prone.sh, stand.sh), hip = P(prone.hip, stand.hip);
      limb([hip, P(prone.kn, stand.kb), P(prone.ft, stand.fb)]); limb([hip, P(prone.kn, stand.kn), P(prone.ft, stand.ft)]);
      limb([hip, sh], 1.3); limb([sh, P(prone.hb, stand.hb)], 0.85); limb([sh, P(prone.hf, stand.hf)], 0.85);
      ctx.fillStyle = shorts; ctx.beginPath(); ctx.arc(hip[0], hip[1], 0.62, 0, 7); ctx.fill();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(hd[0], hd[1], 0.72, 0, 7); ctx.fill();
      if (pk < 0.5) { ctx.fillStyle = band === 2 ? 'rgba(15,150,198,0.85)' : 'rgba(31,188,217,0.85)'; ctx.beginPath(); ctx.ellipse(0, 0.35, 4.6, 0.55, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.ellipse(0, 0.2, 4.4 + Math.sin(t * 3) * 0.3, 0.45, 0, Math.PI, 0); ctx.stroke(); } // sits in the water while paddling
    }
    ctx.restore();
  }
  if (band === 2) { ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = S.spray.length - 1; i >= 0; i--) { const d = S.spray[i]; d.t += dt; d.vy += 160 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > 0.7) { S.spray.splice(i, 1); continue; } ctx.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2); } }
}
// ---- 1. TROPICAL TIDES
function bgTropical(t) {
  const dt = bgDt(0, t), hz = H * 0.66, cx = colX();
  ctx.drawImage(lay('tsky', W, H, (x) => {
    x.fillStyle = lgx(x, 0, hz, [[0, '#1593ff'], [0.5, '#5fd0ff'], [0.86, '#bdf4ff'], [1, '#fff0b8']]); x.fillRect(0, 0, W, hz + 1);
    const sx = W * 0.72, sy = H * 0.11, r = Math.min(W, H) * 0.075;
    x.fillStyle = rgx(x, sx, sy, r * 0.6, r * 5, [[0, 'rgba(255,250,210,0.95)'], [0.25, 'rgba(255,236,150,0.35)'], [1, 'rgba(255,236,150,0)']]); x.fillRect(0, 0, W, hz);
    x.fillStyle = '#fff8d0'; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
    x.fillStyle = 'rgba(40,130,140,0.5)'; x.beginPath(); x.ellipse(W * 0.14, hz, W * 0.2, H * 0.016, 0, Math.PI, 0); x.fill();
    x.beginPath(); x.ellipse(W * 0.42, hz, W * 0.08, H * 0.008, 0, Math.PI, 0); x.fill();
    x.fillStyle = lgx(x, hz, H, [[0, '#3fe0ea'], [0.2, '#14b4d4'], [1, '#03508a']]); x.fillRect(0, hz, W, H - hz);
  }), 0, 0, W, H);
  // slow sun rays
  ctx.save(); ctx.translate(W * 0.72, H * 0.11); ctx.rotate(t * 0.05); ctx.fillStyle = 'rgba(255,255,220,0.07)';
  for (let k = 0; k < 9; k++) { ctx.rotate(Math.PI * 2 / 9); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.9, -W * 0.07); ctx.lineTo(W * 0.9, W * 0.07); ctx.fill(); }
  ctx.restore();
  for (const c of BG.clouds) {
    const spr2 = lay('cloud' + c.i, 170, 64, (x) => {
      const puffs = [[40, 40, 22], [70, 30, 28], [102, 36, 24], [128, 44, 18], [58, 46, 18], [92, 48, 20]].map(([a, b, r]) => [a + c.i * 3, b, r * (1 - c.i * 0.08)]);
      x.fillStyle = 'rgba(160,200,230,0.55)'; puffs.forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b + 5, r, 0, 7); x.fill(); });
      x.fillStyle = '#ffffff'; puffs.forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
    });
    const span = W + 260, xx = ((c.x * span + t * c.v) % span) - 200;
    ctx.globalAlpha = 0.9; ctx.drawImage(spr2, xx, c.y * H, 170 * c.s, 64 * c.s); ctx.globalAlpha = 1;
  }
  // seagulls crossing the top every ~7 s
  const gp = t % 7.5;
  if (gp < 5.5) {
    ctx.strokeStyle = '#33475b'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
    for (let k = 0; k < 2; k++) {
      const gx = -30 + (W + 60) * (gp / 5.5) - k * 34, gy = H * (0.045 + k * 0.03) + Math.sin(t * 2 + k) * 5, f = Math.sin(t * 11 + k * 2) * 5, s = k ? 0.75 : 1;
      ctx.moveTo(gx - 10 * s, gy - f * s); ctx.quadraticCurveTo(gx - 4 * s, gy - 5 * s, gx, gy); ctx.quadraticCurveTo(gx + 4 * s, gy - 5 * s, gx + 10 * s, gy - f * s);
    }
    ctx.stroke(); ctx.lineCap = 'butt';
  }
  const band = (k) => {
    const base = hz + (H - hz) * [0.02, 0.17, 0.42, 0.74][k], A = [1.4, 3, 5, 7.5][k], lam = [36, 64, 104, 150][k], sp = [0.9, 1.3, 1.7, 2.1][k];
    const col = ['#45dfe9', '#1fbcd9', '#0f96c6', '#0a6ea8'][k];
    const yAt = (x) => base + A * Math.sin(x / lam * 6.283 + t * sp + k * 1.7) + A * 0.35 * Math.sin(x / lam * 15 - t * sp * 1.6);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, yAt(x));
    ctx.lineTo(W, H); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 + k * 0.1) + ')'; ctx.lineWidth = 1 + k * 0.6; ctx.beginPath();
    for (let x = 0; x <= W + 10; x += 10) { const y = yAt(x); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let x = 5; x <= W; x += 10) { const s = Math.sin(x / lam * 6.283 + t * sp + k * 1.7); if (s < -0.82) { const y = yAt(x); ctx.fillRect(x - 2 - k, y - 1, 4 + k * 2, 1.5 + k * 0.5); } }
    return yAt;
  };
  band(0);
  // island with two swaying palms
  const iy = hz + (H - hz) * 0.1, iw = Math.max(70, L.sw || 80);
  ctx.drawImage(lay('island', iw + 20, 40, (x) => {
    x.fillStyle = '#d9b86a'; x.beginPath(); x.ellipse(iw / 2 + 10, 30, iw / 2 + 6, 16, 0, Math.PI, 0); x.fill();
    x.fillStyle = '#f5dc94'; x.beginPath(); x.ellipse(iw / 2 + 8, 31, iw / 2 - 4, 12, 0, Math.PI, 0); x.fill();
    x.fillStyle = '#6b7a52'; x.beginPath(); x.arc(iw * 0.25, 28, 5, Math.PI, 0); x.arc(iw * 0.82, 29, 4, Math.PI, 0); x.fill();
    x.fillStyle = '#3f9e4a'; for (let k = 0; k < 7; k++) { const gx = 14 + k * iw / 7; x.beginPath(); x.moveTo(gx, 26); x.lineTo(gx + 3, 17 - (k % 3) * 2); x.lineTo(gx + 6, 26); x.fill(); }
  }), cx - iw / 2 - 10, iy - 30, iw + 20, 40);
  { // shoreline foam lapping around the island
    const W2 = BG.water || (BG.water = { tb: [], ts: [], sb: [], cur: [], splashes: 0, pops: 0, nextSp: 1 });
    const fx = cx - 2, rx = iw / 2 + 7, br = Math.sin(t * 1.6) * 2.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(fx, iy + 1, rx + br, 3.2, 0, 0, 7); ctx.stroke();
    for (let j = 0; j < 2; j++) { const k = (t * 0.45 + j * 0.5) % 1; ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - k)) + ')'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(fx, iy + 2 + k * 3, rx + 4 + k * 18, 3.5 + k * 4, 0, 0, Math.PI); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2 + t * 0.3, wob = Math.sin(t * 3 + j * 1.9) * 1.2; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * (rx + br + wob), iy + 1 + Math.sin(a) * 3.2, 1.6 + (j % 3) * 0.5, 0, 7); ctx.fill(); }
    W2.nextSp -= dt;
    if (W2.nextSp <= 0) { W2.nextSp = rand(1.4, 3.2); W2.splashes++; const side = Math.random() < 0.5 ? -1 : 1, sx = fx + side * (rx + rand(-4, 6)); for (let j = 0; j < 6 && W2.ts.length < 30; j++) W2.ts.push({ x: sx, y: iy + 1, vx: side * rand(5, 40), vy: rand(-90, -40), t: 0 }); }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = W2.ts.length - 1; i >= 0; i--) { const d = W2.ts[i]; d.t += dt; d.vy += 300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > iy + 3) { W2.ts.splice(i, 1); continue; } ctx.fillRect(d.x - 1, d.y - 1, 2.2, 2.2); }
  }
  [[-iw * 0.18, 92, -0.18, 0], [iw * 0.16, 70, 0.22, 2]].forEach(([ox, h, lean, p]) => {
    const sw = Math.sin(t * 1.3 + p) * 0.07 + Math.sin(t * 2.9 + p) * 0.025, ang = lean + sw;
    const bx = cx + ox, by = iy - 10, tx = bx + Math.sin(ang) * h, ty = by - Math.cos(ang) * h, mx = bx + Math.sin(ang * 0.4) * h * 0.5 - lean * 18, my = by - h * 0.55;
    ctx.strokeStyle = '#7a5532'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
    ctx.strokeStyle = '#a9794a'; ctx.lineWidth = 2; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.5 + sw * 2 + Math.sin(t * 3.1 + k + p) * 0.06, len = h * (0.42 + (k % 2) * 0.1);
      const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.5 + len * 0.45, qx = tx + Math.cos(a) * len * 0.55, qy = ty + Math.sin(a) * len * 0.55 - 8;
      ctx.fillStyle = k % 2 ? '#2f9d45' : '#3fbf55'; ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(qx - 6, qy - 6, ex, ey); ctx.quadraticCurveTo(qx + 6, qy + 6, tx, ty); ctx.fill();
    }
    ctx.fillStyle = '#5a3d1e'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(tx - 4 + k * 4, ty + 4, 3, 0, 7); ctx.fill(); }
  });
  const y1 = band(1); surfDraw(1, y1, dt, t);
  // fish jumping out of the water every ~9 s near the island
  const fp = t % 9, fy = hz + (H - hz) * 0.3;
  if (fp < 1.2) {
    const k = fp / 1.2, x0 = cx - 34 + hash(Math.floor(t / 9)) * 20, fx = x0 + k * 62, fyy = fy - Math.sin(k * Math.PI) * 64, ang = Math.atan2(-Math.cos(k * Math.PI) * 64 * Math.PI, 62);
    ctx.save(); ctx.translate(fx, fyy); ctx.rotate(-ang);
    ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 4.5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-15, -5); ctx.lineTo(-15, 5); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -1, 1.6, 0, 7); ctx.fill(); ctx.restore();
    for (const [sx0, kk] of [[x0, k], [x0 + 62, k - 0.85]]) if (kk >= 0 && kk < 0.4) {
      const a = 1 - kk / 0.4; ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(sx0, fy, 6 + kk * 40, 2 + kk * 10, 0, 0, 7); ctx.stroke();
    }
  }
  const y2 = band(2); surfDraw(2, y2, dt, t); band(3);
  { // shimmering sun-glitter column under the sun + little bubbles rising in the water
    const W2 = BG.water, sx = W * 0.72;
    for (let k = 0; k < 16; k++) {
      const y = hz + (H - hz) * (0.03 + k * 0.06), wv = (5 + k * 2.6) * (0.55 + 0.45 * Math.sin(t * 2.6 + k * 1.7)), a = 0.16 + 0.22 * Math.max(0, Math.sin(t * 3.7 + k * 2.3));
      ctx.fillStyle = 'rgba(255,250,215,' + a + ')'; ctx.fillRect(sx - wv + Math.sin(t * 1.1 + k * 2.1) * (2 + k * 1.2), y, wv * 2, 1.4 + k * 0.08);
    }
    if (W2.tb.length < 12 && Math.random() < dt * 3) W2.tb.push({ x: rand(0.03, 0.97) * W, y: H + 4, r: rand(1.2, 3.2), v: rand(18, 38), p: rand(0, 6) });
    ctx.strokeStyle = 'rgba(220,250,255,0.55)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = W2.tb.length - 1; i >= 0; i--) { const b = W2.tb[i]; b.y -= b.v * dt; if (b.y < hz + (H - hz) * 0.5) { W2.tb.splice(i, 1); continue; } const bx = b.x + Math.sin(t * 2.4 + b.p) * 3; ctx.moveTo(bx + b.r, b.y); ctx.arc(bx, b.y, b.r, 0, 7); }
    ctx.stroke();
  }
  // sun sparkles on the water
  for (const s of BG.spark) {
    const a = Math.pow(Math.max(0, Math.sin(t * s.f + s.p)), 10); if (a < 0.05) continue;
    const x = s.x * W, y = hz + (H - hz) * s.y, r = 2 + a * 4;
    ctx.fillStyle = 'rgba(255,255,240,' + a + ')'; ctx.fillRect(x - r, y - 0.6, r * 2, 1.2); ctx.fillRect(x - 0.6, y - r, 1.2, r * 2);
  }
}
// ---- 2. SEWER LAIR
function bgSewer(t) {
  const dt = bgDt(1, t), wy = H * 0.8, ax = W * 0.5, aw = W * 0.36, atop = H * 0.2;
  ctx.drawImage(lay('sewer', W, H, (x) => {
    x.fillStyle = '#1b201b'; x.fillRect(0, 0, W, H);
    const bh = 14, bw = 30;
    for (let r = 0; r * bh < wy + bh; r++) for (let c = -1; c * bw < W; c++) {
      const h = hash(r * 91.7 + c * 13.1), l = 34 + h * 22, gtint = 8 * hash(r * 3.1 + c);
      x.fillStyle = 'rgb(' + (l + 6 | 0) + ',' + (l + gtint | 0) + ',' + (l - 4 | 0) + ')';
      x.fillRect(c * bw + (r % 2) * bw / 2 + 1, r * bh + 1, bw - 2, bh - 2);
    }
    // grime streaks + moss near the waterline
    for (let i = 0; i < 26; i++) { const gx = hash(i * 7.3) * W, gw = 3 + hash(i) * 10; x.fillStyle = lgx(x, 0, wy, [[0, 'rgba(10,20,8,0)'], [0.4 + hash(i * 2) * 0.4, 'rgba(10,20,8,0.45)'], [1, 'rgba(20,40,10,0.7)']]); x.fillRect(gx, 40, gw, wy - 40); }
    x.fillStyle = lgx(x, wy - 40, wy, [[0, 'rgba(60,110,30,0)'], [1, 'rgba(60,110,30,0.65)']]); x.fillRect(0, wy - 40, W, 40);
    // main tunnel arch with depth
    const arch = (w, top, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(ax - w, wy); x.lineTo(ax - w, top + w); x.arc(ax, top + w, w, Math.PI, 0); x.lineTo(ax + w, wy); x.closePath(); x.fill(); };
    arch(aw + 12, atop - 12, '#2a2620');
    x.strokeStyle = '#141210'; x.lineWidth = 1.5;
    for (let k = 0; k <= 16; k++) { const a = Math.PI + k * Math.PI / 16; x.beginPath(); x.moveTo(ax + Math.cos(a) * aw, atop + aw + Math.sin(a) * aw); x.lineTo(ax + Math.cos(a) * (aw + 12), atop + aw + Math.sin(a) * (aw + 12)); x.stroke(); }
    arch(aw, atop, lgx(x, atop, wy, [[0, '#0b0f0b'], [1, '#050705']]));
    arch(aw * 0.62, atop + aw * 0.55, '#030403');
    arch(aw * 0.3, atop + aw * 1.0, '#010101');
    // pipes: top run, right run with elbow, left riser
    const pipe = (x0, y0, x1, y1, d, c1, c2) => {
      const hor = Math.abs(y1 - y0) < 1;
      x.fillStyle = hor ? lgx(x, y0 - d / 2, y0 + d / 2, [[0, c1], [0.45, c2], [1, '#0d100c']]) : c1;
      if (hor) x.fillRect(x0, y0 - d / 2, x1 - x0, d); else { const gr = x.createLinearGradient(x0 - d / 2, 0, x0 + d / 2, 0); gr.addColorStop(0, c1); gr.addColorStop(0.45, c2); gr.addColorStop(1, '#0d100c'); x.fillStyle = gr; x.fillRect(x0 - d / 2, y0, d, y1 - y0); }
      x.fillStyle = 'rgba(0,0,0,0.45)';
      if (hor) for (let px = x0 + 30; px < x1; px += 72) x.fillRect(px, y0 - d / 2 - 2, 6, d + 4); else for (let py = y0 + 30; py < y1; py += 72) x.fillRect(x0 - d / 2 - 2, py, d + 4, 6);
    };
    pipe(0, 34, W, 34, 14, '#4d5a44', '#8a9a74');
    pipe(L.sx ? L.sx - 6 : W * 0.7, H * 0.6, W, H * 0.6, 12, '#5a3f2a', '#9c6b43');
    pipe(W - 6, H * 0.6, W - 6, wy, 10, '#5a3f2a', '#9c6b43');
    pipe(7, 34, 7, wy, 12, '#3f4a39', '#748463');
    x.fillStyle = 'rgba(120,70,30,0.35)'; for (let i = 0; i < 6; i++) x.fillRect(hash(i * 5.5) * W, 41, 3, 20 + hash(i) * 40);
    // water
    x.fillStyle = lgx(x, wy, H, [[0, '#3c5f26'], [0.15, '#2a4a1c'], [1, '#0c1d0b']]); x.fillRect(0, wy, W, H - wy);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(ax, wy + 6, aw * 0.9, 10, 0, 0, 7); x.fill();
  }), 0, 0, W, H);
  // flickering caged lamps
  const glow = lay('sglow', 200, 300, (x) => { x.fillStyle = rgx(x, 100, 40, 4, 160, [[0, 'rgba(255,230,150,0.75)'], [0.3, 'rgba(220,200,110,0.22)'], [1, 'rgba(200,180,90,0)']]); x.fillRect(0, 0, 200, 300); });
  ctx.globalCompositeOperation = 'lighter';
  [W * 0.2, W * 0.52, W * 0.84].forEach((lx, i) => {
    const h = hash(Math.floor(t * (i === 1 ? 14 : 9)) + i * 37.3), f = h < (i === 1 ? 0.16 : 0.05) ? 0.12 : 0.75 + 0.12 * Math.sin(t * 23 + i * 2);
    ctx.globalAlpha = f; ctx.drawImage(glow, lx - 100, 12, 200, 300);
  });
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  [W * 0.2, W * 0.52, W * 0.84].forEach((lx) => { ctx.fillStyle = '#2b2b22'; ctx.fillRect(lx - 7, 41, 14, 4); ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.arc(lx, 50, 4.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#2b2b22'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(lx, 50, 6, 0, Math.PI); ctx.moveTo(lx, 45); ctx.lineTo(lx, 56); ctx.stroke(); });
  { // murky flow: slow current streaks drifting toward the tunnel side, bubbles that rise, sit and pop
    const W2 = BG.water || (BG.water = { tb: [], ts: [], sb: [], cur: [], splashes: 0, pops: 0, nextSp: 1 });
    if (!W2.cur.length) for (let i = 0; i < 16; i++) W2.cur.push({ x: Math.random() * W, f: hash(i * 3.7), len: rand(18, 60), v: rand(8, 22) });
    ctx.strokeStyle = 'rgba(160,215,115,0.3)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
    for (const c of W2.cur) {
      const y = wy + 8 + c.f * (H - wy - 14), sp = c.v * (0.6 + c.f * 0.8); c.x += sp * dt; if (c.x - c.len > W) { c.x = -rand(0, 40); c.len = rand(18, 60); }
      const yy = y + Math.sin(c.x * 0.03 + t * 0.6) * 1.5; ctx.moveTo(c.x - c.len, yy); ctx.quadraticCurveTo(c.x - c.len / 2, yy - 2, c.x, yy);
    }
    ctx.stroke(); ctx.lineCap = 'butt';
    if (W2.sb.length < 7 && Math.random() < dt * 0.9) W2.sb.push({ x: Math.random() < 0.6 && L.sx ? rand(L.sx, W - 10) : rand(0.05, 0.95) * W, y: wy + rand(14, 60), r: rand(2, 4.5), v: rand(16, 30), st: 'rise', t: 0 });
    for (let i = W2.sb.length - 1; i >= 0; i--) {
      const b = W2.sb[i]; b.t += dt; b.x += 6 * dt;
      if (b.st === 'rise') { b.y -= b.v * dt; if (b.y <= wy + 2) { b.y = wy + 1; b.st = 'float'; b.t = 0; b.life = rand(0.8, 2.4); } }
      else if (b.t > b.life) { W2.pops++; ambEv('deep', 'bubbles', b.x); if (BG.rings.length < 16) BG.rings.push({ x: b.x, y: wy + 2, t: 0, s: 0.6 }); W2.sb.splice(i, 1); continue; }
      const r = b.st === 'float' ? b.r * 1.3 : b.r;
      ctx.strokeStyle = 'rgba(180,230,140,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y, r, b.st === 'float' ? Math.PI : 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(230,255,200,0.5)'; ctx.fillRect(b.x - r * 0.45, b.y - r * 0.55, 1.4, 1.4);
    }
  }
  // gentle surface ripples
  ctx.strokeStyle = 'rgba(160,220,120,0.12)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let k = 0; k < 3; k++) { const yy = wy + 4 + k * (H - wy) / 4; for (let x = 0; x <= W; x += 14) { const y = yy + Math.sin(x * 0.045 + t * (0.8 + k * 0.2) + k) * (1.2 + k * 0.4); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }
  ctx.stroke();
  // drips
  for (const d of BG.drips) {
    if (d.ph === 'wait') { d.w -= dt; if (d.w <= 0) { d.ph = 'grow'; d.r = 0; } continue; }
    if (d.ph === 'grow') { d.r += dt * 3 / d.gr; if (d.r >= 3) { d.ph = 'fall'; d.y = d.y0 + 3; d.vy = 30; } }
    else { d.vy += 980 * dt; d.y += d.vy * dt; if (d.y >= wy) { ambEv('sewer', 'drip', d.x); d.ph = 'wait'; d.w = rand(0.3, 2.2); d.gr = rand(0.8, 2.4); if (BG.rings.length < 16) BG.rings.push({ x: d.x, y: wy + 2, t: 0, s: 1 }); for (let k = 0; k < 3 && BG.splash.length < 24; k++) BG.splash.push({ x: d.x, y: wy, vx: rand(-40, 40), vy: rand(-140, -70), t: 0 }); } }
    ctx.fillStyle = 'rgba(170,230,140,0.85)';
    if (d.ph === 'grow') { ctx.beginPath(); ctx.arc(d.x, d.y0 + d.r, d.r, 0, 7); ctx.fill(); }
    else { ctx.beginPath(); ctx.ellipse(d.x, d.y, 2.2, 3.6, 0, 0, 7); ctx.fill(); }
  }
  for (let i = BG.splash.length - 1; i >= 0; i--) { const s = BG.splash[i]; s.t += dt; s.vy += 600 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > wy + 2) { BG.splash.splice(i, 1); continue; } ctx.fillStyle = 'rgba(170,230,140,0.7)'; ctx.fillRect(s.x - 1, s.y - 1, 2, 2); }
  for (let i = BG.rings.length - 1; i >= 0; i--) { const r = BG.rings[i]; r.t += dt; const k = r.t / 1.1; if (k >= 1) { BG.rings.splice(i, 1); continue; } ctx.strokeStyle = 'rgba(190,240,150,' + (0.6 * (1 - k)) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(r.x, r.y, (3 + k * 26) * r.s, (1 + k * 6) * r.s, 0, 0, 7); ctx.stroke(); }
  drawGator(dt, t, wy);
}
function drawGator(dt, t, wy) {
  const gt = BG.gator; gt.t += dt;
  if (gt.state === 'up') {
    gt.nextBlink -= dt; gt.nextSink -= dt;
    if (!gt.blink && gt.nextBlink <= 0) {
      const dbl = Math.random() < 0.3;
      gt.blink = { t: 0, d: dbl ? 0.85 : rand(0.16, 0.26), dbl }; gt.blinks++; if (dbl) gt.doubles++;
      gt.nextBlink = rand(1.8, 5.2);
    }
    if (gt.nextSink <= 0 && !gt.blink) { gt.state = 'sink'; gt.t = 0; gt.sinks++; BG.rings.push({ x: gt.x, y: wy + 2, t: 0, s: 1.6 }); }
  } else if (gt.state === 'sink') { gt.dy = Math.min(1, gt.t / 1.1) * 18; if (gt.t > 1.1) { gt.state = 'under'; gt.t = 0; gt.under = rand(2, 4.5); } }
  else if (gt.state === 'under') { if (gt.t > gt.under) { gt.state = 'rise'; gt.t = 0; ambEv('sewer', 'gator', gt.x); gt.x = colX() + rand(-10, 10); BG.rings.push({ x: gt.x, y: wy + 2, t: 0, s: 1.6 }); } }
  else if (gt.state === 'rise') { gt.dy = 18 * (1 - Math.min(1, gt.t / 1.2)); if (gt.t > 1.2) { gt.state = 'up'; gt.t = 0; gt.dy = 0; gt.nextSink = rand(18, 30); gt.nextBlink = rand(0.6, 2); } }
  if (gt.state === 'under') return;
  let lid = 0;
  if (gt.blink) {
    const b = gt.blink; b.t += dt; const k = b.t / b.d;
    if (k >= 1) gt.blink = null;
    else lid = b.dbl ? Math.abs(Math.sin(k * Math.PI * 2)) : Math.sin(k * Math.PI);
  }
  const x = gt.x, bob = Math.sin(t * 1.3) * 1.8 + Math.sin(t * 0.55 + 1) * 0.9, y = wy + gt.dy + bob;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, wy + 1); ctx.clip();
  ctx.fillStyle = '#2c4a1f'; ctx.beginPath(); ctx.ellipse(x, y + 3, 22, 7, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x - 19, y + 2, 6, 3.5, 0, 0, 7); ctx.ellipse(x + 19, y + 2, 6, 3.5, 0, 0, 7); ctx.fill(); // nostril bumps
  for (const ex of [x - 8, x + 8]) {
    ctx.fillStyle = '#35572a'; ctx.beginPath(); ctx.ellipse(ex, y - 2, 7, 7, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(ex, y - 4, 4.4, Math.max(0.2, 3.4 * (1 - lid)), 0, 0, 7); ctx.fill();
    if (lid < 0.8) { ctx.fillStyle = '#111'; ctx.fillRect(ex - 0.8, y - 4 - 3 * (1 - lid), 1.6, 6 * (1 - lid)); }
    ctx.fillStyle = 'rgba(255,240,170,0.18)'; ctx.beginPath(); ctx.arc(ex, y - 4, 8, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(190,240,150,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, wy + 2, 30 + bob * 1.5, 4 + Math.max(0, -bob) * 0.6, 0, 0, 7); ctx.stroke();
  const lap = (t * 0.7) % 1; ctx.strokeStyle = 'rgba(190,240,150,' + (0.3 * (1 - lap)) + ')'; ctx.beginPath(); ctx.ellipse(x, wy + 2, 32 + lap * 22, 4 + lap * 4, 0, 0, 7); ctx.stroke();
}
// ---- 3. NEO METROPOLIS
function cityLayer(l) {
  const SW = Math.ceil(W * 1.5), key = 'city' + l;
  if (BG.L[key]) return BG.L[key];
  const wins = [], boards = [];
  const cv = mkLayer(SW, H, (x) => {
    const base = ['#1d1a4a', '#131035', '#0a0822'][l], hmin = [0.3, 0.22, 0.14][l], hmax = [0.58, 0.48, 0.36][l], wmin = [26, 34, 44][l];
    let bx = 0, n = 0;
    while (bx < SW - 10) {
      const w = Math.min(SW - bx, rand(wmin, wmin * 2)), h = H * rand(hmin, hmax), top = H - h;
      x.fillStyle = base; x.fillRect(bx, top, w - 2, h);
      if (n % 3 === 1) { x.fillRect(bx + w * 0.4, top - 18, 3, 18); wins.push({ x: bx + w * 0.4 + 1.5, y: top - 18, ant: 1 }); }
      if (n % 4 === 0) { x.beginPath(); x.moveTo(bx, top); x.lineTo(bx + w / 2, top - w * 0.35); x.lineTo(bx + w - 2, top); x.fill(); }
      x.fillStyle = ['rgba(0,229,255,0.22)', 'rgba(255,61,242,0.25)', 'rgba(0,229,255,0.35)'][(n + l) % 3]; x.fillRect(bx + w - 3, top, 1.5, h);
      const cw = 3 + l, ch = 4 + l, gx = 4 + l * 2, gy = 7 + l * 2;
      for (let wy = top + 8; wy < H - 6; wy += gy) for (let wx = bx + 4; wx < bx + w - 6; wx += gx) {
        const h2 = hash(wx * 0.37 + wy * 1.91 + l * 7);
        if (h2 > 0.58) { x.fillStyle = h2 > 0.93 ? '#ff7af5' : h2 > 0.82 ? '#8ff6ff' : '#ffd36b'; x.globalAlpha = 0.45 + l * 0.18; x.fillRect(wx, wy, cw, ch); x.globalAlpha = 1; if (l > 0 && h2 > 0.9 && wins.length < 260) wins.push({ x: wx, y: wy, w: cw, h: ch, c: x.fillStyle }); }
      }
      if (l > 0 && n % 5 === 2 && w > 38) boards.push({ x: bx + 4, y: top + 14 + rand(0, 30), w: w - 10, h: Math.min(46, w * 0.6), k: boards.length });
      bx += w + rand(0, 4); n++;
    }
  });
  cv.wins = wins; cv.boards = boards; cv.sw = SW;
  BG.L[key] = cv; return cv;
}
const HOLO = ['POP!', 'NEO', 'BONANZA', '\u25c6 4 IN A ROW \u25c6', 'CHAIN', 'x3!'];
function bgMetro(t) {
  const dt = bgDt(2, t);
  ctx.drawImage(lay('msky', W, H, (x) => {
    x.fillStyle = lgx(x, 0, H, [[0, '#03031a'], [0.45, '#1a0b45'], [0.75, '#4b1268'], [1, '#ff3d9a']]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.2 + hash(i) * 0.6) + ')'; x.fillRect(hash(i * 3.3) * W, hash(i * 7.7) * H * 0.5, 1.3, 1.3); }
    x.fillStyle = rgx(x, W * 0.3, H * 0.78, 10, W * 0.8, [[0, 'rgba(255,61,242,0.35)'], [1, 'rgba(255,61,242,0)']]); x.fillRect(0, 0, W, H);
    x.drawImage(cityLayer(0), 0, 0, Math.ceil(W * 1.5), H);
  }), 0, 0, W, H);
  const sp = [0, 7, 15];
  for (let l = 1; l < 3; l++) {
    const cv = cityLayer(l), SW = cv.sw, off = (t * sp[l]) % SW;
    ctx.drawImage(cv, -off, 0, SW, H); if (SW - off < W) ctx.drawImage(cv, SW - off, 0, SW, H);
    if (l === 0) continue;
    const sx = (px) => { let x = px - off; if (x < -60) x += SW; return x; };
    // twinkling windows + blinking antenna lights
    for (let i = 0; i < cv.wins.length; i += 1) {
      const w = cv.wins[i], x = sx(w.x); if (x < -5 || x > W + 5) continue;
      if (w.ant) { if (Math.sin(t * 3 + i) > 0.3) { ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(x, w.y, 2, 0, 7); ctx.fill(); } continue; }
      const s = Math.sin(t * (0.6 + hash(i) * 2) + i * 2.1);
      if (s > 0.75) { ctx.fillStyle = w.c; ctx.fillRect(x - 0.5, w.y - 0.5, w.w + 1, w.h + 1); }
      else if (s < -0.85) { ctx.fillStyle = '#0a0822'; ctx.fillRect(x, w.y, w.w, w.h); }
    }
    // holographic billboards
    for (const b of cv.boards) {
      const x = sx(b.x); if (x < -b.w || x > W) continue;
      const fl = 0.55 + 0.25 * Math.sin(t * 5 + b.k) + (hash(Math.floor(t * 8) + b.k * 9) < 0.07 ? -0.4 : 0), jx = hash(Math.floor(t * 6) + b.k) < 0.05 ? 3 : 0;
      ctx.globalAlpha = Math.max(0.1, fl);
      const hue = b.k % 2 ? 'rgba(255,61,242,' : 'rgba(0,229,255,', msg = (b.k + Math.floor(t / 3)) % HOLO.length;
      ctx.drawImage(lay('holo' + l + '_' + b.k + '_' + msg, b.w + 4, b.h + 4, (hx) => { // cached hologram card
        hx.fillStyle = hue + '0.28)'; hx.fillRect(2, 2, b.w, b.h); hx.strokeStyle = hue + '0.9)'; hx.lineWidth = 1.5; hx.strokeRect(2, 2, b.w, b.h);
        let fs = b.h * 0.45; hx.font = font(fs, NFONT); const tw = hx.measureText(HOLO[msg]).width; if (tw > b.w * 0.85) fs *= b.w * 0.85 / tw;
        hx.font = font(fs, NFONT); hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillStyle = b.k % 2 ? '#ffd0fb' : '#c8fbff'; hx.fillText(HOLO[msg], 2 + b.w / 2, 2 + b.h / 2);
        hx.fillStyle = 'rgba(0,0,0,0.3)'; for (let yy = 2; yy < b.h + 2; yy += 3) hx.fillRect(2, yy, b.w, 1);
      }), x + jx - 2, b.y - 2, b.w + 4, b.h + 4);
      ctx.fillStyle = hue + '0.12)'; ctx.beginPath(); ctx.moveTo(x + b.w * 0.3, b.y + b.h); ctx.lineTo(x + b.w * 0.7, b.y + b.h); ctx.lineTo(x + b.w * 0.55, b.y + b.h + 30); ctx.lineTo(x + b.w * 0.45, b.y + b.h + 30); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  // flying cars with light trails (4 lanes, different depth/speed/direction)
  const trail = lay('trail', 128, 8, (x) => { const gr = x.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 8); });
  for (const c of BG.cars) {
    c.x += c.v * dt;
    if (c.v > 0 && c.x > W + 140) c.x = -140; if (c.v < 0 && c.x < -140) c.x = W + 140;
    const s = c.s, dir = Math.sign(c.v), y = c.y + Math.sin(t * 2 + c.x * 0.01) * 1.5 * s, len = 40 + Math.abs(c.v) * 0.45;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * s;
    ctx.translate(c.x, y); ctx.scale(dir, 1);
    ctx.drawImage(trail, -len - 10 * s, -2.5 * s, len, 2.5 * s);
    ctx.globalAlpha = 0.35 * s; ctx.drawImage(trail, -len * 0.7 - 10 * s, 1.5 * s, len * 0.7, 1.6 * s);
    ctx.restore();
    ctx.save(); ctx.translate(c.x, y); ctx.scale(dir * s, s);
    ctx.fillStyle = c.c ? '#2a2f5a' : '#3b1f4f'; rr(-12, -4, 24, 7, 3); ctx.fill();
    ctx.fillStyle = 'rgba(140,240,255,0.9)'; ctx.fillRect(-2, -3.5, 7, 2.5);
    ctx.fillStyle = c.c ? '#00e5ff' : '#ff3df2'; ctx.fillRect(-10, 3, 20, 1.5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(11, -1.5, 2.5, 2); ctx.fillStyle = '#ff3355'; ctx.fillRect(-13, -1.5, 2, 2);
    ctx.restore();
  }
}
// ---- 4. STORM PLANET
function makeBolt() {
  const x0 = rand(W * 0.08, W * 0.92), y1 = H * rand(0.68, 0.86), x1 = x0 + rand(-W * 0.25, W * 0.25);
  const path = (ax, ay, bx, by, n, rough) => { let pts = [[ax, ay], [bx, by]]; for (let it = 0; it < n; it++) { const np = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [px, py] = pts[i - 1], [qx, qy] = pts[i], d = Math.hypot(qx - px, qy - py); np.push([(px + qx) / 2 + rand(-1, 1) * d * rough, (py + qy) / 2 + rand(-0.2, 0.2) * d * rough]); np.push(pts[i]); } pts = np; } return pts; };
  const main = path(x0, -10, x1, y1, 5, 0.35), lines = [main];
  for (let b = 0; b < 3; b++) { const st = main[(4 + Math.random() * (main.length - 12)) | 0], len = rand(40, 120); lines.push(path(st[0], st[1], st[0] + rand(-1, 1) * len, st[1] + len * rand(0.6, 1.1), 4, 0.4)); }
  return lines;
}
function bgStorm(t) {
  const dt = bgDt(3, t), hz = H * 0.74, gy = H * 0.88, S = BG.storm;
  ctx.drawImage(lay('ssky', W, H, (x) => {
    x.fillStyle = lgx(x, 0, hz, [[0, '#14062e'], [0.45, '#4a1f7a'], [0.8, '#2f7f8a'], [1, '#5fd3c4']]); x.fillRect(0, 0, W, hz + 1);
    const moon = (mx, my, r, c1, c2, cr) => {
      x.fillStyle = rgx(x, mx, my, r, r * 2.4, [[0, cr], [1, 'rgba(0,0,0,0)']]); x.fillRect(mx - r * 3, my - r * 3, r * 6, r * 6);
      x.fillStyle = rgx(x, mx - r * 0.35, my - r * 0.35, r * 0.1, r * 1.1, [[0, c1], [1, c2]]); x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.16)'; for (let i = 0; i < 6; i++) { const a = hash(i * 3 + r) * 6.28, d = hash(i * 7 + r) * r * 0.7; x.beginPath(); x.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d, r * (0.08 + hash(i) * 0.12), 0, 7); x.fill(); }
      x.fillStyle = 'rgba(10,0,30,0.45)'; x.beginPath(); x.arc(mx, my, r, -1.2, 1.9); x.arc(mx - r * 0.35, my, r * 0.95, 1.9, -1.2, true); x.fill();
    };
    moon(W * 0.24, H * 0.085, Math.min(W, H) * 0.1, '#d8fff6', '#4fb3a6', 'rgba(120,255,230,0.25)');
    moon(W * 0.8, H * 0.05, Math.min(W, H) * 0.045, '#ffe0f4', '#b0549a', 'rgba(255,150,230,0.25)');
    x.fillStyle = '#2b1550'; x.beginPath(); x.moveTo(0, hz);
    for (let px = 0; px <= W; px += 16) x.lineTo(px, hz - 10 - hash(px * 0.13) * 28 - (px % 96 < 40 ? 16 : 0)); x.lineTo(W, hz); x.fill();
    const spire = (sx, h, w, c) => {
      x.fillStyle = c; x.beginPath(); x.moveTo(sx - w, gy + 4);
      x.quadraticCurveTo(sx - w * 0.3, gy - h * 0.5, sx - w * 0.15, gy - h * 0.82); x.lineTo(sx - w * 0.75, gy - h * 0.9); x.quadraticCurveTo(sx, gy - h * 1.06, sx + w * 0.55, gy - h * 0.95);
      x.lineTo(sx + w * 0.15, gy - h * 0.84); x.quadraticCurveTo(sx + w * 0.35, gy - h * 0.4, sx + w, gy + 4); x.fill();
      x.fillStyle = 'rgba(95,211,196,0.25)'; x.fillRect(sx - w * 0.2, gy - h * 0.8, 2, h * 0.75);
    };
    [[0.12, 0.34, 18], [0.33, 0.22, 12], [0.55, 0.4, 20], [0.74, 0.27, 14], [0.9, 0.46, 22]].forEach(([sx, h, w]) => spire(W * sx, H * h, w, '#1d0d36'));
    [[colX() / W + 0.04, 0.2, 13], [0.04, 0.18, 10]].forEach(([sx, h, w]) => spire(W * sx, H * h, w, '#140826'));
    x.fillStyle = lgx(x, gy - 6, H, [[0, '#1a0b2e'], [1, '#07020f']]); x.beginPath(); x.moveTo(0, H);
    for (let px = 0; px <= W; px += 12) x.lineTo(px, gy - hash(px * 0.7) * 7); x.lineTo(W, H); x.fill();
  }), 0, 0, W, H);
  // racing storm clouds
  const cl = lay('scloud', W * 2, H * 0.3, (x) => { for (let i = 0; i < 40; i++) { const cx = hash(i * 1.7) * W * 2, cy = hash(i * 4.1) * H * 0.22, r = 20 + hash(i * 9) * 50; x.fillStyle = rgx(x, cx, cy, 2, r, [[0, 'rgba(40,15,70,0.55)'], [1, 'rgba(40,15,70,0)']]); x.fillRect(cx - r, cy - r, r * 2, r * 2); } });
  const co = (t * 60) % (W * 2); ctx.drawImage(cl, co - W * 2, 0, W * 2, H * 0.3); ctx.drawImage(cl, co, 0, W * 2, H * 0.3);
  // lightning: periodic, branching bolt, scene flash, thunder delayed by distance
  if (t >= S.next) { S.bolt = makeBolt(); S.age = 0; S.flashes++; S.next = t + rand(3.5, 8); if (sfx.thunder(rand(0.35, 1.3))) S.thunders++; if (state === 'play') flashA = Math.max(flashA, 0.14); }
  S.age += dt;
  const a = S.age < 0.07 ? 1 : S.age < 0.13 ? 0.25 : S.age < 0.22 ? 0.9 : Math.max(0, 0.7 - (S.age - 0.22) * 2);
  if (a > 0 && S.bolt) {
    ctx.fillStyle = 'rgba(200,180,255,' + (a * 0.4) + ')'; ctx.fillRect(0, 0, W, H);
    ctx.lineJoin = 'round';
    S.bolt.forEach((pts, bi) => {
      for (const [lw, col] of [[bi ? 4 : 8, 'rgba(170,120,255,' + (a * 0.35) + ')'], [bi ? 1.2 : 2.4, 'rgba(255,255,255,' + a + ')']]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
      }
    });
  }
  // gusting wind: dust streaks, debris, plants bending hard
  const gust = 0.6 + 0.3 * Math.sin(t * 0.8) + 0.15 * Math.sin(t * 2.3);
  ctx.lineWidth = 1;
  for (let grp = 0; grp < 2; grp++) {
    ctx.strokeStyle = grp ? 'rgba(230,210,255,0.35)' : 'rgba(150,240,225,0.22)'; ctx.beginPath();
    for (const d of BG.dust) { if (d.a !== grp) continue; d.x += d.v * gust * dt; d.y += Math.sin(t * 3 + d.v) * 20 * dt; if (d.x > W + 30) { d.x = -30; d.y = Math.random() * H; } ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.len * gust, d.y - d.len * 0.08); }
    ctx.stroke();
  }
  ctx.fillStyle = '#2a1a40';
  for (const d of BG.debris) {
    d.x += d.v * gust * dt; d.r += d.vr * dt; d.y += Math.sin(t * 4 + d.p) * 40 * dt;
    if (d.x > W + 20) { d.x = -20; d.y = rand(0.3, 0.95) * H; }
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.r); ctx.fillRect(-d.s, -d.s * 0.4, d.s * 2, d.s * 0.8); ctx.restore();
  }
  for (const p of BG.plants) {
    const bend = (gust * 0.9 + Math.sin(t * 5.5 + p.p) * 0.12) * p.h, x0 = p.x, y0 = gy - 2;
    const tx = x0 + bend * 0.85, ty = y0 - p.h + Math.abs(bend) * 0.35;
    ctx.strokeStyle = p.c ? '#3a7f6a' : '#5b3a7d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + bend * 0.15, y0 - p.h * 0.6, tx, ty); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.beginPath();
    for (let k = 1; k <= 3; k++) { const f = k / 4, sx = x0 + bend * 0.15 * f * 2 + (tx - x0) * f * f, sy = y0 - (y0 - ty) * f; ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 8 + bend * 0.2, sy - 6, sx + 14 + bend * 0.35, sy + 2); }
    ctx.stroke(); ctx.lineCap = 'butt';
    const gc = p.c ? 'rgba(95,255,214,' : 'rgba(255,120,240,', pul = 0.6 + 0.4 * Math.sin(t * 3 + p.p);
    ctx.fillStyle = gc + (0.25 * pul) + ')'; ctx.beginPath(); ctx.arc(tx, ty, 9, 0, 7); ctx.fill();
    ctx.fillStyle = gc + '0.95)'; ctx.beginPath(); ctx.ellipse(tx, ty, 5, 3.5, bend * 0.01, 0, 7); ctx.fill();
  }
}
// ---- 5. EVENT HORIZON
function newFaller(init) {
  const R = Math.max(W, H) * 0.75;
  return { r: init ? rand(W * 0.15, R) : rand(R * 0.7, R), a: rand(0, 6.28), c: Math.random() < 0.3 ? 1 : 0, s: rand(0.8, 1.8) };
}
function bgHole(t) {
  const dt = bgDt(4, t), cx = W * 0.56, cy = H * 0.4, R = W * 0.5, rs = W * 0.105, Hh = BG.hole;
  Hh.pulse = Math.max(0, Hh.pulse - dt * 0.8);
  const warp = 1 + 0.012 * Math.sin(t * 1.6) + Hh.pulse * 0.03;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(warp, warp); ctx.translate(-cx, -cy);
  ctx.drawImage(lay('bhsky', W, H, (x) => {
    x.fillStyle = '#030109'; x.fillRect(0, 0, W, H);
    [[0.2, 0.2, '#3b1a78'], [0.85, 0.75, '#152d6b'], [0.3, 0.85, '#4d1450']].forEach(([nx, ny, c]) => { x.fillStyle = rgx(x, nx * W, ny * H, 5, W * 0.6, [[0, c + '88'], [1, c + '00']]); x.fillRect(0, 0, W, H); });
    for (let i = 0; i < 260; i++) { const b = hash(i * 1.3); x.fillStyle = b > 0.9 ? '#ffe7c4' : b > 0.75 ? '#b9c8ff' : 'rgba(255,255,255,' + (0.25 + b * 0.5) + ')'; const s = b > 0.94 ? 2 : 1.1; x.fillRect(hash(i * 5.1) * W, hash(i * 8.9) * H, s, s); }
  }), 0, 0, W, H);
  ctx.restore();
  const disk = lay('disk', R * 2, R * 2, (x) => {
    const rin = rs * 1.25;
    x.fillStyle = rgx(x, R, R, rin, R, [[0, 'rgba(255,248,225,1)'], [0.12, 'rgba(255,190,90,0.95)'], [0.4, 'rgba(255,110,40,0.65)'], [0.7, 'rgba(150,50,200,0.35)'], [1, 'rgba(80,20,140,0)']]);
    x.beginPath(); x.arc(R, R, R, 0, 7); x.arc(R, R, rin, 0, 7, true); x.fill();
    for (let i = 0; i < 160; i++) {
      const k = Math.pow(Math.random(), 0.8), rr2 = rin + (R - rin) * k, a0 = Math.random() * 6.28;
      x.strokeStyle = k < 0.2 ? 'rgba(255,250,235,' : k < 0.5 ? 'rgba(255,160,70,' : 'rgba(190,90,255,'; x.strokeStyle += (0.15 + Math.random() * 0.4) * (1 - k * 0.6) + ')';
      x.lineWidth = 0.8 + Math.random() * 2.4; x.beginPath(); x.arc(R, R, rr2, a0, a0 + 0.4 + Math.random() * 2.2); x.stroke();
    }
  });
  const tilt = 0.27, rot = t * 0.22;
  const drawDisk = () => { ctx.save(); ctx.translate(cx, cy); ctx.scale(1, tilt); ctx.rotate(rot); ctx.drawImage(disk, -R, -R, R * 2, R * 2); ctx.restore(); };
  // gravitational lensing ring: light from the far side of the disk bent around the hole (brighter on the approaching side)
  const lens = lay('lens', rs * 4, rs * 4, (x) => {
    const c2 = rs * 2;
    x.fillStyle = rgx(x, c2, c2, rs * 1.0, rs * 1.9, [[0, 'rgba(255,240,210,0)'], [0.12, 'rgba(255,240,210,0.95)'], [0.35, 'rgba(255,150,60,0.55)'], [1, 'rgba(140,50,220,0)']]);
    x.beginPath(); x.arc(c2, c2, rs * 1.9, 0, 7); x.fill();
    const gr = x.createLinearGradient(0, 0, rs * 4, 0); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)');
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = gr; x.fillRect(0, 0, rs * 4, rs * 4);
  });
  const lp = 1 + 0.04 * Math.sin(t * 2.2) + Hh.pulse * 0.12;
  ctx.drawImage(lens, cx - rs * 2 * lp, cy - rs * 2 * lp, rs * 4 * lp, rs * 4 * lp);
  drawDisk();
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(cx, cy, rs, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(0, cy, W, H); ctx.clip(); drawDisk(); ctx.restore(); // near side of the disk passes in front
  ctx.strokeStyle = 'rgba(255,245,220,0.9)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, rs * 1.04, 0, 7); ctx.stroke();
  // infalling stars / debris: spiral inward and stretch (spaghettification)
  for (let grp = 0; grp < 2; grp++) {
    ctx.strokeStyle = grp ? 'rgba(255,170,90,0.75)' : 'rgba(210,225,255,0.8)'; ctx.lineWidth = grp ? 1.6 : 1.1; ctx.beginPath();
    for (const f of BG.fall) {
      if (f.c !== grp) continue;
      const w = 0.5 * Math.pow(R / f.r, 1.5) * f.s;
      f.a += w * dt; f.r -= (8 + 1800 / f.r) * dt * f.s;
      if (f.r < rs * 1.05) { Hh.eaten++; Object.assign(f, newFaller(false)); continue; }
      const st = Math.min(1.2, w * 0.12 + 0.02), sq = 0.45;
      const x1 = cx + Math.cos(f.a) * f.r, y1 = cy + Math.sin(f.a) * f.r * sq, r0 = f.r * (1 + st * 0.15);
      ctx.moveTo(cx + Math.cos(f.a - st) * r0, cy + Math.sin(f.a - st) * r0 * sq); ctx.lineTo(x1, y1);
    }
    ctx.stroke();
  }
  // space-warp pulse ring every 4 s (and stronger when gravity distorts the board)
  const pk = (t % 4) / 4;
  ctx.strokeStyle = 'rgba(190,140,255,' + (0.25 * (1 - pk) + Hh.pulse * 0.4) + ')'; ctx.lineWidth = 2 + Hh.pulse * 3;
  ctx.beginPath(); ctx.ellipse(cx, cy, rs * (1.4 + pk * 5), rs * (1.4 + pk * 5) * 0.62, 0, 0, 7); ctx.stroke();
}
// ---- store-exclusive backgrounds
function bgCandy(t) {
  const dt = bgDt(6, t);
  ctx.drawImage(lay('candy', W, H, (x) => {
    x.fillStyle = lgx(x, 0, H, [[0, '#ffb3e6'], [0.5, '#d9b3ff'], [1, '#b3f0ff']]); x.fillRect(0, 0, W, H);
    const hill = (y0, amp, col, ph) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 8) x.lineTo(px, y0 + Math.sin(px * 0.02 + ph) * amp + Math.sin(px * 0.05 + ph * 2) * amp * 0.3); x.lineTo(W, H); x.fill(); };
    hill(H * 0.66, 18, '#ff8fd0', 0); hill(H * 0.74, 22, '#ff6fb5', 2); hill(H * 0.84, 16, '#ffd1ec', 4);
    for (let i = 0; i < 14; i++) { const gx = hash(i * 3.7) * W, gy = H * (0.78 + hash(i * 1.3) * 0.18), col = ['#ff4fa3', '#3dd6ff', '#ffe23d', '#7dffb0'][i % 4]; x.fillStyle = col; x.beginPath(); x.arc(gx, gy, 9, Math.PI, 0); x.lineTo(gx + 9, gy + 4); x.lineTo(gx - 9, gy + 4); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.arc(gx - 3, gy - 4, 2.5, 0, 7); x.fill(); }
  }), 0, 0, W, H);
  // cotton candy clouds
  for (let i = 0; i < 4; i++) { const cx = ((hash(i * 9) * (W + 200) + t * (8 + i * 3)) % (W + 200)) - 100, cy = H * (0.06 + i * 0.07); ctx.fillStyle = i % 2 ? 'rgba(255,214,240,0.9)' : 'rgba(220,230,255,0.9)'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(cx + k * 18, cy + (k % 2) * 6, 16 + (k % 2) * 6, 0, 7); ctx.fill(); } }
  // swaying lollipops
  [[0.06, 0.62, '#ff4fa3'], [colX() / W, 0.58, '#3dd6ff'], [0.96, 0.66, '#ffe23d'], [0.45, 0.62, '#7dffb0']].forEach(([lx, ly, col], i) => {
    const bx = lx * W, by = H * 0.8, sw = Math.sin(t * 1.5 + i) * 0.12, tx = bx + Math.sin(sw) * (by - ly * H), ty = ly * H;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(t * 1.2 + i); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) { const r = a * 1.4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); ctx.restore();
  });
  // falling sprinkles
  if (!BG.sprinkles) { BG.sprinkles = []; for (let i = 0; i < 50; i++) BG.sprinkles.push({ x: Math.random() * W, y: Math.random() * H, v: rand(30, 80), r: rand(0, 6), c: i % 5 }); }
  for (const s of BG.sprinkles) {
    s.y += s.v * dt; s.r += dt * 3; if (s.y > H) { s.y = -5; s.x = Math.random() * W; }
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r); ctx.fillStyle = ['#ff4fa3', '#3dd6ff', '#ffe23d', '#7dffb0', '#ffffff'][s.c]; ctx.fillRect(-4, -1.2, 8, 2.4); ctx.restore();
  }
}
function bgArcade(t) {
  const dt = bgDt(7, t);
  ctx.fillStyle = '#05010f'; ctx.fillRect(0, 0, W, H);
  if (!BG.pix) { BG.pix = []; for (let i = 0; i < 90; i++) BG.pix.push({ x: Math.random() * W, y: Math.random() * H, v: rand(20, 160), c: i % 3 }); }
  for (const p of BG.pix) { p.y += p.v * dt; if (p.y > H) { p.y = 0; p.x = Math.random() * W; } ctx.fillStyle = ['#ffffff', '#5dd3ff', '#ff5dcf'][p.c]; const s = p.v > 100 ? 3 : 2; ctx.fillRect(p.x | 0, p.y | 0, s, s); }
  // pixel sunset + blocky mountains (cached)
  const hz = H * 0.8;
  ctx.drawImage(lay('arcsun', W, H, (x) => {
    const r = Math.min(W, H) * 0.2, cx = W * 0.5, q = 6;
    for (let yy = -r; yy < 0; yy += q) {
      const f = (yy + r) / r, hw = Math.sqrt(Math.max(0, r * r - (yy + q / 2) * (yy + q / 2)));
      if (f > 0.45 && Math.floor(yy / q) % 3 === 0) continue;
      x.fillStyle = `rgb(255,${Math.round(230 - f * 170)},${Math.round(90 + f * 120)})`;
      const w = Math.round(hw / q) * q; x.fillRect(cx - w, hz + yy, w * 2, q - 1);
    }
    x.fillStyle = '#2a0b4a'; for (let px = 0, k = 0; px < W; px += q * 2, k++) { const h = (Math.sin(k * 0.7) * 0.5 + 0.5) * H * 0.07 + (k % 3) * q + q * 2; x.fillRect(px, hz - Math.round(h / q) * q, q * 2, H); }
    x.fillStyle = '#05010f'; x.fillRect(0, hz, W, H - hz);
  }), 0, 0, W, H);
  // pixel grid floor ctx.strokeStyle = 'rgba(93,211,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath();
  const ph = (t * 0.8) % 1; for (let k = 0; k < 8; k++) { const f = (k + ph) / 8, y = hz + (H - hz) * f * f; ctx.moveTo(0, y); ctx.lineTo(W, y); }
  for (let k = -8; k <= 8; k++) { ctx.moveTo(W / 2 + k * W * 0.03, hz); ctx.lineTo(W / 2 + k * W * 0.25, H); } ctx.stroke();
  // marching pixel invaders
  const INV = ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'];
  const INV2 = ['00100000100', '10010001001', '10111111101', '11101110111', '11111111111', '01111111110', '00100000100', '01000000010'];
  const frame2 = Math.floor(t * 2) % 2, ps = 2.2, step = Math.floor(t * 2), off = ((step % 40) < 20 ? step % 20 : 20 - (step % 20)) * 4;
  for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) {
    const bx = 8 + off + k * 32 * ps / 2.2 * 1.6, by = 10 + r * 22 + Math.floor(step / 40) % 3 * 2, pat = frame2 ? INV2 : INV;
    if (bx > W) continue; ctx.fillStyle = r ? '#7dff6a' : '#ff5dcf';
    for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 11; xx++) if (pat[yy][xx] === '1') ctx.fillRect(bx + xx * ps, by + yy * ps, ps, ps);
  }
  if (Math.floor(t * 1.6) % 2) fitTxt('INSERT COIN', colX(), H * 0.72, 13, (L.sw || 80) * 1.1, '#ffe23d', null, 'center', 'monospace');
  ctx.fillStyle = cache.scan; ctx.fillRect(0, 0, W, H);
}
function bgDesert(t) {
  const dt = bgDt(8, t), hz = H * 0.66;
  ctx.drawImage(lay('desert', W, H, (x) => {
    x.fillStyle = lgx(x, 0, hz, [[0, '#2a1b5e'], [0.45, '#b4407a'], [0.8, '#ff8a3d'], [1, '#ffd27a']]); x.fillRect(0, 0, W, hz + 1);
    const sx = W * 0.5, sy = hz - H * 0.02, r = Math.min(W, H) * 0.2;
    x.fillStyle = rgx(x, sx, sy, r * 0.8, r * 2.6, [[0, 'rgba(255,200,120,0.6)'], [1, 'rgba(255,140,80,0)']]); x.fillRect(0, 0, W, hz);
    x.fillStyle = lgx(x, sy - r, sy, [[0, '#fff1a8'], [1, '#ff6f3c']]); x.beginPath(); x.arc(sx, sy, r, Math.PI, 0); x.fill();
    x.fillStyle = 'rgba(180,64,122,0.55)'; for (let k = 0; k < 4; k++) x.fillRect(sx - r, sy - r * (0.15 + k * 0.17), r * 2, 2 + k);
    const dune = (y0, amp, col, ph) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 8) x.lineTo(px, y0 + Math.sin(px * 0.012 + ph) * amp + Math.sin(px * 0.031 + ph) * amp * 0.4); x.lineTo(W, H); x.fill(); };
    dune(hz, 10, '#c4573a', 0); dune(hz + H * 0.07, 16, '#a3402e', 1.5); dune(hz + H * 0.17, 14, '#7a2c24', 3); dune(hz + H * 0.27, 12, '#4f1c1c', 4.5);
    const cactus = (cx, cy, h) => { x.fillStyle = '#2b0f14'; rrx(x, cx - 5, cy - h, 10, h, 5); x.fill(); rrx(x, cx - 16, cy - h * 0.62, 7, h * 0.32, 3.5); x.fill(); x.fillRect(cx - 16, cy - h * 0.36, 14, 6); rrx(x, cx + 9, cy - h * 0.78, 7, h * 0.36, 3.5); x.fill(); x.fillRect(cx + 2, cy - h * 0.48, 14, 6); };
    cactus(W * 0.12, hz + H * 0.2, 56); cactus(colX(), hz + H * 0.15, 46); cactus(W * 0.62, hz + H * 0.24, 38);
  }), 0, 0, W, H);
  for (let i = 0; i < 18; i++) { const a = Math.max(0, Math.sin(t * 1.3 + i * 2.1)); ctx.fillStyle = 'rgba(255,240,220,' + a * 0.8 + ')'; ctx.fillRect(hash(i * 4.4) * W, hash(i * 2.2) * H * 0.25, 1.5, 1.5); }
  // vulture circling + rolling tumbleweed
  const va = t * 0.6, vx = W * 0.7 + Math.cos(va) * 50, vy = H * 0.14 + Math.sin(va) * 14, f = Math.sin(t * 6) * 4;
  ctx.strokeStyle = '#2b0f14'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(vx - 12, vy - f); ctx.quadraticCurveTo(vx - 4, vy - 4, vx, vy); ctx.quadraticCurveTo(vx + 4, vy - 4, vx + 12, vy - f); ctx.stroke();
  const tp = t % 8;
  if (tp < 6) {
    const tx = -30 + (W + 60) * tp / 6, ty = hz + H * 0.22 - Math.abs(Math.sin(tp * 4)) * 18, rr2 = 11;
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(tp * 6); ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let k = 0; k < 7; k++) { ctx.moveTo(-rr2, 0); ctx.bezierCurveTo(-rr2 * 0.3, -rr2 * 1.2, rr2 * 0.6, rr2 * 1.1, rr2, 0); ctx.rotate(0.9); }
    ctx.stroke(); ctx.restore();
  }
  // drifting sand
  if (!BG.sand) { BG.sand = []; for (let i = 0; i < 30; i++) BG.sand.push({ x: Math.random() * W, y: hz + Math.random() * (H - hz), v: rand(40, 110) }); }
  ctx.fillStyle = 'rgba(255,210,150,0.5)';
  for (const s of BG.sand) { s.x += s.v * dt; if (s.x > W) s.x = 0; ctx.fillRect(s.x, s.y + Math.sin(t * 3 + s.v) * 2, 2, 1); }
}
// ---- stage 6-10 backgrounds (shared helpers)
const glowSpr = (col) => lay('glow' + col, 64, 64, (x) => { x.fillStyle = rgx(x, 32, 32, 0, 32, [[0, col], [0.35, col.replace(/[\d.]+\)$/, '0.35)')], [1, col.replace(/[\d.]+\)$/, '0)')]]); x.fillRect(0, 0, 64, 64); });
function glowAt(col, x, y, r, a) { ctx.globalAlpha = a; ctx.drawImage(glowSpr(col), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
const puffSpr = () => lay('puff', 64, 64, (x) => { x.fillStyle = rgx(x, 32, 32, 0, 32, [[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, 64, 64); });
function initBG2() {
  const cx = colX();
  // deep sea
  BG.snow = []; for (let i = 0; i < 60; i++) BG.snow.push({ x: Math.random() * W, y: Math.random() * H, v: rand(6, 22), s: rand(0.7, 1.9), p: rand(0, 6) });
  BG.jelly = [{ x: W * 0.14, y: H * 0.34, s: 1, p: 0, c: 'rgba(255,122,217,1)', v: 9 }, { x: cx, y: H * 0.66, s: 0.8, p: 2, c: 'rgba(125,249,255,1)', v: 7 }, { x: W * 0.62, y: H * 0.22, s: 0.6, p: 4, c: 'rgba(179,136,255,1)', v: 11 }];
  BG.angler = { x: W * 0.25, dir: 1, y: H * 0.56, turn: 0 };
  BG.abub = []; BG.plank = []; for (let i = 0; i < 26; i++) BG.plank.push({ x: Math.random() * W, y: rand(0.3, 0.98) * H, p: rand(0, 6), f: rand(0.6, 1.8) });
  // crystal caverns
  BG.stal = []; for (let i = 0; i < 11; i++) BG.stal.push({ x: (i + 0.5) / 11 * W + (hash(i * 3.1) - 0.5) * W * 0.05, len: H * (0.05 + hash(i * 7.7) * 0.12), w: 10 + hash(i * 1.9) * 16 });
  BG.cdrips = BG.stal.filter((_, i) => i % 2 === 0).map((st) => ({ x: st.x, y0: st.len, ph: 'grow', r: 0, y: 0, vy: 0, w: rand(0, 2), gr: rand(1, 2.6) }));
  BG.crys = [[0.08, 0.9, 1.1, 0], [0.3, 0.93, 0.8, 1], [0.52, 0.91, 1, 2], [cx / W, 0.9, 1.15, 0], [0.97, 0.88, 0.9, 1], [0.02, 0.5, 0.7, 2], [0.98, 0.42, 0.6, 0], [0.7, 0.95, 0.6, 1]].map(([x, y, s, c]) => ({ x: x * W, y: y * H, s: s * Math.min(1.3, H / 700), c }));
  BG.cring = []; BG.csplash = []; BG.motes = []; for (let i = 0; i < 24; i++) BG.motes.push({ x: Math.random() * W, y: Math.random() * H, p: rand(0, 6), v: rand(4, 12) });
  // clockwork factory
  const sc = Math.min(1.25, Math.max(0.8, W / 390));
  const gears = [{ x: W * 0.1, y: H * 0.15, r: 58 * sc, n: 14, c: 0 }];
  const link = (from, ang, r, n, c) => { const f = gears[from], d = (f.r + r) * 0.93; gears.push({ x: f.x + Math.cos(ang) * d, y: f.y + Math.sin(ang) * d, r, n, c, from }); };
  link(0, 0.35, 34 * sc, 9, 1); link(1, -0.6, 24 * sc, 7, 0); link(0, 1.45, 40 * sc, 11, 1);
  gears.push({ x: cx, y: H * 0.88, r: 46 * sc, n: 12, c: 0 }); link(4, -2.4, 28 * sc, 8, 1); link(4, -0.5, 22 * sc, 7, 1);
  gears.push({ x: W * 0.62, y: H * 0.1, r: 30 * sc, n: 9, c: 1 }); link(7, 0.5, 44 * sc, 12, 0);
  gears.forEach((gg, i) => { gg.w = i === 0 || gg.from == null ? (i % 2 ? -0.5 : 0.5) * 60 / gg.r : 0; gg.i = i; });
  gears.forEach((gg) => { if (gg.from != null) { const f = gears[gg.from]; gg.w = -f.w * f.r / gg.r; } });
  BG.gears = gears; BG.steam = []; BG.vents = [[W * 0.32, H * 0.3], [W * 0.82, H * 0.3], [W * 0.05, H * 0.72]].map(([x, y]) => ({ x, y, next: rand(0.5, 2.5) }));
  BG.crates = []; for (let i = 0; i < 4; i++) BG.crates.push({ x: i * W * 0.32, s: rand(0.8, 1.15), c: i % 3 });
  // haunted forest
  BG.eyes = [[0.06, 0.62], [0.2, 0.78], [0.44, 0.7], [cx / W - 0.05, 0.77], [0.94, 0.6], [0.33, 0.52], [0.7, 0.82]].map(([x, y], i) => ({ x: x * W, y: y * H, s: 0.8 + hash(i) * 0.6, next: rand(0.5, 4), blink: 0, on: Math.random() < 0.7, c: i % 3 }));
  BG.wisps = []; for (let i = 0; i < 9; i++) BG.wisps.push({ x: Math.random() * W, y: rand(0.45, 0.95) * H, p: rand(0, 6), v: rand(6, 16) });
  BG.hbat = { t: rand(2, 5), x: 0, y: 0, on: false };
  // vampire's tomb
  initTombSpiders(H * 0.84); // v14: dangling, tarantula, scurriers, corner-web and jumping spiders
  BG.tbats = []; for (let i = 0; i < (fxLow() ? 6 : 14); i++) BG.tbats.push({ x: Math.random() * W, y: rand(0.04, 0.42) * H, v: rand(36, 100) * (i % 2 ? 1 : -1), p: rand(0, 6), s: rand(0.55, 1.25) });
  BG.tomb = BG.tomb || { flashes: 0, thunders: 0 }; BG.tomb.next = BG.lt[13] + rand(2, 4); BG.tomb.bolt = null; BG.tomb.age = 9;
  BG.parkSparks = []; for (let i = 0; i < 22; i++) BG.parkSparks.push({ x: Math.random() * W, y: Math.random() * H * 0.75, v: rand(10, 28), p: rand(0, 6), s: rand(1.2, 2.4) });
  BG.seaBub = []; for (let i = 0; i < 18; i++) BG.seaBub.push({ x: Math.random() * W, y: Math.random() * H, r: rand(2, 8), v: rand(14, 40), p: rand(0, 6) });
  BG.jellies = [{ x: W * 0.16, y: H * 0.32, s: 1, p: 0.3, c: 'rgba(255,170,220,1)' }, { x: W * 0.78, y: H * 0.5, s: 0.8, p: 2, c: 'rgba(150,255,230,1)' }, { x: W * 0.42, y: H * 0.2, s: 0.55, p: 3.6, c: 'rgba(196,170,255,1)' }];
  BG.embers = []; for (let i = 0; i < 16; i++) BG.embers.push({ x: Math.random() * W, y: rand(0.25, 0.92) * H, v: rand(12, 30), p: rand(0, 6) });
}
// ---- 6. DEEP SEA ABYSS
function bgAbyss(t) {
  const dt = bgDt(9, t), cx = colX();
  ctx.drawImage(lay('abyss', W, H, (x) => {
    x.fillStyle = lgx(x, 0, H, [[0, '#0a3d66'], [0.3, '#05264a'], [0.7, '#020f24'], [1, '#00050f']]); x.fillRect(0, 0, W, H);
    x.fillStyle = '#031326'; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 10) x.lineTo(px, H * 0.8 - hash(px * 0.031) * H * 0.06 - Math.sin(px * 0.013) * H * 0.03); x.lineTo(W, H); x.fill();
    x.fillStyle = '#010913'; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 8) x.lineTo(px, H * 0.9 - hash(px * 0.11 + 4) * H * 0.03); x.lineTo(W, H); x.fill();
    for (let i = 0; i < 12; i++) { // tube worms + coral fans
      const bx = hash(i * 9.3) * W, by = H * (0.88 + hash(i * 2.1) * 0.06), h = 18 + hash(i * 4.7) * 46;
      x.strokeStyle = i % 2 ? '#0b2238' : '#14203a'; x.lineWidth = 3 + (i % 3); x.lineCap = 'round';
      x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + (hash(i) - 0.5) * 20, by - h * 0.6, bx + (hash(i * 3) - 0.5) * 14, by - h); x.stroke();
    }
    x.lineCap = 'butt';
  }), 0, 0, W, H);
  // god rays from the far surface, swaying
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 4; k++) {
    const x0 = W * (0.15 + k * 0.25) + Math.sin(t * 0.3 + k * 2) * W * 0.05, a = 0.035 + 0.025 * Math.sin(t * 0.5 + k * 1.7);
    ctx.fillStyle = lg(0, H * 0.75, [[0, 'rgba(120,220,255,' + a + ')'], [1, 'rgba(120,220,255,0)']]);
    ctx.beginPath(); ctx.moveTo(x0 - 18, 0); ctx.lineTo(x0 + 18, 0); ctx.lineTo(x0 + 70 + k * 10, H * 0.75); ctx.lineTo(x0 - 40, H * 0.75); ctx.fill();
  }
  ctx.restore();
  // caustic shimmer near the top (simple water animation)
  ctx.strokeStyle = 'rgba(160,230,255,0.12)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let k = 0; k < 4; k++) { const yy = H * (0.02 + k * 0.035); for (let px = 0; px <= W; px += 12) { const y = yy + Math.sin(px * 0.04 + t * (1.2 + k * 0.3) + k) * 3 + Math.sin(px * 0.11 - t * 2) * 1.2; if (px) ctx.lineTo(px, y); else ctx.moveTo(px, y); } }
  ctx.stroke();
  // glowing coral tips
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) { const bx = hash(i * 9.3) * W, by = H * (0.88 + hash(i * 2.1) * 0.06), h = 18 + hash(i * 4.7) * 46, tx = bx + (hash(i * 3) - 0.5) * 14, ty = by - h; glowAt(i % 3 ? 'rgba(80,255,220,1)' : 'rgba(255,90,200,1)', tx, ty, 9, 0.5 + 0.4 * Math.sin(t * 2 + i)); }
  // plankton sparkle
  for (const p of BG.plank) { const a = Math.pow(Math.max(0, Math.sin(t * p.f + p.p)), 6); if (a > 0.05) glowAt('rgba(120,255,240,1)', p.x + Math.sin(t * 0.3 + p.p) * 6, p.y, 5, a * 0.8); }
  ctx.globalCompositeOperation = 'source-over';
  // marine snow
  ctx.fillStyle = 'rgba(210,235,255,0.55)';
  for (const p of BG.snow) { p.y += p.v * dt; p.x += Math.sin(t * 0.6 + p.p) * 4 * dt; if (p.y > H) { p.y = -3; p.x = Math.random() * W; } ctx.fillRect(p.x, p.y, p.s, p.s); }
  // jellyfish: pulsing bells drifting upward, trailing wavy tentacles
  for (const j of BG.jelly) {
    const pulse = Math.sin(t * 2.2 + j.p), k = 0.5 + 0.5 * pulse, r = 16 * j.s;
    j.y -= (j.v * (0.4 + Math.max(0, -pulse))) * dt; j.x += Math.sin(t * 0.4 + j.p) * 6 * dt;
    if (j.y < -60) { j.y = H + 60; j.x = rand(0.05, 0.95) * W; }
    ctx.globalCompositeOperation = 'lighter'; glowAt(j.c.replace('1)', '0.9)'), j.x, j.y, r * 3, 0.35); ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = j.c.replace('1)', '0.45)'); ctx.lineWidth = 1.2; ctx.beginPath();
    for (let q = 0; q < 5; q++) { const tx = j.x - r * 0.7 + q * r * 0.35; ctx.moveTo(tx, j.y); for (let s2 = 1; s2 <= 6; s2++) ctx.lineTo(tx + Math.sin(t * 3 + q + s2 * 0.8) * 3 * j.s, j.y + s2 * 6 * j.s * (1.1 - k * 0.2)); }
    ctx.stroke();
    ctx.fillStyle = j.c.replace('1)', '0.55)'); ctx.beginPath(); ctx.ellipse(j.x, j.y, r * (0.85 + 0.2 * k), r * (0.75 - 0.15 * k), 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(j.x - r * 0.25, j.y - r * 0.35, r * 0.25, r * 0.12, -0.3, 0, 7); ctx.fill();
  }
  // the anglerfish: slow patrol, glowing lure bobbing ahead of a toothy grin
  const an = BG.angler, sp = 22;
  an.x += an.dir * sp * dt; if (an.x > W + 60) an.dir = -1; else if (an.x < -60) an.dir = 1;
  const ay = an.y + Math.sin(t * 0.7) * H * 0.04, s = Math.min(1.4, Math.max(0.9, W / 360));
  ctx.save(); ctx.translate(an.x, ay); ctx.scale(an.dir * s, s);
  const lx = 36 + Math.sin(t * 1.6) * 3, ly = -38 + Math.cos(t * 2.1) * 4;
  ctx.strokeStyle = '#1c3550'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(6, -18); ctx.quadraticCurveTo(24, -50, lx, ly); ctx.stroke();
  ctx.fillStyle = '#0f2236'; ctx.beginPath(); ctx.moveTo(-30, -4); ctx.lineTo(-48, -18); ctx.lineTo(-44, 2); ctx.lineTo(-50, 18); ctx.lineTo(-30, 6); ctx.fill(); // tail
  ctx.fillStyle = '#132a42'; ctx.beginPath(); ctx.ellipse(0, 0, 32, 22, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a1a2a'; ctx.beginPath(); ctx.moveTo(4, -20); ctx.lineTo(-6, -30); ctx.lineTo(-14, -19); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(-14, 28); ctx.lineTo(-20, 16); ctx.fill();
  ctx.fillStyle = '#05080f'; ctx.beginPath(); ctx.moveTo(32, -6); ctx.quadraticCurveTo(14, 4, 32, 14); ctx.lineTo(36, 4); ctx.fill(); // mouth
  ctx.fillStyle = '#e8f4ff'; for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.moveTo(22 + q * 3, -2 + q * 0.5); ctx.lineTo(24 + q * 3, 4); ctx.lineTo(26 + q * 3, -1 + q * 0.5); ctx.fill(); ctx.beginPath(); ctx.moveTo(22 + q * 3, 12 - q * 0.3); ctx.lineTo(24 + q * 3, 6); ctx.lineTo(26 + q * 3, 12 - q * 0.3); ctx.fill(); }
  ctx.fillStyle = '#d8fff4'; ctx.beginPath(); ctx.arc(14, -8, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(15.5, -8, 2.4, 0, 7); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; const lp = 0.7 + 0.3 * Math.sin(t * 5); glowAt('rgba(140,255,230,1)', lx, ly, 26 + lp * 8, 0.75); glowAt('rgba(255,255,255,1)', lx, ly, 6, 0.9);
  ctx.restore(); ctx.globalCompositeOperation = 'source-over';
  // bubbles rising from vents
  if (BG.abub.length < 14 && Math.random() < dt * 3) BG.abub.push({ x: Math.random() < 0.5 ? cx + rand(-30, 30) : rand(0.05, 0.95) * W, y: H * 0.92, r: rand(1.5, 4), v: rand(25, 50), p: rand(0, 6) });
  ctx.strokeStyle = 'rgba(190,240,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = BG.abub.length - 1; i >= 0; i--) { const b = BG.abub[i]; b.y -= b.v * dt; if (b.y < -10) { BG.abub.splice(i, 1); continue; } const bx = b.x + Math.sin(t * 3 + b.p) * 3; ctx.moveTo(bx + b.r, b.y); ctx.arc(bx, b.y, b.r, 0, 7); }
  ctx.stroke();
}
// ---- 7. CRYSTAL CAVERNS
function crystalPath(x, cx, cy, s, n, seed) { // cluster of hexagonal crystal prisms
  const shards = [];
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.38 + (hash(seed + i) - 0.5) * 0.3, h = s * (26 + hash(seed * 3 + i) * 34) * (i === (n >> 1) ? 1.35 : 1), w = s * (6 + hash(seed * 5 + i) * 6); shards.push([a, h, w]); }
  return shards;
}
function bgCaverns(t) {
  const dt = bgDt(10, t), py = H * 0.9, COLS2 = ['#7df9ff', '#ff7ae0', '#b38bff'];
  ctx.drawImage(lay('cave', W, H, (x) => {
    x.fillStyle = lgx(x, 0, H, [[0, '#0b0620'], [0.4, '#1a0f3a'], [0.8, '#12183a'], [1, '#050814']]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const bx = hash(i * 2.3) * W, by = hash(i * 5.9) * H * 0.85, r = 20 + hash(i * 8.1) * 60; x.fillStyle = rgx(x, bx, by, 2, r, [[0, i % 3 ? 'rgba(40,20,80,0.5)' : 'rgba(20,50,90,0.45)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(bx - r, by - r, r * 2, r * 2); }
    // cave walls
    x.fillStyle = '#080416'; x.beginPath(); x.moveTo(0, 0); for (let yy = 0; yy <= H; yy += 20) x.lineTo(14 + hash(yy * 0.37) * 22, yy); x.lineTo(0, H); x.fill();
    x.beginPath(); x.moveTo(W, 0); for (let yy = 0; yy <= H; yy += 20) x.lineTo(W - 14 - hash(yy * 0.53) * 22, yy); x.lineTo(W, H); x.fill();
    // stalactites
    x.fillStyle = '#0a0519'; x.fillRect(0, 0, W, 10);
    for (const st of BG.stal) { x.fillStyle = '#0d0720'; x.beginPath(); x.moveTo(st.x - st.w, 0); x.lineTo(st.x - st.w * 0.3, st.len * 0.6); x.lineTo(st.x, st.len); x.lineTo(st.x + st.w * 0.35, st.len * 0.55); x.lineTo(st.x + st.w, 0); x.fill(); x.fillStyle = 'rgba(125,249,255,0.18)'; x.beginPath(); x.moveTo(st.x - st.w * 0.3, st.len * 0.6); x.lineTo(st.x, st.len); x.lineTo(st.x - st.w * 0.1, st.len * 0.4); x.fill(); }
    // underground pool
    x.fillStyle = lgx(x, py, H, [[0, '#123a5a'], [1, '#04101e']]); x.fillRect(0, py, W, H - py);
    // crystal clusters
    for (const cl of BG.crys) {
      const shards = crystalPath(x, cl.x, cl.y, cl.s, 5, cl.x * 0.01), col = COLS2[cl.c];
      for (const [a, h, w] of shards) {
        x.save(); x.translate(cl.x, cl.y); x.rotate(a + Math.PI / 2);
        x.fillStyle = lgx(x, -h, 0, [[0, '#ffffff'], [0.2, col], [1, 'rgba(20,10,50,0.9)']]);
        x.beginPath(); x.moveTo(-w, 0); x.lineTo(-w, -h * 0.8); x.lineTo(0, -h); x.lineTo(w, -h * 0.8); x.lineTo(w, 0); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.3)'; x.beginPath(); x.moveTo(-w * 0.2, 0); x.lineTo(-w * 0.2, -h * 0.85); x.lineTo(0, -h); x.lineTo(w * 0.15, -h * 0.85); x.lineTo(w * 0.15, 0); x.fill();
        x.restore();
      }
    }
  }), 0, 0, W, H);
  // crystal glow pulse + sparkles
  ctx.globalCompositeOperation = 'lighter';
  BG.crys.forEach((cl, i) => glowAt(['rgba(125,249,255,1)', 'rgba(255,122,224,1)', 'rgba(179,139,255,1)'][cl.c], cl.x, cl.y - 24 * cl.s, 60 * cl.s, 0.22 + 0.14 * Math.sin(t * 1.5 + i * 1.3)));
  for (let i = 0; i < 22; i++) {
    const cl = BG.crys[i % BG.crys.length], a = Math.pow(Math.max(0, Math.sin(t * (1.3 + hash(i) * 2) + i * 2.7)), 12); if (a < 0.05) continue;
    const sx = cl.x + (hash(i * 3.3) - 0.5) * 44 * cl.s, sy = cl.y - hash(i * 7.1) * 60 * cl.s, r = 2 + a * 5;
    ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.fillRect(sx - r, sy - 0.6, r * 2, 1.2); ctx.fillRect(sx - 0.6, sy - r, 1.2, r * 2);
  }
  for (const m of BG.motes) { m.y -= m.v * dt; m.x += Math.sin(t + m.p) * 5 * dt; if (m.y < -5) { m.y = H + 5; m.x = Math.random() * W; } glowAt('rgba(180,140,255,1)', m.x, m.y, 4, 0.4 + 0.3 * Math.sin(t * 2 + m.p)); }
  ctx.globalCompositeOperation = 'source-over';
  // pool shimmer
  ctx.strokeStyle = 'rgba(140,230,255,0.25)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let k = 0; k < 3; k++) { const yy = py + 4 + k * (H - py) / 3.5; for (let px = 0; px <= W; px += 12) { const y = yy + Math.sin(px * 0.05 + t * (1 + k * 0.3) + k) * (1 + k * 0.5); if (px) ctx.lineTo(px, y); else ctx.moveTo(px, y); } }
  ctx.stroke();
  // dripping crystals: glowing drops form at stalactite tips, fall, ripple the pool
  for (const d of BG.cdrips) {
    if (d.ph === 'wait') { d.w -= dt; if (d.w <= 0) { d.ph = 'grow'; d.r = 0; } continue; }
    if (d.ph === 'grow') { d.r += dt * 3 / d.gr; if (d.r >= 3) { d.ph = 'fall'; d.y = d.y0 + 3; d.vy = 20; } }
    else { d.vy += 900 * dt; d.y += d.vy * dt; if (d.y >= py) { ambEv('cave', 'drip', d.x); d.ph = 'wait'; d.w = rand(0.4, 2.5); d.gr = rand(1, 2.6); if (BG.cring.length < 14) BG.cring.push({ x: d.x, t: 0 }); for (let k = 0; k < 4 && BG.csplash.length < 24; k++) BG.csplash.push({ x: d.x, y: py, vx: rand(-40, 40), vy: rand(-150, -70) }); } }
    ctx.globalCompositeOperation = 'lighter'; glowAt('rgba(125,249,255,1)', d.x, d.ph === 'grow' ? d.y0 + d.r : d.y, 9, 0.6); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#d9fbff'; ctx.beginPath(); if (d.ph === 'grow') ctx.arc(d.x, d.y0 + d.r, d.r, 0, 7); else ctx.ellipse(d.x, d.y, 2, 3.4, 0, 0, 7); ctx.fill();
  }
  for (let i = BG.csplash.length - 1; i >= 0; i--) { const sp = BG.csplash[i]; sp.vy += 600 * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; if (sp.y > py + 2) { BG.csplash.splice(i, 1); continue; } ctx.fillStyle = 'rgba(200,250,255,0.8)'; ctx.fillRect(sp.x - 1, sp.y - 1, 2, 2); }
  for (let i = BG.cring.length - 1; i >= 0; i--) { const r = BG.cring[i]; r.t += dt; const k = r.t / 1.2; if (k >= 1) { BG.cring.splice(i, 1); continue; } ctx.strokeStyle = 'rgba(160,240,255,' + 0.6 * (1 - k) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(r.x, py + 2, 3 + k * 28, 1 + k * 6, 0, 0, 7); ctx.stroke(); }
}
// ---- 8. CLOCKWORK FACTORY
function gearSpr(gg) {
  const R = gg.r + 8, key = 'gear' + gg.i + '_' + Math.round(gg.r);
  return lay(key, R * 2, R * 2, (x) => {
    x.translate(R, R); const n = gg.n, ro = gg.r + 6, ri = gg.r - 2, cols = gg.c ? ['#d9a441', '#8a5a1c'] : ['#c27b3a', '#6e3b16'];
    x.fillStyle = rgx(x, -gg.r * 0.3, -gg.r * 0.3, 2, gg.r * 1.3, [[0, cols[0]], [1, cols[1]]]); x.beginPath();
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, da = Math.PI / n; x.lineTo(Math.cos(a - da * 0.55) * ri, Math.sin(a - da * 0.55) * ri); x.lineTo(Math.cos(a - da * 0.32) * ro, Math.sin(a - da * 0.32) * ro); x.lineTo(Math.cos(a + da * 0.32) * ro, Math.sin(a + da * 0.32) * ro); x.lineTo(Math.cos(a + da * 0.55) * ri, Math.sin(a + da * 0.55) * ri); }
    x.closePath(); x.fill(); x.strokeStyle = 'rgba(30,15,5,0.8)'; x.lineWidth = 1.5; x.stroke();
    x.globalCompositeOperation = 'destination-out';
    const spokes = gg.r > 30 ? 5 : 4; for (let k = 0; k < spokes; k++) { const a = k / spokes * Math.PI * 2; x.beginPath(); x.arc(Math.cos(a + 0.6) * gg.r * 0.55, Math.sin(a + 0.6) * gg.r * 0.55, gg.r * 0.2, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-over';
    x.strokeStyle = 'rgba(255,230,170,0.35)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, gg.r * 0.82, 0, 7); x.stroke();
    x.fillStyle = '#3a2410'; x.beginPath(); x.arc(0, 0, gg.r * 0.2, 0, 7); x.fill(); x.fillStyle = '#e8c27a'; x.beginPath(); x.arc(0, 0, gg.r * 0.09, 0, 7); x.fill();
  });
}
function bgClockwork(t) {
  const dt = bgDt(11, t), fy = H * 0.94;
  ctx.drawImage(lay('clock', W, H, (x) => {
    x.fillStyle = lgx(x, 0, H, [[0, '#24150a'], [0.5, '#3a2412'], [1, '#160c05']]); x.fillRect(0, 0, W, H);
    const pw = 64, ph = 80; // riveted wall panels
    for (let r = 0; r * ph < H; r++) for (let c = 0; c * pw < W; c++) { const hh = hash(r * 7.1 + c * 3.3); x.fillStyle = 'rgba(' + (60 + hh * 30 | 0) + ',' + (38 + hh * 16 | 0) + ',20,0.55)'; x.fillRect(c * pw + 2, r * ph + 2, pw - 4, ph - 4); x.fillStyle = 'rgba(230,190,120,0.35)'; for (const [u, v] of [[6, 6], [pw - 8, 6], [6, ph - 8], [pw - 8, ph - 8]]) { x.beginPath(); x.arc(c * pw + u, r * ph + v, 1.6, 0, 7); x.fill(); } }
    const pipe = (y, d, c1, c2) => { x.fillStyle = lgx(x, y - d / 2, y + d / 2, [[0, c1], [0.45, c2], [1, '#1a0e05']]); x.fillRect(0, y - d / 2, W, d); x.fillStyle = 'rgba(0,0,0,0.4)'; for (let px = 20; px < W; px += 90) x.fillRect(px, y - d / 2 - 2, 7, d + 4); };
    pipe(H * 0.3, 16, '#8a4b20', '#e09a5a'); pipe(H * 0.72, 12, '#6e5a2a', '#c9a94e');
    x.fillStyle = '#120a04'; x.fillRect(0, fy, W, H - fy); x.fillStyle = '#4a3016'; x.fillRect(0, fy - 4, W, 4);
    // pressure gauge
    const gx = W * 0.5, gy = H * 0.42, gr = Math.min(W, H) * 0.06; x.fillStyle = '#c9a94e'; x.beginPath(); x.arc(gx, gy, gr + 4, 0, 7); x.fill(); x.fillStyle = '#f4ecd8'; x.beginPath(); x.arc(gx, gy, gr, 0, 7); x.fill();
    x.strokeStyle = '#3a2410'; x.lineWidth = 1.5; for (let k = 0; k <= 8; k++) { const a = Math.PI * 0.75 + k / 8 * Math.PI * 1.5; x.beginPath(); x.moveTo(gx + Math.cos(a) * gr * 0.75, gy + Math.sin(a) * gr * 0.75); x.lineTo(gx + Math.cos(a) * gr * 0.92, gy + Math.sin(a) * gr * 0.92); x.stroke(); }
    x.fillStyle = 'rgba(200,40,30,0.6)'; x.beginPath(); x.arc(gx, gy, gr * 0.9, Math.PI * 1.95, Math.PI * 2.25); x.arc(gx, gy, gr * 0.75, Math.PI * 2.25, Math.PI * 1.95, true); x.fill();
  }), 0, 0, W, H);
  // gauge needle wobbling
  { const gx = W * 0.5, gy = H * 0.42, gr = Math.min(W, H) * 0.06, a = Math.PI * 0.75 + (0.55 + 0.25 * Math.sin(t * 0.7) + 0.04 * Math.sin(t * 17)) * Math.PI * 1.5;
    ctx.strokeStyle = '#b3201a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(a) * gr * 0.85, gy + Math.sin(a) * gr * 0.85); ctx.stroke(); ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.arc(gx, gy, 3, 0, 7); ctx.fill(); }
  // interlocking spinning gears
  for (const gg of BG.gears) { const sp = gearSpr(gg), R = gg.r + 8; ctx.save(); ctx.translate(gg.x, gg.y); ctx.rotate(t * gg.w + (gg.i % 2) * Math.PI / gg.n); ctx.drawImage(sp, -R, -R, R * 2, R * 2); ctx.restore(); }
  // piston pumping
  { const px = W * 0.93, top = H * 0.45, k = 0.5 + 0.5 * Math.sin(t * 3.2), rodY = top + 20 + k * 40;
    ctx.fillStyle = '#5a3a18'; ctx.fillRect(px - 12, top, 24, 22); ctx.fillStyle = '#c9a94e'; ctx.fillRect(px - 4, top + 20, 8, rodY - top - 20); ctx.fillStyle = '#8a5a1c'; ctx.fillRect(px - 14, rodY, 28, 12); }
  // steam vents puffing
  const puff = puffSpr();
  for (const v of BG.vents) { v.next -= dt; if (v.next <= 0) { v.next = rand(1.6, 3.5); for (let k = 0; k < 7 && BG.steam.length < 60; k++) BG.steam.push({ x: v.x + rand(-4, 4), y: v.y, vx: rand(-14, 14), vy: rand(-70, -35), r: rand(6, 12), t: 0, life: rand(1.2, 2.2) }); } }
  for (let i = BG.steam.length - 1; i >= 0; i--) { const p = BG.steam[i]; p.t += dt; if (p.t > p.life) { BG.steam.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - dt * 0.6; const k = p.t / p.life, r = p.r * (1 + k * 3); ctx.globalAlpha = 0.45 * (1 - k); ctx.drawImage(puff, p.x - r, p.y - r, r * 2, r * 2); }
  ctx.globalAlpha = 1;
  // rotating warning beacon
  { const bx = W * 0.96, by = H * 0.06, a = t * 4; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(bx, by); ctx.fillStyle = 'rgba(255,150,40,0.12)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, W * 0.5, a, a + 0.35); ctx.fill(); ctx.restore(); ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.fill(); }
  // factory-floor conveyor with crates
  ctx.fillStyle = '#2a2a2e'; ctx.fillRect(0, fy + 4, W, 10); ctx.fillStyle = '#5a5a60'; const off = (t * 40) % 16; for (let px = -16 + off; px < W; px += 16) ctx.fillRect(px, fy + 5, 8, 2);
  for (const c of BG.crates) { c.x += 40 * dt; if (c.x > W + 40) c.x = -40; const s = 22 * c.s; ctx.fillStyle = ['#8a5a2b', '#6b4a8a', '#3a6a5a'][c.c]; ctx.fillRect(c.x, fy + 4 - s, s, s); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(c.x, fy + 4 - s, s, s); ctx.beginPath(); ctx.moveTo(c.x, fy + 4 - s); ctx.lineTo(c.x + s, fy + 4); ctx.stroke(); }
}
// ---- 9. HAUNTED FOREST
function twistedTree(x, bx, by, h, w, seed, col) {
  const br = (sx, sy, len, ang, wd, d) => {
    const ex = sx + Math.cos(ang) * len, ey = sy + Math.sin(ang) * len, mx = (sx + ex) / 2 + Math.cos(ang + 1.57) * len * 0.25 * (hash(seed + d * 3.1 + sx) - 0.5) * 2, my = (sy + ey) / 2 + Math.sin(ang + 1.57) * len * 0.25;
    x.strokeStyle = col; x.lineWidth = wd; x.lineCap = 'round'; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
    if (d <= 0 || wd < 1) return;
    const n = 2 + (hash(seed + sx * 0.1 + d) > 0.6 ? 1 : 0);
    for (let k = 0; k < n; k++) br(ex, ey, len * (0.6 + hash(seed + k + d * 7 + ex) * 0.25), ang + (k - (n - 1) / 2) * 0.75 + (hash(seed * 2 + k + ey) - 0.5) * 0.5, wd * 0.62, d - 1);
  };
  x.fillStyle = col; x.beginPath(); x.moveTo(bx - w * 1.6, by); x.quadraticCurveTo(bx - w * 0.4, by - h * 0.2, bx - w * 0.5, by - h * 0.5); x.lineTo(bx + w * 0.5, by - h * 0.5); x.quadraticCurveTo(bx + w * 0.4, by - h * 0.2, bx + w * 1.6, by); x.fill();
  br(bx, by - h * 0.45, h * 0.35, -Math.PI / 2 + (hash(seed) - 0.5) * 0.4, w, 4);
  x.fillStyle = 'rgba(0,0,0,0.9)'; x.beginPath(); x.ellipse(bx, by - h * 0.3, w * 0.25, w * 0.4, 0, 0, 7); x.fill(); // hollow
}
function bgHaunted(t) {
  const dt = bgDt(12, t), hz = H * 0.62, cx = colX();
  ctx.drawImage(lay('haunt', W, H, (x) => {
    x.fillStyle = lgx(x, 0, hz, [[0, '#07030f'], [0.6, '#1c0f30'], [1, '#2e1d3c']]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.2 + hash(i * 3) * 0.5) + ')'; x.fillRect(hash(i * 1.7) * W, hash(i * 4.3) * hz * 0.7, 1.2, 1.2); }
    const mx = W * 0.72, my = H * 0.13, mr = Math.min(W, H) * 0.1;
    x.fillStyle = rgx(x, mx, my, mr, mr * 3.5, [[0, 'rgba(220,255,200,0.35)'], [1, 'rgba(220,255,200,0)']]); x.fillRect(0, 0, W, hz);
    x.fillStyle = rgx(x, mx - mr * 0.3, my - mr * 0.3, 2, mr * 1.2, [[0, '#fbffe6'], [1, '#c8d9a0']]); x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill();
    x.fillStyle = 'rgba(120,140,90,0.3)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(mx + (hash(i * 2) - 0.5) * mr * 1.2, my + (hash(i * 5) - 0.5) * mr * 1.2, mr * (0.1 + hash(i) * 0.12), 0, 7); x.fill(); }
    // distant hill with the vampire's tomb (where the path leads)
    x.fillStyle = '#140b20'; x.beginPath(); x.moveTo(0, hz); x.quadraticCurveTo(W * 0.3, hz - H * 0.05, W * 0.55, hz - H * 0.09); x.quadraticCurveTo(W * 0.8, hz - H * 0.06, W, hz - H * 0.02); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    const tx = W * 0.55, ty = hz - H * 0.09; x.fillStyle = '#0a0512'; x.fillRect(tx - 16, ty - 22, 32, 22); x.beginPath(); x.moveTo(tx - 20, ty - 22); x.lineTo(tx, ty - 36); x.lineTo(tx + 20, ty - 22); x.fill(); x.fillRect(tx - 1.5, ty - 46, 3, 12); x.fillRect(tx - 6, ty - 42, 12, 3);
    x.fillStyle = '#0d0716'; x.beginPath(); x.moveTo(0, H); x.lineTo(0, hz + H * 0.05); x.quadraticCurveTo(W * 0.5, hz + H * 0.02, W, hz + H * 0.06); x.lineTo(W, H); x.fill();
    // winding path to the tomb
    x.fillStyle = 'rgba(80,70,90,0.45)'; x.beginPath(); x.moveTo(W * 0.38, H); x.quadraticCurveTo(W * 0.62, H * 0.8, W * 0.46, hz + H * 0.04); x.quadraticCurveTo(W * 0.52, hz - H * 0.04, tx - 2, ty); x.lineTo(tx + 2, ty); x.quadraticCurveTo(W * 0.56, hz - H * 0.03, W * 0.5, hz + H * 0.04); x.quadraticCurveTo(W * 0.7, H * 0.8, W * 0.6, H); x.fill();
    // gravestones
    [[0.12, 0.86, 1], [0.3, 0.8, 0.8], [0.78, 0.84, 0.9], [0.9, 0.9, 1.1]].forEach(([gx, gy, s]) => { x.fillStyle = '#211a2c'; const w = 14 * s, h = 22 * s; x.beginPath(); x.moveTo(gx * W - w / 2, gy * H); x.lineTo(gx * W - w / 2, gy * H - h + w / 2); x.arc(gx * W, gy * H - h + w / 2, w / 2, Math.PI, 0); x.lineTo(gx * W + w / 2, gy * H); x.fill(); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(gx * W - 1, gy * H - h * 0.7, 2, h * 0.4); });
    // twisted trees framing the scene
    twistedTree(x, W * 0.08, H * 0.98, H * 0.75, 16, 1.3, '#050208');
    twistedTree(x, W * 0.36, H * 0.86, H * 0.4, 8, 4.2, '#0b0612');
    twistedTree(x, W * 0.9, H * 0.97, H * 0.7, 15, 7.7, '#050208');
    twistedTree(x, cx - 6, H * 0.84, H * 0.3, 6, 2.9, '#0d0716');
  }), 0, 0, W, H);
  // tomb window flicker far away
  { const tx = W * 0.55, ty = H * 0.62 - H * 0.09, f = hash(Math.floor(t * 9)) < 0.2 ? 0.3 : 0.9; ctx.globalCompositeOperation = 'lighter'; glowAt('rgba(255,60,80,1)', tx, ty - 11, 12, f * 0.6); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(255,90,90,' + f + ')'; ctx.fillRect(tx - 3, ty - 14, 6, 7); }
  // a bat crossing the moon now and then
  const hb = BG.hbat; hb.t -= dt;
  if (!hb.on && hb.t <= 0) { hb.on = true; hb.x = -20; hb.y = H * rand(0.08, 0.2); hb.v = rand(80, 130); }
  if (hb.on) { hb.x += hb.v * dt; const fl = 0.5 + 0.5 * Math.sin(t * 16); ctx.save(); ctx.translate(hb.x, hb.y + Math.sin(t * 5) * 6); batPath(ctx, 10, fl); ctx.fillStyle = '#05020a'; ctx.fill(); ctx.restore(); if (hb.x > W + 30) { hb.on = false; hb.t = rand(5, 10); } }
  // drifting fog banks (two layers, opposite speeds)
  const fog = lay('fogband', W * 2, H * 0.3, (x) => { for (let i = 0; i < 26; i++) { const fx = hash(i * 1.9) * W * 2, fy = H * 0.15 + (hash(i * 3.7) - 0.5) * H * 0.16, r = 40 + hash(i * 5.3) * 70; x.fillStyle = rgx(x, fx, fy, 2, r, [[0, 'rgba(190,210,200,0.32)'], [1, 'rgba(190,210,200,0)']]); x.fillRect(fx - r, fy - r, r * 2, r * 2); } });
  for (const [yy, sp, a] of [[H * 0.56, 14, 0.7], [H * 0.76, -22, 0.9]]) { const o = ((t * sp) % (W * 2) + W * 2) % (W * 2); ctx.globalAlpha = a; ctx.drawImage(fog, o - W * 2, yy - H * 0.15, W * 2, H * 0.3); ctx.drawImage(fog, o, yy - H * 0.15, W * 2, H * 0.3); }
  ctx.globalAlpha = 1;
  // will-o-wisps
  ctx.globalCompositeOperation = 'lighter';
  for (const w of BG.wisps) { w.x += Math.sin(t * 0.5 + w.p) * w.v * dt; w.y += Math.cos(t * 0.7 + w.p) * w.v * 0.6 * dt; glowAt('rgba(157,255,106,1)', w.x, w.y, 7, 0.35 + 0.35 * Math.sin(t * 3 + w.p)); }
  // glowing eyes in the dark, blinking (and sometimes vanishing to reappear elsewhere)
  for (const e of BG.eyes) {
    e.next -= dt; if (e.next <= 0) { if (Math.random() < 0.2) e.on = !e.on; else e.blink = 0.18; e.next = rand(1.5, 4.5); }
    if (e.blink > 0) e.blink -= dt;
    if (!e.on) continue;
    const lid = e.blink > 0 ? Math.sin((e.blink / 0.18) * Math.PI) : 0, col = ['rgba(255,220,60,1)', 'rgba(255,60,60,1)', 'rgba(150,255,90,1)'][e.c], s = e.s, look = Math.sin(t * 0.6 + e.x) * 1.2;
    for (const dx of [-5 * s, 5 * s]) { glowAt(col, e.x + dx, e.y, 8 * s, 0.45 * (1 - lid)); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(e.x + dx + look, e.y, 2.6 * s, Math.max(0.2, 2 * s * (1 - lid)), 0, 0, 7); ctx.fill(); }
  }
  ctx.globalCompositeOperation = 'source-over';
}
// ---- 10. VAMPIRE'S TOMB (final boss)
// ---- v14: Count Blockula looming in the tomb's sky. He laughs (head back, jaw flapping in time with the
// "MWAH-HA-HA-HA" syllables, shoulders shaking, claws up, cape flapping, eyes blazing), flinches and turns red on
// every OUCH, and fades away when defeated. Off the boss stage (store preview) he laughs silently now and then.
function vampAnim(dt) {
  const V = BG.vamp || (BG.vamp = { lt: -1, next: 6, gone: 0, ouch: 0, q: 0, hit: 0, lv: 'smug', ld: LAUGHS.smug.dur }), b = g.boss && g.stage === BOSS ? g.boss : null;
  if (b) {
    V.lv = b.lv || 'cackle'; V.ld = voxDur('vamp', V.lv); V.lt = b.laugh > 0 ? Math.max(0, V.ld - b.laugh) : -1; V.ouch = b.ouch || 0; V.q = b.ouchQ || 0; V.hit = b.hit || 0;
    V.gone = b.hp <= 0 ? Math.min(1, V.gone + dt * 0.7) : 0;
  } else {
    V.gone = g.won && g.stage === BOSS ? 1 : 0; V.ouch = 0; V.hit = 0;
    V.next -= dt; if (V.lt >= 0) { V.lt += dt; if (V.lt > V.ld) V.lt = -1; } else if (V.next <= 0) { V.lv = Math.random() < 0.5 ? 'smug' : 'gloat'; V.ld = voxDur('vamp', V.lv); V.lt = 0; V.next = rand(10, 15); }
  }
  return V;
}
// drawn into a small low-res offscreen canvas at ~30 Hz, then blitted (it's a soft background figure behind the board glass, keeps the frame rate)
function glowX(X, col, x, y, r, a) { X.globalAlpha = a; X.drawImage(glowSpr(col), x - r, y - r, r * 2, r * 2); X.globalAlpha = 1; }
function drawBgVampire(t, dt) {
  const V = vampAnim(dt); if (V.gone >= 1) return null;
  const s = Math.min(W * 0.16, H * 0.085), ox = 2.95 * s, oy = 1.35 * s, vw = 5.9 * s, vh = 6.4 * s, k = 1;
  let C = BG.vcv; if (!C || C.s !== s) { C = BG.vcv = document.createElement('canvas'); C.width = Math.ceil(vw * k); C.height = Math.ceil(vh * k); C.s = s; C.x = C.getContext('2d'); C.t = -1; }
  if (t - C.t >= (V.lt >= 0 || V.ouch > 0 || V.hit > 0 || V.gone > 0 ? 1 / 30 : 1 / 15) || t < C.t) { C.t = t; const X = C.x; X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, C.width, C.height); X.setTransform(k, 0, 0, k, 0, 0); paintBgVampire(X, t, V, s, ox, oy); }
  const x0 = L.bx + L.cell * COLS / 2 - ox, y0 = H * 0.25 - oy; ctx.drawImage(C, x0, y0, vw, vh); return [x0, y0, vw, vh];
}
function paintBgVampire(X, t, V, s, cx, cy) {
  const lt = V.lt, lk = lt < 0 ? 0 : Math.min(1, lt / 0.15, (V.ld - lt) / 0.3); // laugh envelope
  const jw = lt >= 0 ? voxJaw('vamp', V.lv, lt) : -1, jaw = jw >= 0 ? jw : (lt >= 0 ? laughJaw(V.lv, lt) : 0);
  const ok = V.ouch > 0 ? Math.min(1, V.ouch / 0.9) : 0, hurt = Math.max(ok, V.hit > 0 ? V.hit / 0.9 * 0.5 : 0);
  const shakeY = lk * jaw * s * 0.07, flinch = ok * Math.sin(t * 48) * s * 0.12;
  X.save(); X.globalAlpha = 1 - V.gone; X.translate(cx + flinch, cy + V.gone * s * 0.8); const sc = 1 - V.gone * 0.3; X.scale(sc, sc);
  X.globalCompositeOperation = 'lighter'; glowX(X, hurt > 0.3 ? 'rgba(255,40,40,1)' : 'rgba(255,30,70,1)', 0, s * 1.5, s * 2.75, 0.16 + lk * 0.14 + hurt * 0.3); X.globalCompositeOperation = 'source-over';
  // cape (flutters harder while he laughs), fading into the mist behind the mausoleum
  const fl = s * (0.06 + lk * 0.16 + ok * 0.1), cg = X.createLinearGradient(0, s * 0.5, 0, s * 4.6);
  cg.addColorStop(0, '#14000b'); cg.addColorStop(0.55, 'rgba(20,0,11,0.92)'); cg.addColorStop(1, 'rgba(20,0,11,0)');
  X.fillStyle = cg; X.beginPath(); X.moveTo(-s * 0.55, s * 0.62 + shakeY);
  X.quadraticCurveTo(-s * 1.9, s * 0.9 + shakeY, -s * 2.7 + Math.sin(t * 5.3) * fl, s * 4.4);
  for (let k = 1; k <= 8; k++) { const u = -2.7 + k * 5.4 / 8; X.lineTo(s * u + Math.sin(t * 6 + k) * fl * 0.5, s * (4.4 + (k % 2 ? 0.25 : 0)) + Math.sin(t * 7.1 + k * 1.7) * fl); }
  X.quadraticCurveTo(s * 1.9, s * 0.9 + shakeY, s * 0.55, s * 0.62 + shakeY); X.fill();
  const lg = X.createLinearGradient(0, s * 0.8, 0, s * 4.2); lg.addColorStop(0, hurt > 0.3 ? '#d01030' : '#8a0a24'); lg.addColorStop(1, 'rgba(138,10,36,0)');
  X.fillStyle = lg; X.beginPath(); X.moveTo(-s * 0.5, s * 0.75 + shakeY); X.quadraticCurveTo(-s * 1.5, s * 1.1 + shakeY, -s * 2.1 + Math.sin(t * 5.7) * fl, s * 4.1); X.lineTo(s * 2.1 + Math.sin(t * 5.1 + 1) * fl, s * 4.1); X.quadraticCurveTo(s * 1.5, s * 1.1 + shakeY, s * 0.5, s * 0.75 + shakeY); X.fill();
  // shoulders + suit, white shirt V and a blood-red gem
  X.translate(0, shakeY);
  X.fillStyle = '#0c0008'; X.beginPath(); X.moveTo(-s * 1.45, s * 1.6); X.quadraticCurveTo(-s * 1.4, s * 0.72, -s * 0.4, s * 0.6); X.lineTo(s * 0.4, s * 0.6); X.quadraticCurveTo(s * 1.4, s * 0.72, s * 1.45, s * 1.6); X.lineTo(s * 1.2, s * 3.6); X.lineTo(-s * 1.2, s * 3.6); X.fill();
  X.fillStyle = '#e8e4f2'; X.beginPath(); X.moveTo(-s * 0.3, s * 0.62); X.lineTo(0, s * 1.55); X.lineTo(s * 0.3, s * 0.62); X.fill();
  X.fillStyle = '#ff1a40'; X.beginPath(); X.arc(0, s * 0.86, s * 0.07, 0, 7); X.fill();
  // high collar behind the head
  X.fillStyle = '#1a0010'; X.beginPath(); X.moveTo(-s * 0.45, s * 0.62); X.lineTo(-s * 1.05, -s * 0.35); X.lineTo(-s * 0.72, s * 0.15); X.lineTo(0, s * 0.55); X.lineTo(s * 0.72, s * 0.15); X.lineTo(s * 1.05, -s * 0.35); X.lineTo(s * 0.45, s * 0.62); X.fill();
  X.fillStyle = '#9a0f2a'; X.beginPath(); X.moveTo(-s * 0.42, s * 0.6); X.lineTo(-s * 0.9, -s * 0.2); X.lineTo(-s * 0.6, s * 0.2); X.lineTo(0, s * 0.5); X.lineTo(s * 0.6, s * 0.2); X.lineTo(s * 0.9, -s * 0.2); X.lineTo(s * 0.42, s * 0.6); X.fill();
  // claws raised while laughing (and thrown up on an ouch)
  const up = Math.max(lk, ok);
  if (up > 0.05) for (const sd of [-1, 1]) {
    const hx = sd * s * (1.55 + 0.15 * up), hy = s * (1.25 - 0.85 * up) + (lk ? Math.sin(t * 22 + sd) * s * 0.05 : 0);
    X.strokeStyle = '#0c0008'; X.lineWidth = s * 0.34; X.lineCap = 'round'; X.beginPath(); X.moveTo(sd * s * 1.2, s * 1.3); X.lineTo(hx, hy + s * 0.2); X.stroke();
    X.fillStyle = hurt > 0.3 ? '#ffb0bc' : '#d9d4ea'; X.beginPath(); X.ellipse(hx, hy, s * 0.17, s * 0.2, 0, 0, 7); X.fill();
    X.strokeStyle = X.fillStyle; X.lineWidth = s * 0.05;
    for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * 0.38 * sd; X.beginPath(); X.moveTo(hx, hy); X.lineTo(hx + Math.cos(a) * s * 0.36, hy + Math.sin(a) * s * 0.36); X.stroke(); }
    X.lineCap = 'butt';
  }
  // head: tilts back while laughing, jerks on an ouch
  X.save(); X.translate(0, s * 0.5); X.rotate(-0.2 * lk + Math.sin(t * 30) * 0.03 * lk + ok * 0.18 * Math.sin(t * 40)); X.translate(0, -s * 0.5 - lk * s * 0.1);
  const face = hurt > 0.3 ? '#ffb3bd' : '#d9d4ea';
  X.fillStyle = face;
  for (const sd of [-1, 1]) { X.beginPath(); X.moveTo(sd * s * 0.38, -s * 0.1); X.lineTo(sd * s * 0.64, -s * 0.46); X.lineTo(sd * s * 0.42, s * 0.12); X.fill(); }
  X.beginPath(); X.ellipse(0, 0, s * 0.42, s * 0.56, 0, 0, 7); X.fill();
  X.fillStyle = 'rgba(80,40,90,0.25)'; X.beginPath(); X.ellipse(s * 0.12, s * 0.06, s * 0.28, s * 0.46, 0, 0, 7); X.fill(); // cheek shade
  X.fillStyle = '#0a0006'; X.beginPath(); X.moveTo(-s * 0.44, -s * 0.1); X.quadraticCurveTo(-s * 0.46, -s * 0.64, 0, -s * 0.64); X.quadraticCurveTo(s * 0.46, -s * 0.64, s * 0.44, -s * 0.1); X.lineTo(s * 0.3, -s * 0.36); X.lineTo(0, -s * 0.16); X.lineTo(-s * 0.3, -s * 0.36); X.closePath(); X.fill(); // widow's peak
  X.strokeStyle = '#0a0006'; X.lineWidth = Math.max(1.5, s * 0.07); X.lineCap = 'round';
  for (const sd of [-1, 1]) { X.beginPath(); X.moveTo(sd * s * 0.06, -s * (ok ? 0.2 : 0.12)); X.lineTo(sd * s * 0.3, -s * (ok ? 0.12 : lk ? 0.28 : 0.2)); X.stroke(); }
  for (const sd of [-1, 1]) {
    const ex = sd * s * 0.17, ey = -s * 0.03;
    if (ok > 0) { X.beginPath(); X.moveTo(ex - s * 0.08, ey - s * 0.06); X.lineTo(ex + s * 0.06 * sd, ey); X.lineTo(ex - s * 0.08, ey + s * 0.06); if (sd > 0) { X.moveTo(ex + s * 0.08, ey - s * 0.06); X.lineTo(ex - s * 0.06, ey); X.lineTo(ex + s * 0.08, ey + s * 0.06); } X.stroke(); continue; } // squeezed > < eyes
    X.globalCompositeOperation = 'lighter'; glowX(X, 'rgba(255,30,60,1)', ex, ey, s * (0.22 + lk * 0.2), 0.55 + lk * 0.45); X.globalCompositeOperation = 'source-over';
    const bl = !lk && (t % 4.1) < 0.12;
    X.fillStyle = lk ? '#ff5a70' : '#ff1a40'; X.beginPath(); X.ellipse(ex, ey, s * 0.085, bl ? s * 0.01 : s * (lk ? 0.05 : 0.06), 0, 0, 7); X.fill();
  }
  X.lineCap = 'butt';
  if (ok > 0) { // "OUCH!" mouth: wobbly open O
    X.fillStyle = '#3a0010'; X.beginPath(); X.ellipse(0, s * 0.3, s * (0.1 + 0.03 * Math.sin(t * 35)), s * 0.16, 0, 0, 7); X.fill();
  } else if (lk > 0) { // laughing: jaw drops on each "HA", fangs + tongue
    const mh = s * (0.08 + 0.2 * jaw * lk + 0.05 * lk);
    X.fillStyle = '#2a000c'; X.beginPath(); X.moveTo(-s * 0.24, s * 0.2); X.quadraticCurveTo(0, s * 0.14, s * 0.24, s * 0.2); X.quadraticCurveTo(s * 0.2, s * 0.22 + mh * 1.6, 0, s * 0.22 + mh * 1.7); X.quadraticCurveTo(-s * 0.2, s * 0.22 + mh * 1.6, -s * 0.24, s * 0.2); X.fill();
    X.fillStyle = '#c0203a'; X.beginPath(); X.ellipse(0, s * 0.2 + mh * 1.35, s * 0.11, mh * 0.35, 0, 0, 7); X.fill();
    X.fillStyle = '#ffffff'; for (const sd of [-1, 1]) { X.beginPath(); X.moveTo(sd * s * 0.15, s * 0.18); X.lineTo(sd * s * 0.1, s * 0.34); X.lineTo(sd * s * 0.05, s * 0.17); X.fill(); }
  } else { // smug smirk with fangs
    X.strokeStyle = '#3a0010'; X.lineWidth = Math.max(1.2, s * 0.05); X.beginPath(); X.moveTo(-s * 0.18, s * 0.24); X.quadraticCurveTo(0, s * 0.32, s * 0.2, s * 0.2); X.stroke();
    X.fillStyle = '#ffffff'; for (const sd of [-1, 1]) { X.beginPath(); X.moveTo(sd * s * 0.1, s * 0.25); X.lineTo(sd * s * 0.07, s * 0.36); X.lineTo(sd * s * 0.04, s * 0.26); X.fill(); }
  }
  X.restore(); X.restore(); X.globalAlpha = 1;
}
// ---- v14: spooky spiders of different kinds for the tomb (all behind the board)
function initTombSpiders(gy) {
  const low = fxLow(), cx = colX();
  const dang = low ? [[0.05, 0.3, 0], [0.5, 0.3, 1], [0.95, 0.26, 2]] : [[0.05, 0.3, 0], [0.27, 0.4, 3], [0.5, 0.24, 1], [cx / W, 0.62, 2], [0.95, 0.26, 0], [0.7, 0.46, 3]];
  // kinds: 0 = plain black, 1 = black widow (red hourglass), 2 = fuzzy brown, 3 = daddy long-legs
  const sc = Math.max(1, Math.min(W, H) / 280); // bigger on big phones so they read through the board glass
  BG.spiders = dang.map(([x, l, k], i) => ({ x: x * W, len: l * H, p: i * 1.9, s: (0.85 + hash(i * 5) * 0.5) * sc, k, sp: 0.25 + hash(i * 3) * 0.25 }));
  BG.tar = { x: W * 0.5 - Math.min(W * 0.36, 170) * 0.4, dir: 1, walk: 0, pause: 1.5, raise: 0 }; // tarantula on the mausoleum wall
  BG.scurry = []; for (let i = 0; i < (low ? 3 : 7); i++) BG.scurry.push({ x: Math.random() * W, y: gy + 8 + hash(i * 7) * 26, v: 0, t: rand(0, 1.5), dir: Math.random() < 0.5 ? -1 : 1, ph: rand(0, 6) });
  BG.jumper = { x: W * 0.15, y: gy + 22, dir: 1, t: 0, next: 1, hop: null };
  BG.corner = { tw: 0, next: 2 };
  BG.spStats = { hops: 0, dashes: 0, lunges: 0 };
}
function spLegs(x, y, s, n, len, wig, lw, col, spread) { // 4 legs per side from (x, y)
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); // one path for all 8 legs
  for (const sd of [-1, 1]) for (let k = 0; k < n; k++) {
    const a = (k - (n - 1) / 2) * (spread || 0.5) + (k % 2 ? wig : -wig) * sd;
    const kx = x + sd * Math.cos(a) * len * 0.6 * s, ky = y + Math.sin(a) * len * 0.6 * s - len * 0.35 * s;
    ctx.moveTo(x, y); ctx.quadraticCurveTo(kx, ky, x + sd * Math.cos(a) * len * s, y + Math.sin(a) * len * s + len * 0.25 * s);
  }
  ctx.stroke(); ctx.lineCap = 'butt';
}
function spHalo(x, y, r, a) { if (!fxLow()) glowAt('rgba(255,70,110,1)', x, y, r, a); } // soft red rim light so the black spiders read on the dark tomb
function drawTombSpiders(t, dt, gy) {
  const st = BG.spStats || (BG.spStats = { hops: 0, dashes: 0, lunges: 0 }), mx = W * 0.5, mw = Math.min(W * 0.36, 170);
  // 1. dangling spiders slowly lowering and climbing their silk, bobbing and wiggling
  for (const sp of BG.spiders) {
    const y = sp.len * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * sp.sp + sp.p))) + Math.sin(t * 2.2 + sp.p) * 3, s = sp.s, wig = Math.sin(t * 9 + sp.p) * 0.25;
    ctx.strokeStyle = 'rgba(235,235,245,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sp.x, 0); ctx.lineTo(sp.x, y); ctx.stroke(); spHalo(sp.x, y + 6 * s, 18 * s, 0.4);
    if (sp.k === 3) { spLegs(sp.x, y + 4 * s, s, 4, 22, wig, 0.9, '#2a1a14', 0.55); ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.ellipse(sp.x, y + 4 * s, 3 * s, 3.4 * s, 0, 0, 7); ctx.fill(); continue; }
    const col = sp.k === 2 ? '#3a2214' : '#0a0508';
    spLegs(sp.x, y + 4 * s, s, 4, 13, wig, (sp.k === 2 ? 2.2 : 1.6) * s, col, 0.45);
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sp.x, y + 8 * s, 6 * s, 7 * s, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(sp.x, y + 1 * s, 4 * s, 0, 7); ctx.fill();
    if (sp.k === 2) { ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; ctx.moveTo(sp.x + Math.cos(a) * 5.5 * s, y + 8 * s + Math.sin(a) * 6.5 * s); ctx.lineTo(sp.x + Math.cos(a) * 7.5 * s, y + 8 * s + Math.sin(a) * 8.5 * s); } ctx.stroke(); }
    if (sp.k === 1) { ctx.fillStyle = '#e8102e'; ctx.beginPath(); ctx.moveTo(sp.x - 2.4 * s, y + 6 * s); ctx.lineTo(sp.x + 2.4 * s, y + 6 * s); ctx.lineTo(sp.x, y + 8.5 * s); ctx.lineTo(sp.x + 2.4 * s, y + 11 * s); ctx.lineTo(sp.x - 2.4 * s, y + 11 * s); ctx.lineTo(sp.x, y + 8.5 * s); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(sp.x - 2 * s, y + 5.5 * s, 1.4 * s, 2.2 * s, -0.4, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ff3355'; ctx.fillRect(sp.x - 2.4 * s, y, 1.6 * s, 1.6 * s); ctx.fillRect(sp.x + 0.8 * s, y, 1.6 * s, 1.6 * s);
  }
  // 2. glowing-eyed spider waiting in the top-left cobweb (twitches, sometimes lunges)
  const C = BG.corner, R = Math.min(W, H) * 0.22, wx = R * 0.42, wy = R * 0.5; C.next -= dt;
  if (C.next <= 0) { C.tw = 0.5; C.next = rand(2.5, 6); st.lunges++; } C.tw = Math.max(0, C.tw - dt);
  const lu = Math.sin(Math.min(1, (0.5 - C.tw) / 0.5) * Math.PI) * (C.tw > 0 ? 1 : 0), sx = wx + lu * 5, sy = wy + lu * 5, cs = Math.max(1.1, R / 70);
  spHalo(sx, sy, 20 * cs, 0.3); spLegs(sx, sy, cs, 4, 14, Math.sin(t * 30) * 0.12 * (C.tw > 0 ? 1 : 0.15), 2 * cs, '#120810', 0.55);
  ctx.fillStyle = '#120810'; ctx.beginPath(); ctx.ellipse(sx - 4 * cs, sy - 4 * cs, 8 * cs, 7 * cs, 0.8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(sx + 2 * cs, sy + 2 * cs, 4.6 * cs, 0, 7); ctx.fill();
  const eg = 0.6 + 0.4 * Math.sin(t * 3.1);
  ctx.globalCompositeOperation = 'lighter'; glowAt('rgba(120,255,120,1)', sx + 3.5 * cs, sy + 3.5 * cs, 9 * cs, 0.35 * eg); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(170,255,140,' + (0.7 + 0.3 * eg) + ')';
  for (const [ex, ey, er] of [[1.2, 3.4, 1.1], [3.4, 1.2, 1.1], [3.0, 4.2, 0.7], [4.2, 3.0, 0.7], [0.4, 4.6, 0.5], [4.6, 0.4, 0.5], [4.4, 4.6, 0.5], [2.2, 2.2, 0.5]]) { ctx.beginPath(); ctx.arc(sx + ex * cs, sy + ey * cs, er * cs, 0, 7); ctx.fill(); }
  // 3. big hairy tarantula creeping along the mausoleum wall, pausing to rear up
  const T2 = BG.tar, ty = gy - H * 0.12, ts = Math.max(1.2, Math.min(W, H) / 240);
  if (T2.pause > 0) { T2.pause -= dt; T2.raise = Math.min(1, T2.raise + dt * 3); } else {
    T2.raise = Math.max(0, T2.raise - dt * 3); T2.walk += dt; T2.x += T2.dir * 14 * ts * dt;
    if (T2.x > mx + mw * 0.4) { T2.x = mx + mw * 0.4; T2.dir = -1; T2.pause = rand(1.5, 3); } else if (T2.x < mx - mw * 0.4) { T2.x = mx - mw * 0.4; T2.dir = 1; T2.pause = rand(1.5, 3); } else if (Math.random() < dt * 0.15) T2.pause = rand(1, 2.5);
  }
  spHalo(T2.x - 4 * ts * T2.dir, ty, 26 * ts, 0.3); ctx.save(); ctx.translate(T2.x, ty); ctx.scale(T2.dir * ts, ts);
  const kn = []; ctx.strokeStyle = '#2b1a12'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath();
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { // walking gait: alternating legs, front pair rears up when paused
    const ph = T2.walk * 9 + k * Math.PI / 2 + (sd > 0 ? Math.PI : 0), lift = T2.pause > 0 ? 0 : Math.max(0, Math.sin(ph)) * 3, rear = k === 3 ? T2.raise * 8 : 0;
    const bx0 = -6 + k * 4, kx = bx0 + (k - 1.5) * 7, ky = sd * 9 - 6 - lift - rear, fx = bx0 + (k - 1.5) * 11 + Math.cos(ph) * 2, fy = sd * 13 - lift * 0.3 - rear * 1.6;
    ctx.moveTo(bx0, 0); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); kn.push(kx, ky);
  }
  ctx.stroke(); ctx.fillStyle = '#c07030'; for (let i = 0; i < kn.length; i += 2) ctx.fillRect(kn[i] - 1.2, kn[i + 1] - 0.8, 2.4, 1.6); // orange knee bands
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#24150e'; ctx.beginPath(); ctx.ellipse(-11, 0, 10, 8, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, 0, 7, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a2e1c'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < 18; k++) { const a = k / 18 * 6.28; ctx.moveTo(-11 + Math.cos(a) * 9, Math.sin(a) * 7); ctx.lineTo(-11 + Math.cos(a) * 12, Math.sin(a) * 10); } ctx.stroke(); // hairs
  ctx.fillStyle = '#ff3355'; ctx.fillRect(8, -2.5, 2, 2); ctx.fillRect(8, 0.8, 2, 2);
  ctx.restore();
  // 4. tiny spiders scurrying along the ground in quick dashes
  for (const q of BG.scurry) {
    q.t -= dt; if (q.t <= 0) { if (q.v) { q.v = 0; q.t = rand(0.6, 2.2); } else { q.v = rand(70, 140); q.t = rand(0.25, 0.7); if (Math.random() < 0.4) q.dir = -q.dir; st.dashes++; } }
    q.x += q.dir * q.v * dt; if (q.x < -8) q.x = W + 8; if (q.x > W + 8) q.x = -8;
    const qs = Math.max(1, Math.min(W, H) / 300);
    spLegs(q.x, q.y, 0.5 * qs, 4, 9, q.v ? Math.sin(t * 40 + q.ph) * 0.4 : 0, 1.1 * qs, '#0a0508', 0.5);
    ctx.fillStyle = '#0a0508'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 2.8 * qs, 2.2 * qs, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ff3355'; ctx.fillRect(q.x + q.dir * 1.6 * qs - 0.6, q.y - 1, 1.2, 1.2);
  }
  // 5. fuzzy jumping spider hopping across the graveyard (big shiny front eyes)
  const J = BG.jumper, js = Math.max(1.3, Math.min(W, H) / 250); J.t += dt;
  if (!J.hop && J.t > J.next) { const d = rand(28, 60) * js; J.hop = { x0: J.x, x1: J.x + J.dir * d, h: rand(18, 34) * js, t: 0, d: 0.45 }; st.hops++; }
  let jy = J.y, jx = J.x, squash = 0;
  if (J.hop) { const hp = J.hop; hp.t += dt; const k = Math.min(1, hp.t / hp.d); jx = J.x = hp.x0 + (hp.x1 - hp.x0) * k; jy = J.y - Math.sin(k * Math.PI) * hp.h; if (k >= 1) { J.hop = null; J.t = 0; J.next = rand(0.9, 2.4); J.land = 0.15; if (J.x > W - 20 || J.x < 20 || Math.random() < 0.2) J.dir = J.x > W - 20 ? -1 : J.x < 20 ? 1 : -J.dir; } }
  if (J.land > 0) { J.land -= dt; squash = J.land / 0.15; }
  spHalo(jx, jy, 18 * js, 0.3); ctx.save(); ctx.translate(jx, jy); ctx.scale(J.dir * js, js * (1 - squash * 0.25));
  spLegs(0, 0, 0.8, 4, 11, J.hop ? 0.5 : Math.sin(t * 6) * 0.08, 2.2, '#1c1410', 0.5);
  ctx.fillStyle = '#1c1410'; ctx.beginPath(); ctx.ellipse(-6, 0, 6.5, 5.2, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(3, -1, 5.5, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2e6c8'; ctx.fillRect(-10, -1, 8, 1.6); ctx.fillStyle = '#ff9a3c'; ctx.fillRect(-9, 1.5, 6, 1.2); // markings
  for (const ey of [-2.6, 0.6]) { ctx.fillStyle = '#05030a'; ctx.beginPath(); ctx.arc(7, ey, 2.2, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(7.6, ey - 0.8, 0.8, 0, 7); ctx.fill(); }
  ctx.restore();
}
function paintT2(x) { // mausoleum, fence, cobwebs (static)
  const gy = H * 0.84, mx = W * 0.5, mw = Math.min(W * 0.36, 170);
    // mausoleum
    const top = gy - H * 0.32;
    x.fillStyle = '#1a0c14'; x.fillRect(mx - mw * 0.55, gy - 10, mw * 1.1, 10); x.fillRect(mx - mw * 0.5, gy - 18, mw, 8);
    x.fillStyle = '#251420'; x.fillRect(mx - mw * 0.45, top + H * 0.06, mw * 0.9, gy - 18 - top - H * 0.06);
    x.fillStyle = '#2e1828'; x.beginPath(); x.moveTo(mx - mw * 0.55, top + H * 0.065); x.lineTo(mx, top - H * 0.02); x.lineTo(mx + mw * 0.55, top + H * 0.065); x.fill();
    x.fillStyle = '#3a2232'; for (let k = 0; k < 4; k++) { const px = mx - mw * 0.4 + k * mw * 0.8 / 3; x.fillRect(px - 5, top + H * 0.07, 10, gy - 18 - top - H * 0.07); }
    x.fillStyle = '#050104'; x.beginPath(); x.moveTo(mx - mw * 0.16, gy - 18); x.lineTo(mx - mw * 0.16, top + H * 0.14); x.arc(mx, top + H * 0.14, mw * 0.16, Math.PI, 0); x.lineTo(mx + mw * 0.16, gy - 18); x.fill();
    x.save(); x.translate(mx, top + H * 0.03); batPath(x, mw * 0.12, 0.5); x.fillStyle = '#120610'; x.fill(); x.restore();
    x.fillStyle = '#5a3a1a'; x.save(); x.translate(mx + mw * 0.62, gy - 4); x.rotate(-0.1); x.beginPath(); x.moveTo(-10, 0); x.lineTo(-14, -30); x.lineTo(-6, -42); x.lineTo(6, -42); x.lineTo(14, -30); x.lineTo(10, 0); x.fill(); x.restore(); // coffin lid leaning
    // stained-glass side windows (shapes only, so the board never slices a word)
    for (const sd of [-1, 1]) {
      const gx = mx + sd * mw * 0.32, gyw = top + H * 0.16;
      x.fillStyle = '#1a0810'; x.beginPath(); x.moveTo(gx, gyw + 28); x.lineTo(gx, gyw + 8); x.arc(gx, gyw + 8, 8, Math.PI, 0); x.closePath(); x.fill();
      const panes = ['#7a1d4a', '#c9a24a', '#3a6a8a', '#8a2040'];
      panes.forEach((col, i) => { x.fillStyle = col; x.fillRect(gx - 6 + (i % 2) * 6, gyw + 6 + Math.floor(i / 2) * 8, 5, 7); });
    }
    // more coffins lying in the yard, clear of the doorway
    for (const [cx2, rot] of [[W * 0.08, 0.2], [W * 0.9, -0.15], [W * 0.22, 0.05]]) {
      x.save(); x.translate(cx2, gy + 8); x.rotate(rot); x.fillStyle = '#3a2418'; x.fillRect(-16, -7, 32, 14); x.fillStyle = '#5a3a28'; x.fillRect(-16, -7, 32, 3); x.fillStyle = '#c9a24a'; x.fillRect(-2, -4, 4, 8); x.restore();
    }
    // ground, iron fence, graves
    x.fillStyle = '#12060c'; x.beginPath(); x.moveTo(0, H); x.lineTo(0, gy); for (let px = 0; px <= W; px += 14) x.lineTo(px, gy - hash(px * 0.21) * 5); x.lineTo(W, H); x.fill();
    x.strokeStyle = '#08030a'; x.lineWidth = 2.5; x.fillStyle = '#08030a';
    for (let px = 4; px < W; px += 13) { if (Math.abs(px - mx) < mw * 0.6) continue; x.beginPath(); x.moveTo(px, gy + 6); x.lineTo(px, gy - 26); x.stroke(); x.beginPath(); x.moveTo(px - 3, gy - 24); x.lineTo(px, gy - 32); x.lineTo(px + 3, gy - 24); x.fill(); }
    x.fillRect(0, gy - 20, mx - mw * 0.6, 2.5); x.fillRect(mx + mw * 0.6, gy - 20, W, 2.5);
    // extra gravestones so the yard reads as a graveyard even through the board glass
    for (let i = 0; i < 9; i++) {
      const gx = hash(i * 4.1) * W, gh = 16 + hash(i * 2.2) * 18, gw = 10 + hash(i * 8.8) * 8;
      if (Math.abs(gx - mx) < mw * 0.55) continue;
      x.fillStyle = i % 2 ? '#2a1822' : '#1a1018';
      x.beginPath(); x.moveTo(gx - gw / 2, gy - 2); x.lineTo(gx - gw / 2, gy - gh + gw / 2); x.arc(gx, gy - gh + gw / 2, gw / 2, Math.PI, 0); x.lineTo(gx + gw / 2, gy - 2); x.fill();
    }
    // corner cobwebs
    for (const [ox, sx] of [[0, 1], [W, -1]]) { x.strokeStyle = 'rgba(220,220,235,0.35)'; x.lineWidth = 1; const R = Math.min(W, H) * 0.22; x.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; x.moveTo(ox, 0); x.lineTo(ox + sx * Math.cos(a) * R, Math.sin(a) * R); } for (const f of [0.3, 0.55, 0.8]) { for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2, a0 = (k - 1) / 6 * Math.PI / 2, px = ox + sx * Math.cos(a) * R * f, py = Math.sin(a) * R * f; if (!k) x.moveTo(px, py); else x.quadraticCurveTo(ox + sx * Math.cos((a + a0) / 2) * R * f * 0.85, Math.sin((a + a0) / 2) * R * f * 0.85, px, py); } } x.stroke(); }
}
function bgTomb(t) {
  const dt = bgDt(13, t), gy = H * 0.84, S = BG.tomb, mx = W * 0.5, mw = Math.min(W * 0.36, 170);
  ctx.drawImage(lay('tombsky', W, H, (x) => {
    x.fillStyle = lgx(x, 0, gy, [[0, '#0c0108'], [0.5, '#3a0718'], [1, '#5a1020']]); x.fillRect(0, 0, W, H);
    const bx = W * 0.25, by = H * 0.14, br = Math.min(W, H) * 0.13; // blood moon
    x.fillStyle = rgx(x, bx, by, br, br * 3.2, [[0, 'rgba(255,60,60,0.4)'], [1, 'rgba(255,60,60,0)']]); x.fillRect(0, 0, W, gy);
    x.fillStyle = rgx(x, bx - br * 0.3, by - br * 0.3, 2, br * 1.2, [[0, '#ffb39a'], [1, '#c22a2a']]); x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill();
    x.fillStyle = 'rgba(90,0,10,0.3)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(bx + (hash(i * 4) - 0.5) * br * 1.2, by + (hash(i * 9) - 0.5) * br * 1.2, br * (0.08 + hash(i * 2) * 0.12), 0, 7); x.fill(); }
    paintT2(x);
  }), 0, 0, W, H);
  const vb = drawBgVampire(t, dt); // v14: Count Blockula looming (and laughing) behind the mausoleum
  const t2 = lay('tomb2', W, H, paintT2); // mausoleum etc. are baked into 'tombsky' too; only the strip overlapping the vampire is re-blitted on top of him
  if (vb) { const sc = t2.width / W, y0 = gy - H * 0.37, x0 = Math.max(0, vb[0]), x1 = Math.min(W, vb[0] + vb[2]), y1 = Math.min(H, vb[1] + vb[3]); if (y1 > y0 && x1 > x0) ctx.drawImage(t2, x0 * sc, y0 * sc, (x1 - x0) * sc, (y1 - y0) * sc, x0, y0, x1 - x0, y1 - y0); }
  // drifting storm clouds
  const cl = lay('tcloud', W * 2, H * 0.28, (x) => { for (let i = 0; i < 34; i++) { const cx2 = hash(i * 2.7) * W * 2, cy2 = hash(i * 6.1) * H * 0.2, r = 24 + hash(i * 3.9) * 50; x.fillStyle = rgx(x, cx2, cy2, 2, r, [[0, 'rgba(20,0,10,0.6)'], [1, 'rgba(20,0,10,0)']]); x.fillRect(cx2 - r, cy2 - r, r * 2, r * 2); } });
  const co = Math.floor(t * 25) % (W * 2); ctx.drawImage(cl, co - W * 2, 0, W * 2, H * 0.28); ctx.drawImage(cl, co, 0, W * 2, H * 0.28);
  // lightning (moderate flash) with thunder during play
  if (t >= S.next) { S.bolt = makeBolt(); S.age = 0; S.flashes++; S.next = t + rand(4, 9); if (state === 'play' && sfx.thunder(rand(0.3, 1.1))) S.thunders++; if (state === 'play') flashA = Math.max(flashA, 0.1); }
  S.age += dt;
  const la = S.age < 0.07 ? 1 : S.age < 0.13 ? 0.25 : S.age < 0.22 ? 0.85 : Math.max(0, 0.7 - (S.age - 0.22) * 2);
  if (la > 0 && S.bolt) {
    ctx.fillStyle = 'rgba(255,200,220,' + (la * 0.28) + ')'; ctx.fillRect(0, 0, W, H); ctx.lineJoin = 'round';
    S.bolt.forEach((pts, bi) => { for (const [lw, col] of [[bi ? 4 : 8, 'rgba(255,120,160,' + (la * 0.35) + ')'], [bi ? 1.2 : 2.4, 'rgba(255,255,255,' + la + ')']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke(); } });
  }
  // glowing eyes inside the tomb doorway + candle flicker on the steps
  const top = gy - H * 0.32, blink = (t % 4.3) < 0.15;
  ctx.globalCompositeOperation = 'lighter';
  if (!blink) for (const dx of [-7, 7]) { glowAt('rgba(255,30,60,1)', mx + dx, top + H * 0.17, 10, 0.7); }
  for (const [px, ph] of [[mx - mw * 0.42, 0], [mx + mw * 0.42, 2]]) glowAt('rgba(255,170,60,1)', px, gy - 26, 14 + Math.sin(t * 13 + ph) * 3, 0.55 + 0.2 * Math.sin(t * 17 + ph));
  ctx.globalCompositeOperation = 'source-over';
  if (!blink) { ctx.fillStyle = '#ff2a4a'; for (const dx of [-7, 7]) { ctx.beginPath(); ctx.ellipse(mx + dx, top + H * 0.17, 2.6, 1.6, dx < 0 ? 0.3 : -0.3, 0, 7); ctx.fill(); } }
  for (const [px, ph] of [[mx - mw * 0.42, 0], [mx + mw * 0.42, 2]]) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(px - 2.5, gy - 24, 5, 10); ctx.fillStyle = '#ffcc55'; ctx.beginPath(); ctx.ellipse(px + Math.sin(t * 11 + ph), gy - 28, 2, 4 + Math.sin(t * 15 + ph), 0, 0, 7); ctx.fill(); }
  // jack-o'-lanterns flickering on the ground
  [[W * 0.12, 0], [W * 0.84, 1.3], [colX(), 2.1]].forEach(([px, ph]) => {
    const py2 = gy + 18, f = 0.7 + 0.3 * Math.sin(t * 12 + ph) * Math.sin(t * 7.3 + ph * 2);
    ctx.globalCompositeOperation = 'lighter'; glowAt('rgba(255,140,30,1)', px, py2, 28, 0.35 * f); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#d9631c'; ctx.beginPath(); ctx.ellipse(px, py2, 14, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#3a6a1a'; ctx.fillRect(px - 1.5, py2 - 15, 3, 5);
    ctx.fillStyle = 'rgba(255,' + (200 + 55 * f | 0) + ',80,' + f + ')'; ctx.beginPath(); ctx.moveTo(px - 8, py2 - 3); ctx.lineTo(px - 4, py2 - 7); ctx.lineTo(px - 2, py2 - 2); ctx.moveTo(px + 8, py2 - 3); ctx.lineTo(px + 4, py2 - 7); ctx.lineTo(px + 2, py2 - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 8, py2 + 2); for (let k = 0; k <= 4; k++) ctx.lineTo(px - 8 + k * 4, py2 + (k % 2 ? 7 : 3)); ctx.lineTo(px + 8, py2 + 2); ctx.closePath(); ctx.fill();
  });
  // bats flapping across the sky
  for (const b of BG.tbats) {
    if (!RM()) b.x += b.v * dt; if (b.v > 0 && b.x > W + 30) { b.x = -30; b.y = rand(0.06, 0.45) * H; } if (b.v < 0 && b.x < -30) { b.x = W + 30; b.y = rand(0.06, 0.45) * H; }
    const fl = RM() ? 0.35 : 0.5 + 0.5 * Math.sin(t * 15 + b.p); ctx.save(); ctx.translate(b.x, b.y + (RM() ? 0 : Math.sin(t * 3 + b.p) * 8)); ctx.scale(Math.sign(b.v) || 1, 1); batPath(ctx, 11 * b.s, fl); ctx.fillStyle = '#070206'; ctx.fill(); ctx.restore();
  }
  drawTombSpiders(t, dt, gy); // v14: several kinds of spiders
  // low crimson ground mist
  const mist = lay('tmist', W * 2, H * 0.2, (x) => { for (let i = 0; i < 22; i++) { const fx = hash(i * 2.2) * W * 2, fy = H * 0.1 + (hash(i * 4.4) - 0.5) * H * 0.08, r = 30 + hash(i * 6.6) * 50; x.fillStyle = rgx(x, fx, fy, 2, r, [[0, 'rgba(160,40,70,0.3)'], [1, 'rgba(160,40,70,0)']]); x.fillRect(fx - r, fy - r, r * 2, r * 2); } });
  const mistT = RM() ? 0 : t, mo = Math.floor(mistT * 18) % (W * 2); ctx.drawImage(mist, mo - W * 2, gy - H * 0.1, W * 2, H * 0.2); ctx.drawImage(mist, mo, gy - H * 0.1, W * 2, H * 0.2);
  // a higher fog bank and a row of candles along the fence, kept out of the count's face
  const fog2 = lay('tmist2', W * 2, H * 0.22, (x) => { for (let i = 0; i < 16; i++) { const fx = hash(i * 5.5) * W * 2, fy = H * 0.08, r = 40 + hash(i * 1.7) * 70; x.fillStyle = rgx(x, fx, fy, 2, r, [[0, 'rgba(40,8,20,0.45)'], [1, 'rgba(40,8,20,0)']]); x.fillRect(fx - r, fy - r, r * 2, r * 2); } });
  const fo = Math.floor(mistT * 10) % (W * 2); ctx.drawImage(fog2, fo - W * 2, H * 0.28, W * 2, H * 0.22); ctx.drawImage(fog2, fo, H * 0.28, W * 2, H * 0.22);
  if (!fxLow()) for (let i = 0; i < 8; i++) {
    const cx2 = (i + 0.5) / 8 * W; if (Math.abs(cx2 - mx) < mw * 0.7) continue;
    const fy = gy - 8, flick = RM() ? 0.8 : 0.65 + 0.35 * Math.sin(t * 11 + i);
    ctx.fillStyle = '#cbb892'; ctx.fillRect(cx2 - 1.5, fy - 8, 3, 10);
    ctx.fillStyle = '#ffcc66'; ctx.globalAlpha = flick; ctx.beginPath(); ctx.ellipse(cx2, fy - 12, 2, 4, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
}
// ---- title screen: neon synthwave city
let neonStatic = null;
function neonSkyline() {
  if (neonStatic && neonStatic.w === W && neonStatic.h === H && neonStatic.dpr === DPR) return neonStatic.c;
  const hz = H * 0.62, R = Math.min(W, H) * 0.24;
  const sky = lay('neonsky', W, H, (x) => {
    x.fillStyle = lgx(x, 0, H * 0.62, [[0, '#0d0221'], [0.55, '#3a0b5e'], [1, '#ff2bd6']]); x.fillRect(0, 0, W, H);
    x.fillStyle = lgx(x, H * 0.4, H * 0.62, [[0, '#ffe66d'], [1, '#ff2b8a']]); x.beginPath(); x.arc(W / 2, hz, R, Math.PI, 0); x.fill();
    x.fillStyle = '#3a0b5e';
    for (let k = 0; k < 6; k++) { const y = hz - R * 0.12 - k * R * 0.14; x.fillRect(W / 2 - R, y, R * 2, 2 + k * 0.6); }
  });
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(W * DPR)); c.height = Math.max(1, Math.round(H * DPR));
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.drawImage(sky, 0, 0, W, H);
  x.fillStyle = '#0d0221'; x.fillRect(0, hz, W, H - hz);
  neonStatic = { c, w: W, h: H, dpr: DPR };
  return c;
}
function neonGridFrames() {
  const hit = cache.neonGrid;
  if (hit && hit.w === W && hit.h === H && hit.dpr === DPR) return hit;
  const hz = H * 0.62, fh = H - hz, frames = [];
  for (let i = 0; i < 12; i++) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(W * DPR)); c.height = Math.max(1, Math.ceil(fh * DPR));
    const x = c.getContext('2d');
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.strokeStyle = 'rgba(255,43,214,0.75)'; x.lineWidth = 1.5; x.beginPath();
    const ph = i / 12;
    for (let k = 0; k < 12; k++) { const f = (k + ph) / 12, y = fh * f * f; x.moveTo(0, y); x.lineTo(W, y); }
    for (let k = -10; k <= 10; k++) { x.moveTo(W / 2 + k * W * 0.02, 0); x.lineTo(W / 2 + k * W * 0.3, fh); }
    x.stroke();
    frames.push(c);
  }
  cache.neonGrid = { w: W, h: H, dpr: DPR, hz, fh, frames };
  return cache.neonGrid;
}
function bgNeon(t) {
  const hz = H * 0.62;
  ctx.drawImage(neonSkyline(), 0, 0, W, H);
  const cols = ['#24073f', '#120226'];
  for (let l = 0; l < 2; l++) {
    const arr = BG.bld[l], off = Math.floor(t * (l ? 22 : 10)) % arr.total;
    const strip = lay('neonbld' + l, Math.ceil(arr.total), Math.ceil(hz), (x) => {
      x.fillStyle = cols[l];
      for (const b of arr) x.fillRect(b.x, hz - b.h, b.w, b.h);
      if (l === 1) {
        x.fillStyle = 'rgba(255,230,109,0.55)';
        for (const b of arr) for (let wy = hz - b.h + 8; wy < hz - 8; wy += 14) for (let wx = 6; wx < b.w - 6; wx += 12)
          if (hash(b.x + wx * 3 + wy) > 0.72) x.fillRect(b.x + wx, wy, 4, 6);
      }
    });
    const first = Math.min(W, arr.total - off), sc = strip.width / Math.max(1, arr.total);
    if (DPR === 1 && Math.abs(sc - 1) < 0.02) {
      ctx.drawImage(strip, off, 0, first, hz, 0, 0, first, hz);
      if (first < W) ctx.drawImage(strip, 0, 0, W - first, hz, first, 0, W - first, hz);
    } else {
      ctx.drawImage(strip, Math.round(off * sc), 0, Math.round(first * sc), strip.height, 0, 0, first, hz);
      if (first < W) ctx.drawImage(strip, 0, 0, Math.round((W - first) * sc), strip.height, first, 0, W - first, hz);
    }
  }
  ctx.fillStyle = '#0d0221'; ctx.fillRect(0, hz, W, H - hz);
  const grid = neonGridFrames(), ph = (t * 0.7) % 1, fi = Math.min(11, (ph * 12) | 0);
  ctx.drawImage(grid.frames[fi], 0, grid.hz, W, grid.fh);
}
// ---- v16 mid-boss figures (background + side-column portrait share the same painters)
function miniAnim(kind, dt) {
  const F = BG['f_' + kind] || (BG['f_' + kind] = { kind, key: null, lt: -1, jaw: 0, lk: 0, ok: 0, hit: 0, gone: 1, dur: 0, dead: false, taunt: false });
  const b = g.boss && g.boss.kind === kind ? g.boss : null;
  if (b) {
    const tk = b.talk, lt = tk ? g.time - tk.t0 : -1;
    F.key = tk ? tk.key : null; F.dur = tk ? tk.dur : 0; F.lt = tk && lt <= tk.dur ? lt : -1;
    F.jaw = kind === 'maw' ? (F.lt >= 0 ? (0.3 + 0.7 * Math.abs(Math.sin(F.lt * (F.key === 'defeat' ? 6 : 11)))) : 0.1 + 0.08 * Math.sin(g.time * 1.3)) : (F.lt >= 0 ? ((voxJaw(kind, F.key, F.lt) + 1) ? voxJaw(kind, F.key, F.lt) : specJaw(bossLineSpec(kind, F.key), F.lt)) : 0);
    F.lk = F.lt >= 0 ? Math.max(0, Math.min(1, F.lt / 0.12, (F.dur - F.lt) / 0.25)) : 0;
    F.ok = b.ouch > 0 ? Math.min(1, b.ouch / 0.4) : 0; F.hit = b.hit || 0; F.dead = b.hp <= 0;
    F.dw = F.dead ? g.time - b.deadT : -1; F.ww = b.wipe && g.time - b.wipe.t0 < SURF_WIPE.popup ? g.time - b.wipe.t0 : -1;
    F.gone = F.dead ? (kind === 'surfer' ? Math.max(0, Math.min(1, (F.dw - SURF_DIE.end) / SURF_DIE.fade)) : kind === 'maw' ? Math.max(0, Math.min(1, (F.dw - 1.6) / 1.6)) : Math.max(0, Math.min(1, (g.time - b.deadT - 1.6) / 1.5))) : 0;
    if (kind === 'surfer') F.pose = surferPose(F)[0];
    if (kind === 'gator') { // v21 chase: lunge envelope, jaw wide open on the way in, snapped shut at the chomp; teeth lost
      const Lg = b.lunge, lp = Lg ? g.time - Lg.t0 : -1; F.lunge = lungeEnv(lp); F.lungeX = Lg ? Lg.x : 0.3; F.teeth = b.teeth || 0;
      if (lp >= 0 && lp < LUNGE.chomp) F.jaw = Math.max(F.jaw, Math.sin(Math.min(1, lp / LUNGE.chomp * 1.4) * Math.PI / 2) * (lp > LUNGE.chomp - 0.08 ? (LUNGE.chomp - lp) / 0.08 : 1));
      if (g.time < (b.ouchAt || 0)) F.ok = 0; // he only feels it once the tooth breaks
      if (F.dead && g.time - b.deadT < LUNGE.chomp) F.dead = false; // the final bite first
      F.gone = F.dead ? Math.max(0, Math.min(1, (F.dw - GATOR_GONE.start) / GATOR_GONE.fade)) : 0;
      F.tell = b.hp > 0 ? Math.max(lp >= 0 && lp < LUNGE.chomp ? 1 - lp / LUNGE.chomp : 0, b.nextLunge ? Math.max(0, Math.min(1, 1 - (b.nextLunge - g.time) / 1.2)) : 0) : 0;
    }
    F.taunt = F.lt >= 0 && !!F.key && !/^(ouch|defeat)/.test(F.key);
  } else { F.lt = -1; F.jaw = 0; F.lk = 0; F.ok = 0; F.hit = 0; F.dead = false; F.taunt = false; F.gone = 1; F.dw = -1; F.ww = -1; F.pose = null; F.lunge = 0; F.teeth = 0; }
  return F;
}
function drawBgFigure(kind, t, dt, yk) {
  const F = miniAnim(kind, dt); if (F.gone >= 1) return null;
  const s = Math.min(W * 0.16, H * 0.085), ox = 3 * s, oy = 1.5 * s, vw = 6 * s, vh = 6.4 * s;
  let C = BG['fcv_' + kind]; if (!C || C.s !== s) { C = BG['fcv_' + kind] = document.createElement('canvas'); C.width = Math.ceil(vw); C.height = Math.ceil(vh); C.s = s; C.x = C.getContext('2d'); C.t = -1; }
  if (t - C.t >= (F.lt >= 0 || F.ok > 0 || F.hit > 0 || F.dead || kind === 'surfer' ? 1 / 30 : 1 / 15) || t < C.t) { C.t = t; const X = C.x; X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, C.width, C.height); (kind === 'surfer' ? paintSurfer : paintGator)(X, t, F, s, ox, oy, true); }
  if (kind === 'gator') { // v22 underwater chase: he stalks submerged (only eyes + shades break the surface, body seen through
    // the murky water), surges up from below to chomp the boat, dives back down; beaten, he sinks to the bottom
    const e = F.lunge || 0, dr = F.dead ? Math.max(0, Math.min(1, (F.dw - 1.0) / 2.6)) : 0, sc = (0.9 + 0.55 * e) * (1 - 0.25 * dr);
    const ys = H * (0.7 + 0.08 * e), bcx = L.bx + L.cell * COLS / 2 + Math.sin(t * 0.8) * L.cell * 1.2, tx = (F.lungeX || 0.3) * W, tipK = 2.75 * s * sc;
    const wl = (-0.3 + 2.3 * e - 2.6 * dr) * s + Math.sin(t * 2.1) * s * 0.05, fcx = bcx + e * (tx + tipK - bcx), x0 = fcx - ox * sc, y0 = ys - (oy * s / s) * sc - wl * sc;
    const al = 1 - (F.gone || 0), ywl = y0 + oy * sc + wl * sc; F.emerge = e; F.sub = Math.max(0, Math.min(1, 1 - e));
    ctx.save(); ctx.globalAlpha = al; ctx.beginPath(); ctx.rect(0, 0, W, ywl); ctx.clip(); ctx.drawImage(C, x0, y0, vw * sc, vh * sc); ctx.restore(); // above the surface
    ctx.save(); ctx.beginPath(); ctx.rect(0, ywl, W, H); ctx.clip(); ctx.globalAlpha = al * 0.42; ctx.drawImage(C, x0, y0, vw * sc, vh * sc); // seen through the water
    ctx.globalAlpha = al * 0.5; ctx.fillStyle = lgx(ctx, ywl, y0 + vh * sc, [[0, 'rgba(20,52,36,0.5)'], [1, 'rgba(8,24,16,0.95)']]); ctx.fillRect(x0 - s, ywl, vw * sc + 2 * s, vh * sc); ctx.restore();
    // surface ripple rings where he breaks the surface
    ctx.strokeStyle = 'rgba(220,255,200,' + (0.45 * al) + ')'; ctx.lineWidth = 1.5; for (let k = 0; k < 3; k++) { const rp = (t * 0.6 + k / 3) % 1; ctx.globalAlpha = 1 - rp; ctx.beginPath(); ctx.ellipse(fcx - 0.4 * s * sc, ywl, s * sc * (0.8 + rp * 1.6), s * sc * (0.12 + rp * 0.2), 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
    // bubbles from his snout (a thicker trail + V ripple = the tell that he's about to surge)
    const tell = F.tell || 0, nb = 5 + Math.round(tell * 10) + (F.dead ? 8 : 0); ctx.fillStyle = 'rgba(220,255,235,0.6)';
    for (let i = 0; i < nb; i++) { const ph = (t * (0.7 + tell) + hash(i * 3.1)) % 1, bx = fcx - (1.2 + hash(i) * 1.8) * s * sc + Math.sin(t * 3 + i) * 3, by = ywl + (1 - ph) * s * sc * 2.4; if (by < ywl) continue; ctx.beginPath(); ctx.arc(bx, by, 1.5 + hash(i * 7) * 2.5, 0, 7); ctx.fill(); }
    if (tell > 0.05) { ctx.strokeStyle = 'rgba(235,255,225,' + (0.6 * tell) + ')'; ctx.lineWidth = 2; const vx = fcx - 1.6 * s * sc, vy = ywl; ctx.beginPath(); ctx.moveTo(vx - s * 1.4, vy + s * 0.35); ctx.lineTo(vx, vy); ctx.lineTo(vx + s * 1.4, vy + s * 0.35); ctx.stroke(); }
    // splash as he surges out
    if (e > 0.25) { ctx.fillStyle = 'rgba(225,255,215,' + (0.7 * e) + ')'; for (let i = 0; i < 9; i++) { const k2 = i / 8 - 0.5; ctx.beginPath(); ctx.ellipse(fcx - 0.4 * s * sc + k2 * s * 3.6 * sc, ywl + Math.sin(t * 9 + i) * s * 0.05, s * 0.32 * sc, s * 0.1 * sc, 0, 0, 7); ctx.fill(); } }
    // defeat: his sunnies float up and bob on the surface
    if (F.dead && F.dw > 1.4) { const k = Math.min(1, (F.dw - 1.4) / 1.4), sxp = bcx - 0.2 * s, syp = ywl + (1 - k) * s * 1.5 - (k >= 1 ? Math.sin(t * 2.4) * 2 : 0) - 2; ctx.save(); ctx.translate(sxp, syp); ctx.rotate(Math.sin(t * 1.7) * 0.15); ctx.fillStyle = '#111'; ctx.strokeStyle = '#d8b04a'; ctx.lineWidth = 1.5;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * s * 0.28, 0, s * 0.24, s * 0.15, 0, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-s * 0.06, -s * 0.03); ctx.lineTo(s * 0.06, -s * 0.03); ctx.stroke(); ctx.restore(); }
    return [x0, y0, vw * sc, vh * sc];
  }
  if (kind === 'surfer' && g.boss && g.boss.kind === 'surfer') { // v23 chase: he carves after your boat, closing in and dropping back; a spin trick on his taunts
    const k = F.dw >= 0 || F.ww >= 0 ? 0.3 : 0.5 + 0.5 * Math.sin(t * 0.35), sc = 0.85 + 0.45 * k; F.close = k;
    const cxF = L.bx + L.cell * COLS / 2 + Math.sin(t * 0.45) * L.cell * 2.2, cyF = H * yk + k * H * 0.12;
    const surfing = !(F.dw >= 0 || F.ww >= 0), fc = t % 6.5, tk = F.taunt && F.lt >= 0 && F.lt < 1.0 ? F.lt / 1.0 : -1, fp = !surfing ? -1 : tk >= 0 ? tk : fc < 1.1 ? fc / 1.1 : -1; // v23: aerials off the wave lip every ~6.5 s and on every taunt
    const kind2 = Math.floor(t / 6.5) % 3; let spin = fp >= 0 ? (kind2 === 1 ? 1 : -1) * fp * Math.PI * 2 : 0, lift = fp >= 0 ? Math.sin(Math.PI * fp) * H * 0.13 : 0;
    if (fp < 0 && !surfing && F.spinS) { const r2 = Math.round(F.spinS / (Math.PI * 2)) * Math.PI * 2; spin = r2 + (F.spinS - r2) * 0.8; lift = (F.liftS || 0) * 0.8; } // v24: a wave mid-flip eases him out of the trick instead of snapping
    F.spinS = Math.abs(spin) > 0.01 ? spin : 0; F.liftS = lift > 0.5 ? lift : 0; F.spin = spin; F.flip = fp; F.flips = (F.flips || 0) + (fp >= 0 && (F.lastFp == null || F.lastFp < 0) ? 1 : 0); F.lastFp = fp;
    ctx.save(); ctx.translate(cxF, cyF + 2 * s * sc - lift); const fk = fp >= 0 ? kind2 : (F.fkS == null ? 1 : F.fkS); if (fp >= 0) F.fkS = kind2; const cs2 = Math.cos(spin), sg = (cs2 < 0 ? -1 : 1) * Math.max(0.06, Math.abs(cs2)); /* v25 head-on: backflip = he flips over toward/away from you (vertical squash through upside-down), rodeo roll = in-plane barrel roll, 360 = horizontal turn */ if (fk === 0) ctx.scale(1, sg); else if (fk === 2) ctx.scale(sg, 1); else ctx.rotate(spin); ctx.drawImage(C, -ox * sc, -oy * sc - 2 * s * sc, vw * sc, vh * sc); ctx.restore();
    // spray trail behind his board
    ctx.fillStyle = 'rgba(255,236,225,0.55)'; for (let i = 0; i < 10; i++) { const ph = (t * 1.6 + i / 10) % 1, dir = i % 2 ? -1 : 1; /* v25: wake fans off both rails */ ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(cxF + dir * (0.95 + ph * 1.8) * s * sc, cyF + 4.3 * s * sc - ph * s * 0.6 + Math.sin(i * 2.1) * s * 0.15, (1 - ph) * s * 0.18 + 1, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
    return [cxF - ox * sc, cyF - oy * sc, vw * sc, vh * sc];
  }
  const x0 = L.bx + L.cell * COLS / 2 - ox + (kind === 'surfer' ? Math.sin(t * 0.45) * L.cell * 2.2 : 0), y0 = H * yk - oy; /* v18: he carves back and forth */ ctx.drawImage(C, x0, y0, vw, vh); return [x0, y0, vw, vh];
}
function drawMiniPortrait(kind, cx, cy, s) {
  const F = miniAnim(kind, 0); if (F.gone >= 1) return;
  const r = s * 1.15; ctx.save(); rr(cx - r, cy - r, r * 2, r * 2, r * 0.3); ctx.clip();
  ctx.fillStyle = kind === 'surfer' ? 'rgba(255,140,60,0.18)' : kind === 'maw' ? 'rgba(120,30,160,0.28)' : 'rgba(60,140,60,0.2)'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const k = s * 0.62; (kind === 'surfer' ? paintSurfer : kind === 'maw' ? paintMaw : paintGator)(ctx, T, F, k, cx + (kind === 'gator' ? k * 0.5 : 0), cy - k * (kind === 'maw' ? 0.05 : 0.25), false);
  ctx.restore();
}
// SUNNY THE SURFER (v18): actually surfing the whole fight - riding / carving on his board, bobbing, crouching,
// arms out for balance, a spray trail. Each quarter: a big wave crashes over him, he wipes out (tumbles, board flips),
// yells a gnarly line, paddles back and pops up again. Defeat: a final wave, then a silly sink (bubbles, the board
// floating alone, a hand waving bye) with a sad-trombone womp womp.
const SURF_WIPE = { crash: 0.5, tumble: 1.7, paddle: 3.3, popup: 3.8 }, SURF_DIE = { crash: 0.5, tumble: 1.4, wave: 2.6, end: 4.2, fade: 0.8 };
function surferPose(F) {
  const dw = F.dw == null ? -1 : F.dw, ww = F.ww == null ? -1 : F.ww;
  if (dw >= 0) return dw < SURF_DIE.crash ? ['crash', dw / SURF_DIE.crash] : dw < SURF_DIE.tumble ? ['tumble', (dw - SURF_DIE.crash) / (SURF_DIE.tumble - SURF_DIE.crash)] : ['sink', Math.min(1, (dw - SURF_DIE.tumble) / (SURF_DIE.end - SURF_DIE.tumble))];
  if (ww >= 0 && ww < SURF_WIPE.popup) { const W2 = SURF_WIPE; return ww < W2.crash ? ['crash', ww / W2.crash] : ww < W2.tumble ? ['tumble', (ww - W2.crash) / (W2.tumble - W2.crash)] : ww < W2.paddle ? ['paddle', (ww - W2.tumble) / (W2.paddle - W2.tumble)] : ['popup', (ww - W2.paddle) / (W2.popup - W2.paddle)]; }
  return ['surf', 0];
}
function drawSurfboard(X, s, x, y, rot) {
  X.save(); X.translate(x, y); X.rotate(rot);
  X.fillStyle = '#fff6e0'; X.beginPath(); X.ellipse(0, 0, s * 1.55, s * 0.17, 0, 0, 7); X.fill();
  X.fillStyle = '#ff4fa3'; X.fillRect(-s * 1.4, -s * 0.035, s * 2.8, s * 0.07); X.fillStyle = '#19c3c9'; X.fillRect(-s * 1.3, -s * 0.11, s * 2.6, s * 0.03); X.fillRect(-s * 1.3, s * 0.08, s * 2.6, s * 0.03);
  X.fillStyle = '#19c3c9'; X.beginPath(); X.moveTo(s * 1.0, s * 0.12); X.lineTo(s * 1.25, s * 0.42); X.lineTo(s * 1.3, s * 0.12); X.fill(); // fin
  X.strokeStyle = 'rgba(80,40,20,0.5)'; X.lineWidth = Math.max(1, s * 0.03); X.beginPath(); X.ellipse(0, 0, s * 1.55, s * 0.17, 0, 0, 7); X.stroke(); X.restore();
}
// v25: the board seen head-on, nose pointing at the camera (the boat's stern): a foreshortened teardrop, the near nose
// wide and low, the far tail narrow and high, pink stringer down the middle, teal rails, the fin tip peeking over the tail
function drawBoardFront(X, s, x, y, rot) {
  X.save(); X.translate(x, y); X.rotate(rot);
  X.fillStyle = 'rgba(20,40,60,0.28)'; X.beginPath(); X.ellipse(0, s * 0.5, s * 0.66, s * 0.12, 0, 0, 7); X.fill(); // shadow on the water
  X.fillStyle = '#19c3c9'; X.beginPath(); X.moveTo(-s * 0.05, -s * 0.62); X.lineTo(0, -s * 0.84); X.lineTo(s * 0.05, -s * 0.62); X.fill(); // fin over the tail
  const outline = () => { X.beginPath(); X.moveTo(0, -s * 0.6); X.bezierCurveTo(s * 0.34, -s * 0.58, s * 0.66, s * 0.0, s * 0.62, s * 0.3); X.bezierCurveTo(s * 0.58, s * 0.52, s * 0.3, s * 0.56, 0, s * 0.56); X.bezierCurveTo(-s * 0.3, s * 0.56, -s * 0.58, s * 0.52, -s * 0.62, s * 0.3); X.bezierCurveTo(-s * 0.66, s * 0.0, -s * 0.34, -s * 0.58, 0, -s * 0.6); X.closePath(); };
  X.fillStyle = '#fff6e0'; outline(); X.fill();
  X.fillStyle = '#e8d6b0'; X.beginPath(); X.ellipse(0, s * 0.47, s * 0.5, s * 0.08, 0, 0, Math.PI); X.fill(); // nose rocker (underside)
  X.fillStyle = '#ff4fa3'; X.beginPath(); X.moveTo(-s * 0.015, -s * 0.58); X.lineTo(s * 0.015, -s * 0.58); X.lineTo(s * 0.05, s * 0.52); X.lineTo(-s * 0.05, s * 0.52); X.fill(); // stringer (widens toward the camera)
  X.strokeStyle = '#19c3c9'; X.lineWidth = Math.max(1, s * 0.04); X.beginPath(); X.moveTo(-s * 0.12, -s * 0.5); X.quadraticCurveTo(-s * 0.52, s * 0.05, -s * 0.44, s * 0.42); X.moveTo(s * 0.12, -s * 0.5); X.quadraticCurveTo(s * 0.52, s * 0.05, s * 0.44, s * 0.42); X.stroke();
  X.strokeStyle = 'rgba(80,40,20,0.5)'; X.lineWidth = Math.max(1, s * 0.03); outline(); X.stroke(); X.restore();
}
function paintSurfer(X, t, F, s, cx, cy, full) {
  const lk = F.lk, jaw = F.jaw, ok = F.ok, hurt = Math.max(ok, F.hit > 0 ? F.hit / 0.9 * 0.5 : 0), gone = F.gone;
  const [pose, p] = surferPose(F), ease = (u) => u * u * (3 - 2 * u), dw = F.dw == null ? -1 : F.dw;
  const carve = Math.sin(t * 0.9), crouch = 0.5 + 0.5 * Math.sin(t * 2.3), wy = s * 3.45;
  const bob = F.taunt ? Math.abs(Math.sin(t * 9)) * s * 0.06 * lk : Math.sin(t * 1.5) * s * 0.05, flinch = ok * Math.sin(t * 44) * s * 0.05;
  // body transform (pivot at the hips)
  let bx = flinch, by = -bob, rot = 0, board = null;
  if (pose === 'surf') { by += crouch * s * 0.22; rot = carve * 0.16; }
  else if (pose === 'crash') { rot = carve * 0.16 + p * 0.5; by += p * s * 0.3; bx += -p * s * 0.2; }
  else if (pose === 'tumble') { rot = 0.5 + ease(p) * Math.PI * 2.4; by += -Math.sin(p * Math.PI) * s * 1.3 + p * s * 0.9; bx += -s * 0.2 - p * s * 0.6; board = [s * (0.4 + p * 1.2), s * 3.3 - Math.sin(p * Math.PI) * s * 2.4, p * Math.PI * 3]; }
  else if (pose === 'paddle') { by += s * 1.95 + Math.sin(t * 5) * s * 0.04; rot = Math.sin(t * 3.5) * 0.06; } // v25: prone, paddling straight at the camera (head + shoulders over the nose)
  else if (pose === 'popup') { by += s * 1.95 * (1 - ease(p)) + Math.sin(p * Math.PI) * s * -0.35; }
  else if (pose === 'sink') { rot = 0.3 * Math.sin(t * 5) * (1 - p); by += s * (0.9 + ease(p) * 3.9); bx += -s * 0.6; board = [s * (0.9 + p * 0.9), s * 3.33 + Math.sin(t * 2.2) * s * 0.06, 0.12 * Math.sin(t * 1.7)]; }
  X.save(); X.globalAlpha = 1 - gone; X.translate(cx, cy);
  if (full) { X.globalCompositeOperation = 'lighter'; glowX(X, 'rgba(255,170,80,1)', 0, s * 1.6, s * 2.8, 0.18 + lk * 0.12 + hurt * 0.2); X.globalCompositeOperation = 'source-over'; }
  // spray trail off the tail of the board while he rides
  if (full && (pose === 'surf' || pose === 'popup')) {
    const lean = Math.sin(t * 0.9); // v25 head-on: bow spray fans out off both rails, heavier on the side he leans into
    for (let k = 0; k < 12; k++) { const u = (t * 2.2 + k / 12) % 1, sd = k % 2 ? 1 : -1, w2 = 1 + 0.6 * sd * lean; X.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - u)).toFixed(3) + ')'; X.beginPath(); X.arc(sd * s * (0.8 + u * 1.3 * w2) + Math.sin(k * 7.3) * s * 0.1, s * 4.2 - Math.sin(u * Math.PI) * s * (0.55 + 0.3 * Math.sin(k * 3.1)) * w2, s * (0.07 + 0.08 * (1 - u)), 0, 7); X.fill(); }
  }
  if (board) drawBoardFront(X, s, board[0], board[1], board[2]);
  const prone = pose === 'paddle' || (pose === 'popup' && p < 0.6), kc = pose === 'surf' ? crouch : pose === 'popup' ? 1 : 0.6; // v25: lying on the board, the near nose hides his legs
  if (prone) { X.save(); X.beginPath(); X.rect(-s * 6, -s * 6, s * 12, s * 9.55); X.clip(); }
  X.save(); X.translate(bx, by + s * 2.6); X.rotate(rot); X.translate(0, -s * 2.6);
  if (!board && !prone) drawBoardFront(X, s * 1.15, 0, s * 3.62, 0); // v26: longer deck so both feet sit on it
  const skin = hurt > 0.3 ? '#ff9e80' : '#e7a467';
  // legs in a surf crouch (feet planted on the board), board shorts
  X.lineCap = 'round'; X.lineJoin = 'round'; X.strokeStyle = skin; X.lineWidth = s * 0.24;
  // v26 side-on stance on the head-on board: feet one behind the other along the stringer (back foot up the deck toward the
  // tail, front foot down by the nose), knees bent toward the way his chest faces; outlined so the limbs read on the water
  const OL = '#2a1208', limb = (pts, w) => { for (const [c, lw] of [[OL, w + s * 0.1], [skin, w]]) { X.strokeStyle = c; X.lineWidth = lw; X.beginPath(); X.moveTo(pts[0][0] * s, pts[0][1] * s); for (let q = 1; q < pts.length; q++) X.lineTo(pts[q][0] * s, pts[q][1] * s); X.stroke(); } };
  const foot = (x, y, rx, ry) => { X.fillStyle = OL; X.beginPath(); X.ellipse(x * s, y * s, rx * s + s * 0.05, ry * s + s * 0.05, 0, 0, 7); X.fill(); X.fillStyle = skin; X.beginPath(); X.ellipse(x * s, y * s, rx * s, ry * s, 0, 0, 7); X.fill(); };
  const stand = !prone; if (stand) { limb([[-0.1, 2.72], [0.36 + 0.12 * kc, 3.0 + 0.05 * kc], [0.1, 3.3]], s * 0.3); foot(0.16, 3.33, 0.22, 0.08); } // back leg (far, up the deck)
  X.save(); X.scale(0.62, 1); // torso + shorts side-on (chest to screen-right), head turned to the camera
  X.fillStyle = '#ff4fa3'; X.beginPath(); X.moveTo(-s * 0.84, s * 2.35); X.lineTo(s * 0.84, s * 2.35); X.lineTo(s * 0.7, s * 2.95); X.lineTo(s * 0.05, s * 2.95); X.lineTo(0, s * 2.7); X.lineTo(-s * 0.05, s * 2.95); X.lineTo(-s * 0.7, s * 2.95); X.fill();
  X.fillStyle = '#ffb347'; X.fillRect(-s * 0.8, s * 2.6, s * 0.12, s * 0.3); X.fillRect(s * 0.68, s * 2.6, s * 0.12, s * 0.3);
  // torso in a teal tank top with a sunset stripe
  X.fillStyle = skin; X.beginPath(); X.moveTo(-s * 0.95, s * 1.1); X.quadraticCurveTo(-s * 1.0, s * 0.62, -s * 0.35, s * 0.55); X.lineTo(s * 0.35, s * 0.55); X.quadraticCurveTo(s * 1.0, s * 0.62, s * 0.95, s * 1.1); X.lineTo(s * 0.8, s * 1.6); X.lineTo(-s * 0.8, s * 1.6); X.fill();
  X.fillStyle = '#17b8be'; X.beginPath(); X.moveTo(-s * 0.62, s * 0.62); X.lineTo(-s * 0.42, s * 0.62); X.quadraticCurveTo(0, s * 1.35, s * 0.42, s * 0.62); X.lineTo(s * 0.62, s * 0.62); X.quadraticCurveTo(s * 0.86, s * 1.3, s * 0.84, s * 2.45); X.lineTo(-s * 0.84, s * 2.45); X.quadraticCurveTo(-s * 0.86, s * 1.3, -s * 0.62, s * 0.62); X.fill();
  X.fillStyle = '#ff4fa3'; X.fillRect(-s * 0.84, s * 1.9, s * 1.68, s * 0.16); X.fillStyle = '#ffb347'; X.fillRect(-s * 0.84, s * 2.06, s * 1.68, s * 0.1);
  X.restore();
  if (stand) { limb([[0.12, 2.8], [0.42 + 0.14 * kc, 3.28 + 0.05 * kc], [0.02, 3.86]], s * 0.32); foot(0.08, 3.9, 0.26, 0.1); } // front leg (near, down by the nose)
  // arms: out for balance while riding (left one throws a shaka on a taunt), flailing in a wipeout, paddling when prone
  X.strokeStyle = skin; X.lineWidth = s * 0.26; X.fillStyle = skin;
  const arm = (sx, e, h) => { limb([[sx * 0.5, 0.8], e, h], s * 0.28); X.fillStyle = OL; X.beginPath(); X.arc(h[0] * s, h[1] * s, s * 0.24, 0, 7); X.fill(); X.fillStyle = skin; X.beginPath(); X.arc(h[0] * s, h[1] * s, s * 0.19, 0, 7); X.fill(); X.beginPath(); X.ellipse(h[0] * s + (h[0] > 0 ? -1 : 1) * s * 0.13, h[1] * s - s * 0.14, s * 0.07, s * 0.11, 0.5, 0, 7); X.fill(); X.strokeStyle = skin; X.lineWidth = s * 0.28; }; // v26: outlined arm + mitten hand with a thumb
  const up = F.taunt ? lk : 0;
  if (pose === 'crash' || pose === 'tumble' || pose === 'sink') { const wg = Math.sin(t * 26) * 0.15; arm(-1, [-1.25, 0.2], [-1.45 + wg, -0.55]); arm(1, [1.25, 0.2], [1.45 - wg, -0.55]); }
  else if (pose === 'paddle' || (pose === 'popup' && p < 0.35)) { for (const sd of [-1, 1]) { const a = t * 7 + (sd > 0 ? Math.PI : 0); arm(sd, [sd * (1.05 + 0.1 * Math.sin(a)), 1.0 + 0.35 * Math.cos(a)], [sd * (0.85 + 0.2 * Math.sin(a)), 1.25 + 0.7 * Math.cos(a)]); } } // v25: crawl strokes toward the camera
  else {
    const sw = Math.sin(t * 2.3) * 0.15;
    arm(-1, [-1.3, 1.3 + sw * 0.5], [-2.0, 1.25 + sw]); // v26: leading arm out low
    if (up > 0.05) { const wig = Math.sin(t * 16) * 0.08, ex = 1.15 + 0.35 * up, ey = 1.8 - 1.2 * up, hx = 1.0 + 0.35 * up + wig, hy = 2.55 - 2.95 * up; arm(1, [ex, ey], [hx, hy]);
      if (up > 0.4) { X.lineWidth = s * 0.08; X.beginPath(); X.moveTo(hx * s - s * 0.1, hy * s); X.lineTo(hx * s - s * 0.32, hy * s - s * 0.12); X.moveTo(hx * s + s * 0.08, hy * s - s * 0.06); X.lineTo(hx * s + s * 0.18, hy * s - s * 0.34); X.stroke(); } }
    else arm(1, [1.3, 0.75 - sw * 0.5], [1.95, 0.4 - sw]); // trailing arm up behind
  }
  X.lineCap = 'butt'; X.lineJoin = 'miter';
  X.fillStyle = skin; X.fillRect(-s * 0.16, s * 0.3, s * 0.32, s * 0.35); // neck
  X.fillStyle = '#7a3a1a'; X.beginPath(); X.arc(0, s * 0.68, s * 0.05, 0, 7); X.fill(); X.strokeStyle = '#f2e6c8'; X.lineWidth = Math.max(1, s * 0.03); X.beginPath(); X.arc(0, s * 0.45, s * 0.22, 0.3, Math.PI - 0.3); X.stroke(); // shell necklace
  // head
  X.save(); X.translate(0, s * 0.5); X.rotate(-0.1 * (F.taunt ? lk : 0) + Math.sin(t * 9) * 0.04 * lk + ok * 0.16 * Math.sin(t * 38) + (F.dead ? -0.3 : 0)); X.translate(0, -s * 0.5);
  X.fillStyle = skin; for (const sd of [-1, 1]) { X.beginPath(); X.ellipse(sd * s * 0.44, s * 0.02, s * 0.09, s * 0.14, 0, 0, 7); X.fill(); }
  X.beginPath(); X.ellipse(0, 0, s * 0.44, s * 0.54, 0, 0, 7); X.fill();
  X.fillStyle = 'rgba(160,80,30,0.18)'; X.beginPath(); X.ellipse(s * 0.14, s * 0.08, s * 0.26, s * 0.42, 0, 0, 7); X.fill();
  // shaggy sun-bleached hair blowing in the sea breeze
  const br = Math.sin(t * 3.1) * s * 0.04;
  X.fillStyle = '#ffd34d'; X.beginPath(); X.moveTo(-s * 0.52, s * 0.18); X.quadraticCurveTo(-s * 0.62, -s * 0.5, -s * 0.1, -s * 0.72); X.quadraticCurveTo(s * 0.5, -s * 0.8, s * 0.6 + br, -s * 0.28); X.lineTo(s * 0.52, s * 0.16);
  for (let k = 0; k <= 7; k++) { const u = 0.5 - k / 7, px = u * s * 1.0, py = k % 2 ? -s * 0.18 : -s * 0.36; X.lineTo(px + br * (1 - k / 7), py + (k === 0 || k === 7 ? s * 0.1 : 0)); }
  X.closePath(); X.fill();
  X.strokeStyle = '#fff3a8'; X.lineWidth = Math.max(1, s * 0.035); X.beginPath(); X.moveTo(-s * 0.3, -s * 0.55); X.quadraticCurveTo(0, -s * 0.66, s * 0.3 + br, -s * 0.5); X.moveTo(-s * 0.4, -s * 0.38); X.quadraticCurveTo(-s * 0.1, -s * 0.5, s * 0.15, -s * 0.42); X.stroke();
  // zinc sunscreen on the nose
  X.fillStyle = '#ffffff'; X.beginPath(); X.ellipse(0, s * 0.1, s * 0.07, s * 0.12, 0, 0, 7); X.fill();
  // shades (knocked crooked on an ouch, brows pop up)
  if (ok > 0) { X.strokeStyle = '#8a5a1a'; X.lineWidth = Math.max(1.2, s * 0.05); for (const sd of [-1, 1]) { X.beginPath(); X.moveTo(sd * s * 0.06, -s * 0.3); X.lineTo(sd * s * 0.32, -s * 0.36); X.stroke(); } }
  X.save(); X.translate(0, -s * 0.06 + ok * s * 0.08); X.rotate(ok * 0.28 + (F.dead ? 0.5 : 0));
  for (const sd of [-1, 1]) { rrX(X, sd * s * 0.2 - s * 0.17, -s * 0.1, s * 0.34, s * 0.21, s * 0.07); X.fillStyle = '#0d0d18'; X.fill(); X.fillStyle = 'rgba(255,120,170,0.55)'; X.fillRect(sd * s * 0.2 - s * 0.13, -s * 0.06, s * 0.26, s * 0.035); X.fillStyle = 'rgba(255,190,90,0.5)'; X.fillRect(sd * s * 0.2 - s * 0.13, -s * 0.015, s * 0.26, s * 0.025); }
  X.fillStyle = '#0d0d18'; X.fillRect(-s * 0.04, -s * 0.06, s * 0.08, s * 0.04); X.restore();
  // mouth: easy grin, opens with every syllable
  if (jaw > 0.02 || F.dead) {
    const mh = s * (0.04 + 0.22 * Math.max(jaw, F.dead ? 0.6 : 0)), mw = s * (0.2 + 0.04 * lk);
    X.fillStyle = '#5a1a14'; X.beginPath(); X.moveTo(-mw, s * 0.28); X.quadraticCurveTo(0, s * 0.24, mw, s * 0.28); X.quadraticCurveTo(mw * 0.8, s * 0.3 + mh * 1.5, 0, s * 0.3 + mh * 1.6); X.quadraticCurveTo(-mw * 0.8, s * 0.3 + mh * 1.5, -mw, s * 0.28); X.fill();
    X.fillStyle = '#ffffff'; X.fillRect(-mw * 0.7, s * 0.27, mw * 1.4, s * 0.045);
    X.fillStyle = '#e06a6a'; X.beginPath(); X.ellipse(0, s * 0.3 + mh * 1.25, mw * 0.45, mh * 0.3, 0, 0, 7); X.fill();
  } else { X.fillStyle = '#5a1a14'; X.beginPath(); X.moveTo(-s * 0.22, s * 0.26); X.quadraticCurveTo(0, s * 0.44, s * 0.22, s * 0.26); X.quadraticCurveTo(0, s * 0.33, -s * 0.22, s * 0.26); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(-s * 0.17, s * 0.28); X.quadraticCurveTo(0, s * 0.35, s * 0.17, s * 0.28); X.quadraticCurveTo(0, s * 0.31, -s * 0.17, s * 0.28); X.fill(); }
  X.restore(); // head
  X.restore(); // body
  if (prone) { X.restore(); drawBoardFront(X, s * 1.15, bx, s * 3.62 + Math.sin(t * 5) * s * 0.03, Math.sin(t * 3.5) * 0.06); }
  if (full) {
      const wy = s * (pose === 'surf' || pose === 'popup' || pose === 'crash' ? 4.36 : 3.75), ride = wy > s * 4; /* v25: riding head-on, the deck sits above the water line and the nose cuts the foam */ X.fillStyle = '#9a3a8a'; X.beginPath(); X.moveTo(-s * 3, wy + s * 0.5); for (let k = 0; k <= 12; k++) { const u = -3 + k * 0.5; X.lineTo(s * u, wy + Math.sin(t * 2.2 + k * 0.9) * s * 0.12 + (k % 2 ? s * 0.1 : 0)); } X.lineTo(s * 3, s * 5); X.lineTo(-s * 3, s * 5); X.fill();
      X.fillStyle = 'rgba(255,255,255,0.92)'; for (let k = 0; k < 9; k++) { const u = -2.8 + k * 0.7; if (Math.abs(u) < (ride ? 0.9 : 0.7)) continue; /* v25: the nose parts the foam */ X.beginPath(); X.arc(s * u + Math.sin(t * 1.7 + k) * s * 0.06, wy + Math.sin(t * 2.2 + k * 1.2) * s * 0.1, s * (0.2 + 0.06 * Math.sin(t * 3 + k)), 0, 7); X.fill(); }
      X.fillStyle = 'rgba(255,255,255,0.5)'; X.fillRect(-s * 3, wy + s * 0.45, s * 6, s * 0.06);
    // bubbles while he sinks, then a hand waving bye-bye above the water
    if (pose === 'sink') {
      for (let k = 0; k < 9; k++) { const u = (t * 0.9 + k / 9) % 1; X.strokeStyle = 'rgba(230,250,255,' + (0.85 * (1 - u)).toFixed(3) + ')'; X.lineWidth = Math.max(1, s * 0.035); X.beginPath(); X.arc(bx + Math.sin(k * 5.1 + t * 3) * s * 0.35, wy - u * s * 1.4, s * (0.06 + 0.06 * Math.sin(k * 2.3) ** 2), 0, 7); X.stroke(); }
      if (dw >= 2.4 && dw < SURF_DIE.end) { const hu = Math.min(1, (dw - 2.4) / 0.3) * Math.min(1, (SURF_DIE.end - dw) / 0.35), hx2 = bx + s * 0.3, hy2 = wy - s * 0.95 * hu, wv = Math.sin(t * 12) * 0.5;
        X.strokeStyle = skin; X.lineWidth = s * 0.24; X.lineCap = 'round'; X.beginPath(); X.moveTo(hx2, wy + s * 0.1); X.lineTo(hx2 + Math.sin(wv) * s * 0.3, hy2); X.stroke(); X.lineCap = 'butt';
        X.fillStyle = skin; X.save(); X.translate(hx2 + Math.sin(wv) * s * 0.3, hy2); X.rotate(wv); X.beginPath(); X.ellipse(0, -s * 0.08, s * 0.16, s * 0.2, 0, 0, 7); X.fill(); for (let f2 = 0; f2 < 4; f2++) { X.fillRect(-s * 0.15 + f2 * s * 0.085, -s * 0.38, s * 0.055, s * 0.2); } X.restore(); }
      X.strokeStyle = 'rgba(255,255,255,0.6)'; X.lineWidth = Math.max(1, s * 0.03); const rr3 = s * (0.4 + (t * 0.7 % 1) * 0.8); X.beginPath(); X.ellipse(bx, wy + s * 0.05, rr3 * 1.4, rr3 * 0.2, 0, 0, 7); X.stroke();
    }
    // the big wave: the lip curls in from the right and crashes over him into white water
    if (pose === 'crash' || (pose === 'tumble' && p < 0.6)) {
      const q = pose === 'crash' ? p : 1 + p / 0.6, lipX = s * (3.2 - Math.min(1, q) * 4.4), lipY = -s * 1.2 + Math.max(0, q - 0.6) * s * 3.2;
      X.fillStyle = 'rgba(96,32,128,0.95)'; X.beginPath(); X.moveTo(s * 3.1, wy + s * 0.6); X.lineTo(s * 3.1, -s * 1.4); X.quadraticCurveTo(s * 1.0, -s * 1.6, lipX, lipY); X.quadraticCurveTo(lipX - s * 0.3, lipY + s * 1.2, lipX + s * 0.7, lipY + s * 0.9); X.quadraticCurveTo(s * 1.4, s * 1.8, s * 1.6, wy + s * 0.6); X.fill();
      X.fillStyle = 'rgba(236,96,130,0.8)'; X.beginPath(); X.moveTo(s * 3.1, -s * 0.9); X.quadraticCurveTo(s * 1.4, -s * 1.1, lipX + s * 0.4, lipY + s * 0.2); X.quadraticCurveTo(s * 1.8, s * 0.8, s * 3.1, s * 1.6); X.fill();
      X.fillStyle = 'rgba(255,255,255,0.95)'; for (let k = 0; k < 7; k++) { X.beginPath(); X.arc(lipX + s * (0.1 + k * 0.32), lipY + Math.sin(k * 1.9 + t * 9) * s * 0.12 - s * 0.05 * k, s * (0.16 + 0.05 * Math.sin(k + t * 7)), 0, 7); X.fill(); }
      if (q > 0.7) { const sp = Math.min(1, (q - 0.7) / 0.9); X.fillStyle = 'rgba(255,255,255,' + (0.9 * (1 - Math.max(0, sp - 0.6) / 0.4)).toFixed(3) + ')'; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI - Math.PI, r = s * (0.6 + sp * 2.0) * (0.7 + 0.3 * Math.sin(k * 4.7)); X.beginPath(); X.arc(r * Math.cos(a) * 1.2, s * 2.4 + r * Math.sin(a), s * (0.3 - sp * 0.12), 0, 7); X.fill(); } }
    }
  }
  X.restore(); X.globalAlpha = 1;
}
// GAZZA THE GATOR: big green croc-dude in aviator sunnies and a bush hat (corks swinging), standing in the billabong
function paintGator(X, t, F, s, cx, cy, full) {
  const lk = F.lk, jaw = F.jaw, ok = F.ok, hurt = Math.max(ok, F.hit > 0 ? F.hit / 0.9 * 0.5 : 0), gone = F.gone;
  const bob = Math.sin(t * 1.3) * s * 0.05 + (F.taunt ? Math.abs(Math.sin(t * 7)) * s * 0.05 * lk : 0), flinch = ok * Math.sin(t * 40) * s * 0.1;
  X.save(); X.globalAlpha = 1 - gone; X.translate(cx + flinch, cy - bob + gone * s * 2.6);
  if (full) { X.globalCompositeOperation = 'lighter'; glowX(X, 'rgba(140,255,90,1)', 0, s * 1.3, s * 2.7, 0.14 + lk * 0.1 + hurt * 0.2); X.globalCompositeOperation = 'source-over'; }
  const G1 = hurt > 0.3 ? '#8aa83a' : '#3f8f3a', G2 = '#2a6a2a', BELLY = '#c9d77a';
  // body + belly plates
  X.fillStyle = G1; X.beginPath(); X.moveTo(-s * 1.15, s * 4.9); X.quadraticCurveTo(-s * 1.35, s * 1.2, -s * 0.4, s * 0.55); X.lineTo(s * 0.6, s * 0.55); X.quadraticCurveTo(s * 1.45, s * 1.2, s * 1.25, s * 4.9); X.fill();
  X.fillStyle = BELLY; X.beginPath(); X.ellipse(-s * 0.05, s * 2.8, s * 0.62, s * 2.0, 0, 0, 7); X.fill();
  X.strokeStyle = 'rgba(90,110,40,0.55)'; X.lineWidth = Math.max(1, s * 0.035); for (let k = 0; k < 7; k++) { const y = s * (1.2 + k * 0.48); X.beginPath(); X.moveTo(-s * 0.55, y); X.quadraticCurveTo(-s * 0.05, y + s * 0.1, s * 0.5, y); X.stroke(); }
  X.fillStyle = G2; for (let k = 0; k < 5; k++) { X.beginPath(); X.ellipse(s * (0.95 + (k % 2) * 0.12), s * (1.3 + k * 0.6), s * 0.12, s * 0.08, 0, 0, 7); X.fill(); }
  // arms: thumbs-up while taunting, flail on an ouch
  X.lineCap = 'round'; X.lineJoin = 'round'; X.strokeStyle = G1; X.lineWidth = s * 0.32;
  X.beginPath(); X.moveTo(-s * 0.95, s * 1.1); X.lineTo(-s * 1.35, s * 2.0); X.lineTo(-s * 1.05, s * 2.6); X.stroke();
  const up = Math.max(F.taunt ? lk : 0, ok), wig = (F.taunt ? Math.sin(t * 12) : Math.sin(t * 30) * ok) * s * 0.07;
  const ex = s * (1.4 + 0.2 * up), ey = s * (1.9 - 1.1 * up), hx = s * (1.15 + 0.3 * up) + wig, hy = s * (2.6 - 2.4 * up);
  X.beginPath(); X.moveTo(s * 1.0, s * 1.1); X.lineTo(ex, ey); X.lineTo(hx, hy); X.stroke();
  X.fillStyle = G1; X.beginPath(); X.arc(hx, hy, s * 0.18, 0, 7); X.fill(); X.beginPath(); X.arc(-s * 1.05, s * 2.6, s * 0.17, 0, 7); X.fill();
  if (up > 0.4) { X.lineWidth = s * 0.11; X.beginPath(); X.moveTo(hx, hy - s * 0.05); X.lineTo(hx - s * 0.02, hy - s * 0.36); X.stroke(); } // thumbs up
  X.lineCap = 'butt'; X.lineJoin = 'miter';
  // head in profile facing left: skull, long snout, hinged lower jaw
  X.save(); X.translate(s * 0.2, s * 0.3); X.rotate(-0.06 * (F.taunt ? lk : 0) + ok * 0.12 * Math.sin(t * 36) + (F.dead ? 0.25 : 0)); X.translate(-s * 0.2, -s * 0.3);
  const a = 0.06 + jaw * 0.32 + (F.dead ? 0.25 : 0), hxj = s * 0.55, hyj = s * 0.22;
  // mouth interior + lower jaw (rotates open at the hinge)
  X.save(); X.translate(hxj, hyj); X.rotate(-a);
  X.fillStyle = '#d8606e'; X.beginPath(); X.moveTo(0, -s * 0.05); X.lineTo(-s * 2.55, -s * 0.02); X.lineTo(-s * 2.55, s * 0.12); X.lineTo(0, s * 0.18); X.fill();
  X.fillStyle = G1; X.beginPath(); X.moveTo(s * 0.1, -s * 0.02); X.quadraticCurveTo(-s * 1.2, s * 0.12, -s * 2.6, s * 0.06); X.quadraticCurveTo(-s * 2.75, s * 0.24, -s * 2.45, s * 0.36); X.quadraticCurveTo(-s * 1.2, s * 0.5, s * 0.25, s * 0.42); X.fill();
  X.fillStyle = BELLY; X.beginPath(); X.moveTo(-s * 2.45, s * 0.3); X.quadraticCurveTo(-s * 1.2, s * 0.44, s * 0.2, s * 0.36); X.lineTo(s * 0.22, s * 0.42); X.quadraticCurveTo(-s * 1.2, s * 0.5, -s * 2.45, s * 0.36); X.fill();
  X.fillStyle = '#ffffff'; for (let k = 0; k < 8; k++) { if ((F.teeth || 0) >= 8) break; const u = -0.3 - k * 0.29; X.beginPath(); X.moveTo(s * u, s * 0.06); X.lineTo(s * (u - 0.09), -s * 0.1); X.lineTo(s * (u - 0.18), s * 0.06); X.fill(); }
  X.restore();
  if (a > 0.12) { X.fillStyle = '#7a2030'; X.beginPath(); X.moveTo(hxj, hyj); X.lineTo(-s * 2.2, s * 0.12); X.lineTo(hxj - Math.cos(a) * s * 2.6, hyj + Math.sin(a) * s * 2.6 - s * 0.02); X.fill(); }
  // upper jaw + skull
  X.fillStyle = G1; X.beginPath(); X.moveTo(s * 0.9, s * 0.25); X.quadraticCurveTo(s * 1.05, -s * 0.6, s * 0.2, -s * 0.62); X.quadraticCurveTo(-s * 0.4, -s * 0.6, -s * 0.6, -s * 0.28); X.quadraticCurveTo(-s * 1.6, -s * 0.2, -s * 2.5, -s * 0.12); X.quadraticCurveTo(-s * 2.85, -s * 0.02, -s * 2.62, s * 0.14); X.lineTo(s * 0.6, s * 0.22); X.fill();
  X.fillStyle = '#ffffff'; for (let k = 0; k < 8; k++) { if (TOOTH_ORDER.indexOf(k) < (F.teeth || 0)) continue; const u = -0.35 - k * 0.28; X.beginPath(); X.moveTo(s * u, s * 0.14); X.lineTo(s * (u - 0.08), s * 0.3); X.lineTo(s * (u - 0.16), s * 0.14); X.fill(); }
  X.fillStyle = G2; for (const [u, v, r] of [[-1.0, -0.14, 0.07], [-1.5, -0.1, 0.06], [-1.95, -0.07, 0.05], [-0.3, -0.42, 0.08], [0.4, -0.45, 0.08]]) { X.beginPath(); X.arc(s * u, s * v, s * r, 0, 7); X.fill(); }
  X.fillStyle = '#1a3a1a'; X.beginPath(); X.ellipse(-s * 2.5, -s * 0.12, s * 0.06, s * 0.035, 0, 0, 7); X.fill(); // nostril
  X.strokeStyle = 'rgba(20,50,20,0.6)'; X.lineWidth = Math.max(1, s * 0.03); X.beginPath(); X.moveTo(s * 0.6, s * 0.22); X.quadraticCurveTo(s * 0.75, s * 0.32, s * 0.85, s * 0.18); X.stroke(); // grin crease
  // eye bumps + aviator sunnies (tilt on an ouch)
  X.fillStyle = G1; for (const ux of [-0.25, 0.3]) { X.beginPath(); X.ellipse(s * ux, -s * 0.6, s * 0.24, s * 0.2, 0, 0, 7); X.fill(); }
  X.save(); X.translate(s * 0.02, -s * 0.6 + ok * s * 0.08); X.rotate(-ok * 0.3 + (F.dead ? -0.4 : 0));
  for (const ux of [-0.28, 0.3]) { X.beginPath(); X.moveTo(s * (ux - 0.2), -s * 0.08); X.quadraticCurveTo(s * ux, -s * 0.13, s * (ux + 0.2), -s * 0.08); X.quadraticCurveTo(s * (ux + 0.18), s * 0.2, s * ux, s * 0.19); X.quadraticCurveTo(s * (ux - 0.18), s * 0.2, s * (ux - 0.2), -s * 0.08); X.fillStyle = '#121a10'; X.fill(); X.strokeStyle = '#e8c24a'; X.lineWidth = Math.max(1, s * 0.04); X.stroke(); X.fillStyle = 'rgba(160,230,255,0.45)'; X.beginPath(); X.ellipse(s * (ux - 0.07), -s * 0.01, s * 0.05, s * 0.03, -0.5, 0, 7); X.fill(); }
  X.strokeStyle = '#e8c24a'; X.beginPath(); X.moveTo(-s * 0.08, -s * 0.07); X.lineTo(s * 0.1, -s * 0.07); X.stroke(); X.restore();
  // bush hat with swinging corks (pops up on an ouch)
  X.save(); X.translate(s * 0.05, -s * 0.86 - ok * s * 0.22); X.rotate(-0.08 + ok * 0.2 * Math.sin(t * 25));
  X.fillStyle = '#8a5a2a'; X.beginPath(); X.ellipse(0, 0, s * 0.9, s * 0.17, 0, 0, 7); X.fill();
  X.beginPath(); X.moveTo(-s * 0.5, 0); X.quadraticCurveTo(-s * 0.5, -s * 0.5, 0, -s * 0.52); X.quadraticCurveTo(s * 0.5, -s * 0.5, s * 0.5, 0); X.fill();
  X.fillStyle = '#5a3418'; X.fillRect(-s * 0.5, -s * 0.16, s * 1.0, s * 0.1);
  X.strokeStyle = 'rgba(40,20,10,0.7)'; X.lineWidth = Math.max(1, s * 0.02);
  for (let k = 0; k < 5; k++) { const ux = (-0.7 + k * 0.35) * s, sw = Math.sin(t * 4 + k) * 0.25 + (F.taunt ? Math.sin(t * 14 + k) * 0.3 : 0); X.beginPath(); X.moveTo(ux, s * 0.1); const ex2 = ux + Math.sin(sw) * s * 0.28, ey2 = s * 0.1 + Math.cos(sw) * s * 0.28; X.lineTo(ex2, ey2); X.stroke(); X.fillStyle = '#d9b27a'; X.fillRect(ex2 - s * 0.04, ey2 - s * 0.02, s * 0.08, s * 0.1); }
  X.restore();
  X.restore();
  // billabong water line in front of his belly
  if (full) {
    const wy = s * 3.75, wg = X.createLinearGradient(-s * 3, 0, s * 3, 0); wg.addColorStop(0, 'rgba(40,70,40,0)'); wg.addColorStop(0.2, 'rgba(40,70,40,0.94)'); wg.addColorStop(0.8, 'rgba(40,70,40,0.94)'); wg.addColorStop(1, 'rgba(40,70,40,0)'); X.fillStyle = wg; // v21: soft edges so it blends while he chases X.beginPath(); X.moveTo(-s * 3, wy); for (let k = 0; k <= 12; k++) X.lineTo(s * (-3 + k * 0.5), wy + Math.sin(t * 1.8 + k * 1.1) * s * 0.06); X.lineTo(s * 3, s * 5); X.lineTo(-s * 3, s * 5); X.fill();
    X.strokeStyle = 'rgba(200,255,170,0.35)'; X.lineWidth = Math.max(1, s * 0.03); for (let k = 0; k < 3; k++) { const rr2 = s * (0.6 + k * 0.45 + (t * 0.4 % 0.45)); X.beginPath(); X.ellipse(0, wy + s * 0.08, rr2 * 1.6, rr2 * 0.18, 0, 0, Math.PI); X.stroke(); }
  }
  X.restore(); X.globalAlpha = 1;
}
function rrX(X, a, b, w, h, r) { X.beginPath(); X.moveTo(a + r, b); X.arcTo(a + w, b, a + w, b + h, r); X.arcTo(a + w, b + h, a, b + h, r); X.arcTo(a, b + h, a, b, r); X.arcTo(a, b, a + w, b, r); X.closePath(); }
// v29: cartoon setting sun. Eyes stay open when Reduce Motion is on; otherwise they blink shut for a moment every few seconds.
let sunHold = null;
function sunCenter() {
  const hz = H * 0.56, R = Math.min(W, H) * 0.19, cx = colX();
  const sx = Math.min(W - R * 0.62, Math.max(R * 0.62, cx));
  return { sx, hz, R };
}
function sunLidAt(t) {
  if (RM()) return 0;
  const cyc = 4.6, at = 4.05, dur = 0.34;
  const p = ((t % cyc) + cyc) % cyc;
  if (p < at || p > at + dur) return 0;
  const u = (p - at) / dur;
  if (u < 0.32) return u / 0.32;
  if (u > 0.68) return (1 - u) / 0.32;
  return 1;
}
function sunLid(t) { return sunHold != null ? sunHold : sunLidAt(t); }
function drawSettingSun(t) {
  const { sx, hz, R } = sunCenter(), lid = sunLid(t);
  BG.sunGeom = { sx, hz, R, lid, eyeY: hz - R * 0.46, eyeDX: R * 0.3, eyeR: R * 0.15 };
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip();
  const eyeY = hz - R * 0.46, eyeDX = R * 0.3, eyeR = R * 0.15, open = 1 - 0.92 * lid;
  for (const s of [-1, 1]) {
    const ex = sx + s * eyeDX;
    ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.ellipse(ex, eyeY, eyeR, Math.max(0.8, eyeR * open), 0, 0, 7); ctx.fill();
    ctx.lineWidth = Math.max(1.5, R * 0.035); ctx.strokeStyle = '#7a3d08'; ctx.stroke();
    if (lid < 0.72) {
      ctx.fillStyle = '#2a1408'; ctx.beginPath(); ctx.arc(ex + s * eyeR * 0.08, eyeY + eyeR * 0.06, eyeR * 0.46 * (1 - lid), 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - eyeR * 0.22, eyeY - eyeR * 0.18, eyeR * 0.16 * (1 - lid), 0, 7); ctx.fill();
    } else {
      ctx.strokeStyle = '#5a2c06'; ctx.lineWidth = Math.max(2, R * 0.045); ctx.beginPath(); ctx.arc(ex, eyeY, eyeR * 0.92, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
  }
  ctx.strokeStyle = '#8a3a10'; ctx.lineWidth = Math.max(2.4, R * 0.055); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(sx, hz - R * 0.36, R * 0.22, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(255,110,70,0.55)';
  ctx.beginPath(); ctx.ellipse(sx - R * 0.5, hz - R * 0.28, R * 0.09, R * 0.055, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(sx + R * 0.5, hz - R * 0.28, R * 0.09, R * 0.055, 0, 0, 7); ctx.fill();
  ctx.restore();
}
// ---- 3b. GOLDEN COAST PIER (surfer boss): wacky vaporwave sunset, gold pier, cartoon sun that blinks, ferris wheel, coaster, palms
function bgPier(t) {
  // v29: warm gold pier and sky, golden water highlights, a smiling setting sun. The disk still sits behind the
  // see-through side column so portrait phones keep it in view. No entrance arch or lettered sign.
  const dt = bgDt(14, t), sun = sunCenter(), hz = sun.hz, sy = H * 0.8, cx = colX(), R = sun.R, sx = sun.sx;
  ctx.drawImage(lay('piersun', W, H, (x) => {
    const sky = () => lgx(x, 0, hz, [[0, '#241048'], [0.28, '#6a2870'], [0.5, '#e05a28'], [0.72, '#ffb01a'], [0.88, '#ffd85a'], [1, '#fff0a8']]);
    x.fillStyle = sky(); x.fillRect(0, 0, W, hz);
    for (let i = 0; i < 36; i++) { x.fillStyle = 'rgba(255,244,210,' + (0.25 + hash(i * 2.3) * 0.5) + ')'; x.fillRect(hash(i * 7.1) * W, hash(i * 3.9) * hz * 0.28, 1.5, 1.5); } // first stars in the violet cap
    x.fillStyle = rgx(x, sx, hz - R * 0.3, R * 0.5, R * 3.6, [[0, 'rgba(255,210,80,0.7)'], [1, 'rgba(255,140,40,0)']]); x.fillRect(0, 0, W, hz);
    x.save(); x.beginPath(); x.rect(0, 0, W, hz); x.clip();
    x.fillStyle = lgx(x, hz - R, hz, [[0, '#fff6b0'], [0.4, '#ffc247'], [1, '#ff7a1a']]); x.beginPath(); x.arc(sx, hz, R, Math.PI, 0); x.fill();
    // vaporwave stripes, kept off the face so the smile stays readable
    for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? 'rgba(255,150,30,0.55)' : 'rgba(255,236,140,0.45)'; x.fillRect(sx - R - 2, hz - R * 0.92 + k * R * 0.07, R * 2 + 4, 2 + (5 - k) * 0.45); }
    x.fillStyle = '#ffcf4a'; x.beginPath(); x.ellipse(sx, hz - R * 0.4, R * 0.7, R * 0.48, 0, 0, 7); x.fill();
    x.restore();
    x.fillStyle = 'rgba(255,196,110,0.38)'; for (let k = 0; k < 6; k++) { const cy = hz * (0.22 + hash(k * 4.1) * 0.42), cw = W * (0.2 + hash(k * 2.7) * 0.3); x.beginPath(); x.ellipse(hash(k * 9.3) * W, cy, cw / 2, 3 + hash(k) * 4, 0, 0, 7); x.fill(); } // warm streaky clouds
    // coastal hills
    x.fillStyle = '#8a4e28'; x.beginPath(); x.moveTo(0, hz); for (let k = 0; k <= 10; k++) x.lineTo(k * W / 10, hz - H * (0.03 + 0.03 * hash(k * 3.3)) * (k < 4 ? 1.4 : 0.8)); x.lineTo(W, hz); x.fill();
    x.fillStyle = '#c47a32'; x.beginPath(); x.moveTo(0, hz); for (let k = 0; k <= 12; k++) x.lineTo(k * W / 12, hz - H * (0.012 + 0.012 * hash(k * 1.7))); x.lineTo(W, hz); x.fill();
    // ocean: gold at the horizon, vaporwave magenta in the deep
    x.fillStyle = lgx(x, hz, sy, [[0, '#ffd27a'], [0.16, '#ff8a32'], [0.5, '#d23a78'], [1, '#5c2088']]); x.fillRect(0, hz, W, sy - hz);
    for (let k = 0; k < 16; k++) { const y = hz + 3 + k * k * 1.1, w2 = R * (1.7 - k * 0.09); if (w2 <= 0) break; x.fillStyle = k % 2 ? 'rgba(255,230,140,0.7)' : 'rgba(255,186,60,0.5)'; x.fillRect(sx - w2 / 2, y, w2, 1.8); } // golden reflection
    // sand
    x.fillStyle = lgx(x, sy, H, [[0, '#ffe0a0'], [1, '#e0a05a']]); x.fillRect(0, sy, W, H - sy);
    x.fillStyle = 'rgba(180,110,30,0.22)'; for (let i = 0; i < 90; i++) x.fillRect(hash(i * 1.3) * W, sy + hash(i * 2.9) * (H - sy), 2, 2);
    // gold pier: pilings, planked deck, rope rail. No arch and no lettered sign.
    const py = hz + H * 0.01, pw = W * 0.7, wood = '#e2b044', woodDk = '#a56b16';
    x.fillStyle = woodDk; for (let px = 6; px < pw; px += 16) x.fillRect(px, py, 5, sy - py - (px / pw) * H * 0.03);
    x.fillStyle = wood; x.fillRect(0, py - 8, pw, 11);
    x.strokeStyle = '#8a5410'; x.lineWidth = 1; for (let px = 0; px < pw; px += 12) { x.beginPath(); x.moveTo(px, py - 8); x.lineTo(px, py + 3); x.stroke(); }
    x.strokeStyle = '#fff1b0'; x.lineWidth = 2; x.beginPath(); x.moveTo(4, py - 18); x.lineTo(pw - 4, py - 18); x.stroke();
    x.fillStyle = woodDk; for (let px = 8; px < pw; px += 22) x.fillRect(px, py - 20, 3, 12);
    // roller coaster track loops at the end of the pier
    x.strokeStyle = '#c9922a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(pw * 0.62, py - 8); x.bezierCurveTo(pw * 0.68, py - H * 0.09, pw * 0.74, py - H * 0.09, pw * 0.78, py - 20); x.bezierCurveTo(pw * 0.82, py - H * 0.05, pw * 0.88, py - H * 0.05, pw * 0.93, py - 8); x.stroke();
    x.lineWidth = 1; for (let k = 0; k < 12; k++) { const u = pw * (0.63 + k * 0.026); x.beginPath(); x.moveTo(u, py - 8); x.lineTo(u, py - 8 - H * 0.07 * Math.sin(Math.PI * k / 11) * (k < 6 ? 1 : 0.6)); x.stroke(); }
    // palms on the sand + lifeguard tower (vaporwave hut, not a pier sign)
    const palm = (px, h, lean) => { x.strokeStyle = '#5a3010'; x.lineWidth = 5; x.beginPath(); x.moveTo(px, sy + 14); x.quadraticCurveTo(px + lean * 0.5, sy - h * 0.5, px + lean, sy - h); x.stroke(); x.fillStyle = '#3a6a28'; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.5; x.beginPath(); x.moveTo(px + lean, sy - h); x.quadraticCurveTo(px + lean + Math.cos(a) * 30, sy - h + Math.sin(a) * 30 - 6, px + lean + Math.cos(a) * 46, sy - h + Math.sin(a) * 46 + 18); x.quadraticCurveTo(px + lean + Math.cos(a) * 26, sy - h + Math.sin(a) * 26 + 2, px + lean, sy - h); x.fill(); } };
    palm(W * 0.06, H * 0.26, 14); palm(W * 0.16, H * 0.2, -8); palm(W * 0.95, H * 0.24, -16);
    const lx = W * 0.82, ly = sy + 8; x.fillStyle = '#6a4018'; x.fillRect(lx - 16, ly - 34, 3, 34); x.fillRect(lx + 13, ly - 34, 3, 34); x.fillStyle = '#4fd8ff'; x.fillRect(lx - 20, ly - 52, 40, 20); x.fillStyle = '#ff4fa3'; x.fillRect(lx - 20, ly - 44, 40, 4); x.fillStyle = '#6a4018'; x.beginPath(); x.moveTo(lx - 24, ly - 52); x.lineTo(lx, ly - 62); x.lineTo(lx + 24, ly - 52); x.fill();
  }), 0, 0, W, H);
  drawSettingSun(t);
  // ferris wheel on the pier (turns slowly, lights chase)
  const fx = W * 0.7 * 0.36, fy = hz - H * 0.075, fr = Math.min(W, H) * 0.085, rot = t * 0.25;
  ctx.strokeStyle = '#e2b044'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx - fr * 0.6, hz); ctx.lineTo(fx, fy); ctx.lineTo(fx + fr * 0.6, hz); ctx.stroke();
  ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < 12; k++) { const a = rot + k * Math.PI / 6; ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); } ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 12; k++) { const a = rot + k * Math.PI / 6, on = ((k + Math.floor(t * 4)) % 3) === 0; glowAt(on ? 'rgba(255,90,200,1)' : 'rgba(90,230,255,1)', fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, on ? 7 : 4, on ? 0.9 : 0.5); }
  ctx.globalCompositeOperation = 'source-over';
  for (let k = 0; k < 12; k += 2) { const a = rot + k * Math.PI / 6; ctx.fillStyle = k % 4 ? '#ffb347' : '#ff4fa3'; ctx.fillRect(fx + Math.cos(a) * fr - 3, fy + Math.sin(a) * fr, 6, 5); }
  // the sun's reflection shimmers
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 8; k++) { const y = hz + 6 + k * k * 2, w2 = R * (1.3 - k * 0.12) * (0.75 + 0.25 * Math.sin(t * 2.2 + k * 1.7)); if (w2 <= 0) continue; ctx.fillStyle = 'rgba(255,190,110,' + (0.22 - k * 0.02) + ')'; ctx.fillRect(sx - w2 / 2 + Math.sin(t * 1.3 + k) * 5, y, w2, 1.6); }
  ctx.globalCompositeOperation = 'source-over';
  oceanWaves(t, hz, sy); // v23 simulated ocean
  // rolling surf lines (sunset-tinted)
  ctx.strokeStyle = 'rgba(255,215,195,0.55)'; ctx.lineWidth = 1.5;
  for (let k = 0; k < 5; k++) { const ph = ((t * 0.12 + k / 5) % 1), y = hz + (sy - hz) * (0.15 + 0.85 * ph); ctx.globalAlpha = Math.sin(Math.PI * ph) * 0.8; ctx.beginPath(); for (let px = 0; px <= W; px += 12) ctx.lineTo(px, y + Math.sin(px * 0.05 + t * 2 + k) * 2); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // shore foam
  ctx.fillStyle = 'rgba(255,228,215,0.75)'; ctx.beginPath(); ctx.moveTo(0, sy + 2); for (let px = 0; px <= W; px += 10) ctx.lineTo(px, sy - 2 + Math.sin(px * 0.08 + t * 1.6) * 2.5 + Math.sin(t * 0.8) * 2); ctx.lineTo(W, sy + 6); ctx.lineTo(0, sy + 6); ctx.fill();
  if (g.boss && g.boss.kind === 'surfer') chaseWater(t, hz, true); // v23: you're fleeing out to sea, Sunny surfs after you
  drawBgFigure('surfer', t, dt, 0.25);
  // seagulls
  BG.gulls = BG.gulls || [0, 1, 2, 3].map((i) => ({ x: Math.random() * W, y: rand(0.08, 0.3) * H, v: rand(18, 34) * (i % 2 ? 1 : -1), p: rand(0, 6) }));
  ctx.strokeStyle = '#2a1030'; ctx.lineWidth = 1.6;
  for (const b of BG.gulls) { b.x += b.v * dt; if (b.x > W + 20) b.x = -20; if (b.x < -20) b.x = W + 20; const f = Math.sin(t * 6 + b.p) * 4, yy = b.y + Math.sin(t * 0.7 + b.p) * 6; ctx.beginPath(); ctx.moveTo(b.x - 8, yy - f); ctx.quadraticCurveTo(b.x - 4, yy - 4, b.x, yy); ctx.quadraticCurveTo(b.x + 4, yy - 4, b.x + 8, yy - f); ctx.stroke(); }
  // beach umbrella + ball by the side column
  const ux = cx, uy = sy + (H - sy) * 0.35; ctx.fillStyle = '#5a3a2a'; ctx.fillRect(ux - 1.5, uy - 40, 3, 46);
  for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#ff4fa3'; ctx.beginPath(); ctx.moveTo(ux, uy - 46); ctx.arc(ux, uy - 40, 30, Math.PI + k * Math.PI / 6, Math.PI + (k + 1) * Math.PI / 6); ctx.closePath(); ctx.fill(); }
  if (g.boss && g.boss.kind === 'surfer') chaseStern(t, dt);
}
// ---- 6b. THE BILLABONG (gator boss): outback dusk, red mesa, ghost gums, murky water with lily pads and fireflies
function bgBillabong(t) {
  const dt = bgDt(15, t), hz = H * 0.6, cx = colX();
  ctx.drawImage(lay('billsky', W, H, (x) => {
    x.fillStyle = lgx(x, 0, hz, [[0, '#13284a'], [0.5, '#7a3a5a'], [0.82, '#e8703a'], [1, '#ffc46a']]); x.fillRect(0, 0, W, hz);
    const sx = W * 0.3, R = Math.min(W, H) * 0.11; x.fillStyle = rgx(x, sx, hz - R * 0.4, R * 0.5, R * 3, [[0, 'rgba(255,220,120,0.5)'], [1, 'rgba(255,220,120,0)']]); x.fillRect(0, 0, W, hz);
    x.fillStyle = '#ffdb7a'; x.beginPath(); x.arc(sx, hz - R * 0.35, R, 0, 7); x.fill();
    // red mesa on the horizon
    x.fillStyle = '#8a2a1a'; x.beginPath(); x.moveTo(W * 0.48, hz); x.lineTo(W * 0.53, hz - H * 0.06); x.quadraticCurveTo(W * 0.66, hz - H * 0.075, W * 0.8, hz - H * 0.06); x.lineTo(W * 0.86, hz); x.fill();
    x.fillStyle = '#3a1a2a'; x.fillRect(0, hz - 4, W, 6);
    // water
    x.fillStyle = lgx(x, hz, H, [[0, '#4a5a3a'], [0.4, '#2c4a2a'], [1, '#14281a']]); x.fillRect(0, hz, W, H - hz);
    x.fillStyle = 'rgba(255,200,120,0.25)'; for (let k = 0; k < 12; k++) { const y = hz + 4 + k * k * 1.3, w2 = R * (1.8 - k * 0.1); x.fillRect(sx - w2 / 2, y, w2, 1.5); }
    // ghost gums: pale trunks with drooping dark canopies
    const gum = (px, h, sc) => { x.strokeStyle = '#e8dcc8'; x.lineWidth = 6 * sc; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, hz + 6); x.quadraticCurveTo(px - 8 * sc, hz - h * 0.5, px + 4 * sc, hz - h); x.moveTo(px - 3 * sc, hz - h * 0.55); x.quadraticCurveTo(px - 24 * sc, hz - h * 0.7, px - 30 * sc, hz - h * 0.85); x.moveTo(px + 2 * sc, hz - h * 0.7); x.quadraticCurveTo(px + 22 * sc, hz - h * 0.8, px + 28 * sc, hz - h * 0.95); x.stroke(); x.lineCap = 'butt';
      x.fillStyle = '#1e3a24'; for (const [ox, oy, r] of [[4, -1, 26], [-30, -0.85, 20], [28, -0.95, 22], [-10, -1.05, 18], [16, -1.08, 18]]) { x.beginPath(); x.ellipse(px + ox * sc, hz + h * oy, r * sc, r * 0.6 * sc, 0, 0, 7); x.fill(); } };
    gum(W * 0.08, H * 0.3, 1.1); gum(W * 0.9, H * 0.26, 1); gum(W * 0.38, H * 0.14, 0.6);
    // reeds + lily pads
    x.strokeStyle = '#2a4a1a'; x.lineWidth = 2; for (let i = 0; i < 40; i++) { const px = hash(i * 3.1) * W, h = 10 + hash(i * 5.7) * 26, y0 = hz + 6 + hash(i * 7.3) * 10; x.beginPath(); x.moveTo(px, y0); x.quadraticCurveTo(px + 3, y0 - h * 0.6, px + (hash(i) - 0.5) * 10, y0 - h); x.stroke(); }
    for (let i = 0; i < 9; i++) { const px = hash(i * 9.1) * W, py = hz + H * 0.06 + hash(i * 4.3) * (H - hz) * 0.8, r = 8 + hash(i * 2.2) * 8; x.fillStyle = '#3a7a32'; x.beginPath(); x.ellipse(px, py, r, r * 0.4, 0, 0.3, Math.PI * 2 - 0.1); x.lineTo(px, py); x.fill(); if (i % 3 === 0) { x.fillStyle = '#ff9ad0'; x.beginPath(); x.arc(px + 2, py - 2, 3, 0, 7); x.fill(); } }
  }), 0, 0, W, H);
  // drifting ripples
  ctx.strokeStyle = 'rgba(220,255,200,0.22)'; ctx.lineWidth = 1;
  for (let k = 0; k < 6; k++) { const ph = (t * 0.1 + k / 6) % 1, y = hz + (H - hz) * (0.1 + 0.9 * ph), w2 = W * (0.1 + 0.15 * hash(k)); ctx.globalAlpha = Math.sin(Math.PI * ph); ctx.beginPath(); ctx.ellipse(hash(k * 7) * W, y, w2, 3, 0, 0, 7); ctx.stroke(); }
  ctx.globalAlpha = 1;
  chaseWater(t, hz);
  drawBgFigure('gator', t, dt, 0.27);
  // fireflies
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const px = (hash(i * 3.7) * W + Math.sin(t * 0.4 + i) * 30 + W) % W, py = hz - H * 0.15 + hash(i * 1.9) * H * 0.3 + Math.sin(t * 0.7 + i * 2) * 10, a = Math.max(0, Math.sin(t * 1.5 + i * 1.3)); if (a > 0.1) glowAt('rgba(220,255,120,1)', px, py, 6, a * 0.8); }
  ctx.globalCompositeOperation = 'source-over';
  // a little croc snout + eyes cruising past the side column now and then
  const cz = (t * 0.06) % 1, ex2 = cx - 60 + cz * 120, ey2 = hz + (H - hz) * 0.55; ctx.fillStyle = '#2a5a2a'; ctx.beginPath(); ctx.ellipse(ex2, ey2, 16, 4, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.arc(ex2 - 4, ey2 - 4, 1.6, 0, 7); ctx.arc(ex2 + 4, ey2 - 4, 1.6, 0, 7); ctx.fill();
  chaseStern(t, dt);
}
// GAZZA'S CHASE (v21): you're fleeing down the billabong in a little tinny; the camera looks back over the stern.
// Water, lily pads and reeds stream away toward the horizon, Gazza swims after you and lunges to chew bits off the
// boat (purely cosmetic). Each quarter he bites something hard (anchor, outboard, cleat) and a tooth snaps off with a
// clank; the last bite costs him the lot and he gives up, toothless, and sinks away. Hazards keep their fixed pace.
const LUNGE = { chomp: 0.62, dur: 1.35 }, GATOR_GONE = { start: 3.6, fade: 1.4 }, STERN_Y = 0.8, TOOTH_ORDER = [2, 5, 0, 7, 3, 6, 1, 4];
const STERN_HARD = [{ x: 0.22, what: 'anchor' }, { x: 0.5, what: 'motor' }, { x: 0.78, what: 'cleat' }];
function lungeEnv(p) { if (p < 0 || p > LUNGE.dur) return 0; const k = p < LUNGE.chomp ? p / LUNGE.chomp : 1 - (p - LUNGE.chomp) / (LUNGE.dur - LUNGE.chomp); return k * k * (3 - 2 * k); }
function gatorLunge(b, o) {
  o = o || {}; sfx.stalk(); b.lunge = { t0: g.time, hard: !!o.hard, q: o.q || 0, fin: !!o.fin, x: o.x != null ? o.x : rand(0.3, 0.7), done: false, what: o.what || 'boat' }; b.lunges = (b.lunges || 0) + 1;
}
function gatorChase(dt) {
  const b = g.boss; if (!b || b.kind !== 'gator') return; const Lg = b.lunge, c = L.cell;
  b.bites = b.bites || []; b.dents = b.dents || []; b.teeth = b.teeth || 0;
  if (Lg && !Lg.done && g.time - Lg.t0 >= LUNGE.chomp) {
    Lg.done = true; b.chomps = (b.chomps || 0) + 1; const px = Lg.x * W, py = H * STERN_Y;
    if (Lg.hard) {
      sfx.clank(Lg.fin ? 1.2 : 1); b.clanks = (b.clanks || 0) + 1; b.dents.push(Lg.x); b.hit = 0.9;
      const lose = Lg.fin ? 8 - b.teeth : 1; b.teeth += lose; for (let i = 0; i < lose; i++) BG.teethFly = (BG.teethFly || []).concat([{ x: px + rand(-c, c), y: py - c * 0.6, vx: rand(-1, 1) * c * 6 + (i - lose / 2) * c, vy: -c * rand(14, 20), r: 0, vr: rand(-14, 14), t: 0 }]);
      for (let i = 0; i < 14; i++) part(px, py - c * 0.3, rand(-1, 1) * c * 8, -rand(2, 9) * c, 0.4, c * 0.12, '#fff3a0', c * 22);
      shake(0.3, Lg.fin ? 11 : 7); vib(40);
    } else {
      sfx.chomp(1); if ((b.chomps || 0) % 3 === 2) BG.boot = { x: px, y: py - c, vx: rand(-1, 1) * c * 4, vy: -c * 16, r: 0, t: 0 }; b.bites.push({ x: Lg.x, r: rand(0.035, 0.05), s: Math.random() }); if (b.bites.length > 16) b.bites.shift(); BG.sternKey = null;
      for (let i = 0; i < 16; i++) part(px + rand(-1, 1) * c, py, rand(-1, 1) * c * 7, -rand(3, 11) * c, rand(0.6, 1.1), c * rand(0.08, 0.2), ['#8a5a2a', '#c08a4a', '#e0b070'][i % 3], c * 26);
      shake(0.14, 3);
    }
  }
  const busy = Lg && g.time - Lg.t0 < LUNGE.dur + 0.6;
  if (b.hp > 0 && state === 'play' && !busy && g.time >= (b.nextLunge || b.start + 6) && !(b.talk && g.time - b.talk.t0 < b.talk.dur) && b.ouch <= 0) { gatorLunge(b); b.nextLunge = g.time + rand(5, 7); }
}
// v23 OCEAN: a simulated sea for the pier. Height = a sum of four directional wave trains (different wavelengths,
// speeds and headings; Gerstner-style sharpened crests), modulated by slow swell sets that build and break. Drawn as
// ~22 perspective rows from the horizon down (distant rows thin, small and dense), each band shaded by depth, crest
// highlights catching the sunset where the slope faces the sun, and foam where the set is breaking. ~70 draw calls.
const OCEAN_TRAINS = [[1.0, 0.0, 0.9, 1.0], [0.62, 0.35, 1.25, 0.6], [1.7, -0.5, 0.7, 0.45], [2.9, 0.2, 0.5, 0.25]]; // [k, heading, speed, amp]
function oceanH(x, zz, t) {
  let h = 0; for (const [k, hd, sp, a] of OCEAN_TRAINS) { const ph = k * (x * Math.cos(hd) + zz * Math.sin(hd) * 3 + zz) - sp * t * 2.2; const sn = Math.sin(ph); h += a * (sn - 0.35 * Math.cos(2 * ph)); } // sharpened crests
  return h;
}
function oceanPaint(ctx, t, hz, y1) {
  const N = 14, M = 22, rows = []; BG.oceanRows = N;
  for (let i = 0; i <= N; i++) { const z = i / N, y = hz + (y1 - hz) * Math.pow(z, 1.7), zz = 1 / (0.06 + z), A = 1 + 13 * z * z, set = 0.65 + 0.35 * Math.sin(t * 0.35 - zz * 0.22), fx = 0.012 / (0.18 + z), pts = [];
    for (let j = 0; j <= M; j++) { const x = (j / M) * W; pts.push([x, y - oceanH(x * fx * 6, zz, t) * A * set]); } rows.push({ y, z, A, set, pts }); }
  ctx.save();
  for (let i = 1; i <= N; i++) { const r0 = rows[i - 1], r1 = rows[i], z = r1.z;
    const cA = [255 - 28 * z, 188 - 96 * z, 64 + 56 * z].map(Math.round); ctx.fillStyle = `rgba(${cA[0]},${cA[1]},${cA[2]},${0.55 + 0.35 * z})`; // depth shading: gold far, warm rose near
    ctx.beginPath(); ctx.moveTo(r0.pts[0][0], r0.pts[0][1]); for (const q of r0.pts) ctx.lineTo(q[0], q[1]); for (let j = r1.pts.length - 1; j >= 0; j--) ctx.lineTo(r1.pts[j][0], r1.pts[j][1]); ctx.fill();
    // crest highlights where the slope faces the low sun
    ctx.strokeStyle = `rgba(255,${214 + Math.round(30 * (1 - z))},${70 + Math.round(40 * (1 - z))},${0.35 + 0.5 * (1 - z)})`; ctx.lineWidth = 0.6 + 1.6 * z; ctx.beginPath();
    for (let j = 1; j < r1.pts.length; j++) { const a = r1.pts[j - 1], b = r1.pts[j]; if (b[1] - a[1] < -0.35 * r1.A * 0.2) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } } ctx.stroke();
    // foam on breaking crests (more when the swell set peaks)
    ctx.fillStyle = `rgba(255,236,228,${0.35 + 0.45 * z})`; ctx.beginPath(); const thr = r1.y - r1.A * (1.25 - (r1.set - 0.65) * 1.6);
    for (let j = 0; j < r1.pts.length; j++) { const q = r1.pts[j]; if (q[1] < thr) { const rr2 = 0.8 + 2.4 * z; ctx.rect(q[0] - rr2 * 2, q[1] - rr2 * 0.5, rr2 * 4, rr2); } } ctx.fill(); }
  ctx.restore();
}
function oceanWaves(t, hz, y1) { // rendered at half resolution, refreshed ~24x a second (phones)
  const k = 0.4, h2 = Math.ceil((y1 - hz + 20) * k) + 2; let O = BG.ocean; if (!O || O.width !== Math.ceil(W * k) || O.height !== h2) { O = BG.ocean = document.createElement('canvas'); O.width = Math.ceil(W * k); O.height = h2; O.t = -1; O.x = O.getContext('2d'); }
  if (t - O.t >= 1 / 20 || t < O.t) { O.t = t; O.x.setTransform(1, 0, 0, 1, 0, 0); O.x.clearRect(0, 0, O.width, O.height); O.x.setTransform(k, 0, 0, k, 0, -(hz - 10) * k); oceanPaint(O.x, t, hz, y1); }
  ctx.drawImage(O, 0, hz - 10, W, O.height / k);
}
function chaseWater(t, hz, ocean) { // streaming water streaks, lily pads and reeds -> motion away from the camera
  const sp = 0.32; ctx.save();
  for (let i = 0; i < (ocean ? 12 : 26); i++) { const ph = (t * sp + hash(i * 2.3)) % 1, d = 1 - ph, y = hz + (H - hz) * d * d, sc = 0.15 + d * d * 1.2, x = W / 2 + (hash(i * 5.1) - 0.5) * W * 1.6 * sc;
    ctx.globalAlpha = Math.min(1, ph * 4) * 0.35; ctx.fillStyle = ocean ? '#ffe0d8' : '#dff8c8'; ctx.fillRect(x - 18 * sc, y, 36 * sc, Math.max(1, 2 * sc)); }
  if (!ocean) for (let i = 0; i < 7; i++) { const ph = (t * sp * 0.8 + hash(i * 7.7)) % 1, d = 1 - ph, y = hz + (H - hz) * d * d, sc = 0.12 + d * d * 1.3, side = i % 2 ? 1 : -1, x = W / 2 + side * (0.18 + hash(i * 3.3) * 0.35) * W * 1.4 * sc + side * W * 0.05;
    ctx.globalAlpha = Math.min(1, ph * 5); ctx.fillStyle = '#3a7a32'; ctx.beginPath(); ctx.ellipse(x, y, 14 * sc, 5.5 * sc, 0, 0.3, Math.PI * 2 - 0.1); ctx.lineTo(x, y); ctx.fill();
    if (i % 3 === 0) { ctx.fillStyle = '#ffb3d0'; ctx.beginPath(); ctx.arc(x + 3 * sc, y - 2 * sc, 3 * sc, 0, 7); ctx.fill(); } }
  if (!ocean) for (let i = 0; i < 12; i++) { const ph = (t * sp * 1.1 + hash(i * 4.9)) % 1, d = 1 - ph, y = hz + (H - hz) * 0.5 * d * d + 4, side = i % 2 ? 1 : -1, x = W / 2 + side * (W * 0.45 + d * d * W * 0.5), h = (8 + hash(i) * 10) * (0.3 + d * 2.2);
    ctx.globalAlpha = Math.min(1, ph * 4) * 0.9; ctx.strokeStyle = '#1e3a18'; ctx.lineWidth = 1 + d * 2; for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(x + j * 3 * (0.4 + d), y); ctx.quadraticCurveTo(x + j * 4 * (0.4 + d), y - h * 0.6, x + j * 6 * (0.4 + d), y - h); ctx.stroke(); } }
  // wake: two foam lines from the stern spreading behind the boat
  ctx.globalAlpha = 0.45; ctx.strokeStyle = '#eaffdf'; ctx.lineWidth = 2; ctx.setLineDash([10, 9]); ctx.lineDashOffset = -t * 60;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(W / 2 + sd * W * 0.2, H * STERN_Y + 6); ctx.quadraticCurveTo(W / 2 + sd * W * 0.12, hz + (H - hz) * 0.4, W / 2 + sd * W * 0.03, hz + 4); ctx.stroke(); }
  ctx.setLineDash([]); ctx.restore();
}
function chaseStern(t, dt) { // the back of your boat, bitten up; anchor, outboard and a cleat; flying teeth on top
  const b = g.boss && g.boss.kind === 'gator' ? g.boss : null; if (!b && !(g.boss && g.boss.kind === 'surfer') && !(BG.teethFly && BG.teethFly.length)) return;
  const bites = b ? b.bites || [] : [], dents = b ? b.dents || [] : [], top = H * STERN_Y, bob = Math.sin(t * 2.4) * H * 0.004, key = W + 'x' + H + ':' + bites.length + ':' + dents.length + ':' + (bites.length ? bites[bites.length - 1].x : 0);
  let S = BG.sternCv; if (!S || BG.sternKey !== key) {
    S = BG.sternCv = BG.sternCv || document.createElement('canvas'); S.width = Math.ceil(W); S.height = Math.ceil(H - top + H * 0.1); BG.sternKey = key; const x = S.getContext('2d'), y0 = H * 0.1, hh = S.height - y0; x.clearRect(0, 0, S.width, S.height);
    x.fillStyle = lgx(x, y0, S.height, [[0, '#9a6a34'], [0.5, '#6e4220'], [1, '#432612']]); x.beginPath(); x.moveTo(W * 0.02, y0); x.lineTo(W * 0.98, y0); x.lineTo(W * 0.9, S.height); x.lineTo(W * 0.1, S.height); x.fill();
    x.strokeStyle = 'rgba(40,20,8,0.45)'; x.lineWidth = 2; for (let k = 1; k < 5; k++) { const yy = y0 + hh * k / 5; x.beginPath(); x.moveTo(W * (0.02 + 0.08 * k / 5), yy); x.lineTo(W * (0.98 - 0.08 * k / 5), yy); x.stroke(); }
    x.fillStyle = '#c99050'; x.fillRect(W * 0.02, y0, W * 0.96, hh * 0.12); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(W * 0.02, y0, W * 0.96, 2);
    x.fillStyle = '#ffd23d'; x.font = 'bold ' + Math.round(hh * 0.16) + 'px sans-serif'; x.textAlign = 'center'; x.fillText('BONANZA II', W * 0.5, y0 + hh * 0.55);
    // bite chunks: jagged scallops cut out of the gunwale, with pale splintered edges
    for (const bt of bites) { const bx = bt.x * W, r = bt.r * W; x.globalCompositeOperation = 'destination-out'; x.beginPath(); for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10, rr2 = r * (k % 2 ? 0.78 : 1); x.lineTo(bx + Math.cos(a) * rr2, y0 + Math.sin(a) * rr2); } x.fill(); x.globalCompositeOperation = 'source-over';
      x.strokeStyle = '#ecc488'; x.lineWidth = 2; x.beginPath(); for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10, rr2 = r * (k % 2 ? 0.78 : 1) + 1.5; x.lineTo(bx + Math.cos(a) * rr2, y0 + Math.sin(a) * rr2); } x.stroke(); }
    // anchor hanging over the transom
    const ax = W * 0.22; x.strokeStyle = '#59606a'; x.lineWidth = Math.max(3, W * 0.008); x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, y0 - hh * 0.25); x.lineTo(ax, y0 + hh * 0.6); x.moveTo(ax - hh * 0.25, y0 + hh * 0.45); x.quadraticCurveTo(ax, y0 + hh * 0.75, ax + hh * 0.25, y0 + hh * 0.45); x.moveTo(ax - hh * 0.12, y0 + hh * 0.05); x.lineTo(ax + hh * 0.12, y0 + hh * 0.05); x.stroke();
    x.beginPath(); x.arc(ax, y0 - hh * 0.3, hh * 0.06, 0, 7); x.stroke();
    // outboard motor
    const mx = W * 0.5, mw = Math.max(W * 0.16, hh * 0.7), mh = hh * 0.55; x.fillStyle = '#3a3f48'; x.fillRect(mx - mw * 0.1, y0 - hh * 0.02, mw * 0.2, hh);
    x.fillStyle = lgx(x, y0 - mh, y0, [[0, '#c5ccd6'], [1, '#5a626e']]); x.beginPath(); x.moveTo(mx - mw / 2, y0); x.lineTo(mx - mw / 2, y0 - mh * 0.6); x.quadraticCurveTo(mx - mw / 2, y0 - mh, mx - mw * 0.2, y0 - mh); x.lineTo(mx + mw * 0.3, y0 - mh); x.quadraticCurveTo(mx + mw / 2, y0 - mh, mx + mw / 2, y0 - mh * 0.5); x.lineTo(mx + mw / 2, y0); x.fill();
    x.fillStyle = '#ff4fa3'; x.fillRect(mx - mw / 2, y0 - mh * 0.45, mw, mh * 0.12);
    // cleat
    const cx2 = W * 0.78; x.fillStyle = '#9aa2ac'; x.fillRect(cx2 - hh * 0.04, y0 - hh * 0.08, hh * 0.08, hh * 0.08); x.beginPath(); x.ellipse(cx2, y0 - hh * 0.1, hh * 0.2, hh * 0.05, 0, 0, 7); x.fill();
    // tooth dents (where he bit metal)
    for (const dx of dents) { x.fillStyle = 'rgba(30,30,40,0.6)'; for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(dx * W + (k - 1) * hh * 0.07, y0 - (Math.abs(dx - 0.5) < 0.1 ? mh * 0.7 : hh * 0.06), hh * 0.025, hh * 0.04, 0, 0, 7); x.fill(); } }
  }
  ctx.drawImage(S, 0, top - H * 0.1 + bob + Math.min(H * 0.035, bites.length * H * 0.004)); // v22: she sits lower as she loses chunks
  const bt = BG.boot; if (bt && bt.t < 2.2) { bt.t += dt; bt.vy += L.cell * 40 * dt; bt.x += bt.vx * dt; bt.y += bt.vy * dt; bt.r += dt * 9; const z = L.cell * 0.5; ctx.save(); ctx.translate(bt.x, bt.y); ctx.rotate(bt.r); ctx.fillStyle = '#5a3a20'; ctx.fillRect(-z * 0.3, -z, z * 0.6, z * 1.2); ctx.fillRect(-z * 0.3, z * 0.1, z * 1.1, z * 0.5); ctx.fillStyle = '#2a1a10'; ctx.fillRect(-z * 0.35, z * 0.55, z * 1.2, z * 0.12); ctx.restore(); }
  // flying teeth
  const TF = BG.teethFly || []; for (const f of TF) { f.t += dt; f.vy += L.cell * 40 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt;
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); const z = L.cell * 0.32; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-z * 0.5, -z * 0.5); ctx.lineTo(z * 0.5, -z * 0.5); ctx.lineTo(0, z); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  BG.teethFly = TF.filter((f) => f.t < 2.5 && f.y < H + 40);
}
// MAW (v42): a shark's jaws on a huge tentacle, with more tentacles waving. Neon purple and pink, over the sunken city.
function paintMaw(X, t, F, s, cx, cy, full, look) {
  const wave = RM() ? 0 : t, jaw = Math.max(0, Math.min(1, F.jaw || 0)), fade = F.gone || 0;
  const dim = look && look.a != null ? look.a : 1, close = look && look.close || 0;
  X.save(); X.globalAlpha = (1 - fade) * (full ? 0.94 : 1) * dim;
  X.translate(cx + (F.hit > 0 ? Math.sin(t * 46) * s * 0.05 : 0), cy + (F.dead ? Math.min(1.2, Math.max(0, F.dw) * 0.35) * s : 0));
  if (full && close > 0.45) { X.save(); X.globalCompositeOperation = 'lighter'; X.fillStyle = 'rgba(255,150,230,' + (0.14 * close) + ')'; X.beginPath(); X.arc(0, s * 0.2, s * 2.4, 0, 7); X.fill(); X.restore(); }
  const n = full ? 6 : 3, reach = full ? 3.5 : 1.45;
  for (let i = 0; i < n; i++) {
    const side = (i - (n - 1) / 2), sway = Math.sin(wave * 1.25 + i * 1.35) * s * 0.42;
    X.strokeStyle = i % 2 ? '#ff4fd8' : '#b06bff'; X.lineWidth = Math.max(2, s * (0.2 - i * 0.018)); X.lineCap = 'round';
    X.beginPath(); X.moveTo(side * s * 0.12, s * 0.25);
    X.bezierCurveTo(side * s * 0.7 + sway, s * reach * 0.4, side * s * 1.15 - sway, s * reach * 0.72, side * s * 1.25 + sway * 0.4, s * reach);
    X.stroke();
    X.fillStyle = '#7cf7ff';
    for (let k = 1; k <= 3; k++) { const u = k / 4; X.beginPath(); X.arc(side * s * (0.2 + u) + sway * u, s * (0.25 + u * (reach - 0.3)), s * 0.045, 0, 7); X.fill(); }
  }
  X.fillStyle = '#4a1d78'; X.beginPath();
  X.moveTo(-s * 0.5, s * 0.1); X.bezierCurveTo(-s * 0.72, s * reach * 0.45, -s * 0.28, s * reach * 0.8, 0, s * reach);
  X.bezierCurveTo(s * 0.28, s * reach * 0.8, s * 0.72, s * reach * 0.45, s * 0.5, s * 0.1); X.closePath(); X.fill();
  X.strokeStyle = '#ff4fd8'; X.lineWidth = Math.max(1.5, s * 0.04); X.stroke();
  X.fillStyle = '#7cf7ff';
  for (let k = 0; k < (full ? 5 : 2); k++) { X.beginPath(); X.ellipse(-s * 0.16 + (k % 2) * s * 0.3, s * (0.45 + k * 0.38), s * 0.07, s * 0.11, 0, 0, 7); X.fill(); }
  X.fillStyle = F.hit > 0.25 ? '#e6d4ff' : (close > 0.55 ? '#8654c8' : '#6d3aa6');
  X.beginPath(); X.moveTo(0, -s * 0.95); X.quadraticCurveTo(s * 0.9, -s * 0.12, s * 0.52, s * 0.32); X.quadraticCurveTo(0, s * 0.55, -s * 0.52, s * 0.32); X.quadraticCurveTo(-s * 0.9, -s * 0.12, 0, -s * 0.95); X.fill();
  X.strokeStyle = '#ff9ad5'; X.lineWidth = Math.max(1.5, s * 0.045); X.stroke();
  X.fillStyle = '#061018'; X.beginPath(); X.ellipse(-s * 0.28, -s * 0.16, s * 0.15, s * 0.09, -0.35, 0, 7); X.ellipse(s * 0.28, -s * 0.16, s * 0.15, s * 0.09, 0.35, 0, 7); X.fill();
  X.fillStyle = '#7cf7ff'; X.beginPath(); X.arc(-s * 0.26, -s * 0.16, s * 0.045, 0, 7); X.arc(s * 0.3, -s * 0.16, s * 0.045, 0, 7); X.fill();
  const open = s * (0.07 + jaw * 0.5);
  X.fillStyle = '#240818'; X.beginPath(); X.ellipse(0, s * 0.06, s * 0.4, Math.max(s * 0.05, open), 0, 0, 7); X.fill();
  X.fillStyle = '#fff6e8';
  for (let i = 0; i < 7; i++) {
    const tx = -s * 0.32 + i * s * 0.1;
    X.beginPath(); X.moveTo(tx, s * 0.02); X.lineTo(tx + s * 0.045, s * 0.02 + open * 0.85); X.lineTo(tx + s * 0.09, s * 0.02); X.fill();
    X.beginPath(); X.moveTo(tx + s * 0.02, s * 0.05 + open); X.lineTo(tx + s * 0.06, s * 0.05 + open * 0.2); X.lineTo(tx + s * 0.1, s * 0.05 + open); X.fill();
  }
  X.restore();
}
// board overlays for the mid-boss hazards
function drawMiniFX(bx, by, c, bw) {
  if (g.wave) { // surf wave, or Maw's tentacle, sweeps across the lower board
    const w = g.wave, k = Math.min(1, w.t / 1.1), bh = c * VIS, front = w.dir > 0 ? bx - bw * 0.3 + k * bw * 1.6 : bx + bw * 1.3 - k * bw * 1.6, y0 = by + bh - c * 3.2;
    if (w.ink) {
      ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip(); ctx.globalAlpha = Math.sin(Math.PI * k) * 0.85;
      ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = c * 0.45; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(front - w.dir * bw * 0.55, by + bh); ctx.quadraticCurveTo(front - w.dir * c * 2, y0, front, y0 - c * 0.2); ctx.stroke();
      ctx.fillStyle = '#7cf7ff'; ctx.beginPath(); ctx.arc(front, y0 - c * 0.2, c * 0.22, 0, 7); ctx.fill(); ctx.restore();
    } else {
    ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip(); ctx.globalAlpha = Math.sin(Math.PI * k) * 0.55;
    ctx.fillStyle = '#5ee7ff'; ctx.beginPath(); ctx.moveTo(front - w.dir * bw * 0.6, by + bh); ctx.lineTo(front - w.dir * bw * 0.6, y0 + c); ctx.quadraticCurveTo(front - w.dir * c, y0 - c * 0.4, front, y0 + c * 0.4); ctx.quadraticCurveTo(front + w.dir * c * 0.4, y0 + c * 1.4, front, by + bh); ctx.fill();
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(front - w.dir * i * c * 0.5, y0 + c * 0.3 + Math.sin(i * 1.7) * c * 0.2, c * 0.22, 0, 7); ctx.fill(); }
    ctx.restore(); }
  }
  if (g.murk) { // murky billabong water over the bottom rows (see-through: blocks stay readable)
    const m = g.murk, k = Math.max(0, Math.min(1, m.t / 0.6, (m.dur - m.t) / 0.6)), bh = c * VIS, y0 = by + bh - c * 4;
    ctx.save(); ctx.globalAlpha = 0.42 * k; ctx.fillStyle = '#3a5a2a'; ctx.beginPath(); ctx.moveTo(bx, by + bh); for (let i = 0; i <= 10; i++) ctx.lineTo(bx + bw * i / 10, y0 + Math.sin(T * 2 + i) * c * 0.15); ctx.lineTo(bx + bw, by + bh); ctx.fill();
    ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = 'rgba(200,255,160,0.6)'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(bx + bw * (0.25 + i * 0.25), y0 + c * (1.2 + i * 0.7), c * (0.5 + (T * 0.6 + i * 0.3) % 1), c * 0.12, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
}
function drawBeachBall(x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const cols = ['#ff4fa3', '#ffffff', '#3d8bff', '#ffffff', '#ffd23f', '#ffffff'];
  for (let k = 0; k < 6; k++) { ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, k * Math.PI / 3, (k + 1) * Math.PI / 3); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.restore();
}

const SOL_LEN = { a1: 5.85, a2: 4.79, a3: 3.17, a4: 4.01, a5: 3.77, a6: 5.49, a7: 4.39, a8: 5.01, a9: 6.49, a10: 5.39, a11: 3.23, a12: 4.55, a13: 3.39, a14: 5.25, a15: 5.39, a16: 3.47, a17: 5.31, a18: 4.97 };
const SOL_AV = 37;
const SOL = { raw: {}, buf: {}, jaw: {}, pend: {}, src: null, warm: false, mp3: {} };
function solWarm() { voxWarm('sol'); }
function solFetch(key) {
  if (SOL.buf[key] || SOL.pend[key] || SOL.raw[key]) return SOL.pend[key] || Promise.resolve(SOL.buf[key] || null);
  const grab = (ext) => fetch('voice/sol/' + key + '.' + ext + '?v=' + SOL_AV).then((r) => { if (!r.ok) throw new Error(ext); return r.arrayBuffer(); });
  SOL.pend[key] = grab('ogg').catch(() => grab('mp3')).then((ab) => { SOL.raw[key] = ab; delete SOL.pend[key]; solDecode(key); return ab; }).catch(() => { delete SOL.pend[key]; return null; });
  return SOL.pend[key];
}
function solDecode(key) {
  if (SOL.buf[key] || !A.ctx || !SOL.raw[key] || SOL.decoding === key) return;
  SOL.decoding = key;
  A.ctx.decodeAudioData(SOL.raw[key].slice(0), (b) => { SOL.buf[key] = b; SOL.jaw[key] = solEnv(b); SOL.decoding = null; }, () => {
    SOL.decoding = null;
    if (SOL.mp3[key]) return; SOL.mp3[key] = 1;
    fetch('voice/sol/' + key + '.mp3?v=' + SOL_AV).then((r) => r.ok ? r.arrayBuffer() : Promise.reject()).then((ab) => { SOL.raw[key] = ab; solDecode(key); }).catch(() => {});
  });
}
function solPump() { if (!A.ctx) return; for (const k of SOL_ORDER) if (SOL.raw[k] && !SOL.buf[k]) solDecode(k); }
function solEnv(b) {
  const d = b.getChannelData(0), n = 64, hop = Math.max(1, (d.length / n) | 0), env = new Float32Array(n);
  let m = 0.0001;
  for (let i = 0; i < n; i++) {
    let ss = 0; const a0 = i * hop, z = Math.min(d.length, a0 + hop);
    for (let k = a0; k < z; k += 2) ss += d[k] * d[k];
    env[i] = Math.sqrt(ss / Math.max(1, (z - a0) / 2)); if (env[i] > m) m = env[i];
  }
  for (let i = 0; i < n; i++) env[i] = Math.min(1, env[i] / m);
  return env;
}
function solPlay() { voxWarm('sol'); return voxPlay('sol', 'chuckle') ? voxDur('sol', 'chuckle') : 0; }
function solDur(key) { const b = SOL.buf[key]; return (b ? b.duration : (SOL_LEN[key] || 4.2)) + 0.35; }
const VOX_AV = 60;
const VOX_LEN = {
  surfer: { laugh: 0.7, grunt: 0.5 },
  gator: { snarl: 0.86, grunt: 0.74, growl: 1.12 },
  maw: { growl: 1.93, snarl: 0.84 },
  vamp: { hiss: 1.2, growl: 1.87, chuckle: 1.48, shriek: 1.12, laugh: 2.36 },
  sol: { chuckle: 0.56 },
};
const VOX_KEYS = {};
for (const k in VOX_LEN) VOX_KEYS[k] = Object.keys(VOX_LEN[k]);
const VOX = { raw: {}, buf: {}, jaw: {}, pend: {}, src: null, gain: null, id: '', soon: null, warm: {} };
// v42: Maw's voice is a growl, not speech. Sines and one quiet triangle, cut off at 520 Hz, so there is no hiss.
const GROWL = {
  intro: { dur: 1.7, f0: 62, f1: 40, amp: 0.46, trem: 8 },
  rumble: { dur: 1.15, f0: 48, f1: 34, amp: 0.4, trem: 6 },
  snarl: { dur: 0.85, f0: 72, f1: 108, amp: 0.44, trem: 13 },
  deep: { dur: 1.35, f0: 42, f1: 30, amp: 0.42, trem: 5 },
  ouch1: { dur: 0.8, f0: 88, f1: 48, amp: 0.46, trem: 15 },
  ouch2: { dur: 0.95, f0: 78, f1: 40, amp: 0.48, trem: 12 },
  ouch3: { dur: 1.15, f0: 96, f1: 36, amp: 0.5, trem: 10 },
  attack: { dur: 0.65, f0: 58, f1: 84, amp: 0.48, trem: 16 },
  hit: { dur: 0.42, f0: 70, f1: 44, amp: 0.36, trem: 18 },
  defeat: { dur: 2.3, f0: 52, f1: 28, amp: 0.42, trem: 5 },
  roar: { dur: 1.25, f0: 78, f1: 40, amp: 0.3, trem: 6 },
  hurt: { dur: 0.5, f0: 104, f1: 52, amp: 0.28, trem: 16 },
};
// v43: a short weld crackle. A few sine ticks through a bandpass, no noise bed, kept quiet.
function weldCrackle(c, t, dest) {
  const bus = c.createGain(); bus.gain.value = 0.045; bus.connect(dest);
  const tick = (when, f, dur, amp) => {
    const o = c.createOscillator(), bp = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, when); o.frequency.exponentialRampToValueAtTime(Math.max(90, f * 0.62), when + dur);
    bp.type = 'bandpass'; bp.frequency.value = Math.max(280, Math.min(1100, f)); bp.Q.value = 3.2;
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(amp, when + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(bp); bp.connect(g); g.connect(bus); o.start(when); o.stop(when + dur + 0.02);
  };
  tick(t, 210, 0.09, 0.35);
  for (let i = 0; i < 4; i++) tick(t + 0.03 + i * 0.055, 480 + ((i * 97) % 220), 0.028 + (i % 2) * 0.012, 0.42);
}
function mawGrowl(c, t, dest, key) {
  const G = GROWL[key] || GROWL.rumble, end = t + G.dur;
  const lp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.6;
  lfo.frequency.value = G.trem; lg.gain.value = G.amp * 0.18;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(G.amp, t + 0.05);
  g.gain.exponentialRampToValueAtTime(G.amp * 0.7, t + G.dur * 0.55);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  lfo.connect(lg); lg.connect(g.gain); lp.connect(g); g.connect(dest);
  const voice = (type, mul, amp, fMul) => {
    const o = c.createOscillator(), gn = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(24, G.f0 * fMul), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(22, G.f1 * fMul), end);
    gn.gain.value = amp; o.connect(gn); gn.connect(lp); o.start(t); o.stop(end + 0.05);
  };
  voice('sine', 1, 1, 1);
  voice('triangle', 1, 0.28, 2);
  voice('sine', 1, 0.2, 3.4);
  lfo.start(t); lfo.stop(end + 0.05);
}
// v44: movement and hits around the growls. Sines only, quiet, lowpassed, no noise.
function mawGlide(c, t, dest) {
  const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.85);
  lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 0.6;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.16); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
  o.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o.stop(t + 1);
  for (let i = 0; i < 3; i++) {
    const b = c.createOscillator(), gb = c.createGain(), when = t + 0.22 + i * 0.16;
    b.type = 'sine'; b.frequency.setValueAtTime(88 + i * 16, when); b.frequency.exponentialRampToValueAtTime(54, when + 0.22);
    gb.gain.setValueAtTime(0.0001, when); gb.gain.exponentialRampToValueAtTime(0.05, when + 0.03); gb.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
    b.connect(gb); gb.connect(dest); b.start(when); b.stop(when + 0.28);
  }
}
function mawSlap(c, t, dest) {
  const o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sine'; o2.type = 'triangle';
  o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
  o2.frequency.setValueAtTime(170, t); o2.frequency.exponentialRampToValueAtTime(64, t + 0.16);
  lp.type = 'lowpass'; lp.frequency.value = 340;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o2.start(t); o.stop(t + 0.3); o2.stop(t + 0.3);
}
function mawBubbles(c, t, dest) {
  for (let i = 0; i < 6; i++) {
    const b = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(), when = t + i * 0.16;
    b.type = 'sine'; const f = 64 + (i % 3) * 18;
    b.frequency.setValueAtTime(f, when); b.frequency.exponentialRampToValueAtTime(Math.max(34, f * 0.55), when + 0.26);
    lp.type = 'lowpass'; lp.frequency.value = 260;
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(0.08 - i * 0.008, when + 0.025); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.3);
    b.connect(lp); lp.connect(g); g.connect(dest); b.start(when); b.stop(when + 0.34);
  }
}
function voxDur(kind, key) {
  if (kind === 'maw') return (GROWL[key] && GROWL[key].dur) || 1.1;
  const b = VOX.buf[kind + '/' + key];
  if (b) return b.duration;
  const table = VOX_LEN[kind];
  if (table && table[key]) return table[key];
  if (kind === 'vamp' && LAUGHS[key]) return LAUGHS[key].dur;
  const spec = bossLineSpec(kind, key);
  return spec ? spec.dur : 1.2;
}
function voxWarm(kind) {
  if (!VOX_KEYS[kind] || VOX.warm[kind]) return;
  VOX.warm[kind] = 1;
  for (const k of VOX_KEYS[kind]) voxFetch(kind, k);
}
function voxFetch(kind, key) {
  const id = kind + '/' + key;
  if (VOX.buf[id] || VOX.pend[id] || VOX.raw[id]) return;
  const grab = (ext) => fetch('voice/' + id + '.' + ext + '?v=' + VOX_AV).then((r) => { if (!r.ok) throw new Error(ext); return r.arrayBuffer(); });
  VOX.pend[id] = grab('ogg').catch(() => grab('mp3')).then((ab) => { VOX.raw[id] = ab; delete VOX.pend[id]; voxDecode(id); }).catch(() => { delete VOX.pend[id]; });
}
function voxDecode(id) {
  if (VOX.buf[id] || !A.ctx || !VOX.raw[id] || VOX.decoding === id) return;
  VOX.decoding = id;
  A.ctx.decodeAudioData(VOX.raw[id].slice(0), (b) => { VOX.buf[id] = b; VOX.jaw[id] = solEnv(b); VOX.decoding = null; }, () => {
    VOX.decoding = null;
    if (VOX.mp3 && VOX.mp3[id]) return;
    VOX.mp3 = VOX.mp3 || {}; VOX.mp3[id] = 1;
    fetch('voice/' + id + '.mp3?v=' + VOX_AV).then((r) => r.ok ? r.arrayBuffer() : Promise.reject()).then((ab) => { VOX.raw[id] = ab; voxDecode(id); }).catch(() => {});
  });
}
function voxJaw(kind, key, age) {
  const id = kind + '/' + key, env = VOX.jaw[id], buf = VOX.buf[id];
  if (!env || !buf || age < 0 || age > buf.duration) return -1;
  return env[Math.min(env.length - 1, (age / buf.duration * env.length) | 0)];
}
function voxPlay(kind, key, delay) {
  const id = kind + '/' + key;
  if (!aok()) { VOX.soon = { kind, key, at: (g.time || 0) + (delay || 0) }; return 0; }
  if (!VOX.buf[id]) { voxFetch(kind, key); VOX.soon = { kind, key, at: (g.time || 0) + (delay || 0) }; return 0; }
  if (VOX.src && VOX.id === id && A.ctx.currentTime - (VOX.t0 || 0) < VOX.buf[id].duration - 0.08) return VOX.buf[id].duration;
  if (VOX.src) { try { VOX.src.stop(); } catch (e) { /* ended */ } VOX.src = null; VOX.gain = null; }
  const c = A.ctx, src = c.createBufferSource(), gn = c.createGain();
  src.buffer = VOX.buf[id]; gn.gain.value = 1; src.connect(gn); gn.connect(A.vox || A.sfx);
  const when = c.currentTime + 0.02 + Math.max(0, delay || 0);
  src.onended = () => { if (VOX.src === src) { VOX.src = null; VOX.gain = null; } };
  src.start(when); VOX.src = src; VOX.gain = gn; VOX.id = id; VOX.t0 = when; VOX.soon = null;
  return VOX.buf[id].duration;
}
function voxPump() {
  if (A.ctx) for (const id in VOX.raw) if (!VOX.buf[id]) voxDecode(id);
  const s = VOX.soon;
  if (!s) return;
  const id = s.kind + '/' + s.key;
  if (!VOX.buf[id]) return;
  if (g.time > s.at + 0.6) { VOX.soon = null; return; }
  if (g.time >= s.at - 0.02) voxPlay(s.kind, s.key, Math.max(0, s.at - g.time));
}
// v59: performed creature sounds, separate from his spoken lines so a hiss never cuts a laugh off.
const CREEP = { src: null };
const CREEP_IDLE = ['hiss', 'growl', 'chuckle'];
function creepPan() {
  const x = vampPos().x, w = Math.max(1, W);
  return Math.max(-0.85, Math.min(0.85, (x / w - 0.5) * 1.65));
}
function creepPlay(key, force) {
  const id = 'vamp/' + key, b = g.boss;
  if (!aok() || !b || state !== 'play' || g.stage !== BOSS) return false;
  if (!force && b.hp <= 0) return false;
  if (!VOX.buf[id]) { voxFetch('vamp', key); return false; }
  if (key === 'shriek' && g.time - (b.creepShriek || -9) < 1.6) return false;
  const c = A.ctx, src = c.createBufferSource(), gn = c.createGain();
  if (CREEP.src) { try { CREEP.src.stop(); } catch (e) { /* ended */ } CREEP.src = null; }
  src.buffer = VOX.buf[id];
  gn.gain.value = key === 'shriek' ? 1 : key === 'hiss' ? 0.7 : 0.85;
  src.connect(gn);
  if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = creepPan(); gn.connect(p); p.connect(A.vox || A.sfx); }
  else gn.connect(A.vox || A.sfx);
  src.onended = () => { if (CREEP.src === src) CREEP.src = null; };
  src.start(c.currentTime + 0.02);
  CREEP.src = src;
  b.creeps = (b.creeps || 0) + 1; b.creepLast = key;
  if (key === 'shriek') b.creepShriek = g.time;
  return true;
}
function solJaw() {
  const S = g.sol && g.sol.cur;
  if (!S || g.stage !== 11) return 0.08;
  const age = g.time - S.t0, env = SOL.jaw[S.key], buf = SOL.buf[S.key];
  if (env && buf && age >= 0 && age <= buf.duration) return env[Math.min(env.length - 1, (age / buf.duration * env.length) | 0)];
  if (age < 0 || age > S.dur - 0.25) return 0.08;
  return 0.2 + 0.16 * Math.max(0, Math.sin(age * 11));
}
// Friendly knight. s is the head radius. Jaw 0..1 opens the mouth with the current syllable.
function paintSolaris(X, cx, cy, s, jaw, t) {
  jaw = Math.max(0, Math.min(1, jaw || 0));
  const bob = RM() ? 0 : Math.sin(t * 1.4) * s * 0.06;
  X.save(); X.translate(cx, cy + bob);
  // cape
  X.fillStyle = '#8e1d2a'; X.beginPath(); X.moveTo(-s * 0.7, -s * 0.2); X.quadraticCurveTo(-s * 1.7, s * 0.4, -s * 1.35 + Math.sin(t * 1.3) * s * 0.08, s * 2.3); X.lineTo(s * 1.35, s * 2.3); X.quadraticCurveTo(s * 1.6, s * 0.5, s * 0.7, -s * 0.2); X.fill();
  X.fillStyle = '#c4323c'; X.beginPath(); X.moveTo(-s * 0.45, s * 0.1); X.quadraticCurveTo(-s * 0.2, s * 1.2, 0, s * 2.15); X.quadraticCurveTo(s * 0.25, s * 1.2, s * 0.5, s * 0.1); X.fill();
  // legs + boots
  X.fillStyle = '#6a6258'; X.fillRect(-s * 0.55, s * 1.15, s * 0.38, s * 0.85); X.fillRect(s * 0.12, s * 1.15, s * 0.38, s * 0.85);
  X.fillStyle = '#3a342c'; X.fillRect(-s * 0.62, s * 1.85, s * 0.5, s * 0.22); X.fillRect(s * 0.08, s * 1.85, s * 0.5, s * 0.22);
  // torso plate
  X.fillStyle = '#d5dee8'; X.beginPath(); X.moveTo(-s * 0.7, s * 0.15); X.lineTo(-s * 0.55, s * 1.25); X.lineTo(s * 0.55, s * 1.25); X.lineTo(s * 0.7, s * 0.15); X.closePath(); X.fill();
  X.fillStyle = 'rgba(255,255,255,0.35)'; X.fillRect(-s * 0.2, s * 0.25, s * 0.12, s * 0.85);
  X.strokeStyle = '#5c6570'; X.lineWidth = Math.max(1, s * 0.06); X.stroke();
  X.fillStyle = '#e7b04a'; X.beginPath(); X.arc(0, s * 0.62, s * 0.16, 0, 7); X.fill();
  X.fillStyle = '#fff4c8'; X.beginPath(); X.arc(0, s * 0.62, s * 0.07, 0, 7); X.fill();
  // shield (sun)
  X.save(); X.translate(-s * 1.15, s * 0.85);
  X.fillStyle = '#c4323c'; X.beginPath(); X.moveTo(0, -s * 0.55); X.quadraticCurveTo(s * 0.5, -s * 0.2, s * 0.42, s * 0.35); X.quadraticCurveTo(0, s * 0.7, -s * 0.42, s * 0.35); X.quadraticCurveTo(-s * 0.5, -s * 0.2, 0, -s * 0.55); X.fill();
  X.fillStyle = '#ffd56a'; X.beginPath(); X.arc(0, s * 0.02, s * 0.16, 0, 7); X.fill();
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; X.beginPath(); X.moveTo(Math.cos(a) * s * 0.2, s * 0.02 + Math.sin(a) * s * 0.2); X.lineTo(Math.cos(a) * s * 0.34, s * 0.02 + Math.sin(a) * s * 0.34); X.strokeStyle = '#ffd56a'; X.lineWidth = Math.max(1, s * 0.05); X.stroke(); }
  X.restore();
  // sword
  X.save(); X.translate(s * 1.05, s * 0.35); X.rotate(-0.15);
  X.fillStyle = '#e8eef6'; X.fillRect(-s * 0.05, -s * 0.95, s * 0.1, s * 1.15);
  X.fillStyle = '#e7b04a'; X.fillRect(-s * 0.22, s * 0.12, s * 0.44, s * 0.08); X.fillRect(-s * 0.07, s * 0.18, s * 0.14, s * 0.28);
  X.restore();
  // torch in the shield-side... keep the shield, torch is the other raised hand near the sword shoulder, small
  const tx = s * 0.95, ty = -s * 0.15 + Math.sin(t * 3) * s * 0.03;
  X.strokeStyle = '#6a4a28'; X.lineWidth = Math.max(2, s * 0.1); X.beginPath(); X.moveTo(s * 0.55, s * 0.45); X.lineTo(tx, ty); X.stroke();
  // head
  X.fillStyle = '#f0d2b0'; X.beginPath(); X.ellipse(0, -s * 0.55, s * 0.42, s * 0.48, 0, 0, 7); X.fill();
  // helmet
  X.fillStyle = '#c5ced8'; X.beginPath(); X.ellipse(0, -s * 0.72, s * 0.5, s * 0.42, 0, Math.PI, 0); X.fill();
  X.fillStyle = '#e7b04a'; X.fillRect(-s * 0.5, -s * 0.78, s, s * 0.08);
  X.fillStyle = '#f4f7fb'; X.beginPath(); X.moveTo(-s * 0.12, -s * 1.05); X.lineTo(0, -s * 1.35); X.lineTo(s * 0.12, -s * 1.05); X.fill();
  // eyes
  const blink = (t % 4.2) < 0.12;
  X.fillStyle = '#2a241c';
  if (!blink) { X.beginPath(); X.ellipse(-s * 0.16, -s * 0.58, s * 0.06, s * 0.07, 0, 0, 7); X.ellipse(s * 0.16, -s * 0.58, s * 0.06, s * 0.07, 0, 0, 7); X.fill(); }
  else { X.strokeStyle = '#2a241c'; X.lineWidth = Math.max(1, s * 0.04); X.beginPath(); X.moveTo(-s * 0.24, -s * 0.58); X.lineTo(-s * 0.08, -s * 0.58); X.moveTo(s * 0.08, -s * 0.58); X.lineTo(s * 0.24, -s * 0.58); X.stroke(); }
  // mustache + talking mouth
  X.strokeStyle = '#6a3a28'; X.lineWidth = Math.max(1, s * 0.045); X.beginPath(); X.moveTo(-s * 0.16, -s * 0.38); X.quadraticCurveTo(-s * 0.08, -s * 0.32, 0, -s * 0.38); X.quadraticCurveTo(s * 0.08, -s * 0.32, s * 0.16, -s * 0.38); X.stroke();
  if (jaw > 0.18) {
    X.fillStyle = '#6a3030'; X.beginPath(); X.ellipse(0, -s * 0.28, s * 0.12, s * (0.04 + jaw * 0.12), 0, 0, 7); X.fill();
    X.fillStyle = '#fff'; X.fillRect(-s * 0.08, -s * 0.32, s * 0.16, s * 0.035);
  } else {
    X.strokeStyle = '#6a3a28'; X.beginPath(); X.arc(0, -s * 0.34, s * 0.1, 0.15, Math.PI - 0.15); X.stroke();
  }
  // torch flame (after head so it sits beside the helmet)
  X.fillStyle = '#ffb03a'; X.beginPath(); X.ellipse(tx, ty - s * 0.18, s * 0.1, s * (0.2 + Math.sin(t * 11) * 0.04), 0, 0, 7); X.fill();
  X.fillStyle = '#fff2c0'; X.beginPath(); X.ellipse(tx, ty - s * 0.12, s * 0.045, s * 0.1, 0, 0, 7); X.fill();
  X.restore();
}
function wrapWords(s, maxW, size) {
  ctx.font = font(size, FONT);
  const lines = []; let cur = '';
  for (const w of String(s).split(' ')) {
    const trial = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(trial).width > maxW) { lines.push(cur); cur = w; } else cur = trial;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}
function drawSolBubble() {
  const S = g.sol && g.sol.cur;
  if (!S || g.stage !== 11) return;
  const age = g.time - S.t0;
  if (age < 0 || age > S.dur) return;
  const fade = Math.max(0, Math.min(1, age / 0.18, (S.dur - age) / 0.45));
  const bw = Math.min(L.cell * COLS - 8, W - 24), size = Math.max(12, Math.min(16, L.cell * 0.48));
  const lines = wrapWords(S.text, bw - 22, size), lh = size * 1.25, h = lines.length * lh + 16;
  const gapTop = L.by - (L.top + L.hudH);
  const y = gapTop > h + 6 ? L.top + L.hudH + (gapTop - h) / 2 : L.by + 6;
  const x = L.bx + (L.cell * COLS - bw) / 2;
  ctx.save(); ctx.globalAlpha = fade;
  rr(x, y, bw, h, 12); ctx.fillStyle = 'rgba(42,24,16,0.9)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd27a'; ctx.stroke();
  lines.forEach((ln, i) => fitTxt(ln, x + bw / 2, y + 8 + lh * (i + 0.5), size, bw - 16, '#fff6e4', null));
  ctx.restore();
}
// v36: more life around the board. Small creatures stay in the gutters, the sky and the floor.
// Big shapes may cross the glass. Reduce Motion freezes poses because callers pass tm = 0.
function boardHides(x, y) {
  if (!L.cell) return false;
  const x0 = L.bx + 6, y0 = L.by + 6, x1 = L.bx + L.cell * COLS - 6, y1 = L.by + L.cell * VIS - 6;
  return x > x0 && x < x1 && y > y0 && y < y1;
}
function easePing(t, per) {
  const u = ((t % per) + per) % per / per, s = u < 0.5 ? u * 2 : (1 - u) * 2;
  return s * s * (3 - 2 * s);
}
function smo(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
// v43: Maw eases across the skyline, then in toward the camera and back out. Reduce Motion holds him still.
function mawCruise(tm) {
  const baseY = Math.max(H * 0.14, Math.min(H * 0.28, (L.by || H * 0.22) - 4));
  if (RM()) return { x: W * 0.24, y: baseY, z: 0.78, a: 0.55, close: 0 };
  const px = easePing(tm, 6.4), py = easePing(tm + 1.7, 5.2), pz = easePing(tm + 0.8, 8.5);
  return { x: W * (0.06 + 0.88 * px), y: baseY + (py - 0.5) * H * 0.14, z: 0.58 + 0.95 * pz, a: 0.4 + 0.55 * pz, close: pz };
}
function parkLife(tm, low) {
  const flocks = low ? 1 : 2, per = low ? 4 : 7;
  for (let f = 0; f < flocks; f++) {
    const fx = ((tm * (32 + f * 14) + f * W * 0.5) % (W + 90)) - 40;
    const fy = H * (0.055 + f * 0.07) + Math.sin(tm * 0.8 + f) * 7;
    ctx.strokeStyle = f ? 'rgba(255,255,255,0.9)' : 'rgba(170,255,250,0.95)';
    ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < per; i++) {
      const bx = fx + (i - per / 2) * 16, by = fy + (i % 2) * 7 + Math.sin(tm * 2 + i) * 2;
      const wing = 3 + Math.sin(tm * 10 + i) * 3.5;
      ctx.moveTo(bx - 6, by + wing); ctx.quadraticCurveTo(bx - 2, by - 3, bx, by); ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + wing);
    }
    ctx.stroke();
  }
  for (let i = 0; i < (low ? 1 : 2); i++) {
    const bx = ((tm * (40 + i * 12) + 180 + i * 140) % (W + 70)) - 30;
    const by = H * (0.14 + i * 0.06) + Math.sin(tm * 1.6 + i) * 8;
    const flap = Math.sin(tm * 12 + i);
    ctx.save(); ctx.translate(bx, by);
    ctx.fillStyle = '#d7e2ee'; ctx.fillRect(-6, -3, 12, 7);
    ctx.fillStyle = '#7cf7ff'; ctx.fillRect(-3, -2, 4, 3);
    ctx.fillStyle = '#ff4fd8'; ctx.fillRect(3, -1, 3, 3);
    ctx.strokeStyle = i ? '#ffe66d' : '#ff4fd8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-14, -7 * flap); ctx.moveTo(5, 0); ctx.lineTo(14, 7 * flap); ctx.stroke();
    ctx.restore();
  }
  // swing ship in the left gutter, under the rocket mast
  const sang = Math.sin(tm * 0.85) * 0.55, px = 26;
  ctx.strokeStyle = '#f4fbff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, H * 0.62); ctx.lineTo(px, H * 0.74); ctx.stroke();
  ctx.save(); ctx.translate(px, H * 0.74); ctx.rotate(sang);
  ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(0, 12, 16, 0); ctx.lineTo(12, -4); ctx.lineTo(-12, -4); ctx.fill();
  ctx.fillStyle = '#ff4fd8'; ctx.fillRect(-8, -3, 4, 3); ctx.fillRect(2, -3, 4, 3);
  ctx.restore();
}
function seaTowers(tm, ddt, low) {
  const flick = (i) => (Math.sin(tm * 11 + i * 1.7) > -0.92 ? 1 : 0.35);
  const far = lay('seafar', W * 2, H * 0.46, (x) => {
    x.clearRect(0, 0, W * 2, H * 0.46);
    const fog = lgx(x, H * 0.1, H * 0.46, [[0, 'rgba(80,40,90,0)'], [1, 'rgba(20,10,40,0.55)']]);
    for (let i = 0; i < 26; i++) {
      const bx = (i / 26) * W * 2, bw = 18 + hash(i * 3.1) * 34, bh = H * (0.12 + hash(i * 1.7) * 0.28);
      const top = H * 0.46 - bh;
      x.fillStyle = i % 3 ? 'rgba(48,20,70,0.85)' : 'rgba(30,16,58,0.8)';
      if (i % 5 === 0) { x.beginPath(); x.arc(bx + bw * 0.5, top + bw * 0.35, bw * 0.42, Math.PI, 0); x.lineTo(bx + bw, H * 0.46); x.lineTo(bx, H * 0.46); x.fill(); }
      else if (i % 5 === 1) { x.beginPath(); x.moveTo(bx + bw * 0.5, top - 16); x.lineTo(bx + bw, top + 20); x.lineTo(bx, top + 20); x.fill(); x.fillRect(bx + bw * 0.35, top + 18, bw * 0.3, bh); }
      else { x.fillRect(bx, top, bw, bh); x.fillStyle = 'rgba(255,80,180,0.35)'; x.fillRect(bx + 4, top + 8, 4, 4); }
    }
    x.fillStyle = fog; x.fillRect(0, H * 0.12, W * 2, H * 0.34);
  });
  const foff = (tm * 10) % (W * 2);
  ctx.save(); ctx.globalAlpha = 0.7;
  ctx.drawImage(far, -foff, 0, W * 2, H * 0.46);
  ctx.drawImage(far, W * 2 - foff, 0, W * 2, H * 0.46);
  ctx.restore();
  const mid = lay('seamid', W, H, (x) => {
    const base = H * 0.9;
    const block = (bx, bw, top, col) => {
      const floors = Math.max(4, Math.round((base - top) / 22));
      const fh = (base - top) / floors;
      for (let f = 0; f < floors; f++) {
        const y = base - (f + 1) * fh, over = f % 3 === 0 ? 6 : 2;
        x.fillStyle = f % 2 ? '#2a1236' : '#3a1848';
        x.beginPath(); x.moveTo(bx - over, y + fh); x.quadraticCurveTo(bx + bw * 0.5, y + fh * 0.45, bx + bw + over, y + fh); x.lineTo(bx + bw, y + 2); x.lineTo(bx, y + 2); x.fill();
        x.fillStyle = col; x.globalAlpha = 0.55; x.fillRect(bx, y + 2, bw, 2); x.globalAlpha = 1;
        const nw = Math.max(1, (bw / 11) | 0);
        for (let k = 0; k < nw; k++) {
          x.fillStyle = (f + k) % 3 ? '#7cf7ff' : '#ffd0ea';
          x.fillRect(bx + 3 + k * (bw / nw), y + fh * 0.4, Math.max(2, bw / nw - 4), 4);
          if ((f + k) % 4 === 0) { x.fillStyle = '#1a1028'; x.fillRect(bx + 4 + k * (bw / nw), y + fh * 0.42, 2, 3); }
        }
      }
      if (top < H * 0.22) { x.strokeStyle = '#d5dee8'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(bx + bw * 0.6, top); x.lineTo(bx + bw * 0.6, Math.max(0, top - 18)); x.stroke(); }
    };
    block(0, 34, H * 0.04, '#ff4fd8');
    block(28, 26, H * -0.04, '#7cf7ff');
    block(50, 18, H * 0.18, '#c9a6ff');
    block(W - 34, 34, H * 0.0, '#ffe66d');
    block(W - 58, 26, H * 0.12, '#7ef0e2');
    block(W - 74, 18, H * 0.22, '#ffb347');
    // glass bubble habitats and a food-court dome on the left
    x.fillStyle = 'rgba(160,240,255,0.28)'; x.beginPath(); x.arc(18, H * 0.42, 22, 0, 7); x.fill();
    x.strokeStyle = 'rgba(220,255,255,0.7)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = 'rgba(255,180,230,0.22)'; x.beginPath(); x.arc(W - 20, H * 0.48, 18, 0, 7); x.fill(); x.stroke();
    x.fillStyle = 'rgba(180,255,240,0.2)'; x.beginPath(); x.arc(36, H * 0.62, 28, Math.PI, 0); x.fill();
    x.fillStyle = '#ff4fd8'; x.globalAlpha = 0.8; x.fillRect(16, H * 0.6, 40, 3); x.globalAlpha = 1;
    // tubes linking the side towers, kept high and along the edges
    x.strokeStyle = 'rgba(190,255,250,0.55)'; x.lineWidth = 5;
    x.beginPath(); x.moveTo(16, H * 0.28); x.lineTo(52, H * 0.22); x.lineTo(70, H * 0.3); x.stroke();
    x.beginPath(); x.moveTo(W - 16, H * 0.26); x.lineTo(W - 50, H * 0.2); x.lineTo(W - 70, H * 0.32); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.moveTo(8, H * 0.16); x.bezierCurveTo(W * 0.3, H * 0.08, W * 0.7, H * 0.08, W - 8, H * 0.16); x.stroke();
    // half-built tower, scaffold and a drill on the right
    x.strokeStyle = 'rgba(230,240,250,0.8)'; x.lineWidth = 2;
    x.strokeRect(W - 22, H * 0.5, 16, H * 0.28);
    x.beginPath(); x.moveTo(W - 22, H * 0.58); x.lineTo(W - 6, H * 0.7); x.moveTo(W - 6, H * 0.58); x.lineTo(W - 22, H * 0.7); x.stroke();
    x.fillStyle = '#6a5438'; x.fillRect(W - 48, H * 0.72, 14, H * 0.16);
    x.fillStyle = '#e6c36a'; x.beginPath(); x.arc(W - 41, H * 0.7, 5, 0, 7); x.fill();
    x.strokeStyle = '#e7eef6'; x.lineWidth = 3; x.beginPath(); x.moveTo(W - 8, H * 0.78); x.lineTo(W - 8, H * 0.42); x.lineTo(W - 36, H * 0.46); x.stroke();
  });
  ctx.drawImage(mid, 0, 0);
  // a few windows blink, and a transit pod rides the high tube
  for (let i = 0; i < (low ? 4 : 8); i++) {
    const side = i < 4 ? 6 + (i % 4) * 12 : W - 18 - (i % 4) * 12;
    const y = H * (0.2 + (i % 5) * 0.1);
    ctx.globalAlpha = flick(i); ctx.fillStyle = i % 2 ? '#fff6c8' : '#7cf7ff';
    ctx.fillRect(side, y, 4, 3);
  }
  ctx.globalAlpha = 1;
  const podU = (tm * 0.04) % 1;
  const podX = 20 + podU * (W - 40), podY = H * 0.15 + Math.sin(podU * Math.PI) * H * 0.02;
  if (!boardHides(podX, podY)) {
    ctx.fillStyle = '#dff'; ctx.fillRect(podX - 8, podY - 4, 16, 8);
    ctx.fillStyle = '#ff4fd8'; ctx.fillRect(podX - 3, podY - 2, 4, 3);
  }
  // traffic lanes. Vehicles hide while they cross the middle of the board.
  const lane = (y, speed, n, draw) => {
    for (let i = 0; i < n; i++) {
      const x = ((tm * speed + i * W / n) % (W + 80)) - 40;
      if (boardHides(x, y)) continue;
      draw(x, y, i);
    }
  };
  const nCar = low ? 2 : 4;
  lane(H * 0.24, 28, nCar, (x, y, i) => {
    ctx.fillStyle = i % 2 ? '#f4a0c8' : '#9ee7ef'; ctx.beginPath(); ctx.ellipse(x, y, 14, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,220,0.8)'; ctx.beginPath(); ctx.arc(x + 10, y, 2, 0, 7); ctx.fill();
  });
  lane(H * 0.36, -22, low ? 1 : 2, (x, y) => {
    ctx.fillStyle = '#f2d391'; ctx.beginPath(); ctx.ellipse(x, y, 18, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#7ef0e2'; ctx.fillRect(x - 4, y - 8, 8, 5);
    ctx.fillStyle = '#fff6c0'; ctx.fillRect(x + 12, y - 1, 4, 2);
  });
  // cargo submarine, slow, along the lower sides
  {
    const x = ((tm * 12) % (W + 160)) - 80, y = H * 0.7;
    if (!boardHides(x, y)) {
      ctx.fillStyle = '#c9b27a'; ctx.beginPath(); ctx.ellipse(x, y, 40, 12, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8d6a3a'; ctx.fillRect(x - 8, y - 16, 18, 10);
      ctx.fillStyle = '#ff4d6a'; ctx.beginPath(); ctx.arc(x + 22, y - 2, 3, 0, 7); ctx.fill();
    }
  }
  // manta-shaped hover craft
  {
    const x = W - ((tm * 26) % (W + 100)), y = H * 0.18 + Math.sin(tm * 0.7) * 6;
    if (!boardHides(x, y)) {
      ctx.fillStyle = 'rgba(120,255,240,0.75)'; ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.quadraticCurveTo(x, y - 10, x + 22, y); ctx.quadraticCurveTo(x, y + 6, x - 22, y); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 8, y - 2, 3, 2);
    }
  }
  // maintenance drones
  for (let i = 0; i < (low ? 1 : 2); i++) {
    const x = ((tm * (20 + i * 8) + i * 80) % (W + 40)) - 20, y = H * (0.3 + i * 0.15);
    if (boardHides(x, y)) continue;
    ctx.fillStyle = '#d5dee8'; ctx.fillRect(x - 5, y - 3, 10, 6);
    ctx.fillStyle = '#7cf7ff'; ctx.fillRect(x - 2, y - 1, 3, 2);
  }
  // crane load. The diver who rides it, and the sparks, are drawn with the crew.
  const hang = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin((tm || 0) * 0.6))) * 36;
  ctx.strokeStyle = '#e7eef6'; ctx.lineWidth = 1.2; ctx.beginPath();
  ctx.moveTo(W - 30, H * 0.46); ctx.lineTo(W - 30, H * 0.46 + hang); ctx.stroke();
  ctx.fillStyle = '#c9a36a'; ctx.fillRect(W - 38, H * 0.46 + hang, 16, 5);
  BG.towerHang = hang;
  // whale, far and high, so it reads as distance
  {
    const x = ((tm * 14) % (W + 220)) - 110, y = H * 0.1;
    ctx.globalAlpha = 0.4; ctx.fillStyle = '#6a88b0';
    ctx.beginPath(); ctx.ellipse(x, y, 46, 12, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x - 48, y - 10); ctx.lineTo(x - 36, y + 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // an eel peeking from the left tower
  {
    const peek = 6 + Math.sin(tm * 1.4) * 8;
    ctx.strokeStyle = '#7dcea0'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(20, H * 0.5); ctx.quadraticCurveTo(20 + peek, H * 0.48, 20 + peek * 0.6, H * 0.46); ctx.stroke();
    ctx.fillStyle = '#143020'; ctx.beginPath(); ctx.arc(20 + peek * 0.6, H * 0.46, 2, 0, 7); ctx.fill();
  }
  // starfish on the floor, outside the board
  ctx.fillStyle = '#ff8a6a';
  for (let i = 0; i < (low ? 2 : 4); i++) {
    const x = hash(i * 9.1) * W, y = H * 0.94;
    if (boardHides(x, y)) continue;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; ctx.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); ctx.lineTo(x + Math.cos(a + 0.4) * 2, y + Math.sin(a + 0.4) * 2); }
    ctx.fill();
  }
}
function seaShops(tm) {
  const flick = (i) => (Math.sin(tm * 15 + i * 2.4) > -0.94 ? 1 : 0.42);
  const sign = (x, y, text, col, i, size) => {
    if (L.cell && y > L.by + 10 && y < L.by + L.cell * VIS - 10 && x > L.bx + 12 && x < L.bx + L.cell * COLS - 12) return;
    ctx.save();
    ctx.font = 'bold ' + size + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const a = flick(i);
    ctx.globalAlpha = 0.5 * a; ctx.fillStyle = col; ctx.fillText(text, x, y);
    ctx.globalAlpha = a; ctx.fillStyle = '#fffef8'; ctx.fillText(text, x, y);
    ctx.restore();
  };
  const bt = L.cell ? L.by : H * 0.2;
  const marqueY = Math.max(44, bt - 58);
  if (marqueY < bt - 14) {
    sign(W * 0.22, marqueY, 'MOON MALT', '#7cf7ff', 2, 12);
    sign(W * 0.48, marqueY, 'LAGOON LUNCH', '#ff4fd8', 1, 12);
  }
  const shops = [['BURGER BAY', '#ffb347', '#ff4d6a'], ['REEF SUSHI', '#7ef0e2', '#ffe08a'], ['CORAL CAFE', '#ff9ad4', '#ffffff'], ['TIDAL INN', '#c9a6ff', '#ffe66d'], ['ORBIT DINER', '#7cf7ff', '#ff4fd8']];
  const bb = L.cell ? L.by + L.cell * VIS : H * 0.78;
  const ctrlTop = H - (L.ctrlH || 72) - 6;
  const y0 = bb + 3;
  const bh = Math.max(24, Math.min(40, ctrlTop - y0));
  const bw = W / shops.length;
  shops.forEach((s, i) => {
    const x = i * bw + 2, w = bw - 5;
    ctx.fillStyle = 'rgba(16,8,36,0.78)'; ctx.fillRect(x, y0, w, bh);
    ctx.fillStyle = s[1]; ctx.globalAlpha = 0.85 * flick(i + 4); ctx.fillRect(x, y0, w, 4); ctx.globalAlpha = 1;
    for (let wy = 0; wy < 2; wy++) for (let wx = 0; wx < 2; wx++) {
      ctx.globalAlpha = 0.5 + 0.5 * flick(i * 4 + wy * 2 + wx);
      ctx.fillStyle = s[2];
      ctx.fillRect(x + 5 + wx * w * 0.32, y0 + 8 + wy * 9, Math.max(4, w * 0.18), 5);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#12081c'; ctx.fillRect(x + w * 0.4, y0 + bh * 0.48, Math.max(6, w * 0.16), bh * 0.52);
    sign(x + w / 2, y0 + 11, s[0], s[1], i + 6, Math.max(8, Math.min(11, w * 0.14)));
  });
  // a fish glides into the cafe door, then the next one starts from the left
  const cafe = 2 * bw + bw * 0.48;
  const phase = (tm * 0.18) % 1;
  if (phase < 0.82) {
    const fx = cafe - 46 + phase * 48, fy = y0 + bh * 0.72;
    ctx.fillStyle = '#ffd0ea'; ctx.beginPath(); ctx.ellipse(fx, fy, 6, 2.8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.lineTo(fx - 9, fy - 3); ctx.lineTo(fx - 9, fy + 3); ctx.fill();
  }
  }
function seaLife(tm, ddt, low, fy) {
  const fish = (x, y, dir, kind, sc) => {
    if (boardHides(x, y)) return;
    ctx.save(); ctx.translate(x, y); ctx.scale((dir < 0 ? -1 : 1) * sc, sc);
    if (kind === 1) {
      ctx.fillStyle = '#7ef0e2'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 10, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff8ad4'; ctx.fillRect(-1.2, -7, 2.4, 14);
    } else if (kind === 2) {
      ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 4.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a3f88'; ctx.fillRect(-5, -3.2, 2, 6.4); ctx.fillRect(1, -3.2, 2, 6.4);
    } else if (kind === 3) {
      ctx.fillStyle = '#fff6ea'; ctx.beginPath(); ctx.ellipse(0, 0, 4, 1.6, 0, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#ffd0ea'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.4, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-12, -3); ctx.lineTo(-12, 3); ctx.fill();
    }
    ctx.fillStyle = '#1a1030'; ctx.fillRect(5, -1.2, 1.4, 1.4);
    ctx.restore();
  };
  const kinds = low ? 8 : 16;
  for (let i = 0; i < kinds; i++) {
    const dir = i % 2 ? 1 : -1;
    const span = W + 80;
    const x = ((tm * (18 + (i % 5) * 7) * dir + hash(i * 4.1) * span) % span + span) % span - 40;
    const lane = i % 4;
    const y = lane === 0 ? H * (0.08 + (i % 3) * 0.025) : lane === 1 ? H * (0.9 + (i % 2) * 0.02) : H * (0.3 + (i % 5) * 0.08) + Math.sin(tm * 1.4 + i) * 6;
    fish(x, y + Math.sin(tm * 3 + i) * 2, dir, i % 4, 0.75 + (i % 3) * 0.35);
  }
  // seahorses in the side water
  for (let i = 0; i < (low ? 1 : 3); i++) {
    const x = i === 2 ? W * 0.93 : 14 + i * 10, y = H * (0.42 + i * 0.12) + Math.sin(tm * 1.2 + i) * 8;
    if (boardHides(x, y)) continue;
    ctx.strokeStyle = ['#ff9ad4', '#7ef0e2', '#ffe08a'][i]; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.bezierCurveTo(x + 8, y, x - 8, y - 12, x + 2, y - 22); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 3, y - 24, 3.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 1, y + 10, 4, 0.2, Math.PI); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // crabs along the seafloor
  for (let i = 0; i < (low ? 2 : 4); i++) {
    const x = ((tm * (14 + i * 4) + i * W * 0.27) % (W + 20)) - 10, y = H * 0.95;
    if (boardHides(x, y - 4)) continue;
    const leg = Math.sin(tm * 8 + i) * 2.5;
    ctx.fillStyle = '#e07a55'; ctx.beginPath(); ctx.ellipse(x, y, 7, 4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e07a55'; ctx.lineWidth = 1.4; ctx.beginPath();
    ctx.moveTo(x - 4, y); ctx.lineTo(x - 9, y + 4 + leg); ctx.moveTo(x + 4, y); ctx.lineTo(x + 9, y + 4 - leg);
    ctx.moveTo(x - 2, y - 2); ctx.lineTo(x - 6, y - 7); ctx.moveTo(x + 2, y - 2); ctx.lineTo(x + 6, y - 7); ctx.stroke();
  }
  // puffer, pulsing, up in the open water
  {
    const px = W * 0.08 + Math.sin(tm * 0.6) * 10, py = H * 0.2;
    if (!boardHides(px, py)) {
      const puff = 1 + 0.4 * (0.5 + 0.5 * Math.sin(tm * 1.5));
      ctx.fillStyle = '#f7d48a'; ctx.beginPath(); ctx.arc(px, py, 7 * puff, 0, 7); ctx.fill();
      ctx.fillStyle = '#1a1030'; ctx.fillRect(px + 3, py - 1, 1.5, 1.5);
      if (puff > 1.15) {
        ctx.strokeStyle = '#fff1c0'; ctx.lineWidth = 1; ctx.beginPath();
        for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; ctx.moveTo(px + Math.cos(a) * 7 * puff, py + Math.sin(a) * 7 * puff); ctx.lineTo(px + Math.cos(a) * 11 * puff, py + Math.sin(a) * 11 * puff); }
        ctx.stroke();
      }
    }
  }
  // octopus, color drifts, tentacles curl
  {
    const ox = W * 0.14, oy = H * 0.5, hue = (tm * 28) % 360;
    ctx.fillStyle = 'hsl(' + hue + ',72%,58%)';
    ctx.beginPath(); ctx.ellipse(ox, oy, 16, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1030'; ctx.beginPath(); ctx.arc(ox - 5, oy - 4, 2.2, 0, 7); ctx.arc(ox + 5, oy - 4, 2.2, 0, 7); ctx.fill();
    ctx.strokeStyle = 'hsl(' + ((hue + 20) % 360) + ',70%,52%)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 0.15 + i / 7 * Math.PI * 0.7;
      const curl = Math.sin(tm * 2.2 + i) * 16;
      ctx.beginPath(); ctx.moveTo(ox + Math.cos(a) * 10, oy + 8);
      ctx.quadraticCurveTo(ox + Math.cos(a) * 28 + curl, oy + 20, ox + Math.cos(a) * 18 - curl, oy + 36 + (i % 3) * 6);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  // construction: scaffolding, a crane, and divers in brass helmets
  const yard = W * 0.8;
  ctx.strokeStyle = 'rgba(230,240,248,0.85)'; ctx.lineWidth = 2;
  ctx.strokeRect(yard, fy - 78, 56, 78);
  ctx.beginPath(); ctx.moveTo(yard, fy - 40); ctx.lineTo(yard + 56, fy - 40);
  ctx.moveTo(yard, fy - 78); ctx.lineTo(yard + 56, fy); ctx.moveTo(yard + 56, fy - 78); ctx.lineTo(yard, fy); ctx.stroke();
  ctx.fillStyle = '#d9c4a0'; ctx.fillRect(yard + 16, fy - 92, 28, 8);
  const cx = W * 0.95, hang = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tm * 0.45))) * 46;
  ctx.strokeStyle = '#e7eef6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, fy); ctx.lineTo(cx, fy - H * 0.22); ctx.lineTo(cx - 48, fy - H * 0.2); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx - 40, fy - H * 0.2); ctx.lineTo(cx - 40, fy - H * 0.2 + hang); ctx.stroke();
  ctx.fillStyle = '#c9a36a'; ctx.fillRect(cx - 50, fy - H * 0.2 + hang, 20, 7);
  BG.yard = { yard, fy, cx, hang };
}
// v43: brass-helmet divers move between weld points. One walks the girders, one climbs the tower, one rides the crane.
function seaCrew(tm, low) {
  const Y = BG.yard || { yard: W * 0.8, fy: H * 0.78, cx: W * 0.95, hang: 20 };
  const still = RM();
  const sky = Math.max(52, (L.by || H * 0.2) - 22);
  const jobs = [];
  if (still) {
    jobs.push({ x: W * 0.32, y: sky, weld: false });
    jobs.push({ x: W - 36, y: sky - 28, weld: false, climb: true });
    jobs.push({ x: W - 78, y: sky - 40, weld: false, ride: true });
    jobs.push({ x: Y.yard + 20, y: Y.fy - 40, weld: false });
  } else {
    const e0 = easePing(tm, 5.2);
    jobs.push({ x: 18 + e0 * (W - 52), y: sky, weld: e0 < 0.14 || e0 > 0.86 });
    const e1 = easePing(tm + 0.8, 6.4);
    jobs.push({ x: W - 32 + Math.sin(e1 * Math.PI) * 10, y: sky + 6 - e1 * 56, weld: e1 > 0.84, climb: true });
    const per = 8.5, u = (tm % per) / per, jx = W - 26, jy = sky - 46, reach = Math.min(78, W * 0.22);
    let x, y, weld = false;
    if (u < 0.3) { const k = smo(u / 0.3); x = jx - k * reach; y = jy; }
    else if (u < 0.55) { const k = smo((u - 0.3) / 0.25); x = jx - reach; y = jy + k * 30; }
    else if (u < 0.72) { x = jx - reach; y = jy + 30; weld = true; }
    else { const k = smo((u - 0.72) / 0.28); x = jx - reach * (1 - k); y = jy + 30 * (1 - k); }
    jobs.push({ x, y, weld, ride: true });
    if (!low) {
      const e2 = easePing(tm + 1.4, 6.8);
      jobs.push({ x: Y.yard + 4 + e2 * 46, y: Y.fy - 40, weld: e2 < 0.16 || e2 > 0.84 });
      const u2 = (tm % 9) / 9, jibY = Y.fy - H * 0.2, drop = Y.hang * 0.85;
      let x2, y2, w2 = false;
      if (u2 < 0.3) { const k = smo(u2 / 0.3); x2 = Y.cx - k * 40; y2 = jibY + 6; }
      else if (u2 < 0.6) { const k = smo((u2 - 0.3) / 0.3); x2 = Y.cx - 40; y2 = jibY + 6 + k * drop; w2 = k > 0.82; }
      else { const k = smo((u2 - 0.6) / 0.4); x2 = Y.cx - 40 + k * 36; y2 = jibY + 6 + drop * (1 - k); }
      jobs.push({ x: x2, y: y2, weld: w2, ride: true });
    }
  }
  if (!still) {
    const jx = W - 26, jy = sky - 46, reach = Math.min(78, W * 0.22);
    ctx.strokeStyle = 'rgba(231,238,246,0.9)'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(jx, jy + 16); ctx.lineTo(jx, jy); ctx.lineTo(jx - reach, jy); ctx.stroke();
    ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(jx - reach, jy); ctx.lineTo(jx - reach, jy + 32); ctx.stroke();
  }
  for (const p of jobs) {
    if (boardHides(p.x, p.y + 4)) continue;
    const step = still ? 0 : Math.sin(tm * (p.climb ? 5 : 8) + p.x * 0.05);
    ctx.fillStyle = '#7d5a32'; ctx.fillRect(p.x - 6, p.y, 12, 16);
    ctx.fillStyle = '#e6c36a'; ctx.beginPath(); ctx.arc(p.x, p.y - 6, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#14202c'; ctx.beginPath(); ctx.arc(p.x, p.y - 6, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f3dd9a'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = '#7d5a32'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(p.x - 4, p.y + 16); ctx.lineTo(p.x - 4 + step * 4, p.y + 24);
    ctx.moveTo(p.x + 4, p.y + 16); ctx.lineTo(p.x + 4 - step * 4, p.y + 24);
    ctx.moveTo(p.x - 6, p.y + 6); ctx.lineTo(p.x - 12, p.y + 12 + step * 2);
    ctx.moveTo(p.x + 6, p.y + 6); ctx.lineTo(p.x + 12, p.y + (p.weld ? -1 : 8));
    ctx.stroke(); ctx.lineCap = 'butt';
  }
  BG.jobs = jobs;
}
function seaWeld(ddt) {
  const list = BG.sparks || (BG.sparks = []);
  if (ddt && state === 'play' && !paused && bgCur === 17) {
    BG.weldT = (BG.weldT || 0) + ddt;
    if (BG.weldT >= (BG.weldN || 1.6)) {
      const hot = (BG.jobs || []).filter((p) => p.weld && !boardHides(p.x, p.y));
      BG.weldT = 0; BG.weldN = 1.7 + Math.random() * 2.3;
      if (hot.length) {
        const p = hot[(Math.random() * hot.length) | 0], n = fxLow() ? 5 : 9;
        for (let i = 0; i < n; i++) {
          if (list.length > 26) list.shift();
          const a = -0.4 + Math.random() * 2.2, sp = 36 + Math.random() * 80;
          list.push({ x: p.x + 12, y: p.y + 1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 16, t: 0, life: 0.32 + Math.random() * 0.4, hot: Math.random() < 0.4 });
        }
        BG.arc = { x: p.x + 12, y: p.y + 1, t: 0 };
        BG.seaBub = BG.seaBub || [];
        if (BG.seaBub.length < 36) BG.seaBub.push({ x: p.x + 10, y: p.y - 6, r: 1.6, v: 24, p: Math.random() * 6 });
        sfx.weld();
      }
    }
  }
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i]; s.t += ddt; if (s.t > s.life) { list.splice(i, 1); continue; }
    if (!ddt) continue;
    s.vy += 28 * ddt; s.x += s.vx * ddt; s.y += s.vy * ddt; s.vx *= 0.99;
  }
  if (!list.length && !(BG.arc && BG.arc.t < 0.14)) return;
  ctx.save();
  for (const s of list) {
    if (boardHides(s.x, s.y)) continue;
    const k = 1 - s.t / s.life; ctx.globalAlpha = k;
    ctx.fillStyle = s.hot ? '#fff7e4' : '#ff9a28'; ctx.fillRect(s.x, s.y, 2.2, 2.2);
  }
  if (BG.arc && BG.arc.t < 0.14) {
    BG.arc.t += ddt; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - BG.arc.t / 0.14;
    ctx.strokeStyle = '#8fd4ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(BG.arc.x, BG.arc.y, 8, 0.2, 2.6); ctx.stroke();
  }
  ctx.restore();
}
function keepLife(tm, low, hz) {
  ctx.strokeStyle = '#2a1420'; ctx.lineWidth = 1.6; ctx.beginPath();
  const nb = low ? 4 : 9;
  for (let i = 0; i < nb; i++) {
    const bx = ((tm * (18 + (i % 4) * 6) + i * 48) % (W + 50)) - 20;
    const by = H * (0.05 + (i % 4) * 0.035);
    const f = Math.sin(tm * 7 + i) * 4;
    ctx.moveTo(bx - 7, by + f); ctx.quadraticCurveTo(bx - 2, by - 4, bx, by); ctx.quadraticCurveTo(bx + 2, by - 4, bx + 7, by + f);
  }
  ctx.stroke();
  const knight = (x, y, s, ang) => {
    ctx.fillStyle = '#c5ced8'; ctx.fillRect(x - s * 0.28, y - s, s * 0.56, s * 0.72);
    ctx.beginPath(); ctx.arc(x, y - s * 1.15, s * 0.26, 0, 7); ctx.fill();
    ctx.fillStyle = '#e7b04a'; ctx.fillRect(x - s * 0.3, y - s * 1.28, s * 0.6, s * 0.07);
    ctx.save(); ctx.translate(x + s * 0.15, y - s * 0.55); ctx.rotate(ang);
    ctx.fillStyle = '#eef3f8'; ctx.fillRect(-1, -s * 0.85, 2.2, s * 0.85);
    ctx.restore();
  };
  const gy = hz + H * 0.02;
  // sparring pair on the left of the yard
  const sw = Math.sin(tm * 3.1) * 1.05;
  knight(W * 0.08, gy, 16, -0.5 + sw);
  knight(W * 0.08 + 30, gy, 16, Math.PI + 0.5 - sw);
  // pell
  const dx = W * 0.7, dy = gy;
  ctx.fillStyle = '#6a4228'; ctx.fillRect(dx, dy - 28, 4, 28);
  ctx.fillStyle = '#e6d2a8'; ctx.beginPath(); ctx.arc(dx + 2, dy - 32, 6, 0, 7); ctx.fill();
  knight(dx - 24, dy, 16, -0.3 - Math.abs(Math.sin(tm * 2.6)) * 1.15);
  // archery
  const ax = W * 0.9, ay = gy - 4;
  knight(ax, ay, 15, -1.15);
  ctx.strokeStyle = '#6a4228'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(ax + 8, ay - 18, 9, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.arc(ax - 36, ay - 20, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#c4323c'; ctx.beginPath(); ctx.arc(ax - 36, ay - 20, 3, 0, 7); ctx.fill();
  const u = (tm * 0.45) % 1;
  ctx.strokeStyle = '#f4f7fb'; ctx.lineWidth = 1.2; ctx.beginPath();
  ctx.moveTo(ax + 6 - u * 34, ay - 18); ctx.lineTo(ax + 14 - u * 34, ay - 18); ctx.stroke();
  // distant joust along the hill
  const jp = (tm * 0.035) % 1, jx = -20 + jp * (W + 40), jy = hz - H * 0.07;
  const mount = (x, dir) => {
    ctx.fillStyle = 'rgba(40,18,28,0.92)';
    ctx.fillRect(x, jy, 18, 6);
    ctx.fillRect(x + (dir > 0 ? 14 : -2), jy - 8, 4, 10);
    const g = Math.sin(tm * 9) * 2;
    ctx.fillRect(x + 2, jy + 5, 2, 5 + g); ctx.fillRect(x + 12, jy + 5, 2, 5 - g);
    ctx.fillRect(x + (dir > 0 ? 6 : 4), jy - 12, 5, 5);
  };
  mount(jx, 1); mount(jx + 26, -1);
}

// ---- 10. TOMORROW PARK (retrofuturist 1950s/60s theme park)
// v35: rich parallax backdrops. Big shapes read through the board glass. No words, so cells never slice a title.
// Reduce Motion freezes the moving parts. Low detail drops the small crowds.
function bgPark(t) {
  const dt = bgDt(16, t), hz = H * 0.62, tm = RM() ? 0 : t, ddt = RM() ? 0 : dt, low = fxLow();
  ctx.drawImage(lay('park', W, H, (x) => {
    x.fillStyle = lgx(x, 0, hz, [[0, '#12061f'], [0.35, '#4a1468'], [0.7, '#ff4f9a'], [1, '#ffd27a']]); x.fillRect(0, 0, W, hz + 2);
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.3 + hash(i) * 0.6) + ')'; x.fillRect(hash(i * 3.1) * W, hash(i * 7.7) * hz * 0.55, 1.5, 1.5); }
    const px = W * 0.8, py = H * 0.12, pr = Math.min(W, H) * 0.1;
    x.fillStyle = rgx(x, px, py, pr * 0.2, pr * 1.4, [[0, '#ffe9a8'], [1, '#ff8a3d']]); x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,220,160,0.9)'; x.lineWidth = 6; x.beginPath(); x.ellipse(px, py, pr * 1.9, pr * 0.36, -0.45, 0, 7); x.stroke();
    x.fillStyle = lgx(x, hz, H, [[0, '#f6c27a'], [0.45, '#e06a96'], [1, '#5a2068']]); x.fillRect(0, hz, W, H - hz);
    x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 2;
    for (let i = -6; i <= 8; i++) { x.beginPath(); x.moveTo(W * 0.5 + i * 28, hz); x.lineTo(W * 0.5 + i * W * 0.18, H); x.stroke(); }
    // googie arches and a star marquee, no lettering
    const arch = (bx, by, w, h, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(bx - w, by); x.quadraticCurveTo(bx, by - h, bx + w, by); x.lineTo(bx + w * 0.72, by); x.quadraticCurveTo(bx, by - h * 0.62, bx - w * 0.72, by); x.fill(); };
    arch(W * 0.18, hz + 4, W * 0.16, H * 0.1, '#7cf7ff'); arch(W * 0.78, hz + 10, W * 0.14, H * 0.08, '#ffe66d');
    x.fillStyle = '#1a0a28'; x.beginPath(); x.moveTo(W * 0.38, hz - 8); x.lineTo(W * 0.62, hz - 8); x.lineTo(W * 0.58, hz - H * 0.07); x.lineTo(W * 0.42, hz - H * 0.07); x.fill();
    x.fillStyle = '#ff4fd8'; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(W * 0.44 + i * W * 0.025, hz - H * 0.045, 3, 0, 7); x.fill(); }
    x.fillStyle = '#ffe66d'; x.beginPath();
    const sx = W * 0.5, sy = hz - H * 0.11; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 6 : 14; x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
    x.closePath(); x.fill();
    // coaster supports and ferris tower
    x.strokeStyle = '#f4fbff'; x.lineWidth = 3;
    x.beginPath(); for (let px2 = 0; px2 <= W; px2 += 16) { const y = H * 0.2 + Math.sin(px2 * 0.018) * 22; if (px2) x.lineTo(px2, y); else x.moveTo(px2, y); } x.stroke();
    for (let i = 0; i < 6; i++) { const px2 = i / 5 * W, y = H * 0.2 + Math.sin(px2 * 0.018) * 22; x.beginPath(); x.moveTo(px2, y); x.lineTo(px2 + 8, hz); x.stroke(); }
    x.fillStyle = '#d7e2ee'; x.fillRect(W * 0.2 - 6, hz - H * 0.28, 12, H * 0.28);
  }), 0, 0, W, H);
  // far skyline, slow parallax
  const far = lay('parkfar', W * 2, H * 0.28, (x) => {
    x.clearRect(0, 0, W * 2, H * 0.28);
    for (let i = 0; i < 18; i++) {
      const bx = i * (W * 2 / 18), bh = H * (0.08 + hash(i * 2.2) * 0.16), bw = 28 + hash(i * 5) * 36;
      x.fillStyle = i % 2 ? '#2a0a40' : '#3a1458';
      x.beginPath(); x.moveTo(bx, H * 0.28); x.lineTo(bx, H * 0.28 - bh); x.quadraticCurveTo(bx + bw * 0.5, H * 0.28 - bh - 18, bx + bw, H * 0.28 - bh * 0.7); x.lineTo(bx + bw, H * 0.28); x.fill();
      x.fillStyle = i % 3 ? '#ff4fd8' : '#7cf7ff'; x.fillRect(bx + bw * 0.3, H * 0.28 - bh * 0.55, 8, 6);
    }
  });
  const off = (tm * 12) % (W * 2);
  ctx.drawImage(far, -off, hz - H * 0.26, W * 2, H * 0.28); ctx.drawImage(far, W * 2 - off, hz - H * 0.26, W * 2, H * 0.28);
  // ferris wheel
  const wcx = W * 0.22, wcy = hz - H * 0.16, wr = Math.min(W, H) * 0.11, wang = tm * 0.35;
  ctx.save(); ctx.translate(wcx, wcy); ctx.rotate(wang);
  ctx.strokeStyle = '#f7fbff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, wr, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * wr, Math.sin(a) * wr); ctx.stroke(); }
  ctx.restore();
  for (let i = 0; i < 8; i++) { const a = wang + i / 8 * Math.PI * 2, gx = wcx + Math.cos(a) * wr, gy = wcy + Math.sin(a) * wr; ctx.fillStyle = i % 2 ? '#ff4fd8' : '#7cf7ff'; ctx.fillRect(gx - 7, gy - 2, 14, 9); ctx.fillStyle = '#1a1030'; ctx.fillRect(gx - 5, gy, 4, 4); }
  // spinning rocket ride
  const rang = tm * (low ? 0.9 : 1.7), pxv = W * 0.08, pyv = hz - 10;
  ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(pxv, pyv); ctx.lineTo(pxv + Math.cos(rang) * 54, pyv + Math.sin(rang) * 26); ctx.stroke();
  ctx.save(); ctx.translate(pxv + Math.cos(rang) * 54, pyv + Math.sin(rang) * 26); ctx.rotate(rang + Math.PI / 2);
  ctx.fillStyle = '#f4fbff'; ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.fill();
  ctx.fillStyle = '#ff4d6a'; ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(-14, 12); ctx.lineTo(-4, 8); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(14, 12); ctx.lineTo(4, 8); ctx.fill();
  ctx.fillStyle = '#7cf7ff'; ctx.beginPath(); ctx.arc(0, -4, 3, 0, 7); ctx.fill(); ctx.restore();
  // flying saucers in the upper sky
  for (let i = 0; i < (low ? 1 : 2); i++) {
    const sx = ((tm * (28 + i * 14) + i * W * 0.4) % (W + 80)) - 40, sy = H * (0.1 + i * 0.08) + Math.sin(tm * 1.4 + i) * 6;
    ctx.fillStyle = 'rgba(180,255,250,0.85)'; ctx.beginPath(); ctx.ellipse(sx, sy, 22, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#dff'; ctx.beginPath(); ctx.ellipse(sx, sy - 4, 10, 6, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = i ? '#ff4fd8' : '#ffe66d'; ctx.beginPath(); ctx.arc(sx - 8, sy + 1, 2, 0, 7); ctx.arc(sx, sy + 2, 2, 0, 7); ctx.arc(sx + 8, sy + 1, 2, 0, 7); ctx.fill();
  }
  // coaster cars
  for (let c = 0; c < (low ? 2 : 4); c++) {
    const u = (tm * 0.14 + c * 0.22) % 1, cx = u * W, cy = H * 0.2 + Math.sin(cx * 0.018) * 22;
    ctx.fillStyle = ['#ff4fd8', '#7cf7ff', '#ffe66d', '#ff8a3d'][c]; ctx.fillRect(cx - 8, cy - 10, 16, 8);
    ctx.fillStyle = '#1a1030'; ctx.fillRect(cx - 5, cy - 8, 3, 3); ctx.fillRect(cx + 1, cy - 8, 3, 3);
  }
  // monorail
  ctx.strokeStyle = '#f4fbff'; ctx.lineWidth = 4; ctx.beginPath();
  for (let x = 0; x <= W; x += 14) { const y = H * 0.34 + Math.sin(x * 0.01) * 8; if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
  const mu = (tm * 0.12) % 1, mx = mu * (W + 60) - 30, my = H * 0.34 + Math.sin(mx * 0.01) * 8;
  ctx.fillStyle = '#7cf7ff'; ctx.fillRect(mx - 20, my - 12, 40, 10); ctx.fillStyle = '#ff4fd8'; ctx.fillRect(mx - 12, my - 10, 8, 5); ctx.fillStyle = '#ffe66d'; ctx.fillRect(mx + 2, my - 10, 8, 5);
  // balloons along the left edge, where the board does not cover them
  for (let i = 0; i < 5; i++) {
    const bx = 8 + (i % 2) * 14, by = H * (0.2 + i * 0.1) + Math.sin(tm * 1.2 + i) * 6;
    ctx.fillStyle = ['#ff4fd8', '#7cf7ff', '#ffe66d', '#ff8a3d', '#b388ff'][i]; ctx.beginPath(); ctx.ellipse(bx, by, 7, 9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by + 9); ctx.lineTo(bx, by + 22); ctx.stroke();
  }
  // crowds and robots on the plaza
  const nC = low ? 6 : 14;
  if (!BG.crowd || BG.crowd.length !== nC) BG.crowd = Array.from({ length: nC }, (_, i) => ({ x: hash(i * 3.3) * W, v: 12 + hash(i * 1.7) * 18, k: i % 5, bob: hash(i) * 6 }));
  for (const p of BG.crowd) {
    p.x += p.v * ddt; if (p.x > W + 16) p.x = -16;
    const y = H * (0.86 + (p.k % 2) * 0.045) + Math.sin(tm * 3 + p.bob) * 1, leg = RM() ? 0 : Math.sin(tm * 6 + p.x * 0.05) * 3;
    if (p.k === 0) { // robot
      ctx.fillStyle = '#d5dee8'; ctx.fillRect(p.x - 5, y - 16, 10, 10); ctx.fillStyle = '#7cf7ff'; ctx.fillRect(p.x - 3, y - 14, 6, 3);
      ctx.fillStyle = '#b7c3d0'; ctx.fillRect(p.x - 4, y - 6, 3, 6 + leg); ctx.fillRect(p.x + 1, y - 6, 3, 6 - leg);
    } else {
      ctx.fillStyle = ['#ff8a3d', '#ff4fd8', '#7cf7ff', '#ffe66d'][p.k - 1]; ctx.beginPath(); ctx.arc(p.x, y - 16, 4, 0, 7); ctx.fill();
      ctx.fillRect(p.x - 3, y - 12, 6, 8); ctx.fillRect(p.x - 3, y - 4, 2, 6 + leg); ctx.fillRect(p.x + 1, y - 4, 2, 6 - leg);
    }
  }
  parkLife(tm, low);
  // fireworks, sky only, one or two at a time
  BG.fw = BG.fw || [];
  if (!RM() && !low && BG.fw.length < 2 && Math.random() < ddt * 0.25) BG.fw.push({ x: rand(0.15, 0.8) * W, y: rand(0.06, 0.22) * H, t: 0, c: ['#ff4fd8', '#7cf7ff', '#ffe66d'][(Math.random() * 3) | 0] });
  for (let i = BG.fw.length - 1; i >= 0; i--) {
    const f = BG.fw[i]; f.t += ddt; if (f.t > 1.1) { BG.fw.splice(i, 1); continue; }
    const k = f.t / 1.1; ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2;
    for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 2, r = 8 + k * 36; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(ang) * r * 0.4, f.y + Math.sin(ang) * r * 0.4); ctx.lineTo(f.x + Math.cos(ang) * r, f.y + Math.sin(ang) * r); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
function bgSea(t) {
  const dt = bgDt(17, t), fy = H * 0.78, tm = RM() ? 0 : t, ddt = RM() ? 0 : dt, low = fxLow();
  ctx.drawImage(lay('sea60', W, H, (x) => {
    x.fillStyle = lgx(x, 0, H, [[0, '#ffd0ea'], [0.22, '#f29ad8'], [0.5, '#6ec8e0'], [0.78, '#3150a0'], [1, '#1a1038']]); x.fillRect(0, 0, W, H);
    x.fillStyle = rgx(x, W * 0.5, 0, 10, W * 0.55, [[0, 'rgba(255,255,230,0.85)'], [1, 'rgba(255,255,230,0)']]); x.fillRect(0, 0, W, H * 0.5);
    x.strokeStyle = 'rgba(190,255,245,0.35)'; x.lineWidth = 1.4;
    for (let i = 0; i <= 12; i++) { const xx = i / 12 * W; x.beginPath(); x.moveTo(W * 0.5 + (xx - W * 0.5) * 0.12, fy); x.lineTo(xx, H); x.stroke(); }
    for (let k = 0; k < 6; k++) { const y = fy + (H - fy) * (k / 6) * (k / 6); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    // coral garden
    const coral = (bx, by, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx - 16, by - 30, bx - 8, by - 48); x.quadraticCurveTo(bx, by - 28, bx + 10, by - 52); x.quadraticCurveTo(bx + 6, by - 24, bx + 18, by - 40); x.lineTo(bx + 8, by); x.fill(); };
    coral(W * 0.08, H * 0.92, '#ff8ad4'); coral(W * 0.3, H * 0.95, '#7dfff0'); coral(W * 0.55, H * 0.93, '#c9a6ff'); coral(W * 0.82, H * 0.94, '#ffb3c1'); coral(W * 0.68, H * 0.97, '#7ef0e2');
    // sunken car
    x.fillStyle = '#f4a0c8'; x.beginPath(); x.moveTo(W * 0.12, fy - 8); x.lineTo(W * 0.28, fy - 14); x.lineTo(W * 0.3, fy + 8); x.lineTo(W * 0.1, fy + 10); x.fill();
    x.fillStyle = '#9ee7ef'; x.fillRect(W * 0.16, fy - 12, 22, 10); x.fillStyle = '#222'; x.beginPath(); x.arc(W * 0.16, fy + 8, 6, 0, 7); x.arc(W * 0.26, fy + 8, 6, 0, 7); x.fill();
    // jukebox: colored discs, no words
    const jx = W * 0.42, jy = fy - 6;
    x.fillStyle = '#f7d48a'; x.fillRect(jx, jy - 36, 28, 40); x.fillStyle = '#7ef0e2'; x.beginPath(); x.moveTo(jx, jy - 36); x.quadraticCurveTo(jx + 14, jy - 52, jx + 28, jy - 36); x.fill();
    x.fillStyle = '#ff4fd8'; x.beginPath(); x.arc(jx + 10, jy - 16, 6, 0, 7); x.fill(); x.fillStyle = '#7cf7ff'; x.beginPath(); x.arc(jx + 20, jy - 14, 5, 0, 7); x.fill();
    // treasure
    x.fillStyle = '#e6b84a'; x.fillRect(W * 0.7, fy + 4, 26, 16); x.fillStyle = '#fff1c4'; x.fillRect(W * 0.7, fy + 2, 26, 5); x.fillStyle = '#ff4fd8'; x.fillRect(W * 0.8, fy + 8, 4, 6);
    // diner with a star, not a word
    const dx = W * 0.84, dy = fy - 2;
    x.fillStyle = '#f7c1e4'; x.beginPath(); x.moveTo(dx - 40, dy); x.quadraticCurveTo(dx, dy - 36, dx + 44, dy); x.lineTo(dx + 36, dy + 6); x.quadraticCurveTo(dx, dy - 22, dx - 34, dy + 6); x.fill();
    x.fillStyle = '#7ef0e2'; x.fillRect(dx - 24, dy - 2, 48, 22); x.fillStyle = '#fff'; x.fillRect(dx - 16, dy + 2, 12, 12); x.fillRect(dx + 4, dy + 2, 12, 12);
    x.fillStyle = '#ffe66d'; x.beginPath(); const ss = 8; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 3 : ss; x.lineTo(dx + Math.cos(a) * r, dy - 18 + Math.sin(a) * r); } x.closePath(); x.fill();
  }), 0, 0, W, H);
  // swaying kelp
  ctx.strokeStyle = '#3d8f6a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const bx = hash(i * 6.1) * W, sway = Math.sin(tm * 1.3 + i) * 14;
    ctx.beginPath(); ctx.moveTo(bx, H); ctx.quadraticCurveTo(bx + sway, H * 0.86, bx + sway * 0.4, H * 0.72); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  seaTowers(tm, ddt, low);
  // light rays
  if (!low) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) { const x0 = W * (0.2 + k * 0.18) + Math.sin(tm * 0.2 + k) * 12; ctx.fillStyle = 'rgba(255,230,250,0.05)'; ctx.beginPath(); ctx.moveTo(x0 - 8, 0); ctx.lineTo(x0 + 8, 0); ctx.lineTo(x0 + 30, H * 0.7); ctx.lineTo(x0 - 24, H * 0.7); ctx.fill(); }
    ctx.restore(); }
  // fish schools
  const ns = low ? 1 : 2;
  if (!BG.schools || BG.schools.length !== ns) BG.schools = Array.from({ length: ns }, (_, i) => ({ x: i * W * 0.5, y: H * (0.35 + i * 0.18), d: i ? -1 : 1, n: low ? 5 : 8 }));
  for (const s of BG.schools) {
    s.x += s.d * 28 * ddt; if (s.x > W + 40) s.x = -40; if (s.x < -40) s.x = W + 40;
    for (let i = 0; i < s.n; i++) {
      const fx = s.x + (i % 4) * 14 * s.d, fy = s.y + Math.floor(i / 4) * 10 + Math.sin(tm * 3 + i) * 3;
      ctx.fillStyle = i % 2 ? '#ffd0ea' : '#b8fff6'; ctx.beginPath(); ctx.ellipse(fx, fy, 7, 3.2, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - s.d * 6, fy); ctx.lineTo(fx - s.d * 11, fy - 3); ctx.lineTo(fx - s.d * 11, fy + 3); ctx.fill();
    }
  }
  // turtles
  for (let i = 0; i < (low ? 1 : 2); i++) {
    const tx = ((tm * (16 + i * 8) + i * W * 0.5) % (W + 70)) - 30, ty = H * (0.48 + i * 0.16) + Math.sin(tm * 0.8 + i) * 8;
    ctx.fillStyle = '#7dcea0'; ctx.beginPath(); ctx.ellipse(tx, ty, 16, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3d6b4f'; ctx.beginPath(); ctx.ellipse(tx, ty, 10, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c8f0d4'; ctx.beginPath(); ctx.arc(tx + 12, ty - 2, 4, 0, 7); ctx.fill();
    const fl = RM() ? 0 : Math.sin(tm * 3 + i) * 4; ctx.strokeStyle = '#7dcea0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx - 4, ty); ctx.lineTo(tx - 12, ty + 6 + fl); ctx.moveTo(tx + 4, ty); ctx.lineTo(tx + 10, ty + 6 - fl); ctx.stroke();
  }
  // more jellyfish
  const nj = low ? 3 : 6;
  if (!BG.jellies || BG.jellies.length < nj) BG.jellies = Array.from({ length: nj }, (_, i) => ({ x: hash(i * 2.2) * W, y: hash(i * 5.1) * H, s: 0.55 + hash(i) * 0.6, p: i, c: ['rgba(255,170,220,1)', 'rgba(150,255,230,1)', 'rgba(196,170,255,1)'][i % 3] }));
  for (const j of BG.jellies) {
    j.y -= (10 + Math.sin(tm + j.p)) * ddt * 0.35; j.x += Math.sin(tm * 0.5 + j.p) * 12 * ddt;
    if (j.y < -30) { j.y = H + 20; j.x = Math.random() * W; }
    const r = 12 * j.s, pulse = 0.5 + 0.5 * Math.sin(tm * 2 + j.p);
    ctx.fillStyle = j.c.replace('1)', '0.5)'); ctx.beginPath(); ctx.ellipse(j.x, j.y, r, r * (0.7 - pulse * 0.1), 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = j.c.replace('1)', '0.4)'); ctx.lineWidth = 1; ctx.beginPath();
    for (let q = 0; q < 4; q++) { const tx = j.x + (q - 1.5) * r * 0.4; ctx.moveTo(tx, j.y); ctx.quadraticCurveTo(tx + Math.sin(tm * 3 + q) * 4, j.y + 12 * j.s, tx, j.y + 22 * j.s); }
    ctx.stroke();
  }
  // manta ray
  const mx = ((tm * 36) % (W + 120)) - 60, my = H * 0.3 + Math.sin(tm * 0.6) * 12;
  ctx.fillStyle = 'rgba(80,60,120,0.85)'; ctx.beginPath(); ctx.moveTo(mx - 28, my); ctx.quadraticCurveTo(mx, my - 16, mx + 28, my); ctx.quadraticCurveTo(mx, my + 8, mx - 28, my); ctx.fill();
  ctx.fillStyle = 'rgba(255,180,220,0.8)'; ctx.beginPath(); ctx.ellipse(mx + 18, my - 1, 6, 3, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(80,60,120,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 10, my); ctx.quadraticCurveTo(mx - 20, my + 18 + Math.sin(tm * 2) * 6, mx - 8, my + 28); ctx.stroke();
  // submarine
  const sx = W - ((tm * 22) % (W + 140)), sy = H * 0.58 + Math.sin(tm * 0.7) * 10;
  ctx.fillStyle = '#f2d391'; ctx.beginPath(); ctx.ellipse(sx, sy, 36, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#d7b56a'; ctx.fillRect(sx - 10, sy - 22, 16, 12); ctx.fillStyle = '#7ef0e2'; ctx.fillRect(sx - 6, sy - 18, 8, 6);
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(sx + 22, sy - 2, 4, 0, 7); ctx.fill();
  const prop = RM() ? 0.4 : Math.sin(tm * 12);
  ctx.strokeStyle = '#eee'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx - 36, sy - 6 * prop); ctx.lineTo(sx - 36, sy + 6 * prop); ctx.stroke();
  // bubbles
  if ((BG.seaBub || []).length < (low ? 10 : 24) && Math.random() < ddt * 6) BG.seaBub.push({ x: rand(0.05, 0.95) * W, y: H * 0.92, r: rand(1.5, 6), v: rand(16, 42), p: rand(0, 6) });
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.1; ctx.beginPath();
  for (let i = (BG.seaBub || []).length - 1; i >= 0; i--) { const b = BG.seaBub[i]; b.y -= b.v * ddt; b.x += Math.sin(tm * 2 + b.p) * 10 * ddt; if (b.y < -8) { BG.seaBub.splice(i, 1); continue; } ctx.moveTo(b.x + b.r, b.y); ctx.arc(b.x, b.y, b.r, 0, 7); }
  ctx.stroke();
  seaLife(tm, ddt, low, fy);
  seaShops(tm);
  seaCrew(tm, low);
  seaWeld(ddt);
  if (g.boss && g.boss.kind === 'maw') {
    const F = miniAnim('maw', dt);
    if (F.gone < 1) {
      const c = mawCruise(tm), s = Math.min(W, H) * 0.15 * c.z;
      const bx = L.bx, by = L.by, bw = L.cell * COLS, bh = L.cell * VIS;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H);
      if (L.cell) ctx.rect(bx, by, bw, bh);
      ctx.clip('evenodd');
      paintMaw(ctx, tm, F, s, c.x, c.y, true, { a: c.a, close: c.close });
      if (ddt && g.boss.hp > 0 && state === 'play' && !paused) {
        if (c.close > 0.8 && !BG.mawIn) { BG.mawIn = 1; sfx.growl('roar'); }
        if (c.close < 0.35) BG.mawIn = 0;
        BG.glideT = (BG.glideT || 0) + ddt;
        if (BG.glideT > 3.6) { BG.glideT = 0; sfx.glide(); }
      }
      ctx.restore();
      if (L.cell) {
        ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
        paintMaw(ctx, tm, F, s, c.x, c.y, true, { a: c.a * 0.22, close: 0 });
        ctx.restore();
      }
    }
  }
}
function bgCastle(t) {
  const dt = bgDt(18, t), hz = H * 0.58, wy = H * 0.8, tm = RM() ? 0 : t, ddt = RM() ? 0 : dt, low = fxLow();
  ctx.drawImage(lay('keep', W, H, (x) => {
    x.fillStyle = lgx(x, 0, hz, [[0, '#24143f'], [0.4, '#b03a48'], [0.72, '#ff7a3a'], [1, '#ffd27a']]); x.fillRect(0, 0, W, hz + 2);
    for (let i = 0; i < 28; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.35 + hash(i * 2) * 0.5) + ')'; x.fillRect(hash(i * 4.4) * W, hash(i * 8.8) * hz * 0.45, 1.4, 1.4); }
    // moon opposite the sun
    const mx = W * 0.16, my = H * 0.14, mr = Math.min(W, H) * 0.06;
    x.fillStyle = '#f4e7c5'; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill(); x.fillStyle = '#c4474e'; x.beginPath(); x.arc(mx + mr * 0.35, my - mr * 0.1, mr * 0.85, 0, 7); x.fill();
    const sx = W * 0.78, sy = H * 0.2, r = Math.min(W, H) * 0.08;
    x.fillStyle = rgx(x, sx, sy, r * 0.2, r * 3, [[0, 'rgba(255,236,180,0.95)'], [1, 'rgba(255,236,180,0)']]); x.fillRect(sx - r * 3, sy - r * 3, r * 6, r * 6);
    x.fillStyle = '#ffe7a8'; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
    // layered hills and a distant village
    x.fillStyle = '#8a4060'; x.beginPath(); x.moveTo(0, hz - H * 0.02); x.quadraticCurveTo(W * 0.3, hz - H * 0.1, W * 0.7, hz - H * 0.03); x.lineTo(W, hz); x.lineTo(0, hz); x.fill();
    x.fillStyle = '#6a3048'; x.beginPath(); x.moveTo(0, hz); x.quadraticCurveTo(W * 0.35, hz - H * 0.05, W, hz + H * 0.02); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.fillStyle = '#3a2030';
    for (let i = 0; i < 7; i++) { const bx = W * (0.05 + i * 0.09), bh = 10 + hash(i) * 14; x.fillRect(bx, hz - H * 0.06 - bh, 8 + hash(i * 3) * 8, bh); x.beginPath(); x.moveTo(bx - 3, hz - H * 0.06 - bh); x.lineTo(bx + 6, hz - H * 0.06 - bh - 8); x.lineTo(bx + 14, hz - H * 0.06 - bh); x.fill(); }
    x.fillStyle = lgx(x, wy, H, [[0, '#3e6d86'], [1, '#1a3048']]); x.fillRect(0, wy, W, H - wy);
    x.fillStyle = '#8d8478'; x.fillRect(W * 0.16, hz - H * 0.18, W * 0.68, H * 0.18 + (wy - hz));
    x.fillStyle = '#6e675e'; x.fillRect(W * 0.16, wy - 18, W * 0.68, 18);
    const tower = (tx, th) => {
      x.fillStyle = '#7c756c'; x.fillRect(tx, hz - th, 48, th + (wy - hz));
      for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#6a635c' : '#948c82'; x.fillRect(tx + i * 12, hz - th - 16, 10, 16); }
      x.fillStyle = '#2a241c'; x.fillRect(tx + 16, hz - th + 30, 14, 20);
    };
    tower(W * 0.08, H * 0.3); tower(W * 0.78, H * 0.26);
    x.fillStyle = '#948c82'; for (let i = 0; i < 9; i++) x.fillRect(W * 0.24 + i * W * 0.055, hz - H * 0.18 - 12, W * 0.026, 12);
    x.fillStyle = '#3a2a22'; x.beginPath(); x.moveTo(W * 0.44, wy - 8); x.lineTo(W * 0.44, hz + 8); x.quadraticCurveTo(W * 0.5, hz - 10, W * 0.56, hz + 8); x.lineTo(W * 0.56, wy - 8); x.fill();
    // drawbridge deck
    x.fillStyle = '#6a4228'; x.beginPath(); x.moveTo(W * 0.42, wy - 4); x.lineTo(W * 0.58, wy - 4); x.lineTo(W * 0.55, wy + H * 0.07); x.lineTo(W * 0.45, wy + H * 0.07); x.fill();
    x.strokeStyle = '#3a2414'; x.lineWidth = 2; x.beginPath(); x.moveTo(W * 0.44, wy - 4); x.lineTo(W * 0.46, wy + H * 0.06); x.moveTo(W * 0.56, wy - 4); x.lineTo(W * 0.54, wy + H * 0.06); x.stroke();
  }), 0, 0, W, H);
  // a nearer hill village sliding very slowly (parallax)
  const vill = lay('keepvill', W * 2, H * 0.12, (x) => {
    x.clearRect(0, 0, W * 2, H * 0.12);
    x.fillStyle = '#4a2840';
    for (let i = 0; i < 14; i++) { const bx = i * (W * 2 / 14), bh = 8 + hash(i * 1.3) * 16; x.fillRect(bx, H * 0.12 - bh, 14, bh); x.beginPath(); x.moveTo(bx - 2, H * 0.12 - bh); x.lineTo(bx + 7, H * 0.12 - bh - 7); x.lineTo(bx + 16, H * 0.12 - bh); x.fill(); }
  });
  const voff = (tm * 6) % (W * 2);
  ctx.drawImage(vill, -voff, hz - H * 0.12, W * 2, H * 0.12); ctx.drawImage(vill, W * 2 - voff, hz - H * 0.12, W * 2, H * 0.12);
  // flags
  [[W * 0.12, hz - H * 0.28], [W * 0.82, hz - H * 0.24], [W * 0.36, hz - H * 0.18], [W * 0.62, hz - H * 0.18]].forEach(([bx, by], i) => {
    const sway = Math.sin(tm * 1.4 + i) * 7;
    ctx.fillStyle = ['#c4323c', '#1d4e89', '#e6b84a', '#c4323c'][i];
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 16 + sway, by + 10, bx + sway * 0.3, by + 28); ctx.lineTo(bx + 4, by + 28); ctx.quadraticCurveTo(bx + 12 + sway, by + 12, bx + 4, by); ctx.fill();
  });
  // birds
  ctx.strokeStyle = '#2a1420'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i < (low ? 3 : 6); i++) {
    const bx = ((tm * (20 + i * 4) + i * 60) % (W + 40)) - 20, by = H * (0.08 + (i % 3) * 0.05), f = RM() ? 0 : Math.sin(tm * 8 + i) * 4;
    ctx.moveTo(bx - 6, by + f); ctx.quadraticCurveTo(bx - 2, by - 3, bx, by); ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + f);
  }
  ctx.stroke();
  // guards pacing the wall
  for (let i = 0; i < 2; i++) {
    const gx = W * (0.3 + i * 0.28) + Math.sin(tm * 0.4 + i) * (RM() ? 0 : 24), gy = hz - H * 0.18;
    ctx.fillStyle = '#c5ced8'; ctx.fillRect(gx - 4, gy - 16, 8, 12); ctx.fillStyle = '#e7b04a'; ctx.fillRect(gx - 5, gy - 22, 10, 4);
    ctx.fillStyle = '#f0d2b0'; ctx.beginPath(); ctx.arc(gx, gy - 24, 4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx + 4, gy - 12); ctx.lineTo(gx + 4, gy - 26); ctx.stroke();
  }
  // dragon silhouette, a slow pass across the sunset
  const dp = RM() ? -1 : (tm % 28) / 28;
  if (dp > 0.05 && dp < 0.85) {
    const dx = -40 + dp * (W + 80), dy = H * 0.16 + Math.sin(dp * 6) * 10;
    ctx.save(); ctx.translate(dx, dy); ctx.scale(1.1, 1.1);
    ctx.fillStyle = 'rgba(40,16,28,0.9)';
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 7, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, -2); ctx.lineTo(28, -8); ctx.lineTo(18, 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.quadraticCurveTo(-4, -18, 6, -6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.quadraticCurveTo(-36, Math.sin(tm * 4) * 8, -28, 10); ctx.lineTo(-16, 2); ctx.fill();
    ctx.restore();
  }
  // torches
  [[W * 0.28, hz - 4], [W * 0.66, hz], [W * 0.14, hz + H * 0.06], [W * 0.86, hz + H * 0.05]].forEach(([fx, fy], i) => {
    ctx.fillStyle = '#4a3424'; ctx.fillRect(fx - 2, fy, 4, 14);
    const h = RM() ? 11 : 10 + Math.sin(t * 9 + i) * 3;
    ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.ellipse(fx, fy - h * 0.35, 4, h * 0.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff1c4'; ctx.beginPath(); ctx.ellipse(fx, fy - 3, 1.6, 4, 0, 0, 7); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let x = 0; x <= W; x += 12) { const y = wy + 6 + Math.sin(x * 0.04 + tm * 1.4) * 2; if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.stroke();
  keepLife(tm, low, hz);
  paintSolaris(ctx, W * 0.34, hz + H * 0.02, Math.min(W, H) * 0.072, solJaw(), tm || t);
}

const BGS = [bgTropical, bgSewer, bgMetro, bgStorm, bgHole, bgNeon, bgCandy, bgArcade, bgDesert, bgAbyss, bgCaverns, bgClockwork, bgHaunted, bgTomb, bgPier, bgBillabong, bgPark, bgSea, bgCastle];
let bgCur = 5, bgPrev = 5, bgFade = 0;
let bgHold = null;
function drawBG(t) {
  if (qual >= 2) {
    if (!bgHold || bgHold.w !== W || bgHold.h !== H || bgHold.dpr !== DPR) {
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
      bgHold = { c, x: c.getContext('2d'), w: W, h: H, dpr: DPR, t: -1, n: 0 };
    }
    bgHold.n++;
    if (bgHold.t < 0 || bgHold.n % 2 === 1) {
      const prev = ctx; ctx = bgHold.x;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (bgFade > 0) { BGS[bgPrev](t); ctx.globalAlpha = 1 - bgFade; BGS[bgCur](t); ctx.globalAlpha = 1; }
      else BGS[bgCur](t);
      ctx = prev; bgHold.t = t;
    }
    ctx.drawImage(bgHold.c, 0, 0, W, H);
    return;
  }
  if (bgFade > 0) { BGS[bgPrev](t); ctx.globalAlpha = 1 - bgFade; BGS[bgCur](t); ctx.globalAlpha = 1; }
  else BGS[bgCur](t);
}
function setBG(i) { if (i === bgCur) return; bgPrev = bgCur; bgCur = i; bgFade = 1; }
// ---------------------------------------------------------------- effects
const P = [], MAXP = 700, FT = [], BURSTS = [], RINGS = [], TRAILS = [], TUMBLE = [];
const PPOOL = [], FPOOL = [], BPOOL = [], RPOOL = [];
function ring(x, y, r, t, color) {
  const o = RPOOL.pop() || {};
  o.x = x; o.y = y; o.r = r; o.t = t; o.color = color;
  RINGS.push(o);
}
let shakeT = 0, shakeD = 1, shakeM = 0, flashA = 0, hurtA = 0, banner = null;
// v28 FIRE trails: hard drops (and very fast soft drops) leave a flickering flame streak - white-yellow core -> orange -> red ->
// smoke - with rising embers, a heat glow and a small flame burst on impact. Capped for phones, thinner in low detail, off with reduce motion.
const FIRE_T = 0.5, FIRE_CAP = 28;
function fireTrail(x, y1, y2, w, color, soft) {
  if (RM() || y2 - y1 < 2) return; if (TRAILS.length >= FIRE_CAP) TRAILS.shift();
  TRAILS.push({ x, y1, y2, w, t: 0, color, soft, life: soft ? 0.3 : FIRE_T, seed: Math.random() * 9 });
  const n = soft ? (fxLow() ? 0 : 1) : (fxLow() ? 2 : 5);
  for (let i = 0; i < n; i++) part(x + w * rand(0.25, 0.75), rand(y1, y2), rand(-25, 25), rand(-120, -40), rand(0.35, 0.8), rand(1.5, 3.2), '#ffb030', -160, 5);
}
function softTrail() { const p = g.piece, c = L.cell; ROT[p.t][p.r].forEach(([cx, cy], i) => { const y = p.y + cy; if (y < HID) return; const [sx, sy] = cellXY(p.x + cx, y); fireTrail(sx, sy - c, sy + c * 0.3, c, cellColor(p.cols[i]), true); }); }
function fireBurst(x, y, c, d) {
  if (RM()) return; const n = fxLow() ? 3 : Math.min(10, 4 + (d >> 2));
  for (let i = 0; i < n; i++) part(x + rand(-c * 0.5, c * 0.5), y - 2, rand(-140, 140), rand(-260, -80), rand(0.3, 0.6), rand(2.5, 4.5), '#ffd060', -60, 5);
  ring(x, y, c * 0.9, 0.25, 'rgba(255,140,40,0.9)');
}
function drawFire() {
  const lo = fxLow(); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const tr of TRAILS) {
    const k = tr.t / (tr.life || FIRE_T), fade = 1 - k, len = tr.y2 - tr.y1, cx = tr.x + tr.w / 2, fl = 0.75 + 0.25 * Math.sin(T * 47 + tr.seed) * Math.sin(T * 23 + tr.seed * 2);
    const top = tr.y1 + len * k * 0.6; // the flame burns down toward the landing spot
    const wO = tr.w * (tr.soft ? 0.5 : 0.78) * fl, wI = tr.w * (tr.soft ? 0.22 : 0.34) * fl;
    let gr = ctx.createLinearGradient(0, top, 0, tr.y2); gr.addColorStop(0, 'rgba(120,20,10,0)'); gr.addColorStop(0.45, 'rgba(230,50,20,' + (0.45 * fade) + ')'); gr.addColorStop(1, 'rgba(255,130,30,' + (0.7 * fade) + ')');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(cx - wO * 0.15, top); ctx.quadraticCurveTo(cx - wO / 2 + Math.sin(T * 31 + tr.seed) * tr.w * 0.06, (top + tr.y2) / 2, cx - wO / 2, tr.y2); ctx.lineTo(cx + wO / 2, tr.y2); ctx.quadraticCurveTo(cx + wO / 2 + Math.sin(T * 29 + tr.seed) * tr.w * 0.06, (top + tr.y2) / 2, cx + wO * 0.15, top); ctx.fill();
    if (!lo) { gr = ctx.createLinearGradient(0, top + len * 0.3, 0, tr.y2); gr.addColorStop(0, 'rgba(255,200,60,0)'); gr.addColorStop(0.6, 'rgba(255,220,90,' + (0.6 * fade) + ')'); gr.addColorStop(1, 'rgba(255,255,230,' + (0.9 * fade) + ')');
      ctx.fillStyle = gr; ctx.fillRect(cx - wI / 2, top + len * 0.3, wI, tr.y2 - top - len * 0.3);
      if (!tr.soft) { ctx.globalAlpha = 0.35 * fade; ctx.fillStyle = 'rgba(255,120,40,1)'; ctx.beginPath(); ctx.ellipse(cx, tr.y2, tr.w * 0.9, tr.w * 0.35, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } } // heat glow at the impact
  }
  ctx.restore();
  for (const tr of TRAILS) { if (tr.soft || fxLow()) continue; const k = tr.t / FIRE_T; if (k < 0.35) continue; ctx.fillStyle = 'rgba(70,60,60,' + (0.25 * (1 - k)) + ')'; ctx.beginPath(); ctx.ellipse(tr.x + tr.w / 2 + Math.sin(T * 3 + tr.seed) * 3, tr.y1 + (tr.y2 - tr.y1) * 0.4 - k * tr.w, tr.w * 0.4 * (0.6 + k), tr.w * 0.6 * (0.6 + k), 0, 0, 7); ctx.fill(); } // smoky fade
}
function part(x, y, vx, vy, life, size, color, grav, type) {
  if (P.length >= (fxLow() ? 160 : MAXP) || (fxLow() && type !== 3 && type !== 4 && Math.random() < 0.6)) return;
  const p = PPOOL.pop() || {};
  p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.max = life; p.size = size; p.color = color; p.grav = grav; p.type = type || 0; p.rot = rand(0, 6); p.vr = rand(-10, 10);
  P.push(p);
}
function shake(d, m) { const sk = RM() ? 0 : [0, 0.45, 1][settings.shake]; if (!sk) return; m *= sk; const cur = shakeT > 0 ? shakeM * (shakeT / shakeD) : 0; if (m >= cur) { shakeT = d; shakeD = d; shakeM = m; } }
function floatText(s, x, y, color, size, d) {
  const f = FPOOL.pop() || {};
  f.s = s; f.x = x; f.y = y; f.color = color; f.size = size; f.t = 0; f.d = d || 1.1;
  FT.push(f);
}
function burst(x, y) {
  const b = BPOOL.pop() || {};
  b.x = x; b.y = y; b.t = 0; b.text = ['POW!', 'BAM!', 'WHAM!', 'BONK!', 'KAPOW!', 'THWACK!'][Math.random() * 6 | 0]; b.rot = rand(-0.3, 0.3); b.r = Math.min(70, W * 0.16);
  BURSTS.push(b);
  for (let i = 0; i < 14; i++) { const a = rand(0, 6.28), v = rand(150, 420); part(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.3, 0.6), rand(3, 7), ['#ffe23d', '#ff2bd6', '#2bf0ff', '#fff'][i % 4], 600, 0); }
}
function showBanner(title, sub, color, twist) { banner = { title, sub, color: color || '#fff', twist: twist || null, t: 0, d: twist ? 3.4 : 2.2 }; }
function coinBurst(x, y, n) {
  for (let i = 0; i < n; i++) { const a = rand(-Math.PI, 0), v = rand(140, 420); part(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.7, 1.2), rand(4, 6.5), '#ffd23d', 700, i % 4 === 3 ? 4 : 3); }
  for (let i = 0; i < 6; i++) part(x + rand(-20, 20), y + rand(-10, 10), 0, -30, 0.4, 3, '#fff8c4', 0, 1);
}
const cx0 = () => L.bx + L.cell * 5, cy0 = () => L.by + L.cell * 10;
function confetti(n) { for (let i = 0; i < n; i++) part(rand(0, W), rand(-40, -5), rand(-60, 60), rand(60, 200), rand(2, 3.5), rand(5, 9), COLORS[i % 7], 120, 2); }
function updateFX(dt) {
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.life -= dt;
    if (p.life <= 0) { P[i] = P[P.length - 1]; P.pop(); if (PPOOL.length < 280) PPOOL.push(p); continue; }
    p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.type === 2) p.vx = Math.sin(p.life * 4 + p.rot) * 60;
  }
  for (let i = FT.length - 1; i >= 0; i--) { const f = FT[i]; f.t += dt; f.y -= 40 * dt; if (f.t >= f.d) { FT[i] = FT[FT.length - 1]; FT.pop(); if (FPOOL.length < 40) FPOOL.push(f); } }
  for (let i = BURSTS.length - 1; i >= 0; i--) { const b = BURSTS[i]; b.t += dt; if (b.t > 0.55) { BURSTS[i] = BURSTS[BURSTS.length - 1]; BURSTS.pop(); if (BPOOL.length < 16) BPOOL.push(b); } }
  for (let i = RINGS.length - 1; i >= 0; i--) { const r = RINGS[i]; r.t += dt; if (r.t > 0.6) { RINGS[i] = RINGS[RINGS.length - 1]; RINGS.pop(); if (RPOOL.length < 40) RPOOL.push(r); } }
  for (let i = TRAILS.length - 1; i >= 0; i--) { TRAILS[i].t += dt; if (TRAILS[i].t > (TRAILS[i].life || FIRE_T)) TRAILS.splice(i, 1); }
  for (const b of TUMBLE) { b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; }
  if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
  if (flashA > 0) flashA = Math.max(0, flashA - dt * 2.5);
  if (hurtA > 0) hurtA = Math.max(0, hurtA - dt * 1.6);
  if (bgFade > 0) bgFade = Math.max(0, bgFade - dt);
  if (banner) { banner.t += dt; if (banner.t >= banner.d) banner = null; }
}
function drawFX() {
  if (TRAILS.length) drawFire();
  for (const b of TUMBLE) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); drawBlock(b.c, -b.s / 2, -b.s / 2, b.s); ctx.restore(); }
  for (const p of P) {
    const a = Math.min(1, p.life / p.max * 1.5);
    ctx.globalAlpha = a; ctx.fillStyle = p.color;
    if (p.type === 5) { const q = p.life / p.max; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = q > 0.7 ? '#fff4c0' : q > 0.45 ? '#ffb030' : q > 0.2 ? '#ff4a20' : '#5a3a30'; const r = p.size * (0.5 + q * 0.6); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; } // ember / spark
    else if (p.type === 1) { ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3 + Math.abs(p.vy) * 0.02); ctx.globalCompositeOperation = 'source-over'; }
    else if (p.type === 3) { // gold coin, spinning
      const sx = Math.abs(Math.cos(p.rot)) * p.size; ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(1, sx), p.size, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.2; ctx.stroke(); if (sx > p.size * 0.5) { ctx.fillStyle = '#b8860b'; ctx.fillRect(p.x - 0.8, p.y - p.size * 0.55, 1.6, p.size * 1.1); }
    } else if (p.type === 4) { // green cash bill
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = '#2fbf5a'; ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); ctx.fillStyle = '#c8ffd4'; ctx.fillRect(-p.size * 0.3, -p.size * 0.3, p.size * 0.6, p.size * 0.6); ctx.restore();
    } else if (p.type === 2) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); }
    else { const s = p.size * (0.4 + 0.6 * a); ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
  }
  ctx.globalAlpha = 1;
  for (const r of RINGS) {
    if (r.t < 0) continue;
    const k = r.t / 0.6; ctx.strokeStyle = r.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 8 * (1 - k) + 1;
    ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(1, r.r * easeOutBack(Math.min(1, k * 1.2))), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const f of FT) {
    const k = f.t / f.d, sc = k < 0.15 ? easeOutBack(k / 0.15) : 1;
    ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(sc, sc); ctx.rotate(Math.sin(f.t * 10) * 0.05);
    txt(f.s, 0, 0, f.size, f.color, '#1a0530', 'center', FONT); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function drawBursts() {
  for (const b of BURSTS) {
    const k = b.t / 0.55, sc = k < 0.25 ? easeOutBack(k / 0.25) : 1 + (k - 0.25) * 0.2;
    ctx.save(); ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(sc, sc);
    ctx.beginPath(); const n = 11;
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? b.r * 0.55 : b.r * (0.85 + ((i * 37) % 10) / 35), an = i / (n * 2) * Math.PI * 2; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx.closePath(); ctx.fillStyle = '#ffe23d'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#e8173a'; ctx.stroke();
    fitTxt(b.text, 0, 2, b.r * 0.45, b.r * 1.3, '#e8173a', '#ffffff');
    ctx.restore();
  }
}

// ---------------------------------------------------------------- game logic (color-match rules)
const RAINBOW = 9, VINE = 10, LAVA = 11, FLASH = 12, BOMB = 13, WEB = 14;
// stage 6-10 cell codes: DIM + c (deep sea, not matchable until lit), ICE + c (frozen), ICE2 + c (cracked), icon-only codes
const DIM = 20, ICE = 30, ICE2 = 40, GEAR_I = 50, FOG_I = 51, BAT_I = 52;
const isDim = (v) => v > DIM && v <= DIM + 5, isIce = (v) => v > ICE && v <= ICE + 5, isIce2 = (v) => v > ICE2 && v <= ICE2 + 5;
const CONV_ROW = 19; // clockwork conveyor: 3rd row from the bottom
const BOSS_HP = 260, WIN_BONUS = 25000; // v28 line rule rebalance: 340 -> 260
// ---- v16: two mid-bosses before the vampire. SUNNY THE SURFER ends stage 3 (Golden Coast Pier), GAZZA THE GATOR ends
// stage 6 (outback billabong). Same structure as the vampire but easier and never harder as health drops: one gentle
// hazard on a fixed timer, quarter-mark OUCH lines, taunts/laughs picked for the moment, a defeat line, a cash bonus,
// then the next stage starts. Pops made during a mid-boss don't count towards stage/level progress (no skipped stages).
const MINI = {
  surfer: { stage: 2, hp: 150, bonus: 5000, bg: 14, track: 11, name: 'SUNNY THE SURFER', place: 'GOLDEN COAST PIER', c1: '#ffb347', c2: '#5ee7ff', bar: ['#ff7a1f', '#ffb347', '#ffe9a0'], per: 20,
    taunts: ['chill', 'stoked', 'loose'], banner: ['SURFER BOSS!', 'SUNNY IS SURFING AFTER YOU!'], warn: "SURF'S UP!", win: ['WIPEOUT!', '+$5,000 SURF BONUS!'],
    twist: { text: 'BOSS! Pop matches to wipe him out! Waves nudge, beach balls drop.', icon: 2 } },
  gator: { stage: 5, hp: 170, /* v28: 240 -> 170 */ bonus: 10000, bg: 15, track: 12, name: 'GAZZA THE GATOR', place: 'THE BILLABONG', c1: '#8dff5a', c2: '#ffd23d', bar: ['#2f9e3a', '#6fdc4a', '#d8ff9a'], per: 22,
    taunts: ['tasty', 'crikey', 'tasty2'], banner: ['GATOR BOSS!', 'GAZZA IS CHASING YOUR BOAT!'], warn: 'TAIL SPLASH!', win: ['CROC-BLOCKED!', '+$10,000 GATOR BONUS!'],
    twist: { text: 'BOSS! Pop matches to send him packing! His tail splashes murky blocks.', icon: 4 } },
  maw: { stage: 10, hp: 200, bonus: 15000, bg: 17, track: 14, name: 'MAW', place: 'SUNKEN SIXTIES', c1: '#ff4fd8', c2: '#7cf7ff', bar: ['#6a1f88', '#ff4fd8', '#d7fff8'], per: 24,
    taunts: ['rumble', 'snarl', 'deep'], banner: ['TENTACLE BOSS!', 'A SHARK-MAWED TENTACLE RISES!'], warn: 'TENTACLE!', win: ['REELED IN!', '+$15,000 MAW BONUS!'],
    twist: { text: 'BOSS! Pop matches to drive it off! A tentacle nudges, ink drops in.', icon: 1 } },
};
const MINI_AT = { 2: 'surfer', 5: 'gator', 10: 'maw' };
const isMini = () => !!(g.boss && g.boss.kind && g.boss.kind !== 'vamp');
const effPop = () => g.popped - (g.bossPops || 0);
function startMini(kind) {
  voxWarm(kind);
  const MB = MINI[kind];
  g.twistT = 0; g.warn = null; g.glitch = null; g.fog = null; g.convWarn = null; g.bats = []; g.wave = null; g.murk = null;
  g.boss = { kind, hp: MB.hp, max: MB.hp, disp: MB.hp, hit: 0, laugh: 0, warn: null, attacks: 0, dmg: 0, qd: {}, ouches: [], ouch: 0, ouchQ: 0, barShake: 0,
    lastLaugh: g.time, nextLaugh: g.time + rand(8, 11), laughs: 0, why: {}, cries: 0, kinds: {}, lv: null, talk: null, said: [], hz: 0, nudges: 0, drops: 0, murks: 0, deadT: 0, doneAt: 0, start: g.time };
  setBG(MB.bg);
  const show = () => { showBanner(MB.banner[0], MB.banner[1], MB.c1, MB.twist); setTimeout(() => { if (isMini() && g.boss.kind === kind && g.boss.hp > 0) bossTalk('intro'); }, 1100); };
  if (fileTune()) show();
  else if (M.timer && aok()) { const at = requestTrack(MB.track, DROP_BAR, 1.2, true); pendBanner = { at, show }; } else show();
}
// say one of the boss's lines (sound + the jaw/face animation follows it)
function bossClip(kind, key) {
  const pool = VOX_LEN[kind] ? Object.keys(VOX_LEN[kind]) : [];
  if (!pool.length) return '';
  if (kind === 'vamp') return VOX_LEN.vamp[key] ? key : 'chuckle';
  if (key === 'defeat') return pool[pool.length - 1];
  if (String(key).indexOf('ouch') === 0) return pool.length > 1 ? pool[1] : pool[0];
  if (key === 'intro') return pool[0];
  return pool[(Math.random() * pool.length) | 0];
}
function bossTalk(key, delay) {
  const b = g.boss; if (!isMini()) return false; delay = delay || 0;
  const clip = bossClip(b.kind, key); if (!clip) return false;
  const dur = voxDur(b.kind, clip); b.talk = { key: clip, t0: g.time + delay, dur }; b.said.push(clip);
  if (b.kind === 'maw') sfx.growl(clip, delay); else voxPlay(b.kind, clip, delay);
  return true;
}
function miniLaugh(why) {
  const b = g.boss, MB = MINI[b.kind]; if (b.hp <= 0 || state !== 'play') return false;
  if (g.time - b.lastLaugh < 7 || b.ouch > 0 || (b.talk && g.time - b.talk.t0 < b.talk.dur) || (b.wipe && g.time - b.wipe.t0 < SURF_WIPE.popup) || (b.lunge && g.time - b.lunge.t0 < LUNGE.dur + 0.4)) { if (why === 'idle') b.nextLaugh = g.time + 2; return false; }
  const [t0, big, t2] = MB.taunts; // the big one for hazards / top-outs, otherwise alternate the other two (never the same idle one twice)
  const kind = why === 'hazard' || why === 'danger' || why === 'test' ? big : (b.lv === t0 ? t2 : t0);
  b.lv = kind; b.lastLaugh = g.time; b.nextLaugh = g.time + rand(10, 15); b.laughs++; b.why[why] = (b.why[why] || 0) + 1; b.kinds[kind] = (b.kinds[kind] || 0) + 1;
  if (b.kind === 'gator') { // v21: every taunt is a lunge at the boat; he says it as he chomps
    gatorLunge(b); b.nextLunge = g.time + rand(6, 8); b.laugh = LUNGE.chomp + 0.08 + voxDur(b.kind, bossClip(b.kind, kind)); bossTalk(kind, LUNGE.chomp + 0.08);
    return true;
  }
  b.laugh = voxDur(b.kind, bossClip(b.kind, kind)); bossTalk(kind);
  return true;
}
function miniHit(b, d, q) {
  const MB = MINI[b.kind], c = L.cell;
  if (b.hp <= 0 && b.kind === 'surfer') { // v40: a wave rolls in under his last line and washes out. No sad trombone.
    b.laugh = 0; b.warn = null; g.bats = []; g.wave = null; b.cries++; b.ouch = 0; b.deadT = g.time; b.wipe = null; sfx.waveWhoosh(0.55); bossTalk('defeat', 0.3);
    b.crashes = (b.crashes || 0) + 1;
    shake(0.4, 8); flashA = 0.3; hurtA = 0.2; showBanner(MB.win[0], MB.win[1], '#ffd23d');
  } else if (b.hp <= 0 && b.kind === 'gator') { // v21: one last greedy bite on the outboard - there go the rest of his teeth
    b.laugh = 0; b.warn = null; g.bats = []; g.wave = null; b.cries++; b.ouch = 0; b.deadT = g.time; gatorLunge(b, { hard: true, fin: true, x: 0.5, what: 'motor' });
    bossTalk('defeat', LUNGE.chomp + 0.45); setTimeout(() => { if (g.boss === b) sfx.miniDefeat(b.kind); }, 1000 * (LUNGE.chomp + 0.45 + ((bossLineSpec(b.kind, 'defeat') || {}).dur || 1.2) + 0.1));
    shake(0.3, 6); flashA = 0.3; hurtA = 0.2; showBanner(MB.win[0], MB.win[1], '#ffd23d');
  } else if (b.hp <= 0 && b.kind === 'maw') {
    b.laugh = 0; b.warn = null; g.bats = []; g.wave = null; b.cries++; b.ouch = 0; b.deadT = g.time; bossTalk('defeat', 0.15); setTimeout(() => { if (g.boss === b) sfx.bubbles(); }, 1200);
    shake(0.4, 8); flashA = 0.35; hurtA = 0.22; showBanner(MB.win[0], MB.win[1], '#ffd23d');
  } else if (b.hp <= 0) {
    b.laugh = 0; b.warn = null; g.bats = []; g.wave = null; b.cries++; b.ouch = 0; b.deadT = g.time; bossTalk('defeat'); sfx.miniDefeat(b.kind);
    shake(0.45, 10); flashA = 0.4; hurtA = 0.3; showBanner(MB.win[0], MB.win[1], '#ffd23d');
  } else if (q && b.kind === 'surfer') { // v18: a big wave crashes over him, he wipes out, yells a gnarly line, paddles back
    const ln = BOSS_LINES[b.kind]['ouch' + q];
    b.wipe = { q, t0: g.time }; b.wipes = (b.wipes || []); b.wipes.push(q); b.crashes = (b.crashes || 0) + 1; sfx.surfCrash(0.8 + q * 0.1);
    b.laugh = 0; b.hit = 0.9; b.barShake = 0.8; bossTalk('ouch' + q, 0.3); b.ouch = b.talk.dur + 0.3; b.ouchQ = q;
    shake(0.25, 4 + q * 2); hurtA = 0.12 + q * 0.04; vib(30 + q * 15);
  } else if (q && b.kind === 'gator') { // v21: he chomps something hard and a tooth snaps off
    const ln = BOSS_LINES[b.kind]['ouch' + q], H2 = STERN_HARD[q - 1]; gatorLunge(b, { hard: true, q, x: H2.x, what: H2.what }); b.nextLunge = g.time + 6;
    b.laugh = 0; b.barShake = 0.8; bossTalk('ouch' + q, LUNGE.chomp + 0.12); b.ouch = b.talk.dur + LUNGE.chomp + 0.12; b.ouchQ = q; b.ouchAt = g.time + LUNGE.chomp; hurtA = 0.12 + q * 0.04;
  } else if (q && b.kind === 'maw') {
    const ln = BOSS_LINES.maw['ouch' + q];
    b.laugh = 0; b.hit = 0.9; b.barShake = 0.8; bossTalk('ouch' + q); b.ouch = b.talk.dur; b.ouchQ = q;
    shake(0.22, 4 + q); hurtA = 0.12 + q * 0.04; vib(24 + q * 8);
  } else if (q) {
    const ln = BOSS_LINES[b.kind]['ouch' + q];
    b.laugh = 0; b.hit = 0.9; b.barShake = 0.8; bossTalk('ouch' + q); b.ouch = b.talk.dur; b.ouchQ = q;
    tone(700 + q * 200, 0.07, 'square', 0.035, { to: 420 }); shake(0.22, 4 + q * 2); hurtA = 0.15 + q * 0.04; vib(30 + q * 15);
  }   else if (b.kind === 'maw') sfx.growl(d >= 8 ? 'snarl' : 'growl');
}
// after the defeat line + bonus, the next stage starts
function miniWin() {
  const b = g.boss, MB = MINI[b.kind]; b.doneAt = g.time; g.beat[b.kind] = true; if (!SANDBOX) { ACH_S[b.kind] = true; achCheck(); }
  g.score += MB.bonus; g.miniBonus = (g.miniBonus || 0) + MB.bonus; g.pop = 1;
  const vp = vampPos(); coinBurst(vp.x, vp.y, 30); confetti(70); sfx.chaching();
  floatText('+' + money(MB.bonus) + ' BONUS!', L.bx + L.cell * 5, L.by + L.cell * 5.2, '#ffd23d', L.cell * 0.95, 2);
  if (aok() && M.timer && ensureEngine()) { const t = nextBeatTime(); if (!xmFanfare(MB.track, t, false)) fanfare(M.E, MB.track, t); }
}
// v17: the boss theme crossfades into the next stage's track on its next bar line, and the next stage
// (backdrop, twist, banner) begins at that same moment
function miniNext() {
  const ep = effPop(), ns = Math.max(g.stage + 1, Math.min(LAST_STAGE, popsStage(ep)));
  if (M.timer && aok() && M.E) { g.handoff = { ns, at: requestTrack(stageTrack(ns), DROP_BAR, 1.2, true), t: g.time }; return; }
  finishHandoff(ns, false);
}
function finishHandoff(ns, queued) {
  const ep = effPop(); g.handoff = null;
  g.level = Math.max(g.level, Math.floor(ep / LEVEL_POPS) + 1); g.boss = null; g.bats = []; g.wave = null; g.murk = null;
  enterStage(ns, queued); setTimeout(sfx.level, 350);
  g.handoffs = (g.handoffs || 0) + 1; g.lastHandoff = { ns, at: queued ? M.lastSwitch : -1, now: A.ctx ? anow() : 0, track: M.track };
}
function updateHandoff() {
  const h = g.handoff; if (!h || state !== 'play') return;
  if (!M.timer || !A.ctx || anow() >= h.at - 0.005) finishHandoff(h.ns, !!(M.timer && A.ctx));
}
function miniTwist(dt) {
  const b = g.boss; if (b.hp <= 0) return;
  const per = MINI[b.kind].per; // fixed timer: the fight never speeds up
  if (g.twistT > per - 2 && !b.warn) { b.warn = { t: 0 }; miniLaugh('hazard'); }
  if (g.time >= b.nextLaugh) miniLaugh('idle');
  if (b.warn) b.warn.t += dt;
  if (g.twistT > per) { g.twistT = 0; b.warn = null; miniHazard(); }
}
function lowCols() { const hs = []; for (let x = 0; x < COLS; x++) { let top = ROWS; for (let y = 0; y < ROWS; y++) if (g.board[y][x]) { top = y; break; } hs.push({ x, top }); } return hs.filter((h) => h.top > HID + 5).sort((a, b2) => b2.top - a.top).slice(0, 6); }
function miniDrop(kind, n) {
  const ok = lowCols(); if (!ok.length) return 0;
  const vp = vampPos(), pick = ok.sort(() => Math.random() - 0.5).slice(0, Math.min(n, ok.length)), nc = nColors();
  pick.forEach((h, i) => { const col = 1 + (Math.random() * nc | 0); g.bats.push({ col: h.x, t: -i * 0.2, d: 1.0, x0: vp.x, y0: vp.y, kind, v: kind === 'ball' ? col : DIM + col }); });
  g.boss.drops += pick.length; return pick.length;
}
function miniHazard() {
  const b = g.boss, c = L.cell; b.hz++; b.attacks++;
  if (b.kind === 'surfer') {
    if (b.hz % 2) { // a wave rolls under the board and nudges the falling piece one column (only if there's room)
      const p = g.piece, dir = Math.random() < 0.5 ? -1 : 1; g.wave = { t: 0, dir }; sfx.wave();
      if (p && !g.res && !collide(p.t, p.r, p.x + dir, p.y)) { p.x += dir; b.nudges++; }
      floatText(dir > 0 ? 'WAVE! \u2192' : '\u2190 WAVE!', L.bx + c * 5, L.by + c * 4, '#5ee7ff', c * 0.8, 1.1);
    } else if (miniDrop('ball', 1)) { sfx.ball(); floatText('BEACH BALL!', L.bx + c * 5, L.by + c * 4, '#ffb347', c * 0.8, 1.1); }
  } else if (b.kind === 'gator') {
    if (b.hz % 2) { if (miniDrop('splash', 2)) { sfx.splash(); floatText('TAIL SPLASH!', L.bx + c * 5, L.by + c * 4, '#8dff5a', c * 0.8, 1.1); } }
    else { g.murk = { t: 0, dur: 4 }; b.murks++; sfx.splash(0.6); floatText('MURKY WATER!', L.bx + c * 5, L.by + c * 4, '#b5d96a', c * 0.75, 1.1); }
  } else if (b.kind === 'maw') {
    sfx.growl('attack');
    if (b.hz % 2) { sfx.slap();
      const p = g.piece, dir = Math.random() < 0.5 ? -1 : 1; g.wave = { t: 0, dir, ink: 1 };
      if (p && !g.res && !collide(p.t, p.r, p.x + dir, p.y)) { p.x += dir; b.nudges++; }
      floatText(dir > 0 ? 'TENTACLE! \u2192' : '\u2190 TENTACLE!', L.bx + c * 5, L.by + c * 4, '#ff4fd8', c * 0.7, 1.1);
    } else if (miniDrop('ink', 1)) { sfx.bubbles(); floatText('INK!', L.bx + c * 5, L.by + c * 4, '#7cf7ff', c * 0.85, 1.1); }
  }
}
const PAL = [null, '#3D8BFF', '#FFD23F', '#FF4FA3', '#2EE6A6', '#FF8A1F'];
const PAL_NAMES = [null, 'blue circle', 'yellow triangle', 'pink diamond', 'teal plus', 'orange star'];
const BOUNCE_T = 0.46;
const STAGE_POPS = 150, LEVEL_POPS = 50, POP_T = 0.34, MATCH_MIN = 4, MEGA_MIN = 6; // v28: 4+ in a straight line pops (was any 4+ cluster); MEGA = a line of 6+
const LINE_DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
const TWISTS = [
  { text: 'Line up 4+ of one color: across, down or diagonal!', icon: 1 },
  { text: 'Rainbow blocks match ANY color!', icon: RAINBOW },
  { text: 'Steel girders only break when a match pops next to them!', icon: VINE },
  { text: 'BOSS! Pop matches to wipe Sunny out!', icon: 2 },
  { text: 'Storm rock surges up from below! Pop next to it to smash it!', icon: LAVA },
  { text: 'Gravity distortion! Space warps and blocks swap colors!', icon: 3 },
  { text: 'Dim blocks only light up when a match pops next to them!', icon: DIM + 1 },
  { text: 'BOSS! Pop matches to send Gazza packing!', icon: 4 },
  { text: 'Frozen blocks need TWO matches next to them to shatter!', icon: ICE + 2 },
  { text: 'The conveyor row slides every few seconds! Watch the arrows!', icon: GEAR_I },
  { text: 'Spooky fog drifts in and hides some blocks for a moment!', icon: FOG_I },
  { text: 'A rocket spark swaps one block\'s color. Watch the glow!', icon: 4 },
  { text: 'A lazy current nudges the falling piece one column!', icon: 1 },
  { text: 'BOSS! Pop matches to drive Maw off!', icon: 1 },
  { text: 'A loose stone drops in. Pop a match beside it!', icon: VINE },
  { text: 'The castle drops a loose stone. Pop a match beside it!', icon: VINE },
  { text: 'FINAL BOSS! Pop matches to drain the vampire\'s health!', icon: BAT_I },
];
const cellColor = (v) => (v >= 1 && v <= 5 ? PAL[v] : isDim(v) ? PAL[v - DIM] : isIce(v) || isIce2(v) ? '#cdf6ff' : v === WEB ? '#d8d8ea' : v === RAINBOW ? '#ffffff' : v === VINE ? '#b0bec5' : v === LAVA ? '#7cf7ff' : v === BOMB ? '#ff4050' : '#ffffff');
const spr = (v) => (v >= 1 && v <= 5 ? v - 1 : isDim(v) ? 9 + v - DIM : isIce(v) ? 14 + v - ICE : isIce2(v) ? 19 + v - ICE2 : v === WEB ? 25 : v === GEAR_I ? 26 : v === FOG_I ? 27 : v === BAT_I ? 28
  : v === RAINBOW ? 5 : v === VINE ? 6 : v === LAVA ? 7 : v === BOMB ? 9 : 8);
const g = { board: [], queue: [], score: 0, disp: 0, popped: 0, level: 1, stage: 0, pop: 0, time: 0, anim: new Float32Array(ROWS * COLS), fallOff: new Float32Array(ROWS * COLS) };
let state = 'start', paused = false, T = 0, overT = 0, rankNew = 0, overJoke = '';
function nColors() { const s = g.stage | 0; return s <= 3 ? 3 : s <= 9 ? 4 : 5; }
const rnd = () => (g.rng ? g.rng() : Math.random()); // v28: the daily challenge uses a fixed seed
function makePiece(t) {
  const n = nColors(), a = 1 + (rnd() * n | 0);
  let b = 1 + (rnd() * n | 0); if (b === a) b = 1 + (a % n);
  const roll = rnd(), cols = [];
  for (let i = 0; i < 4; i++) cols.push(roll < 0.15 ? a : (rnd() < 0.5 ? a : b));
  if (roll > 0.88) cols[rnd() * 4 | 0] = 1 + (rnd() * n | 0);
  const m0 = mech();
  if (m0 === 1 && rnd() < 0.14) cols[rnd() * 4 | 0] = RAINBOW;
  if (m0 === 2 && rnd() < 0.16) cols[rnd() * 4 | 0] = VINE;
  if (m0 === 5 && rnd() < 0.2) { const i = rnd() * 4 | 0; cols[i] = DIM + cols[i]; } // deep sea: one dim cell
  if (m0 === 6 && rnd() < 0.16) { const i = rnd() * 4 | 0; cols[i] = ICE + cols[i]; } // caverns: one frozen cell
  return { t, cols };
}
function newGame() {
  g.board = []; for (let y = 0; y < ROWS; y++) g.board.push(new Int8Array(COLS));
  g.anim = new Float32Array(ROWS * COLS).fill(-9); g.fallOff = new Float32Array(ROWS * COLS); g.popMask = new Uint8Array(ROWS * COLS);
  g.stage = 0; g.bag = []; g.queue = []; for (let i = 0; i < 3; i++) g.queue.push(makePiece(fromBag()));
  g.score = 0; g.disp = 0; g.popped = 0; g.level = 1; g.pop = 0; g.time = 0; g.megas = 0; g.maxChain = 0;
  g.grav = 0; g.lock = 0; g.resets = 0; g.lowY = 0; g.res = null; g.chain = 0; g.piece = null; g.soft = false;
  g.twistT = 0; g.warn = null; g.glitch = null; g.events = [];
  g.fog = null; g.convWarn = null; g.convDir = 1; g.convN = 0; g.convAt = -9; g.bats = []; g.boss = null; g.beat = {}; g.bossPops = 0; g.miniBonus = 0; g.wave = null; g.murk = null; g.won = false; g.saved = false; g.popCrack = []; g.popLit = []; g.sol = null;
  g.tut = null; g.daily = null; g.rng = null; g.ended = false; g.bank = null; g.wipe = null; g.stats = { wipes: 0, booms: 0 }; pmenu = false;
  g.danger = false; g.dangerT = 0; g.dangerCount = 0; g.comebacks = 0; pendFX = null; pendBanner = null; if (M.E) setDanger(false, true);
  P.length = 0; FT.length = 0; TUMBLE.length = 0; RINGS.length = 0; TRAILS.length = 0;
  for (const k in holds) delete holds[k];
  setBG(bgFor(0)); M.stage = 0;
  spawn();
  showBanner('STAGE 1', STAGES[0].name, STAGES[0].c1, TWISTS[0]);
}
function fromBag() {
  if (!g.bag.length) {
    g.bag = [0, 1, 2, 3, 4, 5, 6];
    for (let i = 6; i > 0; i--) { const j = rnd() * (i + 1) | 0; const tmp = g.bag[i]; g.bag[i] = g.bag[j]; g.bag[j] = tmp; }
  }
  return g.bag.pop();
}
function collide(t, r, x, y) {
  const c = ROT[t][r];
  for (let i = 0; i < c.length; i++) {
    const cx = x + c[i][0], cy = y + c[i][1];
    if (cx < 0 || cx >= COLS || cy >= ROWS) return true;
    if (cy >= 0 && g.board[cy][cx]) return true;
  }
  return false;
}
function spawn() {
  if (g.tut) { tutSpawn(); return; }
  const q = g.queue.shift(); g.queue.push(makePiece(fromBag()));
  g.piece = { t: q.t, cols: q.cols, r: 0, x: q.t === 1 || q.t === 7 ? 4 : 3, y: 1 };
  g.grav = 0; g.lock = 0; g.resets = 0; g.lowY = 1;
  if (collide(g.piece.t, 0, g.piece.x, g.piece.y)) {
    if (!collide(g.piece.t, 0, g.piece.x, 0)) g.piece.y = 0; else gameOver();
  }
}
const grounded = () => { const p = g.piece; return collide(p.t, p.r, p.x, p.y + 1); };
function afterShift() { if (grounded() && g.resets < 15) { g.lock = 0; g.resets++; } }
function tryMove(dx, dy) {
  const p = g.piece;
  if (!p || g.res || collide(p.t, p.r, p.x + dx, p.y + dy)) return false;
  p.x += dx; p.y += dy;
  if (p.y > g.lowY) { g.lowY = p.y; g.resets = 0; g.lock = 0; }
  if (dx) afterShift();
  return true;
}
function rotate(dir) {
  const p = g.piece;
  if (!p || g.res) return false;
  if (p.t === 7) { g.wob = 1; return true; }
  if (p.t === 1) { // O piece: spin its colors instead
    const c = p.cols; p.cols = dir > 0 ? [c[2], c[0], c[3], c[1]] : [c[1], c[3], c[0], c[2]];
    sfx.rotate(); g.wob = 1; return true;
  }
  const nr = (p.r + dir + 4) % 4, kicks = (p.t === 0 ? KI : KJ)['' + p.r + nr];
  for (const [kx, ky] of kicks) {
    if (!collide(p.t, nr, p.x + kx, p.y - ky)) {
      p.x += kx; p.y -= ky; p.r = nr;
      if (p.y > g.lowY) { g.lowY = p.y; g.resets = 0; g.lock = 0; }
      afterShift(); sfx.rotate(); g.wob = 1; return true;
    }
  }
  return false;
}
function ghostY() { const p = g.piece; let y = p.y; while (!collide(p.t, p.r, p.x, y + 1)) y++; return y; }
function addScore(n) { g.score += n; g.pop = n >= 50 ? 1 : Math.max(g.pop, 0.25); }
function cellXY(x, y) { return [L.bx + x * L.cell, L.by + (y - HID) * L.cell]; }
function hardDrop() {
  const p = g.piece;
  if (!p || g.res) return;
  const gy = ghostY(), d = gy - p.y, c = L.cell;
  const bottoms = {};
  ROT[p.t][p.r].forEach(([cx, cy], i) => {
    const a = cellXY(p.x + cx, Math.max(HID, p.y + cy)), b = cellXY(p.x + cx, gy + cy);
    if (d > 0) fireTrail(a[0], a[1], b[1] + c, c, cellColor(p.cols[i]), false);
    if (!(cx in bottoms) || gy + cy > bottoms[cx].y) bottoms[cx] = { y: gy + cy, col: cellColor(p.cols[i]) };
  });
  p.y = gy; // v19: no cash for dropping (it made a non-matching drop, e.g. 2 same blocks touching, look like it scored); only pops pay
  for (const k in bottoms) {
    const [sx, sy] = cellXY(p.x + Number(k), bottoms[k].y + 1);
    for (let i = 0; i < 7; i++) part(sx + rand(0, c), sy, rand(-260, 260), rand(-380, -60), rand(0.3, 0.6), 3, i % 2 ? '#fff6b0' : bottoms[k].col, 1200, 1);
  }
  for (const k in bottoms) { const [fx2, fy2] = cellXY(p.x + Number(k), bottoms[k].y + 1); fireBurst(fx2 + c / 2, fy2, c, d); }
  sfx.slam(); vib(12); shake(0.18, Math.min(9, 3 + d * 0.4));
  lockPiece(true);
}
function lockPiece(hard) {
  const p = g.piece; let allHidden = true;
  if (p.t === 7) { g.piece = null; explodeBomb(p.x, p.y); return; }
  ROT[p.t][p.r].forEach(([cx, cy], i) => {
    const x = p.x + cx, y = p.y + cy;
    if (y >= 0) { g.board[y][x] = p.cols[i]; g.anim[y * COLS + x] = g.time; }
    if (y >= HID) allHidden = false;
  });
  g.piece = null;
  if (!hard) { sfx.lock(); shake(0.08, 2); }
  if (allHidden) { gameOver(); return; }
  startResolve();
}
// --- resolve loop: gravity -> find matches -> pop -> gravity -> ... (chains)
function startResolve() { g.chain = 0; resolveNext(true); }
function resolveNext(doGravity) {
  if (doGravity && applyGravity()) return;
  const pop = findPops();
  if (pop) { beginPop(pop); return; }
  g.res = null; g.chain = 0;
  if (g.boss && g.boss.hp <= 0 && state === 'play') { if (!isMini()) { winGame(); return; } if (!g.boss.doneAt) miniWin(); }
  if (!g.piece && state === 'play') { if (g.tut) { tutNext(); return; } spawn(); }
}
function applyGravity() {
  let maxD = 0; g.fallOff.fill(0);
  for (let x = 0; x < COLS; x++) {
    let w = ROWS - 1;
    for (let y = ROWS - 1; y >= 0; y--) {
      const v = g.board[y][x];
      if (!v) continue;
      if (w !== y) { g.board[w][x] = v; g.board[y][x] = 0; g.fallOff[w * COLS + x] = w - y; maxD = Math.max(maxD, w - y); }
      w--;
    }
  }
  if (!maxD) return false;
  g.res = { phase: 'fall', t: 0, dur: 0.07 + 0.035 * Math.sqrt(maxD) * 2.2 };
  for (let k = 0; k < ROWS * COLS; k++) if (g.fallOff[k]) g.anim[k] = g.time + g.res.dur; // v28: settled blocks bounce when they land
  return true;
}
function findPops() { // v28: 4+ same-color blocks in a STRAIGHT LINE (horizontal, vertical or either diagonal); rainbow = wild
  const N = COLS * ROWS, pm = new Uint8Array(N), hits = new Uint8Array(N), groups = [];
  const at = (k) => g.board[(k / COLS) | 0][k % COLS];
  for (let c = 1; c <= 5; c++) {
    for (const [dx, dy] of LINE_DIRS) {
      for (let y0 = 0; y0 < ROWS; y0++) for (let x0 = 0; x0 < COLS; x0++) {
        const px = x0 - dx, py = y0 - dy; // only start at the first cell of a run
        if (px >= 0 && px < COLS && py >= 0 && py < ROWS) { const pv = g.board[py][px]; if (pv === c || pv === RAINBOW) continue; }
        const run = []; let x = x0, y = y0, real = 0;
        while (x >= 0 && x < COLS && y >= 0 && y < ROWS) { const v = g.board[y][x]; if (v !== c && v !== RAINBOW) break; if (v === c) real++; run.push(y * COLS + x); x += dx; y += dy; }
        if (run.length >= MATCH_MIN && real > 0) { groups.push({ c, size: run.length, cells: run, dir: dx + ',' + dy }); for (const k of run) { pm[k] = 1; hits[k]++; } }
      }
    }
  }
  let cross = 0; for (let k = 0; k < N; k++) if (hits[k] > 1) cross++;
  if (!groups.length) return null;
  const broken = [], crack = [], lit = [], mark = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    const src = pm[k]; if (!src) continue;
    const x = k % COLS, y = (k / COLS) | 0;
    for (const n of [x > 0 ? k - 1 : -1, x < COLS - 1 ? k + 1 : -1, y > 0 ? k - COLS : -1, y < ROWS - 1 ? k + COLS : -1]) {
      if (n < 0 || pm[n] === 1) continue;
      const v = at(n);
      if (src === 2) { if ((v === VINE || v === LAVA) && pm[n] !== 2) { pm[n] = 2; broken.push(n); } continue; } // girders/storm rock keep their old chain-break
      if ((v === VINE || v === LAVA || v === WEB || isIce2(v)) && pm[n] !== 2) { pm[n] = 2; broken.push(n); }
      else if (isIce(v) && !mark[n]) { mark[n] = 1; crack.push(n); } // first hit cracks the ice
      else if (isDim(v) && !mark[n]) { mark[n] = 1; lit.push(n); } // dim block lights up
    }
  }
  return { groups, pm, broken, crack, lit, cross };
}
function beginPop(pop) {
  g.chain++; g.maxChain = Math.max(g.maxChain, g.chain);
  const c = L.cell; let pts = 0, count = 0, maxG = 0, sx = 0, sy = 0;
  for (const gr of pop.groups) { pts += gr.size * 10 + Math.max(0, gr.size - MATCH_MIN) * 20; maxG = Math.max(maxG, gr.size); }
  for (let k = 0; k < pop.pm.length; k++) {
    if (!pop.pm[k]) continue;
    count++;
    const x = k % COLS, y = (k / COLS) | 0, v = g.board[y][x], [px, py] = cellXY(x, y);
    sx += px; sy += py;
    const col = v === RAINBOW ? COLORS[k % 7] : cellColor(v);
    for (let i = 0; i < (maxG >= MEGA_MIN ? 8 : 6); i++) part(px + c / 2, py + c / 2, rand(-300, 300), rand(-460, -60), rand(0.55, 1.0), rand(c * 0.16, c * 0.36), col, 1100, 0);
  }
  pts += (pop.cross || 0) * 30; // v28: cells shared by crossing lines (cross / L / X) pay a bonus
  pts += pop.broken.length * 15 + pop.crack.length * 10 + pop.lit.length * 10;
  pts *= g.chain * g.level;
  g.popCrack = pop.crack; g.popLit = pop.lit;
  addScore(pts); g.pop = 1;
  g.popped += count; if (isMini()) g.bossPops = (g.bossPops || 0) + count; // v16: mid-boss pops don't advance stages
  g.popMask = pop.pm; achPop(pop, count, maxG);
  g.res = { phase: 'pop', t: 0, dur: POP_T };
  const cx = sx / count + c / 2, cy = sy / count + c / 2;
  floatText('+' + money(pts), clampX(cx), cy, pts >= 200 ? '#ffd23d' : '#7dffb0', c * (maxG >= MEGA_MIN ? 1.1 : 0.85));
  if (pts >= 200) coinBurst(clampX(cx), cy, Math.min(30, 6 + pts / 60));
  sfx.pop(g.chain, count); if (g.chain < 2) vib(10 + Math.min(30, count * 2)); if (g.chain >= 3 && aok()) tone(mf(76 + Math.min(g.chain, 8) * 2), 0.18, 'sine', 0.1, { when: anow() + 0.2 }); // rising pitch per chain
  if (pop.broken.length) {
    const kinds = pop.broken.map(at2), shat = kinds.some(isIce2), web = kinds.indexOf(WEB) >= 0;
    if (shat) sfx.shatter(); else if (web) sfx.web(); else sfx.crack();
    floatText(shat ? 'CRYSTAL SHATTERED!' : web ? 'WEB TORN!' : kinds.indexOf(LAVA) >= 0 ? 'STORM ROCK SMASHED!' : 'GIRDERS BUSTED!', clampX(cx), cy + c * 1.2, shat ? '#bff4ff' : '#7dffb0', c * 0.6);
  }
  if (pop.crack.length) { sfx.ice(); if (!pop.broken.length) floatText('CRACK!', clampX(cx), cy + c * 1.2, '#bff4ff', c * 0.6); }
  if (pop.lit.length) { sfx.light(); floatText(pop.lit.length > 1 ? 'LIT UP x' + pop.lit.length + '!' : 'LIT UP!', clampX(cx), cy - c * 1.1, '#7dfff0', c * 0.6); }
  if (g.boss && g.boss.hp > 0) hitBoss(Math.round(count * (1 + 0.5 * (g.chain - 1))));
  if (g.chain >= 2) {
    floatText('CHAIN x' + g.chain + '!', L.bx + c * 5, L.by + c * 6, g.chain >= 4 ? '#ff4fa3' : '#2bf0ff', Math.min(c * (1.1 + g.chain * 0.15), W * 0.13), 1.4);
    shake(0.25 + g.chain * 0.05, 4 + g.chain * 2); vib(20 + g.chain * 10);
    ring(cx, cy, c * (4 + g.chain), 0, '#2bf0ff');
  }
  if (maxG >= MEGA_MIN) {
    g.megas++; if (!RM()) slowT = 0.45; // v28 combo juice: brief slow-mo on big (6+) lines
    floatText('MEGA POP!', L.bx + c * 5, L.by + c * 8.5, '#ff2bd6', Math.min(c * 1.5, W * 0.12), 1.6);
    shake(0.55, 14); flashA = 0.5; sfx.quad(); sfx.chaching(); vib([30, 40, 30]);
    ring(cx, cy, c * 9, 0, '#ffe23d');
  } else if (g.chain < 2) shake(0.12, 3);
  const ep = effPop(), nl = Math.floor(ep / LEVEL_POPS) + 1;
  if (!isMini() && !(g.boss && g.boss.hp > 0) && nl > g.level) {
    g.level = nl;
    const dest = Math.min(LAST_STAGE, popsStage(ep));
    if (dest > g.stage) {
      let land = dest;
      for (let i = g.stage + 1; i <= dest; i++) if (BOSS_OF[i] && !g.beat[BOSS_OF[i]]) { land = i; break; }
      enterStage(land); setTimeout(sfx.level, 350);
    } else if (g.stage < BOSS) { showBanner('LEVEL ' + nl, gravInterval() <= gravFloor() + 0.001 ? 'KEEP IT UP!' : 'FASTER! FASTER!', STAGES[g.stage].c2); setTimeout(sfx.level, 350); }
  }
}
function enterStage(ns, queued) {
  g.stage = ns; M.stage = ns; noteReach(ns); setBG(bgFor(ns)); g.twistT = 0; g.warn = null; g.glitch = null; g.fog = null; g.convWarn = null; g.bats = [];
  if (mechOf(ns) !== 11) g.sol = null;
  const kind = BOSS_OF[ns];
  if (kind === 'vamp') { voxWarm('vamp'); g.boss = { hp: BOSS_HP, max: BOSS_HP, disp: BOSS_HP, hit: 0, laugh: 0, warn: null, attacks: 0, dmg: 0, qd: {}, ouches: [], ouch: 0, ouchQ: 0, barShake: 0, lastLaugh: -99, nextLaugh: (g.time || 0) + rand(5, 8), laughs: 0, why: {}, cries: 0, creepNext: (g.time || 0) + rand(3.5, 6.5), creepLast: '', creepShriek: -9, creeps: 0 }; }
  else g.boss = null;
  if (kind && kind !== 'vamp') { startMini(kind, true); return; }
  stageBanner(ns, queued);
}
// v14: the vampire laughs (sound + background + portrait). Throttled: at most once every 7 s, never during an OUCH
function bossLaugh(why) {
  if (isMini()) return miniLaugh(why);
  const b = g.boss; if (!b || b.hp <= 0 || state !== 'play' || g.stage !== BOSS) return false;
  if (g.time - b.lastLaugh < 7 || b.ouch > 0) { if (why === 'idle') b.nextLaugh = g.time + 2; return false; }
  // v15: pick the laugh for the moment (smug chuckle when idle, the full cackle for bat swarms / top-outs, a gloat after HE'S FURIOUS!), never the same idle one twice in a row
  let kind = why === 'bats' || why === 'danger' || why === 'test' ? 'cackle' : why === 'furious' ? 'gloat' : (b.lv === 'smug' ? (Math.random() < 0.5 ? 'gloat' : 'cackle') : 'smug');
  b.lv = kind; b.lastLaugh = g.time; b.nextLaugh = g.time + rand(10, 15); b.laugh = voxDur('vamp', kind); b.laughs++; b.why[why] = (b.why[why] || 0) + 1; b.kinds = b.kinds || {}; b.kinds[kind] = (b.kinds[kind] || 0) + 1;
  sfx.mwaha(kind); return true;
}
function hitBoss(d) {
  const b = g.boss; b.hp = Math.max(0, b.hp - d); b.dmg += d; b.hit = 0.45;
  const c = L.cell, dx0 = L.bx + c * (2 + Math.random() * 6); floatText('-' + d, dx0, L.by + c * 1.6, d >= 12 ? '#ffd23d' : '#ff4d6a', c * Math.min(1.4, 0.75 + d * 0.03), 0.9); ring(dx0, L.by + c * 1.6, c * 1.2, 0.1, '#ff4d6a'); // v28 boss damage pops
  // v14: every quarter of his health (75 / 50 / 25%) fires once: a goofier OUCH! each time + flinch, red flash, shaking bar
  let q = 0; for (const [k, th] of [[1, 0.75], [2, 0.5], [3, 0.25]]) if (!b.qd[k] && b.hp <= b.max * th) { b.qd[k] = true; b.ouches.push(k); q = k; }
  if (isMini()) { miniHit(b, d, q); return; }
    if (b.hp <= 0) { b.laugh = 0; b.warn = null; g.bats = []; b.cries++; sfx.defeat(); shake(0.6, 14); flashA = 0.6; hurtA = 0.5; showBanner('VAMPIRE DEFEATED!', 'THE NIGHT IS SAVED!', '#ffd23d'); }
    else if (q) {
    b.ouch = Math.max(0.9, voxDur('vamp', 'ouch' + q)); b.ouchQ = q; b.laugh = 0; b.hit = 0.9; b.barShake = 0.8; sfx.ouch(q); creepPlay('shriek'); shake(0.25, 5 + q * 2); hurtA = 0.22 + q * 0.06; vib(40 + q * 20);
    floatText(['OUCH!', 'OUCH!!', 'OW-OW-OUCHIE!!!'][q - 1], L.bx + c * 5, L.by + c * 3.2, '#ff4d6a', c * (q === 3 ? 0.95 : 1.25), 1.4);
  }
  else { creepPlay('shriek'); if (b.hp < b.max * 0.35 && b.hp + d >= b.max * 0.35) { showBanner('HE\'S FURIOUS!', 'ALMOST THERE - KEEP POPPING!', '#ff3355'); setTimeout(() => bossLaugh('furious'), 1200); } }
}
const at2 = (k) => g.board[(k / COLS) | 0][k % COLS];
const clampX = (x) => Math.max(L.bx + L.cell * 2, Math.min(L.bx + L.cell * 8, x));
function updateResolve(dt) {
  const r = g.res; r.t += dt;
  if (r.t < r.dur) return;
  if (r.phase === 'fall') {
    for (let k = 0; k < g.fallOff.length; k++) if (g.fallOff[k]) g.anim[k] = g.time;
    g.fallOff.fill(0); sfx.land();
    resolveNext(false);
  } else {
    for (let k = 0; k < g.popMask.length; k++) if (g.popMask[k]) g.board[(k / COLS) | 0][k % COLS] = 0;
    g.popMask = new Uint8Array(ROWS * COLS);
    const c = L.cell;
    for (const k of g.popCrack) { const y = (k / COLS) | 0, x = k % COLS, v = g.board[y][x]; if (!isIce(v)) continue; g.board[y][x] = v + 10; g.anim[k] = g.time; const [px, py] = cellXY(x, y); for (let i = 0; i < 6; i++) part(px + c / 2, py + c / 2, rand(-120, 120), rand(-200, -40), rand(0.3, 0.6), rand(2, 4), '#e6fbff', 600, 1); }
    for (const k of g.popLit) { const y = (k / COLS) | 0, x = k % COLS, v = g.board[y][x]; if (!isDim(v)) continue; g.board[y][x] = v - DIM; g.anim[k] = g.time; const [px, py] = cellXY(x, y); ring(px + c / 2, py + c / 2, c * 1.3, 0, PAL[v - DIM]); for (let i = 0; i < 8; i++) part(px + c / 2, py + c / 2, rand(-90, 90), rand(-90, 90), rand(0.3, 0.6), 3, i % 2 ? '#ffffff' : PAL[v - DIM], 0, 1); }
    g.popCrack = []; g.popLit = [];
    resolveNext(true);
  }
}
// --- stage twists
function riseRow(kind) {
  if (g.board[0].some((v) => v)) { gameOver(); return; }
  g.board.shift();
  const row = new Int8Array(COLS), n = nColors(), garbage = kind === 'lava' ? 5 : 4;
  const idx = [...Array(COLS).keys()].sort(() => Math.random() - 0.5);
  for (let i = 0; i < COLS; i++) row[idx[i]] = i < garbage ? (kind === 'lava' ? LAVA : VINE) : 1 + (Math.random() * n | 0);
  g.board.push(row);
  g.anim.fill(-9);
  for (let x = 0; x < COLS; x++) g.anim[(ROWS - 1) * COLS + x] = g.time;
  const p = g.piece;
  if (p && collide(p.t, p.r, p.x, p.y)) { if (!collide(p.t, p.r, p.x, p.y - 1)) p.y--; else if (!collide(p.t, p.r, p.x, p.y - 2)) p.y -= 2; else { gameOver(); return; } }
  if (p) g.lowY = p.y;
  shake(0.35, 7); sfx.rise(kind);
  const [bx, by] = cellXY(0, ROWS - 1);
  for (let i = 0; i < 30; i++) part(bx + rand(0, L.cell * COLS), by + L.cell, rand(-80, 80), rand(-320, -80), rand(0.4, 0.9), rand(3, 6), kind === 'lava' ? (i % 2 ? '#b388ff' : '#3dffd8') : '#cfd8dc', 700, 0);
  startResolve();
}
function startGlitch() {
  const cand = [];
  for (let y = HID; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const v = g.board[y][x]; if (v >= 1 && v <= 5) cand.push(y * COLS + x); }
  if (!cand.length) { g.twistT = 0; return; }
  cand.sort(() => Math.random() - 0.5);
  g.glitch = { cells: cand.slice(0, Math.min(3, cand.length)), t: 0 };
  sfx.glitchWarn();
}
function applyGlitch() {
  const n = nColors();
  for (const k of g.glitch.cells) {
    const y = (k / COLS) | 0, x = k % COLS, v = g.board[y][x];
    if (!(v >= 1 && v <= 5)) continue;
    let nv = 1 + (Math.random() * n | 0); if (nv === v) nv = 1 + (nv % n);
    g.board[y][x] = nv; g.anim[k] = g.time;
    const [px, py] = cellXY(x, y);
    for (let i = 0; i < 8; i++) part(px + L.cell / 2, py + L.cell / 2, rand(-200, 200), rand(-200, 200), rand(0.2, 0.4), 3, i % 2 ? '#ff9e3d' : '#c77dff', 0, 1);
  }
  g.glitch = null; g.twistT = 0; sfx.glitch(); shake(0.15, 4); if (BG.hole) BG.hole.pulse = 1;
  floatText('GRAVITY WARP!', L.bx + L.cell * 5, L.by + L.cell * 4, '#c77dff', L.cell * 0.7);
  startResolve();
}
function updateTwists(dt) {
  g.twistT += dt;
  if (isMini()) { gatorChase(dt); miniTwist(dt); return; } // v16 mid-boss replaces the stage twist
  const m = mech();
  if (m === 2 && g.twistT > 30) { g.twistT = 0; riseRow('vine'); return; }
  if (m === 3) {
    const PER = 20;
    if (g.twistT > PER - 2.6 && !g.warn) { g.warn = { t: 0 }; sfx.rumble(); }
    if (g.warn) g.warn.t += dt;
    if (g.twistT > PER) { g.twistT = 0; g.warn = null; riseRow('lava'); }
    return;
  }
  if (m === 4) {
    if (!g.glitch && g.twistT > 6) startGlitch();
    else if (g.glitch) { g.glitch.t += dt; if (g.glitch.t > 1.3) applyGlitch(); }
  }
  if (m === 7) { // clockwork conveyor: 2 s warning (gears wind up, arrows flash), then the row slides one step
    const PER = 13;
    if (g.twistT > PER - 2 && !g.convWarn) { g.convWarn = { t: 0 }; sfx.gears(); }
    if (g.convWarn) g.convWarn.t += dt;
    if (g.twistT > PER) { if (shiftConveyor()) { g.twistT = 0; g.convWarn = null; } else g.twistT = PER - 0.25; }
    return;
  }
  if (m === 8) { // haunted fog
    if (!g.fog && g.twistT > 9) startFog();
    else if (g.fog) { const f = g.fog; f.t += dt; f.x += f.vx * dt; if (f.t > f.dur) { g.fog = null; g.twistT = 0; } }
    return;
  }
  if (m === 9 || m === 10 || m === 11 || m === 15) { // park spark / sea current / castle stone. Slow, one thing at a time.
    const PER = m === 10 ? 20 : 18;
    if (g.twistT > PER - 1.5 && !g.warn) g.warn = { t: 0 };
    if (g.warn) g.warn.t += dt;
    if (g.twistT > PER) { g.twistT = 0; g.warn = null; if (m === 9) atomicSpark(); else if (m === 10) seaCurrent(); else dropStone(); }
    return;
  }
  if (g.stage === BOSS && g.boss && g.boss.hp > 0) { // vampire summons bats that drop spider webs; gentle step-up below 35% hp
    const b = g.boss, per = b.hp < b.max * 0.35 ? 18 : 22;
    if (g.twistT > per - 2 && !b.warn) { b.warn = { t: 0 }; bossLaugh('bats'); }
    if (g.time >= b.nextLaugh) bossLaugh('idle'); // v14: he laughs every ~10-15 s (throttled)
    if (g.time >= (b.creepNext || 0)) {
      if (b.laugh > 0.4 || b.ouch > 0.3) b.creepNext = g.time + 2.2;
      else {
        const pool = CREEP_IDLE.filter((k) => k !== b.creepLast);
        const played = creepPlay(pool[Math.random() * pool.length | 0]);
        b.creepNext = g.time + (played ? rand(6.5, 11) : 0.45);
      }
    }
    if (b.warn) b.warn.t += dt;
    if (g.twistT > per) { g.twistT = 0; b.warn = null; batAttack(); }
  }
}
function atomicSpark() {
  const cand = [];
  for (let y = HID; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const v = g.board[y][x]; if (v >= 1 && v <= 5) cand.push(y * COLS + x); }
  if (!cand.length) return;
  const k = cand[Math.random() * cand.length | 0], y = (k / COLS) | 0, x = k % COLS, v = g.board[y][x], n = nColors();
  let nv = 1 + (Math.random() * n | 0); if (nv === v) nv = 1 + (nv % n);
  g.board[y][x] = nv; g.anim[k] = g.time;
  const [px, py] = cellXY(x, y), c = L.cell;
  for (let i = 0; i < 10; i++) part(px + c / 2, py + c / 2, rand(-160, 160), rand(-180, 40), rand(0.3, 0.6), 3, i % 2 ? '#7cf7ff' : '#ff4fd8', 0, 1);
  sfx.glitch(); floatText('ATOMIC SPARK!', L.bx + c * 5, py - c * 0.2, '#7cf7ff', c * 0.6, 0.9);
}
function seaCurrent() {
  const p = g.piece, c = L.cell, dir = Math.random() < 0.5 ? -1 : 1;
  if (p && !g.res && !collide(p.t, p.r, p.x + dir, p.y)) p.x += dir;
  if (aok()) tone(420, 0.28, 'sine', 0.07, { to: 240 });
  floatText(dir > 0 ? 'CURRENT \u2192' : '\u2190 CURRENT', L.bx + c * 5, L.by + c * 4, '#ff9ad5', c * 0.7, 1);
}
function dropStone() {
  const ok = lowCols(); if (!ok.length) return;
  const h = ok[Math.random() * ok.length | 0], y = h.top - 1;
  if (y <= HID + 1) return;
  const p = g.piece;
  if (p && ROT[p.t][p.r].some(([cx, cy]) => p.x + cx === h.x && p.y + cy >= y - 1)) return;
  g.board[y][h.x] = VINE; g.anim[y * COLS + h.x] = g.time;
  const [px, py] = cellXY(h.x, y), c = L.cell;
  for (let i = 0; i < 8; i++) part(px + c / 2, py, rand(-40, 40), rand(-80, 20), rand(0.3, 0.5), 3, '#c8b49a', 400, 0);
  sfx.clunk(); floatText('LOOSE STONE!', L.bx + c * 5, py - c * 0.4, '#ffb347', c * 0.6, 0.9);
}
function updateSolaris() {
  if (mech() !== 11 || state !== 'play' || g.tut) return;
  voxWarm('sol');
  const S = g.sol || (g.sol = { next: (g.time || 0) + 18 });
  if (g.time < S.next) return;
  voxPlay('sol', 'chuckle');
  S.next = g.time + rand(22, 34);
}
function shiftConveyor() {
  const p = g.piece, row = CONV_ROW;
  if (p && ROT[p.t][p.r].some(([cx, cy]) => p.y + cy >= row - 1)) return false; // never shove blocks into the falling piece
  const r = g.board[row], old = Array.from(r), d = g.convDir;
  for (let x = 0; x < COLS; x++) r[(x + d + COLS) % COLS] = old[x];
  g.convAt = g.time; g.convLast = d; g.convN++; if (g.convN % 3 === 0) g.convDir = -g.convDir;
  sfx.clunk(); shake(0.15, 3);
  const [bx, by] = cellXY(d > 0 ? 0 : COLS - 1, row);
  for (let i = 0; i < 12; i++) part(bx + L.cell / 2, by + L.cell / 2, rand(-60, 60), rand(-160, -40), rand(0.6, 1.1), rand(5, 9), 'rgba(230,230,230,0.6)', -40, 0);
  floatText(d > 0 ? 'CONVEYOR \u2192' : '\u2190 CONVEYOR', L.bx + L.cell * 5, by - L.cell * 0.6, '#ffb347', L.cell * 0.6, 0.9);
  startResolve();
  return true;
}
function startFog() {
  const cand = [];
  for (let y = HID + 2; y < ROWS; y++) for (let x = 1; x < COLS - 1; x++) if (g.board[y][x]) cand.push([x, y]);
  if (cand.length < 4) { g.twistT = 5; return; }
  const [x, y] = cand[Math.random() * cand.length | 0];
  g.fog = { x: x + 0.5, y: y + 0.5, vx: (Math.random() < 0.5 ? -1 : 1) * rand(0.2, 0.4), t: 0, dur: 4.6, r: 1.8 };
  sfx.whoosh();
}
const fogK = () => { const f = g.fog; return f ? Math.max(0, Math.min(1, f.t / 0.7, (f.dur - f.t) / 0.7)) : 0; };
function fogHides(x, y) { const f = g.fog; if (!f) return false; const k = fogK(); return k > 0.5 && Math.hypot(x + 0.5 - f.x, (y + 0.5 - f.y) * 1.1) < f.r * k; }
function vampPos() { // vampire portrait spot in the side column (bats launch from here)
  const c = L.cell, top = L.by + c * (6.8 + 1.75 * 3 + 1.6 + (g.maxChain >= 2 ? 1.5 : 0)), bot = L.by + c * VIS;
  return { x: L.sx + L.sw / 2, y: (top + bot) / 2, s: Math.max(c * 1.1, Math.min(L.sw * 0.5, (bot - top) * 0.46)) };
}
function batAttack() {
  const b = g.boss, hs = [];
  for (let x = 0; x < COLS; x++) { let top = ROWS; for (let y = 0; y < ROWS; y++) if (g.board[y][x]) { top = y; break; } hs.push({ x, top }); }
  const ok = hs.filter((h) => h.top > HID + 5).sort((a, b2) => b2.top - a.top).slice(0, 6); // only the lower columns, never near the top
  if (!ok.length) return;
  b.attacks++; sfx.bats(); creepPlay('shriek');
  const vp = vampPos(), n = Math.min(2, ok.length), pick = ok.sort(() => Math.random() - 0.5).slice(0, n);
  pick.forEach((h, i) => g.bats.push({ col: h.x, t: -i * 0.18, d: 1.0, x0: vp.x, y0: vp.y }));
  floatText('BAT SWARM!', L.bx + L.cell * 5, L.by + L.cell * 4, '#ff3355', L.cell * 0.8, 1.2);
}
function updateBats(dt) {
  for (let i = g.bats.length - 1; i >= 0; i--) {
    const bt = g.bats[i]; bt.t += dt;
    if (bt.t < bt.d || g.res) continue;
    g.bats.splice(i, 1);
    let y = ROWS - 1; while (y >= 0 && g.board[y][bt.col]) y--;
    const p = g.piece, blocked = p && ROT[p.t][p.r].some(([cx, cy]) => p.x + cx === bt.col && p.y + cy >= y - 1);
    const [px, py] = cellXY(bt.col, Math.max(HID, y));
    if (y > HID + 3 && !blocked) { g.board[y][bt.col] = bt.v || WEB; g.anim[y * COLS + bt.col] = g.time; if (bt.kind === 'ball') tone(300, 0.1, 'triangle', 0.1, { to: 180 }); else if (bt.kind === 'ink') tone(110, 0.16, 'sine', 0.1, { to: 60, lp: 360 }); else if (bt.kind === 'splash') sfx.splash(0.45); else sfx.web(); }
    for (let k = 0; k < 10; k++) part(px + L.cell / 2, py + L.cell / 2, rand(-120, 120), rand(-160, 40), rand(0.3, 0.6), 3, bt.kind === 'ball' ? (k % 2 ? '#ff4fa3' : '#ffffff') : bt.kind === 'splash' ? (k % 2 ? '#9fe08a' : '#2c4a2a') : (k % 2 ? '#e6e6f0' : '#5a1030'), 300, 0);
  }
}
function winGame() { setTimeout(() => runEnd(true), 0);
  const c = L.cell; g.won = true; g.piece = null; g.res = null; g.bats = []; g.fog = null;
  state = 'won'; overT = 0; paused = false; for (const k in holds) delete holds[k];
  if (!SANDBOX) { g.score += WIN_BONUS; g.winBonus = WIN_BONUS; } g.pop = 1;
  for (let y = HID; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const v = g.board[y][x]; if (!v) continue; const [sx, sy] = cellXY(x, y); TUMBLE.push({ x: sx + c / 2, y: sy + c / 2, vx: rand(-260, 260), vy: rand(-700, -200), r: 0, vr: rand(-8, 8), c: spr(v), s: c }); g.board[y][x] = 0; }
  const vp = vampPos();
  for (let i = 0; i < 40; i++) { const a = rand(0, 6.28), v = rand(120, 420); part(vp.x, vp.y, Math.cos(a) * v, Math.sin(a) * v, rand(0.6, 1.2), rand(4, 8), i % 2 ? '#2a0614' : '#ff3355', -60, 0); }
  coinBurst(cx0(), cy0(), 40); confetti(140);
  g.danger = false; pendFX = null; g.wipe = null; musicStop();
  if (aok() && ensureEngine()) { const vt = stageTrack(BOSS); if (!xmFanfare(vt, A.ctx.currentTime + 1.4, true)) fanfare(M.E, vt, A.ctx.currentTime + 1.4); setTimeout(() => { if (state === 'won' || state === 'entry') sfx.cheer(); }, 2600); }
  bankRun();
}
// speed ramps per level but flattens out. Stages 10-12 sit a hair under the late-game floor.
// The vampire fight keeps the old stage-10 floor so he is not suddenly meaner. Boss speed stays flat.
function gravFloor() { return gravFloorAt(g.stage); }
function gravCurve(lv, st) { // v40: one notch slower (7%). Same ramp shape, same boss fights.
  const l = lv - 1, v = 1.07 * Math.pow(0.94, Math.min(l, 4)) * Math.pow(0.92, Math.max(0, l - 4)) * (st >= 7 ? 0.94 : 1);
  return Math.max(gravFloorAt(st), v); }
function gravFloorAt(st) { return st >= 16 ? 0.15 : st >= 12 ? 0.14 : st >= 8 ? 0.15 : 0.17; }
function gravInterval() { if (g.tut) return 1.1; if (g.boss) { if (g.boss.grav == null) g.boss.grav = gravCurve(g.level, g.stage); return g.boss.grav; } return gravCurve(g.level, g.stage); } // bosses: flat speed
function updateGame(dt) {
  g.time += dt;
  g.pop = Math.max(0, g.pop - dt * 2.5);
  g.wob = Math.max(0, (g.wob || 0) - dt * 6);
  const gap = g.score - g.disp;
  g.disp = gap > 0 ? Math.min(g.score, g.disp + Math.max(60, gap * 7) * dt) : g.score;
  if (g.wipe) { g.wipe.t += dt; if (g.wipe.t >= 0.5 && !g.res) applyWipe(); }
  updateDanger(dt);
  if (g.boss) { const b = g.boss; b.hit = Math.max(0, b.hit - dt); b.laugh = Math.max(0, b.laugh - dt); b.ouch = Math.max(0, b.ouch - dt); b.barShake = Math.max(0, b.barShake - dt * 1.2); b.disp += (b.hp - b.disp) * Math.min(1, dt * 4); }
  if (g.bats && g.bats.length) updateBats(dt);
  if (g.wave) { g.wave.t += dt; if (g.wave.t > 1.2) g.wave = null; } if (g.murk) { g.murk.t += dt; if (g.murk.t > g.murk.dur) g.murk = null; }
  if (g.handoff) updateHandoff();
  else if (isMini() && g.boss.doneAt && g.time - g.boss.doneAt > (g.boss.kind === 'surfer' ? 4.6 : g.boss.kind === 'gator' ? 5.2 : g.boss.kind === 'maw' ? 3.4 : 3) && !g.res && state === 'play') miniNext(); // v18: the womp womp finishes first
  if (mech() === 11) updateSolaris();
  voxPump();
  if (g.res) { updateResolve(dt); return; }
  if (!g.piece) return;
  updateTwists(dt);
  if (!g.piece || g.res || state !== 'play') return;
  updateHolds(dt);
  if (!g.piece || g.res || state !== 'play') return;
  const iv = gravInterval(), step = g.soft ? Math.min(iv / 20, 0.05) : iv;
  g.grav += dt;
  while (g.grav >= step) {
    g.grav -= step;
    if (!grounded()) { g.piece.y++; if (g.soft && step < 0.06) softTrail(); if (g.piece.y > g.lowY) { g.lowY = g.piece.y; g.resets = 0; g.lock = 0; } }
    else { g.grav = 0; break; }
  }
  if (grounded()) { g.lock += dt; if (g.lock >= LOCK_T || g.resets >= 15) lockPiece(false); }
  else g.lock = 0;
}
function qualifies(s) { return !SANDBOX && s > 0 && (scores.length < 10 || s > scores[scores.length - 1].s); }
function gameOver() {
  g.piece = null; g.res = null; state = 'dying'; overT = 0; paused = false; g.warn = null; g.glitch = null;
  for (const k in holds) delete holds[k];
  const c = L.cell;
  for (let y = HID; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const v = g.board[y][x];
    if (!v) continue;
    const [sx, sy] = cellXY(x, y);
    TUMBLE.push({ x: sx + c / 2, y: sy + c / 2, vx: rand(-220, 220), vy: rand(-650, -150) - (ROWS - y) * 8, r: 0, vr: rand(-8, 8), c: spr(v), s: c });
    g.board[y][x] = 0;
  }
  g.danger = false; pendFX = null; g.wipe = null; musicStop(); sfx.over(); shake(0.4, 8); vib(120);
  bankRun(); runEnd(false); if (maybeShowAd('gameover') === false && !isFullEdition()) { adSkip = 0; adT = 0; }
  overJoke = OVER_JOKES[Math.random() * OVER_JOKES.length | 0];
}
function submitEntry() {
  const n = ent.map((c) => String.fromCharCode(c)).join('');
  if (SANDBOX) { if (g.won) { g.saved = true; state = 'won'; overT = 4; } else { state = 'over'; overT = 0; } return; }
  const rec = { n, s: g.score, l: g.popped, lv: g.level, d: Date.now() };
  scores.push(rec); scores.sort((a, b) => b.s - a.s); scores = scores.slice(0, 10);
  store.set('bb_scores_v2', scores); lastInit = n; store.set('bb_init', n);
  rankNew = scores.indexOf(rec) + 1;
  if (g.won) { g.saved = true; state = 'won'; overT = 4; } else { state = 'over'; overT = 0; }
  sfx.cheer();
}
const best = () => Math.max(scores.length ? scores[0].s : 0, g.score);
// debug/test hooks
const LETTERS = { '.': 0, B: 1, Y: 2, P: 3, G: 4, O: 5, '*': RAINBOW, V: VINE, L: LAVA, W: WEB,
  b: DIM + 1, y: DIM + 2, p: DIM + 3, g: DIM + 4, o: DIM + 5, 1: ICE + 1, 2: ICE + 2, 3: ICE + 3, 4: ICE + 4, 5: ICE + 5, '!': ICE2 + 1, '@': ICE2 + 2, '#': ICE2 + 3, '$': ICE2 + 4, '%': ICE2 + 5 };
const dbg = {
  figPx(kind) { const C = BG['fcv_' + kind]; if (!C) return -1; const d = C.x.getImageData(0, 0, C.width, C.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n; }, voices: { crash: surfCrash, womp: wompWomp, chomp: gatorChomp, clank: metalClank, laugh: vampLaugh2, laugh3: vampLaugh3, ouch: vampOuch, defeat: vampDefeatCry, say: bossSay }, laughs: LAUGHS, lines: BOSS_LINES, mini: MINI, lineSpec: bossLineSpec, specJaw,
  startMini(kind) { const idx = { surfer: 3, gator: 7, maw: 13 }[kind]; if (idx == null) return false; dbg.setStage(idx); return true; },
  audio() { return A; }, ambKind() { return AMB.kind; }, paintSurfer(...a) { return paintSurfer(...a); }, // v24 hiss meter hooks, v25 pose sheet
  miniState() { const b = g.boss; if (!isMini()) return null; const F = BG['f_' + b.kind]; return { kind: b.kind, hp: b.hp, max: b.max, lv: b.lv, talk: b.talk ? Object.assign({}, b.talk) : null, said: b.said.slice(), hz: b.hz, nudges: b.nudges, drops: b.drops, murks: b.murks, doneAt: b.doneAt, pose: F ? F.pose : null, ww: F ? F.ww : -1, dw: F ? F.dw : -1, wipes: (b.wipes || []).slice(), crashes: b.crashes || 0, womps: b.womps || 0, wompAt: b.wompAt || 0, ouch: b.ouch, jaw: F ? F.jaw : 0, lt: F ? F.lt : -1, gone: F ? F.gone : 1, lunges: b.lunges || 0, chomps: b.chomps || 0, bites: (b.bites || []).length, teeth: b.teeth || 0, clanks: b.clanks || 0, lunge: F ? F.lunge || 0 : 0, emerge: F ? F.emerge || 0 : 0, close: F ? F.close || 0 : 0, spin: F ? F.spin || 0 : 0, flip: F ? (F.flip == null ? -1 : F.flip) : -1, flips: F ? F.flips || 0 : 0, oceanRows: BG.oceanRows || 0, tell: F ? F.tell || 0 : 0, boot: !!BG.boot, teethFly: (BG.teethFly || []).length, level: g.level, stage: g.stage, ep: effPop(), track: desiredTrack() }; },
  setPopped(n) { g.popped = n; g.level = Math.floor(effPop() / LEVEL_POPS) + 1; }, get level() { return g.level; },
  get beat() { return Object.assign({}, g.beat); }, get bossPops() { return g.bossPops; }, get handoff() { return { pending: g.handoff ? Object.assign({}, g.handoff) : null, last: g.lastHandoff ? Object.assign({}, g.lastHandoff) : null, n: g.handoffs || 0 }; }, effPop() { return effPop(); }, // offline rendering of the boss voices (preview export)
  setup(rows, piece) {
    for (let y = 0; y < ROWS; y++) g.board[y].fill(0);
    rows.forEach((s, i) => { const y = ROWS - rows.length + i; [...s].forEach((ch, x) => { g.board[y][x] = LETTERS[ch] || 0; }); });
    g.res = null; g.glitch = null; g.warn = null; g.twistT = 0;
    if (piece) { g.piece = { t: piece.t, r: piece.r || 0, x: piece.x, y: piece.y == null ? 2 : piece.y, cols: [...piece.cols].map((ch) => LETTERS[ch]) }; g.lock = 0; g.resets = 0; g.lowY = g.piece.y; }
  },
  setStage(i) { g.popped = STAGE_EP[i] || 0; g.bossPops = 0; g.level = Math.floor(g.popped / LEVEL_POPS) + 1; enterStage(i); bgFade = 0; },
  solSay() { if (mech() !== 11) return 0; return solPlay(); }, solReady() { return !!VOX.buf['sol/chuckle']; }, warmSol() { voxWarm('sol'); },
  get reach() { return reach; },
  bossHP(n) { if (g.boss) { g.boss.hp = n; g.boss.disp = n; } return !!g.boss; },
  bossHit(d) { if (!g.boss) return false; hitBoss(d); return true; }, bossLaugh(w, force) { if (force && g.boss) { g.boss.lastLaugh = -99; g.boss.ouch = 0; if (g.boss.lunge && g.boss.lunge.done) g.boss.lunge = null; } return bossLaugh(w || 'test'); },
  laughState() { const V = BG.vamp; return V ? { lv: V.lv, lt: V.lt, ld: V.ld } : null; },
  hitBoss(n) { if (g.boss) hitBoss(n); },
  musicTrack(i, bar) { if (!M.timer) return false; M.pending = null; pendBanner = null; M.track = i; M.step = (bar || 0) * 16; M.E.setTrack(i, A.ctx.currentTime); if (xmUsable(i)) xmPlay(i, A.ctx.currentTime + 0.05); return true; },
  get amb() { return { on: !!AMB.L, kind: AMB.kind, events: AMB.events, waves: AMB.waves, out: AMB.L ? AMB.L.out.gain.value : 0, bus: A.amb ? A.amb.gain.value : 0 }; },
  ambLevel(v) { if (A.amb) A.amb.gain.value = v; },
  get settings() { return JSON.parse(JSON.stringify(settings)); }, get opt() { return { open: opt.open, confirm: opt.confirm, from: opt.from }; },
  get buses() { return A.ctx ? { mus: A.mus.gain.value, sfx: A.sfx.gain.value, amb: A.amb.gain.value } : null; },
  setBG(i) { setBG(i); },
  get xm() { return { on: XM.on, gain: XM.gain, prime: XM.prime, dly: Object.assign({}, XM.dly), sd: XM.sd ? XM.sd.gain.value : 1, sr: A.ctx ? A.ctx.sampleRate : 0, track: XM.track, playing: !!XM.src, t0: XM.t0, plays: XM.plays, fans: XM.fans, danger: !!XM.dSrc, dangerOn: XM.dOn, loaded: Object.keys(XM.buf), failed: Object.keys(XM.failed), err: XM.lastErr, duck: XM.duck ? XM.duck.gain.value : 1, now: A.ctx ? A.ctx.currentTime : 0, pos: A.ctx && XM.src ? ((A.ctx.currentTime - XM.t0) % xmLoopLen(XM.track) + xmLoopLen(XM.track)) % xmLoopLen(XM.track) : -1 }; },
  xmGain(v) { XM.gain = v; if (XM.bus) XM.bus.gain.value = v; },
  xmEnable(v) { XM.on = !!v; if (!XM.on) xmStopAll(); },
  renderPreview,
  lightning() { if (BG.storm) BG.storm.next = 0; },
  setCash(n) { wallet.cash = n; saveWallet(); },
  cells(t, r) { return ROT[t][r]; }, collide(t, r, x, y) { return collide(t, r, x, y); },
  place(r, x) { const p = g.piece; if (!p || g.res || collide(p.t, r, x, p.y)) return false; p.r = r; p.x = x; return true; }, drop() { if (g.piece && !g.res) { hardDrop(); return true; } return false; },
  timeScale(v) { TS = v; }, board() { return g.board.map((r) => Array.from(r)); }, setEdition, gameOver() { gameOver(); }, setScore(n) { g.score = n; g.disp = n; },
  gatorSink() { if (BG.gator) BG.gator.nextSink = 0; },
  setTwistT(v) { g.twistT = v; },
  twistNow() { g.twistT = 999; if (mech() === 3) g.warn = { t: 3 }; if (mech() === 7) g.convWarn = { t: 2 }; if (g.boss) g.boss.warn = { t: 2 }; },
  hideBanner() { banner = null; pendBanner = null; },
  setRM(v) { settings.rm = !!v; saveSettings(); return settings.rm; },
  sunLid() { return sunLid(T); }, sunLidAt(t) { return sunLidAt(t); },
  holdSun(k) { sunHold = k == null ? null : Math.max(0, Math.min(1, +k || 0)); return sunLid(T); },
  sunGeom() { return BG.sunGeom || null; },
  framePhase() { return framePhase(); },
  frameAudit, frameId,
  rows() { return g.board.map((r) => [...r].map((v) => Object.keys(LETTERS).find((k) => LETTERS[k] === v) || '?').join('')); },
  sample(n) { const out = []; for (let i = 0; i < n; i++) out.push(makePiece(0).cols); return out; },
};
// ---------------------------------------------------------------- input
const holds = {};
let ent = [65, 65, 65], entSel = 0, sortKey = 's', confirmReset = false, pending = null, hoverId = null;
const pressAnim = {}, heldBtn = new Map(), gest = new Map();
let UI = [];
function act(a) {
  if (state !== 'play' || paused || !g.piece || g.res) return;
  if (g.tut && g.tut.lock && a !== 'hard' && a !== 'soft') return;
  switch (a) {
    case 'left': if (tryMove(-1, 0)) sfx.move(); break;
    case 'right': if (tryMove(1, 0)) sfx.move(); break;
    case 'rot': rotate(1); break;
    case 'ccw': rotate(-1); break;
    case 'soft': if (tryMove(0, 1)) { g.grav = 0; sfx.move(); } break;
    case 'hard': hardDrop(); break;
  }
}
function holdStart(k) {
  if (holds[k]) { holds[k].n++; return; }
  holds[k] = { t: 0, r: 0, n: 1 };
  if (k === 'down') g.soft = true; else act(k);
}
function holdEnd(k) { const h = holds[k]; if (!h) return; if (--h.n <= 0) { delete holds[k]; if (k === 'down') g.soft = false; } }
function updateHolds(dt) {
  for (const k of ['left', 'right']) {
    const h = holds[k]; if (!h) continue;
    h.t += dt;
    if (h.t >= DAS) { h.r += dt; while (h.r >= ARR) { h.r -= ARR; act(k); } }
  }
}
function setPaused(p) {
  if (state !== 'play' || paused === p) return;
  paused = p; if (!p) { pmenu = false; opt.open = false; } for (const k in holds) delete holds[k]; g.soft = false; heldBtn.clear(); gest.clear();
  sfx.pause();
}
function toggleSound() {
  settings.sound = !settings.sound; saveSettings();
  if (A.master) A.master.gain.value = settings.sound ? 0.8 : 0;
}
let DBG_STAGE = TEST_STAGE;
let DBG_BOSS = null; try { DBG_BOSS = TEST_Q.get('boss'); } catch (e) { /* ignore */ }
if (DBG_BOSS === 'vampire') { DBG_BOSS = null; DBG_STAGE = LAST_STAGE + 1; } else if (DBG_BOSS && !MINI[DBG_BOSS]) DBG_BOSS = null;
if (DBG_BOSS) state = 'title'; // ?boss= still waits on the title. ?stage=N starts itself after layout.
function warmStageAudio() {
  try {
    const st = (g && g.stage) | 0;
    xmPrefetch(stageTrack(Math.min(LAST_STAGE, st)));
    if (st >= 11 || DBG_BOSS === 'vampire') voxWarm('vamp');
    if (fileTune() && A.ctx) genreFilePlay(genreKey());
  } catch (e) { /* optional */ }
}
function startGame(daily) { if (!daily && !DBG_STAGE && !DBG_BOSS && !SANDBOX && (FORCE_TUT || (!store.get('bb_tut', 0) && !navigator.webdriver))) { startTutorial(); return; } newGame(); if (daily) startDaily(); state = 'play'; paused = false; M.step = 0; adSkip = 2; if (DBG_BOSS) dbg.startMini(DBG_BOSS); else if (DBG_STAGE > 1) dbg.setStage(DBG_STAGE - 1); warmStageAudio(); }
function startAtStage(i) { i = i | 0; if (i <= 0) { startGame(); return; } if (i > LAST_STAGE || !stageOpen(i)) return; newGame(); state = 'play'; paused = false; M.step = 0; adSkip = 2; dbg.setStage(i); warmStageAudio(); }
function toMenu() { opt.open = false; state = 'title'; paused = false; setBG(5); M.stage = 0; confirmReset = false; P.length = 0; TUMBLE.length = 0; banner = null; }
function doAction(id) {
  if (typeof id === 'string' && /^stg\d+$/.test(id)) {
    const i = +id.slice(3);
    if (!stageOpen(i)) { floatText('LOCKED', W / 2, H * 0.22, '#ffd180', 22, 1.2); sfx.blip(); return; }
    startAtStage(i); return;
  }
  switch (id) {
    case 'play': case 'restart': startGame(); break;
    case 'again': startGame(!!g.daily); break;
    case 'scores': state = 'scores'; confirmReset = false; break;
    case 'howto': state = 'howto'; break;
    case 'stages': state = 'stages'; break;
    case 'daily': startGame(true); break;
    case 'stats': state = 'stats'; break;
    case 'tutSkip': tutDone(true); break;
    case 'adSkip': adSkip = 2; break;
    case 'goFull': adSkip = 2; openStore(); shop.modal = 'upgrade'; break;
    case 'store': openStore(); break;
    case 'back': case 'menu': toMenu(); break;
    case 'resume': setPaused(false); break;
    case 'options': openOptions(state === 'play' ? 'pause' : 'title'); break;
    case 'sort': sortKey = sortKey === 's' ? 'l' : sortKey === 'l' ? 'lv' : 's'; break;
    case 'reset': confirmReset = true; break;
    case 'resetNo': confirmReset = false; break;
    case 'resetYes': if (SANDBOX) { confirmReset = false; floatText('TEST LINK. SCORES STAY.', W / 2, H * 0.22, '#ffd180', 18, 1.4); break; } scores = []; store.set('bb_scores_v2', scores); confirmReset = false; break;
  }
}
function hitUI(x, y) {
  for (let i = UI.length - 1; i >= 0; i--) { const b = UI[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; }
  return null;
}
const CTRL = { c_left: 'left', c_right: 'right', c_down: 'down' };
function pressButton(b, x, y, pid) {
  const id = b.id;
  if (opt.open) { optPress(b, x); return; }
  pressAnim[id] = 0;
  if (id.startsWith('c_')) {
    heldBtn.set(pid, id);
    if (CTRL[id]) holdStart(CTRL[id]); else if (id === 'c_rot') act('rot'); else if (id === 'c_hard') act('hard');
    return;
  }
  if (id === 'pause') { setPaused(true); return; }
  if (id === 'pu') { openPU(); sfx.blip(); return; }
  if (shop.modal && id !== 'modalOk') return;
  if (id === 'modalOk') { shop.modal = null; sfx.blip(); return; }
  if (id.startsWith('tab')) { shop.tab = +id.slice(3); sfx.blip(); return; }
  if (id.startsWith('buy_')) { buyPU(id.slice(4)); return; }
  if (id.startsWith('bg_')) { buyBG(id.slice(3)); return; }
  if (id.startsWith('skin_')) { buySkin(id.slice(5)); return; }
  if (id.startsWith('tune_')) { buyTune(id.slice(5)); return; }
  if (id === 'upgrade') { if (!isFullEdition()) shop.modal = 'upgrade'; sfx.blip(); return; }
  if (id.startsWith('use_')) { usePU(id.slice(4)); return; }
  if (id.startsWith('pbuy_')) { buyPU(id.slice(5)); return; }
  if (id === 'puClose') { closePU(); return; }
  if (id === 'snd') { toggleSound(); if (settings.sound) { audioUnlock(); sfx.punch(); } else if (silentEl) silentEl.pause(); return; }
  if (id.startsWith('up') || id.startsWith('dn')) {
    const i = +id.slice(2); entSel = i;
    ent[i] = 65 + ((ent[i] - 65 + (id[0] === 'u' ? 1 : 25)) % 26); sfx.blip(); return;
  }
  if (pending) return;
  sfx.punch(); burst(x, y);
  if (id === 'ok') { submitEntry(); return; }
  pending = { id, t: 0.22 };
}
function onDown(e) {
  if (e.cancelable) e.preventDefault();
  audioUnlock();
  if (rotated()) return; // v27: no taps through the rotate screen
  if (state === 'start') { stTap(e.clientX, e.clientY); return; }
  const x = e.clientX, y = e.clientY, b = hitUI(x, y);
  if (b) { pressButton(b, x, y, e.pointerId); return; }
  if (opt.open) return;
  if (state === 'title') logoTap(y);
  if (state === 'play' && !paused) {
    const now = performance.now();
    gest.set(e.pointerId, { sx: x, sy: y, ax: x, ay: y, t0: now, moved: false, axis: null, hist: [[x, y, now]] });
  }
}
function onMove(e) {
  const x = e.clientX, y = e.clientY;
  if (opt.drag) { if (e.cancelable) e.preventDefault(); setSlider(opt.drag.id, x); return; }
  if (e.pointerType === 'mouse') { const b = hitUI(x, y); hoverId = b ? b.id : null; }
  const p = gest.get(e.pointerId);
  if (!p) return;
  if (e.cancelable) e.preventDefault();
  const now = performance.now();
  p.hist.push([x, y, now]); while (p.hist.length > 2 && now - p.hist[0][2] > 200) p.hist.shift();
  const dx = x - p.sx, dy = y - p.sy;
  if (!p.axis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) p.axis = Math.abs(dx) > Math.abs(dy) ? 'h' : dy > 0 ? 'v' : 'u';
  const step = L.cell * 0.85;
  if (p.axis === 'h') {
    while (x - p.ax >= step) { p.ax += step; act('right'); p.moved = true; }
    while (p.ax - x >= step) { p.ax -= step; act('left'); p.moved = true; }
  } else if (p.axis === 'v') {
    while (y - p.ay >= step) { p.ay += step; act('soft'); p.moved = true; }
  }
}
function onUp(e) {
  if (opt.drag) { const sl = SLIDERS.find((s) => s[0] === opt.drag.id); opt.drag = null; saveSettings(); if (sl) sliderPreview(sl[1], true); }
  const hb = heldBtn.get(e.pointerId);
  if (hb) { heldBtn.delete(e.pointerId); if (CTRL[hb]) holdEnd(CTRL[hb]); }
  const p = gest.get(e.pointerId);
  if (p) {
    gest.delete(e.pointerId);
    if (e.type === 'pointercancel') return;
    const x = e.clientX, y = e.clientY, now = performance.now();
    const dist = Math.hypot(x - p.sx, y - p.sy);
    // flick velocity from the last move samples (ignore a short pause at release)
    const hl = p.hist[p.hist.length - 1];
    let h0 = hl;
    for (let i = p.hist.length - 1; i >= 0 && hl[2] - p.hist[i][2] <= 120; i--) h0 = p.hist[i];
    const vy = (hl[1] - h0[1]) / Math.max(1, hl[2] - h0[2]), fresh = now - hl[2] < 160;
    if (!p.axis && now - p.t0 < 350 && dist < 14) act('rot');
    else if (p.axis === 'v') {
      if (fresh && vy > 0.8 && y - p.sy > L.cell * 1.2) act('hard');
    } else if (p.axis === 'u' && p.sy - y > L.cell * 1.5) act('rot');
  }
  audioUnlock();
}
cv.addEventListener('pointerdown', onDown, { passive: false });
window.addEventListener('pointermove', onMove, { passive: false });
window.addEventListener('pointerup', onUp, { passive: false });
window.addEventListener('pointercancel', onUp, { passive: false });
// iOS: kill scrolling, rubber-banding, pinch and double-tap zoom
['touchstart', 'touchmove', 'touchend'].forEach((ev) => document.addEventListener(ev, (e) => { if (e.cancelable) e.preventDefault(); if (ev === 'touchend') audioUnlock(); }, { passive: false }));
['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down' };
window.addEventListener('keydown', (e) => {
  audioUnlock();
  const k = e.key;
  if (k.startsWith('Arrow') || k === ' ') e.preventDefault();
  if (k === 'm' || k === 'M') { toggleSound(); return; }
  if (k === 'n' || k === 'N') { if (settings.vMusic > 0) { settings.vMusicLast = settings.vMusic; settings.vMusic = 0; } else settings.vMusic = settings.vMusicLast || 70; applyVolumes(); saveSettings(); return; }
  if (opt.open) { if (k === 'Escape' || k === 'Backspace') closeOptions(); return; }
  if (state === 'start') { if (!e.repeat && (k === 'Enter' || k === ' ')) stTap(W / 2, H / 2); return; }
  if (state === 'title') { if (!e.repeat && !pending && (k === 'Enter' || k === ' ')) { sfx.punch(); burst(W / 2, H / 2); pending = { id: 'play', t: 0.22 }; } return; }
  if (state === 'scores' || state === 'howto' || state === 'stats' || state === 'stages') { if (k === 'Escape' || k === 'Enter' || k === 'Backspace') toMenu(); return; }
  if (state === 'over') { if (!e.repeat && k === 'Enter') startGame(); else if (k === 'Escape') toMenu(); return; }
  if (state === 'won') { if (!e.repeat && k === 'Enter' && (g.saved || !qualifies(g.score)) && overT > 1.2) startGame(); else if (k === 'Escape') toMenu(); return; }
  if (state === 'entry') {
    if (/^[a-zA-Z]$/.test(k)) { ent[entSel] = k.toUpperCase().charCodeAt(0); entSel = Math.min(2, entSel + 1); sfx.blip(); }
    else if (k === 'Backspace' || k === 'ArrowLeft') entSel = Math.max(0, entSel - 1);
    else if (k === 'ArrowRight') entSel = Math.min(2, entSel + 1);
    else if (k === 'ArrowUp') ent[entSel] = 65 + (ent[entSel] - 64) % 26;
    else if (k === 'ArrowDown') ent[entSel] = 65 + (ent[entSel] - 40) % 26;
    else if (k === 'Enter') submitEntry();
    return;
  }
  if (state !== 'play') return;
  if (k === 'p' || k === 'P' || k === 'Escape') { setPaused(!paused); return; }
  if (paused || e.repeat) return;
  if (KEYMAP[k]) holdStart(KEYMAP[k]);
  else if (k === 'ArrowUp' || k === 'x' || k === 'X') act('rot');
  else if (k === 'z' || k === 'Z') act('ccw');
  else if (k === ' ') act('hard');
});
window.addEventListener('keyup', (e) => { if (KEYMAP[e.key]) holdEnd(KEYMAP[e.key]); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (state === 'play') setPaused(true); musicStop(); if (A.ctx) A.ctx.suspend(); if (silentEl) silentEl.pause(); }
  else {
    if (A.ctx) { const p = A.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    if (A.unlocked && settings.sound && silentEl && silentEl.paused) { const p = silentEl.play(); if (p && p.catch) p.catch(() => {}); }
  }
});
window.addEventListener('pageshow', () => { if (A.ctx && A.ctx.state !== 'running') { const p = A.ctx.resume(); if (p && p.catch) p.catch(() => {}); } });
window.addEventListener('click', audioUnlock, true);
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 250));
// ---------------------------------------------------------------- UI drawing
function icon(name, s) {
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#03243a'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  const tri = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s))); ctx.closePath(); ctx.stroke(); ctx.fill(); };
  switch (name) {
    case 'left': tri([[0.35, -0.4], [0.35, 0.4], [-0.4, 0]]); break;
    case 'right': tri([[-0.35, -0.4], [-0.35, 0.4], [0.4, 0]]); break;
    case 'down': tri([[-0.4, -0.3], [0.4, -0.3], [0, 0.4]]); break;
    case 'up': tri([[-0.4, 0.3], [0.4, 0.3], [0, -0.4]]); break;
    case 'hard':
      tri([[-0.4, -0.5], [0.4, -0.5], [0, -0.05]]); tri([[-0.4, -0.05], [0.4, -0.05], [0, 0.4]]);
      ctx.strokeRect(-0.45 * s, 0.45 * s, 0.9 * s, 0.12 * s); ctx.fillRect(-0.45 * s, 0.45 * s, 0.9 * s, 0.12 * s); break;
    case 'rot':
      ctx.lineCap = 'round';
      ctx.lineWidth = s * 0.26; ctx.beginPath(); ctx.arc(0, 0, s * 0.3, -Math.PI * 0.5, Math.PI * 1.15); ctx.stroke();
      ctx.lineWidth = s * 0.13; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, s * 0.3, -Math.PI * 0.5, Math.PI * 1.15); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.lineWidth = 3; ctx.strokeStyle = '#03243a';
      tri([[-0.12, -0.55], [0.22, -0.3], [-0.12, -0.05]]); break;
    case 'spk': case 'mute':
      ctx.beginPath(); ctx.moveTo(-0.45 * s, -0.15 * s); ctx.lineTo(-0.25 * s, -0.15 * s); ctx.lineTo(0, -0.4 * s); ctx.lineTo(0, 0.4 * s); ctx.lineTo(-0.25 * s, 0.15 * s); ctx.lineTo(-0.45 * s, 0.15 * s); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.lineCap = 'round'; ctx.lineWidth = s * 0.09; ctx.strokeStyle = '#fff'; ctx.beginPath();
      if (name === 'spk') { ctx.arc(0.05 * s, 0, 0.2 * s, -0.9, 0.9); ctx.moveTo(0.05 * s + Math.cos(-0.9) * 0.36 * s, Math.sin(-0.9) * 0.36 * s); ctx.arc(0.05 * s, 0, 0.36 * s, -0.9, 0.9); }
      else { ctx.moveTo(0.15 * s, -0.18 * s); ctx.lineTo(0.45 * s, 0.18 * s); ctx.moveTo(0.45 * s, -0.18 * s); ctx.lineTo(0.15 * s, 0.18 * s); }
      ctx.stroke(); ctx.lineCap = 'butt'; break;
    case 'bolt': tri([[0.08, -0.45], [-0.25, 0.06], [0.0, 0.06], [-0.1, 0.45], [0.26, -0.08], [0.02, -0.08]]); break;
    case 'pause':
      ctx.strokeRect(-0.3 * s, -0.35 * s, 0.2 * s, 0.7 * s); ctx.fillRect(-0.3 * s, -0.35 * s, 0.2 * s, 0.7 * s);
      ctx.strokeRect(0.1 * s, -0.35 * s, 0.2 * s, 0.7 * s); ctx.fillRect(0.1 * s, -0.35 * s, 0.2 * s, 0.7 * s); break;
  }
}
const btnCache = {};
function paintButtonFace(w, h, label, color, o, r) {
  rr(-w / 2, -h / 2 + 5, w, h, r); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
  let fill = color;
  if (Array.isArray(color)) {
    fill = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    color.forEach((c, i) => fill.addColorStop(i / (color.length - 1), c));
  }
  const cheapGlow = phoneScreen() || qual >= 1;
  if (o.glow !== false && Array.isArray(color) && !cheapGlow) { ctx.shadowColor = 'rgba(29,233,182,0.55)'; ctx.shadowBlur = 14; }
  if (o.glow !== false && Array.isArray(color) && cheapGlow) { ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(29,233,182,0.28)'; rr(-w / 2, -h / 2, w, h, r); ctx.stroke(); }
  rr(-w / 2, -h / 2, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3; ctx.strokeStyle = '#03243a'; ctx.stroke();
  rr(-w / 2 + 4, -h / 2 + 4, w - 8, h * 0.36, r * 0.6); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
  if (o.icon) icon(o.icon, Math.min(w, h) * 0.6);
  else fitTxt(label, 0, 2, o.fs || h * 0.42, w * 0.86, '#fff', '#03243a');
}
function buttonFace(label, color, w, h, o, r) {
  const key = [label, Array.isArray(color) ? color.join(',') : color, w.toFixed(1), h.toFixed(1), o.icon || '', o.fs || '', r.toFixed(1), o.glow === false ? 0 : 1, DPR, phoneScreen() || qual >= 1 ? 1 : 0].join('|');
  let face = btnCache[key];
  if (face) return face;
  const pad = 12, cssW = w + pad * 2, cssH = h + pad * 2 + 6;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(cssW * DPR)); c.height = Math.max(1, Math.ceil(cssH * DPR));
  const prev = ctx;
  ctx = c.getContext('2d');
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.translate(pad + w / 2, pad + h / 2);
  paintButtonFace(w, h, label, color, o, r);
  ctx = prev;
  face = { c, cssW, cssH, ox: pad + w / 2, oy: pad + h / 2, key };
  btnCache[key] = face;
  return face;
}
function button(id, x, y, w, h, label, color, o) {
  o = o || {};
  UI.push({ id, x: x - w / 2, y: y - h / 2, w, h });
  let sc = 1, rot = o.rot || 0;
  if (pressAnim[id] != null) sc = 1 - 0.18 * Math.sin(Math.min(1, pressAnim[id] / 0.25) * Math.PI);
  for (const v of heldBtn.values()) if (v === id) sc = 0.88;
  if (hoverId === id) rot += Math.sin(T * 20) * 0.05;
  const r = o.r != null ? o.r : h * 0.32;
  const face = buttonFace(label, color, w, h, o, r);
  ctx.save(); ctx.translate(x, y);
  if (sc !== 1) ctx.scale(sc, sc);
  ctx.globalAlpha = o.alpha || 1;
  if (Math.abs(rot) < 0.002) ctx.drawImage(face.c, -face.ox, -face.oy, face.cssW, face.cssH);
  else {
    const pose = buttonPose(face, rot);
    ctx.drawImage(pose.c, -pose.ox, -pose.oy, pose.cssW, pose.cssH);
  }
  ctx.restore();
}
function buttonPose(face, rot) {
  const rq = Math.round(rot / 0.008);
  const key = 'pose|' + face.key + '|' + rq;
  let pose = btnCache[key];
  if (pose) return pose;
  const pad = 8, cssW = face.cssW + pad * 2, cssH = face.cssH + pad * 2;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(cssW * DPR)); c.height = Math.max(1, Math.ceil(cssH * DPR));
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.translate(cssW / 2, cssH / 2); x.rotate(rq * 0.008);
  x.drawImage(face.c, -face.ox, -face.oy, face.cssW, face.cssH);
  pose = { c, cssW, cssH, ox: cssW / 2, oy: cssH / 2 };
  btnCache[key] = pose;
  return pose;
}
function panel(x, y, w, h, stroke) {
  rr(x, y, w, h, 18); ctx.fillStyle = 'rgba(2,20,36,0.88)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = stroke || '#ff2bd6'; ctx.stroke();
}
const wobbleW = {};
const letterCache = {};
function letterSprite(ch, size, color) {
  const sz = Math.max(1, Math.round(size));
  const key = ch + '|' + sz + '|' + color + '|' + DPR;
  let spr = letterCache[key];
  if (spr) return spr;
  const pad = Math.ceil(sz * 0.32), css = sz + pad * 2;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(css * DPR)); c.height = c.width;
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.font = font(sz, FONT); x.textAlign = 'center'; x.textBaseline = 'middle';
  const m = css / 2;
  x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillText(ch, m + sz * 0.05, m + sz * 0.08);
  x.lineJoin = 'round'; x.lineWidth = Math.max(2, sz * 0.18); x.strokeStyle = '#03243a'; x.strokeText(ch, m, m);
  x.fillStyle = color; x.fillText(ch, m, m);
  spr = { c, css };
  letterCache[key] = spr;
  return spr;
}
function letterPose(ch, size, color, rot, scale) {
  const rq = Math.round(rot / 0.04), sq = Math.round(scale / 0.03);
  const key = 'p|' + ch + '|' + Math.round(size) + '|' + color + '|' + rq + '|' + sq + '|' + DPR;
  let pose = letterCache[key];
  if (pose) return pose;
  const base = letterSprite(ch, size, color);
  const draw = base.css * (size / Math.max(1, Math.round(size)));
  const css = Math.ceil(draw * 1.18);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(css * DPR)); c.height = c.width;
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.translate(css / 2, css / 2); x.rotate(rq * 0.04); x.scale(sq * 0.03, sq * 0.03);
  x.drawImage(base.c, -draw / 2, -draw / 2, draw, draw);
  pose = { c, css, ox: css / 2, oy: css / 2 };
  letterCache[key] = pose;
  return pose;
}
const textCache = {};
function textSprite(s, size, fill, stroke, align, f, lw) {
  const key = [s, Math.round(size * 10), fill, stroke || '', align || 'center', f || FONT, lw || '', DPR].join('|');
  let spr = textCache[key];
  if (spr) return spr;
  const prevFont = null;
  ctx.font = font(size, f);
  const tw = Math.ceil(ctx.measureText(s).width + size * 0.8), th = Math.ceil(size * 1.8);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(tw * DPR)); c.height = Math.max(1, Math.ceil(th * DPR));
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const px = align === 'left' ? size * 0.3 : align === 'right' ? tw - size * 0.3 : tw / 2;
  x.font = font(size, f); x.textAlign = align || 'center'; x.textBaseline = 'middle';
  if (stroke) { x.lineJoin = 'round'; x.lineWidth = lw || Math.max(2, size * 0.16); x.strokeStyle = stroke; x.strokeText(s, px, th / 2); }
  x.fillStyle = fill; x.fillText(s, px, th / 2);
  spr = { c, tw, th, ax: px };
  textCache[key] = spr;
  return spr;
}
function blitText(s, x, y, size, fill, stroke, align, f, lw) {
  const spr = textSprite(s, size, fill, stroke, align, f, lw);
  const dx = align === 'left' ? x - spr.ax : align === 'right' ? x - spr.ax : x - spr.ax;
  ctx.drawImage(spr.c, dx, y - spr.th / 2, spr.tw, spr.th);
}
const warmedWords = {};
function warmWord(word, size, colors, phase, maxW) {
  const key = word + '|' + size + '|' + DPR + '|' + (maxW || 0);
  if (warmedWords[key]) return;
  warmedWords[key] = 1;
  ctx.font = font(size, FONT);
  let total = 0; const chars = [...word];
  for (const ch of chars) total += ctx.measureText(ch).width * 1.02;
  if (maxW && total > maxW) size *= maxW / total;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]; if (ch === ' ') continue;
    const color = colors[(i + (phase | 0)) % colors.length];
    for (let rq = -3; rq <= 3; rq++) for (let sq = 31; sq <= 36; sq++) letterPose(ch, size, color, rq * 0.04, sq * 0.03);
  }
}
function wobblyWord(word, cx, cy, size, t, phase, colors, maxW) {
  ctx.font = font(size, FONT);
  const chars = [...word];
  const wk = word + '|' + size;
  let ws = wobbleW[wk];
  if (!ws) { ws = chars.map((ch) => ctx.measureText(ch).width * 1.02); wobbleW[wk] = ws; }
  let total = 0; for (let i = 0; i < ws.length; i++) total += ws[i];
  if (maxW && total > maxW) { const k = maxW / total; size *= k; ws = ws.map((w) => w * k); total = maxW; }
  let x = cx - total / 2;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i], w = ws[i], oy = Math.sin(t * 4 + i * 0.7 + phase) * size * 0.08, r = Math.sin(t * 3 + i * 1.3 + phase) * 0.12,
      s = 1 + Math.sin(t * 5 + i + phase) * 0.06;
    if (ch !== ' ') {
      const pose = letterPose(ch, size, colors[(i + (phase | 0)) % colors.length], r, s);
      ctx.drawImage(pose.c, x + w / 2 - pose.ox, cy + oy - pose.oy, pose.css, pose.css);
    }
    x += w;
  }
}
// title-screen block rain
const rain = [];
function newRain(initial) { return { x: rand(0, W), y: initial ? rand(-H, 0) : rand(-260, -40), vy: 0, rot: rand(0, 6), vr: rand(-4, 4), c: Math.random() * 6 | 0, s: rand(18, 38), rest: 0 }; }
let bonkCD = 0;
function updateRain(dt) {
  const rainN = phoneScreen() ? 10 : 14;
  if (rain.length < rainN) for (let i = rain.length; i < rainN; i++) rain.push(newRain(true));
  bonkCD -= dt;
  for (const r of rain) {
    r.vy += 900 * dt; r.y += r.vy * dt; r.rot += r.vr * dt;
    const floor = H - safe.b - r.s / 2;
    if (r.y > floor) {
      r.y = floor;
      if (r.vy > 220) { r.vy *= -0.45; r.vr *= -0.8; if (state === 'title' && bonkCD <= 0) { sfx.bonk(0.6); bonkCD = 0.35; } }
      else { r.vy = 0; r.vr *= 0.9; r.rest += dt; if (r.rest > 1.4) Object.assign(r, newRain(false)); }
    }
  }
}
function drawRain() {
  ctx.globalAlpha = 0.9;
  for (const r of rain) {
    const cs = Math.cos(r.rot), sn = Math.sin(r.rot);
    ctx.setTransform(DPR * cs, DPR * sn, -DPR * sn, DPR * cs, DPR * r.x, DPR * r.y);
    drawBlock(r.c, -r.s / 2, -r.s / 2, r.s);
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalAlpha = 1;
}
// ---------------------------------------------------------------- START SCREEN (v13): wacky vaporwave sunset, tap to start
// First tap unlocks audio (iOS) and starts the "Sunset Boing" theme right here on the start screen; the next tap (or
// right away when sound is off) slides into the main menu while the theme crossfades into the title music.
const VERSION = 'v29';
const ST_BPM = 112, ST_BARS = 16, ST_KEY = 'start-00', ST_LEN = ST_BARS * 240 / ST_BPM;
const ST = { t: 0, armed: false, out: -1, hit: -9, src: null, g: null, buf: null, plays: 0, critters: [], cubes: [], L: null, lw: 0, lh: 0, sun: null, taps: 0, wantTune: false };
const VAPOR = ['#ff71ce', '#01cdfe', '#05ffa1', '#b967ff', '#fffb96'];
function stInit() {
  ST.critters = []; const nC = fxLow() ? 3 : 5;
  for (let i = 0; i < nC; i++) { const z = (i + 0.5) / nC; ST.critters.push({ x: rand(0.1, 0.9) * W, vx: rand(18, 46) * (Math.random() < 0.5 ? -1 : 1), z, h: rand(0, 60), vy: rand(-100, 300), c: i % 6, land: -9, look: rand(0, 6), blink: rand(1, 4) }); }
  ST.critters.sort((a, b) => a.z - b.z);
  ST.cubes = [{ x: 0.15, y: 0.47, s: 1, a: 0, b: 0.6, va: 1.1, vb: 0.7, c: [0, 2, 3] }, { x: 0.63, y: 0.46, s: 0.8, a: 1, b: 0.2, va: -0.8, vb: 1.3, c: [1, 4, 5] }];
}
function stLayers() {
  if (ST.L && ST.lw === W && ST.lh === H) return ST.L;
  ST.lw = W; ST.lh = H; const hz = H * 0.6;
  const sky = mkLayer(W, H, (x) => {
    x.fillStyle = lgx(x, 0, hz, [[0, '#14052e'], [0.32, '#4a0d6e'], [0.6, '#c21f74'], [0.84, '#ff6f3c'], [1, '#ffc05a']]); x.fillRect(0, 0, W, hz + 1);
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,240,255,' + (0.25 + hash(i) * 0.55) + ')'; const s = 1 + hash(i * 3) * 1.6; x.fillRect(hash(i * 7.1) * W, hash(i * 2.3) * hz * 0.45, s, s); }
    // far mountains: purple wireframe-ish ridges sitting on the horizon
    const ridge = (amp, col, edge, seed) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, hz); for (let k = 0; k <= 12; k++) { const px = k / 12 * W, py = hz - amp * (0.35 + 0.65 * hash(k * 1.7 + seed)) * (k % 2 ? 1 : 0.45); x.lineTo(px, py); } x.lineTo(W, hz); x.fill(); x.strokeStyle = edge; x.lineWidth = 1.5; x.stroke(); };
    ridge(H * 0.07, '#3a0b5c', 'rgba(255,113,206,0.55)', 1); ridge(H * 0.04, '#260843', 'rgba(1,205,254,0.45)', 9);
    x.fillStyle = lgx(x, hz, H, [[0, '#2a0a4e'], [0.5, '#17062e'], [1, '#0b0218']]); x.fillRect(0, hz, W, H - hz);
    x.save(); x.translate(W / 2, hz); x.scale(1, (H - hz) * 0.7 / (W * 0.4)); x.fillStyle = rgx(x, 0, 0, 0, W * 0.4, [[0, 'rgba(255,113,206,0.4)'], [1, 'rgba(255,113,206,0)']]); x.fillRect(-W * 0.4, 0, W * 0.8, W * 0.4); x.restore(); // soft sun reflection
  });
  const R = Math.min(W * 0.42, H * 0.22), bust = mkLayer(120, 150, (x) => { // floating marble bust with pixel shades
    const m = lgx(x, 0, 150, [[0, '#ffffff'], [0.5, '#e6dff0'], [1, '#a99fc0']]);
    x.fillStyle = m; x.beginPath(); x.moveTo(14, 148); x.quadraticCurveTo(18, 108, 44, 102); x.lineTo(76, 102); x.quadraticCurveTo(102, 108, 106, 148); x.closePath(); x.fill(); // shoulders
    x.fillRect(48, 82, 24, 24); // neck
    x.beginPath(); x.ellipse(60, 58, 27, 33, 0, 0, 7); x.fill(); // head
    x.fillStyle = '#d7cfe4'; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(38 + k * 7.3, 30 - Math.sin(k / 6 * Math.PI) * 6, 7.5, 0, 7); x.fill(); } // curls
    x.fillStyle = 'rgba(120,100,150,0.35)'; x.beginPath(); x.moveTo(60, 56); x.lineTo(66, 70); x.lineTo(58, 71); x.fill(); // nose shadow
    x.fillRect(53, 78, 14, 2); // mouth
    x.fillStyle = '#111'; x.fillRect(34, 48, 22, 10); x.fillRect(64, 48, 22, 10); x.fillRect(54, 50, 12, 3); x.fillRect(28, 48, 8, 3); x.fillRect(84, 48, 8, 3); // shades
    x.fillStyle = '#ff71ce'; x.fillRect(37, 50, 6, 3); x.fillRect(67, 50, 6, 3);
    x.strokeStyle = 'rgba(150,130,180,0.5)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(30, 124); x.quadraticCurveTo(60, 136, 90, 124); x.stroke(); // marble vein
  });
  ST.sun = document.createElement('canvas'); ST.sun.width = Math.ceil(R * 2 * DPR); ST.sun.height = Math.ceil(R * 2 * DPR); ST.sunR = R;
  ST.L = { sky, bust }; return ST.L;
}
function stSun(t) { // striped retro sun, stripes slide down slowly
  const c = ST.sun, x = c.getContext('2d'), R = ST.sunR; x.setTransform(DPR, 0, 0, DPR, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, R * 2, R * 2);
  x.fillStyle = lgx(x, 0, R * 2, [[0, '#fff58a'], [0.45, '#ffb347'], [0.75, '#ff5f7e'], [1, '#ff2fa6']]); x.beginPath(); x.arc(R, R, R, 0, 7); x.fill();
  x.globalCompositeOperation = 'destination-out'; const sp = R * 0.2, ph = (t * R * 0.05) % sp;
  for (let y = R * 0.9 + ph - sp; y < R * 2; y += sp) { if (y < R * 0.9) continue; const k = (y - R * 0.9) / (R * 1.1); x.fillRect(0, y, R * 2, 1.5 + k * sp * 0.55); }
  return c;
}
function stStart() { // the theme loop (own gain -> music bus, so the Music slider + mute apply)
  if (fileTune()) return; // the rock or techno title bed replaces the vaporwave splash
  if (!A.ctx || ST.src || !settings.sound || settings.vMusic <= 0) return;
  const go = (b) => {
    if (!b || ST.src || state !== 'start' || ST.out >= 0) return; ST.buf = b;
    const c = A.ctx, t = c.currentTime + 0.03, d = XM.dly[ST_KEY] || 0, s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.loop = true; s.loopStart = XM_PAD + d; s.loopEnd = XM_PAD + d + ST_LEN;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(XM.gain, t + 0.25); s.connect(g); g.connect(A.mus); s.start(t, XM_PAD + d);
    ST.src = s; ST.g = g; ST.t0 = t; ST.plays++;
  };
  if (ST.buf) go(ST.buf); else xmDecode(ST_KEY).then(go);
}
function stStop(fade) { const s = ST.src, g = ST.g; if (!s) return; ST.src = null; ST.g = null; const t = A.ctx.currentTime, f = fade || 0.1;
  try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + f); s.stop(t + f + 0.05); } catch (e) { /* ignore */ } }
sfx.start = () => { if (!aok()) return; const t = anow(); [67, 71, 74, 79, 83, 86].forEach((nn, i) => tone(mf(nn), 0.13, 'square', 0.06, { when: t + i * 0.045, lp: 3800 }));
  tone(150, 0.32, 'sine', 0.35, { to: 600, when: t }); tone(262, 0.45, 'triangle', 0.16, { when: t + 0.3, to: 392 }); noise(0.08, 0.25, 'highpass', 3000, { when: t + 0.3 }); };
function stTap(x, y) {
  if (ST.out >= 0) return; ST.taps++; ST.hit = T; vib(15);
  const sound = settings.sound && A.ctx && settings.vMusic > 0;
  if (!ST.armed && sound) { // 1st tap: sound on, theme starts, stay here
    ST.armed = true; burst(x, y); confetti(30);
    const kick = () => { sfx.start(); stStart(); };
    if (A.ctx.state === 'running') kick(); else { const p = A.ctx.resume(); if (p && p.then) p.then(kick, () => {}); else kick(); }
    return;
  }
  stGo();
}
function stGo() { // slide into the main menu; theme -> title music crossfade
  if (ST.out >= 0) return; ST.out = 0; sfx.punch(); state = 'title';
  if (A.ctx && XM && ST.src) { xmGraph(); const t = A.ctx.currentTime, bg = XM.bus.gain; bg.cancelScheduledValues(t); bg.setValueAtTime(0.0001, t); bg.linearRampToValueAtTime(XM.gain, t + 1.2); stStop(1.2); }
}
function stUpdate(dt) {
  if (!ST.critters.length) stInit();
  const hz = H * 0.6;
  for (const c of ST.critters) {
    const s = 22 + 22 * c.z; c.vy -= 1500 * (0.6 + 0.4 * c.z) * dt; c.h += c.vy * dt;
    if (c.h <= 0) { c.h = 0; if (c.vy < -60) { c.land = T; c.vy = rand(330, 560) * (0.6 + 0.4 * c.z); if (Math.random() < 0.25) c.vx = -c.vx; } else c.vy = 0; }
    c.x += c.vx * dt * (0.5 + c.z); if (c.x < -s) c.x = W + s; if (c.x > W + s) c.x = -s;
    c.blink -= dt; if (c.blink < -0.12) c.blink = rand(1.5, 4);
  }
  for (const q of ST.cubes) { q.a += q.va * dt; q.b += q.vb * dt; }
  if (ST.out >= 0) ST.out += dt;
}
function drawCube(cx, cy, s, a, b, cols) {
  const V = []; for (let i = 0; i < 8; i++) { let x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1; let x2 = x * Math.cos(a) - z * Math.sin(a), z2 = x * Math.sin(a) + z * Math.cos(a); const y2 = y * Math.cos(b) - z2 * Math.sin(b), z3 = y * Math.sin(b) + z2 * Math.cos(b); V.push([cx + x2 * s, cy + y2 * s, z3]); }
  const F = [[0, 1, 3, 2, 0], [4, 5, 7, 6, 0], [0, 1, 5, 4, 1], [2, 3, 7, 6, 1], [0, 2, 6, 4, 2], [1, 3, 7, 5, 2]];
  F.map((f) => ({ f, z: (V[f[0]][2] + V[f[1]][2] + V[f[2]][2] + V[f[3]][2]) / 4 })).sort((p, q) => q.z - p.z).forEach(({ f, z }) => {
    ctx.fillStyle = COLORS[cols[f[4]]]; ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.moveTo(V[f[0]][0], V[f[0]][1]); for (let k = 1; k < 4; k++) ctx.lineTo(V[f[k]][0], V[f[k]][1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0, Math.min(0.5, 0.25 + z * 0.25)) + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1; });
}
function drawCritter(c, hz) {
  const s = 22 + 22 * c.z, gy = hz + (H - hz) * (0.5 + 0.42 * c.z), since = T - c.land;
  const sq = since < 0.25 ? 1 - 0.38 * Math.exp(-since / 0.07) * Math.cos(since * 30) : 1 + Math.min(0.22, Math.abs(c.vy) / 2400);
  const sx = 1 / sq, y = gy - c.h;
  ctx.fillStyle = 'rgba(0,0,0,' + (0.35 * Math.max(0.2, 1 - c.h / 200)) + ')'; ctx.beginPath(); ctx.ellipse(c.x, gy + 2, s * 0.55 * (1 - Math.min(0.5, c.h / 300)), s * 0.12, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(c.x, y); ctx.scale(sx, sq); drawBlock(c.c, -s / 2, -s, s);
  const ey = -s * 0.62, er = s * 0.17, air = c.h > 6;
  for (const k of [-1, 1]) { const ex = k * s * 0.2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill(); ctx.strokeStyle = '#03243a'; ctx.lineWidth = 1.4; ctx.stroke();
    if (c.blink < 0) { ctx.fillStyle = '#03243a'; ctx.fillRect(ex - er, ey - 1, er * 2, 2.2); continue; }
    const px = Math.max(-1, Math.min(1, c.vx / 50)) * er * 0.4 + Math.sin(T * 7 + c.look) * er * 0.12, py = Math.max(-1, Math.min(1, c.vy / 600)) * er * -0.45;
    ctx.fillStyle = '#03243a'; ctx.beginPath(); ctx.arc(ex + px, ey + py, er * 0.5, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#03243a'; ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.beginPath();
  if (air) { ctx.fillStyle = '#5a1030'; ctx.ellipse(0, -s * 0.28, s * 0.1, s * 0.12, 0, 0, 7); ctx.fill(); } else { ctx.arc(0, -s * 0.36, s * 0.16, 0.2, Math.PI - 0.2); ctx.stroke(); }
  ctx.restore();
}
function drawPalmSil(bx, by, h, lean, p, t) {
  const sw = Math.sin(t * 1.1 + p) * 0.06, ang = lean + sw, tx = bx + Math.sin(ang) * h, ty = by - Math.cos(ang) * h;
  ctx.strokeStyle = '#1a0530'; ctx.lineWidth = Math.max(5, h * 0.06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + Math.sin(ang * 0.4) * h * 0.5 - lean * 20, by - h * 0.55, tx, ty); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = '#1a0530';
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.52 + sw * 2 + Math.sin(t * 2.6 + k + p) * 0.06, len = h * (0.45 + (k % 2) * 0.1), ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.5 + len * 0.45, qx = tx + Math.cos(a) * len * 0.55, qy = ty + Math.sin(a) * len * 0.55 - 8;
    const wd = Math.max(7, h * 0.07); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(qx - wd, qy - wd, ex, ey); ctx.quadraticCurveTo(qx + wd, qy + wd, tx, ty); ctx.fill(); }
}
function startGridFrames(hz) {
  const hit = cache.startGrid;
  if (hit && hit.w === W && hit.h === H && hit.dpr === DPR) return hit;
  const fh = H - hz, frames = [];
  for (let i = 0; i < 10; i++) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(W * DPR)); c.height = Math.max(1, Math.ceil(fh * DPR));
    const x = c.getContext('2d');
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.strokeStyle = 'rgba(255,61,240,0.75)'; x.lineWidth = 1.4; x.beginPath();
    for (let k = -14; k <= 14; k++) { x.moveTo(W / 2 + k * W * 0.025, 0); x.lineTo(W / 2 + k * W * 0.2, fh); }
    const ph = i / 10;
    for (let k = 0; k < 10; k++) { const u = (k + ph) / 10, y = fh * u * u * u; x.moveTo(0, y); x.lineTo(W, y); }
    x.stroke();
    frames.push(c);
  }
  cache.startGrid = { w: W, h: H, dpr: DPR, frames };
  return cache.startGrid;
}
function drawStart() {
  const Ls = stLayers(), hz = H * 0.6, cx = W / 2, R = ST.sunR;
  ctx.drawImage(Ls.sky, 0, 0, W, H);
  // sun: sinks a little and rises again (slow), clipped by the horizon
  const sy = hz - R * 0.45 + (0.5 - 0.5 * Math.cos(T * 0.25)) * R * 0.22;
  ctx.fillStyle = rgx(ctx, cx, sy, R * 0.8, R * 1.9, [[0, 'rgba(255,120,170,0.45)'], [1, 'rgba(255,120,170,0)']]); ctx.fillRect(0, 0, W, hz);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip(); ctx.drawImage(stSun(T), cx - R, sy - R, R * 2, R * 2); ctx.restore();
  // neon grid floor (lines rush toward you) — phase frames, so the strokes are not rebuilt every tick
  const grid = startGridFrames(hz), ph = (T * 0.55) % 1, fi = Math.min(9, (ph * 10) | 0);
  ctx.drawImage(grid.frames[fi], 0, hz, W, H - hz);
  ctx.fillStyle = 'rgba(1,205,254,0.9)'; ctx.fillRect(0, hz - 1, W, 2);
  // palms framing the scene
  const ph2 = Math.min(H * 0.36, W * 0.62);
  drawPalmSil(W * 0.05, hz + (H - hz) * 0.35, ph2, 0.22, 0, T); drawPalmSil(W * 0.97, hz + (H - hz) * 0.3, ph2 * 0.86, -0.25, 2, T);
  // floating marble bust + spinning blocks
  const bs = Math.min(W, H) * 0.00145, bx = W * 0.84, by = hz - R * 0.62 + Math.sin(T * 1.3) * 7;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.sin(T * 0.9) * 0.18); ctx.scale(bs * (1 + 0.04 * Math.sin(T * 2)), bs); ctx.drawImage(Ls.bust, -60, -75); ctx.restore();
  for (const q of ST.cubes) drawCube(q.x * W, q.y * H + Math.sin(T * 1.7 + q.a) * 6, Math.min(W, H) * 0.035 * q.s, q.a, q.b, q.c);
  for (const c of ST.critters) drawCritter(c, hz);
  // credit + logo (squash & stretch, extra boing when tapped)
  fitTxt('goneRogue Entertainment', cx, L.top + 16, 15, W * 0.8, '#fffb96', 'rgba(40,5,60,0.9)');
  txt('presents', cx, L.top + 34, 11, 'rgba(255,255,255,0.8)', null, 'center', NFONT);
  const size = Math.min(W / 6.4, H / 9.5, 82), ly = L.top + 46 + size * 0.95, hit = T - ST.hit;
  const imp = hit < 1 ? Math.exp(-hit / 0.25) * Math.cos(hit * 22) * 0.35 : 0, bnc = Math.sin(T * 4.2);
  const wsq = (y, ph, amp) => { const sy2 = 1 + amp * Math.sin(T * 4.2 + ph) + imp; ctx.translate(cx, y); ctx.scale(1 / Math.max(0.6, sy2), sy2); ctx.translate(-cx, -y); };
  ctx.save(); wsq(ly, 0, 0.09); wobblyWord('BLOCK', cx, ly - Math.abs(bnc) * size * 0.12, size * 1.1, T, 0, VAPOR, W * 0.88); ctx.restore();
  ctx.save(); wsq(ly + size * 1.05, 1.6, 0.07); wobblyWord('BONANZA', cx, ly + size * 1.05, size, T, 2, VAPOR.slice(2).concat(VAPOR.slice(0, 2)), W * 0.92); ctx.restore();
  fitTxt('\u2605 VAPOR EDITION \u2605', cx, ly + size * 1.85, Math.min(18, W * 0.045), W * 0.8, '#01cdfe', 'rgba(40,5,60,0.9)');
  // TAP TO START: wiggles, pulses, cycles colors
  const py = hz + (H - hz) * 0.2, label = ST.armed ? 'TAP TO PLAY!' : 'TAP TO START', ps = Math.min(W * 0.1, 40);
  ctx.save(); ctx.translate(cx, py); ctx.rotate(Math.sin(T * 6) * 0.07); const pk = 1 + 0.08 * Math.sin(T * 5); ctx.scale(pk, pk);
  fitTxt(label, 0, 0, ps, W * 0.86, VAPOR[Math.floor(T * 3) % VAPOR.length], '#2a0640'); ctx.restore();
  { const sub = ST.armed ? '\u266a now playing: SUNSET BOING \u266a' : 'turn your sound on!'; ctx.font = font(13, FONT); const sw2 = Math.min(W * 0.9, ctx.measureText(sub).width + 22); ctx.fillStyle = 'rgba(20,0,40,0.6)'; rr(cx - sw2 / 2, py + ps * 0.95 - 11, sw2, 22, 11); ctx.fill(); }
  fitTxt(ST.armed ? '\u266a now playing: SUNSET BOING \u266a' : 'turn your sound on!', cx, py + ps * 0.95, 13, W * 0.9, 'rgba(255,255,255,0.85)', 'rgba(20,0,40,0.8)');
  txt(VERSION, cx, L.bot - 24, 11, 'rgba(255,251,150,0.85)', 'rgba(20,0,40,0.8)', 'center', NFONT);
  fitTxt(COPYRIGHT, cx, L.bot - 8, 11, W * 0.92, 'rgba(255,255,255,0.85)', 'rgba(20,0,40,0.85)');
}
function drawTitle() {
  drawRain();
  const cx = W / 2;
  const size = Math.min(W / 6.6, H / 10, 78);
  const bounce = Math.abs(Math.sin(T * 2.4)) * size * 0.18;
  const ly = L.top + size * 1.0 + (H > 700 ? H * 0.04 : 0);
  warmWord('BLOCK', size * 1.1, LOGO, 0, W * 0.9);
  warmWord('BONANZA', size, LOGO.slice(3).concat(LOGO.slice(0, 3)), 2, W * 0.92);
  wobblyWord('BLOCK', cx, ly - bounce, size * 1.1, T, 0, LOGO, W * 0.9);
  wobblyWord('BONANZA', cx, ly + size * 1.05 - bounce * 0.6, size, T, 2, LOGO.slice(3).concat(LOGO.slice(0, 3)), W * 0.92);
  if (!warmedWords.tags) { warmedWords.tags = 1; const ts = Math.min(22, W * 0.05); for (const line of TAGLINES) textSprite(line, ts, '#E0FFF7', '#03243a'); }
  const ti = Math.floor(T / 2.6) % TAGLINES.length, tk = (T % 2.6) / 2.6;
  const tsc = tk < 0.1 ? easeOutBack(tk / 0.1) : 1;
  ctx.save(); ctx.translate(cx, ly + size * 2.0); ctx.rotate(-0.04 + Math.sin(T * 2) * 0.02); ctx.scale(tsc, tsc);
  blitText(TAGLINES[ti], 0, 0, Math.min(22, W * 0.05), '#E0FFF7', '#03243a');
  ctx.restore();
  const bw = Math.min(W * 0.72, 320), bh = Math.min(58, H * 0.064), gap = bh * 0.28;
  let by = Math.max(ly + size * 2.0 + bh * 0.9 + 30, (H - (bh * 4 + gap * 3)) / 2 + size * 0.9);
  by = Math.min(by, L.bot - (bh + gap) * 6 - 34); // leaves room for the footer + copyright lines
  logoBox.y0 = ly - size * 1.2; logoBox.y1 = ly + size * 1.6;
  const items = [['play', 'PLAY!', DEEP], ['_row'], ['store', 'STORE', OCEAN], ['scores', 'BEST SCORES', TEAL], ['_how'],
    ['options', 'OPTIONS', OCEAN]];
  items.forEach(([id, label, col], i) => { const yy = by + i * (bh + gap) + bh / 2;
    if (id === '_row') { const hw = (bw - gap) / 2; button('daily', cx - (hw + gap) / 2, yy, hw, bh, 'DAILY' + (dailyDone() ? ' \u2713' : ''), ['#ff9e40', '#ff5252'], { rot: Math.sin(T * 2.5 + i) * 0.025, fs: Math.min(18, bh * 0.36) }); button('stats', cx + (hw + gap) / 2, yy, hw, bh, 'STATS & AWARDS', ['#b388ff', '#7c4dff'], { rot: Math.sin(T * 2.5 + i + 1) * 0.025, fs: Math.min(16, bh * 0.3) }); return; }
    if (id === '_how') { const hw = (bw - gap) / 2; button('howto', cx - (hw + gap) / 2, yy, hw, bh, 'HOW TO', AQUA, { rot: Math.sin(T * 2.5 + i) * 0.025, fs: Math.min(16, bh * 0.34) }); button('stages', cx + (hw + gap) / 2, yy, hw, bh, 'STAGES', ['#ff4fd8', '#7c4dff'], { rot: Math.sin(T * 2.5 + i + 1) * 0.025, fs: Math.min(16, bh * 0.34) }); return; }
    button(id, cx, yy, bw * (i === 0 ? 1.08 : 1), bh * (i === 0 ? 1.12 : 1), label, col, { rot: Math.sin(T * 2.5 + i) * 0.025 }); });
  blitText('tap a button. go on. we dare you.', cx, L.bot - 24, 12, 'rgba(255,255,255,0.6)', null);
  blitText(COPYRIGHT, cx, L.bot - 8, 11, 'rgba(255,255,255,0.78)', 'rgba(3,20,40,0.85)');
  { // wallet + edition badge, centered between the tagline and PLAY
    const ph = 28; ctx.font = font(ph * 0.55, NFONT); const pw0 = ctx.measureText(money(wallet.cash)).width + ph * 1.5, tot = pw0 + 8 + 46;
    const wy = Math.max(ly + size * 2.0 + 26, by - bh * 0.06 - ph / 2 - 8);
    walletPill(cx - tot / 2, wy, 'left', ph); editionBadge(cx - tot / 2 + pw0 + 8, wy);
  }
  // sound indicator
  const live = A.ctx && A.ctx.state === 'running', on = settings.sound, ss = 44;
  button('snd', L.right - ss / 2, L.top + ss / 2, ss, ss, '', on ? (live ? TEAL : ['#ffb300', '#ff7043']) : ['#4a6572', '#2c3e50'], { icon: on ? 'spk' : 'mute', r: 12 });
  blitText(!on ? 'SOUND OFF' : live ? 'SOUND ON' : 'TAP FOR SOUND', L.right, L.top + ss + 12, 11, on && live ? '#7dffe0' : '#ffd180', '#03243a', 'right');
}
function drawScores() {
  const pw = Math.min(W - 24, 420), ph = Math.min(L.bot - L.top - 10, 640), px = (W - pw) / 2, py = L.top + (L.bot - L.top - ph) / 2;
  panel(px, py, pw, ph, '#00E5FF');
  wobblyWord('BEST SCORES', W / 2, py + 38, Math.min(34, pw / 9), T, 1, COLORS, pw * 0.9);
  const list = scores.slice().sort((a, b) => b[sortKey] - a[sortKey]);
  const rowH = Math.min(34, (ph - 170) / 11), y0 = py + 82, fs = rowH * 0.55;
  const cols = [px + pw * 0.07, px + pw * 0.17, px + pw * 0.6, px + pw * 0.78, px + pw * 0.93];
  ['#', 'NAME', 'CASH', 'POPS', 'LV'].forEach((h, i) => txt(h + (['', '', 's', 'l', 'lv'][i] === sortKey ? '*' : ''), cols[i], y0, fs * 0.8, '#ffe23d', null, i >= 2 ? 'right' : 'left'));
  if (!list.length) fitTxt('No scores yet. Go make history!', W / 2, y0 + rowH * 3, 18, pw * 0.9, '#fff', null);
  list.forEach((s, i) => {
    const y = y0 + rowH * (i + 1), col = i === 0 ? '#ffd91a' : i === 1 ? '#d9e2ff' : i === 2 ? '#ff9a4d' : '#ffffff';
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(px + 10, y - rowH / 2, pw - 20, rowH); }
    txt(String(i + 1), cols[0], y, fs, col, null, 'left', NFONT);
    txt(s.n, cols[1], y, fs, col, null, 'left', NFONT);
    txt(money(s.s), cols[2], y, fs, i < 3 ? col : '#7dffb0', null, 'right', NFONT);
    txt(String(s.l), cols[3], y, fs, col, null, 'right', NFONT);
    txt(String(s.lv), cols[4], y, fs, col, null, 'right', NFONT);
  });
  const bh = Math.min(50, H * 0.06), byy = py + ph - bh * 0.8 - 8, bw = (pw - 48) / 3;
  if (confirmReset) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(px, py, pw, ph);
    wobblyWord('Are you SURE?', W / 2, py + ph * 0.4, Math.min(36, pw / 9), T * 1.6, 0, ['#ff4050', '#ffe23d'], pw * 0.9);
    fitTxt('This deletes every glorious score. Forever.', W / 2, py + ph * 0.4 + 44, 15, pw * 0.9, '#fff', null);
    button('resetYes', W / 2 - pw * 0.22, py + ph * 0.62, pw * 0.38, bh, 'YES, WIPE IT', '#ff4050');
    button('resetNo', W / 2 + pw * 0.22, py + ph * 0.62, pw * 0.38, bh, 'NO WAIT!', TEAL);
  } else {
    button('back', px + 16 + bw / 2, byy, bw, bh, 'BACK', TEAL);
    button('sort', W / 2, byy, bw, bh, 'SORT: ' + { s: 'CASH', l: 'POPS', lv: 'LEVEL' }[sortKey], OCEAN);
    button('reset', px + pw - 16 - bw / 2, byy, bw, bh, 'RESET', AQUA);
  }
}
function drawHowto() {
  const pw = Math.min(W - 24, 440), ph = Math.min(L.bot - L.top - 10, 640), px = (W - pw) / 2, py = L.top + (L.bot - L.top - ph) / 2;
  panel(px, py, pw, ph, '#1DE9B6');
  wobblyWord('HOW TO PLAY', W / 2, py + 36, Math.min(34, pw / 9), T, 3, COLORS, pw * 0.9);
  // color swatches with their symbols
  const sw = Math.min(34, pw / 9), sy = py + 72;
  for (let i = 0; i < 5; i++) drawBlock(i, W / 2 + (i - 2.5) * (sw + 8) + 4, sy - sw / 2, sw);
  const lines = [
    ['4 IN A LINE', '4+ of one color across, down or diagonal POP!'], ['CHAINS', 'falling blocks that match: x2, x3...'],
    ['6+ LINE', 'MEGA POP! crossing lines = bonus'], ['PAIRS / 3s', "don't pay - only 4+ in a line"], ['TAP', 'rotate (O piece spins its colors)'],
    ['SWIPE \u2190 \u2192', 'move (keep dragging to slide)'], ['SWIPE \u2193', 'soft drop, FLICK \u2193 = hard drop'],
    ['KEYS', '\u2190\u2192 move, \u2191/X/Z rotate, SPACE drop'],     ['STAGES', '17 stages, a twist every 150 pops'],
    ['', 'rainbow, rock, warps, ice, fog...'], ['', 'park, sunken maw, Solaris, VAMPIRE'], ['STORE', 'cash is banked: buy power-ups & looks'],
  ];
  const top = sy + sw / 2 + 18, rowH = Math.min(38, (ph - (top - py) - 80) / lines.length), fs = Math.min(16, pw / 25);
  lines.forEach(([a, b], i) => {
    const y = top + i * rowH + rowH / 2;
    if (a) fitTxt(a, px + pw * 0.05, y, fs, pw * 0.3, '#ffe23d', null, 'left');
    fitTxt(b, px + pw * 0.36, y, fs, pw * 0.6, '#fff', null, 'left');
  });
  const bh = Math.min(52, H * 0.065);
  button('back', W / 2, py + ph - bh * 0.8 - 14, Math.min(220, pw * 0.6), bh, 'GOT IT!', DEEP);
  fitTxt(COPYRIGHT, W / 2, py + ph - 10, 10, pw * 0.92, 'rgba(255,255,255,0.7)', null);
}
function drawStages() {
  const pw = Math.min(W - 16, 440), ph = Math.min(L.bot - L.top - 8, 720), px = (W - pw) / 2, py = L.top + (L.bot - L.top - ph) / 2;
  panel(px, py, pw, ph, '#ff4fd8');
  wobblyWord('STAGES', W / 2, py + 28, Math.min(30, pw / 9), T, 2, LOGO, pw * 0.8);
  fitTxt(UNLOCK_ALL ? 'Test link: every stage is open. Nothing is saved.' : reach >= LAST_STAGE ? 'Every stage is open.' : 'Clear a stage to unlock the next. Saved on this device.', W / 2, py + 50, 12, pw - 20, '#E0FFF7', null);
  const cols = 3, gap = 6, top = py + 64, bot = py + ph - 58;
  const cw = (pw - 20 - gap * (cols - 1)) / cols, rows = Math.ceil(STAGES.length / cols);
  const ch = Math.min(78, (bot - top - gap * (rows - 1)) / rows);
  STAGES.forEach((st, i) => {
    const x = px + 10 + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap), open = stageOpen(i);
    button('stg' + i, x + cw / 2, y + ch * 0.38, cw, Math.max(28, ch * 0.62), String(i + 1), open ? [st.c1, st.c2] : GREY, { fs: ch * 0.28, glow: false, r: 8 });
    fitTxt(open ? st.name : 'LOCKED', x + cw / 2, y + ch * 0.84, Math.max(8, ch * 0.15), cw - 4, open ? '#fff' : 'rgba(255,255,255,0.55)', null);
    if (st.boss) {
      ctx.save(); ctx.translate(x + cw - 11, y + 9); ctx.fillStyle = '#ffe23d'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(2.2, -2); ctx.lineTo(7, -1.2); ctx.lineTo(3.2, 2.2); ctx.lineTo(4.2, 7); ctx.lineTo(0, 4.4); ctx.lineTo(-4.2, 7); ctx.lineTo(-3.2, 2.2); ctx.lineTo(-7, -1.2); ctx.lineTo(-2.2, -2); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  });
  button('back', W / 2, py + ph - 30, pw * 0.5, 44, 'BACK', OCEAN);
}
function drawPreview(q, cx, cy, cs, alpha) {
  if (!q) return;
  const c = ROT[q.t][0];
  let mnx = 9, mxx = -9, mny = 9, mxy = -9;
  for (const [x, y] of c) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); }
  const ox = cx - (mxx - mnx + 1) * cs / 2, oy = cy - (mxy - mny + 1) * cs / 2;
  ctx.globalAlpha = alpha || 1;
  c.forEach(([x, y], i) => drawBlock(spr(q.cols[i]), ox + (x - mnx) * cs, oy + (y - mny) * cs, cs));
  ctx.globalAlpha = 1;
}
// v29 themed frames. The outer silhouette changes per stage; the 10x20 round-cell playfield is never covered
// (the frame is clipped to the margin). Decorative motion freezes when Reduce Motion is on.
const FRAME_STYLE = {
  wave: { fill: 'rgba(16,198,224,0.78)', stroke: '#f3fdff', name: 'wave curl' },
  pipe: { fill: 'rgba(96,112,58,0.9)', stroke: '#f0e2a0', name: 'sewer pipe' },
  neon: { fill: 'rgba(0,229,255,0.28)', stroke: '#ff3df2', name: 'neon octagon' },
  surf: { fill: 'rgba(255,168,48,0.9)', stroke: '#fff6dc', name: 'surfboard' },
  bolt: { fill: 'rgba(92,48,176,0.72)', stroke: '#fff4a8', name: 'lightning bolt' },
  warp: { fill: 'rgba(176,96,255,0.5)', stroke: '#ffb15a', name: 'gravity warp' },
  port: { fill: 'rgba(198,148,52,0.92)', stroke: '#fff0c0', name: 'porthole' },
  log: { fill: 'rgba(110,68,32,0.94)', stroke: '#d6f0a0', name: 'swamp log' },
  gem: { fill: 'rgba(186,110,255,0.62)', stroke: '#c9fbff', name: 'crystal shard' },
  gear: { fill: 'rgba(206,128,36,0.92)', stroke: '#ffe4ae', name: 'gear' },
  vine: { fill: 'rgba(36,78,34,0.9)', stroke: '#e2c6ff', name: 'gnarled vine' },
  atomic: { fill: 'rgba(255,79,216,0.42)', stroke: '#7cf7ff', name: 'atomic orbit' },
  dome: { fill: 'rgba(255,170,214,0.4)', stroke: '#c8fff4', name: 'bubble dome' },
  battlement: { fill: 'rgba(92,84,74,0.94)', stroke: '#ffd27a', name: 'battlement' },
  coffin: { fill: 'rgba(54,12,26,0.94)', stroke: '#ffd56a', name: 'gothic coffin' },
};
const FRAME_OF = ['wave', 'pipe', 'neon', 'surf', 'bolt', 'warp', 'port', 'log', 'gem', 'gear', 'vine', 'atomic', 'dome', 'dome', 'battlement', 'coffin', 'coffin'];
function frameId() {
  if (isMini() && g.boss.kind === 'surfer') return 'surf';
  if (isMini() && g.boss.kind === 'gator') return 'log';
  if (g.stage === BOSS) return 'coffin';
  return FRAME_OF[g.stage] || 'wave';
}
function framePhase() { return RM() ? 0 : T; }
function frameBox() {
  const c = L.cell, bx = L.bx, by = L.by, bw = c * COLS, bh = c * VIS;
  const btnTop = settings.buttons ? (L.bot - L.ctrlH / 2 - (L.ctrlH - 6) / 2) : (L.bot - 2);
  const left = Math.max(2, bx - 1), right = Math.max(2, (L.sx || (bx + bw + 8)) - (bx + bw) - 2);
  const top = Math.max(2, by - (L.top + L.hudH) - 1), bottom = Math.max(2, btnTop - (by + bh) - 2);
  return { bx, by, bw, bh, l: Math.min(12, left), r: Math.min(12, right), t: Math.min(22, top), b: Math.min(26, bottom) };
}
function rimPoint(B, side, u, o) {
  o = Math.max(0, Math.min(1, o));
  const { bx, by, bw, bh } = B, m = 1.4;
  const l = Math.max(m, B.l), r = Math.max(m, B.r), t = Math.max(m, B.t), b = Math.max(m, B.b);
  if (side === 0) return [bx + bw * u, by - (m + (t - m) * o)];
  if (side === 1) return [bx + bw + (m + (r - m) * o), by + bh * u];
  if (side === 2) return [bx + bw * (1 - u), by + bh + (m + (b - m) * o)];
  return [bx - (m + (l - m) * o), by + bh * (1 - u)];
}
function frameOffset(id, side, u, ph) {
  const s = Math.sin(u * Math.PI);
  if (id === 'wave') return 0.18 + 0.82 * (0.5 + 0.5 * Math.sin(u * Math.PI * (side % 2 ? 6.5 : 3.5) + ph * 1.3 + side));
  if (id === 'pipe') { const f = (u * (side % 2 ? 4 : 2)) % 1; return f > 0.36 && f < 0.64 ? 1 : 0.38; }
  if (id === 'neon') { const k = Math.min(1, Math.min(u, 1 - u) / 0.14); return k * k * (3 - 2 * k); }
  if (id === 'surf') {
    if (side === 2) { const notch = Math.max(0, 1 - Math.abs(u - 0.5) / 0.11); return s * (1 - 0.78 * notch); }
    return Math.pow(s, side === 0 ? 0.72 : 0.9);
  }
  if (id === 'bolt') {
    const n = side % 2 ? 8 : 4, i = Math.floor(u * n), f = u * n - i;
    const a = hash(side * 19 + i) > 0.42 ? 1 : 0.06, b = hash(side * 19 + i + 1) > 0.42 ? 1 : 0.06;
    return a + (b - a) * f;
  }
  if (id === 'warp') return 0.58 + 0.42 * Math.sin(u * Math.PI * 2 + side + ph * 0.35);
  if (id === 'port') { const k = Math.min(1, Math.min(u, 1 - u) / 0.08); return 0.58 + 0.42 * (k * k * (3 - 2 * k)); }
  if (id === 'log') return 0.28 + 0.72 * hash(side * 7 + Math.floor(u * (side % 2 ? 18 : 9)) * 3.17);
  if (id === 'gem') { const f = (u * (side % 2 ? 7 : 4)) % 1; return 0.08 + 0.92 * (f < 0.5 ? f * 2 : (1 - f) * 2); }
  if (id === 'gear') { const f = (u * (side % 2 ? 12 : 6) + ph * 0.07) % 1; return f < 0.46 ? 1 : 0.2; }
  if (id === 'vine') {
    const wob = 0.5 + 0.5 * Math.sin(u * Math.PI * 2.6 + ph + side * 1.7);
    const thorn = hash(side * 13 + Math.floor(u * 8)) > 0.52;
    return Math.min(1, 0.12 + 0.42 * wob + (thorn ? 0.58 : 0));
  }
  if (id === 'atomic') { const n = side % 2 ? 9 : 5, f = (u * n) % 1, tri = f < 0.5 ? f * 2 : (1 - f) * 2; return 0.22 + 0.78 * tri; }
  if (id === 'dome') return 0.28 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(u * Math.PI * (side % 2 ? 5 : 3) + ph * 0.6), 0.85);
  if (id === 'battlement') { const n = side % 2 ? 7 : 5, f = (u * n) % 1; return f < 0.58 ? 1 : 0.22; }
  return 0.75;
}
function coffinPoints(B) {
  const { bx, by, bw, bh, l, r, t, b } = B, cx = bx + bw / 2, m = 1.5, pts = [];
  for (let i = 0; i <= 18; i++) {
    const u = i / 18, arch = Math.pow(Math.sin(u * Math.PI), 0.65);
    pts.push([bx + bw * u, by - (m + (Math.max(m, t) - m) * arch)]);
  }
  const shoulder = Math.max(m, Math.min(l, r));
  pts.push(
    [bx + bw + r, by + bh * 0.11], [bx + bw + shoulder * 0.4, by + bh * 0.25], [bx + bw + shoulder * 0.4, by + bh * 0.7],
    [bx + bw + m, by + bh + m], [cx + Math.min(28, bw * 0.16), by + bh + b * 0.38], [cx, by + bh + b],
    [cx - Math.min(28, bw * 0.16), by + bh + b * 0.38], [bx - m, by + bh + m],
    [bx - shoulder * 0.4, by + bh * 0.7], [bx - shoulder * 0.4, by + bh * 0.25], [bx - l, by + bh * 0.11]
  );
  return pts;
}
function framePoints(id, B) {
  if (id === 'coffin') return coffinPoints(B);
  const ph = framePhase(), pts = [];
  for (let s = 0; s < 4; s++) {
    const steps = s % 2 ? 64 : 40;
    for (let i = 0; i <= steps; i++) {
      if (s && i === 0) continue;
      pts.push(rimPoint(B, s, i / steps, frameOffset(id, s, i / steps, ph)));
    }
  }
  return pts;
}
function tracePts(pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); }
  ctx.closePath();
}
function frameDeco(id, B) {
  if (id === 'wave') {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.2; ctx.beginPath();
    const ox = B.bx - B.l * 0.35, oy = B.by + B.bh + Math.min(B.b * 0.25, 6);
    for (let k = 0; k <= 18; k++) {
      const a = 0.4 + k / 18 * 1.7 * Math.PI, rad = 1.2 + k / 18 * Math.min(B.l, B.b) * 0.7;
      const x = ox + Math.cos(a) * rad * 0.8, y = oy + Math.sin(a) * rad;
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
  } else if (id === 'pipe') {
    ctx.fillStyle = '#f4e7a8';
    for (let i = 0; i < 4; i++) { const p = rimPoint(B, 3, (i + 0.5) / 4, 0.72); ctx.beginPath(); ctx.arc(p[0], p[1], 1.7, 0, 7); ctx.fill(); }
  } else if (id === 'neon') {
    ctx.fillStyle = '#00e5ff';
    for (const [s, u] of [[0, 0.5], [1, 0.35], [1, 0.7], [2, 0.5], [3, 0.4]]) { const p = rimPoint(B, s, u, 1); ctx.beginPath(); ctx.arc(p[0], p[1], 2.1, 0, 7); ctx.fill(); }
  } else if (id === 'surf') {
    const cx = B.bx + B.bw / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(cx, B.by - Math.max(2, B.t * 0.85)); ctx.lineTo(cx, B.by - 1.6);
    ctx.moveTo(cx - 7, B.by + B.bh + Math.max(3, B.b * 0.45)); ctx.lineTo(cx, B.by + B.bh + Math.max(2, B.b * 0.15)); ctx.lineTo(cx + 7, B.by + B.bh + Math.max(3, B.b * 0.45));
    ctx.stroke();
  } else if (id === 'warp') {
    const ang = framePhase() * 0.7;
    ctx.fillStyle = '#ffe1a8';
    for (let i = 0; i < 4; i++) {
      const p = rimPoint(B, i, 0.5 + Math.sin(ang + i) * 0.04, 0.85);
      ctx.beginPath(); ctx.arc(p[0], p[1], 2, 0, 7); ctx.fill();
    }
  } else if (id === 'port') {
    ctx.fillStyle = '#4a3010';
    for (let i = 0; i < 6; i++) { const p = rimPoint(B, i % 2 ? 1 : 3, (i + 0.5) / 6, 0.8); ctx.beginPath(); ctx.arc(p[0], p[1], 1.5, 0, 7); ctx.fill(); }
  } else if (id === 'log') {
    const p = rimPoint(B, 3, 0.42, 0.8);
    ctx.strokeStyle = '#e7c48a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p[0], p[1], 3.2, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(p[0], p[1], 1.2, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(90,150,50,0.85)'; ctx.beginPath(); ctx.ellipse(p[0], p[1] + 8, 3, 2, 0.4, 0, 7); ctx.fill();
  } else if (id === 'vine') {
    ctx.fillStyle = '#f4e27a';
    const p = rimPoint(B, 3, 0.3, 0.7);
    ctx.beginPath(); ctx.arc(p[0], p[1], 1.6, 0, 7); ctx.fill(); ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.arc(p[0], p[1], 0.7, 0, 7); ctx.fill();
  } else if (id === 'coffin') {
    const cx = B.bx + B.bw / 2, y = B.by + B.bh + Math.max(4, B.b * 0.55);
    ctx.strokeStyle = '#ffd56a'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(cx, y - 5); ctx.lineTo(cx, y + 4); ctx.moveTo(cx - 3.5, y - 1.5); ctx.lineTo(cx + 3.5, y - 1.5); ctx.stroke();
  } else if (id === 'atomic') {
    const p = rimPoint(B, 0, 0.5, 1);
    ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p[0], p[1], 4.2, 0, 7); ctx.stroke();
    ctx.fillStyle = '#7cf7ff'; ctx.beginPath(); ctx.arc(p[0] + 6, p[1], 1.5, 0, 7); ctx.fill();
  } else if (id === 'dome') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) { const p = rimPoint(B, 2, 0.25 + i * 0.25, 0.7); ctx.beginPath(); ctx.arc(p[0], p[1], 2.2 - i * 0.3, 0, 7); ctx.fill(); }
  } else if (id === 'battlement') {
    const p = rimPoint(B, 0, 0.2, 1);
    ctx.fillStyle = '#c4323c'; ctx.beginPath(); ctx.moveTo(p[0], p[1] + 2); ctx.lineTo(p[0], p[1] - 7); ctx.lineTo(p[0] + 7, p[1] - 5); ctx.lineTo(p[0], p[1] - 3); ctx.fill();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p[0], p[1] + 2); ctx.lineTo(p[0], p[1] - 7); ctx.stroke();
  }
}
function paintFrame(danger, pulse) {
  if (!L.cell || !L.bx) return;
  const B = frameBox(), id = frameId(), st = FRAME_STYLE[id], pts = framePoints(id, B);
  ctx.save();
  ctx.beginPath(); ctx.rect(-12, -12, W + 24, H + 24); ctx.rect(B.bx, B.by, B.bw, B.bh); ctx.clip('evenodd');
  tracePts(pts);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (!danger) {
    ctx.fillStyle = st.fill; ctx.fill();
    ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke();
    ctx.lineWidth = 2.4; ctx.strokeStyle = st.stroke; ctx.stroke();
    if (id === 'neon' || id === 'atomic') { ctx.lineWidth = 1.3; ctx.strokeStyle = id === 'atomic' ? '#ffd0f6' : '#7af7ff'; ctx.stroke(); }
    if (id === 'dome') { ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.stroke(); }
    frameDeco(id, B);
  } else {
    ctx.lineWidth = 3 + 2 * (pulse || 0);
    ctx.strokeStyle = 'rgba(255,50,70,' + (0.5 + 0.45 * (pulse || 0)) + ')';
    ctx.stroke();
  }
  ctx.restore();
}
function frameAudit() {
  const B = frameBox(), id = frameId(), pts = framePoints(id, B);
  let inside = 0;
  for (const [x, y] of pts) if (x > B.bx + 0.8 && x < B.bx + B.bw - 0.8 && y > B.by + 0.8 && y < B.by + B.bh - 0.8) inside++;
  return { id, name: FRAME_STYLE[id].name, inside, n: pts.length, pad: { l: B.l, r: B.r, t: B.t, b: B.b }, box: { x: B.bx, y: B.by, w: B.bw, h: B.bh } };
}
function drawBoard() {
  const c = L.cell, bx = L.bx, by = L.by, bw = c * COLS, bh = c * VIS;
  ctx.fillStyle = g.boss && g.boss.kind === 'surfer' ? 'rgba(5,0,20,0.56)' : 'rgba(5,0,20,0.66)'; ctx.fillRect(bx, by, bw, bh); // v28: Sunny shows through a little more
  ctx.drawImage(sockets(c), bx, by, bw, bh);
  paintFrame(false);
  if (!g.board.length) return;
  ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
  const res = g.res, fallK = res && res.phase === 'fall' ? Math.min(1, res.t / res.dur) : 1, popK = res && res.phase === 'pop' ? res.t / res.dur : -1;
  const gl = g.glitch;
  if (mech() === 7 && state === 'play') drawConveyor(bx, by, c, bw);
  const convK = mech() === 7 ? Math.min(1, (g.time - g.convAt) / 0.22) : 1, fogOn = !!g.fog;
  for (let y = HID - 1; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const v = g.board[y][x]; if (!v) continue;
      const k = y * COLS + x;
      let sx = bx + x * c, sy = by + (y - HID) * c;
      if (fallK < 1 && g.fallOff[k]) sy -= g.fallOff[k] * c * (1 - fallK * fallK);
      if (convK < 1 && y === CONV_ROW) sx -= (g.convLast || 1) * c * (1 - convK) * (1 - convK);
      if (fogOn && fogHides(x, y) && !(popK >= 0 && g.popMask[k])) { drawBlock(27, sx, sy, c); continue; }
      if (popK >= 0 && g.popMask[k]) {
        const s = c * (1 + 0.25 * Math.sin(popK * Math.PI) - popK * 0.9);
        drawBlock(Math.floor(popK * 14) % 2 ? 8 : spr(v), sx + (c - s) / 2, sy + (c - s) / 2, Math.max(1, s));
        continue;
      }
      let si = spr(v);
      if (gl && gl.cells.indexOf(k) >= 0) { // gravity distortion: cell wobbles in a purple swirl, then flickers between colors
        const wv = Math.sin(T * 28 + k) * gl.t * 3; sx += wv; sy += Math.cos(T * 24 + k) * gl.t * 2;
        if (gl.t > 0.6 && Math.sin(T * 45) > 0) si = Math.floor(T * 20) % nColors();
        ctx.strokeStyle = 'rgba(199,125,255,' + (0.4 + 0.4 * Math.sin(T * 20)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + c / 2, sy + c / 2, c * (0.55 + 0.25 * Math.sin(T * 12 + k)), T * 6, T * 6 + 4.5); ctx.stroke();
      }
      const age = g.time - g.anim[k];
      if (age >= 0 && age < BOUNCE_T && !RM()) { // v28: squash on landing, then hop back up twice and settle (cosmetic only)
        let hh = c, ww = c, lift = 0;
        if (age < 0.08) { const q = Math.sin(age / 0.08 * Math.PI); hh = c * (1 - 0.3 * q); ww = c * (1 + 0.2 * q); }
        else { const q = (age - 0.08) / (BOUNCE_T - 0.08); lift = c * 0.24 * Math.pow(1 - q, 1.6) * Math.abs(Math.sin(q * Math.PI * 2)); const sq = Math.max(0, Math.cos(q * Math.PI * 2)) * (1 - q) * 0.12; hh = c * (1 - sq); ww = c * (1 + sq * 0.6); }
        ctx.drawImage(sprites[si], sx - (ww - c) / 2, sy + c - hh - lift, ww, hh);
      } else drawBlock(si, sx, sy, c);
    }
  }
  if (g.fog) drawFogCloud(bx, by, c);
  if (isMini()) drawMiniFX(bx, by, c, bw);
  if (g.boss && state !== 'won') drawBossBar(bx, by, c, bw);
  if (g.warn) { // storm surge warning glow
    const a = 0.25 + 0.25 * Math.sin(T * 14);
    const gr = ctx.createLinearGradient(0, by + bh - c * 2.5, 0, by + bh); gr.addColorStop(0, 'rgba(150,100,255,0)'); gr.addColorStop(1, 'rgba(150,100,255,' + (a + 0.3) + ')');
    ctx.fillStyle = gr; ctx.fillRect(bx, by + bh - c * 2.5, bw, c * 2.5);
    txt('STORM SURGE!', bx + bw / 2, by + bh - c * 0.9, c * 0.75, '#3dffd8', '#1a0638');
  }
  if (g.warn && (mech() === 9 || mech() === 10 || mech() === 11 || mech() === 15)) {
    const a = 0.55 + 0.4 * Math.sin(T * 12), lab = mech() === 9 ? 'ATOMIC SPARK!' : mech() === 10 ? 'CURRENT RISING!' : 'LOOSE STONE!', col = STAGES[g.stage].c2;
    ctx.globalAlpha = a; txt(lab, bx + bw / 2, by + c * 2.2, c * 0.62, col, '#140818'); ctx.globalAlpha = 1;
  }
  const p = g.piece;
  if (p && state === 'play') {
    const cells = ROT[p.t][p.r];
    if (!g.res && settings.ghost) {
      const gy = ghostY();
      ctx.globalAlpha = 0.25;
      cells.forEach(([cx, cy], i) => drawBlock(spr(p.cols[i]), bx + (p.x + cx) * c, by + (gy + cy - HID) * c, c));
      ctx.globalAlpha = 0.85; ctx.lineWidth = 2;
      cells.forEach(([cx, cy], i) => { ctx.strokeStyle = cellColor(p.cols[i]); ctx.beginPath(); ctx.arc(bx + (p.x + cx) * c + c / 2, by + (gy + cy - HID) * c + c / 2, c * 0.44, 0, 7); ctx.stroke(); });
      ctx.globalAlpha = 1;
    }
    const wob = g.wob || 0, lockK = !g.res && grounded() ? g.lock / LOCK_T : 0;
    cells.forEach(([cx, cy], i) => {
      const sx = bx + (p.x + cx) * c, sy = by + (p.y + cy - HID) * c, s = c * (1 + wob * 0.12);
      drawBlock(spr(p.cols[i]), sx - (s - c) / 2, sy - (s - c) / 2, s);
      if (lockK > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (0.35 * lockK * (0.5 + 0.5 * Math.sin(T * 30))) + ')'; ctx.beginPath(); ctx.arc(sx + c / 2, sy + c / 2, c * 0.47, 0, 7); ctx.fill(); }
    });
  }
  drawWipe();
  ctx.restore();
}
// v32: cosmetic jelly on the rectangular playfield. The grid, sockets, blocks and themed frame are painted
// together, then sliced by row and by column so a slow sway, a tiny rotation and a per-row / per-column wave
// move them as one picture. A few px, ~4s. Collision, input and the 4-in-a-line rule keep using the straight grid.
let osRM = false;
try {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const syncOsRM = () => { osRM = !!mq.matches; };
  syncOsRM();
  if (mq.addEventListener) mq.addEventListener('change', syncOsRM);
} catch (e) { /* ignore */ }
const wobSlots = { a: null, b: null };
function boardWobbleOn() {
  return qual < 2 && !RM() && !osRM && L.cell > 0 && (state === 'play' || state === 'dying' || state === 'over' || state === 'won' || state === 'entry');
}
function wobAmp() { return Math.min(2.2, Math.max(1.25, L.cell * 0.1)); }
function wobShift(x, y) {
  const t = performance.now() / 1000, amp = wobAmp(), c = L.cell;
  const row = (y - L.by) / c, col = (x - L.bx) / c;
  const cx = L.bx + c * COLS / 2, cy = L.by + c * VIS / 2;
  const ang = Math.sin(t * (Math.PI * 2 / 4.2)) * 0.006;
  return [
    Math.sin(t * (Math.PI * 2 / 4) + row * 0.4) * amp + Math.sin(t * (Math.PI * 2 / 4.8)) * amp * 0.55 - (y - cy) * ang,
    Math.sin(t * (Math.PI * 2 / 3.7) + col * 0.48 + 0.8) * amp * 0.8 + Math.sin(t * (Math.PI * 2 / 4.4) + 1.2) * amp * 0.38 + (x - cx) * ang,
  ];
}
function boardWobbleAt(x, y) {
  if (!boardWobbleOn()) return [0, 0];
  const s = wobShift(x, y), q = (v) => Math.round(v * DPR) / DPR;
  return [q(s[0]), q(s[1])];
}
function wobLayer(slot, cssW, cssH) {
  const pw = Math.max(1, Math.ceil(cssW * DPR)), ph = Math.max(1, Math.ceil(cssH * DPR));
  let s = wobSlots[slot];
  if (!s || s.cv.width !== pw || s.cv.height !== ph) {
    const cv2 = document.createElement('canvas');
    cv2.width = pw; cv2.height = ph;
    s = { cv: cv2, x: cv2.getContext('2d', { alpha: true }), cssW: pw / DPR, cssH: ph / DPR };
    wobSlots[slot] = s;
  }
  return s;
}
function drawPlayfield() {
  if (!boardWobbleOn()) { drawBoard(); drawDanger(); return; }
  const pad = 56, reqW = L.cell * COLS + pad * 2, reqH = L.cell * VIS + pad * 2;
  if (reqW * reqH > 2.5e6) { drawBoard(); drawDanger(); return; }
  const A = wobLayer('a', reqW, reqH), x0 = L.bx - pad, y0 = L.by - pad;
  const ax = A.x;
  ax.setTransform(DPR, 0, 0, DPR, 0, 0);
  ax.globalAlpha = 1; ax.globalCompositeOperation = 'source-over'; ax.shadowBlur = 0;
  try { ax.filter = 'none'; } catch (e) { /* ignore */ }
  ax.clearRect(0, 0, A.cssW, A.cssH);
  ax.translate(-x0, -y0);
  const prev = ctx;
  ctx = ax;
  try { drawBoard(); drawDanger(); }
  finally { ctx = prev; }
  const B = wobLayer('b', A.cssW, A.cssH), bx = B.x;
  bx.setTransform(DPR, 0, 0, DPR, 0, 0);
  bx.globalAlpha = 1; bx.globalCompositeOperation = 'source-over'; bx.shadowBlur = 0; bx.imageSmoothingEnabled = true;
  try { bx.filter = 'none'; } catch (e) { /* ignore */ }
  bx.clearRect(0, 0, B.cssW, B.cssH);
  // Sheared strips meet at the shared edge, so the wave is a smooth bend instead of a stair.
  const stepPx = Math.max(2, Math.round((qual >= 2 ? 14 : qual >= 1 || phoneScreen() ? 9 : 6) * DPR));
  const snap = (v) => Math.round(v * DPR) / DPR;
  for (let yPx = 0; yPx < A.cv.height; yPx += stepPx) {
    const shPx = Math.min(stepPx, A.cv.height - yPx), yCss = yPx / DPR, shCss = shPx / DPR;
    const dx0 = snap(wobShift(L.bx, y0 + yCss)[0]), dx1 = snap(wobShift(L.bx, y0 + yCss + shCss)[0]);
    const shear = shCss ? (dx1 - dx0) / shCss : 0;
    bx.setTransform(DPR, 0, DPR * shear, DPR, DPR * dx0, DPR * yCss);
    bx.drawImage(A.cv, 0, yPx, A.cv.width, shPx, 0, 0, A.cssW, shCss);
  }
  ctx.save();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; ctx.imageSmoothingEnabled = true;
  try { ctx.filter = 'none'; } catch (e) { /* ignore */ }
  for (let xPx = 0; xPx < B.cv.width; xPx += stepPx) {
    const swPx = Math.min(stepPx, B.cv.width - xPx), xCss = xPx / DPR, swCss = swPx / DPR;
    const dy0 = snap(wobShift(x0 + xCss, L.by)[1]), dy1 = snap(wobShift(x0 + xCss + swCss, L.by)[1]);
    const shear = swCss ? (dy1 - dy0) / swCss : 0;
    ctx.setTransform(DPR, DPR * shear, 0, DPR, DPR * (x0 + xCss), DPR * (y0 + dy0));
    ctx.drawImage(B.cv, xPx, 0, swPx, B.cv.height, 0, 0, swCss, B.cssH);
  }
  ctx.restore();
}
function drawHUD() {
  const st = STAGES[g.stage], y0 = L.top, h = L.hudH;
  txt('CASH', L.bx, y0 + h * 0.18, Math.max(11, h * 0.2), 'rgba(255,255,255,0.9)', 'rgba(0,0,0,0.55)', 'left');
  const sc = 1 + g.pop * 0.3;
  ctx.save(); ctx.translate(L.bx, y0 + h * 0.62); ctx.scale(sc, sc);
  txt(money(g.disp), 0, 0, h * 0.5, g.pop > 0.05 ? '#ffd23d' : '#5dff9a', '#062a12', 'left', NFONT);
  ctx.restore();
  const ps = Math.min(44, h - 8), pxp = L.right - ps / 2;
  if (state === 'play' && !paused) {
    button('pause', pxp, y0 + h / 2, ps, ps, '', ['rgba(0,229,255,0.35)', 'rgba(41,121,255,0.35)'], { icon: 'pause', r: 10, glow: false });
    button('pu', pxp - ps - 6, y0 + h / 2, ps, ps, '', ['rgba(255,210,63,0.55)', 'rgba(255,138,31,0.45)'], { icon: 'bolt', r: 10, glow: false });
    const inv = wallet.inv.wipe + wallet.inv.bomb; if (inv) { ctx.fillStyle = '#ff4050'; ctx.beginPath(); ctx.arc(pxp - ps / 2 - 4, y0 + h / 2 - ps / 2 + 4, 8, 0, 7); ctx.fill(); txt(String(inv), pxp - ps / 2 - 4, y0 + h / 2 - ps / 2 + 5, 10, '#fff', null, 'center', NFONT); }
  }
  const rx = pxp - ps * 1.5 - 14;
  const mb = isMini() ? MINI[g.boss.kind] : null;
  txt('STAGE ' + (g.stage + 1) + ((mb || BOSS_OF[g.stage]) ? ' BOSS' : '') + (SANDBOX ? '  TEST' : ''), rx, y0 + h * 0.28, Math.max(11, h * 0.2), SANDBOX ? '#ffd180' : 'rgba(255,255,255,0.9)', 'rgba(0,0,0,0.55)', 'right');
  fitTxt(mb ? mb.place : st.name, rx, y0 + h * 0.66, h * 0.3, Math.max(60, rx - L.bx - h * 2.6), mb ? mb.c1 : st.c1, '#000', 'right');
}
function drawSide() {
  const c = L.cell, x = L.sx, w = L.sw, st = STAGES[g.stage];
  let y = L.by;
  rr(x, y, w, c * 6.1, 12); ctx.fillStyle = 'rgba(5,0,20,0.66)'; ctx.fill(); ctx.strokeStyle = st.c1; ctx.lineWidth = 2; ctx.stroke();
  txt('NEXT', x + w / 2, y + c * 0.55, c * 0.5, '#fff', null);
  drawPreview(g.queue[0], x + w / 2, y + c * 1.9, c * 0.72);
  drawPreview(g.queue[1], x + w / 2, y + c * 3.55, c * 0.5, 0.8);
  drawPreview(g.queue[2], x + w / 2, y + c * 4.95, c * 0.42, 0.6);
  y += c * 6.8;
  { const sh = c * 1.75 * 3 + c * 1.6 + (g.maxChain >= 2 ? c * 1.5 : 0) + c * 0.1; rr(x, y - c * 0.15, w, sh, 12); ctx.fillStyle = 'rgba(5,0,20,0.42)'; ctx.fill(); }
  for (const [lab, val, col] of [['LEVEL', g.level, st.c2], ['POPPED', g.popped, '#fff'], ['BEST', best(), '#ffe23d']]) {
    txt(lab, x + w / 2, y + c * 0.35, c * 0.42, 'rgba(255,255,255,0.7)', null);
    fitTxt(lab === 'BEST' ? money(val) : fmt(val), x + w / 2, y + c * 1.0, c * 0.72, w, col, '#1a0530', 'center', NFONT);
    y += c * 1.75;
  }
  if (isMini()) { // v16 mid-boss health
    txt('BOSS', x + w / 2, y + c * 0.35, c * 0.4, MINI[g.boss.kind].c1, null);
    fitTxt(Math.ceil(100 * g.boss.hp / g.boss.max) + '% HP', x + w / 2, y + c * 1.0, c * 0.6, w, '#fff2d0', '#2a1000', 'center', NFONT);
    y += c * 1.6;
  } else if (g.stage < LAST_STAGE) { // progress to next stage
    const k = (effPop() % STAGE_POPS) / STAGE_POPS;
    txt(BOSS_OF[g.stage + 1] ? 'TO THE BOSS' : 'NEXT STAGE', x + w / 2, y + c * 0.35, c * 0.38, 'rgba(255,255,255,0.7)', null);
    rr(x + 2, y + c * 0.7, w - 4, c * 0.5, c * 0.25); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
    rr(x + 2, y + c * 0.7, Math.max(c * 0.5, (w - 4) * k), c * 0.5, c * 0.25); ctx.fillStyle = st.c1; ctx.fill();
    y += c * 1.6;
  } else if (g.boss) {
    txt('FINAL BOSS', x + w / 2, y + c * 0.35, c * 0.4, '#ff6b81', null);
    fitTxt(Math.ceil(100 * g.boss.hp / g.boss.max) + '% HP', x + w / 2, y + c * 1.0, c * 0.6, w, '#ffd0d8', '#2a0010', 'center', NFONT);
    y += c * 1.6;
  }
  if (g.maxChain >= 2) { txt('BEST CHAIN', x + w / 2, y + c * 0.35, c * 0.38, 'rgba(255,255,255,0.7)', null); txt('x' + g.maxChain, x + w / 2, y + c, c * 0.72, '#2bf0ff', '#1a0530', 'center', NFONT); }
  if (g.boss && state !== 'won') { const vp = vampPos(); if (isMini()) drawMiniPortrait(g.boss.kind, vp.x, vp.y, vp.s); else drawVampire(vp.x, vp.y, vp.s, g.boss); }
  else if (mech() === 11 && state !== 'won') { const vp = vampPos(), s = Math.min(15, vp.s * 0.33); paintSolaris(ctx, vp.x, Math.min(vp.y, L.by + L.cell * VIS - s * 2.55), s, solJaw(), T); }
}
// ---- stage 8-10 overlays
function drawConveyor(bx, by, c, bw) {
  const y = by + (CONV_ROW - HID) * c, dir = g.convDir, warn = g.convWarn, run = warn || (g.time - g.convAt < 0.3);
  ctx.fillStyle = 'rgba(60,40,20,0.75)'; ctx.fillRect(bx, y, bw, c);
  ctx.fillStyle = 'rgba(255,180,70,0.5)'; ctx.fillRect(bx, y, bw, 2); ctx.fillRect(bx, y + c - 2, bw, 2);
  const off = ((g.time * (run ? 3 : 0.4) * dir) % 1 + 1) % 1, a = warn ? 0.45 + 0.45 * Math.sin(T * 18) : 0.22;
  ctx.strokeStyle = 'rgba(255,190,80,' + a + ')'; ctx.lineWidth = Math.max(2, c * 0.12); ctx.beginPath();
  for (let k = -1; k <= COLS; k++) { const cx = bx + (k + off) * c + c / 2; ctx.moveTo(cx - dir * c * 0.18, y + c * 0.25); ctx.lineTo(cx + dir * c * 0.12, y + c * 0.5); ctx.lineTo(cx - dir * c * 0.18, y + c * 0.75); }
  ctx.stroke();
  if (warn) txt(dir > 0 ? 'SLIDING \u2192' : '\u2190 SLIDING', bx + bw / 2, y - c * 0.55, c * 0.55, '#ffb347', '#2a1500');
}
function drawFogCloud(bx, by, c) {
  const f = g.fog, k = fogK(), puff = puffSpr(); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = 0.75 * k;
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + T * 0.4, rr2 = f.r * c * (0.55 + 0.25 * Math.sin(T * 1.3 + i)), px = bx + f.x * c + Math.cos(a) * rr2 * 0.6, py = by + (f.y - HID) * c + Math.sin(a) * rr2 * 0.45, r = f.r * c * (0.9 + 0.2 * Math.sin(T + i * 2)); ctx.drawImage(puff, px - r, py - r, r * 2, r * 2); }
  ctx.globalAlpha = 0.5 * k; ctx.fillStyle = 'rgba(160,255,120,0.9)'; const ex = bx + f.x * c, ey = by + (f.y - HID) * c;
  if (Math.sin(T * 2.3) > -0.6) { ctx.beginPath(); ctx.arc(ex - c * 0.3, ey, c * 0.09, 0, 7); ctx.arc(ex + c * 0.3, ey, c * 0.09, 0, 7); ctx.fill(); } // spooky eyes in the fog
  ctx.restore();
}
function drawBossBar(bx, by, c, bw) {
  const b = g.boss, h = Math.max(14, c * 0.62), sh = (b.hit > 0 ? Math.sin(T * 60) * b.hit * 6 : 0) + (b.barShake > 0 ? Math.sin(T * 75) * b.barShake * c * 0.35 : 0), x = bx + c * 0.25 + sh, y = by + c * 0.18 + (b.barShake > 0 ? Math.sin(T * 53) * b.barShake * c * 0.12 : 0), w = bw - c * 0.5;
  const MB = isMini() ? MINI[b.kind] : null;
  rr(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(10,0,5,0.96)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = MB ? MB.bar[1] : b.hp < b.max * 0.35 ? (Math.sin(T * 10) > 0 ? '#ff3355' : '#ffd23d') : '#ff3355'; ctx.stroke();
  const ip = h + 2, iw = w - ip - 3, kd = Math.max(0, b.disp / b.max), kh = Math.max(0, b.hp / b.max);
  rr(x + ip, y + 3, iw, h - 6, (h - 6) / 2); ctx.fillStyle = 'rgba(255,60,90,0.10)'; ctx.fill();
  if (kd > kh) { rr(x + ip, y + 3, Math.max(4, iw * kd), h - 6, (h - 6) / 2); ctx.fillStyle = '#ffffff'; ctx.fill(); } // white damage trail
  if (kh > 0) { rr(x + ip, y + 3, Math.max(4, iw * kh), h - 6, (h - 6) / 2); const gr = ctx.createLinearGradient(x + ip, 0, x + ip + Math.max(4, iw * kh), 0); const bc = MB ? MB.bar : ['#c0102f', '#ff2a4f', '#ff8fa0']; gr.addColorStop(0, bc[0]); gr.addColorStop(0.7, bc[1]); gr.addColorStop(1, bc[2]); ctx.fillStyle = gr; ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (const k of [0.25, 0.5, 0.75]) ctx.fillRect(x + ip + iw * k - 1, y + 3, 2, h - 6); // quarter marks (OUCH!)
  if (MB && b.kind === 'surfer') { ctx.save(); ctx.translate(x + h / 2 + 1, y + h / 2); ctx.rotate(0.6 + Math.sin(T * 3) * 0.15); ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(0, 0, h * 0.14, h * 0.42, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ff4fa3'; ctx.fillRect(-h * 0.03, -h * 0.38, h * 0.06, h * 0.76); ctx.restore(); }
  else if (MB && b.kind === 'maw') { ctx.save(); ctx.translate(x + h / 2 + 1, y + h / 2); ctx.fillStyle = '#ff4fd8'; ctx.beginPath(); ctx.ellipse(0, 0, h * 0.16, h * 0.28, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6e8'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-h * 0.1 + i * h * 0.08, -h * 0.02); ctx.lineTo(-h * 0.06 + i * h * 0.08, h * 0.16); ctx.lineTo(-h * 0.02 + i * h * 0.08, -h * 0.02); ctx.fill(); } ctx.restore(); }
  else if (MB) { ctx.save(); ctx.translate(x + h / 2 + 1, y + h / 2); ctx.fillStyle = '#6fdc4a'; ctx.beginPath(); ctx.ellipse(0, 0, h * 0.4, h * 0.26, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#121a10'; ctx.beginPath(); ctx.ellipse(-h * 0.13, -h * 0.02, h * 0.13, h * 0.1, 0, 0, 7); ctx.ellipse(h * 0.13, -h * 0.02, h * 0.13, h * 0.1, 0, 0, 7); ctx.fill(); ctx.restore(); }
  else { ctx.save(); ctx.translate(x + h / 2 + 1, y + h / 2); batPath(ctx, h * 0.42, 0.5 + 0.5 * Math.sin(T * 12)); ctx.fillStyle = '#ff3355'; ctx.fill(); ctx.restore(); }
  fitTxt(MB ? MB.name : 'COUNT BLOCKULA', x + ip + iw / 2, y + h / 2 + 1, h * 0.62, iw * 0.92, '#ffffff', '#3a0010', 'center', NFONT);
  if (b.warn) { const a = 0.6 + 0.4 * Math.sin(T * 16); ctx.globalAlpha = a; txt(MB ? (b.kind === 'surfer' ? (b.hz % 2 ? 'BEACH BALL INCOMING!' : 'WAVE INCOMING!') : b.kind === 'maw' ? (b.hz % 2 ? 'INK INCOMING!' : 'TENTACLE INCOMING!') : (b.hz % 2 ? 'MURKY WATER INCOMING!' : 'TAIL SPLASH INCOMING!')) : 'BATS INCOMING!', bx + bw / 2, y + h + c * 0.65, c * 0.6, MB ? MB.c2 : '#ff6b81', '#2a0010'); ctx.globalAlpha = 1; }
}
function drawVampire(cx, cy, s, b) {
  const hit = b.hit > 0, laugh = b.laugh > 0, low = b.hp < b.max * 0.35, bob = laugh ? Math.abs(Math.sin(T * 14)) * s * 0.08 : Math.sin(T * 1.6) * s * 0.03;
  ctx.save(); ctx.translate(cx + (hit ? Math.sin(T * 70) * s * 0.06 : 0), cy - bob);
  ctx.globalCompositeOperation = 'lighter'; glowAt('rgba(255,40,80,1)', 0, 0, s * 1.5, low ? 0.45 + 0.2 * Math.sin(T * 8) : 0.3); ctx.globalCompositeOperation = 'source-over';
  // high cape collar
  ctx.fillStyle = '#1a0010'; ctx.beginPath(); ctx.moveTo(-s * 0.95, s * 0.9); ctx.lineTo(-s * 0.85, -s * 0.15); ctx.lineTo(-s * 0.55, s * 0.25); ctx.lineTo(0, s * 0.55); ctx.lineTo(s * 0.55, s * 0.25); ctx.lineTo(s * 0.85, -s * 0.15); ctx.lineTo(s * 0.95, s * 0.9); ctx.fill();
  ctx.fillStyle = '#9a0f2a'; ctx.beginPath(); ctx.moveTo(-s * 0.8, s * 0.9); ctx.lineTo(-s * 0.72, s * 0.02); ctx.lineTo(-s * 0.4, s * 0.4); ctx.lineTo(0, s * 0.62); ctx.lineTo(s * 0.4, s * 0.4); ctx.lineTo(s * 0.72, s * 0.02); ctx.lineTo(s * 0.8, s * 0.9); ctx.fill();
  // ears, face, hair
  ctx.fillStyle = hit ? '#ffd0d8' : '#d9d4ea';
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * s * 0.38, -s * 0.1); ctx.lineTo(sd * s * 0.62, -s * 0.42); ctx.lineTo(sd * s * 0.42, s * 0.12); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.55, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a0006'; ctx.beginPath(); ctx.moveTo(-s * 0.44, -s * 0.1); ctx.quadraticCurveTo(-s * 0.46, -s * 0.62, 0, -s * 0.62); ctx.quadraticCurveTo(s * 0.46, -s * 0.62, s * 0.44, -s * 0.1); ctx.lineTo(s * 0.3, -s * 0.36); ctx.lineTo(0, -s * 0.18); ctx.lineTo(-s * 0.3, -s * 0.36); ctx.closePath(); ctx.fill();
  // brows + eyes
  ctx.strokeStyle = '#0a0006'; ctx.lineWidth = Math.max(1.5, s * 0.07); ctx.lineCap = 'round';
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * s * 0.06, -s * 0.12); ctx.lineTo(sd * s * 0.3, -s * (laugh ? 0.26 : 0.2)); ctx.stroke(); }
  const blink = !hit && (T % 3.7) < 0.12;
  for (const sd of [-1, 1]) {
    const ex = sd * s * 0.17, ey = -s * 0.03;
    if (hit) { ctx.beginPath(); ctx.moveTo(ex - s * 0.07, ey - s * 0.07); ctx.lineTo(ex + s * 0.07, ey + s * 0.07); ctx.moveTo(ex + s * 0.07, ey - s * 0.07); ctx.lineTo(ex - s * 0.07, ey + s * 0.07); ctx.stroke(); continue; }
    ctx.globalCompositeOperation = 'lighter'; glowAt('rgba(255,30,60,1)', ex, ey, s * 0.2, 0.6); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ff1a40'; ctx.beginPath(); ctx.ellipse(ex, ey, s * 0.08, blink ? s * 0.01 : s * 0.06, 0, 0, 7); ctx.fill();
  }
  ctx.lineCap = 'butt';
  // mouth: smug smirk, wide open while laughing
  if (laugh) {
    ctx.fillStyle = '#3a0010'; ctx.beginPath(); ctx.ellipse(0, s * 0.27, s * 0.2, s * 0.13 + Math.abs(Math.sin(T * 14)) * s * 0.05, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * s * 0.12, s * 0.16); ctx.lineTo(sd * s * 0.08, s * 0.3); ctx.lineTo(sd * s * 0.04, s * 0.16); ctx.fill(); }
  } else {
    ctx.strokeStyle = '#3a0010'; ctx.lineWidth = Math.max(1.2, s * 0.05); ctx.beginPath(); ctx.moveTo(-s * 0.18, s * 0.24); ctx.quadraticCurveTo(0, s * (hit ? 0.2 : 0.32), s * 0.2, s * 0.2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * s * 0.1, s * 0.25); ctx.lineTo(sd * s * 0.07, s * 0.36); ctx.lineTo(sd * s * 0.04, s * 0.26); ctx.fill(); }
  }
  if (low && !laugh) { ctx.fillStyle = 'rgba(140,220,255,0.9)'; const dy = (T * 0.8 % 1) * s * 0.3; ctx.beginPath(); ctx.ellipse(s * 0.36, -s * 0.2 + dy, s * 0.04, s * 0.07, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawBatsInFlight() {
  if (!g.bats || !g.bats.length) return;
  const c = L.cell;
  for (const bt of g.bats) {
    if (bt.t < 0) continue;
    const k = Math.min(1, bt.t / bt.d); let ty = ROWS - 1; while (ty >= 0 && g.board[ty][bt.col]) ty--;
    const [tx, tyy] = cellXY(bt.col, Math.max(HID, ty)), ex = tx + c / 2, ey = tyy + c / 2, mx = (bt.x0 + ex) / 2, my = Math.min(bt.y0, ey) - c * 4;
    const x = (1 - k) * (1 - k) * bt.x0 + 2 * (1 - k) * k * mx + k * k * ex, y = (1 - k) * (1 - k) * bt.y0 + 2 * (1 - k) * k * my + k * k * ey;
    if (bt.kind === 'ball') { drawBeachBall(x, y, c * 0.42, T * 8); continue; }
    if (bt.kind === 'ink') { ctx.fillStyle = 'rgba(180,40,220,0.8)'; ctx.beginPath(); ctx.arc(x, y, c * 0.28, 0, 7); ctx.fill(); ctx.fillStyle = '#7cf7ff'; ctx.beginPath(); ctx.arc(x - c * 0.06, y - c * 0.06, c * 0.08, 0, 7); ctx.fill(); drawBlock(spr(bt.v), x - c * 0.22, y + c * 0.05, c * 0.45); continue; }
    if (bt.kind === 'splash') { ctx.fillStyle = 'rgba(160,230,140,0.7)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + Math.sin(i * 2.1 + T * 9) * c * 0.35, y - c * 0.25 - i * c * 0.12, c * 0.08, 0, 7); ctx.fill(); } drawBlock(spr(bt.v), x - c * 0.3, y - c * 0.3, c * 0.6); continue; }
    ctx.save(); ctx.translate(x, y); ctx.scale(ex < bt.x0 ? -1 : 1, 1); batPath(ctx, c * 0.55, 0.5 + 0.5 * Math.sin(T * 22 + bt.col)); ctx.fillStyle = '#12000a'; ctx.fill(); ctx.strokeStyle = '#ff3355'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#ff3355'; ctx.fillRect(-c * 0.08, -c * 0.06, c * 0.05, c * 0.05); ctx.fillRect(c * 0.03, -c * 0.06, c * 0.05, c * 0.05); ctx.restore();
    ctx.strokeStyle = 'rgba(230,230,240,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + c * 0.2); ctx.lineTo(x, y + c * 0.55); ctx.stroke();
    drawBlock(25, x - c * 0.25, y + c * 0.5, c * 0.5);
  }
}
function drawControls() {
  if (!settings.buttons || state !== 'play' || paused) return;
  const n = 5, aw = L.right - L.left, w = Math.min(aw / n - 10, 92), h = L.ctrlH - 6, y = L.bot - L.ctrlH / 2;
  const defs = [['c_left', 'left', TEAL], ['c_right', 'right', TEAL], ['c_hard', 'hard', OCEAN], ['c_down', 'down', AQUA], ['c_rot', 'rot', DEEP]];
  if (settings.hand === 'left') defs.splice(0, 5, defs[4], defs[3], defs[2], defs[0], defs[1]); // rotate/drop under the left thumb, arrows keep their order
  defs.forEach(([id, ic, col], i) => button(id, L.left + aw * (i + 0.5) / n, y, w, h, '', col, { icon: ic, alpha: 0.9, glow: false }));
}
function drawBannerUI() {
  if (!banner) return;
  const b = banner, k = b.t / b.d, tw = b.twist;
  let x = W / 2;
  if (k < 0.12) x = lerp(-W * 0.6, W / 2, easeOutBack(k / 0.12));
  else if (k > 0.88) x = lerp(W / 2, W * 1.6, (k - 0.88) / 0.12);
  const y = L.by + L.cell * VIS * 0.32, s = Math.min(W * 0.11, 52), h2 = tw ? s * 1.9 : s * 1.25;
  ctx.save(); ctx.globalAlpha = k > 0.88 ? 1 - (k - 0.88) / 0.12 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.66)'; ctx.beginPath();
  ctx.moveTo(0, y - s * 1.0); ctx.lineTo(W, y - s * 1.25); ctx.lineTo(W, y + h2 - s * 0.25); ctx.lineTo(0, y + h2); ctx.fill();
  ctx.translate(x, y); ctx.rotate(-0.04);
  fitTxt(b.title, 0, -s * 0.3, s, W * 0.9, b.color, '#000');
  fitTxt(b.sub, 0, s * 0.55, s * 0.55, W * 0.9, '#fff', '#000');
  if (tw) { // twist intro card
    const is = s * 0.6;
    drawBlock(spr(tw.icon), -W * 0.42, s * 1.12 - is / 2, is);
    fitTxt(tw.text, is * 0.6, s * 1.12, s * 0.36, W * 0.72, '#ffe23d', '#000');
  }
  ctx.restore();
}
function drawPause() {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 40, 340), bh = Math.min(54, H * 0.065), gap = bh * 0.3, ph = bh * 4 + gap * 3 + 172;
  const px = (W - pw) / 2, py = (H - ph) / 2;
  panel(px, py, pw, ph, STAGES[g.stage].c1);
  wobblyWord('PAUSED', W / 2, py + 44, Math.min(44, pw / 6), T, 0, COLORS, pw * 0.9);
  fitTxt('Go grab a snack. The blocks will wait.', W / 2, py + 88, 15, pw * 0.9, '#ffe23d', null);
  const items = [['resume', 'RESUME', DEEP], ['restart', 'RESTART', TEAL], ['options', 'OPTIONS', AQUA], ['menu', 'MAIN MENU', OCEAN]];
  items.forEach(([id, l, col], i) => button(id, W / 2, py + 120 + i * (bh + gap) + bh / 2, pw * 0.8, bh, l, col));
  fitTxt(COPYRIGHT, W / 2, py + ph - 16, 11, pw * 0.9, 'rgba(255,255,255,0.75)', null);
}
function drawEntry() {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 30, 380), ph = Math.min(H - 40, 460), px = (W - pw) / 2, py = (H - ph) / 2;
  panel(px, py, pw, ph, '#1DE9B6');
  wobblyWord('NEW HIGH SCORE!', W / 2, py + 44, Math.min(34, pw / 10), T * 1.5, 0, COLORS, pw * 0.92);
  txt(money(g.score), W / 2, py + 98, Math.min(44, pw / 7), '#5dff9a', '#062a12', 'center', NFONT);
  drawBanked(W / 2, py + 128, false);
  txt('ENTER YOUR INITIALS', W / 2, py + 168, 15, '#fff', null);
  const sw = Math.min(64, pw / 4.6), cy = py + 262;
  for (let i = 0; i < 3; i++) {
    const x = W / 2 + (i - 1) * (sw + 14);
    button('up' + i, x, cy - sw * 1.0, sw, sw * 0.55, '', TEAL, { icon: 'up', r: 8 });
    rr(x - sw / 2, cy - sw * 0.6, sw, sw * 1.2, 10); ctx.fillStyle = i === entSel ? '#063a4a' : '#03202e'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = i === entSel ? '#ffe23d' : '#1DE9B6'; ctx.stroke();
    txt(String.fromCharCode(ent[i]), x, cy + 2, sw * 0.8, '#fff', '#000', 'center', NFONT);
    button('dn' + i, x, cy + sw * 1.0, sw, sw * 0.55, '', AQUA, { icon: 'down', r: 8 });
  }
  button('ok', W / 2, py + ph - 44, pw * 0.5, Math.min(54, H * 0.065), 'OK!', DEEP);
}
function drawOver() {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 30, 380), ph = Math.min(H - 40, 470), px = (W - pw) / 2, py = (H - ph) / 2, k = Math.min(1, overT / 0.35);
  const e = easeOutBack(k);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(e, e); ctx.translate(-W / 2, -H / 2);
  panel(px, py, pw, ph, '#ff4050');
  wobblyWord('GAME OVER', W / 2, py + 48, Math.min(46, pw / 7), T * 1.3, 0, ['#ff4050', '#ff8c1a', '#ffd91a'], pw * 0.9);
  fitTxt(overJoke, W / 2, py + 96, 16, pw * 0.9, '#fff', null);
  txt(money(g.score), W / 2, py + 150, Math.min(48, pw / 7), '#5dff9a', '#062a12', 'center', NFONT);
  txt('POPPED ' + g.popped + '   \u00b7   CHAIN x' + g.maxChain, W / 2, py + 196, 16, 'rgba(255,255,255,0.8)', null);
  if (rankNew) txt('#' + rankNew + ' ON THE BOARD!', W / 2, py + 226, 20, '#2bf0ff', '#000');
  ctx.restore();
  if (k >= 1) drawBanked(W / 2, py + 262, true);
  if (g.daily && DAILY.res) fitTxt('DAILY ' + g.daily + '  \u00b7  STREAK ' + DAILY.res.streak + '  \u00b7  BEST ' + money(DAILY.res.best), W / 2, py + 300, 14, '#ffd180', '#000', 'center');
  // buttons drawn unscaled so hit boxes match
  if (k >= 1) {
    const bh = Math.min(54, H * 0.065);
    button('again', W / 2, py + ph - bh * 2 - 22, pw * 0.7, bh, 'PLAY AGAIN', DEEP);
    button('menu', W / 2, py + ph - bh * 0.5 - 14, pw * 0.7, bh, 'MENU', OCEAN);
  }
  if (k >= 1 && !isFullEdition() && adSkip < 2) drawAdCard();
}
function drawWin() {
  ctx.fillStyle = 'rgba(10,0,6,0.55)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 30, 380), ph = Math.min(H - 40, 500), px = (W - pw) / 2, py = (H - ph) / 2, k = Math.min(1, overT / 0.45), e = easeOutBack(k);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(e, e); ctx.translate(-W / 2, -H / 2);
  panel(px, py, pw, ph, '#ffd23d');
  wobblyWord('YOU WIN!', W / 2, py + 50, Math.min(50, pw / 6), T * 1.3, 0, GOLD.concat(['#ffffff']), pw * 0.9);
  fitTxt('Count Blockula is toast. All seventeen stages!', W / 2, py + 98, 16, pw * 0.9, '#ffd0d8', null);
  for (let i = 0; i < 5; i++) { const bx = W / 2 + (i - 2) * 34, by = py + 128 + Math.sin(T * 4 + i) * 5; ctx.save(); ctx.translate(bx, by); batPath(ctx, 12, 0.5 + 0.5 * Math.sin(T * 16 + i)); ctx.fillStyle = '#2a0614'; ctx.fill(); ctx.restore(); }
  txt(money(g.score), W / 2, py + 172, Math.min(48, pw / 7), '#5dff9a', '#062a12', 'center', NFONT);
  if (SANDBOX) txt('TEST PLAY. NOT SAVED.', W / 2, py + 208, 14, '#ffd180', '#3a1a00', 'center', NFONT);
  else txt('INCLUDES ' + money(g.winBonus || WIN_BONUS) + ' VICTORY BONUS', W / 2, py + 208, 14, '#ffd23d', '#3a1a00', 'center', NFONT);
  txt('POPPED ' + g.popped + '   \u00b7   CHAIN x' + g.maxChain, W / 2, py + 232, 15, 'rgba(255,255,255,0.8)', null);
  if (rankNew) txt('#' + rankNew + ' ON THE BOARD!', W / 2, py + 260, 20, '#2bf0ff', '#000');
  ctx.restore();
  if (k >= 1) drawBanked(W / 2, py + 296, true);
  const ready = g.saved || !qualifies(g.score) ? overT > 1.2 : false;
  if (ready) {
    const bh = Math.min(54, H * 0.065);
    button('again', W / 2, py + ph - bh * 2 - 22, pw * 0.7, bh, 'PLAY AGAIN', DEEP);
    button('menu', W / 2, py + ph - bh * 0.5 - 14, pw * 0.7, bh, 'MENU', OCEAN);
  } else if (k >= 1) fitTxt('NEW HIGH SCORE INCOMING...', W / 2, py + ph - 40, 16, pw * 0.9, '#ffe23d', '#000');
}

// ---------------------------------------------------------------- store UI, quick power-up menu, power-ups
const GREY = ['#4a6572', '#2c3e50'], GOLD = ['#ffe066', '#ffb703', '#ff8a1f'];
function walletPill(x, y, align, h) {
  h = h || 30; const s = money(wallet.cash);
  ctx.font = font(h * 0.55, NFONT); const w = ctx.measureText(s).width + h * 1.5;
  const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  rr(x0, y - h / 2, w, h, h / 2); ctx.fillStyle = 'rgba(0,30,15,0.75)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#5dff9a'; ctx.stroke();
  ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.arc(x0 + h * 0.52, y, h * 0.32, 0, 7); ctx.fill(); ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.5; ctx.stroke();
  txt('$', x0 + h * 0.52, y + 1, h * 0.42, '#8a5a00', null, 'center', NFONT);
  txt(s, x0 + h * 0.98, y + 1, h * 0.55, '#5dff9a', '#062a12', 'left', NFONT);
  return { x: x0, w };
}
function puIcon(id, cx, cy, s) {
  if (id === 'bomb') { ctx.drawImage(sprites[9], cx - s / 2, cy - s / 2, s, s); return; }
  rr(cx - s / 2, cy - s / 2, s, s, s * 0.2); ctx.fillStyle = '#071a2e'; ctx.fill();
  for (let i = 0; i < 4; i++) drawBlock(i, cx - s * 0.42 + i * s * 0.21, cy + s * 0.12, s * 0.2);
  ctx.save(); ctx.shadowColor = '#ff2b6a'; ctx.shadowBlur = 10; ctx.fillStyle = '#ff4d7d'; ctx.fillRect(cx - s * 0.45, cy + s * 0.2, s * 0.9, 3);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + s * 0.1, cy - s * 0.38, 3, s * 0.75); ctx.restore();
}
function shopMsgDraw(x, y) {
  const m = shop.msg; if (!m) return;
  const a = Math.max(0, 1 - m.t / 1.4); ctx.globalAlpha = a;
  fitTxt(m.text, x, y - m.t * 12, m.good ? 16 : 20, W * 0.8, m.good ? '#5dff9a' : '#ff4d6a', '#200008');
  ctx.globalAlpha = 1;
}
function updateShop(dt) {
  if (shop.shake > 0) shop.shake = Math.max(0, shop.shake - dt * 1.6);
  if (shop.msg) { shop.msg.t += dt; if (shop.msg.t > 1.4) shop.msg = null; }
  if (g.bank) g.bank.t += dt;
}
function openStore() {
  state = 'store'; shop.tab = shop.tab || 0; shop.modal = null;
  const need = []; SHOP_BG.forEach((b) => { if (b.bg >= 0 && !shop.thumbs[b.bg] && need.indexOf(b.bg) < 0) need.push(b.bg); });
  shop.thumbQ = need;
}
// render one background thumbnail per frame by drawing it to the main canvas and copying a crop
function renderThumbs() {
  if (state !== 'store' || !shop.thumbQ.length) return;
  const bi = shop.thumbQ.shift(), tw = 150, th = 100, o = document.createElement('canvas');
  o.width = tw * DPR; o.height = th * DPR;
  const snap = document.createElement('canvas');
  snap.width = cv.width; snap.height = cv.height;
  const prev = ctx;
  ctx = snap.getContext('2d');
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  BGS[bi](T + 2);
  ctx = prev;
  const srcH = snap.width * th / tw, sy = Math.max(0, (snap.height - srcH) * ({ 7: 0.95, 8: 0.6 }[bi] || 0.55));
  o.getContext('2d').drawImage(snap, 0, sy, snap.width, Math.min(srcH, snap.height), 0, 0, o.width, o.height);
  shop.thumbs[bi] = o;
}
function drawStore() {
  const sx = shop.shake > 0 ? Math.sin(T * 70) * 9 * shop.shake : 0;
  const pw = Math.min(W - 12, 470), px = (W - pw) / 2 + sx, top = L.top + 2, bot = L.bot - 2;
  panel(px, top, pw, bot - top, '#00E5FF');
  const hh = Math.min(30, H * 0.045);
  wobblyWord('STORE', px + pw * 0.27, top + hh + 4, Math.min(30, pw / 10), T, 1, LOGO, pw * 0.45);
  walletPill(px + pw - 10, top + hh + 4, 'right', Math.min(30, H * 0.046));
  shopMsgDraw(px + pw * 0.72, top + hh * 2.6);
  const tabs = ['POWER-UPS', 'BACKGROUNDS', 'SKINS', 'MUSIC'], th = Math.min(38, H * 0.058), tw = (pw - 16) / 4, ty = top + hh * 2 + 18;
  tabs.forEach((n, i) => button('tab' + i, px + 8 + tw * i + tw / 2, ty + th / 2, tw - 5, th, n, i === shop.tab ? DEEP : ['rgba(0,229,255,0.28)', 'rgba(41,121,255,0.28)'], { fs: th * 0.36, glow: i === shop.tab, r: 10 }));
  const fh = Math.min(46, H * 0.066), c0 = ty + th + 10, c1 = bot - fh * 2 - 22;
  const ax = px + 10, aw = pw - 20, ah = c1 - c0;
  if (shop.tab === 0) {
    const ch = Math.min(130, ah / 2 - 8);
    PU.forEach((p, i) => {
      const y = c0 + i * (ch + 10);
      rr(ax, y, aw, ch, 14); ctx.fillStyle = 'rgba(0,10,30,0.55)'; ctx.fill(); ctx.strokeStyle = 'rgba(0,229,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
      const is = Math.min(ch * 0.62, aw * 0.24); puIcon(p.id, ax + 12 + is / 2, y + ch / 2, is);
      const tx = ax + 24 + is, tw2 = aw - is - 34;
      fitTxt(p.name, tx, y + ch * 0.2, Math.min(20, ch * 0.18), tw2, '#ffe23d', '#03243a', 'left');
      fitTxt(p.desc, tx, y + ch * 0.42, Math.min(14, ch * 0.12), tw2, '#e0fff7', null, 'left');
      const bw2 = Math.min(150, tw2), bh2 = Math.min(40, ch * 0.3);
      button('buy_' + p.id, tx + bw2 / 2, y + ch - bh2 / 2 - 8, bw2, bh2, 'BUY ' + money(p.price), canAfford(p.price) ? DEEP : GREY, { r: 10 });
      const ow = tw2 - bw2 - 10, oy = y + ch - bh2 / 2 - 8; if (ow > 30) { fitTxt('OWNED', tx + bw2 + 10 + ow / 2, oy - 8, 11, ow, '#7dffe0', null, 'center'); fitTxt('x' + wallet.inv[p.id], tx + bw2 + 10 + ow / 2, oy + 9, 18, ow, '#ffffff', '#03243a', 'center', NFONT); }
      else fitTxt('OWNED: ' + wallet.inv[p.id], ax + aw - 12, y + ch * 0.2, 13, aw * 0.3, '#7dffe0', null, 'right');
    });
    fitTxt('Use power-ups mid-game from the \u26a1 button.', W / 2, c0 + 2 * (ch + 10) + 12, 13, aw, 'rgba(255,255,255,0.75)', null);
  } else if (shop.tab === 1) {
    const cols = SHOP_BG.length > 12 ? 4 : 3, gap = 6, cw = (aw - gap * (cols - 1)) / cols, rows = Math.ceil(SHOP_BG.length / cols), chh = Math.min(150, (ah - gap * (rows - 1)) / rows);
    SHOP_BG.forEach((b, i) => {
      const x = ax + (i % cols) * (cw + gap), y = c0 + Math.floor(i / cols) * (chh + gap), owned = wallet.bgs.indexOf(b.id) >= 0, eq = wallet.bg === b.id;
      rr(x, y, cw, chh, 10); ctx.fillStyle = 'rgba(0,10,30,0.6)'; ctx.fill(); ctx.strokeStyle = eq ? '#ffe23d' : 'rgba(0,229,255,0.5)'; ctx.lineWidth = eq ? 3 : 1.5; ctx.stroke();
      const bh2 = Math.max(26, Math.min(30, chh * 0.22)), nh = Math.min(13, chh * 0.1), tH = chh - bh2 - nh - 16;
      const thumb = shop.thumbs[b.bg >= 0 ? b.bg : 0];
      ctx.save(); rr(x + 4, y + 4, cw - 8, tH, 7); ctx.clip();
      if (thumb) ctx.drawImage(thumb, x + 4, y + 4, cw - 8, tH); else { ctx.fillStyle = '#0a2a3a'; ctx.fillRect(x + 4, y + 4, cw - 8, tH); }
      if (b.id === 'auto') { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 4, y + 4, cw - 8, tH); fitTxt('AUTO', x + cw / 2, y + 4 + tH / 2, tH * 0.3, cw * 0.8, '#fff', '#03243a'); fitTxt('per stage', x + cw / 2, y + 4 + tH * 0.75, tH * 0.15, cw * 0.8, '#7dffe0', null); }
      if (b.ex) { ctx.fillStyle = '#ffb703'; ctx.fillRect(x + 4, y + 4, cw - 8, Math.max(11, tH * 0.16)); fitTxt('EXCLUSIVE', x + cw / 2, y + 4 + Math.max(11, tH * 0.16) / 2 + 0.5, Math.max(8, tH * 0.12), cw * 0.8, '#3a1500', null); }
      ctx.restore();
      fitTxt(b.name, x + cw / 2, y + 8 + tH + nh * 0.6, nh, cw - 8, '#fff', null);
      const lab = eq ? 'EQUIPPED' : owned ? 'EQUIP' : money(b.price);
      button('bg_' + b.id, x + cw / 2, y + chh - bh2 / 2 - 5, cw - 12, bh2, lab, eq ? GOLD : owned ? TEAL : canAfford(b.price) ? DEEP : GREY, { r: 8, fs: bh2 * 0.42, glow: false });
    });
  } else if (shop.tab === 2) {
    const rh = Math.min(76, (ah - 4 * 6) / SHOP_SKIN.length);
    SHOP_SKIN.forEach((sk, i) => {
      const y = c0 + i * (rh + 6), owned = wallet.skins.indexOf(sk.id) >= 0, eq = wallet.skin === sk.id;
      rr(ax, y, aw, rh, 12); ctx.fillStyle = 'rgba(0,10,30,0.6)'; ctx.fill(); ctx.strokeStyle = eq ? '#ffe23d' : 'rgba(0,229,255,0.5)'; ctx.lineWidth = eq ? 3 : 1.5; ctx.stroke();
      const bs = Math.min(rh * 0.42, aw * 0.075), set = skinSet(sk.id, Math.round(bs * DPR));
      for (let k = 0; k < 5; k++) ctx.drawImage(set[k], ax + 10 + k * (bs + 3), y + rh * 0.52, bs, bs);
      fitTxt(sk.name, ax + 10, y + rh * 0.27, Math.min(17, rh * 0.26), aw * 0.5, '#ffe23d', '#03243a', 'left');
      const bw2 = Math.min(130, aw * 0.36), bh2 = Math.min(38, rh * 0.5);
      button('skin_' + sk.id, ax + aw - bw2 / 2 - 10, y + rh / 2, bw2, bh2, eq ? 'EQUIPPED' : owned ? 'EQUIP' : money(sk.price), eq ? GOLD : owned ? TEAL : canAfford(sk.price) ? DEEP : GREY, { r: 10, fs: bh2 * 0.4 });
    });
  } else {
    const full = wallet.edition === 'full', rh = Math.min(72, (ah - 64) / GENRES.length);
    fitTxt(full ? 'Rock and techno replace the title, menu and stages.' : 'Music shop requires the full version. Vaporwave stays free.', ax + aw / 2, c0 + 6, 12, aw - 8, '#9fe8ff', null);
    fitTxt('Rock: aceinet, lennartgreen, BaDoink, Seth (CC0); ValentinSosnitskiy (CC BY). Sunny\'s fight: Valentin guitar, bass and drums.', ax + aw / 2, c0 + 18, 11, aw - 8, '#d8c8ff', null);
    fitTxt('Techno: Kevin MacLeod (incompetech.com), CC BY.', ax + aw / 2, c0 + 30, 11, aw - 8, '#d8c8ff', null);
    GENRES.forEach((g0, i) => {
      const y = c0 + 44 + i * (rh + 4), owned = wallet.tunes.indexOf(g0.id) >= 0, eq = tuneId() === g0.id, locked = !owned && g0.price > 0 && !full;
      rr(ax, y, aw, rh, 12); ctx.fillStyle = 'rgba(0,10,30,0.6)'; ctx.fill(); ctx.strokeStyle = eq ? '#ffe23d' : 'rgba(0,229,255,0.5)'; ctx.lineWidth = eq ? 3 : 1.5; ctx.stroke();
      fitTxt(g0.name, ax + 12, y + rh * 0.32, Math.min(16, rh * 0.28), aw * 0.48, '#ffe23d', '#03243a', 'left');
      fitTxt(locked ? 'REQUIRES FULL VERSION' : g0.blurb, ax + 12, y + rh * 0.68, Math.min(12, rh * 0.2), aw * 0.5, locked ? '#ffb3b3' : '#e0fff7', null, 'left');
      const bw2 = Math.min(128, aw * 0.34), bh2 = Math.min(36, rh * 0.55);
      const lab = eq ? 'PLAYING' : owned ? 'PLAY' : locked ? 'LOCKED' : money(g0.price);
      button('tune_' + g0.id, ax + aw - bw2 / 2 - 10, y + rh / 2, bw2, bh2, lab, eq ? GOLD : locked ? GREY : owned || canAfford(g0.price) ? TEAL : GREY, { r: 10, fs: bh2 * 0.38, glow: false });
    });
  }
  button('upgrade', W / 2, c1 + 10 + fh / 2, pw * 0.8, fh * 0.9, isFullEdition() ? 'FULL EDITION \u2713' : 'UPGRADE TO FULL', isFullEdition() ? GREY : GOLD, { fs: fh * 0.36 });
  button('back', W / 2, bot - fh / 2 - 8, pw * 0.55, fh, 'BACK', OCEAN);
  if (shop.modal) drawModal();
}
function drawModal() {
  UI.length = 0; // only the modal is clickable
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 40, 340), ph = 250, px = (W - pw) / 2, py = (H - ph) / 2;
  panel(px, py, pw, ph, '#ffb703');
  wobblyWord('COMING SOON!', W / 2, py + 40, Math.min(28, pw / 10), T, 2, GOLD, pw * 0.9);
  const lines = ['The FULL edition is on its way:', 'no ads + a one-time $1,000 bonus.', 'No real purchases yet. Keep earning!'];
  lines.forEach((l, i) => fitTxt(l, W / 2, py + 92 + i * 28, 15, pw * 0.9, i === 2 ? '#7dffe0' : '#fff', null));
  button('modalOk', W / 2, py + ph - 40, pw * 0.5, 46, 'OK', DEEP);
}
const SKINSETS = {};
function skinSet(id, s) { const k = id + ':' + s; return SKINSETS[k] || (SKINSETS[k] = makeSpriteSet(id, s)); }
// ---- mid-game quick power-up menu (pauses the game)
let pmenu = false;
function openPU() { if (state !== 'play' || paused) return; setPaused(true); pmenu = true; }
function closePU() { pmenu = false; setPaused(false); }
function drawPUMenu() {
  const sx = shop.shake > 0 ? Math.sin(T * 70) * 9 * shop.shake : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 24, 360), rh = Math.min(96, H * 0.14), ph = rh * 2 + 210, px = (W - pw) / 2 + sx, py = (H - ph) / 2;
  panel(px, py, pw, ph, '#00E5FF');
  wobblyWord('POWER-UPS', W / 2 + sx, py + 34, Math.min(30, pw / 9), T, 0, LOGO, pw * 0.8);
  walletPill(W / 2 + sx, py + 72, 'center', 28);
  shopMsgDraw(W / 2 + sx, py + 100);
  PU.forEach((p, i) => {
    const y = py + 110 + i * (rh + 8), n = wallet.inv[p.id];
    rr(px + 10, y, pw - 20, rh, 12); ctx.fillStyle = 'rgba(0,10,30,0.6)'; ctx.fill(); ctx.strokeStyle = 'rgba(0,229,255,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    const is = rh * 0.62; puIcon(p.id, px + 18 + is / 2, y + rh / 2, is);
    const tx = px + 28 + is, tw2 = pw - is - 48;
    fitTxt(p.name + '  x' + n, tx, y + rh * 0.24, Math.min(17, rh * 0.2), tw2, '#ffe23d', '#03243a', 'left');
    const bw2 = (tw2 - 6) / 2, bh2 = Math.min(38, rh * 0.42);
    button('use_' + p.id, tx + bw2 / 2, y + rh * 0.66, bw2, bh2, 'USE', n > 0 ? TEAL : GREY, { r: 9, fs: bh2 * 0.42 });
    button('pbuy_' + p.id, tx + bw2 * 1.5 + 6, y + rh * 0.66, bw2, bh2, money(p.price), canAfford(p.price) ? DEEP : GREY, { r: 9, fs: bh2 * 0.4 });
  });
  button('puClose', W / 2, py + ph - 34, pw * 0.6, 46, 'RESUME', OCEAN);
}
function usePU(id) {
  if (wallet.inv[id] <= 0) { shop.msg = { t: 0, text: 'None owned. Buy one!' }; shop.shake = 0.3; return false; }
  if (id === 'bomb' && g.queue[0] && g.queue[0].t === 7) { shop.msg = { t: 0, text: 'Bomb already loaded!' }; return false; }
  if (id === 'wipe' && g.wipe) { shop.msg = { t: 0, text: 'Laser busy!' }; return false; }
  wallet.inv[id]--; saveWallet(); closePU();
  const c = L.cell;
  if (id === 'wipe') { g.wipe = { t: 0 }; g.stats.wipes++; if (aok()) { tone(300, 0.5, 'sawtooth', 0.12, { to: 2400, lp: 4000 }); noise(0.5, 0.15, 'highpass', 3000); } }
  else { g.queue.unshift({ t: 7, cols: [BOMB] }); g.queue.length = 3; floatText('BOMB LOADED!', L.bx + c * 5, L.by + c * 6, '#ffb03d', c * 0.8, 1.6); sfx.blip(); }
  return true;
}
function applyWipe() {
  const y = ROWS - 1, c = L.cell; let n = 0;
  for (let x = 0; x < COLS; x++) {
    const v = g.board[y][x]; if (!v) continue; n++;
    const [px, py] = cellXY(x, y);
    for (let i = 0; i < 6; i++) part(px + c / 2, py + c / 2, rand(-160, 160), rand(-380, -60), rand(0.4, 0.8), rand(3, 6), cellColor(v), 700, 0);
    g.board[y][x] = 0;
  }
  g.wipe = null; shake(0.25, 6); flashA = Math.max(flashA, 0.2);
  floatText('ROW WIPED!', L.bx + c * 5, L.by + c * (VIS - 2), '#ff4d7d', c * 0.85);
  if (aok()) noise(0.35, 0.3, 'lowpass', 1200);
  if (n && !g.res) startResolve();
}
function explodeBomb(bx, by) {
  const c = L.cell; let n = 0;
  for (let y = by - 1; y <= by + 1; y++) for (let x = bx - 1; x <= bx + 1; x++) {
    if (y < 0 || y >= ROWS || x < 0 || x >= COLS) continue;
    const v = g.board[y][x]; if (!v) continue; n++; g.board[y][x] = 0;
    const [px, py] = cellXY(x, y);
    for (let i = 0; i < 5; i++) part(px + c / 2, py + c / 2, rand(-260, 260), rand(-420, 60), rand(0.4, 0.9), rand(3, 7), cellColor(v), 650, 0);
  }
  const [cx, cy] = cellXY(bx, by), ex = cx + c / 2, ey = cy + c / 2;
  for (let i = 0; i < 70; i++) { const a = rand(0, 6.28), v = rand(80, 520); part(ex, ey, Math.cos(a) * v, Math.sin(a) * v, rand(0.3, 0.9), rand(4, 10), ['#ffe23d', '#ff8a1f', '#ff4050', '#ffffff', '#3a3a3a'][i % 5], i % 5 === 4 ? -60 : 200, i % 3 === 0 ? 1 : 0); }
  ring(ex, ey, c * 3.2, 0, '#ff8a1f'); ring(ex, ey, c * 1.8, 0, '#ffe23d');
  shake(0.45, 13); flashA = Math.max(flashA, 0.4);
  const pts = n * 10 * g.level; if (pts) { addScore(pts); floatText('BOOM! +' + money(pts), clampX(ex), ey, '#ffd23d', c * 0.9); } else floatText('BOOM!', clampX(ex), ey, '#ff8a1f', c * 0.9);
  g.stats.booms++; g.boomAt = g.time;
  if (aok()) { tone(110, 0.7, 'sine', 0.6, { to: 28 }); noise(0.9, 0.55, 'lowpass', 900); noise(0.25, 0.3, 'bandpass', 2500); tone(55, 0.6, 'sawtooth', 0.15, { lp: 300, to: 30 }); }
  startResolve();
}
function drawWipe() {
  if (!g.wipe) return;
  const c = L.cell, k = Math.min(1, g.wipe.t / 0.5), y = L.by + (VIS - 1) * c, x = L.bx + k * c * COLS;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,60,120,0.35)'; ctx.fillRect(L.bx, y, x - L.bx, c);
  ctx.shadowColor = '#ff2b6a'; ctx.shadowBlur = 18; ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - c * 0.6, 4, c * 2.2);
  ctx.fillStyle = 'rgba(255,77,125,0.8)'; ctx.fillRect(x - 6, y - c * 0.6, 12, c * 2.2);
  ctx.restore();
}
// ---- dev toggle: tap the logo 5 times within 3 s to switch FREE / FULL (or use ?edition=full / ?edition=free)
let logoTaps = [], logoBox = { y0: 0, y1: 0 };
function logoTap(y) {
  if (!DEV_HOST) return; // v27: dev hosts only
  if (y < logoBox.y0 || y > logoBox.y1) return;
  const now = performance.now(); logoTaps = logoTaps.filter((t) => now - t < 3000); logoTaps.push(now);
  if (logoTaps.length >= 5) {
    logoTaps = [];
    const granted = setEdition(isFullEdition() ? 'free' : 'full');
    floatText('DEV: ' + (isFullEdition() ? 'FULL' : 'FREE') + ' EDITION', W / 2, logoBox.y1 + 10, '#ffe23d', 22, 1.6);
    if (granted) { floatText('+' + money(START_CASH.full), W / 2, logoBox.y1 + 40, '#5dff9a', 26, 1.8); coinBurst(W / 2, logoBox.y1, 30); sfx.chaching(); } else sfx.blip();
  }
}
function editionBadge(x, y) {
  const full = isFullEdition(), w = 46, h = 20;
  rr(x, y - h / 2, w, h, 6); ctx.fillStyle = full ? '#ffb703' : 'rgba(255,255,255,0.18)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = full ? '#fff3c4' : 'rgba(255,255,255,0.5)'; ctx.stroke();
  txt(full ? (PREVIEW_FULL && wallet.edition !== 'full' ? 'PREVIEW' : 'FULL') : 'FREE', x + w / 2, y + 1, PREVIEW_FULL && wallet.edition !== 'full' ? 9 : 12, full ? '#3a1500' : '#ffffff', null, 'center', NFONT);
}
function drawBanked(cx, y, big) {
  const b = g.bank; if (!b) return;
  const k = Math.min(1, b.t / 1.2), shown = Math.floor(b.from + (b.amt) * (1 - Math.pow(1 - k, 3)));
  if (b.t > 0.05 && !b.burst && b.amt > 0) { b.burst = 1; coinBurst(cx, y, 22); sfx.chaching(); }
  const pulse = 1 + 0.06 * Math.sin(T * 8);
  ctx.save(); ctx.translate(cx, y); ctx.scale(pulse, pulse);
  txt('BANKED +' + money(b.amt), 0, 0, big ? 22 : 16, '#ffd23d', '#3a1a00', 'center', NFONT); ctx.restore();
  txt('WALLET ' + money(shown), cx, y + (big ? 26 : 20), big ? 15 : 13, '#5dff9a', '#062a12', 'center', NFONT);
}
// ---------------------------------------------------------------- options menu (title + pause)
const opt = { open: false, from: null, confirm: false, drag: null, sl: {}, prevT: 0, lastPrev: 0, msg: null };
function openOptions(from) { opt.open = true; opt.from = from; opt.confirm = false; opt.drag = null; }
function closeOptions() { opt.open = false; opt.confirm = false; opt.drag = null; saveSettings(); }
const SLIDERS = [['sl_vMusic', 'vMusic', 'MUSIC'], ['sl_vSfx', 'vSfx', 'BLOCKS / SFX'], ['sl_vVox', 'vVox', 'VOICES'], ['sl_vAmb', 'vAmb', 'AMBIENT']];
function setSlider(id, x) {
  const g0 = opt.sl[id]; if (!g0) return; const key = SLIDERS.find((s) => s[0] === id)[1];
  const v = Math.round(Math.max(0, Math.min(1, (x - g0.x0) / (g0.x1 - g0.x0))) * 20) * 5; // 5% steps
  if (v === settings[key]) return; settings[key] = v; applyVolumes(); sliderPreview(key, false);
}
function sliderPreview(key, release) { // live preview of the bus being adjusted
  const now = performance.now(); if (!release && now - opt.lastPrev < 160) return; opt.lastPrev = now;
  if (key === 'vSfx') { if (release) sfx.pop(1, 4); else sfx.blip(); }
  else if (key === 'vVox') { if (release && aok()) { voxWarm('surfer'); voxPlay('surfer', 'laugh'); } }
  else if (key === 'vAmb') { AMB.preview = now + 4000; if (release && AMB.L) { const k = AMB.L.kind, d = AMB_DEF[k]; if (d.drip) ambEv(k, 'drip', W / 2); } }
}
function optToggle(id) {
  if (id === 'o_hap') { if (!CAN_VIB) { opt.msg = { t: 2.5, text: 'Vibration is not supported in this browser (iPhone Safari)' }; return; } settings.hap = ((settings.hap | 0) + 1) % 4; vib(40); }
  else if (id === 'o_rm') { settings.rm = !settings.rm; if (settings.rm) { TRAILS.length = 0; shakeT = 0; } }
  else if (id === 'o_tut') { closeOptions(); startTutorial(); }
  else if (id === 'o_restore') { IAP.restore().then((ok) => { opt.msg = { t: 3, text: ok ? 'FULL edition restored!' : wallet.edition === 'full' ? 'FULL edition already active' : 'No purchases found (web: buy in the app)' }; }); }
  else if (id === 'o_vib') { if (!CAN_VIB) { opt.msg = { t: 2.5, text: 'Vibration is not supported in this browser (iPhone Safari)' }; return; } settings.vibrate = !settings.vibrate; vib(30); }
  else if (id === 'o_shake') { settings.shake = (settings.shake + 2) % 3; shake(0.25, 8); }
  else if (id === 'o_fx') settings.fx = settings.fx === 'full' ? 'low' : 'full';
  else if (id === 'o_ghost') settings.ghost = !settings.ghost;
  else if (id === 'o_cb') { settings.cb = !settings.cb; buildSprites(); }
  else if (id === 'o_hand') settings.hand = settings.hand === 'right' ? 'left' : 'right';
  else if (id === 'o_btns') { settings.buttons = !settings.buttons; layout(); }
  else if (id === 'o_fps') settings.fps = !settings.fps;
  saveSettings();
}
function resetProgress() {
  if (SANDBOX) { opt.msg = { t: 2.8, text: 'Test link. Real progress stays put.' }; return; }
  scores = []; store.set('bb_scores_v2', scores);
  const ed = wallet.edition, gr = wallet.grants; store.set('bb_wallet', {}); wallet = loadWallet(); wallet.edition = ed; wallet.grants = gr; if (ed === 'full' && gr.full) wallet.cash = START_CASH.full; saveWallet();
  buildSprites(); reach = 0; store.set('bb_reach', 0); opt.msg = { t: 2.5, text: 'Progress reset. Fresh start!' };
}
const OFFC = ['#4a6572', '#2c3e50'], DANGER = ['#ff6b6b', '#ff4050', '#c2185b'];
function drawOptions() {
  UI.length = 0; // modal: only the options are clickable
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 16, 420), ph = Math.min(L.bot - L.top - 4, 640), px = (W - pw) / 2, py = L.top + (L.bot - L.top - ph) / 2;
  panel(px, py, pw, ph, '#00E5FF');
  const head = Math.min(52, ph * 0.09);
  wobblyWord('OPTIONS', W / 2, py + head * 0.62, Math.min(34, pw / 8, head * 0.75), T, 2, COLORS, pw * 0.8);
  const foot = 22, rows = 12, rowH = Math.min(60, (ph - head - foot - 8) / rows), bh = Math.min(50, rowH * 0.84), pad = Math.max(10, pw * 0.04);
  let y = py + head + rowH / 2;
  // volume sliders
  for (const [id, key, label] of SLIDERS) {
    const lx = px + pad, x0 = px + pw * 0.36, x1 = px + pw - pad - pw * 0.15, v = settings[key], kx = x0 + (x1 - x0) * v / 100, kr = Math.min(15, rowH * 0.3);
    fitTxt(label, lx, y, Math.min(17, rowH * 0.32), pw * 0.32 - pad, '#E0FFF7', '#03243a', 'left');
    rr(x0, y - 6, x1 - x0, 12, 6); ctx.fillStyle = '#03202e'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1DE9B6'; ctx.stroke();
    if (v > 0) { const gr = ctx.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#2979FF'); gr.addColorStop(0.5, '#00E5FF'); gr.addColorStop(1, '#1DE9B6'); rr(x0, y - 6, Math.max(12, kx - x0), 12, 6); ctx.fillStyle = gr; ctx.fill(); }
    ctx.beginPath(); ctx.arc(kx, y, kr * (opt.drag && opt.drag.id === id ? 1.2 : 1), 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#03243a'; ctx.stroke();
    ctx.beginPath(); ctx.arc(kx, y, kr * 0.45, 0, 7); ctx.fillStyle = v > 0 ? '#1DE9B6' : '#ff4050'; ctx.fill();
    txt(v > 0 ? v + '%' : 'OFF', px + pw - pad, y + 1, Math.min(16, rowH * 0.3), v > 0 ? '#7dffe0' : '#ffb3b3', '#03243a', 'right', NFONT);
    opt.sl[id] = { x0, x1 }; UI.push({ id, x: x0 - kr - 6, y: y - rowH / 2, w: x1 - x0 + 2 * kr + 12, h: rowH });
    y += rowH;
  }
  // toggles (2 columns)
  const cw = (pw - pad * 3) / 2, c1 = px + pad + cw / 2, c2 = px + pw - pad - cw / 2, on = (b) => (b ? OCEAN : OFFC);
  const items = [
    ['o_hap', CAN_VIB ? 'HAPTICS: ' + ['OFF', 'LOW', 'MED', 'HIGH'][settings.hap | 0] : 'HAPTICS: N/A', CAN_VIB && settings.hap ? OCEAN : OFFC],
    ['o_rm', 'REDUCE MOTION: ' + (settings.rm ? 'ON' : 'OFF'), settings.rm ? DEEP : OFFC],
    ['o_shake', 'SHAKE: ' + ['OFF', 'LOW', 'FULL'][settings.shake], settings.shake ? TEAL : OFFC],
    ['o_fx', 'PARTICLES: ' + (autoLow && settings.fx === 'full' ? 'AUTO LOW' : settings.fx.toUpperCase()), settings.fx === 'full' ? AQUA : TEAL],
    ['o_ghost', 'GHOST: ' + (settings.ghost ? 'ON' : 'OFF'), on(settings.ghost)],
    ['o_cb', 'COLORBLIND: ' + (settings.cb ? 'ON' : 'OFF'), settings.cb ? DEEP : OFFC],
    ['o_tut', 'REPLAY TUTORIAL', AQUA], ['o_restore', 'RESTORE PURCHASES', TEAL],
    ['o_hand', settings.hand === 'right' ? 'RIGHT-HANDED' : 'LEFT-HANDED', AQUA],
    ['o_btns', 'BUTTONS: ' + (settings.buttons ? 'ON' : 'OFF'), on(settings.buttons)],
    ['o_fps', 'SHOW FPS: ' + (settings.fps ? 'ON' : 'OFF'), settings.fps ? TEAL : OFFC],
  ];
  items.forEach(([id, label, col], i) => { const cy = y + Math.floor(i / 2) * rowH; button(id, i % 2 ? c2 : c1, cy, cw, bh, label, col, { fs: Math.min(17, bh * 0.36) }); });
  y += rowH * Math.ceil(items.length / 2);
  button('o_reset', c1, y, cw, bh, 'RESET PROGRESS', DANGER, { fs: Math.min(17, bh * 0.36) });
  button('o_done', c2, y, cw, bh, 'DONE', DEEP);
  if (!CAN_VIB) fitTxt('iPhone Safari has no vibration', W / 2, y + bh / 2 + 9, 10, pw * 0.9, 'rgba(255,255,255,0.55)', null);
  fitTxt(COPYRIGHT, W / 2, py + ph - 11, 11, pw * 0.92, 'rgba(255,255,255,0.75)', null);
  if (opt.msg) { opt.msg.t -= 1 / 60; if (opt.msg.t <= 0) opt.msg = null; else { const my = py + head + rowH * 3; rr(px + 12, my - 18, pw - 24, 36, 12); ctx.fillStyle = 'rgba(3,36,58,0.95)'; ctx.fill(); ctx.strokeStyle = '#ffe23d'; ctx.lineWidth = 2; ctx.stroke(); fitTxt(opt.msg.text, W / 2, my, 14, pw - 40, '#ffe23d', null); } }
  if (opt.confirm) {
    UI.length = 0; ctx.fillStyle = 'rgba(0,0,0,0.72)'; rr(px, py, pw, ph, 18); ctx.fill();
    wobblyWord('RESET EVERYTHING?', W / 2, py + ph * 0.36, Math.min(32, pw / 10), T * 1.6, 0, ['#ff4050', '#ffe23d'], pw * 0.9);
    fitTxt('Deletes cash, store items and best scores.', W / 2, py + ph * 0.36 + 40, 15, pw * 0.9, '#fff', null);
    fitTxt('Your options stay. This cannot be undone.', W / 2, py + ph * 0.36 + 62, 13, pw * 0.9, '#ffb3b3', null);
    button('o_resetYes', W / 2 - pw * 0.23, py + ph * 0.62, pw * 0.4, Math.max(48, bh), 'YES, RESET', DANGER);
    button('o_resetNo', W / 2 + pw * 0.23, py + ph * 0.62, pw * 0.4, Math.max(48, bh), 'NO, KEEP IT', TEAL);
  }
}
function optPress(b, x) { // returns true when handled
  const id = b.id;
  if (id.startsWith('sl_')) { opt.drag = { id }; setSlider(id, x); return true; }
  if (!id.startsWith('o_')) return false;
  pressAnim[id] = 0;
  if (id === 'o_done') { sfx.blip(); closeOptions(); return true; }
  if (id === 'o_reset') { sfx.danger(); opt.confirm = true; return true; }
  if (id === 'o_resetNo') { sfx.blip(); opt.confirm = false; return true; }
  if (id === 'o_resetYes') { opt.confirm = false; resetProgress(); sfx.punch(); return true; }
  optToggle(id); sfx.blip(); return true;
}
// colorblind mode: a distinct white symbol on each of the 5 colors (circle, triangle, cross, diamond, star)
function cbSymbols(set, s) {
  for (let i = 0; i < 5; i++) { const o = document.createElement('canvas'); o.width = o.height = s; const x = o.getContext('2d'); x.drawImage(set[i], 0, 0, s, s);
    const m = s / 2, r = s * 0.24; x.translate(m, m); x.beginPath();
    if (i === 0) x.arc(0, 0, r, 0, 7);
    else if (i === 1) { x.moveTo(0, -r * 1.1); x.lineTo(r * 1.05, r * 0.8); x.lineTo(-r * 1.05, r * 0.8); x.closePath(); }
    else if (i === 2) { const w = r * 0.38; x.moveTo(-r, -r + w); x.lineTo(-r + w, -r); x.lineTo(0, -w); x.lineTo(r - w, -r); x.lineTo(r, -r + w); x.lineTo(w, 0); x.lineTo(r, r - w); x.lineTo(r - w, r); x.lineTo(0, w); x.lineTo(-r + w, r); x.lineTo(-r, r - w); x.lineTo(-w, 0); x.closePath(); }
    else if (i === 3) { x.moveTo(0, -r * 1.15); x.lineTo(r * 1.15, 0); x.lineTo(0, r * 1.15); x.lineTo(-r * 1.15, 0); x.closePath(); }
    else { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? r * 0.5 : r * 1.15; x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } x.closePath(); }
    x.fillStyle = 'rgba(255,255,255,0.92)'; x.fill(); x.lineWidth = Math.max(1, s * 0.06); x.strokeStyle = 'rgba(0,0,0,0.65)'; x.stroke(); set[i] = o; }
  return set;
}
let fpsS = 60, fpsLast = 0;
function drawFPS() { if (!settings.fps) return; txt(Math.round(fpsS) + ' FPS', L.left + 2, L.top + 8, 11, fpsS >= 55 ? '#7dffb0' : '#ffd180', '#03243a', 'left', NFONT); }
// ---------------------------------------------------------------- main loop
let last = performance.now();
function syncMusic() {
  const want = A.ctx && settings.sound && settings.vMusic > 0 && (state === 'title' || state === 'scores' || state === 'howto' || state === 'stages' || state === 'store' || state === 'stats' || (state === 'start' && fileTune()) || (state === 'play' && (!paused || opt.open)));
  if (want && !M.timer) musicStart(); else if (!want && M.timer) musicStop();
  if (state !== 'play') M.stage = 0;
  syncTrack(); updatePending(); try { ambSync(); } catch (e) { /* ambience is optional */ }
}
let TS = 1, slowT = 0, ftE = 16; // test hook: game-speed multiplier; v28 slow-mo timer; frame-time average for auto low detail
// v27: a phone held sideways gets a 'rotate to portrait' screen and the game pauses (the board is unplayable that small)
const IS_TOUCH = (() => { try { return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } })();

// ================================================================ v28: tutorial, daily challenge, achievements + stats, ad card
let FORCE_TUT = false; try { FORCE_TUT = new URLSearchParams(location.search).get('tut') === '1'; } catch (e) { /* ignore */ }
const B_ = 1, Y_ = 2, P_ = 3, G_ = 4; // board color ids (blue, yellow, pink, green)
const TUT = [ // 4 guided drops: what doesn't pay, then a horizontal, vertical and diagonal 4
  { title: 'PAIRS & 3s DON\'T PAY', text: 'Only 4+ of one color in a straight line pop. Drop this anywhere.', piece: { t: 1, cols: [Y_, P_, Y_, P_] }, pre: [[0, 21, B_], [1, 21, B_], [2, 21, B_]] },
  { title: '4 ACROSS = POP!', text: '4 in a row, side by side, pops and pays. Drop it!', piece: { t: 0, cols: [P_, P_, P_, P_] }, pre: [] },
  { title: '4 DOWN = POP!', text: 'Straight up-and-down lines count too.', piece: { t: 0, r: 1, cols: [Y_, Y_, Y_, Y_] }, pre: [] },
  { title: 'DIAGONALS COUNT!', text: 'Complete the green slant: just HARD DROP (swipe down).', lock: true, piece: { t: 1, x: 6, cols: [Y_, Y_, G_, Y_] },
    pre: [[3, 21, G_], [4, 21, B_], [4, 20, G_], [5, 21, B_], [5, 20, P_], [5, 19, G_], [6, 21, P_], [6, 20, B_], [6, 19, P_]] },
];
function startTutorial() { newGame(); state = 'play'; paused = false; adSkip = 2; g.tut = { step: 0, t: 0 }; banner = null; tutSetup(); }
function tutSetup() { const st = TUT[g.tut.step]; for (const r of g.board) r.fill(0); for (const [x, y, v] of st.pre) g.board[y][x] = v; g.tut.lock = !!st.lock; g.tut.t = 0; tutSpawn(); }
function tutSpawn() { const q = TUT[g.tut.step].piece; g.piece = { t: q.t, cols: q.cols.slice(), r: q.r || 0, x: q.x != null ? q.x : 3, y: 1 }; g.grav = 0; g.lock = 0; g.resets = 0; g.lowY = 1; }
function tutNext() { g.tut.step++; if (g.tut.step >= TUT.length) { tutDone(false); return; } sfx.level(); tutSetup(); }
function tutDone(skipped) { store.set('bb_tut', 1); newGame(); state = 'play'; paused = false; showBanner(skipped ? 'LET\'S GO!' : 'YOU\'RE READY!', 'LINE UP 4+ ACROSS, DOWN OR DIAGONAL', '#7dffb0'); }
function drawTut() {
  const st = TUT[g.tut.step], c = L.cell, pw = Math.min(c * COLS - 8, 380), ph = c * 3.2, px = L.bx + (c * COLS - pw) / 2, py = L.by + c * 0.4; g.tut.t += 1 / 60;
  rr(px, py, pw, ph, 12); ctx.fillStyle = 'rgba(3,30,52,0.92)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffe23d'; ctx.stroke();
  fitTxt('TUTORIAL ' + (g.tut.step + 1) + '/' + TUT.length + ': ' + st.title, px + pw / 2, py + ph * 0.24, Math.min(18, c * 0.62), pw - 16, '#ffe23d', '#000');
  fitTxt(st.text, px + pw / 2, py + ph * 0.5, Math.min(13, c * 0.45), pw - 16, '#ffffff', null);
  button('tutSkip', px + pw - 38, py + ph * 0.79, 64, Math.max(24, ph * 0.26), 'SKIP', OFFC, { fs: 12, r: 8 });
  if (st.lock) { let gx = L.bx + 6 * c + c / 2, gy = L.by + (18 - HID) * c + c / 2; const wob = boardWobbleAt(gx, gy); gx += wob[0]; gy += wob[1]; const a = 0.5 + 0.5 * Math.sin(T * 8); ctx.strokeStyle = 'rgba(125,255,176,' + a + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(gx, gy, c * 0.5, 0, 7); ctx.stroke(); }
}
// ---- daily challenge: same pieces for everyone each day (seeded), one streak counter
const dayKey = (d) => { const x = d || new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const DAILY = Object.assign({ last: null, streak: 0, bestStreak: 0, best: {}, res: null }, store.get('bb_daily', {})); DAILY.res = null;
const dailyDone = () => DAILY.last === dayKey();
function startDaily() { const k = dayKey(); let h = 2166136261; for (const ch of 'BB' + k) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); g.daily = k; g.rng = mulberry(h); g.bag = []; g.queue = []; for (let i = 0; i < 3; i++) g.queue.push(makePiece(fromBag())); spawn(); showBanner('DAILY CHALLENGE', k + '  \u00b7  STREAK ' + DAILY.streak, '#ff9e40'); }
function recordDaily() {
  const k = g.daily, y = new Date(); y.setDate(y.getDate() - 1);
  if (DAILY.last !== k) { DAILY.streak = DAILY.last === dayKey(y) ? DAILY.streak + 1 : 1; DAILY.last = k; ACH_S.dailies++; }
  DAILY.bestStreak = Math.max(DAILY.bestStreak, DAILY.streak); DAILY.best[k] = Math.max(DAILY.best[k] || 0, g.score);
  const ks = Object.keys(DAILY.best).sort(); while (ks.length > 30) delete DAILY.best[ks.shift()];
  DAILY.res = { streak: DAILY.streak, best: DAILY.best[k] }; store.set('bb_daily', Object.assign({}, DAILY, { res: null }));
}
// ---- achievements (cash rewards) + lifetime stats
const ACH = [
  ['first', 'FIRST POP', 'Pop your first line', 100, (q) => q.pops > 0], ['vert', 'STRAIGHT DOWN', 'Pop a vertical line', 150, (q) => q.v > 0],
  ['diag', 'SLANTED', 'Pop a diagonal line', 250, (q) => q.d > 0], ['cross', 'CROSSFIRE', 'Pop two crossing lines at once', 500, (q) => q.cross > 0],
  ['chain3', 'CHAIN x3', 'Reach a x3 chain', 400, (q) => q.bestChain >= 3], ['chain5', 'CHAIN x5', 'Reach a x5 chain', 1500, (q) => q.bestChain >= 5],
  ['mega', 'MEGA POP', 'Pop a line of 6+', 600, (q) => q.megas > 0], ['k1', 'BLOCK BUSTER', 'Pop 1,000 blocks in total', 1000, (q) => q.pops >= 1000],
  ['rich', 'HIGH ROLLER', 'Score $10,000 in one game', 800, (q) => q.best >= 10000], ['surfer', 'WIPEOUT', 'Beat Sunny the surfer', 1000, (q) => q.surfer],
  ['gator', 'SEE YA LATER', 'Beat the gator', 1500, (q) => q.gator], ['maw', 'REELED IN', 'Beat Maw the tentacle', 2000, (q) => q.maw], ['vamp', 'DAYBREAK', 'Defeat the vampire', 3000, (q) => q.vamp],
  ['daily3', 'REGULAR', 'Daily challenge 3 days in a row', 750, () => DAILY.bestStreak >= 3], ['games10', 'HOOKED', 'Play 10 games', 300, (q) => q.games >= 10],
];
const ACH_S = Object.assign({ games: 0, pops: 0, lines: 0, h: 0, v: 0, d: 0, cross: 0, bestChain: 0, megas: 0, best: 0, earned: 0, dailies: 0, surfer: false, gator: false, maw: false, vamp: false, got: {} }, store.get('bb_stats', {}));
reach = (() => { // v57 inserts a boss stage after each boss world. Old 0-12 reach maps onto the new 0-16 list once.
  let r = store.get('bb_reach', null);
  const map = [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 14, 16];
  if (store.get('bb_reach_v', 0) < 17) {
    if (typeof r !== 'number' || !isFinite(r)) r = ACH_S.vamp ? 16 : 0;
    else r = map[Math.max(0, Math.min(12, r | 0))];
    if (ACH_S.vamp) r = 16;
    if (!SANDBOX) { store.set('bb_reach', r); store.set('bb_reach_v', 17); }
  }
  return Math.max(0, Math.min(LAST_STAGE, r | 0));
})();
const ACHQ = [];
function achPop(pop, count, maxG) {
  if (g.tut || SANDBOX) return; ACH_S.pops += count; ACH_S.lines += pop.groups.length; if (pop.cross) ACH_S.cross++;
  for (const gr of pop.groups) { if (gr.dir === '1,0') ACH_S.h++; else if (gr.dir === '0,1') ACH_S.v++; else ACH_S.d++; }
  ACH_S.bestChain = Math.max(ACH_S.bestChain, g.chain); if (maxG >= MEGA_MIN) ACH_S.megas++; achCheck();
}
function achCheck() {
  if (g.tut || SANDBOX) return;
  for (const [id, name, , cash, ok] of ACH) if (!ACH_S.got[id] && ok(ACH_S)) { ACH_S.got[id] = 1; wallet.cash += cash; ACH_S.earned += cash; saveWallet(); ACHQ.push({ name, cash, t: 0 }); }
  store.set('bb_stats', ACH_S);
}
function runEnd(won) { if (SANDBOX || g.tut || g.ended) return; g.ended = true; ACH_S.games++; ACH_S.best = Math.max(ACH_S.best, g.score); if (won) ACH_S.vamp = true; if (g.daily) recordDaily(); achCheck(); }
function drawAchToast(dt) {
  const a = ACHQ[0]; if (!a) return; if (a.t === 0 && aok()) sfx.chaching(); a.t += dt; if (a.t > 2.8) { ACHQ.shift(); return; }
  const k = Math.min(1, a.t / 0.3, (2.8 - a.t) / 0.3), w = Math.min(W - 24, 330), h = 46, x = (W - w) / 2, y = L.top + 4 - (1 - k) * 60;
  rr(x, y, w, h, 14); ctx.fillStyle = 'rgba(40,10,70,0.95)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd23d'; ctx.stroke();
  fitTxt('\u2605 ACHIEVEMENT: ' + a.name, W / 2, y + 16, 15, w - 20, '#ffd23d', '#000'); fitTxt('+' + money(a.cash) + ' added to your wallet', W / 2, y + 34, 12, w - 20, '#7dffb0', null);
}
function drawStats() {
  const pw = Math.min(W - 20, 440), ph = Math.min(L.bot - L.top - 8, 700), px = (W - pw) / 2, py = L.top + (L.bot - L.top - ph) / 2, q = ACH_S;
  panel(px, py, pw, ph, '#b388ff'); wobblyWord('STATS & AWARDS', W / 2, py + 30, Math.min(30, pw / 12), T, 1, COLORS, pw * 0.85);
  const rows = [['GAMES', q.games], ['BLOCKS POPPED', q.pops], ['LINES', q.lines + ' (' + q.h + '\u2194 ' + q.v + '\u2195 ' + q.d + '\u2197)'], ['BEST CHAIN', 'x' + q.bestChain],
    ['MEGA POPS', q.megas], ['BEST GAME', money(q.best)], ['DAILY STREAK', DAILY.streak + ' (best ' + DAILY.bestStreak + ')'], ['AWARD CASH', money(q.earned)]];
  const fs = Math.min(13, ph / 52), rh = fs * 1.55; let y = py + 62;
  rows.forEach(([k, v], i) => { const cx = i % 2 ? px + pw * 0.53 : px + 16; fitTxt(k + ': ' + v, cx, y + Math.floor(i / 2) * rh, fs, pw * 0.45, '#E0FFF7', null, 'left'); });
  y += rh * 4 + 8; const got = ACH.filter((a) => q.got[a[0]]).length;
  fitTxt('ACHIEVEMENTS ' + got + '/' + ACH.length, W / 2, y, fs * 1.15, pw - 20, '#ffd23d', '#000'); y += rh;
  const bh = 54, ah = Math.min(rh * 1.5, (py + ph - bh - 24 - y) / ACH.length);
  for (const [id, name, desc, cash] of ACH) { const ok = !!q.got[id];
    fitTxt((ok ? '\u2714 ' : '\u25cb ') + name, px + 16, y + ah * 0.35, fs, pw * 0.42, ok ? '#7dffb0' : 'rgba(255,255,255,0.6)', null, 'left');
    fitTxt(desc, px + pw * 0.45, y + ah * 0.35, fs * 0.85, pw * 0.38, 'rgba(255,255,255,0.75)', null, 'left');
    fitTxt('+' + money(cash), px + pw - 14, y + ah * 0.35, fs * 0.9, pw * 0.15, ok ? '#7dffb0' : '#ffd180', null, 'right'); y += ah; }
  button('back', W / 2, py + ph - bh / 2 - 12, pw * 0.6, bh * 0.85, 'BACK', DEEP);
}
function drawAdCard() { // FREE edition: one skippable house ad at game over (no ad network; never during play or bosses)
  if (adT === 0) { BB_ADS.shown++; } adT += 1 / 60; UI.length = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 40, 340), ph = 300, px = (W - pw) / 2, py = (H - ph) / 2; panel(px, py, pw, ph, '#ffb703');
  fitTxt('AD', px + 22, py + 18, 11, 40, 'rgba(255,255,255,0.6)', null);
  wobblyWord('GO FULL!', W / 2, py + 56, 36, T, 0, ['#ffd23d', '#ff9e40'], pw * 0.85);
  fitTxt('No ads ever  \u00b7  $1,000 starting cash', W / 2, py + 100, 15, pw - 24, '#fff', null);
  fitTxt('Support the game and play ad-free.', W / 2, py + 124, 13, pw - 24, 'rgba(255,255,255,0.75)', null);
  button('goFull', W / 2, py + 180, pw * 0.75, 52, 'GO FULL', ['#ffd23d', '#ff9e40']);
  const left = Math.max(0, Math.ceil(3 - adT));
  if (left > 0) fitTxt('skip in ' + left + '...', W / 2, py + 250, 14, pw, 'rgba(255,255,255,0.7)', null);
  else button('adSkip', W / 2, py + 250, pw * 0.5, 42, 'SKIP', OFFC, { fs: 16 });
}
function rotated() { return IS_TOUCH && W > H * 1.15 && H < 600; }
function drawRotate() {
  if (state === 'play' && !paused) setPaused(true);
  ctx.save(); ctx.fillStyle = 'rgba(4,20,40,0.94)'; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2 - 20, a = Math.min(1, ((T * 0.8) % 2)) * Math.PI / 2; ctx.translate(cx, cy); ctx.rotate(-Math.PI / 2 + a);
  rr(-22, -38, 44, 76, 8); ctx.fillStyle = '#19c3c9'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fillStyle = '#04141f'; ctx.fillRect(-16, -28, 32, 54);
  ctx.restore(); txt('Please rotate to portrait', cx, cy + 62, 20, '#ffffff', '#03243a', 'center'); txt('The game is paused', cx, cy + 88, 14, '#9fe8ff', null, 'center');
}
function frame(now) {
  const rdt = (now - last) / 1000; if (rdt > 0 && rdt < 0.5) fpsS += (1 / rdt - fpsS) * 0.05;
  const rawd = Math.min(0.05, Math.max(0, (now - last) / 1000)), dt = rawd * TS * (slowT > 0 ? 0.4 : 1); slowT = Math.max(0, slowT - rawd); last = now; T += dt;
  if (rdt > 0 && rdt < 0.25) {
    ftE += (rdt * 1000 - ftE) * 0.08;
    if (ftE > 18) { slowHold += rdt; fastHold = 0; }
    else if (ftE < 15) { fastHold += rdt; slowHold = 0; }
    if (slowHold > 0.45 && qual < 2) { qual++; autoLow = true; slowHold = 0; layout(); if (state === 'play') floatText('LOW DETAIL ON (AUTO)', W / 2, L.by + L.cell * 3, '#7dffe0', 14, 1.6); }
    else if (fastHold > 6 && qual > 0) { qual--; autoLow = qual >= 1; fastHold = 0; layout(); }
  }
  try {
    for (const k in pressAnim) { pressAnim[k] += dt; if (pressAnim[k] > 0.3) delete pressAnim[k]; }
    if (pending) { pending.t -= dt; if (pending.t <= 0) { const id = pending.id; pending = null; doAction(id); } }
    if (state === 'play' && !paused) updateGame(dt);
    else if (state === 'dying') {
      overT += dt; g.disp = g.score;
      if (overT > 1.7) {
        TUMBLE.length = 0; rankNew = 0; overT = 0;
        if (qualifies(g.score)) { state = 'entry'; ent = [...lastInit].map((ch) => ch.charCodeAt(0)); entSel = 0; confetti(80); sfx.cheer(); }
        else state = 'over';
      }
    } else if (state === 'over') overT += dt;
    else if (state === 'won') {
      overT += dt; g.disp = g.score; if (Math.random() < dt * 5) confetti(2);
      if (!g.saved && qualifies(g.score) && overT > 3.6) { state = 'entry'; ent = [...lastInit].map((ch) => ch.charCodeAt(0)); entSel = 0; confetti(80); }
    }
    if (state === 'title' || state === 'scores' || state === 'howto' || state === 'stages' || state === 'store' || state === 'stats') updateRain(dt);
    updateShop(dt);
    if (state === 'entry' && Math.random() < dt * 6) confetti(2);
    if (!paused) updateFX(dt);
    if (state === 'start' || (ST.out >= 0 && ST.out < 0.7)) stUpdate(dt);
    syncMusic();

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    UI = [];
    renderThumbs();
    if (state !== 'start') drawBG(T);
    if (state === 'title' || state === 'scores' || state === 'howto' || state === 'stages' || state === 'store' || state === 'stats') { ctx.fillStyle = cache.menuWash; ctx.fillRect(0, 0, W, H); }
    if (state === 'start') { drawStart(); drawFX(); }
    else if (state === 'title') { drawTitle(); drawFX(); if (ST.out >= 0 && ST.out < 0.6) { const k = ST.out / 0.6, e = k * k * (3 - 2 * k); ctx.save(); ctx.globalAlpha = 1 - e; ctx.translate(0, -H * 0.6 * e); drawStart(); ctx.restore(); } }
    else if (state === 'scores') { drawRain(); drawScores(); drawFX(); }
    else if (state === 'howto') { drawRain(); drawHowto(); drawFX(); }
    else if (state === 'stages') { drawRain(); drawStages(); drawFX(); }
    else if (state === 'store') { drawRain(); drawStore(); drawFX(); }
    else if (state === 'stats') { drawRain(); drawStats(); drawFX(); }
    else {
      let sx = 0, sy = 0;
      if (shakeT > 0) { const m = shakeM * (shakeT / shakeD); sx = rand(-m, m); sy = rand(-m, m); }
      ctx.save(); ctx.translate(sx, sy);
      drawPlayfield(); drawSide(); drawBatsInFlight(); drawFX();
      ctx.restore();
      if (flashA > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flashA + ')'; ctx.fillRect(0, 0, W, H); }
      if (hurtA > 0) { ctx.fillStyle = 'rgba(255,20,50,' + hurtA + ')'; ctx.fillRect(0, 0, W, H); } // v14 OUCH! red flash
      drawHUD(); drawControls(); drawBannerUI(); if (mech() === 11) drawSolBubble(); if (g.tut && state === 'play') drawTut();
      if (state === 'play' && paused) { if (pmenu) drawPUMenu(); else drawPause(); }
      else if (state === 'entry') { drawEntry(); drawFX(); }
      else if (state === 'over') drawOver();
      else if (state === 'won') drawWin();
    }
    if (opt.open) drawOptions();
    drawBursts(); drawAchToast(rawd); drawFPS();
    if (rotated()) drawRotate();
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
layout();
if (TEST_STAGE > 0 && !DBG_BOSS) startGame(); // ?stage=N (1-17) drops straight into that stage
window.__bb = {
  get state() { return state; }, get paused() { return paused; }, get test() { return { sandbox: SANDBOX, stage: TEST_STAGE, unlock: UNLOCK_ALL }; }, get piece() { return g.piece ? Object.assign({}, g.piece) : null; },
  get score() { return g.score; }, get popped() { return g.popped; }, get stage() { return g.stage; }, get chain() { return g.maxChain; }, get resolving() { return !!g.res; }, dbg, get audio() { return A.ctx ? A.ctx.state : 'none'; },
  get danger() { return { on: !!g.danger, t: g.dangerT || 0, count: g.dangerCount || 0, comebacks: g.comebacks || 0, height: g.board ? stackHeight() : 0, banner: banner ? banner.title : null }; },
  get music() { const E = M.E; return { running: !!M.timer, track: M.track, name: TRACKS[M.track].name, bpm: TRACKS[M.track].bpm, step: M.step, section: secAt(Math.floor(M.step / 16)).name, sched: M.sched.slice(), dt: M.lastT[1] - M.lastT[0], pending: M.pending ? M.pending.track : -1, danger: M.danger, voices: E ? E.voices.length : 0, stats: E ? Object.assign({}, E.stats) : null, fanAt: M.fanAt, next: M.next, now: A.ctx ? A.ctx.currentTime : 0 }; },
  get bg() { return { cur: bgCur, fade: bgFade, draws: BG.draws.slice(), layers: Object.keys(BG.L), gator: BG.gator ? { state: BG.gator.state, blinks: BG.gator.blinks, doubles: BG.gator.doubles, sinks: BG.gator.sinks } : null, storm: BG.storm ? { flashes: BG.storm.flashes, thunders: BG.storm.thunders } : null, hole: BG.hole ? { eaten: BG.hole.eaten } : null, surf: BG.surf ? { n: BG.surf.list.length, rides: BG.surf.rides, wipes: BG.surf.wipes, crashes: BG.surf.crashes, states: BG.surf.list.map((q) => q.st), xs: BG.surf.list.map((q) => Math.round(q.x)) } : null, ambCrashes: AMB.crashes || 0, water: BG.water ? { tbub: BG.water.tb.length, splashes: BG.water.splashes, sbub: BG.water.sb.length, pops: BG.water.pops, cur: BG.water.cur.length } : null, particles: { dust: BG.dust.length, fall: BG.fall.length, cars: BG.cars.length } }; },
  get wallet() { return JSON.parse(JSON.stringify(wallet)); }, get edition() { return wallet.edition; }, get shop() { return { tab: shop.tab, modal: shop.modal, msg: shop.msg ? shop.msg.text : null, thumbs: Object.keys(shop.thumbs).length }; }, get pmenu() { return pmenu; }, get stats() { return g.stats ? Object.assign({}, g.stats) : null; }, get queue() { return g.queue ? g.queue.map((q) => q.t) : []; }, get bank() { return g.bank ? { amt: g.bank.amt, from: g.bank.from } : null; }, get ads() { return Object.assign({}, BB_ADS); },
  isFullEdition, get level() { return g.level; }, get time() { return g.time; },
  get boss() { return g.boss ? { kind: g.boss.kind || 'vamp', said: (g.boss.said || []).slice(), hz: g.boss.hz || 0, hp: g.boss.hp, max: g.boss.max, attacks: g.boss.attacks, dmg: g.boss.dmg, ouches: g.boss.ouches.slice(), laughs: g.boss.laughs, why: Object.assign({}, g.boss.why), kinds: Object.assign({}, g.boss.kinds || {}), lv: g.boss.lv, laughing: g.boss.laugh > 0, ouch: g.boss.ouch, cries: g.boss.cries } : null; },
  get tomb() { return { vamp: BG.vamp ? Object.assign({}, BG.vamp) : null, spiders: BG.spiders ? BG.spiders.length : 0, scurry: BG.scurry ? BG.scurry.length : 0, kinds: BG.spiders ? BG.spiders.map((x) => x.k) : [], tar: BG.tar ? { x: BG.tar.x, dir: BG.tar.dir } : null, jumper: BG.jumper ? { x: BG.jumper.x } : null, stats: BG.spStats ? Object.assign({}, BG.spStats) : null }; }, get won() { return !!g.won; }, get fog() { return g.fog ? Object.assign({}, g.fog) : null; },
  get conv() { return { n: g.convN || 0, dir: g.convDir || 1, warn: !!g.convWarn }; }, get grav() { return gravInterval(); }, get bats() { return g.bats ? g.bats.length : 0; },
  get start() { return { armed: ST.armed, out: ST.out, playing: !!ST.src, plays: ST.plays, taps: ST.taps, critters: ST.critters.length, decoded: !!ST.buf, version: VERSION }; },
  get v28() { return { g, findPops, ROT, collide, COLS, ROWS, HID, STAGE_POPS, ACH_S, DAILY, ADS: BB_ADS, slowT, autoLow, trails: TRAILS.length, sprites: sprites.length, startTutorial, startDaily, MATCH_MIN, nColors: nColors(), grav: gravInterval() }; },
  get layout() { return Object.assign({ W, H }, L); }, get buttons() { return UI.map((b) => Object.assign({}, b)); },
  get frame() { return frameAudit(); },
  get wobble() { const mid = boardWobbleAt(L.bx + L.cell * COLS / 2, L.by + L.cell * VIS / 2), corner = boardWobbleAt(L.bx, L.by); return { on: boardWobbleOn(), mid, corner, amp: L.cell ? wobAmp() : 0 }; },
};
requestAnimationFrame(frame);
})();
