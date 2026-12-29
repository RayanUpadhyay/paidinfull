'use strict';
/* Paid in Full: core (utilities, storage, input, audio, canvas, lights, particles) */

const TAU = Math.PI * 2, T = 40;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function rand(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(x, y, z = 0) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('pif-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('pif-' + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
};
const fmtAED = n => 'AED ' + Math.round(n).toLocaleString('en-US');
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function shade(h, k) { const c = hexRGB(h); return 'rgb(' + c.map(v => clamp(v * k, 0, 255) | 0).join(',') + ')'; }
function rgba(h, a) { const c = hexRGB(h); return 'rgba(' + c.join(',') + ',' + a + ')'; }

const SET = { snd: store.get('snd', true), mus: store.get('mus', true), hq: store.get('hq', true), shake: store.get('shake', true), r3d: store.get('r3d', true), sens: store.get('sens', 1), invert: store.get('invert', false) };

/* ---------------- input ---------------- */
const K = {};
const BTN = { brake: false, act: false, fire: false, block: false };
let tapDodge = false, mouseBlock = false, tapWhip = false;
const IN = { mx: 0, my: 0, mag: 0, thr: 0, steer: 0, point: false, sprint: false, sneak: false, brake: false, act: false, actHeld: false, throw: false, adv: false, pause: false, touch: false, last: 'key', lookX: 0, lookY: 0, fire: false, reload: false, view: false };
let tapHol = false, tapSel = 0, tapSw = false, tapSwap = false, tapAct = false, tapThrow = false, tapAdv = false, tapPause = false, tapReload = false, tapView = false, lookAX = 0, lookAY = 0, mouseFire = false;
const NAV = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'];
addEventListener('keydown', e => {
  if (NAV.includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  K[e.code] = true; IN.last = 'key'; AU.init();
  // a quick tap of Skip counts even if no frame ran while the key was down
  if ((e.code === 'KeyX' || e.code === 'Backspace') && typeof G !== 'undefined' && G.scene && G.mode === 'play' && !G.paused && typeof SKIP !== 'undefined') SKIP.on = true;
  if (IN.touch) { IN.touch = false; document.body.classList.remove('touch'); }
  switch (e.code) {
    case 'KeyE': tapAct = true; break;
    case 'Tab': tapSw = true; break;
    case 'KeyQ': tapThrow = true; break;
    case 'KeyC': case 'ControlLeft': IN.sneak = !IN.sneak; break;
    case 'Enter': case 'Space': tapAdv = true; if (e.code === 'Space') tapDodge = true; break;
    case 'Escape': case 'KeyP': tapPause = true; break;
    case 'KeyR': tapReload = true; break;
    case 'KeyV': tapView = true; break;
    case 'KeyF': tapWhip = true; break;
    case 'Digit1': tapSel = 1; break;
    case 'Digit2': tapSel = 2; break;
    case 'KeyH': case 'Digit3': tapHol = true; break;
  }
});
addEventListener('keyup', e => { K[e.code] = false; });
addEventListener('blur', () => { for (const k in K) K[k] = false; BTN.brake = BTN.act = BTN.fire = BTN.block = false; mouseFire = false; mouseBlock = false; });
// mouse look (pointer lock) for first person; the game decides when to ask for the lock
const PLK = { want: false };
function locked() { return !!document.pointerLockElement; }
function lockPointer() { try { const el = $('gl'); if (el && el.requestPointerLock && !locked()) { const r = el.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } } catch (e) { /* not allowed here */ } }
function unlockPointer() { try { if (locked()) document.exitPointerLock(); } catch (e) { /* ignore */ } }
addEventListener('mousemove', e => { if (!locked()) return; const k = .0022 * SET.sens; lookAX += e.movementX * k; lookAY += e.movementY * k * (SET.invert ? -1 : 1); });
addEventListener('mousedown', e => { if (e.button === 0 && locked()) { mouseFire = true; IN.last = 'key'; } if (e.button === 2 && locked()) mouseBlock = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouseFire = false; if (e.button === 2) mouseBlock = false; });
addEventListener('contextmenu', e => { if (locked()) e.preventDefault(); });
addEventListener('wheel', e => { if (locked()) tapSwap = true; }, { passive: true });

const STK = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
function setupTouch() {
  const stick = $('stick'), base = $('stickBase'), knob = $('knob');
  const home = () => { base.style.left = ''; base.style.top = ''; base.style.bottom = ''; knob.style.transform = ''; };
  stick.addEventListener('pointerdown', e => {
    if (STK.id !== null) return;
    e.preventDefault(); AU.init(); goTouch(e);
    STK.id = e.pointerId; STK.ox = e.clientX; STK.oy = e.clientY; STK.x = STK.y = 0;
    try { stick.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    base.style.left = (e.clientX - 60) + 'px'; base.style.top = (e.clientY - 60) + 'px'; base.style.bottom = 'auto';
  });
  stick.addEventListener('pointermove', e => {
    if (e.pointerId !== STK.id) return;
    let dx = e.clientX - STK.ox, dy = e.clientY - STK.oy; const l = Math.hypot(dx, dy), mx = 56;
    if (l > mx) { dx *= mx / l; dy *= mx / l; }
    STK.x = dx / mx; STK.y = dy / mx; knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const end = e => { if (e.pointerId !== STK.id) return; STK.id = null; STK.x = STK.y = 0; home(); };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  // the look pad: drag on the right half (and while holding Fire) to turn
  const LK = new Map();
  const lookDown = e => { LK.set(e.pointerId, [e.clientX, e.clientY]); };
  const lookMove = e => { const p = LK.get(e.pointerId); if (!p) return; const k = .0058 * SET.sens; lookAX += (e.clientX - p[0]) * k; lookAY += (e.clientY - p[1]) * k * (SET.invert ? -1 : 1); LK.set(e.pointerId, [e.clientX, e.clientY]); };
  const lookUp = e => LK.delete(e.pointerId);
  const pad = $('lookpad');
  pad.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); AU.init(); goTouch(e); try { pad.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } lookDown(e); });
  pad.addEventListener('pointermove', lookMove); pad.addEventListener('pointerup', lookUp); pad.addEventListener('pointercancel', lookUp);
  const fb = $('bFire');
  fb.addEventListener('pointerdown', e => { try { fb.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } lookDown(e); });
  fb.addEventListener('pointermove', lookMove); fb.addEventListener('pointerup', lookUp); fb.addEventListener('pointercancel', lookUp);
  document.querySelectorAll('[data-btn]').forEach(b => {
    const k = b.dataset.btn;
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); AU.init(); goTouch(e);
      if (k === 'act') { tapAct = true; BTN.act = true; }
      else if (k === 'throw') tapThrow = true;
      else if (k === 'sneak') IN.sneak = !IN.sneak;
      else if (k === 'brake') BTN.brake = true;
      else if (k === 'pause') tapPause = true;
      else if (k === 'fire') BTN.fire = true;
      else if (k === 'block') BTN.block = true;
      else if (k === 'dodge') tapDodge = true;
      else if (k === 'reload') tapReload = true;
      else if (k === 'view') tapView = true;
      else if (k === 'swap') tapSwap = true;
      else if (k === 'hol') tapHol = true;
      else if (k === 'whip') tapWhip = true;
      b.classList.add('on');
    });
    const up = () => { if (k === 'block') BTN.block = false; if (k === 'brake') BTN.brake = false; if (k === 'act') BTN.act = false; if (k === 'fire') BTN.fire = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });
}
function goTouch(e) { if (e && e.pointerType === 'mouse') return; IN.touch = true; IN.last = 'touch'; document.body.classList.add('touch'); }
if (matchMedia('(pointer: coarse)').matches) { IN.touch = true; }

let padPrev = [], padNavHeld = 0;
function pollInput(dt = .016) {
  IN.navY = 0; IN.padA = false; IN.padB = false;
  let mx = 0, my = 0, padFire = false, padThr = 0;
  if (K.KeyA || K.ArrowLeft) mx--; if (K.KeyD || K.ArrowRight) mx++;
  if (K.KeyW || K.ArrowUp) my--; if (K.KeyS || K.ArrowDown) my++;
  IN.thr = -my; IN.steer = mx;
  let padBlock = false; let point = false, sprint = !!(K.ShiftLeft || K.ShiftRight), brake = !!K.Space || BTN.brake, held = !!K.KeyE || BTN.act;
  if (STK.id !== null) { mx = STK.x; my = STK.y; point = true; if (Math.hypot(mx, my) > .93) sprint = true; }
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
  if (gp) {
    const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const edge = i => b(i) && !padPrev[i];
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    if (Math.hypot(ax, ay) > .22) { mx = ax; my = ay; point = true; IN.last = 'pad'; if (Math.hypot(ax, ay) > .95) sprint = true; }
    if (edge(0)) { tapAct = true; tapAdv = true; IN.last = 'pad'; }
    if (edge(1)) { IN.sneak = !IN.sneak; tapDodge = true; }
    if (edge(2)) tapReload = true;
    if (edge(3)) tapThrow = true;
    if (edge(8)) tapView = true;
    if (edge(12) || edge(13)) tapSwap = true;
    if (edge(9)) tapPause = true;
    if (edge(11)) tapWhip = true;
    if (edge(10)) tapHol = true;
    if (b(5) || b(10)) sprint = true;
    if (b(6) || b(4)) { brake = true; padBlock = true; }
    if (b(0)) held = true;
    if (b(7)) padFire = true;
    const sy = gp.axes[1] || 0, sx = gp.axes[0] || 0;
    let nv = edge(12) ? -1 : edge(13) ? 1 : edge(14) ? -1 : edge(15) ? 1 : 0;
    if (!nv && Math.abs(sy) > .6 && !padNavHeld) { nv = Math.sign(sy); padNavHeld = 1; } else if (Math.abs(sy) < .3 && Math.abs(sx) < .3) padNavHeld = 0;
    IN.navY = nv; IN.padA = edge(0); IN.padB = edge(1);
    const rx = gp.axes[2] || 0, ry = gp.axes[3] || 0, dz = v => Math.abs(v) < .15 ? 0 : (v - Math.sign(v) * .15) / .85;
    lookAX += dz(rx) * Math.abs(dz(rx)) * 2.6 * SET.sens * dt; lookAY += dz(ry) * Math.abs(dz(ry)) * 1.8 * SET.sens * dt * (SET.invert ? -1 : 1);
    padThr = (gp.buttons[7] ? gp.buttons[7].value : 0) - (gp.buttons[6] ? gp.buttons[6].value : 0);
    padPrev = gp.buttons.map(x => x.pressed);
  }
  const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  IN.mx = mx; IN.my = my; IN.mag = Math.min(1, m); IN.point = point; IN.sprint = sprint; IN.brake = brake; IN.actHeld = held;
  IN.act = tapAct; IN.throw = tapThrow; IN.adv = tapAdv || tapAct; IN.pause = tapPause; IN.reload = tapReload; IN.view = tapView; IN.swap = tapSwap; IN.hol = tapHol; IN.sel = tapSel; IN.sw = tapSw;
  IN.fire = mouseFire || BTN.fire || padFire || (!!K.KeyF && !IN.fWhip); IN.whip = tapWhip && !!IN.fWhip; IN.padThr = padThr;
  // fist fights: hold to block (right mouse, Q, LB/LT, the Block button); tap to dodge (Space, B, the Dodge button)
  IN.block = mouseBlock || BTN.block || padBlock || !!K.KeyQ; IN.dodge = tapDodge;
  IN.lookX = lookAX; IN.lookY = lookAY; lookAX = lookAY = 0;
  tapAct = tapThrow = tapAdv = tapPause = tapReload = tapView = tapSwap = tapSw = tapDodge = tapWhip = tapHol = false; tapSel = 0;
}
function advTap() { tapAdv = true; }

/* ---------------- audio (the theme, its cues and a few CC0 tracks from files, loaded when first wanted; sounds synthesised) ---------------- */
const AU = {
  ac: null, out: null, mus: null, fx: null, nb: null, eng: null, mood: 0, cue: null, step: 0, nextT: 0, sirenT: 0,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { this.ac = new C(); } catch (e) { return; }
    const a = this.ac;
    this.out = a.createGain(); this.out.gain.value = SET.snd ? .9 : 0;
    const comp = a.createDynamicsCompressor(); this.out.connect(comp); comp.connect(a.destination);
    this.mus = a.createGain(); this.mus.gain.value = SET.mus ? .34 : 0; this.mus.connect(this.out);
    this.fx = a.createGain(); this.fx.gain.value = .8; this.fx.connect(this.out);
    const n = a.createBuffer(1, a.sampleRate, a.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nb = n;
    const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 50;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
    const g = a.createGain(); g.gain.value = 0;
    o.connect(f); f.connect(g); g.connect(this.fx); o.start();
    this.eng = { o, f, g };
    this.nextT = a.currentTime + .1;
    setInterval(() => this.tick(), 40);
    if (this.TH.want) this.thGo();
    this.af('sfx-all');   // the recorded sounds, in the background
  },
  apply() { if (this.out) this.out.gain.value = SET.snd ? .9 : 0; if (this.mus) this.mus.gain.value = SET.mus ? .34 : 0; },
  /* The theme: the trilogy's theme, the instrumental, on the title screen and menus and at a few big moments (the
     callers say which). It's kept for those, so it doesn't wear out: 'beat' is a story beat that has earned it, played
     softer (TH_LV) than the title, the menus and the ending. One file, loaded the first time it's wanted and never at page load: the download carries it
     inline (#pifTheme, base64), the web versions fetch music/theme-instrumental.webm (Opus), or the .mp3 if the
     browser can't decode Opus. It goes through the music gain (this.mus), so the music setting and mute both silence
     it; it's ducked while a line of dialogue is on screen, and the synthesised mood music rests while it plays. Each
     time round it crossfades into itself over three seconds. If it can't be loaded, the old music carries on. */
  TH: { want: null, buf: null, load: null, fail: false, g: null, src: [], next: 0, duck: 1, lv: 1 },
  TH_LV: { beat: .55 },
  theme(k) {
    const T = this.TH; k = k || null;
    // a Scenes replay getting to its scene runs silently: the cue plays when (and if) its scene does
    if (k && typeof PD !== 'undefined' && PD.rp && !PD.rp.live) return;
    // (a scene's tape keeps which: 2 a soft beat, 1 the full theme, 0 none)
    const tv = k => k ? (k === 'beat' ? 2 : 1) : 0, was = T.want;
    if ((T.want === null) === (k === null)) { T.want = k; if (k) { this.thLevel(); if (tv(k) !== tv(was) && typeof tapeEv === 'function') tapeEv('theme', tv(k)); } return; }
    T.want = k; if (typeof tapeEv === 'function') tapeEv('theme', tv(k));
    if (!k) { this.thStop(); return; }
    this.thGo();
  },
  // a soft beat can rise into the ending without a break: the level follows what's wanted
  thLevel() {
    const T = this.TH, a = this.ac, lv = this.TH_LV[T.want] || 1; if (lv === T.lv) return; T.lv = lv;
    if (T.g && a && T.buf) { T.g.gain.cancelScheduledValues(a.currentTime); T.g.gain.setTargetAtTime(lv * T.duck, a.currentTime, .8); }
  },
  thURL(ext) { return (document.querySelector('meta[name="pif-app"][content="pastdue"]') ? '../music/' : 'music/') + 'theme-instrumental.' + ext; },
  thLoad() {
    const T = this.TH, a = this.ac;
    if (T.load || T.fail) return T.load;
    const dec = ab => new Promise((res, rej) => { try { const p = a.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });
    const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(dec);
    const ready = document.readyState === 'loading' ? new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true })) : Promise.resolve();
    const p = ready.then(() => {
      const inl = document.getElementById('pifTheme');   // the download's copy, at the end of the file
      if (inl) { const b = atob(inl.textContent.trim()), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return dec(u.buffer); }
      return get(this.thURL('webm')).catch(() => get(this.thURL('mp3')));
    });
    T.load = p.then(buf => { T.buf = buf; return buf; }, () => { T.fail = true; T.load = null; return null; });
    return T.load;
  },
  thGo() {
    const T = this.TH, a = this.ac; if (!a || T.g) return;
    T.g = a.createGain(); T.g.gain.value = 0; T.g.connect(this.mus); T.on = true; T.src = []; T.next = 0; T.lv = this.TH_LV[T.want] || 1;
    const g = T.g;
    (this.thLoad() || Promise.resolve(null)).then(buf => {
      if (!buf || T.g !== g) { if (T.g === g && !buf) this.thStop(true); return; }
      const t = a.currentTime + .05; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(T.lv, t + 1.6);
      this.thPlay(t);
    });
  },
  // one time round, from t; the next is scheduled by thTick three seconds before this one ends
  thPlay(t) {
    const T = this.TH, a = this.ac, s = a.createBufferSource(), e = a.createGain(), d = T.buf.duration, X = 3;
    s.buffer = T.buf; s.connect(e); e.connect(T.g);
    e.gain.setValueAtTime(T.src.length ? 0 : 1, t); if (T.src.length) e.gain.linearRampToValueAtTime(1, t + X);
    e.gain.setValueAtTime(1, t + d - X); e.gain.linearRampToValueAtTime(0, t + d);
    s.start(t); s.stop(t + d + .05); T.src.push(s); if (T.src.length > 2) T.src.shift();
    T.next = t + d - X;
  },
  thStop(now) {
    const T = this.TH, a = this.ac, g = T.g; T.g = null; T.on = false; T.next = 0; T.duck = 1;
    if (!g || !a) return; const t = a.currentTime, src = T.src; T.src = [];
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + (now ? .05 : 2.2));
    setTimeout(() => { for (const s of src) try { s.stop(); } catch (e) { /* done */ } try { g.disconnect(); } catch (e) { /* gone */ } }, now ? 200 : 2600);
  },
  thTick() {
    const T = this.TH, a = this.ac; if (!T.g || !T.buf) return;
    if (T.next && a.currentTime > T.next - .5) this.thPlay(T.next);
    // under a line of dialogue, the theme steps back
    const d = document.getElementById('dlg'), k = d && !d.classList.contains('hide') ? .45 : 1;
    if (k !== T.duck) { T.duck = k; T.g.gain.cancelScheduledValues(a.currentTime); T.g.gain.setTargetAtTime(k * T.lv, a.currentTime, .3); }
  },
  /* The score (music/cue-*.webm, Opus, or the .mp3 where a browser can't decode Opus; the downloads carry them inline
     as #pifA-<name>). The beds aren't the theme: they're CC0 tracks (MUSIC.md), explore for Dubai at night, stealth
     for sneaking, chase for chases and fights. AU.mood picks the bed: 1 explore, 2 stealth, 3 chase, 0 nothing but the
     place itself (the city, the creek, the souk). From the theme there's only a short sting, for chapter cards, and a
     quiet hint (hint() below), once or twice a chapter at a moment that earns it. Music you'd hear in the world is a
     real CC0 track too: the car radio's three stations and Leo's speakers. Every loop is baked to join on itself and plays
     on its exact length (AF_LEN, in samples at 44.1 kHz). Beds crossfade over two seconds, rest while the theme, the
     radio or the speakers play, and step back under dialogue and a sting. Files load the first time they're wanted.
     If one can't be loaded, the old synthesised music carries on for that mood (play() below). */
  AF_LEN: { 'cue-explore': 2113536, 'cue-stealth': 1783808, 'cue-chase': 1776128, 'cue-dread': 1724928, 'cue-imran': 1954304, 'cue-hunt': 1870848, 'radio-creek': 2673664, 'radio-gulf': 2515456, 'radio-dune': 2116604, 'lofi-room': 2204997,
    'amb-city': 1058400, 'amb-creek': 1058400, 'amb-souk': 1058400, 'amb-desert': 1058400, 'amb-storm': 1058400, 'amb-ac': 469736 },
  CU_LV: { 'cue-explore': .62, 'cue-stealth': .7, 'cue-chase': .72, 'cue-dread': .7, 'cue-imran': .7, 'cue-hunt': .72 },
  AF: {},
  CU: { k: null, g: null, src: null, lv: 1, duck: 1, stingT: 0, stings: 0, last: -9, hintT: 0, hints: 0 },
  spk: false,
  af(n) {
    const A = this.AF, a = this.ac; if (!a) return Promise.resolve(null);
    if (A[n]) return A[n].p;
    const dec = ab => new Promise((res, rej) => { try { const p = a.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });
    const dir = (document.querySelector('meta[name="pif-app"][content="pastdue"]') ? '../' : '') + (/^(sfx|amb)-/.test(n) ? 'sound/' : 'music/');
    const get = ext => fetch(dir + n + '.' + ext).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(dec);
    const o = A[n] = { buf: null, fail: false };
    // a download carries the music at the very end of the file: wait until the page has been read before looking for it
    const ready = document.readyState === 'loading' ? new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true })) : Promise.resolve();
    const p = ready.then(() => {
      const inl = document.getElementById('pifA-' + n);
      if (inl) { const b = atob(inl.textContent.trim()), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return dec(u.buffer); }
      return /^(cue|sfx|amb)-/.test(n) ? get('webm').catch(() => get('mp3')) : get('mp3');
    });
    o.p = p.then(buf => { o.buf = buf; return buf; }, () => { o.fail = true; return null; });
    return o.p;
  },
  afFail(n) { return !!(this.AF[n] && this.AF[n].fail); },
  // a looping source over a file's exact length
  afLoop(n, buf, dest) {
    const s = this.ac.createBufferSource(); s.buffer = buf; s.loop = true;
    const L = this.AF_LEN[n] ? this.AF_LEN[n] / 44100 : buf.duration; s.loopStart = 0; s.loopEnd = Math.min(buf.duration, L);
    s.connect(dest); s.start(); return s;
  },
  cuWant() {
    if (this.TH.g || (this.rad && this.rad.st) || this.spk || (this.ac && this.ac.currentTime < this.CU.hintT)) return null;
    if (this.cue != null) return this.cue || null;   // the chapter's own cue for this beat ('' is no music, just the place)
    return this.bedFor(this.mood);
  },
  // the bed for a gameplay mood. Paid in Full's chases and fights are dark (The Hunt); the sequel keeps its own chase.
  bedFor(m) {
    const pd = typeof G !== 'undefined' && G.part === 'pd';
    return m === 1 ? 'cue-explore' : m === 2 ? 'cue-stealth' : m >= 3 ? (pd ? 'cue-chase' : 'cue-hunt') : null;
  },
  /* A chapter sets the music for a story beat, over the gameplay mood: a cue's name, '' for no music (just the place),
     or null to go back to the mood. A new level clears it. A scene's tape records it, so a replay sounds the same. */
  score(k) {
    this.cue = k === undefined ? null : k;
    if (typeof tapeEv === 'function') tapeEv('bed', this.cue != null ? this.cue : this.bedFor(this.mood) || '');
  },
  cuTick() {
    const a = this.ac, C = this.CU, want = this.cuWant();
    if (want !== C.k) { this.cuFade(); C.k = want; if (want) this.cuStart(want); }
    if (!C.g || !C.src) return;
    const d = document.getElementById('dlg'), k = (d && !d.classList.contains('hide') ? .55 : 1) * (a.currentTime < C.stingT ? .35 : 1);
    if (k !== C.duck) { C.duck = k; C.g.gain.cancelScheduledValues(a.currentTime); C.g.gain.setTargetAtTime(C.lv * k, a.currentTime, .3); }
  },
  cuStart(n) {
    const C = this.CU, a = this.ac, g = a.createGain(); g.gain.value = 0; g.connect(this.mus);
    C.g = g; C.src = null; C.lv = this.CU_LV[n] || .7; C.duck = 1;
    this.af(n).then(buf => {
      if (C.g !== g) return; if (!buf) return;   // not loaded: play() keeps the synthesised music for this mood
      C.src = this.afLoop(n, buf, g); const t = a.currentTime;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(C.lv, t + 2);
    });
  },
  cuFade() {
    const C = this.CU, a = this.ac, g = C.g, s = C.src; C.g = null; C.src = null; if (!g) return;
    const t = a.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 2);
    setTimeout(() => { try { if (s) s.stop(); } catch (e) { /* done */ } try { g.disconnect(); } catch (e) { /* gone */ } }, 2300);
  },
  // the sting, for a chapter card; the bed steps back under it. Not over the theme, which is the moment.
  sting() {
    const a = this.ac, C = this.CU; if (!a || this.TH.g || a.currentTime - C.last < 2) return;
    if (typeof PD !== 'undefined' && PD.rp && !PD.rp.live) return;
    C.last = a.currentTime;
    this.af('cue-sting').then(buf => {
      if (!buf) { this.sfx('stamp'); return; }
      const s = a.createBufferSource(), g = a.createGain(); g.gain.value = .9; s.buffer = buf; s.connect(g); g.connect(this.mus);
      s.start(); C.stings++; C.stingT = a.currentTime + buf.duration - .8; s.onended = () => { try { g.disconnect(); } catch (e) { /* gone */ } };
    });
  },
  // the quiet hint: the theme's opening, soft and muffled, once, for a moment that earns it; the bed rests under it.
  // Not over the theme, not twice in a chapter (the callers keep to once or twice), and not in a replay getting there.
  hint() {
    const a = this.ac, C = this.CU; if (!a || this.TH.g || a.currentTime < C.hintT) return;
    if (typeof PD !== 'undefined' && PD.rp && !PD.rp.live) return;
    C.hintT = a.currentTime + 30;
    this.af('cue-hint').then(buf => {
      if (!buf) { C.hintT = 0; return; }
      const s = a.createBufferSource(), g = a.createGain(); g.gain.value = .8; s.buffer = buf; s.connect(g); g.connect(this.mus);
      s.start(); C.hints++; C.hintT = a.currentTime + buf.duration; s.onended = () => { try { g.disconnect(); } catch (e) { /* gone */ } };
    });
  },
  voice(f, d, type = 'sine', v = .2, f2 = 0, t0 = 0, dest = null, atk = .01) {
    const a = this.ac; if (!a) return;
    const t = (t0 > 10 ? t0 : a.currentTime + t0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(dest || this.fx); o.start(t); o.stop(t + d + .05);
  },
  soft(f, d, v, t0 = 0) {
    const a = this.ac; if (!a) return; const t = a.currentTime + t0;
    const o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t); lp.type = 'lowpass'; lp.frequency.value = 1400;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(lp); lp.connect(g); g.connect(this.fx); o.start(t); o.stop(t + d + .05);
  },
  noise(d, v = .2, fq = 1000, q = 1, type = 'bandpass', t0 = 0, dest = null) {
    const a = this.ac; if (!a) return;
    const t = (t0 > 10 ? t0 : a.currentTime + t0);
    const s = a.createBufferSource(); s.buffer = this.nb; const f = a.createBiquadFilter(); f.type = type; f.frequency.value = fq; f.Q.value = q;
    const g = a.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(dest || this.fx); s.start(t, Math.random() * .5); s.stop(t + d + .05);
  },
  /* recorded sounds (sound/sfx-all: real CC0 recordings cut into one sprite; MUSIC.md credits each one): SPR has
     each sound's takes as [start, length] in seconds. A sound plays a take it didn't play last time, a touch higher or
     lower, through the effects bus; until the sprite has loaded, or if it can't be, the old synthesised sound plays. */
  SPR: {"foot_stone":[[0.0,0.35],[0.47,0.3316],[0.9216,0.3309],[1.3725,0.35],[1.8425,0.3226],[2.2851,0.3421]],"foot_sand":[[2.7472,0.4],[3.2672,0.3196],[3.7068,0.2995],[4.1263,0.4],[4.6463,0.3402],[5.1065,0.3295]],"foot_metal":[[5.5559,0.1278],[5.8038,0.0992],[6.0229,0.0806],[6.2236,0.1361],[6.4797,0.1331],[6.7328,0.1393]],"foot_wood":[[6.9921,0.2446],[7.3567,0.2446],[7.7212,0.3179],[8.1591,0.3],[8.5791,0.3],[8.9991,0.3],[9.4191,0.3]],"door":[[9.8391,0.685],[10.6441,0.4992],[11.2634,0.8475],[12.2309,0.6502]],"knock":[[13.001,0.2322],[13.3532,0.3],[13.7732,0.267],[14.1603,0.2786]],"shot":[[14.5589,0.55],[15.2289,0.55],[15.8989,0.55]],"reload":[[16.5689,1.4668]],"cock":[[18.1558,0.4103]],"click":[[18.6861,0.12],[18.9261,0.12],[19.1661,0.12],[19.4061,0.12]],"type":[[19.6461,0.12],[19.8861,0.12],[20.1261,0.12],[20.3661,0.12],[20.6061,0.12],[20.8461,0.12],[21.0861,0.12],[21.3261,0.12]],"ui":[[21.5661,0.12],[21.8061,0.12],[22.0461,0.12],[22.2861,0.12]],"press":[[22.5261,0.12],[22.7661,0.12],[23.0061,0.12],[23.2461,0.12]],"hit":[[23.4861,0.35],[23.9561,0.35],[24.4261,0.35],[24.896,0.35],[25.366,0.35]],"whip":[[25.836,0.4],[26.356,0.4],[26.876,0.4],[27.396,0.4]],"hurt":[[27.916,0.4],[28.436,0.4]],"crash":[[28.956,0.8167],[29.8927,0.6269],[30.6396,0.2438]],"topple":[[31.0034,0.9],[32.0234,0.5921],[32.7355,0.9]],"clang":[[33.7555,0.4528],[34.3283,0.9],[35.3483,0.9]],"stamp":[[36.3683,0.3367]],"whoosh":[[36.825,0.1184],[37.0634,0.0958],[37.2793,0.1382],[37.5375,0.1317]],"slash":[[37.7892,0.1271],[38.0363,0.138],[38.2943,0.1509],[38.5652,0.1344]],"cash":[[38.8196,0.5],[39.4396,0.5],[40.0596,0.5]],"coin":[[40.6796,0.35],[41.1496,0.35],[41.6196,0.35]],"pick":[[42.0895,0.2902],[42.4998,0.4],[43.0198,0.4]],"swap":[[43.5398,0.209],[43.8688,0.1858]],"horn":[[44.1745,0.4568]],"ok":[[44.7513,1.0]],"msg":[[45.8713,0.4296]]},
  SPR_G: { foot_stone: .32, foot_sand: .34, foot_metal: .3, foot_wood: .28, door: .55, knock: .8, shot: .75, reload: .5, cock: .5, click: .35, type: .18, ui: .3,
    press: .32, hit: .62, whip: .7, hurt: .5, crash: .62, topple: .55, clang: .4, stamp: .55, whoosh: .32, slash: .45, cash: .45, coin: .42, pick: .42, swap: .4, horn: .45, ok: .32, msg: .38 },
  spPlay(k, g = 1, rate = 1, dest) {
    const a = this.ac, T = this.SPR[k]; if (!a || !T) return false;
    const o = this.AF['sfx-all']; if (!o) { this.af('sfx-all'); return false; } if (!o.buf) return false;
    this.spL = this.spL || {}; let i = Math.floor(Math.random() * T.length); if (T.length > 1 && i === this.spL[k]) i = (i + 1) % T.length; this.spL[k] = i;
    const [st, d] = T[i], s = a.createBufferSource(), v = a.createGain(); s.buffer = o.buf; s.playbackRate.value = rate * (.95 + Math.random() * .1);
    v.gain.value = (this.SPR_G[k] || .4) * g; s.connect(v); v.connect(dest || this.fx); s.start(a.currentTime, st, d); return true;
  },
  sfx(n, k = 1) {
    if (!this.ac) return;
    // warning sounds never repeat or stack: several guards spotting you at once, or one flipping in and out of view,
    // make one sound, then nothing until the gap has passed (on the audio clock, so a slow frame can't double it)
    const gap = { alert: 4, sus: 1.5, horn: 4, buzz: .8 }[n];
    if (gap) { this.last = this.last || {}; const t = this.ac.currentTime; if (t - (this.last[n] ?? -99) < gap) return; this.last[n] = t; }
    // the far side's shots are the same recording, quieter and lower; a step is a footstep on stone
    const rec = n === 'shotE' ? this.spPlay('shot', .45 * k, .88) : n === 'step' ? this.spPlay('foot_stone', k) : this.SPR[n] && this.spPlay(n, n === 'crash' || n === 'cock' ? k : 1);
    if (rec) return;
    switch (n) {
      // a soft, low two-note call (not a hi-lo square-wave siren): filtered triangle, short
      case 'alert': this.soft(587, .22, .05, 0); this.soft(494, .34, .045, .16); break;
      case 'sus': this.voice(500, .18, 'triangle', .1, 760); break;
      case 'knock': this.noise(.16, .5, 260); this.voice(110, .22, 'sine', .45, 40); break;
      case 'coin': this.voice(1900, .07, 'square', .05); this.voice(2600, .25, 'sine', .07, 0, .06); break;
      case 'door': this.noise(.3, .18, 420, 3); this.voice(160, .2, 'triangle', .06, 120); break;
      case 'crash': this.noise(.4, .55 * k, 650, .7); this.voice(75, .3, 'sine', .5 * k, 35); break;
      case 'ui': this.voice(700, .06, 'triangle', .07); break;
      case 'ok': [523, 659, 784].forEach((f, i) => this.voice(f, .3, 'triangle', .09, 0, i * .08)); break;
      case 'cash': this.voice(1318, .1, 'square', .05); this.voice(1760, .25, 'square', .05, 0, .08); break;
      case 'fail': this.voice(240, .7, 'sawtooth', .1, 90); break;
      case 'msg': this.voice(1320, .07, 'sine', .1); this.voice(1760, .12, 'sine', .08, 0, .09); break;
      case 'step': this.noise(.045, .045 * k, 1600, 1.5); break;
      case 'type': this.voice(1100 + Math.random() * 400, .025, 'square', .018); break;
      case 'pick': this.voice(990, .1, 'triangle', .1); this.voice(1480, .16, 'triangle', .09, 0, .07); break;
      case 'horn': this.soft(392, .3, .045); this.soft(466, .3, .04); break;
      case 'whoosh': this.noise(.6, .12, 500, .6, 'lowpass'); break;
      case 'hit': this.noise(.08, .3, 900, 1); break;
      case 'buzz': this.voice(180, .35, 'square', .04); this.voice(180, .35, 'square', .04, 0, .45); break;
      case 'stamp': this.noise(.2, .6, 200, .8); this.voice(60, .3, 'sine', .6, 30); break;
      case 'shot': this.noise(.16, .7, 1400, .6); this.noise(.35, .35, 300, .7, 'lowpass'); this.voice(150, .12, 'square', .2, 50); break;
      case 'shotE': this.noise(.14, .32 * k, 1100, .6); this.noise(.3, .18 * k, 260, .7, 'lowpass'); break;
      case 'click': this.voice(2200, .03, 'square', .05); break;
      case 'reload': this.voice(900, .05, 'square', .05); this.noise(.08, .2, 2500, 2, 'bandpass', .25); this.voice(700, .06, 'square', .05, 0, .9); break;
      case 'hurt': this.voice(120, .22, 'sawtooth', .14, 60); this.noise(.12, .25, 500); break;
      case 'hitm': this.voice(1600, .05, 'triangle', .06); break;
      case 'ric': this.voice(2400, .18, 'sine', .03, 900); break;
      case 'slash': this.noise(.12, .35, 3200, 1.2, 'highpass'); this.voice(900, .08, 'sawtooth', .04, 300); break;
      case 'press': this.voice(1200, .03, 'triangle', .05); this.noise(.03, .05, 3000, 2); break;
      case 'swap': this.voice(500, .05, 'square', .05); this.voice(800, .06, 'square', .04, 0, .06); break;
      case 'cock': this.voice(1500, .03, 'square', .03 * k); this.noise(.05, .08 * k, 2800, 2, 'bandpass', .05); break;
      case 'whip': this.noise(.1, .22, 1800, 1, 'highpass'); this.voice(90, .18, 'sine', .45, 45, .07); this.noise(.12, .35, 300, .8, 'lowpass', .07); break;
      case 'clang': this.voice(620, .45, 'triangle', .08, 540); this.voice(930, .3, 'triangle', .05, 880); this.noise(.06, .2, 2600, 2); break;
      case 'topple': this.noise(.35, .4, 240, .6, 'lowpass'); this.voice(70, .25, 'sine', .4, 35, .12); this.noise(.1, .2, 900, 1, 'bandpass', .12); break;
    }
  },
  // a closed room's fluorescent hum, and a low drone under one man's voice: while he talks the hum drops and the drone comes up
  room(on) {
    const a = this.ac; if (!a) return;
    if (on && !this.rm) {
      const g = a.createGain(); g.gain.value = 0; g.connect(this.fx);
      const h = a.createOscillator(); h.type = 'sawtooth'; h.frequency.value = 100; const hl = a.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 420; const hg = a.createGain(); hg.gain.value = .035; h.connect(hl); hl.connect(hg); hg.connect(g); h.start();
      const dg = a.createGain(); dg.gain.value = 0; dg.connect(g); const ds = [];
      for (const f of [41.2, 61.7, 82.4]) { const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = f; const og = a.createGain(); og.gain.value = f < 50 ? .12 : .05; o.connect(og); og.connect(dg); o.start(); ds.push(o); }
      g.gain.setTargetAtTime(1, a.currentTime, .4);
      this.rm = { g, hg, dg, os: [h, ...ds] };
    } else if (!on && this.rm) {
      const r = this.rm; this.rm = null; r.g.gain.setTargetAtTime(0, a.currentTime, .3); setTimeout(() => { for (const o of r.os) try { o.stop(); } catch (e) { /* stopped */ } }, 1500);
    }
  },
  // everything drops away to one held note (the music and the world fade under it); off brings them back
  held(on) {
    const a = this.ac; if (!a) return; const t = a.currentTime;
    if (on && !this.hn) {
      const g = a.createGain(); g.gain.value = 0; g.connect(this.out);
      const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = 196; const o2 = a.createOscillator(); o2.type = 'sine'; o2.frequency.value = 196.6; const g2 = a.createGain(); g2.gain.value = .5; o2.connect(g2); g2.connect(g);
      o.connect(g); o.start(); o2.start(); g.gain.setTargetAtTime(.05, t, .6);
      if (this.mus) this.mus.gain.setTargetAtTime(0, t, .25); if (this.fx) this.fx.gain.setTargetAtTime(.12, t, .3);
      this.hn = { g, os: [o, o2] };
    } else if (!on && this.hn) {
      const h = this.hn; this.hn = null; h.g.gain.setTargetAtTime(0, t, .8); setTimeout(() => { for (const o of h.os) try { o.stop(); } catch (e) { /* stopped */ } }, 4000);
      if (this.fx) this.fx.gain.setTargetAtTime(.8, t + 1, .6); if (this.mus) this.mus.gain.setTargetAtTime(SET.mus ? .34 : 0, t + 1.5, .8);
    }
  },
  // a far, muffled report: heard through walls and across a yard, nothing more
  farShot() { const a = this.ac; if (!a) return; const t = a.currentTime; this.noise(.5, .35, 110, .8, 'lowpass', 0, this.out); this.voice(58, .45, 'sine', .14, 34, 0, this.out); },
  roomVoice(on) { const r = this.rm, a = this.ac; if (!r || !a) return; r.hg.gain.setTargetAtTime(on ? .008 : .035, a.currentTime, .25); r.dg.gain.setTargetAtTime(on ? 1 : 0, a.currentTime, on ? .5 : .9); },
  // footsteps that follow the ground: soft on sand, ringing on metal, a tap on stone
  foot(surf, k = 1) {
    if (!this.ac) return;
    if (this.spPlay('foot_' + (['sand', 'metal', 'wood'].includes(surf) ? surf : 'stone'), k)) return;
    if (surf === 'sand') this.noise(.09, .06 * k, 520, .7, 'lowpass');
    else if (surf === 'metal') { this.voice(1250 + Math.random() * 400, .06, 'triangle', .025 * k); this.noise(.04, .035 * k, 3400, 2); }
    else if (surf === 'wood') { this.voice(180 + Math.random() * 40, .05, 'sine', .05 * k); this.noise(.03, .03 * k, 1200, 1.2); }
    else this.noise(.045, .045 * k, 1600, 1.5);
  },
  // ambient beds by district: a looped noise layer each, mixed by where you are
  amb(w) {
    const a = this.ac; if (!a || a.state !== 'running') return;
    if (!this.ambL) {
      this.ambL = {};
      const layer = (type, f, q, lfo) => { const s = a.createBufferSource(); s.buffer = this.nb; s.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = a.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.fx); s.start(0, Math.random()); if (lfo) { const o = a.createOscillator(), og = a.createGain(); o.frequency.value = lfo; og.gain.value = f * .35; o.connect(og); og.connect(fl.frequency); o.start(); } g.src = s; return g; };
      this.ambL.city = layer('lowpass', 180, .7); this.ambL.ac = layer('bandpass', 1100, 8); this.ambL.creek = layer('lowpass', 420, .8, .13);
      this.ambL.souk = layer('bandpass', 650, 1.4, .9); this.ambL.desert = layer('bandpass', 380, .9, .07); this.ambL.storm = layer('bandpass', 700, .6, .21);
      for (const k in this.ambL) this.af('amb-' + k);
    }
    // the recorded beds sit at -24 dB RMS; REC is how loud each one plays at full weight
    const REC = { city: .55, ac: .3, creek: .5, souk: .45, desert: .45, storm: .8 };
    for (const k in this.ambL) {
      const L = this.ambL[k], o = this.AF['amb-' + k];
      if (!L.rec && o && o.buf) { L.rec = this.afLoop('amb-' + k, o.buf, L); try { L.src.stop(); } catch (e) { /* stopped */ } }
    }
    // N: the noise layers' levels at full weight; a recorded bed plays at REC instead
    const N = { city: .09, ac: .012, creek: .07, souk: .05, desert: .06, storm: .16 }, t = a.currentTime;
    const set = (k, v) => { const L = this.ambL[k]; L.gain.setTargetAtTime((L.rec ? REC[k] : N[k]) * v, t, .8); };
    set('city', w.city || 0); set('ac', w.city || 0); set('creek', w.creek || 0); set('souk', w.souk || 0); set('desert', w.desert || 0); set('storm', w.storm || 0);
  },
  gull() { const t = .0; this.voice(1900, .16, 'sine', .025, 2500, t); this.voice(2300, .2, 'sine', .02, 1700, t + .18); },
  putt() { for (let i = 0; i < 6; i++) this.noise(.06, .05, 90, 2, 'lowpass', i * .11); },
  hornFar(k = .5) { this.voice(392, .3, 'square', .03 * k); this.voice(470, .3, 'square', .026 * k); },
  // the call to prayer, carried on the air: a slow, soft line with an echo off the buildings
  adhan(v = .05) {
    const a = this.ac; if (!a) return;
    const g = a.createGain(); g.gain.value = v; const d = a.createDelay(1); d.delayTime.value = .42; const fb = a.createGain(); fb.gain.value = .38; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    g.connect(lp); lp.connect(this.out); lp.connect(d); d.connect(fb); fb.connect(d); d.connect(this.out);
    const line = [[62, 2.4], [64, .8], [65, 1.6], [64, .7], [62, 2.6], [0, .8], [62, 1.8], [65, 1.2], [67, 2.2], [65, .8], [64, 1], [62, 3]];
    let t = a.currentTime + .2;
    for (const [n, dur] of line) {
      if (n) { const o = a.createOscillator(), og = a.createGain(), vib = a.createOscillator(), vg = a.createGain(); o.type = 'sine'; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12); vib.frequency.value = 5.2; vg.gain.value = 5; vib.connect(vg); vg.connect(o.frequency);
        og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(1, t + .25); og.gain.setValueAtTime(1, t + dur - .3); og.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(og); og.connect(g); o.start(t); vib.start(t); o.stop(t + dur + .1); vib.stop(t + dur + .1); }
      t += dur;
    }
  },
  // the car radio: made-up stations, played by the same sequencer as the score
  STATIONS: ['Off', 'Creek 94.1', 'Gulf Drive 101', 'Dune Lo-fi 88.6'],
  // each station is a recorded CC0 track (MUSIC.md); its synthesised version below plays only if the file can't be loaded
  RADIO: [null, 'radio-creek', 'radio-gulf', 'radio-dune'],
  radio(st) {
    if (!this.ac) return; if (!this.rad) { this.rad = { st: 0, g: this.ac.createGain(), src: null }; this.rad.g.gain.value = .3; this.rad.g.connect(this.out); }
    const R = this.rad; if (R.st === st && (R.src || !st)) return;
    R.st = st; if (R.src) { const s = R.src; R.src = null; try { s.stop(); } catch (e) { /* done */ } }
    const n = this.RADIO[st]; if (!n) return;
    this.af(n).then(buf => { if (!buf || R.st !== st || R.src) return; R.src = this.afLoop(n, buf, R.g); });
  },
  radioPlay(s, t, spb) {
    const st = this.rad.st, mf = n => 440 * Math.pow(2, (n - 69) / 12), G2 = this.rad.g, i = s & 15, bar = s >> 4;
    const pl = (n, d, type, v, at = 0) => this.voice(mf(n), d, type, v, 0, t + at, G2);
    if (st === 1) { // the creek station: a plucked line in a hijaz mode over a hand drum
      const scale = [62, 63, 66, 67, 69, 70, 72, 74]; this.rad.m = this.rad.m ?? 3;
      if (i % 2 === 0) { this.rad.m = clamp(this.rad.m + (Math.random() < .5 ? -1 : 1) * (Math.random() < .7 ? 1 : 2), 0, 7); pl(scale[this.rad.m], .35, 'triangle', .09); }
      if (i === 0 || i === 6 || i === 10) this.noise(.18, .14, 110, 1.2, 'lowpass', t, G2);
      if (i === 4 || i === 12 || i === 14) this.noise(.05, .06, 2600, 2, 'bandpass', t, G2);
      if (i === 0) pl(50, spb * 14, 'sine', .05);
    } else if (st === 2) { // the night-drive station: octave bass, a square arpeggio, a drum machine
      const roots = [45, 41, 43, 40], r = roots[bar];
      pl(r + (i % 2 ? 12 : 0), spb * .9, 'sawtooth', .045);
      if (i % 2 === 0) pl(r + 24 + [0, 3, 7, 10][(i / 2) % 4], spb * 1.5, 'square', .02);
      if (i % 4 === 0) { this.voice(110, .15, 'sine', .14, 40, t, G2); }
      if (i === 4 || i === 12) this.noise(.12, .09, 1800, .8, 'bandpass', t, G2);
      if (i % 2 === 1) this.noise(.03, .02, 7000, 1, 'highpass', t, G2);
    } else if (st === 3) { // the lo-fi station: slow jazz chords and a little crackle
      const ch = [[57, 60, 64, 67], [50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59]][bar];
      if (i === 0) for (const n of ch) pl(n, spb * 15, 'triangle', .028);
      if (i === 8) pl(ch[0] - 12, spb * 6, 'sine', .06);
      if (i === 0 || i === 10) this.voice(70, .2, 'sine', .08, 40, t, G2); if (i === 4 || i === 12) this.noise(.08, .03, 2400, 1, 'bandpass', t, G2);
      if (Math.random() < .3) this.noise(.01, .012, 5000, 1, 'highpass', t + Math.random() * spb, G2);
    }
  },
  engine(on, sp) {
    if (!this.eng) return; const t = this.ac.currentTime;
    this.eng.g.gain.setTargetAtTime(on ? .035 + Math.min(sp, 420) / 420 * .06 : 0, t, .12);
    this.eng.o.frequency.setTargetAtTime(42 + Math.min(sp, 500) * .2 + (on ? 4 : 0), t, .08);
    this.eng.f.frequency.setTargetAtTime(260 + sp * 1.8, t, .1);
  },
  // the police: no siren that keeps sounding. A chase starting gets one soft, low two-note call, far off and filtered,
  // and then it's quiet; the flashing lights do the rest. Another call only after 20 seconds with no chase.
  siren(on, d = 300) {
    const a = this.ac; if (!a) return; const t = a.currentTime;
    if (!on) return;
    if (t - (this.sirSeen ?? -99) > 20 && !G.paused) {
      const k = clamp(1 - d / 1100, .25, 1);
      [[440, 0], [370, .32]].forEach(([f, dt]) => {
        const o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain(), t0 = t + dt;
        o.type = 'sine'; o.frequency.setValueAtTime(f, t0); lp.type = 'lowpass'; lp.frequency.value = 900;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.022 * k, t0 + .06); g.gain.exponentialRampToValueAtTime(.0001, t0 + .3);
        o.connect(lp); lp.connect(g); g.connect(this.fx); o.start(t0); o.stop(t0 + .35);
      });
    }
    this.sirSeen = t;
  },
  tick() {
    const a = this.ac; if (!a || a.state !== 'running') return;
    this.thTick(); this.cuTick();
    const spb = 60 / 88 / 4;
    while (this.nextT < a.currentTime + .25) { this.play(this.step, this.nextT, spb); this.nextT += spb; this.step = (this.step + 1) % 64; }
  },
  play(s, t, spb) {
    if (this.rad && this.rad.st) { if (this.afFail(this.RADIO[this.rad.st])) this.radioPlay(s, t, spb); return; }
    const m = this.mood; if (!m || this.TH.g || this.spk) return;   // the theme or the speakers playing: the mood music rests
    if (!this.afFail(this.cuWant() || '')) return;   // the cue plays; this is only the fallback
    const bar = s >> 4, i = s & 15;
    const prog = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]];
    const ch = prog[bar], mf = n => 440 * Math.pow(2, (n - 69) / 12), M = this.mus;
    if (i === 0) for (const n of ch) for (const dt of [-5, 5]) {
      const o = this.ac.createOscillator(), g = this.ac.createGain(), f = this.ac.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = mf(n); o.detune.value = dt; f.type = 'lowpass'; f.frequency.value = m >= 3 ? 1100 : 700;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.018, t + .7); g.gain.setValueAtTime(.018, t + spb * 14); g.gain.exponentialRampToValueAtTime(.0001, t + spb * 16 + .4);
      o.connect(f); f.connect(g); g.connect(M); o.start(t); o.stop(t + spb * 16 + .5);
    }
    if (m === 1) {
      if (i === 0 || i === 8) this.voice(mf(ch[0] - 24), spb * 7, 'triangle', .12, 0, t, M, .02);
      if (i % 4 === 2) this.voice(mf(ch[(s >> 2) % 3] + 12), .5, 'sine', .028, 0, t, M);
    } else {
      if (i % 2 === 0) this.voice(mf(ch[0] - 24 + (i === 14 ? 7 : 0)), spb * 1.6, 'triangle', .13, 0, t, M, .005);
      if (i % 2 === 1) this.noise(.03, .025, 8000, .7, 'highpass', t, M);
      if (i === 6 || i === 13) this.voice(mf(ch[1] + 12), .14, 'square', .018, 0, t, M);
      if (m >= 3) {
        if (i % 4 === 0) this.voice(130, .22, 'sine', .32, 38, t, M, .003);
        if (i === 4 || i === 12) this.noise(.14, .13, 1700, .8, 'bandpass', t, M);
        if (i % 2 === 0) this.noise(.02, .02, 9000, .7, 'highpass', t + spb / 2, M);
      }
    }
  }
};

/* ---------------- canvas, view and camera ---------------- */
const cv = $('game'), ctx = cv.getContext('2d', { alpha: false });
const lc = document.createElement('canvas'), lx = lc.getContext('2d');
const V = { W: 1, H: 1, dpr: 1, S: 1, LS: 3 };
const CAM = { x: 0, y: 0, view: 620, tview: 620, D: 1200, shake: 0, sx: 0, sy: 0, lock: false, tx: 0, ty: 0, speed: 4 };
let VIG = null;
function resize() {
  const d = Math.min(window.devicePixelRatio || 1, SET.hq ? 2 : 1.25);
  V.dpr = d; V.W = innerWidth; V.H = innerHeight;
  cv.width = Math.round(V.W * d); cv.height = Math.round(V.H * d);
  lc.width = Math.ceil(cv.width / V.LS); lc.height = Math.ceil(cv.height / V.LS);
  VIG = document.createElement('canvas'); VIG.width = 256; VIG.height = 256;
  const g = VIG.getContext('2d'), gr = g.createRadialGradient(128, 128, 60, 128, 128, 182);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}
addEventListener('resize', resize);
function viewScale() { return Math.min(V.W, V.H) / CAM.view; }
function worldTransform(c, k = 1) {
  const S = V.S * V.dpr / k;
  c.setTransform(S, 0, 0, S, (cv.width / k) / 2 - (CAM.x + CAM.sx) * S, (cv.height / k) / 2 - (CAM.y + CAM.sy) * S);
}
function viewBounds(m = 0) {
  const hw = V.W / 2 / V.S + m, hh = V.H / 2 / V.S + m;
  return { x0: CAM.x - hw, x1: CAM.x + hw, y0: CAM.y - hh, y1: CAM.y + hh };
}
function toScreen(x, y) { return [(x - CAM.x - CAM.sx) * V.S + V.W / 2, (y - CAM.y - CAM.sy) * V.S + V.H / 2]; }
function proj(x, y, z) { const k = CAM.D / (CAM.D - z); return [CAM.x + (x - CAM.x) * k, CAM.y + (y - CAM.y) * k]; }
function shake(a) { if (SET.shake) CAM.shake = Math.max(CAM.shake, a); }
function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } }

/* ---------------- lights ---------------- */
const LSPR = {};
function lightSprite(col) {
  if (LSPR[col]) return LSPR[col];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, rgba(col, 1)); gr.addColorStop(.3, rgba(col, .6)); gr.addColorStop(.65, rgba(col, .2)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return LSPR[col] = c;
}
const GSPR = {};
function glowSprite(col) {
  if (GSPR[col]) return GSPR[col];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.12, rgba(col, .95)); gr.addColorStop(.4, rgba(col, .3)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return GSPR[col] = c;
}
function glow(c, x, y, r, col, a = 1) { c.globalAlpha = a; c.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
let LIGHTS = [], LIGHTS_PREV = [];
function addLight(x, y, r, col, a = .8, cone = null, sp = .5) { LIGHTS.push({ x, y, r, col, a, cone, sp }); }
function renderLights(L) {
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over';
  lx.fillStyle = L.ambient; lx.fillRect(0, 0, lc.width, lc.height);
  worldTransform(lx, V.LS); lx.globalCompositeOperation = 'lighter';
  for (const l of LIGHTS) {
    lx.globalAlpha = Math.min(1, l.a); const s = lightSprite(l.col);
    if (l.cone != null) {
      lx.save(); lx.beginPath(); lx.moveTo(l.x, l.y); lx.arc(l.x, l.y, l.r, l.cone - l.sp, l.cone + l.sp); lx.closePath(); lx.clip();
      lx.drawImage(s, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); lx.restore();
    } else lx.drawImage(s, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  }
  lx.globalAlpha = 1; lx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(lc, 0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over';
}
function lightAt(L, x, y) {
  let v = L.amb;
  for (const l of LIGHTS_PREV) {
    const d = dist(x, y, l.x, l.y); if (d > l.r) continue;
    if (l.cone != null && Math.abs(angDiff(l.cone, Math.atan2(y - l.y, x - l.x))) > l.sp) continue;
    v += l.a * (1 - d / l.r) * 1.3;
  }
  return Math.min(1.4, v);
}

/* ---------------- particles and skid marks ---------------- */
const PT = [];
function puff(x, y, o) { if (PT.length > 600) PT.shift(); PT.push(Object.assign({ x, y, vx: 0, vy: 0, l: 0, L: 1, s: 6, s2: 0, c: '#ffffff', a: .6, add: false, dr: 2 }, o)); }
function ptStep(dt) {
  for (let i = PT.length - 1; i >= 0; i--) {
    const p = PT[i]; p.l += dt; if (p.l >= p.L) { PT.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-p.dr * dt); p.vx *= f; p.vy *= f;
  }
}
function ptDraw(c, add) {
  for (const p of PT) {
    if (p.add !== add) continue; const t = p.l / p.L, s = lerp(p.s, p.s2 || p.s, t);
    if (add) glow(c, p.x, p.y, s, p.c, p.a * (1 - t));
    else { c.globalAlpha = p.a * (1 - t); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, s, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
}
const SKID = [];
function skid(x0, y0, x1, y1, a = .35) { if (SKID.length > 500) SKID.shift(); SKID.push({ x0, y0, x1, y1, a, t: 0 }); }
function skidDraw(c, dt) {
  c.lineCap = 'round'; c.lineWidth = 4;
  for (let i = SKID.length - 1; i >= 0; i--) {
    const s = SKID[i]; s.t += dt; const a = s.a * (1 - s.t / 14); if (a <= 0) { SKID.splice(i, 1); continue; }
    c.strokeStyle = 'rgba(10,10,12,' + a + ')'; c.beginPath(); c.moveTo(s.x0, s.y0); c.lineTo(s.x1, s.y1); c.stroke();
  }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
