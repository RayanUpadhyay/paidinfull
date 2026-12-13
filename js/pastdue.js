'use strict';
/* Past Due. Chapter 1, A Room to Chill: a taxi from the airport (a cutscene), then Rayan's room, as it is on
   rayanupadhyay.com, and dinner there until Leo dozes off on the beanbag. Chapter 2, The Knock: the Registry comes for
   Leo's file, and he hides in the room while two of its agents search it.
   It runs beside the old Part 2 (js/part2.js, untouched): its own scenes on the 3D renderer and first-person walking
   in metres. The room itself is the site's own scene (js/pdroomdata.js, loaded only when Past Due starts), drawn the
   way the site draws it (js/pdroom.js). Nothing in the room is clickable: the site's room is for the site. */

const PD = {
  on: false, run: 0, ch: 0, sc: null, cam: null, where: '', x: 0, z: 0, eye: 1.6, yaw: 0, pitch: 0, hr: 18, rate: 0,
  lock: false, free: false, stepT: 0, noLock: false, shot: null, hid: -1
};
const PD_SAVE = () => store.get('pd', { ch: 0, cp: 0, started: false, done: false });
const pdSaveSet = o => store.set('pd', Object.assign(PD_SAVE(), o));
LOOK.cabbie = { name: 'Cab driver', skin: '#9c6a46', hair: '#141414', top: '#e9e6dc', top2: '#d6d2c4', legs: '#2c2c34', col: '#ffd23f' };
LOOK.courier = { name: 'Delivery', skin: '#a8714b', hair: '#141414', top: '#d9832b', top2: '#c4731f', legs: '#2c2c34', cap: '#c4731f', col: '#ffb347' };
LOOK.saffron = { name: 'Saffron Table', col: '#e9a23b' };
// Rayan's character is Vox, Rayan's assistant, for the whole of Past Due (Part 2 is set after Season 4, where he tells
// the player his name). Paid in Full's Part 1 keeps its own unnamed 'boss'; Vox is the same figure under his name.
LOOK.vox = Object.assign({}, LOOK.boss, { name: 'Vox' });
LOOK.registry = { name: 'Registry', skin: '#b58a68', hair: '#1c1a1a', top: '#2b2d31', top2: '#25272b', legs: '#2b2d31', col: '#dfe6ee' };
LOOK.agent = { name: 'Registry agent', skin: '#b58a68', hair: '#1c1a1a', top: '#2b2d31', top2: '#25272b', legs: '#2b2d31', col: '#dfe6ee' };

// what Vox says, from the site companion's own pool (RUFP) where there's a line for it
const PD_LINES = {
  yawn1: ['Past midnight on that clock. Yawn…', 'Look at the wall clock. That’s late. Yawn…', 'After midnight already? Yawn…', 'The clock says it’s very late. Yawn…'],
  poke: 'I’m Vox, Rayan’s assistant. Not Rayan'
};
const pdPick1 = a => Array.isArray(a) ? a[Math.random() * a.length | 0] : a;
const pdEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- Past Due's own title screen (the app at pastdue/index.html) ---------- */
// the Android app's file, once it's on rayanupadhyay.com; until then the Install panel only offers the browser's install
const PD_APK = null;
const PD_CPNAME = [['The taxi', 'Rayan’s room'], ['Morning', 'Hiding'], ['The bookshelf', 'The passage', 'Back to the fork'], ['The landing', 'Seams in the sky', 'Getting ready']];
function pdMenu() {
  const d = PD_SAVE(), mid = d.started && !d.done, ch = d.ch || 0;
  $('mCont').classList.toggle('hide', !mid);
  $('mContS').textContent = mid ? 'Chapter ' + (ch + 1) + ' · ' + PD_CPNAME[ch][d.cp || 0] : '';
  $('mNewS').textContent = d.done ? 'Chapters 1 to 4 played · Chapter 5 is on its way' : '';
  document.querySelectorAll('[data-act="install"]').forEach(b => b.classList.toggle('hide', !document.querySelector('link[rel="manifest"]')));
}
function pdGo(ch, cp) { $('panel').classList.add('hide'); stampTo(() => startChapter(ch, cp, 'pd')); }
function pdMenuAct(a) {
  const d = PD_SAVE();
  switch (a) {
    case 'pdcont': pdGo(d.ch || 0, d.cp || 0); return true;
    case 'pdnew': if (d.started && !d.done && !confirm('Start again? Your checkpoint will be replaced.')) return true; pdSaveSet({ ch: 0, cp: 0, started: true, done: false }); pdGo(0, 0); return true;
    case 'pdch1': pdSaveSet({ ch: 0, cp: 0, started: true, done: false }); pdGo(0, 0); return true;
    case 'pdch4': if (!d.ch3) return true; pdSaveSet({ ch: 3, cp: 0, started: true, done: false }); pdGo(3, 0); return true;
    case 'pdch3': if (!d.ch2) return true; pdSaveSet({ ch: 2, cp: 0, started: true, done: false }); pdGo(2, 0); return true;
    case 'pdch2': if (!d.ch1) return true; pdSaveSet({ ch: 1, cp: 0, started: true, done: false }); pdGo(1, 0); return true;
    case 'pdch': panel('<h3>Chapters</h3><div class="chl"><button class="chb" data-act="pdch1"><span>Chapter 1</span><b>A Room to Chill</b><small>Rayan’s room</small></button>' +
      `<button class="chb" data-act="pdch2" ${d.ch1 ? '' : 'disabled'}><span>Chapter 2</span><b>${d.ch1 ? 'The Knock' : 'Locked'}</b><small>${d.ch1 ? 'Rayan’s room' : 'Play Chapter 1 first'}</small></button>` +
      `<button class="chb" data-act="pdch3" ${d.ch2 ? '' : 'disabled'}><span>Chapter 3</span><b>${d.ch2 ? 'Behind the Bookshelf' : 'Locked'}</b><small>${d.ch2 ? 'The passage and the server room' : 'Play Chapter 2 first'}</small></button>` +
      `<button class="chb" data-act="pdch4" ${d.ch3 ? '' : 'disabled'}><span>Chapter 4</span><b>${d.ch3 ? 'Mandalink Island' : 'Locked'}</b><small>${d.ch3 ? 'Mandalink world' : 'Play Chapter 3 first'}</small></button>` +
      '<button class="chb" disabled><span>Chapter 5</span><b>On its way</b><small></small></button></div><button class="pbtn" data-act="close">Back</button>'); return true;
    case 'story': panel('<h3>The story</h3><div class="sty"><p>Past Due is set in the world of rayanupadhyay.com. You don’t need to have played Paid in Full.</p><p>Leo is back from Dubai, with nothing owed. Vox lets him stay the night in Rayan’s room. Rayan isn’t there. The room is.</p><p>Vox is Rayan’s assistant. By morning the Registry has come for Leo’s file, and the only way out is through the moon gate behind the bookshelf, into Mandalink world, where Sun Wukong lives now.</p><p>Chapters 1 to 4 are out now. Chapter 5 is on its way.</p></div><button class="pbtn" data-act="close">Back</button>'); return true;
    case 'controls': panel('<h3>Controls</h3><div class="ctl"><div><h4>Keyboard and mouse</h4><p><kbd>WASD</kbd> walk · mouse to look (click to start) · <kbd>Shift</kbd> run<br><kbd>C</kbd> crouch · <kbd>E</kbd> use<br><kbd>Enter</kbd> next line · <kbd>X</kbd> skip scene · <kbd>Esc</kbd> pause</p></div><div><h4>Touch</h4><p>Drag on the left half to walk and on the right half to look. <b>Sneak</b> crouches, <b>Action</b> uses. Tap to read on.</p></div><div><h4>Controller</h4><p>Left stick walk · right stick look · <b>A</b> use · <b>B</b> crouch · <b>Start</b> pause</p></div></div><button class="pbtn" data-act="close">Done</button>'); return true;
    case 'settings': {
      const row = (k, l) => `<label class="tog" tabindex="0"><span>${l}</span><input type="checkbox" data-set="${k}" ${SET[k] ? 'checked' : ''}><i></i></label>`;
      const seg = R3.ok ? ['auto', 'low', 'medium', 'high'].map(k => `<button class="seg ${R3.pref === k ? 'on' : ''}" data-gfx="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('') : '';
      panel(`<h3>Settings</h3><label class="tog"><span>Look speed</span><input class="rng" type="range" min=".4" max="2.2" step=".1" value="${SET.sens}" data-sens></label>${row('invert', 'Invert look')}${row('snd', 'Sound')}${row('mus', 'Music')}${R3.ok ? `<div class="tog"><span>Graphics</span><span class="segs">${seg}</span></div>` : ''}<button class="pbtn ghost" data-act="pdreset">Reset Past Due</button><button class="pbtn" data-act="close">Done</button>`);
      return true;
    }
    case 'pdreset': if (confirm('Erase your Past Due progress?')) { store.set('pd', { ch: 0, cp: 0, started: false, done: false }); $('panel').classList.add('hide'); showMenu(); } return true;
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
// Mandalink world, for Chapter 4 (loaded only then)
function pdLoadMl() {
  return new Promise((res, rej) => {
    if (typeof PD_MLW !== 'undefined') return res();
    const s = document.createElement('script'); s.src = (document.querySelector('meta[name="pif-app"]') ? '../' : '') + 'js/pdmlwdata.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}
function pdUI() {
  if ($('pdHint')) return;
  const st = document.createElement('style');
  st.textContent = 'body.pd #debt,body.pd #tr,body.pd #br,body.pd #xh,body.pd #lockHint{display:none!important}body.pd #btns .tb:not(#bAct):not(#bSneak){display:none!important}' +
    '#pdHint{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:calc(100vw - 32px);color:rgba(255,255,255,.6);font:500 12px Barlow,sans-serif;text-align:center;z-index:3;pointer-events:none}' +
    'body:not(.pd) #pdHint,body.cine #pdHint,body.paused #pdHint,body.touch #pdHint{display:none}' +
    'body.pd #dlgT{white-space:pre-line}#pdFlash{position:fixed;inset:0;background-color:#f4f8ff;opacity:0;pointer-events:none;z-index:6;transition:opacity .12s}#pdFlash.on{opacity:.92}';
  document.head.appendChild(st);
  const d = document.createElement('div'); d.id = 'pdHint'; d.className = 'hide'; document.body.appendChild(d);
  const fl = document.createElement('div'); fl.id = 'pdFlash'; document.body.appendChild(fl);
  document.addEventListener('pointerlockerror', () => { PD.noLock = true; });
}
async function pdStart(i, cp) {
  abortWaits(); const run = ++G.run; PD.run = run;
  hideOverlays(); hideDlg(); G.mode = 'play'; G.paused = false; G.failed = false; G.won = false; G.scene = false; G.flags = {}; G.ch = i; G.cp = cp || 0; G.card = null; G.level = null; SKIP.on = false; G.free = false; G.memory = false;
  document.body.classList.remove('cine', 'carded', 'menu', 'paused', 'p2', 'memory'); document.body.classList.add('pd');
  G.debt = G.debtShown = 0; G.obj = ''; AU.init(); AU.mood = 0; AU.amb({}); if (AU.rad) AU.radio(0); IN.sneak = false;
  pdSaveSet({ ch: i, cp: G.cp, started: true, done: false });
  pdUI(); Object.assign(PD, { on: true, ch: i, sc: null, free: false, lock: true, shot: null, hid: -1, rate: 0 });
  if (!R3.ok || !R3.T3) { await until(() => R3.ok || R3.err || G.run !== run).catch(() => { }); }
  if (!R3.ok) { panel('<h3>Past Due needs 3D</h3><p>This browser couldn’t start WebGL, which Past Due is drawn with.</p><button class="pbtn" data-act="menu">Title screen</button>'); return; }
  try { await pdLoadData(); } catch (e) { panel('<h3>Couldn’t load the room</h3><p>Check the connection and try again.</p><button class="pbtn" data-act="menu">Title screen</button>'); return; }
  if (G.run !== run) return;
  pdCam(); pdRoomInit(); pdReset();
  if (i === 3) { try { await pdLoadMl(); } catch (e) { panel('<h3>Couldn’t load Mandalink world</h3><p>Check the connection and try again.</p><button class="pbtn" data-act="menu">Title screen</button>'); return; } if (G.run !== run) return; }
  [pdChapter1, pdChapter2, pdChapter3, pdChapter4][i](G.cp).catch(e => { if (e !== FAILSYM) console.error(e); });
}
function pdStop() {
  if (!PD.on) return; PD.on = false; PD.free = false; PD.sc = null; pdLofi(false); clearInterval(PD.knockT); IN.sneak = false;
  document.body.classList.remove('pd'); if ($('pdHint')) $('pdHint').classList.add('hide');
}
function pdCam() {
  if (PD.cam) return; const T = R3.T3;
  PD.cam = new T.PerspectiveCamera(68, 1, .05, 600); PD.cam.rotation.order = 'YXZ';
}
// the canvas textures drawn here are sRGB, like the site's
function pdTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = R3.ctex(c, rep); t.userData.cv = c; return t; }
const pdYaw = (dx, dz) => Math.atan2(-dz, dx); // the models' forward is +x
// a person from the game's own builder, at a size in metres
function pdPerson(look, h, par) {
  const was = R3.dynGroup, hold = new R3.T3.Group(); R3.dynGroup = hold; const e = R3.person({ look }); R3.dynGroup = was;
  e.o.scale.setScalar((h || 1.78) / 1.8 / M8); (par || PD.room.root).add(e.o); e.o.traverse(o => { o.castShadow = true; }); return e;
}

/* ---------- the room: the site's scene, and what moves in it ---------- */
function pdRoomInit() {
  if (PD.room) return; const T = R3.T3;
  const root = pdRoomLoad(T, R3.rnd, PD_ROOM.scene); const R = PD.room = { root, eggs: {}, lights: {}, list: [] };
  root.userData.tm = T.NoToneMapping; root.userData.sh = true;
  // the site freezes the matrices of things that never move; here the door does
  const LIN = T.LinearSRGBColorSpace, hex = c => c.getHex(LIN);
  root.traverse(o => {
    o.matrixAutoUpdate = true;
    const u = o.userData || {};
    if (u.door && o.parent && !R.door) R.door = o.parent;
    if (u.egg && !(o.parent && o.parent.userData && o.parent.userData.egg === u.egg)) (R.eggs[u.egg] = R.eggs[u.egg] || []).push(o);
    if (o.isDirectionalLight && o.position.y <= 5) R.lights.rsun = o;
    const m = o.material;
    if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 1.9 && Math.abs(o.position.x - 5.3) < .05) R.sky = o;
    if (o.isMesh && m && m.isMeshBasicMaterial && m.transparent && o.geometry.type === 'BufferGeometry' && !o.isInstancedMesh && o.geometry.attributes.position && o.geometry.attributes.position.count === 24) R.beam = o;
    if (o.isPoints && m && m.opacity > .3 && m.opacity < .7 && hex(m.color) !== 0xFFF3B0) R.dust = o;
    if (o.isSprite) R.list.push(o);
  });
  // the door comes out of the export as (π, y, π); turned to plain angles, 0 is shut and 1.75 is open into the room, as on the site
  R.door.rotation.set(0, 0, 0);
  // the things inside the desk drawers stay in the shut drawers
  for (const k in R.eggs) if (k.startsWith('drwi:')) for (const o of R.eggs[k]) o.visible = false;
  // the clock: its face redrawn for the game's time, and its red second hand
  const ck = (R.eggs.wallclock || [])[0];
  if (ck) { R.clockFace = ck.children.find(c => c.isMesh); R.clockHand = ck.children.find(c => !c.isMesh); R.clockTex = pdTex(256, 320, () => { }); R.clockFace.material.map = R.clockTex; R.clockFace.material.needsUpdate = true; }
  if (R.sky) { R.skyTex = pdTex(480, 560, () => { }); R.sky.material.map = R.skyTex; R.sky.material.needsUpdate = true; }
  if (R.lights.rsun) root.add(R.lights.rsun.target);
  // Vox, the game's own model of it at the site's size (1.5 m)
  const was = R3.dynGroup, hold = new T.Group(); R3.dynGroup = hold; const e = R3.blocky({ look: LOOK.boss }); R3.dynGroup = was;
  e.o.scale.setScalar(1.5 / 1.8 / M8); root.add(e.o);
  PD.ruf = { e, x: 0, z: 0, yaw: 0, want: 0, tgt: null, face: null, walk: 0, act: null, actT: 0, cr: 0, crW: 0, hold: 0 };
  // Leo, seen in the dinner's wide shots; the delivery; the takeaway (only while the dinner scene runs)
  R.leo = pdPerson(LOOK.leo, 1.76); R.courier = pdPerson(LOOK.courier, 1.72);
  R.food = pdFood(); root.add(R.food.g);
  R.bag = R.food.bag;
  // the Registry: the seal on the door, the seams they step out of, two agents with their slates and their light
  R.reg = pdRegistryBuild();
}
// the takeaway: a paper bag and two boxes, drawn on canvases
function pdFood() {
  const T = R3.T3, g = new T.Group();
  const kraft = pdTex(128, 128, (c, w, h) => { c.fillStyle = '#b88a58'; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '90,60,30' : '230,200,150'},${Math.random() * .12})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1); } });
  const label = pdTex(256, 128, (c, w, h) => { c.fillStyle = '#b88a58'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9a23b'; c.beginPath(); c.arc(w / 2, 46, 26, 0, 7); c.fill(); c.fillStyle = '#5a2e12'; c.font = '700 26px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText('Saffron Table', w / 2, 104); });
  const km = new T.MeshStandardMaterial({ map: kraft, roughness: .9 }), lm = new T.MeshStandardMaterial({ map: label, roughness: .9 });
  const bag = new T.Mesh(new T.BoxGeometry(.3, .34, .17), [km, km, km, km, lm, lm]);
  const fold = new T.Mesh(new T.BoxGeometry(.3, .03, .17), km); fold.position.y = .18; bag.add(fold);
  const boxes = [];
  for (let i = 0; i < 2; i++) {
    const b = new T.Group(), base = new T.Mesh(new T.BoxGeometry(.2, .06, .15), km); base.position.y = .03; b.add(base);
    const food = new T.Mesh(new T.BoxGeometry(.18, .012, .13), new T.MeshStandardMaterial({ color: i ? 0xd9a441 : 0xc2541f, roughness: .8 })); food.position.y = .058; b.add(food);
    const lid = new T.Mesh(new T.BoxGeometry(.2, .008, .15), km); lid.position.set(0, .06, -.11); lid.rotation.x = -1.2; b.add(lid);
    boxes.push(b); g.add(b);
  }
  g.add(bag); g.visible = false; return { g, bag, boxes };
}
function pdFoodHide() { const R = PD.room; R.food.g.visible = false; R.food.g.add(R.bag); }
// the room as the site leaves it, before a chapter sets its own scene
function pdReset() {
  const R = PD.room, F = PD.ruf;
  R.door.rotation.y = 0; R.doorTw = null; pdFoodHide(); pdRegReset();
  R.leo.o.visible = false; R.courier.o.visible = false; pdLofi(false); clearInterval(PD.knockT); pdPassReset();
  Object.assign(F, { tgt: null, route: null, face: null, act: null, actT: 0, cr: 0, crW: 0, hold: 0 }); F.e.o.visible = true;
  if (F.e.o.parent !== R.root) R.root.add(F.e.o);
  PD.sc = R.root; PD.where = 'room'; PD.area = 'room'; PD.hid = -1; PD.shot = null; PD.lock = true; PD.free = false; PD.eye = 1.6; PD.gy = 0; PD.hop = null;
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
  const T = R3.T3, sc = new T.Scene(), S = { sc, move: [], v: 0, d: 0 };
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
  // reduced motion: the street holds still outside the windows
  if (RM) return;
  S.v = Math.min(14, S.v + dt * 5);
  const dz = S.v * dt; S.d += dz;
  S.roadT.offset.y += dz / 16;
  for (const m of S.move) { m.position.z += dz; if (m.position.z > 30) m.position.z -= 330; }
  for (const c of S.cars) { c.g.position.z += dz - c.v * dt; if (c.g.position.z > 40) c.g.position.z -= 300; if (c.g.position.z < -280) c.g.position.z += 300; }
  S.cab.position.y = Math.sin(G.time * 9) * .006 * (S.v / 14);
}


/* ---------- walking and looking ---------- */
// the room's floor, minus the furniture (the site's own boxes, in metres): [x0, z0, x1, z1]
const PD_BOX = [[-4, -4.8, -2, -3], [-1.45, -4.15, -.35, -3.05], [.85, -4.95, 1.65, -3.95], [2.15, -4.95, 3.85, -4.25], [3.85, -3.75, 4.35, -2.85], [-4.5, -3.1, -4.1, -2.7],
  [4.54, -.63, 4.95, 1.23], [-4.75, 2.85, -4.35, 3.25], [-4.57, 3.58, -3.26, 4.62], [3.35, 3.51, 4.05, 4.25], [2.1, 4.36, 2.7, 4.95]];
function pdOkRoom(x, z, r = .22) {
  if (x < -4.95 + r || x > 4.95 - r || z < -4.95 + r || z > 4.9 - r) return false;
  for (const b of PD_BOX) if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return false;
  return true;
}
function pdMove(dt) {
  if (!PD.free || G.scene || !$('panel').classList.contains('hide')) return;
  PD.yaw -= IN.lookX;
  if (PD.hop || PD.stampT > 0) { PD.pitch = clamp(PD.pitch - IN.lookY, -1.3, 1.3); return; } PD.pitch = clamp(PD.pitch - IN.lookY, -1.3, 1.3);
  let f = -IN.my, s = IN.mx; const m = Math.hypot(f, s);
  if (m < .05) return;
  const sp = (IN.sneak ? 1.3 : IN.sprint ? 3.4 : 2.2) * (IN.point ? clamp(m * 1.3, .4, 1) : 1) / Math.max(1, m), ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw);
  const dx = (-sa * f + ca * s) * sp * dt, dz = (-ca * f - sa * s) * sp * dt;
  if (pdOk(PD.x + dx, PD.z + dz)) { PD.x += dx; PD.z += dz; } else if (PD.area === 'ml' && pdHop(dx, dz)) { /* hopping to the next island */ }
  else if (pdOk(PD.x + dx, PD.z)) PD.x += dx; else if (pdOk(PD.x, PD.z + dz)) PD.z += dz;
  if ((PD.stepT -= dt) <= 0) { PD.stepT = IN.sneak ? .62 : IN.sprint ? .32 : .46; AU.sfx('step', IN.sneak ? .35 : .8); }
}
// a camera move for the scenes: from one position and point of view to another (a cut with reduced motion)
function pdShot(p0, l0, p1, l1, d) { PD.lock = true; PD.shot = { p0, l0, p1: p1 || p0, l1: l1 || l0, t: 0, d: RM ? 0 : d || 0 }; }
function pdDoor(open, to) { const R = PD.room; R.doorTw = { f: R.door.rotation.y, t: to != null ? to : open ? 1.75 : 0, e: 0, d: RM ? .001 : .6 }; AU.sfx('door'); }
function pdKnock(n = 3, gap = .28, v = 1) { for (let k = 0; k < n; k++) setTimeout(() => { if (PD.on) AU.sfx('knock', v); }, k * gap * 1000); }
function pdBark(t, d) { bark('vox', pdEsc(t), d || 3.6); }

/* ---------- Vox ---------- */
function pdRufGo(x, z, fx, fz) { const F = PD.ruf; F.tgt = [x, z]; F.face = fx != null ? [fx, fz] : null; }
function pdRufAct(a, d) { const F = PD.ruf; F.act = a; F.actT = d; }
function pdRufStep(dt) {
  const F = PD.ruf; if (!F) return; const e = F.e, o = e.o, Rg = PD.room.reg;
  // in Chapter 2 it keeps with Leo, and when he hides it gets down beside him; the Registry pays it no attention
  if (PD.ch === 3 && PD.free && !G.scene && !F.hold) {
    F.crW = 0; F.face = null;
    const ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw), tx = PD.x + sa * .9 + ca * .8, tz = PD.z + ca * .9 - sa * .8;
    if (Math.hypot(F.x - PD.x, F.z - PD.z) > 2.1) F.tgt = pdOkMl(tx, tz, 1) ? [tx, tz] : [PD.x + sa * 1.1, PD.z + ca * 1.1];
    if (Math.hypot(F.x - PD.x, F.z - PD.z) > 14) { F.x = PD.x + sa * 1.2; F.z = PD.z + ca * 1.2; F.tgt = null; }
  }
  if (PD.ch === 1 && PD.free && !G.scene) {
    if (PD.hid >= 0) { const b = PD_SPOT[PD.hid].buddy; F.tgt = b; F.face = [PD.x, PD.z]; F.crW = 1; }
    else {
      F.crW = IN.sneak || (Rg && Rg.on) ? 1 : 0; F.face = null;
      const ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw), tx = PD.x + sa * .9 + ca * .7, tz = PD.z + ca * .9 - sa * .7;
      if (Math.hypot(F.x - PD.x, F.z - PD.z) > 1.9 && pdOkRoom(tx, tz, .2)) F.tgt = [tx, tz];
    }
  }
  let walking = false;
  if (!F.tgt && F.route && F.route.length) F.tgt = F.route.shift();
  if (F.tgt) {
    const dx = F.tgt[0] - F.x, dz = F.tgt[1] - F.z, d = Math.hypot(dx, dz);
    if (d < .05 || RM) { F.x = F.tgt[0]; F.z = F.tgt[1]; F.tgt = null; }
    else { const s = Math.min(d, (F.cr > .5 ? 1.5 : PD.ch === 3 ? 3.2 : 1.9) * dt); F.x += dx / d * s; F.z += dz / d * s; walking = true; F.want = pdYaw(dx, dz); }
  }
  if (!walking) { const fp = F.face || [PD.x, PD.z]; F.want = pdYaw(fp[0] - F.x, fp[1] - F.z); }
  F.yaw += angDiff(F.yaw, F.want) * (RM ? 1 : Math.min(1, dt * 8));
  F.cr += (F.crW - F.cr) * (RM ? 1 : Math.min(1, dt * 6));
  if (PD.where === 'ml') { const ok = pdOkMl(F.x, F.z, 1); F.gy += ((ok ? pdMlGround(F.x, F.z) : pdMlGround(F.x, F.z) + .3) - F.gy) * (RM ? 1 : Math.min(1, dt * 10)); } else F.gy = 0;
  o.position.set(F.x, F.gy - .22 * F.cr, F.z); o.rotation.y = F.yaw;
  // the walk and its little acts (none with reduced motion, but its lines still show)
  F.walk += walking ? dt * 9 : 0; const sw = walking && !RM ? Math.sin(F.walk) : 0;
  let aL = -sw * .45, aR = sw * .45, legs = sw * .6, head = 0, bob = 0;
  if (F.actT > 0) {
    F.actT -= dt; const t = G.time;
    if (RM) { /* the lines show; the motion doesn't */ }
    else if (F.act === 'wave') { aR = 2.6 + Math.sin(t * 12) * .35; }
    else if (F.act === 'point') { aR = 1.5; }
    else if (F.act === 'yawn') { aL = aR = 2.9; head = -.45; }
    else if (F.act === 'grab') { aL = aR = 1.45; }
    else if (F.act === 'knock') { aR = 1.5 + Math.max(0, Math.sin(t * 22)) * .4; }
  }
  const kn = F.cr * .9;
  e.legs[0].rotation.z = legs + kn; e.legs[1].rotation.z = -legs + kn; e.arms[0].a.rotation.set(0, 0, aL + F.cr * .5); e.arms[1].a.rotation.set(0, 0, aR + F.cr * .5);
  e.head.rotation.z = head; e.body.position.y = bob * M8 * 1.8 / 1.5; e.body.rotation.z = -F.cr * .25; if (e.cape) e.cape.rotation.z = -Math.min(.5, .08 + (walking ? .2 : 0) + Math.abs(sw) * .12);
}

/* ---------- Leo on the beanbag, and the delivery ---------- */
function pdLeo(pose) {
  const L = PD.room.leo; L.o.visible = !!pose; if (!pose) return;
  L.o.position.set(-.9, .45 - .86 * 1.76 / 1.8, -3.5); L.o.rotation.y = pdYaw(0, 1);
  L.body.rotation.z = pose === 'doze' ? .32 : .16;
  for (const l of L.legs) l.rotation.z = 1.15;
  L.arms[0].a.rotation.z = pose === 'doze' ? .2 : .45; L.arms[1].a.rotation.z = pose === 'eat' ? 1.25 : pose === 'doze' ? .2 : .45;
  L.head.rotation.set(pose === 'doze' ? .3 : 0, 0, pose === 'doze' ? -.4 : -.12);
  const box = PD.room.food.boxes[1];
  if (pose === 'eat') { L.arms[1].hd.add(box); box.position.set(.05, -.12, 0); box.rotation.set(0, 0, -1.25); box.scale.setScalar(1 / (M8 * L.o.scale.x)); }
  else if (box.parent !== PD.room.food.g) { PD.room.food.g.add(box); box.scale.setScalar(1); box.rotation.set(0, .4, 0); box.position.set(-.05, 0, -2.85); }
}

/* ---------- the Registry ---------- */
// where Leo can hide (crouched), and where Vox gets down beside him
const PD_SPOT = [
  { x: -4.38, z: 2.5, to: 'for the lamp', name: 'by the lamp', buddy: [-4.4, 1.85] },
  { x: -.9, z: -4.55, to: 'for the beanbag', name: 'behind the beanbag', buddy: [-.15, -4.55] },
  { x: 4.6, z: 1.62, to: 'for the bookshelf', name: 'beside the bookshelf', buddy: [4.55, 2.25] }
];
// the two agents' search, step by step: in through the wall, walk (go), look about (sweep: round a point), check a hiding place
const PD_AG = [
  { seam: [4.95, -2.2], steps: [['in', 4, -2.2, 1.5], ['sweep', 0, -2.2, 2.5], ['go', 2.8, -3.2, 2], ['sweep', 3, -4.9, 10], ['go', .3, -2.6, 3], ['sweep', -1.5, -4.9, 1.5], ['check', 1, 3.5],
    ['go', -1.8, -1.8, 2.5], ['sweep', -4.5, -3.5, 8], ['go', -3, .3, 2.5], ['sweep', -4.9, 0, 1.5], ['sweep', -4.38, 2.5, 3.5], ['sweep', 0, 2, 3], ['go', -1, 2.6, 2.5], ['sweep', -.45, 4.8, 3]] },
  { seam: [-4.95, -1.7], steps: [['in', -4, -1.7, 1.5], ['sweep', 0, -1.7, 2.5], ['sweep', -4.6, -3.4, 4], ['go', -3.3, 1, 2.5], ['check', 0, 3.5], ['sweep', -1, 4.9, 3], ['go', -.2, 3.9, 3],
    ['sweep', -.15, 4.95, 6], ['go', 3.2, .9, 3.5], ['check', 2, 3.5], ['sweep', 0, 1, 3], ['go', 1.2, 2.8, 2.5], ['sweep', -.15, 4.9, 11.5]] }
];
// their light: how far it reaches and how wide it is, how close they notice Leo standing about anyway, the floor round a
// hiding place a check covers, and how long Leo can be caught in the light before it counts (a brush with it doesn't)
const PD_SEE = { r: 2.8, a: .36, near: 1.3, check: 1.1, grace: .45 };
// each attempt, one hiding place only gets a passing look (their light sweeps over it, but nobody searches it), so
// staying put sometimes works; Vox's warnings are what make moving the safe choice
const PD_WARN = 10;
function pdAgPlan(def, skip) {
  let t = 0, x = def.seam[0], z = def.seam[1]; const segs = [];
  for (const s of def.steps) {
    const k = s[0];
    if (k === 'go' || k === 'in') { segs.push({ k, t0: t, t1: t + s[3], x0: x, z0: z, x1: s[1], z1: s[2] }); x = s[1]; z = s[2]; t += s[3]; }
    else if (k === 'sweep') { segs.push({ k, t0: t, t1: t + s[3], x0: x, z0: z, x1: x, z1: z, ax: s[1], az: s[2], spot: -1 }); t += s[3]; }
    else { const sp = PD_SPOT[s[1]], look = s[1] === skip; segs.push({ k: look ? 'sweep' : k, t0: t, t1: t + s[2], x0: x, z0: z, x1: x, z1: z, ax: sp.x, az: sp.z, spot: look ? -1 : s[1] }); t += s[2]; }
  }
  return segs;
}
function pdAgAt(segs, t) {
  const g = segs.find(s => t < s.t1) || segs[segs.length - 1], f = clamp((t - g.t0) / (g.t1 - g.t0), 0, 1), e = g.k === 'go' ? f * f * (3 - 2 * f) : f;
  const x = g.x0 + (g.x1 - g.x0) * e, z = g.z0 + (g.z1 - g.z0) * e;
  const yaw = g.k === 'go' || g.k === 'in' ? pdYaw(g.x1 - g.x0, g.z1 - g.z0) : pdYaw(g.ax - x, g.az - z) + (g.k === 'sweep' ? Math.sin((t - g.t0) * 1.3) * .5 : 0);
  return { x, z, yaw, check: g.k === 'check' ? g.spot : -1, on: !(g.k === 'in' && f < .6), moving: g.k === 'go' || g.k === 'in', end: t >= segs[segs.length - 1].t1 };
}
// does an agent see Leo? Crouched in a hiding place he's only found by the agent checking that place
function pdSees(a, px, pz, hid) {
  if (!a.on) return false;
  // checking a hiding place, they see it and the floor round it, crouched or not
  if (a.check >= 0 && Math.hypot(px - PD_SPOT[a.check].x, pz - PD_SPOT[a.check].z) < PD_SEE.check) return true;
  if (hid >= 0) return false;
  const dx = px - a.x, dz = pz - a.z, d = Math.hypot(dx, dz);
  if (hid < 0 && d < PD_SEE.near) return true; if (d > PD_SEE.r) return false;
  return Math.abs(angDiff(a.yaw, pdYaw(dx, dz))) < PD_SEE.a;
}
function pdRegistryBuild() {
  const T = R3.T3, R = PD.room, root = R.root, Rg = { ag: [], on: false, doorW: 0 };
  const was = R.door.rotation.y; R.door.rotation.y = 0; R.door.updateMatrixWorld(true); const b = new T.Box3().setFromObject(R.door); R.door.rotation.y = was;
  const add = () => ({ color: 0xf4f8ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  // a seam of white light round the yellow door, and the seal on it
  Rg.doorM = new T.MeshBasicMaterial(add()); Rg.doorG = new T.Group(); const zf = b.min.z - .03, top = b.max.y + .05;
  const strip = (w, h, x, y) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), Rg.doorM); m.position.set(x, y, zf); m.rotation.y = Math.PI; Rg.doorG.add(m); };
  strip(.05, top, b.min.x - .04, top / 2); strip(.05, top, b.max.x + .04, top / 2); strip(b.max.x - b.min.x + .13, .05, (b.min.x + b.max.x) / 2, top);
  root.add(Rg.doorG);
  const sealT = pdTex(256, 256, (g, w, h) => {
    const c = w / 2, gr = g.createRadialGradient(c, c, 10, c, c, 126); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.72, 'rgba(236,244,255,.9)'); gr.addColorStop(.8, 'rgba(210,228,255,.5)'); gr.addColorStop(1, 'rgba(210,228,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, 126, 0, 7); g.fill();
    g.strokeStyle = 'rgba(150,170,200,.85)'; g.lineWidth = 5; g.beginPath(); g.arc(c, c, 84, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(c, c, 66, 0, 7); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 70, c + Math.sin(a) * 70); g.lineTo(c + Math.cos(a) * 80, c + Math.sin(a) * 80); g.stroke(); }
  });
  Rg.seal = new T.Mesh(new T.CircleGeometry(.17, 40), new T.MeshBasicMaterial({ map: sealT, transparent: true, depthWrite: false }));
  Rg.seal.position.set((b.min.x + b.max.x) / 2, 1.35, zf - .005); Rg.seal.rotation.y = Math.PI; Rg.seal.visible = false; root.add(Rg.seal);
  // the agents: charcoal suits, grey gloves, blank brass badges, glowing slates, and the slates' light on the floor
  const glove = new T.MeshStandardMaterial({ color: 0x8a8d93, roughness: .6 }), brass = new T.MeshStandardMaterial({ color: 0xb8913a, roughness: .3, metalness: .8 });
  const slateM = new T.MeshBasicMaterial({ color: 0xd8ecff }), coneT = pdTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(225,238,255,.75)'); gr.addColorStop(1, 'rgba(225,238,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (const def of PD_AG) {
    const e = pdPerson(LOOK.agent, 1.84); e.o.visible = false;
    pdRegDress(e);
    const cone = new T.Mesh(new T.CircleGeometry(PD_SEE.r, 28, -PD_SEE.a, PD_SEE.a * 2), new T.MeshBasicMaterial({ map: coneT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
    cone.rotation.x = -Math.PI / 2; const cg = new T.Group(); cg.add(cone); cg.position.y = .02; cg.visible = false; root.add(cg);
    const seam = new T.Mesh(new T.PlaneGeometry(1, 2.3), new T.MeshBasicMaterial(add())); seam.position.set(def.seam[0] - Math.sign(def.seam[0]) * .03, 1.15, def.seam[1]); seam.rotation.y = def.seam[0] > 0 ? -Math.PI / 2 : Math.PI / 2; seam.visible = false; root.add(seam);
    Rg.ag.push({ def, segs: pdAgPlan(def, -1), e, cg, cone, seam, x: def.seam[0], z: def.seam[1], yaw: 0, walk: 0 });
  }
  Rg.endT = Math.max(...Rg.ag.map(a => a.segs[a.segs.length - 1].t1));
  return Rg;
}
function pdRegReset() {
  const Rg = PD.room.reg; Object.assign(Rg, { on: false, turn: false, done: false, ph: '', doorW: 0, warned: {}, seenT: 0 }); Rg.doorM.opacity = 0; Rg.seal.visible = false;
  for (const a of Rg.ag) { a.e.o.visible = false; a.cg.visible = false; a.seam.visible = false; a.seam.material.opacity = 0; }
}
function pdRegStep(dt) {
  const Rg = PD.room.reg;
  Rg.doorM.opacity += (Rg.doorW - Rg.doorM.opacity) * (RM ? 1 : Math.min(1, dt * 3));
  if (!Rg.on) return;
  if (Rg.ph === 'wait') {
    Rg.wt += dt; if (!((PD.hid >= 0 && Rg.wt > 1.5) || Rg.wt > 18)) return;
    Rg.ph = 'glow'; Rg.gt = 0; AU.sfx('whoosh'); for (const a of Rg.ag) a.seam.visible = true;
  }
  if (Rg.ph === 'glow') {
    Rg.gt += dt; const k = Math.min(1, Rg.gt / 2.4);
    for (const a of Rg.ag) { a.seam.scale.x = .02 + k * .6; a.seam.material.opacity = .25 + k * .6; }
    if (Rg.gt < 2.4) return;
    Rg.ph = 'search'; Rg.T = 0;
    // which hiding place gets only a passing look this time (PD.regVar picks one, for tests)
    Rg.skip = PD.regVar != null ? PD.regVar : Math.floor(Math.random() * PD_SPOT.length);
    for (const a of Rg.ag) a.segs = pdAgPlan(a.def, Rg.skip);
    Rg.endT = Math.max(...Rg.ag.map(a => a.segs[a.segs.length - 1].t1));
    for (const a of Rg.ag) { const s = pdAgAt(a.segs, 0); a.yaw = s.yaw; a.e.o.visible = true; }
  }
  Rg.T += dt; const T = Rg.T;
  for (const a of Rg.ag) {
    const s = pdAgAt(a.segs, T); a.s = s;
    if (Rg.turn) { const n = Rg.near === a, d = Math.hypot(PD.x - a.x, PD.z - a.z); if (n && d > 1.2 && !RM) { a.x += (PD.x - a.x) / d * dt * .6; a.z += (PD.z - a.z) / d * dt * .6; } }
    else { a.x = s.x; a.z = s.z; }
    const want = Rg.turn ? pdYaw(PD.x - a.x, PD.z - a.z) : s.yaw; a.yaw += angDiff(a.yaw, want) * (RM ? 1 : Math.min(1, dt * 5));
    const e = a.e, mv = s.moving && !Rg.turn; e.o.position.set(a.x, 0, a.z); e.o.rotation.y = a.yaw;
    a.walk += mv ? dt * 7 : 0; const sw = mv && !RM ? Math.sin(a.walk) : 0;
    e.legs[0].rotation.z = sw * .45; e.legs[1].rotation.z = -sw * .45; e.arms[0].a.rotation.z = -sw * .35; e.arms[1].a.rotation.z = s.check >= 0 || Rg.turn ? 1.35 : 1.0;
    a.cg.visible = s.on; a.cg.position.x = a.x; a.cg.position.z = a.z; a.cg.rotation.y = a.yaw;
    a.cone.material.opacity += ((s.check >= 0 || Rg.turn ? .42 : .26) - a.cone.material.opacity) * Math.min(1, dt * 6);
    // the seam they came through closes behind them
    if (a.seam.visible) { const k = T < 1.5 ? 1 : Math.max(0, 1 - (T - 1.5) / 1.2); a.seam.scale.x = .02 + .6 * k; a.seam.material.opacity = .85 * k; if (k <= 0) a.seam.visible = false; }
  }
  if (Rg.turn) return;
  if (PD.free && !G.failed) {
    const a = Rg.ag.find(a => pdSees({ x: a.x, z: a.z, yaw: a.yaw, check: a.s.check, on: a.s.on }, PD.x, PD.z, PD.hid));
    Rg.seenT = a ? Rg.seenT + dt : 0; if (a && Rg.seenT >= PD_SEE.grace) { pdSeen(a); return; }
  }
  // Vox whispers when one of them is about to check where Leo is
  if (PD.hid >= 0) Rg.ag.forEach((a, i) => { for (const g of a.segs) if (g.k === 'check' && g.spot === PD.hid && g.t0 > T && g.t0 - T < PD_WARN && !Rg.warned[i + ':' + g.t0]) { Rg.warned[i + ':' + g.t0] = 1; pdBark(pdWarn(g.spot, T), 5); } });
  if (T >= Rg.endT) Rg.done = true;
}
function pdWarn(spot, T) {
  const all = PD.room.reg.ag.flatMap(a => a.segs.filter(g => g.k === 'check'));
  const safe = [0, 1, 2].find(s => s !== spot && all.some(g => g.spot === s && g.t1 < T) && !all.some(g => g.spot === s && g.t1 > T && g.t0 < T + 14));
  return 'That one’s heading ' + PD_SPOT[spot].to + '. ' + (safe != null ? 'They’ve already looked ' + PD_SPOT[safe].name : 'Move once its light has passed');
}
function pdSeen(a) {
  const Rg = PD.room.reg; Rg.on = false; PD.free = false; a.cone.material.opacity = .8; AU.sfx('stamp'); G.fail('pdseen');
}

/* ---------- the frame ---------- */
function pdStep(dt) {
  if (!PD.on) return; if (G.scene || !$('panel').classList.contains('hide')) unlockPointer();
  if (G.paused) return;
  if (PD.where === 'taxi') pdTaxiStep(dt);
  if (PD.where === 'ml' && PD.ml) pdMlStep(dt);
  pdMove(dt);
  if (PD.shot) PD.shot.t += dt;
  if (PD.where === 'room' && PD.room) {
    const R = PD.room;
    if (PD.rate) { PD.hr += dt * PD.rate; if (PD.hrStop && PD.hr >= PD.hrStop) { PD.hr = PD.hrStop; PD.rate = 0; PD.hrStop = 0; } }
    pdPhase(false); pdClock(false);
    if (R.clockHand) { const d = new Date(), s = d.getSeconds(); R.clockHand.rotation.z = -((RM ? s : s + d.getMilliseconds() / 1000) / 60) * Math.PI * 2; }
    if (R.doorTw) { const w = R.doorTw; w.e = Math.min(1, w.e + dt / w.d); const k = w.e < .5 ? 2 * w.e * w.e : 1 - Math.pow(-2 * w.e + 2, 2) / 2; R.door.rotation.y = w.f + (w.t - w.f) * k; if (w.e >= 1) R.doorTw = null; }
    PD.eye += ((IN.sneak && PD.free ? 1.02 : 1.6) - PD.eye) * (RM ? 1 : Math.min(1, dt * 8));
    PD.hid = -1;
    if (PD.ch === 1 && IN.sneak) PD_SPOT.forEach((s, i) => { if (Math.hypot(PD.x - s.x, PD.z - s.z) < .55) PD.hid = i; });
    pdRufStep(dt); pdRegStep(dt); pdPassStep(dt);
    if (R.reg.turn && !RM) { const a = R.reg.near; if (a) { const want = Math.atan2(-(a.x - PD.x), -(a.z - PD.z)); PD.yaw += angDiff(PD.yaw, want) * Math.min(1, dt * 3); PD.pitch += (-.05 - PD.pitch) * Math.min(1, dt * 3); } }
  }
  if (PD.free && !G.scene && $('panel').classList.contains('hide') && IN.act) { const pr = pdPrompt(); if (pr) pr.fn(); }
}
function pdPrompt() {
  if (PD.free && PD.where === 'ml') return pdMlPrompt();
  if (!PD.free || PD.where !== 'room') return null;
  const near = (x, z, r) => Math.hypot(PD.x - x, PD.z - z) < r;
  if (PD.task === 'door' && near(-.15, 4.35, 1.4)) return { label: 'Shut the door', fn: () => { PD.task = 'speakers'; pdDoor(false); } };
  if (PD.task === 'speakers' && near(3, -3.85, 1.45)) return { label: 'Switch off the speakers', fn: () => { PD.task = 'sealed'; pdLofi(false); AU.voice(180, .06, 'square', .05); } };
  if (PD.task === 'rack' && PD.room.rackTo === 0 && PD.x > 13.85 && PD.z > .5 && PD.z < 1.25) return { label: 'Swing Rack 07’s door', fn: pdRackSwing };
  if (PD.task === 'hide' && !IN.sneak && PD_SPOT.some(s => near(s.x, s.z, .6))) return { label: 'Crouch to hide', fn: () => { IN.sneak = true; } };
  return null;
}
function pdHud() {
  setText('obj', G.obj || ''); const pr = PD.free && !G.scene ? pdPrompt() : null, key = IN.touch ? '' : IN.last === 'pad' ? '<kbd>A</kbd>' : '<kbd>E</kbd>';
  setText('prompt', pr ? key + pr.label : ''); setCls('prompt', 'hide', !pr); setCls('prompt', 'hot', false);
  setText('bActL', pr ? pr.label.split(' ')[0] : 'Use'); setCls('bAct', 'lit', !!pr); setCls('bAct', 'hide', !PD.free);
  setCls('bSneak', 'hide', !(PD.free && PD.ch === 1)); setCls('bSneak', 'on2', IN.sneak);
  setCls('lookpad', 'hide', !PD.free);
  const hint = $('pdHint'); hint.textContent = !locked() && !PD.noLock ? 'Click to look around · Esc to pause' : PD.ch === 1 ? 'WASD walk · C crouch · E use · Esc pause' : 'WASD walk · E use · Esc pause'; hint.classList.toggle('hide', !PD.free);
}
function pdRender() {
  const r = R3.rnd, T = R3.T3, sc = PD.sc;
  if (!sc || !PD.cam) { R3.show(false); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
  if (!R3.shown) { R3.show(true); R3.octx.setTransform(1, 0, 0, 1, 0, 0); R3.octx.clearRect(0, 0, R3.ov.width, R3.ov.height); }
  const c = PD.cam; c.aspect = V.W / V.H; c.fov = V.H > V.W ? 82 : 68; c.updateProjectionMatrix();
  if (!PD.lock) { c.position.set(PD.x, PD.eye + (PD.gy || 0), PD.z); c.rotation.set(PD.pitch, PD.yaw, 0); }
  else if (PD.shot) {
    const s = PD.shot, f = s.d ? Math.min(1, s.t / s.d) : 1, k = f * f * (3 - 2 * f), L = (a, b) => a + (b - a) * k;
    c.position.set(L(s.p0[0], s.p1[0]), L(s.p0[1], s.p1[1]), L(s.p0[2], s.p1[2])); c.lookAt(L(s.l0[0], s.l1[0]), L(s.l0[1], s.l1[1]), L(s.l0[2], s.l1[2]));
  }
  const tm = r.toneMapping, ex = r.toneMappingExposure, sh = r.shadowMap.enabled, st = r.shadowMap.type;
  r.toneMapping = sc.userData.tm ?? T.NoToneMapping; r.toneMappingExposure = sc.userData.exp || 1; r.shadowMap.enabled = !!sc.userData.sh; r.shadowMap.type = T.PCFShadowMap;
  try { r.setClearColor(0x000000, 1); r.clear(); r.render(sc, c); }
  finally { r.toneMapping = tm; r.toneMappingExposure = ex; r.shadowMap.enabled = sh; r.shadowMap.type = st; }
}
// the card at the end of a chapter
async function pdNext(title, line) {
  const el = $('chap'); el.innerHTML = '<div><div class="n">Past Due · Next</div><h2>' + title + '</h2><div class="p">' + line + '</div><div class="tap">' + (IN.touch ? 'Tap' : 'Press Enter') + '</div></div>';
  el.classList.remove('hide'); AU.sfx('stamp'); G.scene = true; const t0 = performance.now();
  await until(() => (IN.adv && performance.now() - t0 > 600) || performance.now() - t0 > 8000);
  el.classList.add('hide'); G.scene = false;
}
function pdFree(x, z, yaw) { Object.assign(PD, { x, z, yaw, pitch: 0, lock: false, shot: null, free: true, eye: 1.6 }); }

/* ---------- Chapter 1: A Room to Chill ---------- */
async function pdChapter1(cp) {
  const run = PD.run, R = PD.room, F = PD.ruf, fd = $('fade');
  if (cp < 1) {
    await chapterCard(1, 'A Room to Chill', 'Rayan’s room');
    // the taxi from the airport, at dusk, seen from the back seat
    PD.taxi = pdTaxiBuild(); PD.sc = PD.taxi.sc; PD.where = 'taxi';
    const eye = [-.38, 1.24, .42];
    pdShot(eye, [-.1, 1.15, -12]);
    await scene(async () => {
      caption('Kempegowda International Airport', '4:40 pm');
      await wait(2.6);
      await phone('vox', [['them', 'Tower on the lake road. Floor 7. The yellow door.'], ['them', 'I’ll be in Rayan’s room.'], ['me', 'Landed. On my way.']]);
      pdShot(eye, [-9, 1.3, -1], eye, [-9, 1.3, -5], 7);
      await say('cabbie', 'First time in Bangalore?');
      await say('leo', 'First time with nothing owed.');
      pdShot(eye, [.4, 1.36, -.3]);
      await say('cabbie', 'Then only the traffic can take your time.');
      pdShot(eye, [-.1, 1.15, -12], [-.38, 1.22, .3], [-.1, 1.1, -12], 4);
      caption('The lake road', 'Floor 7 is the top floor');
      await wait(3.4);
    });
    if (PD.run !== run) return;
    fd.classList.add('on'); await playWait(.6); PD.taxi = null;
    checkpoint(1);
  }
  // Rayan's room, facing the yellow door
  pdReset(); PD.hr = 18.3; PD.rate = 0; pdPhase(true); pdClock(true);
  PD.x = .2; PD.z = 1.6; PD.yaw = Math.PI; F.x = .7; F.z = 3.7; F.face = null; F.yaw = F.want = pdYaw(PD.x - F.x, PD.z - F.z);
  pdShot([.2, 1.6, 1.6], [.3, 1.3, 4.9]);
  fd.classList.remove('on');
  await scene(async () => {
    await wait(.8);
    pdRufAct('wave', 1.6);
    await say('vox', 'Welcome to Rayan’s room.');
    await say('vox', 'Rayan’s not here. The room is. You can stay the night');
    await say('leo', 'Thanks. Somewhere quiet is all I wanted.');
  });
  if (PD.run !== run) return;
  await pdDinner(run);
  if (PD.run !== run) return;
  pdSaveSet({ ch: 1, cp: 0, ch1: true });
  startChapter(1, 0, 'pd');
}
// dinner: hands off, the camera drifting round the room while they talk, until it's past midnight
async function pdDinner(run) {
  const R = PD.room, F = PD.ruf, food = R.food, fd = $('fade');
  await scene(async () => {
    pdLeo('sit'); F.x = 2.2; F.z = -2.4; pdRufGo(3, -3.75, 3, -4.6);
    pdShot([2.5, 1.9, 3.4], [-.6, .8, -3.3], [1.1, 1.8, 3.7], [-.9, .8, -3.4], 9);
    await wait(RM ? .4 : 2.2);
    pdLofi(true);
    await say('vox', 'Lo-fi. From the speakers by the turntable');
    await say('leo', 'I haven’t eaten since Dubai.');
    pdRufGo(.3, -2.3, -.9, -3.5);
    await say('vox', 'Saffron Table delivers. It’s the one I’d pick');
    await phone('saffron', [['me', 'One thali and a mango lassi, please. Floor 7, the yellow door.'], ['them', 'Order received. About 30 minutes.']]);
    // nothing to do but wait for the food
    PD.hr = 18.9; pdPhase(true);
    pdShot([2.6, 1.7, -.4], [-.9, .75, -3.5], [2.2, 1.6, -.9], [-.9, .75, -3.5], 10);
    await say('leo', 'Quiet. I could get used to this.');
    await say('vox', 'Nobody’s in a hurry here. Keep the beanbag');
    await say('leo', 'Already have.');
    F.x = .3; F.z = -2.3; F.tgt = null; F.face = [.9, -1.1];
    pdShot([.95, 1.3, -1.1], [.3, 1.05, -2.3], [.65, 1.3, -.95], [.3, 1.05, -2.3], 6);
    await say('leo', 'So are you Rayan?');
    await say('vox', PD_LINES.poke);
    // a knock at the yellow door
    PD.hr = 19.2; pdPhase(true); R.leo.o.visible = false; F.face = [-.15, 4.9];
    pdShot([-.9, 1.12, -3.2], [-.15, 1.2, 4.9]);
    await wait(.6); pdKnock(); await wait(1.4);
    await say('leo', 'Who knows I’m here?');
    await say('vox', 'Someone with a takeaway bag, I hope');
    pdRufGo(.45, 4.15, -.15, 4.9); await wait(RM ? .3 : 3.4);
    F.x = .45; F.z = 4.15; F.tgt = null; pdDoor(true);
    const C = R.courier; C.o.visible = true; C.o.position.set(-.15, 0, 5.75); C.o.rotation.y = pdYaw(0, -1); C.arms[1].a.rotation.z = .95;
    C.arms[1].hd.add(R.bag); R.bag.position.set(.06, -.2, 0); R.bag.rotation.set(0, Math.PI / 2, 0); R.bag.scale.setScalar(1 / (M8 * C.o.scale.x));
    pdLeo('sit'); pdShot([1.1, 1.6, 2.3], [-.15, 1.35, 5.3]);
    await say('courier', 'Saffron Table! One thali, one mango lassi');
    await say('leo', 'Right. Dinner.');
    // eating by the beanbag; the door left ajar
    C.o.visible = false; food.g.add(R.bag); R.bag.scale.setScalar(1); R.bag.rotation.set(0, .3, 0); R.bag.position.set(.3, .17, -3.25); food.g.visible = true;
    food.boxes[0].position.set(-.2, 0, -2.85); food.boxes[0].rotation.y = -.3;
    R.door.rotation.y = .35; R.doorTw = null; F.x = .55; F.z = -3.55; F.face = [-.9, -3.5];
    pdLeo('eat'); PD.hr = 19.6; pdPhase(true);
    pdShot([.55, 1.1, -1.2], [-.6, .75, -3.5], [.35, 1.05, -1.5], [-.7, .75, -3.5], 10);
    await say('vox', 'I don’t eat. I’ll keep you company');
    await say('leo', 'More for me.');
    // midnight on the wall clock
    pdLeo('sit'); PD.hr = 20.9; PD.rate = RM ? 0 : .75; PD.hrStop = 24.05;
    pdShot([-2.2, 1.6, -2.4], [-3, 2.02, -4.94]);
    await wait(RM ? 1.2 : 4.4); PD.hr = 24.05; PD.rate = 0; pdPhase(true); pdClock(true);
    pdRufAct('yawn', 2.6);
    pdShot([1.4, 2.1, -.2], [-.9, .7, -3.5], [1.1, 2.0, -.6], [-.9, .7, -3.5], 8);
    await say('vox', pdPick1(PD_LINES.yawn1));
    pdLeo('doze');
    await say('leo', 'Just for a minute.');
    fd.style.transition = 'opacity 3s'; fd.classList.add('on'); await wait(RM ? 1.2 : 3.4);
    caption('Rayan’s room', 'Leo sleeps on the beanbag. The lo-fi plays on.');
    await wait(2.8);
  });
  fd.style.transition = ''; fd.classList.add('on'); pdFoodHide(); pdLeo(null); PD.rate = 0;
  if (PD.run === run) await playWait(.4);
}

/* ---------- Chapter 2: The Knock ---------- */
async function pdChapter2(cp) {
  const run = PD.run, R = PD.room, F = PD.ruf, Rg = R.reg, fd = $('fade');
  PD.hr = 7.4; PD.rate = 1 / 120; pdPhase(true); pdClock(true);
  if (cp < 1) {
    fd.classList.add('on');
    await chapterCard(2, 'The Knock', 'Rayan’s room');
    R.door.rotation.y = .35; pdLofi(true);
    F.x = .2; F.z = -2.4; F.yaw = F.want = pdYaw(-1.1, -1);
    pdShot([-.9, 1.0, -3.35], [-.6, 2.4, 1], [-.9, 1.05, -3.35], [-.3, 1.2, 4.9], 4);
    fd.style.transition = 'opacity 2s'; fd.classList.remove('on');
    await scene(async () => {
      await wait(RM ? .6 : 2.4); fd.style.transition = '';
      await say('vox', 'Morning. The lo-fi played all night');
      await phone('registry', [['them', 'Please remain where you are. Your file is under review.']]);
      await say('leo', 'My file?');
      pdKnock(3, .55, .8); await wait(2);
      await say('vox', 'Nobody ordered anything this time');
      await say('leo', 'Shut the door. And the music. Quietly.');
    });
    if (PD.run !== run) return;
    fd.style.transition = '';
    // shut the yellow door, switch off the speakers, while someone keeps knocking, politely
    pdFree(-.9, -2.7, Math.PI); PD.task = 'door'; G.obj = 'Shut the yellow door';
    toast(IN.touch ? 'Drag on the left to walk, on the right to look. Action uses.' : 'WASD to walk, the mouse to look. E uses.', 4);
    clearInterval(PD.knockT); PD.knockT = setInterval(() => { if (PD.on && !G.paused && !G.failed) pdKnock(3, .55, .7); }, 7000);
    await until(() => PD.task !== 'door'); G.obj = 'Switch off the speakers';
    await until(() => PD.task !== 'speakers'); clearInterval(PD.knockT);
    PD.free = false; G.obj = '';
    // a seam of light round the door, then the seal
    await scene(async () => {
      pdShot([.5, 1.6, 2.4], [-.15, 1.2, 4.9]);
      await wait(.8); Rg.doorW = .9; AU.sfx('whoosh');
      await wait(RM ? .5 : 1.8);
      Rg.seal.visible = true; AU.sfx('stamp'); Rg.doorW = .35;
      await wait(1.2);
      await say('leo', 'It’s locked. From outside.');
      await say('vox', 'Hide. The corner by the lamp. Behind the beanbag. Beside the bookshelf');
    });
    if (PD.run !== run) return;
    checkpoint(1);
  } else {
    R.door.rotation.y = 0; Rg.doorW = .35; Rg.seal.visible = true; F.x = .9; F.z = .4; fd.classList.remove('on');
  }
  Rg.seal.visible = true; Rg.doorW = .35; R.door.rotation.y = 0;
  // hide while they search
  pdFree(.3, 0, 0); PD.task = 'hide'; G.obj = 'Hide, and stay low'; IN.sneak = false;
  toast(IN.touch ? 'Sneak crouches. Stay low in a hiding place.' : 'C crouches. Stay low in a hiding place.', 4);
  Object.assign(Rg, { on: true, ph: 'wait', wt: 0, T: 0, warned: {}, done: false, turn: false });
  await until(() => Rg.done);
  if (PD.run !== run) return;
  // they turn towards him
  PD.free = false; PD.task = ''; G.obj = '';
  Rg.near = Rg.ag.reduce((m, a) => Math.hypot(PD.x - a.x, PD.z - a.z) < Math.hypot(PD.x - m.x, PD.z - m.z) ? a : m); Rg.turn = true;
  await scene(async () => {
    await wait(RM ? .8 : 2.4);
    await say('vox', 'Don’t move.');
    fd.style.transition = 'opacity 1.2s'; fd.classList.add('on'); await wait(1.4);
  });
  fd.style.transition = ''; fd.classList.add('on');
  if (PD.run !== run) return;
  Rg.on = false; IN.sneak = false;
  pdSaveSet({ ch: 2, cp: 0, ch2: true }); pdLofi(false);
  startChapter(2, 0, 'pd');
}

/* ---------- Chapter 3: Behind the Bookshelf ---------- */
// where Leo can go behind the bookshelf: the site's own walkable pieces (VR in its source), plus the floor between the
// console and the east racks, which the site leaves out (here it closes the loop round the console)
const PD_PASS = [[5.45, -.42, 9.3, 1.0], [9.1, -2.5, 11.3, 1.0], [8.8, -5.85, 12.4, -2.3], [11.2, -.55, 12.75, 1.2], [11.2, -.55, 14.1, -.2], [11.2, .85, 14.1, 1.2], [13.95, -.55, 14.2, 1.2]];
const PD_RACK = [13.82, -.26, 14.46, .22];   // Rack 07's door, swung open, across that gap
function pdOkPass(x, z, who) {
  const R = PD.room, C = PD.chase;
  if (R && R.rackK > .5 && x > PD_RACK[0] && x < PD_RACK[2] && z > PD_RACK[1] && z < PD_RACK[3]) return false;
  if (who) { if (x > 4.2 && x <= 5.7 && z >= -.25 && z <= .85) return true; }   // the agents come through the bookshelf's doorway
  else if (C && C.ph !== 'back' && z < -1.3) return false;                       // the courtyard, while a seam is opening there
  return PD_PASS.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
}
function pdOk(x, z) { return PD.area === 'pass' ? pdOkPass(x, z) : PD.area === 'ml' ? pdOkMl(x, z) : pdOkRoom(x, z); }
const pdClear = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .15); for (let i = 1; i < n; i++) if (!pdOkPass(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 1)) return false; return true; };
// a little map of the passage for when they can't follow Leo's trail (the corridor, the fork, the courtyard, round the console)
const PD_NAV = { n: [[5.2, .3], [7.3, .3], [10.2, .2], [10.2, -1.9], [10.6, -4.0], [10.6, -5.4], [12.0, .3], [12.0, -.38], [14.08, -.38], [14.08, 1.02], [12.0, 1.02]],
  e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 6]] };
function pdNavNear(x, z) { let b = 0, bd = 1e9; PD_NAV.n.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd && pdClear(x, z, p[0], p[1])) { bd = d; b = i; } }); return b; }
function pdNavPath(a, b) {
  const n = PD_NAV.n, shut = PD.room.rackK > .5, D = n.map(() => 1e9), P = n.map(() => -1), done = n.map(() => false); D[a] = 0;
  for (;;) {
    let u = -1; D.forEach((d, i) => { if (!done[i] && d < 1e9 && (u < 0 || d < D[u])) u = i; }); if (u < 0 || u === b) break; done[u] = true;
    for (const [p, q] of PD_NAV.e) { if (shut && p === 8 && q === 9) continue; const v = p === u ? q : q === u ? p : -1; if (v < 0) continue; const d = D[u] + Math.hypot(n[u][0] - n[v][0], n[u][1] - n[v][1]); if (d < D[v]) { D[v] = d; P[v] = u; } }
  }
  const out = []; for (let v = b; v >= 0; v = P[v]) out.unshift(v); return out[0] === a ? out : [a];
}
LOOK.vance = { name: 'Assessor Vance', skin: '#c49a78', hair: '#6e6f73', top: '#2b2d31', top2: '#25272b', legs: '#2b2d31', col: '#dfe6ee' };
// dress a person as the Registry: grey gloves, a blank brass badge, a slate that glows
function pdRegDress(e, big) {
  const T = R3.T3, glove = new T.MeshStandardMaterial({ color: 0x8a8d93, roughness: .6 }), brass = new T.MeshStandardMaterial({ color: 0xb8913a, roughness: .3, metalness: .8 });
  for (const a of e.arms) a.hd.traverse(o => { if (o.isMesh) o.material = glove; });
  const bd = new T.Mesh(new T.BoxGeometry(.012, .05, .04), brass); bd.position.set(.165, 1.33, -.09); e.body.add(bd);
  const sl = new T.Mesh(new T.BoxGeometry(big ? .14 : .11, big ? .02 : .012, big ? .2 : .16), new T.MeshBasicMaterial({ color: 0xd8ecff })); sl.position.set(.08, -.07, 0); e.arms[1].hd.add(sl);
}
// a seam of white light on a wall (a plane that opens from a line), with a little light of its own
function pdSeam(x, z, ry, w, par) {
  const T = R3.T3, m = new T.Mesh(new T.PlaneGeometry(w || 1, 2.3), new T.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
  m.position.set(x, 1.15, z); m.rotation.y = ry; m.visible = false; (par || PD.room.root).add(m);
  const l = new T.PointLight(0xe8f0ff, 0, 4.5, 2); l.position.set(x - Math.sin(ry) * -.4, 1.4, z + Math.cos(ry) * .4); (par || PD.room.root).add(l);
  return { m, l, k: 0, to: 0 };
}
function pdSeamStep(s, dt) {
  s.k += (s.to - s.k) * (RM ? 1 : Math.min(1, dt * 2.5)); s.m.visible = s.k > .01;
  s.m.scale.x = .03 + s.k * .6; s.m.material.opacity = .9 * s.k; s.l.intensity = 2.6 * s.k;
}
// the passage's own pieces from the site's scene: the bookshelf on its hinge, the red book, the lights that come on when
// it opens (the passage, the moon gate, the view through it, the server room, the greenhouse), and Rack 07's door
function pdPassInit() {
  const R = PD.room, T = R3.T3; if (R.shelf) return;
  const bk = (R.eggs.vaultbook || [])[0]; R.book = bk; R.shelf = bk.parent.parent;
  const at = (x, y, z) => { let f = null; R.root.traverse(o => { if (o.isPointLight && Math.hypot(o.position.x - x, o.position.y - y, o.position.z - z) < .05) f = o; }); return f; };
  // the site's own values when the bookshelf is open (the greenhouse lamp as it is at dawn and dusk, which is the colour it was saved in)
  R.passL = [[7.2, 2.3, .3, 1.6], [10.6, 2.2, -4.6, 1.1], [10.6, 2, -8.2, 1.2], [12.9, 2.6, .3, 1.6], [14, 1.3, .3, .8], [10.2, 3.5, 5.4, 1.1]].map(([x, y, z, i]) => [at(x, y, z), i * Math.PI]).filter(a => a[0]);
  R.rack = (R.eggs.srdoor || [])[0]; R.rackMini = R.rack && R.rack.parent.children.find(c => c !== R.rack && !c.visible && c.isGroup);
  R.shelfK = 0; R.shelfTo = 0; R.passK = 0; R.passTo = 0; R.rackK = 0; R.rackTo = 0;
  R.vance = pdPerson(LOOK.vance, 1.86); pdRegDress(R.vance, true); R.vance.o.visible = false;
  R.seamY = pdSeam(8.68, -4.3, Math.PI / 2, 1); R.seamV = pdSeam(9.47, 1.12, Math.PI, .5);
  // the Stamp: a white seal on Leo's chest
  R.stampM = new T.Mesh(new T.CircleGeometry(.13, 32), R.reg.seal.material); R.stampM.visible = false; R.root.add(R.stampM);
}
function pdPassReset() {
  const R = PD.room; pdPassInit();
  R.shelfK = R.shelfTo = R.passK = R.passTo = R.rackK = R.rackTo = 0; R.book.rotation.z = 0;
  R.vance.o.visible = false; R.seamY.to = R.seamY.k = 0; R.seamV.to = R.seamV.k = 0; pdSeamStep(R.seamY, 0); pdSeamStep(R.seamV, 0); R.stampM.visible = false;
  PD.area = 'room'; PD.chase = null; PD.trail = [];
}
function pdPassStep(dt) {
  const R = PD.room; if (!R.shelf) return;
  const ease = k => k * k * (3 - 2 * k), mv = (k, to, s) => RM ? to : to > k ? Math.min(to, k + dt * s) : Math.max(to, k - dt * s);
  R.shelfK = mv(R.shelfK, R.shelfTo, 1 / 1.8); R.shelf.rotation.y = -1.35 * ease(R.shelfK);
  R.passK = mv(R.passK, R.passTo, 1); for (const [l, i] of R.passL) l.intensity = i * R.passK;
  R.rackK = mv(R.rackK, R.rackTo, 1.6); if (R.rack) { R.rack.rotation.y = -1.25 * ease(R.rackK); if (R.rackMini) R.rackMini.visible = R.rackK > .01; }
  pdSeamStep(R.seamY, dt); pdSeamStep(R.seamV, dt);
  if (PD.area === 'pass' && PD.free) { const t = PD.trail, l = t[t.length - 1]; if (!l || Math.hypot(PD.x - l[0], PD.z - l[1]) > .25) { t.push([PD.x, PD.z]); if (t.length > 500) t.shift(); } }
  pdChaseStep(dt);
}
// the chase: the two agents follow Leo's trail (or go straight for him when there's nothing in the way); where the trail
// is cut off (by Rack 07's door) they go the long way round. Vance takes the shortest way. They walk; Leo is a little faster.
function pdChaser(e, x, z, spd, reach) { return { e, x, z, yaw: 0, want: 0, spd, reach, stun: 0, wait: 0, on: false, idx: 0, walk: 0 }; }
function pdChaseStep(dt) {
  const C = PD.chase; if (!C || !C.on) return; C.T += dt;
  for (const a of C.ag) {
    if (!a.on) continue; const e = a.e; let mv = false;
    if (a.stun > 0) a.stun -= dt;
    else if (a.wait > 0) a.wait -= dt;
    else if (PD.free && !G.failed) {
      let tx = PD.x, tz = PD.z; const t = PD.trail, d0 = Math.hypot(tx - a.x, tz - a.z);
      if (!(d0 < 3.2 && pdClear(a.x, a.z, tx, tz))) {
        if (a.trail && t.length) {
          a.idx = Math.min(a.idx, t.length - 1);
          while (a.idx < t.length - 1 && Math.hypot(t[a.idx][0] - a.x, t[a.idx][1] - a.z) < .3) a.idx++;
          while (a.idx < t.length - 1 && Math.hypot(t[a.idx + 1][0] - a.x, t[a.idx + 1][1] - a.z) < 1.4 && pdClear(a.x, a.z, t[a.idx + 1][0], t[a.idx + 1][1])) a.idx++;
          if (pdClear(a.x, a.z, t[a.idx][0], t[a.idx][1])) [tx, tz] = t[a.idx]; else a.lost = true;
        } else a.lost = true;
        if (a.lost) { const p = pdNavPath(pdNavNear(a.x, a.z), pdNavNear(PD.x, PD.z)), k = p.length > 1 && pdClear(a.x, a.z, PD_NAV.n[p[1]][0], PD_NAV.n[p[1]][1]) ? p[1] : p[0]; [tx, tz] = PD_NAV.n[k]; a.lost = false; }
      } else a.idx = Math.max(a.idx, t.length - 1);
      const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), s = Math.min(d, a.spd * dt);
      if (d > .04) { a.x += dx / d * s; a.z += dz / d * s; a.want = pdYaw(dx, dz); mv = true; }
      if (Math.hypot(PD.x - a.x, PD.z - a.z) < a.reach && pdClear(a.x, a.z, PD.x, PD.z)) { pdCaught(a); return; }
    }
    for (const b of C.ag) if (b !== a && b.on) { const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d > 0 && d < .6) { const k = (.6 - d) / 2; if (pdOkPass(a.x + dx / d * k, a.z + dz / d * k, 1)) { a.x += dx / d * k; a.z += dz / d * k; } } }
    if (!mv && a.stun <= 0) a.want = pdYaw(PD.x - a.x, PD.z - a.z);
    a.yaw += angDiff(a.yaw, a.want) * (RM ? 1 : Math.min(1, dt * 8));
    e.o.position.set(a.x, 0, a.z); e.o.rotation.y = a.yaw;
    a.walk += mv ? dt * 8 : 0; const sw = mv && !RM ? Math.sin(a.walk) : 0;
    e.legs[0].rotation.z = sw * .5; e.legs[1].rotation.z = -sw * .5;
    e.arms[0].a.rotation.z = a.stun > 0 ? 1.9 : -sw * .4; e.arms[1].a.rotation.z = a.stun > 0 ? 2.3 : 1.35;
  }
}
function pdCaught(a) {
  const C = PD.chase; C.on = false; PD.free = false; AU.sfx('stamp'); pdFlash(); G.fail('pdcaught');
}
function pdFlash() { const f = $('pdFlash'); if (!f) return; f.classList.add('on'); setTimeout(() => f.classList.remove('on'), RM ? 120 : 260); }
// Rack 07's door, swung open into the gap behind the console: whoever is close behind is caught by it for a few seconds
function pdRackSwing() {
  const R = PD.room, C = PD.chase; R.rackTo = 1; AU.sfx('door'); PD.task = '';
  // whoever is close behind is caught by it; anyone else who followed him into the server room piles up behind them
  for (const a of C.ag) if (a.on && (Math.hypot(a.x - 14.05, a.z - (-.05)) < 2.7 || a.x > 11.1)) {
    a.stun = Math.hypot(a.x - 14.05, a.z - (-.05)) < 2.7 ? 4.5 : 3.8; a.idx = PD.trail.length - 1;
    if (a.x > 13.6 && a.z > -.4) a.z = -.42;   // the door sweeps anyone in its way back to the north side
  }
}
async function pdChapter3(cp) {
  const run = PD.run, R = PD.room, F = PD.ruf, Rg = R.reg, fd = $('fade'), A = Rg.ag[0].e, B = Rg.ag[1].e;
  PD.hr = 7.95; PD.rate = 0; pdPhase(true); pdClock(true); pdPassReset();
  Rg.ag.forEach(a => { a.cg.visible = false; a.seam.visible = false; });
  const stand = (e, x, z, yaw) => { e.o.visible = true; e.o.position.set(x, 0, z); e.o.rotation.y = yaw; e.legs.forEach(l => l.rotation.z = 0); e.arms[0].a.rotation.z = 0; e.arms[1].a.rotation.z = 1.35; };
  if (cp < 1) {
    fd.classList.add('on');
    await chapterCard(3, 'Behind the Bookshelf', 'Rayan’s room');
    // where Chapter 2 left them: the door sealed, two agents, Leo backing towards the bookshelf
    Rg.seal.visible = true; Rg.doorW = .35; R.door.rotation.y = 0;
    stand(A, -.7, -.5, pdYaw(1, .3)); stand(B, .1, 2.0, pdYaw(1, -.5));
    stand(R.leo, 3.15, 1.15, pdYaw(-1, -.3)); R.leo.arms[1].a.rotation.z = 0;
    F.x = 4.25; F.z = .35; F.tgt = null; F.face = [4.64, -.34]; F.yaw = F.want = pdYaw(.4, -.7);
    pdShot([-2.2, 1.75, .9], [3.7, 1.2, .3], [-1.9, 1.7, .7], [3.7, 1.2, .3], 6);
    fd.style.transition = 'opacity 1.2s'; fd.classList.remove('on');
    await scene(async () => {
      await wait(RM ? .4 : 1.6); fd.style.transition = '';
      await say('agent', 'Please remain where you are.');
      pdShot([1.4, 1.65, 1.9], [4.6, 1.45, -.3]);
      pdRufAct('point', 1.4); await wait(.5);
      // the red book tips, and the bookshelf swings open on its hinge
      const b0 = R.book.rotation.z; for (let i = 0; i <= 8 && !RM; i++) { R.book.rotation.z = b0 + .35 * Math.sin(i / 8 * Math.PI); await wait(.04); } R.book.rotation.z = b0;
      R.shelfTo = 1; AU.sfx('door'); AU.voice(90, 1.2, 'sawtooth', .04, 60);
      pdRufGo(4.35, 1.45, 5.3, .3);
      await wait(RM ? .3 : 1.9); R.passTo = 1;
      pdShot([1.5, 1.65, 2.0], [5.4, 1.35, .2], [1.9, 1.6, 1.7], [6.4, 1.35, .3], 5);
      await say('vox', 'The red book opens Rayan’s bookshelf. Through here');
      await say('leo', 'They’ll find me anywhere.');
      await say('vox', 'Then don’t be here when they do');
      fd.style.transition = 'opacity .6s'; fd.classList.add('on'); await wait(.7);
    });
    fd.style.transition = ''; if (PD.run !== run) return;
    checkpoint(1); cp = 1;
  }
  // the chase
  R.shelfTo = R.shelfK = 1; R.passTo = R.passK = 1; R.leo.o.visible = false; Rg.seal.visible = true; Rg.doorW = .35;
  const C = PD.chase = { on: false, T: 0, ph: cp < 2 ? 'run' : 'back', ag: [pdChaser(A, 5.0, .3, 1.9, .75), pdChaser(B, 4.6, .55, 1.9, .75), pdChaser(R.vance, 9.5, .75, 1.3, .7)] };
  C.ag[0].trail = C.ag[1].trail = true; PD.area = 'pass';
  if (cp < 2) {
    pdFree(6.0, .3, -Math.PI / 2); PD.trail = [[6.0, .3]];
    C.ag[0].on = C.ag[1].on = true; C.ag[0].wait = 1.6; C.ag[1].wait = 2.4;
    F.x = 8.3; F.z = .7; F.route = [[9.9, .65]]; F.tgt = null; F.face = null;
  } else {
    R.rackTo = R.rackK = 1; pdFree(12.0, 1.0, Math.PI / 2); PD.trail = [[12.0, 1.0]];
    Object.assign(C.ag[0], { x: 13.3, z: -.38, on: true, stun: 3 }); Object.assign(C.ag[1], { x: 12.7, z: -.38, on: true, stun: 3.5 });
    F.x = 11.6; F.z = .9; F.route = []; F.tgt = null;
  }
  for (const a of C.ag) if (a.on) { a.e.o.visible = true; a.e.o.position.set(a.x, 0, a.z); a.yaw = a.want = pdYaw(PD.x - a.x, PD.z - a.z); }
  fd.classList.remove('on'); C.on = true;
  if (cp < 2) {
    G.obj = 'Run. Through the passage'; toast(IN.touch ? 'Drag on the left to walk. Keep ahead of them.' : 'WASD to walk, Shift to run. Keep ahead of them.', 4);
    await until(() => PD.x > 9.1);
    // a seam opening in the courtyard: not that way
    R.seamY.to = 1; AU.sfx('whoosh'); G.obj = 'Straight on, into the server room';
    pdBark('Not left. Something’s coming through there. Straight on', 4.5); F.route = [[10.6, .65], [11.5, 1.0]];
    await until(() => PD.x > 11.4);
    G.obj = 'Lead them round the console, then swing Rack 07’s door'; PD.task = 'rack';
    pdBark('Round the console. When they’re close behind, swing Rack 07’s door open in their way', 5.5);
    await until(() => R.rackTo === 1);
    pdBark('Now back to the fork. Go', 3.5); G.obj = 'Back to the fork';
    C.ph = 'back'; checkpoint(2);
  } else { G.obj = 'Back to the fork'; C.ph = 'back'; }
  await until(() => PD.x < 11.6 && PD.z < 1.2);
  // the courtyard's seam closes; one opens by the greenhouse's glass door, and Assessor Vance steps out of it
  R.seamY.to = 0; R.seamV.to = 1; AU.sfx('whoosh'); G.obj = 'Left, into the courtyard';
  pdBark('Left. The courtyard', 3.5); F.route = [[10.5, -1.4], [11.3, -4.7]];
  await wait(1.6);
  const V = C.ag[2]; Object.assign(V, { x: 9.5, z: .75, on: true }); V.e.o.visible = true; V.e.o.position.set(V.x, 0, V.z); V.yaw = V.want = pdYaw(PD.x - V.x, PD.z - V.z);
  bark('vance', 'Reconciling file.', 3);
  await wait(1.2); R.seamV.to = 0;
  await until(() => PD.z < -3.6);
  await pdCornered(run);
}
// cornered at the moon gate: the Stamp, and the fall through the gate
async function pdCornered(run) {
  const R = PD.room, F = PD.ruf, C = PD.chase, L = R.leo, fd = $('fade');
  PD.free = false; C.on = false; G.obj = ''; PD.task = ''; IN.sneak = false;
  const [A, B, V] = C.ag, put = (a, x, z) => { a.on = false; a.x = x; a.z = z; a.e.o.visible = true; a.e.o.position.set(x, 0, z); a.e.o.rotation.y = pdYaw(10.6 - x, -5.0 - z); a.e.legs.forEach(l => l.rotation.z = 0); a.e.arms[0].a.rotation.z = 0; a.e.arms[1].a.rotation.z = 1.35; };
  put(V, 10.35, -3.05); put(A, 9.55, -2.75); put(B, 11.35, -2.7);
  L.o.visible = true; L.o.position.set(10.6, 0, -5.05); L.o.rotation.y = pdYaw(0, 1); L.legs.forEach(l => l.rotation.z = 0); L.arms.forEach(a => a.a.rotation.z = 0);
  F.route = []; F.tgt = null; F.x = 11.45; F.z = -5.0; F.face = [10.4, -3.0];
  await scene(async () => {
    pdShot([12.15, 2.1, -2.75], [10.6, 1.2, -5.1], [12.0, 2.0, -3.0], [10.6, 1.2, -5.1], 5);
    await say('leo', 'Dead end.');
    pdShot([10.75, 1.6, -4.75], [10.3, 1.5, -3.05]);
    V.e.arms[1].a.rotation.z = 1.5;
    await say('vance', 'Leo. Your balance is zero. That is an error, and errors get reconciled.');
    // the Stamp
    AU.sfx('stamp'); pdFlash(); R.stampM.visible = true; R.stampM.position.set(10.6, 1.28, -4.86); R.stampM.rotation.y = 0;
    pdShot([10.05, 1.5, -3.6], [10.85, 1.2, -5.1]);
    await say('leo', 'I can’t move.');
    pdRufGo(11.05, -5.2, 10.6, -5.05);
    await say('vox', 'The moon gate goes to Mandalink world. Hold on');
    await say('vance', 'Reconciling file.'); hideDlg();
    // Vox takes hold of him, and they tip back through the gate (seen from Leo's eyes; a cut with reduced motion)
    F.act = 'grab'; F.actT = 9; L.o.visible = false; R.stampM.visible = false;
    pdShot([10.6, 1.6, -5.05], [10.4, 1.5, -3.0], [10.6, 1.25, -7.4], [10.45, 1.75, -3.0], 2.6);
    AU.sfx('whoosh'); await wait(RM ? .6 : 2.7);
    pdShot([10.6, 1.25, -7.4], [10.6, 1.6, -12.4], [10.6, 1.3, -7.9], [10.6, 1.7, -12.4], 3);
    const f = $('pdFlash'); f.style.transition = 'opacity 1.6s'; f.classList.add('on'); await wait(RM ? .8 : 2.2);
    f.style.transition = 'background-color 1.2s'; f.style.background = '#05060a'; await wait(.9);
    caption('Mandalink world', 'Through the moon gate');
    await wait(2.2);
  });
  const f = $('pdFlash'); fd.style.transition = 'none'; fd.classList.add('on'); f.classList.remove('on'); f.style.transition = ''; f.style.background = '';
  await wait(.05); fd.style.transition = '';
  if (PD.run !== run) return;
  for (const a of C.ag) a.e.o.visible = false; L.o.visible = false; F.act = null;
  pdSaveSet({ ch: 3, cp: 0, ch3: true });
  startChapter(3, 0, 'pd');
}

/* ---------- Chapter 4: Mandalink Island ---------- */
// The site's Mandalink world (js/pdmlwdata.js, saved by tools/export-mandalink.js), as it is after its own story: Sun
// Wukong lost the cloud duel and stays as a friend. Everything the site has stays where it is; what's new is what the
// story brings (the seals on the two doorways, the seams, the agents, and the defences Leo builds out on the ring road
// and the far-off island past it). Wukong speaks short, simple Mandarin, with the pinyin and the English under it.
LOOK.wukong = { name: 'Sun Wukong', skin: '#f6d7b0', hair: '#a0643c', top: '#e4572e', top2: '#c8442a', legs: '#a0643c', col: '#e8b930' };
const pdWk = (zh, py, en) => zh + '\n' + py + '\n' + en;
// where you can walk, worked out the way the site does it (its plats.hub): the hub, the stepping stones, the six radical
// islands, the Hall of Fame island and its bridge, the far island of the cloud duel, the outer ring road, the golden
// paths out to it and the six outer islands
const PD_MLP = (() => {
  const P = [{ x: 0, z: 0, r: 5 }];
  for (let i = 0; i < 6; i++) {
    const an = -Math.PI / 2 + i * Math.PI / 3, c = Math.cos(an), s = Math.sin(an);
    P.push({ x: c * 6.1, z: s * 6.1, r: .55 }, { x: c * 7.5, z: s * 7.5, r: .55 }, { x: c * 11.5, z: s * 11.5, r: 3 });
  }
  P.push({ x: 0, z: -31, r: 3.6 }, { ax: 0, az: -14.3, bx: 0, bz: -27.7, w: 1 }, { x: 0, z: 24, r: 3.4 }, { x: 0, z: 0, r: 33.9, hole: 32.2 });
  for (const an of [-30, 30, 90, 150, 210]) { const a = an * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); P.push({ ax: c * 14.3, az: s * 14.3, bx: c * 32.4, bz: s * 32.4, w: 1.1 }); }
  for (const an of [-60, 0, 60, 120, 180, 240]) { const a = an * Math.PI / 180; P.push({ x: Math.cos(a) * 38, z: Math.sin(a) * 38, r: 4.6 }); }
  return P;
})();
// one of the far-off islands the site floats past the ring road "just for the view" (its buildOuter, k = 9): the lookout
const PD_FAR = (() => { const a = .9 * Math.PI * 2 + .3; return { a, x: Math.cos(a) * 54, z: Math.sin(a) * 54, r: 2.5, y: -.5 }; })();
// Wukong's staff, grown from the ring road out to it
const PD_STAFF = (() => { const c = Math.cos(PD_FAR.a), s = Math.sin(PD_FAR.a), r0 = 33.45, r1 = 54 - PD_FAR.r + .45; return { ax: c * r0, az: s * r0, bx: c * r1, bz: s * r1, w: .7, y0: -.02, y1: PD_FAR.y }; })();
// where the fiery eyes see seams opening: the ring road where the three golden paths on the east side meet it
const PD_MARK = [30, 0, -30].map(an => { const a = an * Math.PI / 180; return { an: a, x: Math.cos(a) * 33.15, z: Math.sin(a) * 33.15 }; });
function pdOnPlat(x, z, p) {
  if (p.ax !== undefined) { const dx = p.bx - p.ax, dz = p.bz - p.az, t = Math.max(0, Math.min(1, ((x - p.ax) * dx + (z - p.az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - (p.ax + dx * t), z - (p.az + dz * t)) < p.w / 2; }
  const d = Math.hypot(x - p.x, z - p.z); return d < p.r - .1 && !(p.hole && d < p.hole);
}
function pdOkMl(x, z) {
  if (PD_MLP.some(p => pdOnPlat(x, z, p)) || pdOnPlat(x, z, PD_FAR)) return true;
  return !!(PD.ml && PD.ml.staffK > .99 && pdOnPlat(x, z, PD_STAFF));
}
function pdMlGround(x, z) {
  if (pdOnPlat(x, z, PD_FAR)) return PD_FAR.y + .3;
  if (PD.ml && PD.ml.staffK > .99 && pdOnPlat(x, z, PD_STAFF) && !PD_MLP.some(p => pdOnPlat(x, z, p))) {
    const S = PD_STAFF, dx = S.bx - S.ax, dz = S.bz - S.az, t = clamp(((x - S.ax) * dx + (z - S.az) * dz) / (dx * dx + dz * dz), 0, 1); return S.y0 + (S.y1 + .3 - S.y0) * t + .09;
  }
  return 0;
}
// walking off an edge towards the next stone or island hops across, as Space does on the site (a gap up to about 1.3 m)
function pdHop(dx, dz) {
  const d = Math.hypot(dx, dz); if (!d || !pdOkMl(PD.x, PD.z)) return false; const ux = dx / d, uz = dz / d;
  for (let k = .25; k <= 1.35; k += .1) {
    if (!pdOkMl(PD.x + ux * k, PD.z + uz * k)) continue;
    const e = pdOkMl(PD.x + ux * (k + .3), PD.z + uz * (k + .3)) ? k + .3 : k;
    PD.hop = { x0: PD.x, z0: PD.z, x1: PD.x + ux * e, z1: PD.z + uz * e, t: 0, d: RM ? 0 : .38 + e * .08 }; AU.sfx('whoosh', .25); return true;
  }
  return false;
}
// new materials take their colours as they are, like the exported scene's (r128 didn't convert them)
function pdMat(Ty, o) { const T = R3.T3, cm = T.ColorManagement.enabled; T.ColorManagement.enabled = false; try { return new T[Ty](o); } finally { T.ColorManagement.enabled = cm; } }
function pdMlInit() {
  if (PD.ml) return; const T = R3.T3;
  const root = pdRoomLoad(T, R3.rnd, PD_MLW.scene), M = PD.ml = { root, bob: [], drift: [], seams: [], ag: [], bar: [], staffK: 0, staffTo: 0 };
  root.userData.tm = T.NoToneMapping; root.userData.sh = false;
  root.traverse(o => {
    if (o.isMesh && o.material && o.material.side === T.BackSide && o.geometry.type === 'SphereGeometry') o.material.fog = false;   // the site's sky ignores the fog
    const u = o.userData || {};
    if (u.mk === 'wk') M.wkO = o;
    if (u.home) M.home = o;
    if (u.mldoor) M.door = o;
    if (u.base != null && o.isMesh) M.bob.push([o, u.base, Math.random() * 6]);
    if (u.a != null && u.r != null && u.y != null) M.drift.push(o);
    if (o.isMesh && o.material && o.material.side === T.BackSide && o.geometry.type === 'SphereGeometry') M.sky = o;
  });
  // Sun Wukong: the site's own chibi figure, its eyes (for the fiery golden eyes) and the staff in its hand
  const W = M.wk = { o: M.wkO, x: 0, z: 0, y: 0, tgt: null, face: null, sp: 4.5, eyes: [], fly: 0, lift: 0 };
  W.o.traverse(c => { if (!c.isMesh) return; const g = c.geometry, p = g.parameters || {};
    if (g.type === 'SphereGeometry' && Math.abs(p.radius - .05) < .001) W.eyes.push(c);
    if (g.type === 'CylinderGeometry' && Math.abs(p.height - 1.3) < .001) W.hand = c; });
  W.eyeM = W.eyes.length ? W.eyes[0].material : null; W.gold = pdMat('MeshBasicMaterial', { color: 0xffd23f });
  W.x = W.o.position.x; W.z = W.o.position.z;
  // the staff that grows (如意金箍棒): red, with gold caps, as the site draws it
  const red = pdMat('MeshStandardMaterial', { color: 0xC0271C, roughness: .5 }), gold = pdMat('MeshStandardMaterial', { color: 0xE8B930, roughness: .35, metalness: .6 });
  M.staff = new T.Group(); const rod = new T.Mesh(new T.CylinderGeometry(.09, .09, 1, 14), red); rod.rotation.z = Math.PI / 2; rod.position.x = .5; M.staff.add(rod); M.staffRod = rod;
  M.staffCap = [0, 1].map(k => { const c = new T.Mesh(new T.CylinderGeometry(.115, .115, .28, 14), gold); c.rotation.z = Math.PI / 2; M.staff.add(c); return c; });
  M.staff.visible = false; root.add(M.staff);
  // the two doorways, Sealed from the room's side: the seal on each, and a thin seam of light round it
  const sealT = PD.room.reg.seal.material.map, sealM = () => new T.MeshBasicMaterial({ map: sealT, transparent: true, depthWrite: false, side: T.DoubleSide });
  M.seal1 = new T.Mesh(new T.CircleGeometry(.3, 40), sealM()); M.seal1.position.set(0, 1.25, -.05); M.home.add(M.seal1);
  M.seal2 = new T.Mesh(new T.CircleGeometry(.24, 40), sealM()); M.seal2.position.set(0, 1.05, .05); M.door.add(M.seal2);
  const rim = pdMat('MeshBasicMaterial', { color: 0xf4f8ff, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  M.rim1 = new T.Mesh(new T.TorusGeometry(.86, .025, 8, 64), rim); M.rim1.position.set(0, 1.25, 0); M.home.add(M.rim1);
  M.rim2 = new T.Group(); [[-.47, 1.05, .03, 2.05], [.47, 1.05, .03, 2.05]].forEach(([x, y, w, h]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), rim); m.position.set(x, y, .06); M.rim2.add(m); });
  const top = new T.Mesh(new T.PlaneGeometry(.97, .03), rim); top.position.set(0, 2.07, .06); M.rim2.add(top); M.door.add(M.rim2);
  // seams in the sky: long white tears, high over the islands
  const seamM = () => new T.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2 + .2, r = k < 4 ? 3 + k * 1.5 : 12 + (k % 5) * 5, m = new T.Mesh(new T.PlaneGeometry(.4, 5 + (k % 3) * 2.5), seamM());
    m.position.set(Math.cos(a) * r, 11 + (k % 4) * 2.5, Math.sin(a) * r); m.rotation.set(0, -a, (k % 2 ? .25 : -.2)); m.visible = false; root.add(m);
    M.seams.push({ m, k: 0, to: 0, w: .03 });
  }
  // the fiery eyes' marks: a gold ring on the road and a column of light over it
  M.marks = PD_MARK.map(p => {
    const g = new T.Group(); g.position.set(p.x, 0, p.z); g.visible = false; root.add(g);
    const ring = new T.Mesh(new T.RingGeometry(.55, .75, 40), pdMat('MeshBasicMaterial', { color: 0xFFC93C, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .02; g.add(ring);
    const col = new T.Mesh(new T.CylinderGeometry(.5, .5, 9, 24, 1, true), pdMat('MeshBasicMaterial', { color: 0xFFC93C, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false }));
    col.position.y = 4.5; g.add(col); return { g, ring, col, p, done: false };
  });
  // Vox's blocks, for the barricades and the lookout
  M.blockG = new T.BoxGeometry(.42, .42, .42); M.blockM = [0xC9BFAC, 0xD9B48A, 0xB8AE9C, 0xE4C79E].map(c => pdMat('MeshStandardMaterial', { color: c, roughness: 1 }));
  M.woodM = pdMat('MeshStandardMaterial', { color: 0x8A5A2B, roughness: .9 }); M.clothM = pdMat('MeshStandardMaterial', { color: 0xE4572E, roughness: .8, side: T.DoubleSide });
  // the Registry: agents with their slates, and the seam on the 木 island they step out of
  for (let k = 0; k < 2; k++) { const e = pdPerson(LOOK.agent, 1.84, root); pdRegDress(e); e.o.visible = false; M.ag.push({ e, x: 0, z: 0, yaw: 0, on: false, walk: 0, frz: 0, fold: 0, aim: 0, rest: 0 }); }
  const ia = -Math.PI / 2 + Math.PI / 3, sx = Math.cos(ia) * 13.2, sz = Math.sin(ia) * 13.2;
  M.seamA = pdSeam(sx, sz, -ia - Math.PI / 2, 1, root); M.seamA.m.position.y = 1.15; M.seamAt = [sx, sz];
  M.aura = new T.Mesh(new T.TorusGeometry(.5, .03, 8, 40), W.gold); M.aura.rotation.x = Math.PI / 2; M.aura.visible = false; root.add(M.aura);
  // Leo, for Wukong's seventy-two transformations (a decoy that looks just like him)
  M.decoy = pdPerson(LOOK.leo, 1.76, root); M.decoy.o.visible = false;
  M.puffs = []; M.clones = [];
  M.lookout = null;
}
function pdMlReset() {
  const M = PD.ml, W = M.wk; M.staffK = M.staffTo = 0; M.staff.visible = false; if (W.hand) W.hand.visible = true;
  for (const s of M.seams) { s.k = s.to = 0; s.m.visible = false; }
  for (const k of M.marks) { k.g.visible = false; k.done = false; }
  for (const b of M.bar) M.root.remove(b.g); M.bar = []; if (M.lookout) { M.root.remove(M.lookout.g); M.lookout = null; }
  for (const a of M.ag) { a.on = false; a.frz = 0; a.fold = 0; a.e.o.visible = false; a.e.o.scale.setScalar(1.84 / 1.8 / M8); }
  M.seamA.to = M.seamA.k = 0; pdSeamStep(M.seamA, 0); M.aura.visible = false; M.decoy.o.visible = false;
  for (const c of M.clones) M.root.remove(c); M.clones = []; for (const p of M.puffs) M.root.remove(p.m); M.puffs = [];
  pdWkEyes(false); M.seal1.visible = M.seal2.visible = M.rim1.visible = M.rim2.visible = true;
  W.tgt = null; W.face = null; W.o.visible = true; W.x = 1.6; W.z = -2.9; W.fly = 0;
}
function pdWkEyes(on) { const W = PD.ml.wk; for (const e of W.eyes) e.material = on ? W.gold : W.eyeM; }
function pdWkGo(x, z, sp) { const W = PD.ml.wk; W.tgt = [x, z]; W.sp = sp || 4.5; }
// a puff of cloud, for a transformation or a clone
function pdPuff(x, y, z) {
  const T = R3.T3, M = PD.ml, m = new T.Mesh(new T.SphereGeometry(.5, 14, 10), pdMat('MeshBasicMaterial', { color: 0xFFFFFF, transparent: true, opacity: .9, depthWrite: false }));
  m.position.set(x, y, z); M.root.add(m); M.puffs.push({ m, t: 0 }); AU.sfx('whoosh', .5);
}
// Vox stacks a barricade of blocks along the outer edge of the road, facing out to where the seam will open
function pdBarricade(mk) {
  const T = R3.T3, M = PD.ml, g = new T.Group(), a = mk.p.an, tx = -Math.sin(a), tz = Math.cos(a), x = Math.cos(a) * 33.5, z = Math.sin(a) * 33.5;
  g.position.set(x, 0, z); g.rotation.y = Math.atan2(-tz, tx) + 0; M.root.add(g);
  const blocks = [];
  const put = (lx, y, m) => { const b = new T.Mesh(M.blockG, M.blockM[m % 4]); b.position.set(lx, y + .21, 0); b.rotation.y = (m % 3 - 1) * .04; b.scale.setScalar(.001); g.add(b); blocks.push(b); };
  for (let i = 0; i < 5; i++) put(-.88 + i * .44, 0, i); for (let i = 0; i < 4; i++) put(-.66 + i * .44, .42, i + 1); for (let i = 0; i < 2; i++) put(-.22 + i * .44, .84, i + 2);
  for (const sx of [-1.25, 1.25]) { const p = new T.Mesh(new T.CylinderGeometry(.06, .07, 1.7, 8), M.woodM); p.position.set(sx, .85, 0); g.add(p); }
  const cl = new T.Mesh(new T.PlaneGeometry(2.5, .34), M.clothM); cl.position.set(0, 1.55, 0); g.add(cl);
  const B = { g, blocks, t: 0 }; M.bar.push(B); return B;
}
function pdLookout() {
  const T = R3.T3, M = PD.ml, g = new T.Group(), cx = PD_FAR.x - Math.cos(PD_FAR.a) * 1.3, cz = PD_FAR.z - Math.sin(PD_FAR.a) * 1.3;
  g.position.set(cx, PD_FAR.y + .3, cz); M.root.add(g); const blocks = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const b = new T.Mesh(M.blockG, M.blockM[(i + j) % 4]); b.position.set(-.44 + i * .44, .21 + j * .42, .9); b.scale.setScalar(.001); g.add(b); blocks.push(b); }
  const pole = new T.Mesh(new T.CylinderGeometry(.05, .06, 3.2, 8), M.woodM); pole.position.set(.9, 1.6, .6); g.add(pole);
  const lan = new T.Mesh(new T.SphereGeometry(.2, 14, 10), pdMat('MeshStandardMaterial', { color: 0xFFD27A, emissive: 0xFFB84A, emissiveIntensity: .7 })); lan.scale.y = 1.3; lan.position.set(.9, 3.05, .6); g.add(lan);
  const fl = new T.Mesh(new T.PlaneGeometry(.7, .4), M.clothM); fl.position.set(1.27, 2.7, .6); g.add(fl);
  g.lookAt(0, PD_FAR.y + .3, 0);
  M.lookout = { g, blocks, t: 0 }; M.bar.push(M.lookout);
}
function pdMlStep(dt) {
  const M = PD.ml, W = M.wk, t = G.time;
  // a hop across a gap
  if (PD.hop) { const h = PD.hop; h.t += dt; const k = h.d ? Math.min(1, h.t / h.d) : 1; PD.x = h.x0 + (h.x1 - h.x0) * k; PD.z = h.z0 + (h.z1 - h.z0) * k; PD.hopY = RM ? 0 : Math.sin(k * Math.PI) * .4; if (k >= 1) { PD.hop = null; PD.hopY = 0; AU.sfx('step', .9); } }
  PD.gy = pdMlGround(PD.x, PD.z) + (PD.hopY || 0); PD.eye = 1.6;
  if (PD.stampT > 0) PD.stampT -= dt;
  if (M.sky) M.sky.position.set(PD.x, 0, PD.z);
  // what floats on the site floats here (not with reduced motion)
  if (!RM) { for (const [o, b, p] of M.bob) o.position.y = b + Math.sin(t * 1.3 + p) * .12; for (const o of M.drift) { const u = o.userData, a = u.a + t * .02; o.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * .6 + u.a) * .3, Math.sin(a) * u.r); } }
  // Wukong on his cloud
  let mv = false;
  if (W.tgt) { const dx = W.tgt[0] - W.x, dz = W.tgt[1] - W.z, d = Math.hypot(dx, dz); if (d < .05 || RM) { W.x = W.tgt[0]; W.z = W.tgt[1]; W.tgt = null; } else { const s = Math.min(d, W.sp * dt); W.x += dx / d * s; W.z += dz / d * s; mv = d > .4; } }
  W.fly += ((mv ? 1 : 0) - W.fly) * Math.min(1, dt * 3);
  const fp = W.face || (mv ? [W.tgt[0], W.tgt[1]] : [PD.x, PD.z]);
  const want = Math.atan2(fp[0] - W.x, fp[1] - W.z); W.o.rotation.y += angDiff(W.o.rotation.y, want) * (RM ? 1 : Math.min(1, dt * 6));
  W.o.position.set(W.x, pdMlGround(W.x, W.z) + .1 + W.fly * .5 + W.lift + (RM ? 0 : Math.sin(t * 2.2) * .12), W.z);
  // his staff, growing or shrinking between two points
  if (M.staff.visible) {
    M.staffK += ((M.staffTo) - M.staffK) * (RM ? 1 : Math.min(1, dt * 2.2)); if (Math.abs(M.staffTo - M.staffK) < .004) M.staffK = M.staffTo;
    const S = M.staffSeg, L = .9 + (S.len - .9) * M.staffK; M.staffRod.scale.y = L; M.staffRod.position.x = L / 2; M.staffCap[0].position.x = 0; M.staffCap[1].position.x = L;
    M.staff.position.set(S.x, S.y, S.z); M.staff.rotation.set(0, S.ry, S.rz);
  }
  // the seams in the sky, and the seam on the 木 island
  for (const s of M.seams) { s.k += (s.to - s.k) * (RM ? 1 : Math.min(1, dt * 1.5)); s.m.visible = s.k > .01; s.m.material.opacity = .9 * s.k; s.m.scale.x = .05 + s.k * (1 + (RM ? 0 : Math.sin(t * 3 + s.m.position.x) * .15)); }
  pdSeamStep(M.seamA, dt);
  for (const k of M.marks) if (k.g.visible) { k.ring.rotation.z += RM ? 0 : dt * .8; k.col.material.opacity = .12 + (RM ? 0 : Math.sin(t * 3) * .05); }
  // blocks popping into place
  for (const b of M.bar) { b.t += dt; b.blocks.forEach((m, i) => { const k = RM ? 1 : clamp((b.t - i * .09) / .22, 0, 1); m.scale.setScalar(Math.max(.001, k < 1 ? k * (1.15 - .15 * k) : 1)); }); }
  for (let i = M.puffs.length - 1; i >= 0; i--) { const p = M.puffs[i]; p.t += dt; const k = p.t / .7; p.m.scale.setScalar(.4 + k * 1.6); p.m.material.opacity = .9 * (1 - k); if (k >= 1) { M.root.remove(p.m); M.puffs.splice(i, 1); } }
  for (const c of M.clones) { c.position.y = .1 + (RM ? 0 : Math.sin(t * 2.4 + c.userData.p) * .14); c.rotation.y = Math.atan2(PD.x - c.position.x, PD.z - c.position.z); }
  pdMlAgStep(dt);
  pdRufStep(dt);
}
// an agent: walks straight for Leo (hopping the gaps between stones), holds up his slate when he's close (a Stamp holds
// Leo still for a moment), and reaching him is a catch. Wukong's freezing spell holds an agent still; then the staff
// knocks his seam shut, and he's folded back into the light.
function pdMlAgStep(dt) {
  const M = PD.ml, W = M.wk;
  M.aura.visible = false;
  for (const a of M.ag) {
    if (!a.on) continue; const e = a.e; let mv = false;
    if (a.fold > 0) {
      a.fold += dt; const k = Math.min(1, a.fold / 1.4), [sx, sz] = M.seamAt;
      a.x += (sx - a.x) * Math.min(1, dt * 2.5); a.z += (sz - a.z) * Math.min(1, dt * 2.5);
      e.o.scale.setScalar(Math.max(.001, (1 - k)) * 1.84 / 1.8 / M8); if (k >= 1) { a.on = false; e.o.visible = false; }
    } else if (a.frz > 0) {
      M.aura.visible = true; M.aura.position.set(a.x, .9 + (RM ? 0 : Math.sin(G.time * 4) * .3), a.z);
    } else if (a.rest > 0) a.rest -= dt;
    else if (PD.free && !G.failed && a.chase) {
      const dx = PD.x - a.x, dz = PD.z - a.z, d = Math.hypot(dx, dz);
      if (d > .1) { const s = Math.min(d, 1.7 * dt); a.x += dx / d * s; a.z += dz / d * s; a.yaw = pdYaw(dx, dz); mv = true; }
      // the Stamp: his slate held on Leo for a second holds him still for a moment, while the agent writes it up
      a.aim = d < 2.3 ? a.aim + dt : 0;
      if (a.aim > 1.1 && !(PD.stampT > 0)) { a.aim = 0; a.rest = 1.9; PD.stampT = 1.4; AU.sfx('stamp'); pdFlash(); pdBark(pdPick1(['Stamped. It wears off. Move as soon as it does', 'That’s a Stamp. A moment, then go']), 3); }
      if (d < .8) { pdMlCaught(); return; }
    }
    a.walk += mv ? dt * 8 : 0; const sw = mv && !RM ? Math.sin(a.walk) : 0;
    const gy = pdOkMl(a.x, a.z) ? pdMlGround(a.x, a.z) : .25;
    e.o.position.set(a.x, gy, a.z); e.o.rotation.y = a.yaw;
    e.legs[0].rotation.z = a.frz > 0 ? .3 : sw * .5; e.legs[1].rotation.z = a.frz > 0 ? -.2 : -sw * .5;
    e.arms[0].a.rotation.z = a.frz > 0 ? .6 : -sw * .4; e.arms[1].a.rotation.z = a.frz > 0 || a.aim > .3 ? 1.6 : 1.1;
  }
}
function pdMlCaught() { PD.free = false; for (const a of PD.ml.ag) a.chase = false; AU.sfx('stamp'); pdFlash(); G.fail('pdstamped'); }
function pdMlPrompt() {
  const M = PD.ml, near = (x, z, r) => Math.hypot(PD.x - x, PD.z - z) < r;
  if (PD.task === 'portal' && near(0, 3.4, 1.5)) return { label: 'Try the portal home', fn: () => { PD.task = 'door'; AU.sfx('stamp', .5); pdFlash(); pdBark('Sealed. From the room’s side', 3.5); G.obj = 'Try the Mandalink door'; } };
  if (PD.task === 'door' && near(-2.1, -1.05, 1.5)) return { label: 'Try the Mandalink door', fn: () => { PD.task = 'doors'; AU.sfx('stamp', .5); pdFlash(); } };
  if (PD.task === 'build') { const k = M.marks.find(k => !k.done && near(k.p.x, k.p.z, 1.7)); if (k) return { label: 'Build a barricade here', fn: () => pdMlBuild(k) }; }
  if (PD.task === 'staff' && near(PD_STAFF.ax, PD_STAFF.az, 1.7)) return { label: 'Ask Wukong for his staff', fn: () => { PD.task = 'staffing'; } };
  if (PD.task === 'lookout' && pdOnPlat(PD.x, PD.z, PD_FAR)) return { label: 'Set up the lookout', fn: () => { PD.task = 'lookingout'; } };
  return null;
}
function pdMlBuild(k) {
  const F = PD.ruf; k.done = true; k.g.visible = false; AU.sfx('door', .5);
  pdBarricade(k); F.x = k.p.x - Math.cos(k.p.an) * .7 + Math.sin(k.p.an) * .9; F.z = k.p.z - Math.sin(k.p.an) * .7 - Math.cos(k.p.an) * .9; F.tgt = null; pdRufAct('grab', 1.2);
  const left = PD.ml.marks.filter(m => !m.done).length;
  pdBark(left ? pdPick1(['One barricade. ' + left + ' to go', 'Blocks, stacked. ' + left + ' more marks']) : 'That’s the last mark', 3);
}
// lay the staff from one point to another (a, its height, and b, its height)
function pdStaffLay(ax, ay, az, bx, by, bz) {
  const M = PD.ml, dx = bx - ax, dy = by - ay, dz = bz - az, h = Math.hypot(dx, dz);
  M.staffSeg = { x: ax, y: ay, z: az, len: Math.hypot(h, dy), ry: Math.atan2(-dz, dx), rz: Math.atan2(dy, h) };
  M.staff.visible = true; M.staffK = 0; if (PD.ml.wk.hand) PD.ml.wk.hand.visible = false;
}
async function pdChapter4(cp) {
  const run = PD.run, F = PD.ruf, fd = $('fade');
  pdMlInit(); const M = PD.ml, W = M.wk; pdMlReset();
  PD.sc = M.root; PD.where = 'ml'; PD.area = 'ml'; PD.gy = 0; PD.hop = null; PD.stampT = 0; PD.task = '';
  M.root.add(F.e.o); F.gy = 0; F.hold = 0;
  const wsay = (zh, py, en) => say('wukong', pdWk(zh, py, en));
  if (cp < 1) {
    fd.classList.add('on');
    await chapterCard(4, 'Mandalink Island', 'Mandalink world');
    // they land on the hub, out of the white
    W.o.visible = false; F.x = 1.55; F.z = -.15; F.face = [0, 1.6]; F.yaw = F.want = pdYaw(-1.55, 1.75);
    pdShot([0, 7.5, 9], [0, .6, 0], [0, 1.6, 2.6], [0, 1.2, -2.2], 4.5);
    const f = $('pdFlash'); f.style.transition = 'none'; f.classList.add('on'); fd.classList.remove('on'); await wait(.05);
    f.style.transition = 'opacity 1.6s'; f.classList.remove('on');
    await scene(async () => {
      caption('Mandalink world', 'The hub');
      await wait(RM ? .8 : 4); f.style.transition = '';
      await say('leo', 'I can move again.');
      await say('vox', 'The Stamp wore off on the way through. This is Mandalink world');
      pdShot([0, 1.6, 2.6], [0, 1.25, -.6]);
      await say('vox', 'You collect radicals here and combine them at the shrine. Rayan made it');
      await say('leo', 'Then let’s go back before they follow us.');
    });
    if (PD.run !== run) return;
    pdFree(0, .9, Math.PI); PD.task = 'portal'; G.obj = 'Try the portal home';
    toast(IN.touch ? 'Drag on the left to walk. Walk off an edge towards a stone to hop across.' : 'WASD to walk. Walk off an edge towards a stone to hop across.', 4.5);
    await until(() => PD.task === 'doors');
    PD.free = false; G.obj = '';
    await scene(async () => {
      pdShot([-.4, 1.6, .9], [-2.5, 1.2, -1.3]);
      await say('vox', 'That one’s Sealed too. Both doorways, from the room’s side');
      await say('leo', 'So we’re shut in.');
      await say('vox', 'Shut in with someone, at least. Look up');
      // Sun Wukong, on his somersault cloud
      W.o.visible = true; W.x = -14; W.z = -9; W.lift = 3; pdWkGo(-.9, -2.6, 9);
      pdShot([.4, 1.5, 1.1], [-3, 2.6, -4], [.4, 1.5, 1.1], [-.9, 1.1, -2.6], 2.2); AU.sfx('whoosh');
      for (let i = 0; i < 25 && W.lift > 0; i++) { W.lift = Math.max(0, W.lift - .14); await wait(.06); } W.lift = 0;
      await wsay('你好！你是来玩的吗？', 'Nǐ hǎo! Nǐ shì lái wán de ma?', 'Hello! Did you come to play?');
      await say('leo', 'Not exactly.');
      await wsay('玩捉人！来追我！', 'Wán zhuō rén! Lái zhuī wǒ!', 'Let’s play tag! Come and catch me!');
    });
    if (PD.run !== run) return;
    // tag: he hops off to the 女 island and waits, laughing, for Leo to catch up
    const ix = Math.cos(-Math.PI / 2 + 2 * Math.PI / 3) * 11.5, iz = Math.sin(-Math.PI / 2 + 2 * Math.PI / 3) * 11.5;
    pdWkGo(ix * .92, iz * .92, 3.2); pdFree(-.2, 1.2, Math.atan2(-(ix + .2), -(iz - 1.2))); G.obj = 'Catch Sun Wukong (the 女 island)';
    pdBark('He wants a game. Hop across the stones after him', 4);
    await until(() => !W.tgt && Math.hypot(PD.x - W.x, PD.z - W.z) < 1.9);
    PD.free = false; G.obj = '';
    await scene(async () => {
      // from the side, so both of them are in the shot
      const mx = (PD.x + W.x) / 2, mz = (PD.z + W.z) / 2, dx = W.x - PD.x, dz = W.z - PD.z, dl = Math.hypot(dx, dz) || 1;
      pdShot([mx - dz / dl * 2.6, 1.7 + PD.gy, mz + dx / dl * 2.6], [mx, 1.0 + PD.gy, mz]);
      F.tgt = null; F.x = PD.x + dz / dl * 1.1 - dx / dl * .5; F.z = PD.z - dx / dl * 1.1 - dz / dl * .5;
      await wsay('哈哈！你好快！', 'Hāhā! Nǐ hǎo kuài!', 'Haha! You’re fast!');
      await say('vox', 'This is Leo. He’s Rayan’s guest');
    });
    if (PD.run !== run) return;
    checkpoint(1); cp = 1;
  }
  if (cp < 2) {
    // seams open in the sky over the hub; Wukong decides the Registry is the most boring thing he's ever seen
    const ix = Math.cos(-Math.PI / 2 + 2 * Math.PI / 3) * 11.5, iz = Math.sin(-Math.PI / 2 + 2 * Math.PI / 3) * 11.5;
    W.x = 2.2; W.z = -2.4; W.lift = 0; F.x = -.4; F.z = -.2; F.tgt = null;
    PD.x = .9; PD.z = 1.0; PD.yaw = Math.atan2(-(5 - .9), -(-3 - 1)); fd.classList.remove('on');
    if (!PD.ml.seen1) await scene(async () => {
      pdShot([ix * .6, 1.5, iz * .6], [0, 9, -2], [ix * .6, 1.4, iz * .6], [0, 12, -2], 4);
      M.seams.slice(0, 4).forEach((s, i) => setTimeout(() => { if (PD.on) { s.to = 1; AU.sfx('whoosh', .4); } }, i * 500));
      await say('registry', 'Please remain where you are. Your file is under review.');
      pdShot([.9, 1.6, 1.0], [2.2, 1.2, -2.4]);
      await wsay('这是什么？', 'Zhè shì shénme?', 'What is that?');
      await say('leo', 'The Registry. They collect people whose files don’t add up.');
      await wsay('“请留在原地”？太无聊了！', '“Qǐng liú zài yuándì”? Tài wúliáo le!', '“Please remain where you are”? So boring!');
      await wsay('这是我见过最无聊的东西。我帮你！', 'Zhè shì wǒ jiànguò zuì wúliáo de dōngxi. Wǒ bāng nǐ!', 'That’s the most boring thing I’ve ever seen. I’ll help you!');
      await say('vox', 'Two things to know about them. A Stamp holds a person still for a moment. A Seal shuts a door for good');
      await wsay('定住别人？我也会！定身法！', 'Dìngzhù biérén? Wǒ yě huì! Dìngshēnfǎ!', 'Hold someone still? I can do that too! The freezing spell!');
      M.seamA.to = 1; AU.sfx('whoosh');
      pdShot([.9, 1.6, 1.0], [M.seamAt[0], 1.3, M.seamAt[1]]);
      await say('vox', 'One’s coming through on the 木 island');
      await wsay('带他过来！我等着。', 'Dài tā guòlái! Wǒ děngzhe.', 'Bring him over here! I’ll be waiting.');
    });
    if (PD.run !== run) return; PD.ml.seen1 = true;
    M.seams.slice(0, 4).forEach(s => { s.to = s.k = 1; }); M.seamA.to = M.seamA.k = 1;
    const a = M.ag[0]; Object.assign(a, { on: true, chase: false, frz: 0, fold: 0, aim: 0, rest: 0, x: M.seamAt[0] - Math.cos(-Math.PI / 6) * .6, z: M.seamAt[1] - Math.sin(-Math.PI / 6) * .6 }); a.e.o.visible = true; a.yaw = pdYaw(-a.x, -a.z);
    pdFree(.9, 1.0, PD.yaw); G.obj = 'Bring the agent to Wukong'; checkpoint(1);
    pdBark('Get his attention on the 木 island, then lead him back to Wukong. Don’t let his slate stay on you', 5.5);
    await until(() => { if (!a.chase && (Math.hypot(PD.x - a.x, PD.z - a.z) < 6.5)) { a.chase = true; bark('agent', 'Please remain where you are.', 2.5); } return a.chase && Math.hypot(a.x - W.x, a.z - W.z) < 3.2; });
    // 定身法: Wukong's own Stamp, turned back on the Registry; then the staff knocks the seam shut
    PD.free = false; G.obj = ''; a.chase = false; a.frz = 1; AU.sfx('stamp'); pdFlash();
    await scene(async () => {
      pdShot([W.x + .4, 4.6, W.z + 4.6], [(a.x + W.x) / 2, .9, (a.z + W.z) / 2]);
      await wsay('定！', 'Dìng!', 'Freeze!');
      await say('leo', 'He stopped.');
      await wsay('你的“印”，我也会。', 'Nǐ de “yìn”, wǒ yě huì.', 'Your “stamp”? I can do it too.');
      pdStaffLay(W.x, 1.0, W.z, M.seamAt[0], 1.3, M.seamAt[1]); M.staffTo = 1;
      await wsay('金箍棒，长！', 'Jīngū bàng, cháng!', 'Staff, grow!');
      pdShot([W.x - 1.5, 3.2, W.z + 3], [M.seamAt[0], 1.2, M.seamAt[1]]);
      await wait(RM ? .3 : 1.3); AU.sfx('door'); M.seamA.to = 0; a.frz = 0; a.fold = .01; pdFlash();
      await wait(RM ? .4 : 1.6); M.staffTo = 0; await wait(RM ? .2 : 1); M.staff.visible = false; if (W.hand) W.hand.visible = true;
      await say('vox', 'He’s gone back through, and the seam’s shut. Knocked shut, by a staff');
      await wsay('一个走了。可是天上还有很多……', 'Yí ge zǒu le. Kěshì tiān shang hái yǒu hěn duō……', 'One’s gone. But there are lots more up in the sky…');
    });
    if (PD.run !== run) return;
    a.on = false; a.e.o.visible = false;
    checkpoint(2); cp = 2;
  }
  // getting the islands ready
  M.seams.slice(0, 4).forEach(s => { s.to = s.k = 1; });
  if (PD.ml.seen1 !== 2) {
    W.x = 1.8; W.z = -1.6; W.lift = 0; F.x = -.6; F.z = .2; F.tgt = null; PD.x = .3; PD.z = 1.2; PD.yaw = Math.atan2(-(1.8 - .3), -(-1.6 - 1.2));
    fd.classList.remove('on');
    await scene(async () => {
      pdShot([.3, 1.6, 1.2], [1.8, 1.4, -1.6]);
      await wsay('看我的火眼金睛！', 'Kàn wǒ de huǒyǎn jīnjīng!', 'Watch my fiery golden eyes!');
      pdWkEyes(true); AU.voice(660, .5, 'sine', .05, 990);
      pdShot([W.x + .55, 1.35, W.z + 1.2], [W.x, 1.3, W.z]); await wait(RM ? .4 : 1.2);
      for (const k of M.marks) k.g.visible = true;
      pdShot([10, 9, 6], [30, 0, 0], [12, 10, 8], [30, 0, 0], 4);
      await wsay('那里，那里，那里。缝要在那里开。', 'Nàli, nàli, nàli. Fèng yào zài nàli kāi.', 'There, there and there. That’s where the seams will open.');
      await say('vox', 'Three marks on the ring road. I’ll bring the blocks. You pick the spots');
      pdWkEyes(false);
    });
    if (PD.run !== run) return;
  }
  PD.task = 'build'; for (const k of M.marks) k.g.visible = true;
  pdFree(PD.x, PD.z, PD.yaw); G.obj = 'Build barricades at the gold marks on the ring road';
  pdWkGo(10, 4, 4.5); W.face = null;
  await until(() => M.marks.every(k => k.done));
  // the lookout, past the road: Wukong's staff grows into a bridge
  PD.task = 'staff'; G.obj = 'Meet Wukong where the road looks out to the far island';
  pdWkGo(PD_STAFF.ax - Math.cos(PD_FAR.a) * .2 + Math.sin(PD_FAR.a) * 1.1, PD_STAFF.az - Math.sin(PD_FAR.a) * .2 - Math.cos(PD_FAR.a) * 1.1, 6);
  pdBark('From that little island past the road you could see every seam', 4.5);
  await until(() => PD.task === 'staffing');
  PD.free = false; G.obj = '';
  await scene(async () => {
    pdShot([PD.x, 1.6 + PD.gy, PD.z], [PD_FAR.x, 0, PD_FAR.z]);
    await say('leo', 'It’s too far to hop.');
    await wsay('如意金箍棒，长！长！长！', 'Rúyì jīngū bàng, cháng! Cháng! Cháng!', 'Staff, grow! Grow! Grow!');
    pdStaffLay(PD_STAFF.ax, PD_STAFF.y0 + .09, PD_STAFF.az, PD_STAFF.bx, PD_STAFF.y1 + .38, PD_STAFF.bz); M.staffTo = 1;
    pdShot([PD.x - Math.cos(PD_FAR.a) * 2, 3, PD.z - Math.sin(PD_FAR.a) * 2 + 2.5], [PD_FAR.x, 0, PD_FAR.z]);
    await wait(RM ? .3 : 2.6);
    await wsay('走吧！别往下看。', 'Zǒu ba! Bié wǎng xià kàn.', 'Go on! Don’t look down.');
  });
  if (PD.run !== run) return;
  M.staffK = M.staffTo = 1; PD.task = 'lookout'; pdFree(PD.x, PD.z, Math.atan2(-(PD_FAR.x - PD.x), -(PD_FAR.z - PD.z)));
  G.obj = 'Cross the staff to the far island'; pdWkGo(PD_FAR.x - Math.cos(PD_FAR.a) * .4 + Math.sin(PD_FAR.a) * 1.3, PD_FAR.z - Math.sin(PD_FAR.a) * .4 - Math.cos(PD_FAR.a) * 1.3, 3);
  await until(() => PD.task === 'lookingout');
  PD.free = false; G.obj = '';
  pdLookout(); F.x = PD_FAR.x + Math.sin(PD_FAR.a) * 1; F.z = PD_FAR.z - Math.cos(PD_FAR.a) * 1; F.tgt = null; pdRufAct('grab', 1.4);
  await scene(async () => {
    const bx = PD_FAR.x - Math.cos(PD_FAR.a) * 5, bz = PD_FAR.z - Math.sin(PD_FAR.a) * 5;
    pdShot([PD_FAR.x + Math.sin(PD_FAR.a) * 4, 1.5, PD_FAR.z - Math.cos(PD_FAR.a) * 4], [PD_FAR.x, .6, PD_FAR.z]);
    await say('vox', 'A lookout, a lantern and a flag. They’ll see it from the hub');
    // 七十二变: a decoy that looks just like Leo
    await wsay('还有，我会七十二变。看！变！', 'Hái yǒu, wǒ huì qīshí’èr biàn. Kàn! Biàn!', 'And I know seventy-two transformations. Look! Change!');
    pdPuff(W.x, 1, W.z); W.o.visible = false; const D = M.decoy; D.o.visible = true; D.o.position.set(W.x, PD_FAR.y + .3, W.z); D.o.rotation.y = pdYaw(bx - W.x, bz - W.z);
    await wait(.5);
    await say('leo', 'That’s me.');
    await say('vox', 'Two of you now. They’ll have to look twice');
    pdPuff(W.x, 1, W.z); D.o.visible = false; W.o.visible = true;
    await wsay('还有分身！', 'Hái yǒu fēnshēn!', 'And clones!');
    for (let k = 0; k < 3; k++) { const c = W.o.clone(); const a2 = PD_FAR.a + Math.PI + (k - 1) * .5; c.position.set(PD_FAR.x + Math.cos(a2) * 1.8, PD_FAR.y + .4, PD_FAR.z + Math.sin(a2) * 1.8); c.userData.p = k * 2; M.root.add(c); M.clones.push(c); pdPuff(c.position.x, 1, c.position.z); await wait(RM ? .05 : .25); }
    // dusk: the seams open over every island, and the Registry's voice comes down from them
    pdShot([PD_FAR.x + Math.cos(PD_FAR.a) * 2, 2.4, PD_FAR.z + Math.sin(PD_FAR.a) * 2], [0, 6, 0], [PD_FAR.x + Math.cos(PD_FAR.a) * 2.5, 2.8, PD_FAR.z + Math.sin(PD_FAR.a) * 2.5], [0, 9, 0], 6);
    M.seams.forEach((s, i) => setTimeout(() => { if (PD.on) { s.to = 1; if (i % 3 === 0) AU.sfx('whoosh', .3); } }, i * (RM ? 0 : 180)));
    await wait(RM ? .4 : 2.2);
    await say('vance', 'Reconciling file.');
    await say('leo', 'Here they come.');
    await wsay('来吧！好玩了！', 'Lái ba! Hǎo wán le!', 'Bring it on! Now it’s fun!');
    await say('vox', 'Mandalink world is Rayan’s. They’ll have to get through all of it');
  });
  if (PD.run !== run) return;
  pdSaveSet({ ch: 3, cp: 0, done: true, ch4: true });
  await pdNext('The Siege', 'Chapter 5 is on its way');
  fd.classList.remove('on'); stampTo(showMenu);
}
