'use strict';
/* Past Due (the new Part 2), Chapter 1: A Room to Chill. Leo lands in Bangalore, takes a taxi to the tower, the lift to
   floor 7, and Rayan's character opens the yellow door. Then free time in Rayan's room, as it is on rayanupadhyay.com,
   until it's past midnight and Leo dozes off on the beanbag.
   It runs beside the old Part 2 (js/part2.js, untouched): its own scenes on the 3D renderer, first-person walking in
   metres, and clicking things with the crosshair or a tap, the way the site does. The room itself is the site's own
   scene (js/pdroomdata.js, loaded only when Past Due starts), drawn the way the site draws it (js/pdroom.js). */

const PD = {
  on: false, run: 0, sc: null, cam: null, where: '', x: 0, z: 0, eye: 1.6, yaw: 0, pitch: 0, hr: 17.5, rate: 2 / 60,
  sit: false, lock: false, free: false, hover: null, hoverT: 0, stepT: 0, noLock: false, ended: false, told: {}
};
const PD_SAVE = () => store.get('pd', { cp: 0, started: false, done: false });
const pdSaveSet = o => store.set('pd', Object.assign(PD_SAVE(), o));
LOOK.cabbie = { name: 'Cab driver', skin: '#9c6a46', hair: '#141414', top: '#e9e6dc', top2: '#d6d2c4', legs: '#2c2c34', col: '#ffd23f' };

// what the site's companion says, from its own pools (RUFP): only the lines this chapter uses
const PD_LINES = {
  knock: 'Knock knock. It’s Rayan’s room. He said we could go in',
  yawn1: ['Past midnight on that clock. Yawn…', 'Look at the wall clock. That’s late. Yawn…', 'After midnight already? Yawn…', 'The clock says it’s very late. Yawn…'],
  bean: ['Beanbag time', 'Sitting down. You stand very still', 'The beanbag fits me. Somehow'],
  buildFirst: ['A block! Keep going. Then it’s my turn', 'First block! I’ll put one next to it', 'A block. Good start', 'Ooh, a block. My turn after yours'],
  buildMine: ['My turn. There', 'There. Your go', 'One for me. Back to you', 'Placed. Your move'],
  buildTall: 'That tower’s tall enough. Gravity has opinions',
  window: ['Bangalore’s out there. That’s the real sky', 'Watching the city. It’s my hobby'],
  windowNight: 'Bangalore’s asleep. Mostly',
  paper: 'Rayan and Sankar Balasubramanian wrote this. I just hold it',
  poke: 'I’m Rayan’s character, not Rayan. I was built from his photo'
};
const pdPick1 = a => Array.isArray(a) ? a[Math.random() * a.length | 0] : a;
// the build corner's challenges, as on the site (RUF_CHAL): the cells bottom-up as [i, j, h], the start line and the end line
const PD_CHAL = {
  tower: [[0, 1, 2, 3, 4].map(h => [3, 3, h]), 'Challenge: a tower, five blocks high, in the middle. You place one, I place one', 'A tower! Five high. Gravity let us off'],
  bridge: [[[1, 3, 0], [5, 3, 0], [1, 3, 1], [5, 3, 1], [1, 3, 2], [2, 3, 2], [3, 3, 2], [4, 3, 2], [5, 3, 2]], 'Challenge: a bridge. Two pillars, then the deck. I’ll do the floaty bits', 'A bridge! Something tiny could walk across that'],
  house: [(() => { const c = []; [0, 1].forEach(h => { for (let i = 2; i <= 4; i++) for (let j = 2; j <= 4; j++) if ((i !== 3 || j !== 3) && !(h === 0 && i === 3 && j === 2)) c.push([i, j, h]); }); for (let i = 2; i <= 4; i++) for (let j = 2; j <= 4; j++) c.push([i, j, 2]); return c; })(), 'Challenge: a house with a door and a roof. You place one, I place one', 'A house! It has a door and everything']
};
// the desk drawers' cards, word for word from the site (DRW_DEF)
const PD_DRW = [
  { name: 'Top drawer · Mandalink', items: [
    ['Mandalink, version one', 'The first Mandalink was one Python and Streamlit app, with AI hints through Groq and Mandarin audio from Edge text-to-speech. Every click reran the whole script, so Rayan rewrote it as a React front end on a Java Spring Boot API with PostgreSQL. That’s what runs at mandalink.org.'],
    ['Radical flashcards', 'Mandalink teaches Mandarin from its building blocks: the 214 Kangxi radicals first, then up to 5,000 characters. Spot the radical and you get a clue to the meaning of a character you’ve never seen.'],
    ['A Chinese notebook', 'Seven years of Chinese and counting: roughly HSK 4 to 5, with a vocabulary of more than 2,500 words.']] },
  { name: 'Middle drawer · AgriBridge', items: [
    ['Notes from Karnataka', 'Rayan validated AgriBridge with NABARD and three Farmer Producer Organisations in Karnataka. Early results suggest around a 10% rise in income.'],
    ['A UN badge', 'He presented AgriBridge online at the 64th UN Commission for Social Development (New York) as a 1M1B Changemaker.']] },
  { name: 'Bottom drawer · papers and awards', items: [] }
];
// labels the site makes on the fly, and a line for the things whose real version lives on the site
const PD_LABEL = { wallclock: 'The wall clock', rufchal: 'Build challenge', deskphone: 'The phone on the desk', voicemail: 'Voicemail', batfig: 'A figure on the top shelf', door: 'The door', beanbag: 'The beanbag' };
const PD_NOTE = {
  screen: 'RayanOS, the laptop’s desktop, opens here on rayanupadhyay.com.', builder: 'The block builder is a game on rayanupadhyay.com.',
  radicals: 'Find the radical is a Mandalink game on rayanupadhyay.com.', map: 'AgriBridge across India: the map lights up state by state on rayanupadhyay.com.',
  apk: 'The AgriBridge Android app downloads from rayanupadhyay.com.', abapp: 'A mockup of the AgriBridge app opens on rayanupadhyay.com.',
  chat: 'A walkie-talkie. It’s quiet tonight.', alexa: 'A smart speaker on the shelf.', batfig: 'A little figure on the top shelf.',
  deskphone: 'A phone on the desk.', voicemail: 'An answering machine on the desk.', swim: 'Rayan’s swimming medals.',
  atticdoor: 'A cord hanging from the ceiling, to the attic.', counter: 'The visitor counter over the door.', alexa2: ''
};
const pdEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- Past Due's own title screen (the app at pastdue/index.html) ---------- */
// the Android app's file, once it's on rayanupadhyay.com; until then the Install panel only offers the browser's install
const PD_APK = null;
function pdMenu() {
  const d = PD_SAVE(), mid = d.started && !d.done;
  $('mCont').classList.toggle('hide', !mid);
  $('mContS').textContent = mid ? 'Chapter 1 · ' + ['The taxi', 'Floor 7', 'Rayan’s room'][d.cp || 0] : '';
  $('mNewS').textContent = d.done ? 'Chapter 1 played · Chapter 2 is on its way' : '';
  document.querySelectorAll('[data-act="install"]').forEach(b => b.classList.toggle('hide', !document.querySelector('link[rel="manifest"]')));
}
function pdGo(cp) { $('panel').classList.add('hide'); stampTo(() => startChapter(0, cp, 'pd')); }
function pdMenuAct(a) {
  const d = PD_SAVE();
  switch (a) {
    case 'pdcont': pdGo(d.cp || 0); return true;
    case 'pdnew': if (d.started && !d.done && !confirm('Start again? Your checkpoint will be replaced.')) return true; pdSaveSet({ cp: 0, started: true, done: false }); pdGo(0); return true;
    case 'pdch': panel('<h3>Chapters</h3><div class="chl"><button class="chb" data-act="pdnew"><span>Chapter 1</span><b>A Room to Chill</b><small>Bangalore</small></button><button class="chb" disabled><span>Chapter 2</span><b>The Knock</b><small>On its way</small></button></div><button class="pbtn" data-act="close">Back</button>'); return true;
    case 'story': panel('<h3>The story</h3><div class="sty"><p>Past Due is set in the world of rayanupadhyay.com. You don’t need to have played Paid in Full.</p><p>Leo is back in Bangalore. Rayan’s character meets him at the tower on the lake road and lets him into Rayan’s room on floor 7, the top floor. Rayan isn’t there. The room is.</p><p>Chapter 1 is out now. Chapter 2, The Knock, is on its way.</p></div><button class="pbtn" data-act="close">Back</button>'); return true;
    case 'controls': panel('<h3>Controls</h3><div class="ctl"><div><h4>Keyboard and mouse</h4><p><kbd>WASD</kbd> walk · mouse to look (click to start)<br>Click or <kbd>E</kbd> to use what’s under the dot<br><kbd>Enter</kbd> next line · <kbd>X</kbd> skip scene · <kbd>Esc</kbd> pause</p></div><div><h4>Touch</h4><p>Drag on the left half to walk. Drag on the right half to look, and tap there to use what you’re looking at. <b>Action</b> uses it too. Tap to read on.</p></div><div><h4>Controller</h4><p>Left stick walk · right stick look · <b>A</b> use · <b>Start</b> pause</p></div></div><button class="pbtn" data-act="close">Done</button>'); return true;
    case 'settings': {
      const row = (k, l) => `<label class="tog" tabindex="0"><span>${l}</span><input type="checkbox" data-set="${k}" ${SET[k] ? 'checked' : ''}><i></i></label>`;
      const seg = R3.ok ? ['auto', 'low', 'medium', 'high'].map(k => `<button class="seg ${R3.pref === k ? 'on' : ''}" data-gfx="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('') : '';
      panel(`<h3>Settings</h3><label class="tog"><span>Look speed</span><input class="rng" type="range" min=".4" max="2.2" step=".1" value="${SET.sens}" data-sens></label>${row('invert', 'Invert look')}${row('snd', 'Sound')}${row('mus', 'Music')}${R3.ok ? `<div class="tog"><span>Graphics</span><span class="segs">${seg}</span></div>` : ''}<button class="pbtn ghost" data-act="pdreset">Reset Past Due</button><button class="pbtn" data-act="close">Done</button>`);
      return true;
    }
    case 'pdreset': if (confirm('Erase your Past Due progress?')) { store.set('pd', { cp: 0, started: false, done: false }); $('panel').classList.add('hide'); showMenu(); } return true;
    case 'install': {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/.test(navigator.userAgent);
      let h = '<h3>Install</h3>';
      if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) h += '<p>You are already playing the installed app.</p>';
      else if (ios) h += '<p>On iPhone or iPad:</p><ol class="steps"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (the square with an arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><p>Past Due opens full screen from your home screen, as its own app, and works offline.</p>';
      else {
        if (droid && PD_APK) h += `<p>Get the Android app:</p><a class="pbtn" href="${PD_APK}" download>Download for Android</a><p class="dim">Open the file and allow your browser to install apps if it asks.</p>`;
        if (window.__bip) h += '<p>' + (droid && PD_APK ? 'Or install' : 'Install') + ' it straight from this page, as its own app.</p><button class="pbtn ghost" data-act="bip">Install from the browser</button>';
        else h += '<p>Use the install icon in Chrome or Edge’s address bar' + (droid ? ', or <b>Add to Home screen</b> in the browser’s menu' : '') + '. Past Due installs as its own app, separate from Paid in Full.</p>';
      }
      panel(h + '<button class="pbtn ghost" data-act="close">Close</button>'); return true;
    }
  }
  return false;
}

/* ---------- starting and stopping ---------- */
function pdLoadData() {
  return new Promise((res, rej) => {
    if (typeof PD_ROOM !== 'undefined') return res();
    const s = document.createElement('script'); s.src = (document.querySelector('meta[name="pif-app"]') ? '../' : '') + 'js/pdroomdata.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}
function pdUI() {
  if ($('pdDot')) return;
  const st = document.createElement('style');
  st.textContent = 'body.pd #debt,body.pd #tr,body.pd #br,body.pd #xh,body.pd #lockHint{display:none!important}body.pd #btns .tb:not(#bAct){display:none!important}' +
    '#pdDot{position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px rgba(0,0,0,.55);z-index:3;pointer-events:none;transition:transform .15s}' +
    '#pdDot.on{transform:scale(1.8);background:#ffd36a}#pdTip{position:fixed;left:50%;top:calc(50% + 16px);transform:translateX(-50%);max-width:calc(100vw - 32px);padding:5px 11px;border-radius:9px;background:rgba(10,12,20,.72);color:#fff;font:600 14px Barlow,sans-serif;text-align:center;z-index:3;pointer-events:none}' +
    '#pdHint{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:calc(100vw - 32px);color:rgba(255,255,255,.6);font:500 12px Barlow,sans-serif;text-align:center;z-index:3;pointer-events:none}' +
    'body:not(.pd) #pdDot,body:not(.pd) #pdTip,body:not(.pd) #pdHint,body.cine #pdDot,body.cine #pdTip,body.cine #pdHint,body.paused #pdDot,body.paused #pdTip,body.touch #pdHint{display:none}' +
    '.pdfl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0 14px}.pdfl .pbtn{width:64px;min-width:0;margin:0}.pdnote{opacity:.7;font-size:.92em}';
  document.head.appendChild(st);
  for (const id of ['pdDot', 'pdTip', 'pdHint']) { const d = document.createElement('div'); d.id = id; d.className = 'hide'; document.body.appendChild(d); }
  // a short tap on the look pad uses what's under the finger
  const pad = $('lookpad'); let t0 = 0, x0 = 0, y0 = 0;
  pad.addEventListener('pointerdown', e => { t0 = performance.now(); x0 = e.clientX; y0 = e.clientY; });
  pad.addEventListener('pointerup', e => { if (PD.on && PD.free && performance.now() - t0 < 320 && Math.hypot(e.clientX - x0, e.clientY - y0) < 12) pdUse(e.clientX, e.clientY); });
  document.addEventListener('pointerlockerror', () => { PD.noLock = true; });
  // without pointer lock (some browsers, embedded views), a click uses what's under the mouse
  document.addEventListener('mousedown', e => { if (PD.on && PD.free && PD.noLock && !IN.touch && e.button === 0 && e.target === $('gl') && !G.paused && !G.scene) pdUse(e.clientX, e.clientY); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-pdf]'); if (b) pdFloor(b.dataset.pdf); });
}
async function pdStart(i, cp) {
  abortWaits(); const run = ++G.run; PD.run = run;
  hideOverlays(); hideDlg(); G.mode = 'play'; G.paused = false; G.failed = false; G.won = false; G.scene = false; G.flags = {}; G.ch = 0; G.cp = cp || 0; G.card = null; G.level = null; SKIP.on = false; G.free = false; G.memory = false;
  document.body.classList.remove('cine', 'carded', 'menu', 'paused', 'p2', 'memory'); document.body.classList.add('pd');
  G.debt = G.debtShown = 0; G.obj = ''; AU.init(); AU.mood = 0; AU.amb({}); if (AU.rad) AU.radio(0);
  pdSaveSet({ cp: G.cp, started: true, done: false });
  pdUI(); Object.assign(PD, { on: true, sc: null, free: false, sit: false, lock: false, ended: false, told: {}, hover: null });
  if (!R3.ok || !R3.T3) { await until(() => R3.ok || R3.err || G.run !== run).catch(() => { }); }
  if (!R3.ok) { panel('<h3>Past Due needs 3D</h3><p>This browser couldn’t start WebGL, which Past Due is drawn with.</p><button class="pbtn" data-act="menu">Title screen</button>'); return; }
  try { await pdLoadData(); } catch (e) { panel('<h3>Couldn’t load the room</h3><p>Check the connection and try again.</p><button class="pbtn" data-act="menu">Title screen</button>'); return; }
  if (G.run !== run) return;
  pdCam(); pdRoomInit();
  pdChapter1(G.cp).catch(e => { if (e !== FAILSYM) console.error(e); });
}
function pdStop() {
  if (!PD.on) return; PD.on = false; PD.free = false; PD.sc = null; pdLofi(false); clearTimeout(PD.turnT);
  document.body.classList.remove('pd'); for (const id of ['pdDot', 'pdTip', 'pdHint']) if ($(id)) $(id).classList.add('hide');
}
function pdCam() {
  if (PD.cam) return; const T = R3.T3;
  PD.cam = new T.PerspectiveCamera(68, 1, .05, 600); PD.cam.rotation.order = 'YXZ';
}
// the canvas textures drawn here are sRGB, like the site's
function pdTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = R3.ctex(c, rep); t.userData.cv = c; return t; }

/* ---------- the room: the site's scene, and its moving parts ---------- */
function pdRoomInit() {
  if (PD.room) return; const T = R3.T3;
  const root = pdRoomLoad(T, R3.rnd, PD_ROOM.scene); const R = PD.room = { root, eggs: {}, marks: [], drw: [], lights: {}, list: [] };
  root.userData.tm = T.NoToneMapping; root.userData.sh = true;
  // the site freezes the matrices of things that never move; here some of them do (the door, the platter, the drawers, the rings)
  const LIN = T.LinearSRGBColorSpace, hex = c => c.getHex(LIN);
  root.traverse(o => {
    o.matrixAutoUpdate = true;
    const u = o.userData || {};
    if (u.door && o.parent && !R.door) R.door = o.parent;
    if (u.base != null) { if (u.vaultOnly) o.visible = false; R.marks.push(o); }
    if (u.egg && !(o.parent && o.parent.userData && o.parent.userData.egg === u.egg)) (R.eggs[u.egg] = R.eggs[u.egg] || []).push(o);
    if (o.isHemisphereLight) R.lights.hemi = o; else if (o.isAmbientLight) R.lights.amb = o;
    else if (o.isDirectionalLight) { if (o.position.y > 5) R.lights.sun = o; else R.lights.rsun = o; }
    else if (o.isPointLight) { const p = o.position; if (Math.abs(p.x + 4.55) < .1) R.lights.lamp = o; else if (Math.abs(p.x) < .1 && Math.abs(p.y - 2.3) < .2 && Math.abs(p.z - .2) < .2) R.lights.pend = o; }
    const m = o.material;
    if (o.isPoints && m && m.color && hex(m.color) === 0xFFF3B0) R.starP = m;
    if (o.isMesh && m && m.isMeshBasicMaterial && m.color && hex(m.color) === 0xFFF3B0) R.starM = m;
    if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && Math.abs(o.position.y - 2.4) < .15 && Math.abs(o.position.x) < .05) R.bulb = o;
    if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 1.9 && Math.abs(o.position.x - 5.3) < .05) R.sky = o;
    if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') { const g = o.geometry.parameters; if (Math.abs(g.width - .03) < 1e-3 && Math.abs(g.height - .02) < 1e-3 && Math.abs(g.depth - .22) < 1e-3) R.arm = o; }
    if (o.isMesh && m && m.isMeshBasicMaterial && m.transparent && o.geometry.type === 'BufferGeometry' && !o.isInstancedMesh && o.geometry.attributes.position && o.geometry.attributes.position.count === 24) R.beam = o;
    if (o.isPoints && m && m.opacity > .3 && m.opacity < .7 && hex(m.color) !== 0xFFF3B0) R.dust = o;
    if (o.isSprite) R.list.push(o);
  });
  R.door.rotation.y = 0;
  R.vinyl = (R.eggs.scratch || [])[0];
  const sw = (R.eggs.switch || [])[0]; if (sw) R.toggle = sw.children.find(c => c.geometry && c.geometry.parameters && Math.abs(c.geometry.parameters.height - .06) < 1e-3);
  // the drawers (their open position slides them out towards the room)
  for (let i = 0; i < 3; i++) { const g = (R.eggs['drw:' + i] || [])[0]; R.drw[i] = { g, z0: g ? g.position.z : 0, cur: 0, tgt: 0 }; }
  // the clock: its face redrawn for the game's time, and its red second hand
  const ck = (R.eggs.wallclock || [])[0];
  if (ck) { R.clockFace = ck.children.find(c => c.isMesh); R.clockHand = ck.children.find(c => !c.isMesh); R.clockTex = pdTex(256, 320, () => { }); R.clockFace.material.map = R.clockTex; R.clockFace.material.needsUpdate = true; }
  if (R.sky) { R.skyTex = pdTex(480, 560, () => { }); R.sky.material.map = R.skyTex; R.sky.material.needsUpdate = true; }
  if (R.lights.rsun) root.add(R.lights.rsun.target);
  // the build corner: the blocks already there (the site's starter block) tell it what's taken
  const bg = (R.eggs.rufbuild || [])[0]; R.build = { g: bg, n: 7, c: .14, x: -4.05, z: 4.1, occ: new Set(), h: {}, list: 0, ims: [], goal: null, ci: -1, turnN: 0 };
  if (bg) {
    const S = 7 * .14, m4 = new T.Matrix4(), v = new T.Vector3();
    for (const c of bg.children) if (c.isInstancedMesh) { if (c.material.transparent) R.build.gh = c; else R.build.ims.push(c); }
    for (const im of R.build.ims) for (let k = 0; k < im.count; k++) {
      im.getMatrixAt(k, m4); v.setFromMatrixPosition(m4); const i = Math.floor((v.x + S / 2) / .14), j = Math.floor((v.z + S / 2) / .14), h = Math.round((v.y - .012) / .14 - .5);
      R.build.occ.add(i + ',' + j + ',' + h); R.build.h[i + ',' + j] = Math.max(R.build.h[i + ',' + j] || 0, h + 1); R.build.list++;
    }
  }
  // the beanbag has no tag on the site: it's the about section's group near the back wall
  R.bean = [-.9, -3.72];
  // Rayan's character, the game's own model of it at the site's size (1.5 m)
  const was = R3.dynGroup, hold = new T.Group(); R3.dynGroup = hold; const e = R3.blocky({ look: LOOK.boss }); R3.dynGroup = was;
  e.o.scale.setScalar(1.5 / 1.8 / M8); root.add(e.o); e.o.traverse(o => { o.userData.ruf = true; });
  PD.ruf = { e, x: -.6, z: 6, yaw: 0, mode: 'stand', tgt: null, face: null, walk: 0, act: null, actT: 0, hidden: false };
  PD.hr = 17.5; pdPhase(true); pdClock(true);
}
function pdPhaseOf(t) { return t < 5 || t >= 19.5 ? 'night' : t < 7 ? 'dawn' : t < 17 ? 'day' : 'dusk'; }
// the window's painted sky (the site's drawSky, on the game's clock)
function pdSky() {
  const R = PD.room; if (!R.skyTex) return; const g = R.skyTex.userData.cv.getContext('2d'), w = 480, h = 560, t = PD.hr, phase = pdPhaseOf(t);
  const cols = { night: ['#060B24', '#1B2350'], dawn: ['#5B5BA8', '#F6A57A'], day: ['#3E8EDE', '#BFE3FF'], dusk: ['#3B3478', '#F28C5B'] }[phase];
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (phase === 'night') { for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${.3 + Math.random() * .7})`; g.fillRect(Math.random() * w, Math.random() * h * .75, 2, 2); } g.fillStyle = '#F4F1E4'; g.beginPath(); g.arc(340, 130, 34, 0, 7); g.fill(); g.fillStyle = cols[0]; g.beginPath(); g.arc(356, 120, 30, 0, 7); g.fill(); }
  else {
    const f = phase === 'day' ? (t - 7) / 10 : phase === 'dawn' ? (t - 5) / 2 : (t - 17) / 2.5;
    const sx = phase === 'day' ? 60 + f * 360 : phase === 'dawn' ? 120 + f * 60 : 260 + f * 120, sy = phase === 'day' ? 90 + Math.pow(f - .5, 2) * 500 : phase === 'dawn' ? 400 - f * 180 : 240 + f * 200;
    g.fillStyle = phase === 'day' ? '#FFF4C2' : '#FFC06A'; g.beginPath(); g.arc(sx, sy, 34, 0, 7); g.fill();
  }
  g.fillStyle = phase === 'day' ? '#4F7A55' : phase === 'night' ? '#0A0E1C' : '#2A2440';
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, 440); for (let x = 0; x <= w; x += 40) g.lineTo(x, 430 + Math.sin(x / 55) * 22 + (x % 80 ? 8 : -6)); g.lineTo(w, h); g.fill();
  if (phase === 'night' || phase === 'dusk') { g.fillStyle = 'rgba(255,214,120,.9)'; for (let i = 0; i < 26; i++) g.fillRect(Math.random() * w, 470 + Math.random() * 80, 3, 3); }
  R.skyTex.needsUpdate = true;
}
// the light through the window (the site's roomLight), for the game's hour
function pdPhase(force) {
  const R = PD.room, T = R3.T3, t = PD.hr, ph = pdPhaseOf(t), L = R.lights.rsun;
  if (!force && ph === R.ph && Math.abs(t - (R.lastSky || 0)) < .17) return;
  R.lastSky = t; pdSky(); if (!L) return;
  const elev = ph === 'day' ? .55 + Math.sin(clamp((t - 7) / 10, 0, 1) * Math.PI) * .45 : ph === 'night' ? .7 : .22, dir = new T.Vector3(-1, -elev, (t - 12) * .03).normalize();
  L.color.setHex(ph === 'day' ? 0xFFF1D8 : ph === 'night' ? 0x8AA0E0 : 0xFFA860, T.LinearSRGBColorSpace); L.intensity = (ph === 'day' ? .45 : ph === 'night' ? .12 : .5) * Math.PI;
  L.target.position.copy(L.position).addScaledVector(dir, 5); L.target.updateMatrixWorld();
  if (R.beam) {
    const wc = [[5, 1.1, 2.2], [5, 1.1, 3.6], [5, 2.5, 3.6], [5, 2.5, 2.2]], fl = wc.map(([x, y, z]) => { const k = y / -dir.y; return [x + dir.x * k, .01, z + dir.z * k]; });
    const P = [], U = [], quad = (a, b, c, d, va, vb) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); U.push(0, va, 1, va, 1, vb, 0, va, 1, vb, 0, vb); };
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; quad(wc[k], wc[n], fl[n], fl[k], 1, 0); }
    const g = R.beam.geometry; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeBoundingSphere();
    R.beam.material.opacity = ph === 'day' ? .035 : ph === 'night' ? .01 : .03; R.beam.material.color.setHex(ph === 'night' ? 0x8AA0E0 : ph === 'day' ? 0xFFFFFF : 0xFFB070, T.LinearSRGBColorSpace);
  }
  if (R.dust) R.dust.material.opacity = ph === 'night' ? .15 : .55;
  for (const s of R.list) s.material.opacity = ph === 'day' ? .3 : .65;
  R.ph = ph;
}
// the wall clock's face (the site's clockDraw): the hands show the game's time
function pdClock(force) {
  const R = PD.room; if (!R.clockTex) return; const mins = Math.floor(PD.hr * 60) % 1440; if (!force && mins === R.ckM) return; R.ckM = mins;
  const g = R.clockTex.userData.cv.getContext('2d'), cx = 128, cy = 128, Rr = 118; g.clearRect(0, 0, 256, 320);
  g.fillStyle = '#16181D'; g.beginPath(); g.arc(cx, cy, Rr + 8, 0, 7); g.fill(); g.fillStyle = '#FBFAF6'; g.beginPath(); g.arc(cx, cy, Rr, 0, 7); g.fill();
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, big = i % 5 === 0, r0 = big ? Rr - 16 : Rr - 8; g.strokeStyle = big ? '#16181D' : '#9A9CA4'; g.lineWidth = big ? 4 : 1.5; g.beginPath(); g.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0); g.lineTo(cx + Math.sin(a) * (Rr - 3), cy - Math.cos(a) * (Rr - 3)); g.stroke(); }
  g.fillStyle = '#16181D'; g.font = '700 22px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [12, 3, 6, 9].forEach((n, i) => { const a = i * Math.PI / 2; g.fillText(String(n), cx + Math.sin(a) * (Rr - 34), cy - Math.cos(a) * (Rr - 34)); });
  const h = Math.floor(mins / 60) % 12, m = mins % 60;
  const hand = (a, len, wd) => { g.strokeStyle = '#16181D'; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - Math.sin(a) * 12, cy + Math.cos(a) * 12); g.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); g.stroke(); };
  hand((h + m / 60) / 12 * Math.PI * 2, Rr * .5, 9); hand(m / 60 * Math.PI * 2, Rr * .76, 6);
  g.fillStyle = '#16181D'; g.beginPath(); if (g.roundRect) g.roundRect(28, 262, 200, 46, 12); else g.rect(28, 262, 200, 46); g.fill();
  g.fillStyle = '#FFC93C'; g.font = '700 13px Barlow, sans-serif'; g.fillText('BANGALORE', 128, 276); g.fillStyle = '#FBFAF6'; g.font = '700 19px Barlow, sans-serif'; g.fillText(pdTime(), 128, 296);
  R.clockTex.needsUpdate = true;
}
function pdTime() { const mins = Math.floor(PD.hr * 60) % 1440, h = Math.floor(mins / 60), m = mins % 60; return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); }
// the light switch (the site's flipLights): the room goes dark and the stars on the ceiling glow
function pdLights() {
  const R = PD.room, L = R.lights; R.night = !R.night; pdTone(R.night ? 180 : 260, .06, 'square', .08);
  if (R.toggle) R.toggle.position.y = R.night ? -.03 : .03;
  const PI = Math.PI, f = { h: L.hemi.intensity, a: L.amb.intensity, s: L.sun.intensity, p: L.pend.intensity, l: L.lamp.intensity, o: R.starM ? R.starM.opacity : 0 };
  const t = R.night ? { h: .05 * PI, a: .02 * PI, s: 0, p: 0, l: 1.3 * PI, o: 1 } : { h: .55 * PI, a: .18 * PI, s: .7 * PI, p: .6 * PI, l: .9 * PI, o: 0 };
  if (R.bulb) R.bulb.material.color.setHex(R.night ? 0x3a3a3a : 0xFFE7B8, R3.T3.LinearSRGBColorSpace);
  R.tw = { t: 0, d: RM ? .001 : .7, f, to: t };
}
function pdTone(f, d, type, v, f2) { AU.voice(f, d, type, v, f2 || 0); }

/* ---------- lo-fi from the speakers (the site's startLofi, on the game's audio) ---------- */
function pdLofi(on) {
  const a = AU.ac;
  if (!on) { const l = PD.lofi; PD.lofi = null; if (l && a) { l.bus.gain.cancelScheduledValues(a.currentTime); l.bus.gain.setValueAtTime(l.bus.gain.value, a.currentTime); l.bus.gain.linearRampToValueAtTime(0, a.currentTime + .8); clearInterval(l.timer); setTimeout(() => { try { l.crackle.stop(); l.bus.disconnect(); } catch (e) { /* gone */ } }, 1000); } return; }
  if (PD.lofi || !a) return;
  const bus = a.createGain(); bus.gain.setValueAtTime(0, a.currentTime); bus.gain.linearRampToValueAtTime(.55, a.currentTime + 1.5); bus.connect(AU.fx);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; lp.connect(bus);
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12), chords = [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 55, 59, 62]];
  const beat = 60 / 74; let next = a.currentTime + .1, step = 0;
  const env = (node, t, peak, att, dec) => { node.gain.setValueAtTime(.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + att); node.gain.exponentialRampToValueAtTime(.0001, t + att + dec); };
  const pad = (f, t, d) => [0, 4].forEach(det => { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; env(g, t, .045, .4, d); o.connect(g); g.connect(lp); o.start(t); o.stop(t + d + .6); });
  const pluck = (f, t) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; env(g, t, .06, .01, .5); o.connect(g); g.connect(lp); o.start(t); o.stop(t + .6); };
  const kick = t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(45, t + .15); env(g, t, .2, .025, .3); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .3); };
  const hiss = (t, fr, vol, dec) => { const s = a.createBufferSource(); s.buffer = AU.nb; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; const g = a.createGain(); env(g, t, vol, .002, dec); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dec + .05); };
  const crackle = a.createBufferSource(); crackle.buffer = AU.nb; crackle.loop = true; const cf = a.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 3000; const cg = a.createGain(); cg.gain.value = .012; crackle.connect(cf); cf.connect(cg); cg.connect(bus); crackle.start();
  const timer = setInterval(() => {
    while (next < a.currentTime + .4) {
      const bar = Math.floor(step / 8) % 4, p8 = step % 8, t = next + (p8 % 2 ? beat * .08 : 0);
      if (p8 === 0) chords[bar].forEach(m => pad(mtof(m), t, beat * 4));
      if (p8 === 0 || p8 === 5) kick(t);
      if (p8 === 4) hiss(t, 900, .035, .22);
      if (p8 === 3 || p8 === 6) pluck(mtof(chords[bar][Math.floor(Math.random() * 4)] + 12), t);
      next += beat / 2; step++;
    }
  }, 100);
  PD.lofi = { bus, timer, crackle };
}

/* ---------- the taxi from the airport ---------- */
function pdTaxiBuild() {
  const T = R3.T3, sc = new T.Scene(), S = { sc, move: [], v: 0, d: 0, total: 224 };
  sc.userData.tm = T.ACESFilmicToneMapping; sc.userData.exp = 1.05;
  sc.background = pdTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2B2660'); gr.addColorStop(.55, '#7A4A78'); gr.addColorStop(1, '#F28C5B'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  sc.fog = new T.Fog(0x7a5a78, 40, 230);
  sc.add(new T.HemisphereLight(0xffd8c0, 0x2a2238, 1.3)); const sun = new T.DirectionalLight(0xffa860, 1.6); sun.position.set(-40, 18, -60); sc.add(sun);
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
  // the road scrolls; buildings, lamps and traffic slide past and wrap round
  const roadT = pdTex(128, 512, (g, w, h) => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = '#d8d4c4'; for (let y = 0; y < h; y += 128) { g.fillRect(w / 2 - 2, y, 4, 64); } g.fillRect(4, 0, 3, h); g.fillRect(w - 7, 0, 3, h); }, true);
  roadT.repeat.set(1, 30); const road = new T.Mesh(new T.PlaneGeometry(14, 480), std(0xffffff, { map: roadT, roughness: .9 })); road.rotation.x = -Math.PI / 2; road.position.z = -200; sc.add(road); S.roadT = roadT;
  for (const sx of [-1, 1]) { const pv = new T.Mesh(new T.BoxGeometry(5, .16, 480), std(0x5a5650)); pv.position.set(sx * 9.5, .08, -200); sc.add(pv); }
  const ground = new T.Mesh(new T.PlaneGeometry(400, 600), std(0x3a3a34)); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, -200); sc.add(ground);
  const facade = (lit, base) => pdTex(128, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 8; y < h - 8; y += 22) for (let x = 8; x < w - 8; x += 20) { const on = Math.random() < lit; g.fillStyle = on ? (Math.random() < .7 ? '#ffd79a' : '#cfe6ff') : 'rgba(20,24,36,.85)'; g.fillRect(x, y, 12, 13); } }, true);
  const facs = [facade(.35, '#8a8178'), facade(.3, '#6e7480'), facade(.4, '#9a8a74'), facade(.25, '#5e5a66')];
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (const sx of [-1, 1]) for (let z = 20; z > -300; z -= rnd(14, 22)) {
    const w = rnd(10, 16), d = rnd(10, 14), h = rnd(9, 38), t = facs[Math.random() * 4 | 0].clone(); t.needsUpdate = true; t.repeat.set(w / 12, h / 22);
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), std(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 }));
    m.position.set(sx * (16 + w / 2 + rnd(0, 4)), h / 2, z); sc.add(m); S.move.push(m);
  }
  const lampM = new T.MeshBasicMaterial({ color: 0xffd9a0 }), poleM = std(0x2a2c30);
  for (const sx of [-1, 1]) for (let z = 10; z > -300; z -= 26) {
    const g = new T.Group(); const p = new T.Mesh(new T.CylinderGeometry(.08, .1, 7, 6), poleM); p.position.y = 3.5; g.add(p);
    const arm = new T.Mesh(new T.BoxGeometry(1.6, .08, .08), poleM); arm.position.set(-sx * .8, 7, 0); g.add(arm);
    const hd = new T.Mesh(new T.BoxGeometry(.5, .12, .25), lampM); hd.position.set(-sx * 1.5, 6.9, 0); g.add(hd);
    g.position.set(sx * 7.6, 0, z); sc.add(g); S.move.push(g);
  }
  // traffic: cars and autos in both directions
  const veh = (col, auto) => { const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(auto ? 1.4 : 1.8, auto ? 1.5 : 1.1, auto ? 2.6 : 4.2), std(col, { roughness: .5 })); b.position.y = auto ? .95 : .75; g.add(b);
    if (!auto) { const c = new T.Mesh(new T.BoxGeometry(1.6, .6, 2.2), std(0x1a1e26, { roughness: .2 })); c.position.y = 1.55; g.add(c); }
    const tl = new T.Mesh(new T.BoxGeometry(auto ? 1.2 : 1.6, .15, .05), new T.MeshBasicMaterial({ color: 0xff4030 })); tl.position.set(0, auto ? .7 : .8, (auto ? 1.3 : 2.1) + .03); g.add(tl); return g; };
  S.cars = [];
  [[-2, -30, 0xcfd2d6, 0, 11], [2, -70, 0x2a3550, 0, 12], [-2, -120, 0x3a8a4a, 1, 9], [3.6, -10, 0xb03030, 0, -12], [3.6, -90, 0x3a8a4a, 1, -10], [-2, -180, 0xe9e6dc, 0, 12]].forEach(([x, z, c, a, v]) => { const g = veh(c, a); if (v < 0) g.rotation.y = Math.PI; g.position.set(x, 0, z); sc.add(g); S.cars.push({ g, v }); });
  // the tower on the lake road: nine floors, 3.1 m apart, lit lobby glass, beside where the taxi stops
  const tw = new T.Group(); const twT = pdTex(256, 512, (g, w, h) => { g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, w, h); const fh = h / 9; for (let f = 0; f < 9; f++) { g.fillStyle = '#a49c90'; g.fillRect(0, f * fh, w, 6); for (let x = 10; x < w - 10; x += 30) { g.fillStyle = Math.random() < .45 ? '#ffd79a' : '#2a3040'; g.fillRect(x, f * fh + 16, 20, fh - 26); } } }, true);
  const body = new T.Mesh(new T.BoxGeometry(18, 28, 18), std(0xffffff, { map: twT, emissive: 0xffffff, emissiveMap: twT, emissiveIntensity: .35 })); body.position.y = 17; tw.add(body);
  const pod = new T.Mesh(new T.BoxGeometry(20, 3.1, 20), std(0x6a6258)); pod.position.y = 1.55; tw.add(pod);
  const glass = new T.Mesh(new T.PlaneGeometry(8, 2.6), new T.MeshBasicMaterial({ color: 0xffd9a0 })); glass.position.set(10.02, 1.4, 0); glass.rotation.y = Math.PI / 2; tw.add(glass);
  const crown = new T.Mesh(new T.BoxGeometry(18.6, 1.2, 18.6), std(0x8a8278)); crown.position.y = 31.4; tw.add(crown);
  tw.position.set(-22, 0, -S.total); sc.add(tw); S.tower = tw; S.move.push(tw); tw.userData.keep = true;
  // the taxi's inside: back seat on the left, the driver on the right (right-hand drive)
  const cab = new T.Group(); sc.add(cab); S.cab = cab; const dash = std(0x1c1d22, { roughness: .7 }), trim = std(0x3a3b40), seat = std(0x4a4440, { roughness: .9 });
  const bx = (w, h, d, m, x, y, z, p = cab) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  bx(1.6, .35, .5, dash, 0, .82, -1.25); bx(1.6, .06, .9, dash, 0, 1.0, -1.3);
  for (const x of [-.4, .4]) { bx(.5, .12, .5, seat, x, .5, -.35); bx(.48, .5, .12, seat, x, .82, -.1); bx(.24, .16, .1, seat, x, 1.18, -.08); }
  bx(1.5, .12, .55, seat, 0, .5, .55); bx(1.5, .55, .12, seat, 0, .82, .85);
  for (const x of [-.8, .8]) { bx(.06, .55, 2.6, trim, x, .7, -.2); bx(.06, .08, 2.6, trim, x, 1.5, -.2); bx(.06, .6, .08, trim, x, 1.2, -1.0); bx(.06, .6, .08, trim, x, 1.2, .1); bx(.06, .6, .1, trim, x, 1.2, .95); }
  bx(1.66, .05, 2.6, std(0xb8b2a6), 0, 1.55, -.2); bx(1.66, .3, .06, trim, 0, 1.45, -1.12);
  const ww = new T.Mesh(new T.TorusGeometry(.17, .025, 8, 24), dash); ww.position.set(.4, 1.0, -.95); ww.rotation.x = -.5; cab.add(ww);
  bx(.22, .07, .03, std(0x9ab0c0, { roughness: .1, metalness: .6 }), 0, 1.38, -1.0);
  const drv = new T.Group(); drv.position.set(.4, 0, -.25); cab.add(drv); const sk = std(0x9c6a46), shirt = std(0xe9e6dc);
  bx(.42, .5, .26, shirt, 0, 1.05, 0, drv); const hd = new T.Mesh(new T.SphereGeometry(.12, 14, 10), sk); hd.position.set(0, 1.42, 0); drv.add(hd); bx(.25, .06, .26, std(0x141414), 0, 1.53, .01, drv);
  const dl = new T.PointLight(0xffd0a0, 1.6, 3); dl.position.set(0, 1.4, -.3); cab.add(dl);
  return S;
}
function pdTaxiStep(dt) {
  const S = PD.taxi; if (!S) return;
  // reduced motion: no ride, the taxi is already parked by the tower
  if (RM && !S.rm) { S.rm = true; S.d = S.total; for (const m of S.move) m.position.z += S.total - (m.userData.keep ? 0 : 330 * Math.ceil(Math.max(0, m.position.z + S.total - 30) / 330)); return; }
  const left = S.total - S.d; S.v = RM ? 0 : left > 28 ? Math.min(14, S.v + dt * 5) : Math.max(0, Math.sqrt(2 * 3.5 * Math.max(0, left)));
  const dz = S.v * dt; S.d += dz;
  S.roadT.offset.y += dz / 16;
  for (const m of S.move) { m.position.z += dz; if (!m.userData.keep && m.position.z > 30) m.position.z -= 330; }
  for (const c of S.cars) { c.g.position.z += dz - c.v * dt; if (c.g.position.z > 40) c.g.position.z -= 300; if (c.g.position.z < -280) c.g.position.z += 300; }
  if (!RM) S.cab.position.y = Math.sin(G.time * 9) * .006 * (S.v / 14);
}

/* ---------- the tower's lobby and its lift ---------- */
function pdLobbyBuild() {
  const T = R3.T3, sc = new T.Scene(), S = { sc, doors: [], open: 0, want: 0 };
  sc.userData.tm = T.ACESFilmicToneMapping; sc.userData.exp = 1; sc.userData.sh = false;
  sc.background = new T.Color(0x14161c); sc.fog = new T.Fog(0x14161c, 20, 40);
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .7 }, o || {}));
  const bx = (w, h, d, m, x, y, z, p = sc) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  sc.add(new T.HemisphereLight(0xfff0dc, 0x6a5a48, 1.1)); sc.add(new T.AmbientLight(0xffffff, .25));
  // terrazzo floor, a tiled ceiling with light panels
  const terr = pdTex(256, 256, (g, w, h) => { g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, w, h); const cs = ['#9a9286', '#6a645c', '#b8a88e', '#e9e4da', '#7a8088']; for (let i = 0; i < 1400; i++) { g.fillStyle = cs[i % 5]; const s = 1 + Math.random() * 4; g.fillRect(Math.random() * w, Math.random() * h, s, s * (.6 + Math.random() * .8)); } }, true);
  terr.repeat.set(5, 4); const fl = new T.Mesh(new T.PlaneGeometry(14, 10), std(0xffffff, { map: terr, roughness: .35 })); fl.rotation.x = -Math.PI / 2; sc.add(fl);
  const ceil = new T.Mesh(new T.PlaneGeometry(14, 10), std(0xe8e4dc)); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.6; sc.add(ceil);
  const pnl = new T.MeshBasicMaterial({ color: 0xfff2dc });
  for (let x = -4.5; x <= 4.5; x += 3) for (let z = -3; z <= 3; z += 3) { const p = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), pnl); p.rotation.x = Math.PI / 2; p.position.set(x, 3.59, z); sc.add(p); }
  const wall = std(0xe2ddd2), stone = std(0xcfc8ba, { roughness: .4 }), wood = std(0x8a5a36, { roughness: .6 }), steel = std(0xb8bcc2, { roughness: .3, metalness: .75 });
  bx(14, 3.6, .2, wall, 0, 1.8, -5.1); bx(.2, 3.6, 10, wall, -7.1, 1.8, 0); bx(.2, 3.6, 10, wall, 7.1, 1.8, 0);
  // the street side: glass doors and windows with the dusk outside
  const dusk = pdTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3B3478'); gr.addColorStop(1, '#F28C5B'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
  const out = new T.Mesh(new T.PlaneGeometry(14, 3.6), new T.MeshBasicMaterial({ map: dusk })); out.position.set(0, 1.8, 5.2); out.rotation.y = Math.PI; sc.add(out);
  for (let x = -6; x <= 6; x += 2) bx(.08, 3.6, .08, std(0x2a2c30, { metalness: .6, roughness: .4 }), x, 1.8, 5.05);
  bx(14, .1, .1, std(0x2a2c30), 0, 2.6, 5.05);
  // the reception desk with a stone top, a slatted wood wall behind it, pendants over it
  bx(3, 1.05, .8, wood, -4.4, .525, -1.2); bx(3.1, .06, .9, stone, -4.4, 1.08, -1.2);
  for (let z = -4.8; z <= 4.6; z += .18) bx(.06, 3.6, .1, wood, -6.95, 1.8, z);
  const pend = new T.MeshBasicMaterial({ color: 0xffd9a0 });
  for (const x of [-5.3, -4.4, -3.5]) { bx(.01, 1.2, .01, std(0x222222), x, 3, -1.2); const b = new T.Mesh(new T.SphereGeometry(.13, 14, 10), pend); b.position.set(x, 2.35, -1.2); sc.add(b); }
  const pl = new T.PointLight(0xffd9a0, 6, 9, 2); pl.position.set(-4.4, 2.2, -1.2); sc.add(pl);
  // sofas and a low table, plants
  const sofa = std(0x3a4a5a, { roughness: .9 });
  for (const z of [-.6, 2.4]) { bx(2.4, .42, .9, sofa, 4.6, .21, z); bx(2.4, .5, .2, sofa, 4.6, .65, z + (z < 1 ? -.35 : .35)); }
  bx(1.2, .38, .6, wood, 4.6, .19, .9); bx(1.25, .04, .65, stone, 4.6, .4, .9);
  const pot = std(0x3a3430), leaf = std(0x3f7a4a, { roughness: .9 });
  for (const [x, z] of [[6.4, -4.4], [-6.4, 4.2], [6.4, 4.2]]) { bx(.5, .6, .5, pot, x, .3, z); const l = new T.Mesh(new T.IcosahedronGeometry(.55, 1), leaf); l.position.set(x, 1.1, z); sc.add(l); }
  // the lift: a brushed-steel portal with the floor's display, a call button, and the car behind it
  bx(2.1, .2, .14, steel, 0, 2.6, -4.95); bx(.2, 2.6, .14, steel, -.95, 1.3, -4.95); bx(.2, 2.6, .14, steel, .95, 1.3, -4.95);
  S.disp = pdTex(128, 48, () => { }, false); const dp = new T.Mesh(new T.PlaneGeometry(.5, .19), new T.MeshBasicMaterial({ map: S.disp })); dp.position.set(0, 2.9, -4.99); sc.add(dp); pdLiftDisp(S, 'G');
  const cb = bx(.12, .2, .04, steel, 1.35, 1.15, -4.98); S.btn = new T.Mesh(new T.CircleGeometry(.03, 16), new T.MeshBasicMaterial({ color: 0xffd36a })); S.btn.position.set(1.35, 1.15, -4.955); sc.add(S.btn); cb.userData.egg = 'liftcall'; S.btn.userData.egg = 'liftcall';
  for (const sx of [-1, 1]) { const d = bx(.85, 2.4, .05, steel, sx * .425, 1.2, -4.92); d.userData.sx = sx; S.doors.push(d); }
  bx(1.8, 2.6, .05, std(0x7a8088, { metalness: .9, roughness: .12 }), 0, 1.3, -7.05); bx(.05, 2.6, 2.1, steel, -.9, 1.3, -6); bx(.05, 2.6, 2.1, steel, .9, 1.3, -6);
  const cf = new T.Mesh(new T.PlaneGeometry(1.8, 2.1), std(0x3a3532)); cf.rotation.x = -Math.PI / 2; cf.position.set(0, .002, -6); sc.add(cf);
  const cl = new T.Mesh(new T.PlaneGeometry(1.8, 2.1), new T.MeshBasicMaterial({ color: 0xfff2dc })); cl.rotation.x = Math.PI / 2; cl.position.set(0, 2.6, -6); sc.add(cl);
  const cpl = new T.PointLight(0xfff2dc, 2.5, 4, 2); cpl.position.set(0, 2.3, -6); sc.add(cpl);
  const pnlM = bx(.2, .5, .03, steel, .7, 1.2, -5.2); pnlM.rotation.y = -Math.PI / 2; pnlM.position.set(.87, 1.2, -5.6); pnlM.userData.egg = 'liftpanel';
  return S;
}
function pdLiftDisp(S, f) { const g = S.disp.userData.cv.getContext('2d'); g.fillStyle = '#0c0d10'; g.fillRect(0, 0, 128, 48); g.fillStyle = '#ffb347'; g.font = '700 30px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f, 64, 26); S.disp.needsUpdate = true; }
function pdLobbyStep(dt) {
  const S = PD.lobby; if (!S) return;
  S.open = RM ? S.want : S.want > S.open ? Math.min(S.want, S.open + dt * 1.3) : Math.max(S.want, S.open - dt * 1.3);
  for (const d of S.doors) d.position.x = d.userData.sx * (.425 + S.open * .8);
}
function pdFloor(f) {
  $('panel').classList.add('hide'); if (!PD.on || PD.where !== 'lobby') return;
  if (f !== '7') { toast('Leo only needs floor 7.', 2.2); setTimeout(() => { if (PD.on && PD.where === 'lobby' && !PD.ride) pdLiftPanel(); }, 50); return; }
  PD.ride = true;
}
function pdLiftPanel() {
  panel('<h3>The lift</h3><p class="pdnote">B1 basement · G lobby · 2 gym · 4 flats · 7 top floor</p><div class="pdfl">' +
    ['B1', 'G', '2', '4', '7'].map(f => `<button class="pbtn${f === '7' ? '' : ' ghost'}" data-pdf="${f}">${f}</button>`).join('') + '</div><button class="pbtn ghost" data-act="close">Not yet</button>');
}

/* ---------- walking, looking and using things ---------- */
function pdOkRoom(x, z) {
  const R = PD.room; if (!R) return false;
  if (x > -4.2 && x < 4.2 && z > -3.6 && z < 4.3) return true;
  if (Math.abs(x) < .45 && z >= 4.2 && z <= 5.5) return R.door.rotation.y > .8;
  return Math.abs(x) < 1.2 && z > 5.5 && z < 10.3;
}
function pdOkLobby(x, z) {
  if (x > -6.6 && x < 6.6 && z > -4.6 && z < 4.6 && !(x > -6.1 && x < -2.7 && z > -1.85 && z < -.5) && !(x > 3.2 && x < 6 && z > -1.3 && z < 3.1)) return true;
  return PD.lobby && PD.lobby.open > .9 && x > -.6 && x < .6 && z > -6.7 && z <= -4.5;
}
function pdOk(x, z) { return PD.where === 'room' ? pdOkRoom(x, z) : PD.where === 'lobby' ? pdOkLobby(x, z) : false; }
function pdMove(dt) {
  if (!PD.free || G.scene || !$('panel').classList.contains('hide')) return;
  PD.yaw -= IN.lookX; PD.pitch = clamp(PD.pitch - IN.lookY, -1.3, 1.3);
  let f = -IN.my, s = IN.mx; const m = Math.hypot(f, s);
  if (m < .05) return;
  if (PD.sit) { pdStand(); return; }
  const sp = (IN.sprint ? 3.4 : 2.2) * (IN.point ? clamp(m * 1.3, .4, 1) : 1) / Math.max(1, m), ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw);
  const dx = (-sa * f + ca * s) * sp * dt, dz = (-ca * f - sa * s) * sp * dt;
  if (pdOk(PD.x + dx, PD.z + dz)) { PD.x += dx; PD.z += dz; } else if (pdOk(PD.x + dx, PD.z)) PD.x += dx; else if (pdOk(PD.x, PD.z + dz)) PD.z += dz;
  if ((PD.stepT -= dt) <= 0) { PD.stepT = IN.sprint ? .32 : .46; AU.sfx('step', .8); }
}
// what's under the crosshair (or a screen point): the nearest tagged thing the site would let you click
function pdHit(sx, sy) {
  const T = R3.T3, root = PD.sc; if (!root) return null;
  const rc = PD.rc || (PD.rc = new T.Raycaster()); rc.far = PD.where === 'room' ? 6 : 4;
  rc.setFromCamera(new T.Vector2(sx == null ? 0 : sx / V.W * 2 - 1, sy == null ? 0 : -(sy / V.H) * 2 + 1), PD.cam);
  const hits = rc.intersectObject(root, true);
  for (const h of hits) {
    let o = h.object, vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
    if (!vis || o.isPoints || o.isLine || o.isSprite || (o.userData && o.userData.noPick) || (o.material && o.material.transparent && o.material.opacity < .1 && !o.userData.egg)) continue;
    if (o.userData.ruf) return { k: 'ruf', pt: h.point };
    for (let p = o; p && p !== root; p = p.parent) {
      const u = p.userData || {};
      if (u.door) return { k: 'door', pt: h.point };
      if (u.egg) return { k: u.egg, pt: h.point, o: p };
      if (u.section) {
        if (u.section === 'about' && Math.hypot(h.point.x - PD.room.bean[0], h.point.z - PD.room.bean[1]) < .75 && h.point.y < 1) return { k: 'beanbag', pt: h.point };
        return { k: 'sec:' + u.section, pt: h.point, o: p };
      }
    }
    return null;
  }
  return null;
}
function pdLabel(h) {
  if (!h) return ''; const L = PD_ROOM.labels;
  if (h.k === 'ruf') return L.rufig || 'Rayan’s character: say hi';
  if (h.k === 'door') return PD.room.door.rotation.y > .8 ? 'Close the door' : 'Open the door';
  if (h.k.startsWith('sec:')) { const s = PD_ROOM.secs[h.k.slice(4)]; return s ? s[0] : ''; }
  if (h.k.startsWith('drwi:')) { const [, a, b] = h.k.split(':'), d = PD_DRW[+a]; return d && d.items[+b] ? d.items[+b][0] : ''; }
  if (h.k.startsWith('drw:')) return 'Open the drawer';
  if (h.k === 'liftcall') return 'Call the lift'; if (h.k === 'liftpanel') return 'The lift’s buttons';
  if (h.k === 'beanbag') return 'Sit on the beanbag';
  return (L[h.k] || PD_LABEL[h.k] || '').replace(/^My /, 'Rayan’s ');
}
function pdUse(sx, sy) {
  if (!PD.free || G.scene || !$('panel').classList.contains('hide')) return;
  const h = pdHit(sx, sy); if (!h) return; AU.sfx('ui');
  if (PD.where === 'lobby') { if (h.k === 'liftcall') pdCall(); else if (h.k === 'liftpanel') pdLiftPanel(); return; }
  pdAct(h);
}
function pdCall() { const S = PD.lobby; if (S.want) return; S.want = 1; S.btn.material.color.setHex(0xffffff); AU.voice(880, .12, 'sine', .08); setTimeout(() => AU.voice(660, .2, 'sine', .07), 140); G.obj = 'Step into the lift'; }
function pdCard(title, text, note) { panel(`<h3>${pdEsc(title)}</h3><p>${pdEsc(text)}</p>${note ? `<p class="pdnote">${pdEsc(note)}</p>` : ''}<button class="pbtn" data-act="close">Back to the room</button>`); }
function pdBark(t, d) { bark('boss', pdEsc(t), d || 3.6); }
function pdAct(h) {
  const R = PD.room, k = h.k, L = PD_ROOM.labels; PD.tried = PD.tried || new Set(); PD.tried.add(k.split(':')[0]);
  if (k === 'ruf') { pdRufAct('wave', 1.6); pdBark(PD.told.poke ? 'Hi again' : PD_LINES.poke); PD.told.poke = 1; return; }
  if (k === 'door') { pdDoor(R.door.rotation.y < .8); return; }
  if (k === 'beanbag') { pdSit(); return; }
  if (k.startsWith('sec:')) { const s = PD_ROOM.secs[k.slice(4)] || ['', '']; pdCard(s[0], s[1], 'The whole section is on rayanupadhyay.com.'); return; }
  if (k.startsWith('drwi:')) { const [, a, b] = k.split(':'), d = PD_DRW[+a], it = d && d.items[+b]; if (it) { pdTone(660, .08, 'sine', .03); pdCard(it[0], it[1], d.name); } return; }
  if (k.startsWith('drw:')) { const i = +k.split(':')[1], open = !R.drw[i].tgt; R.drw.forEach((d, j) => { d.tgt = j === i && open ? 1 : 0; }); pdTone(open ? 180 : 140, .16, 'triangle', .04, open ? 120 : 200); return; }
  switch (k) {
    case 'speakers': pdLofi(!PD.lofi); toast(PD.lofi ? 'Lo-fi on. Click the speakers again to stop.' : 'Lo-fi off.', 2.2); return;
    case 'switch': pdLights(); return;
    case 'scratch': AU.noise(.25, .3, 1800, 1.2); AU.voice(420, .2, 'sawtooth', .03, 180); R.spinK = Math.max(R.spinK || 0, .6); return;
    case 'crate': case 'shelfvinyl': case 'reviews': pdRecord(); return;
    case 'rufbuild': pdBuild(h.pt); return;
    case 'rufchal': pdChal(); return;
    case 'window': pdBark(pdPhaseOf(PD.hr) === 'night' && Math.random() < .5 ? PD_LINES.windowNight : pdPick1(PD_LINES.window)); return;
    case 'wallclock': toast('The wall clock: ' + pdTime() + ' in Bangalore.', 2.4); return;
    case 'whiteboard': pdCard('The whiteboard', 'Rayan’s first paper: Fairness and Dependency Preservation in Synthetic Credit Data, in the National High School Journal of Science, April 2026. The board works through its Dependency Preservation Score.'); return;
    case 'paper2board': pdCard('Emotions in a language model', 'Emotion-associated representations in the feed forward gates of a language model, by Rayan Upadhyay and Sankar Balasubramanian. Journal of High School Science, 10(4), 2026.'); setTimeout(() => pdBark(PD_LINES.paper), 400); return;
    case 'vaultbook': pdBark('That red book stays where it is tonight'); return;
    case 'rusumm': pdRufAct('wave', 1.4); pdBark('I’m staying out tonight. You’ve got company'); return;
    case 'lift': toast('Leo’s staying. The lift can wait.', 2.2); return;
    case 'ladder': toast('The roof hatch. Another night.', 2.2); return;
  }
  const lab = L[k] || PD_LABEL[k] || 'In Rayan’s room';
  pdCard(lab.replace(/^My /, 'Rayan’s '), PD_NOTE[k] || 'On rayanupadhyay.com this does more.');
}
function pdDoor(open) { const R = PD.room; R.doorTw = { f: R.door.rotation.y, t: open ? 1.75 : 0, e: 0, d: RM ? .001 : .6 }; AU.sfx('door'); }
function pdRecord() {
  const R = PD.room; R.rec = true; R.spinK = 1; AU.noise(.5, .1, 3000, .8, 'highpass'); AU.voice(90, .2, 'sine', .15, 60, .1);
  toast('A record on the platter. Its review is on rayanupadhyay.com.', 2.8);
  if (!RM) pdRufAct('dance', 8);
}
// the build corner: one block where you click, then its turn (the site's rufBuild, rufPut and rufTurn)
function pdPut(i, j, h) {
  const B = PD.room.build, T = R3.T3, S = B.n * B.c, key = i + ',' + j, im = B.ims[B.list % B.ims.length]; if (!im || im.count >= 40 || h > 4 || B.occ.has(key + ',' + h)) return false;
  im.setMatrixAt(im.count++, new T.Matrix4().makeTranslation(-S / 2 + (i + .5) * B.c, .012 + (h + .5) * B.c, -S / 2 + (j + .5) * B.c)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere();
  B.occ.add(key + ',' + h); B.h[key] = Math.max(B.h[key] || 0, h + 1); B.list++; pdTone(520 + h * 90, .07, 'square', .025); pdGhosts(); return true;
}
function pdLeft() { const B = PD.room.build; return B.goal ? B.goal.cells.filter(([i, j, h]) => !B.occ.has(i + ',' + j + ',' + h)) : []; }
function pdGhosts() { const B = PD.room.build, G2 = B.gh; if (!G2) return; const T = R3.T3, S = B.n * B.c, L = pdLeft(), m = new T.Matrix4(); L.forEach(([i, j, h], k) => { m.makeTranslation(-S / 2 + (i + .5) * B.c, .012 + (h + .5) * B.c, -S / 2 + (j + .5) * B.c); G2.setMatrixAt(k, m); }); G2.count = L.length; G2.instanceMatrix.needsUpdate = true; }
function pdBuild(pt) {
  const B = PD.room.build; if (!pt || !B.g) return; const v = B.g.worldToLocal(pt.clone()), S = B.n * B.c, i = Math.floor((v.x + S / 2) / B.c), j = Math.floor((v.z + S / 2) / B.c);
  if (i < 0 || j < 0 || i >= B.n || j >= B.n) return; const h = B.h[i + ',' + j] || 0;
  if (h >= 5) { pdBark(PD_LINES.buildTall); return; }
  if (!pdPut(i, j, h)) return; B.last = [i, j]; B.mine = (B.mine || 0) + 1;
  if (B.mine === 1 && !B.goal) pdBark(pdPick1(PD_LINES.buildFirst));
  pdRufGo(-3.45, 3.75, -4.05, 4.1); clearTimeout(PD.turnT); PD.turnT = setTimeout(pdTurn, 1500);
}
function pdTurn() {
  if (!PD.on || PD.where !== 'room') return; const B = PD.room.build; let c = null;
  if (B.goal) c = pdLeft()[0] || null;
  else { const [li, lj] = B.last || [3, 3], N = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].map(([a, b]) => [li + a, lj + b]).filter(([i, j]) => i >= 0 && j >= 0 && i < B.n && j < B.n && (B.h[i + ',' + j] || 0) < 4); if (N.length) { const q = N[Math.random() * N.length | 0]; c = [q[0], q[1], B.h[q[0] + ',' + q[1]] || 0]; } }
  if (!c || !pdPut(c[0], c[1], c[2])) return; pdRufAct('build', 1.6);
  const n = ++B.turnN;
  if (B.goal && !pdLeft().length) { const line = PD_CHAL[B.goal.k][2]; B.goal = null; pdGhosts(); pdRufAct('cheer', 2); setTimeout(() => pdBark(line), 600); [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => pdTone(f, .16, 'square', .03), 600 + k * 90)); }
  else if (n === 1 || n % 6 === 0) pdBark(pdPick1(PD_LINES.buildMine), 2.2);
}
function pdChal() {
  const B = PD.room.build, ks = Object.keys(PD_CHAL), k = ks[(B.ci = B.ci + 1) % ks.length]; B.goal = { k, cells: PD_CHAL[k][0] }; pdGhosts();
  pdTone(660, .08, 'sine', .03); setTimeout(() => pdTone(990, .1, 'sine', .03), 90); pdBark(PD_CHAL[k][1], 4); pdRufGo(-3.45, 3.75, -4.05, 4.1);
  clearTimeout(PD.turnT); PD.turnT = setTimeout(pdTurn, 2600);
}
// the beanbag
function pdSit() {
  if (PD.sit) return; PD.sit = true; PD.x = -.9; PD.z = -3.25; PD.yaw = Math.PI; PD.pitch = -.05; AU.noise(.4, .12, 500, .5, 'lowpass');
  if (PD.hr >= 0 && PD.hr < 5 || PD.hr >= 23.9) return;
  if (!PD.told.sit) { PD.told.sit = 1; toast('Time passes faster while Leo sits. Move to get up.', 3); }
}
function pdStand() { PD.sit = false; PD.x = -.9; PD.z = -2.9; }

/* ---------- Rayan's character ---------- */
function pdRufGo(x, z, fx, fz) { const F = PD.ruf; F.tgt = [x, z]; F.face = fx != null ? [fx, fz] : null; F.hold = 6; }
function pdRufAct(a, d) { const F = PD.ruf; F.act = a; F.actT = d; }
function pdRufStep(dt) {
  const F = PD.ruf; if (!F) return; const e = F.e, o = e.o;
  if (PD.where === 'room' && PD.free && !F.hold && !F.lock) {
    // it keeps beside Leo, a little ahead and to the side, and only moves once he's moved away (a margin, so it settles)
    const ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw), wx = PD.x - sa * 1.1 + ca * .9, wz = PD.z - ca * 1.1 - sa * .9;
    const tx = clamp(wx, -3.8, 3.8), tz = clamp(wz, -3.3, 3.9);
    if (!F.tgt || Math.hypot(F.x - PD.x, F.z - PD.z) > 2.6) { if (Math.hypot(tx - F.x, tz - F.z) > 1.1) F.tgt = [tx, tz]; }
    if (PD.sit) F.tgt = [-.2, -2.6];
  }
  if (F.hold) F.hold = Math.max(0, F.hold - dt);
  let walking = false;
  if (F.tgt) {
    const dx = F.tgt[0] - F.x, dz = F.tgt[1] - F.z, d = Math.hypot(dx, dz);
    if (d < .05 || RM) { F.x = F.tgt[0]; F.z = F.tgt[1]; F.tgt = null; }
    else { const s = Math.min(d, 1.5 * dt); F.x += dx / d * s; F.z += dz / d * s; walking = true; F.want = Math.atan2(-dz, dx); }
  }
  if (!walking) { const fp = F.face || [PD.x, PD.z]; F.want = Math.atan2(-(fp[1] - F.z), fp[0] - F.x); if (!F.tgt && F.face && !F.hold) F.face = null; }
  F.yaw += angDiff(F.yaw, F.want) * Math.min(1, dt * 8);
  o.position.set(F.x, 0, F.z); o.rotation.y = F.yaw; o.visible = !F.hidden;
  // the walk and its little acts (none with reduced motion, but its lines still show)
  F.walk += walking ? dt * 9 : 0; const sw = walking && !RM ? Math.sin(F.walk) : 0;
  let aL = -sw * .45, aR = sw * .45, legs = sw * .6, head = 0, bob = 0;
  if (F.actT > 0) {
    F.actT -= dt; const t = G.time;
    if (RM) { /* the lines show; the motion doesn't */ }
    else if (F.act === 'wave') { aR = 2.6 + Math.sin(t * 12) * .35; }
    else if (F.act === 'cheer') { aL = aR = 2.8 + Math.sin(t * 10) * .2; bob = Math.abs(Math.sin(t * 8)) * .12; }
    else if (F.act === 'dance') { aL = 2.4 + Math.sin(t * 6) * .6; aR = 2.4 - Math.sin(t * 6) * .6; bob = Math.abs(Math.sin(t * 6)) * .06; legs = Math.sin(t * 6) * .25; }
    else if (F.act === 'build') { aR = 1.1 + Math.sin(t * 14) * .35; aL = .6; }
    else if (F.act === 'yawn') { aL = aR = 2.9; head = -.45; }
    else if (F.act === 'knock') { aR = 1.5 + Math.max(0, Math.sin(t * 22)) * .4; }
  }
  e.legs[0].rotation.z = legs; e.legs[1].rotation.z = -legs; e.arms[0].a.rotation.set(0, 0, aL); e.arms[1].a.rotation.set(0, 0, aR);
  e.head.rotation.z = head; e.body.position.y = bob * M8 * 1.8 / 1.5; if (e.cape) e.cape.rotation.z = -Math.min(.5, .08 + (walking ? .2 : 0) + Math.abs(sw) * .12);
}

/* ---------- the frame ---------- */
function pdStep(dt) {
  if (!PD.on) return; if (G.scene || !$('panel').classList.contains('hide')) unlockPointer();
  if (PD.where === 'taxi') pdTaxiStep(dt);
  if (PD.where === 'lobby') pdLobbyStep(dt);
  pdMove(dt);
  if (PD.where === 'room' && PD.room) {
    const R = PD.room;
    if (PD.clockOn) { PD.hr += dt * PD.rate * (PD.sit && !(PD.hr >= 0 && PD.hr < 5) ? 6 : 1); if (PD.hr >= 24) PD.hr -= 24; }
    pdPhase(false); pdClock(false);
    if (R.clockHand) { const d = new Date(), s = d.getSeconds(); R.clockHand.rotation.z = -((RM ? s : s + d.getMilliseconds() / 1000) / 60) * Math.PI * 2; }
    if (R.doorTw) { const w = R.doorTw; w.e = Math.min(1, w.e + dt / w.d); const k = w.e < .5 ? 2 * w.e * w.e : 1 - Math.pow(-2 * w.e + 2, 2) / 2; R.door.rotation.y = w.f + (w.t - w.f) * k; if (w.e >= 1) R.doorTw = null; }
    if (R.tw) { const w = R.tw, L = R.lights; w.t = Math.min(1, w.t + dt / w.d); const k = w.t, f = w.f, t = w.to; L.hemi.intensity = f.h + (t.h - f.h) * k; L.amb.intensity = f.a + (t.a - f.a) * k; L.sun.intensity = f.s + (t.s - f.s) * k; L.pend.intensity = f.p + (t.p - f.p) * k; L.lamp.intensity = f.l + (t.l - f.l) * k; if (R.starM) R.starM.opacity = f.o + (t.o - f.o) * k; if (R.starP) R.starP.opacity = f.o + (t.o - f.o) * k; if (w.t >= 1) R.tw = null; }
    // the platter turns while a record is on (and for a moment after a scratch); the tonearm swings over
    if (R.vinyl && !RM && (R.rec || R.spinK > 0)) R.vinyl.rotation.y -= dt * 3.5 * (R.rec ? 1 : R.spinK);
    if (R.spinK > 0 && !R.rec) R.spinK -= dt;
    if (R.arm) { const want = R.rec ? -.42 : 0; R.arm.rotation.y += (want - R.arm.rotation.y) * (RM ? 1 : Math.min(1, dt * 3)); }
    for (const d of R.drw) if (d.g && d.cur !== d.tgt) { d.cur = RM ? d.tgt : d.cur + (d.tgt - d.cur) * Math.min(1, dt * 9); if (Math.abs(d.tgt - d.cur) < .002) d.cur = d.tgt; d.g.position.z = d.z0 + d.cur * .36; }
    for (const d of R.drw) if (d.g) for (const c of d.g.children) if (c.userData.egg && c.userData.egg.startsWith('drwi')) c.visible = d.cur > .3;
    // the rings over things bob, face you, and grow under the crosshair
    const hk = PD.hover && PD.hover.k;
    R.marks.forEach((m, i) => {
      const u = m.userData; if (u.vaultOnly) return;
      if (u.egg && u.egg.startsWith('drw:')) m.visible = !R.drw.some(d => d.cur > .05);
      m.position.y = u.base + (RM ? 0 : Math.sin(G.time * 2 + i) * .04);
      for (const c of m.children) c.quaternion.copy(PD.cam.quaternion);
      const on = hk && (hk === u.egg || hk === 'sec:' + u.section); const s = on ? 1.5 : 1; m.scale.setScalar(m.scale.x + (s - m.scale.x) * Math.min(1, dt * 10));
    });
    pdRufStep(dt);
  } else if (PD.where === 'hall' || PD.where === 'room') pdRufStep(dt);
  // the crosshair's label, a few times a second
  if (PD.free && (PD.hoverT -= dt) <= 0) { PD.hoverT = .08; PD.hover = IN.touch ? null : pdHit(); }
  if (PD.free && !G.scene && $('panel').classList.contains('hide')) {
    if (IN.act) { const pr = pdPrompt(); if (pr) pr.fn(); else pdUse(); }
    else if (IN.fire && !PD.fireHeld && locked()) pdUse();
    PD.fireHeld = IN.fire;
  }
}
function pdPrompt() {
  if (PD.where === 'lobby' && PD.lobby) { const S = PD.lobby; if (!S.want && Math.hypot(PD.x, PD.z + 4.3) < 1.8) return { label: 'Call the lift', fn: pdCall }; if (S.open > .9 && PD.z < -5) return { label: 'Choose a floor', fn: pdLiftPanel }; }
  if (PD.where === 'room' && PD.room && !PD.sit && Math.hypot(PD.x - PD.room.bean[0], PD.z - PD.room.bean[1]) < 1.3) return { label: 'Sit on the beanbag', fn: pdSit };
  return null;
}
function pdHud() {
  setText('obj', G.obj || ''); const pr = PD.free && !G.scene ? pdPrompt() : null, key = IN.touch ? '' : IN.last === 'pad' ? '<kbd>A</kbd>' : '<kbd>E</kbd>';
  setText('prompt', pr ? key + pr.label : ''); setCls('prompt', 'hide', !pr); setCls('prompt', 'hot', false);
  setText('bActL', pr ? pr.label.split(' ')[0] : 'Use'); setCls('bAct', 'lit', !!pr || !!PD.hover); setCls('bAct', 'hide', !PD.free);
  setCls('lookpad', 'hide', !PD.free);
  const lab = pdLabel(PD.hover), tip = $('pdTip'), dot = $('pdDot');
  tip.textContent = lab; tip.classList.toggle('hide', !lab || !PD.free); dot.classList.toggle('hide', !PD.free || IN.touch); dot.classList.toggle('on', !!lab);
  const hint = $('pdHint'); hint.textContent = !locked() && !PD.noLock ? 'Click to look around · Esc to pause' : 'Click things to use them · E to use · Esc to pause'; hint.classList.toggle('hide', !PD.free);
}
function pdRender() {
  const r = R3.rnd, T = R3.T3, sc = PD.sc;
  if (!sc || !PD.cam) { R3.show(false); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
  if (!R3.shown) { R3.show(true); R3.octx.setTransform(1, 0, 0, 1, 0, 0); R3.octx.clearRect(0, 0, R3.ov.width, R3.ov.height); }
  const c = PD.cam; c.aspect = V.W / V.H; c.fov = V.H > V.W ? 82 : 68; c.updateProjectionMatrix();
  if (!PD.lock) { c.position.set(PD.x, PD.sit ? .95 : PD.eye, PD.z); c.rotation.set(PD.pitch, PD.yaw, 0); }
  const tm = r.toneMapping, ex = r.toneMappingExposure, sh = r.shadowMap.enabled, st = r.shadowMap.type;
  r.toneMapping = sc.userData.tm ?? T.NoToneMapping; r.toneMappingExposure = sc.userData.exp || 1; r.shadowMap.enabled = !!sc.userData.sh; r.shadowMap.type = T.PCFShadowMap;
  try { r.setClearColor(0x000000, 1); r.clear(); r.render(sc, c); }
  finally { r.toneMapping = tm; r.toneMappingExposure = ex; r.shadowMap.enabled = sh; r.shadowMap.type = st; }
}

/* ---------- Chapter 1: A Room to Chill ---------- */
const PD_CP = { taxi: 0, hall: 1, room: 2 };
function pdGoRoom(x, z, yaw) { PD.sc = PD.room.root; PD.where = 'room'; PD.x = x; PD.z = z; PD.yaw = yaw; PD.pitch = 0; PD.lock = false; }
async function pdChapter1(cp) {
  const run = PD.run;
  if (cp < PD_CP.hall) {
    await chapterCard(1, 'A Room to Chill', 'Bangalore');
    // the taxi from the airport, at dusk
    PD.taxi = pdTaxiBuild(); PD.sc = PD.taxi.sc; PD.where = 'taxi'; PD.lock = true;
    PD.cam.position.set(-.38, 1.24, .42); PD.cam.rotation.set(-.06, -.16, 0);
    await scene(async () => {
      caption('Bangalore', 'Kempegowda International Airport, 4:40 pm');
      await wait(2.4);
      await phone('boss', [['them', 'Tower on the lake road. Floor 7. The yellow door.'], ['them', 'I’ll be in the hallway.'], ['me', 'Landed. On my way.']]);
      if (!RM) PD.cam.rotation.set(-.02, .55, 0);
      await say('cabbie', 'First time in Bangalore?');
      await say('leo', 'First time with nothing owed.');
      await say('cabbie', 'Then only the traffic can take your time.');
      if (!RM) PD.cam.rotation.set(-.05, -.12, 0);
      await until(() => PD.taxi.d >= PD.taxi.total - 1 || SKIP.on || RM);
      PD.cam.rotation.set(0, .9, 0); caption('The tower on the lake road', 'Floor 7 is the top floor');
      await wait(2.2);
    });
    if (PD.run !== run) return;
    $('fade').classList.add('on'); await playWait(.5); PD.taxi = null;
    // the lobby, then the lift to 7
    PD.lobby = pdLobbyBuild(); PD.sc = PD.lobby.sc; PD.where = 'lobby'; PD.x = 0; PD.z = 3.8; PD.yaw = 0; PD.pitch = 0; PD.lock = false; PD.ride = false;
    $('cap').classList.add('out'); $('fade').classList.remove('on'); PD.free = true; G.obj = 'Take the lift to floor 7';
    toast(IN.touch ? 'Drag on the left to walk, on the right to look. Tap things to use them.' : 'WASD to walk, the mouse to look. Click to use things.', 4);
    await until(() => PD.ride);
    PD.free = false; $('panel').classList.add('hide'); PD.x = 0; PD.z = -6; PD.yaw = 0;
    await scene(async () => {
      PD.lock = true; PD.cam.position.set(0, 1.6, -6.3); PD.cam.rotation.set(-.05, Math.PI, 0); PD.lobby.want = 0; AU.sfx('door');
      await playWait(RM ? .3 : 1.3);
      for (const f of ['2', '4', '7']) { pdLiftDisp(PD.lobby, f); AU.voice(990, .08, 'sine', .05); await playWait(.9); }
      AU.voice(880, .14, 'sine', .08);
    });
    $('fade').classList.add('on'); await playWait(.5); PD.lobby = null;
    if (PD.run !== run) return;
    checkpoint(PD_CP.hall); pdSaveSet({ cp: PD_CP.hall });
  }
  // floor 7: the hallway, the yellow door, Rayan's character
  const R = PD.room, F = PD.ruf;
  if (cp < PD_CP.room) {
    R.door.rotation.y = 0; PD.hr = 17.5; pdPhase(true); pdClock(true);
    pdGoRoom(.4, 8.6, 0); Object.assign(F, { x: -.6, z: 6, tgt: null, hidden: false, lock: true }); F.yaw = Math.atan2(-(8.6 - 6), .4 + .6);
    $('fade').classList.remove('on'); toast('Floor 7', 1.6);
    PD.free = true; G.obj = 'The yellow door';
    await until(() => PD.z < 7.1);
    PD.free = false;
    await scene(async () => {
      PD.yaw = 0; PD.pitch = -.08;
      await say('boss', 'You made it. This is the one');
      F.face = [0, 4.9]; F.want = Math.atan2(-(4.9 - F.z), 0 - F.x); await playWait(.4);
      pdRufAct('knock', 1); for (const d of [0, .26, .52]) setTimeout(() => AU.sfx('knock'), d * 1000);
      await playWait(.8);
      await say('boss', PD_LINES.knock);
      pdDoor(true); await playWait(RM ? .2 : .8);
      F.lock = false; pdRufGo(.6, 3.4); F.face = null;
      await playWait(RM ? .2 : 1.2);
      await say('boss', 'Rayan’s not here. The room is. Anything with a ring over it does something');
    });
    if (PD.run !== run) return;
    checkpoint(PD_CP.room); pdSaveSet({ cp: PD_CP.room });
  } else {
    R.door.rotation.y = 1.75; PD.hr = 17.75; pdPhase(true); pdClock(true);
    pdGoRoom(0, 3.3, 0); Object.assign(F, { x: .8, z: 2.8, tgt: null, hidden: false, lock: false });
    $('fade').classList.remove('on');
  }
  // free time, until it's past midnight on the wall clock
  F.lock = false; PD.free = true; PD.clockOn = true; G.obj = 'Free time in Rayan’s room';
  const tips = [[18.2, 'The speakers by the turntable play lo-fi'], [19, 'The build corner’s by the whiteboard. You place one, I place one'], [21, 'Try the light switch by the door. Then look up'], [22.5, 'The two papers on the front wall are Rayan’s. Both published']];
  let ti = 0;
  await until(() => {
    const t = PD.hr < 12 ? PD.hr + 24 : PD.hr;
    if (ti < tips.length && t >= tips[ti][0]) { if (!G.scene) pdBark(tips[ti][1], 4.5); ti++; }
    return t >= 24.02;
  });
  pdRufAct('yawn', 2.6); pdBark(pdPick1(PD_LINES.yawn1), 4.5);
  G.obj = 'Leo’s tired · sit on the beanbag';
  await until(() => PD.sit);
  // Leo dozes off
  PD.free = false; PD.clockOn = false;
  await scene(async () => {
    await say('leo', 'Just for a minute.');
    pdRufGo(-.2, -2.6, -.9, -3.72); pdBark(pdPick1(PD_LINES.bean), 3);
    const fd = $('fade'); fd.style.transition = 'opacity 3s'; fd.classList.add('on'); await playWait(RM ? 1.2 : 3.4); fd.style.transition = '';
    caption('Floor 7', 'Leo sleeps on the beanbag. The lo-fi plays on.');
    await playWait(2.6);
  });
  if (PD.run !== run) return;
  pdSaveSet({ cp: 0, done: true, ch1: true });
  const el = $('chap'); el.innerHTML = '<div><div class="n">Past Due · Next</div><h2>The Knock</h2><div class="p">Chapter 2 is on its way</div><div class="tap">' + (IN.touch ? 'Tap' : 'Press Enter') + '</div></div>';
  el.classList.remove('hide'); AU.sfx('stamp'); G.scene = true; const t0 = performance.now();
  await until(() => (IN.adv && performance.now() - t0 > 600) || performance.now() - t0 > 8000);
  el.classList.add('hide'); G.scene = false; $('fade').classList.remove('on');
  pdLofi(false); stampTo(showMenu);
}
