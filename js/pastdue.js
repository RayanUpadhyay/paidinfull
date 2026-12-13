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
const PD_CPNAME = [['The taxi', 'Rayan’s room'], ['Morning', 'Hiding'], ['The bookshelf', 'The passage', 'Back to the fork'], ['The landing', 'Seams in the sky', 'Getting ready'], ['The barricades', 'Pushed back', 'The lookout', 'The last stand', 'The Assessor', 'Alone', 'The old way', 'Goodbye']];
function pdMenu() {
  const d = PD_SAVE(), mid = d.started && !d.done, ch = d.ch || 0;
  $('mCont').classList.toggle('hide', !mid);
  $('mContS').textContent = mid ? 'Chapter ' + (ch + 1) + ' · ' + PD_CPNAME[ch][d.cp || 0] : '';
  $('mNewS').textContent = d.done && d.ch5 ? 'All chapters played' : '';
  document.querySelectorAll('[data-act="install"]').forEach(b => b.classList.toggle('hide', !document.querySelector('link[rel="manifest"]')));
}
function pdGo(ch, cp) { $('panel').classList.add('hide'); stampTo(() => startChapter(ch, cp, 'pd')); }
function pdMenuAct(a) {
  const d = PD_SAVE();
  switch (a) {
    case 'pdcont': pdGo(d.ch || 0, d.cp || 0); return true;
    case 'pdnew': if (d.started && !d.done && !confirm('Start again? Your checkpoint will be replaced.')) return true; pdSaveSet({ ch: 0, cp: 0, started: true, done: false }); pdGo(0, 0); return true;
    case 'pdch1': pdSaveSet({ ch: 0, cp: 0, started: true, done: false }); pdGo(0, 0); return true;
    case 'pdch5': if (!d.ch4) return true; pdSaveSet({ ch: 4, cp: 0, started: true, done: false }); pdGo(4, 0); return true;
    case 'pdch4': if (!d.ch3) return true; pdSaveSet({ ch: 3, cp: 0, started: true, done: false }); pdGo(3, 0); return true;
    case 'pdch3': if (!d.ch2) return true; pdSaveSet({ ch: 2, cp: 0, started: true, done: false }); pdGo(2, 0); return true;
    case 'pdch2': if (!d.ch1) return true; pdSaveSet({ ch: 1, cp: 0, started: true, done: false }); pdGo(1, 0); return true;
    case 'pdch': panel('<h3>Chapters</h3><div class="chl"><button class="chb" data-act="pdch1"><span>Chapter 1</span><b>A Room to Chill</b><small>Rayan’s room</small></button>' +
      `<button class="chb" data-act="pdch2" ${d.ch1 ? '' : 'disabled'}><span>Chapter 2</span><b>${d.ch1 ? 'The Knock' : 'Locked'}</b><small>${d.ch1 ? 'Rayan’s room' : 'Play Chapter 1 first'}</small></button>` +
      `<button class="chb" data-act="pdch3" ${d.ch2 ? '' : 'disabled'}><span>Chapter 3</span><b>${d.ch2 ? 'Behind the Bookshelf' : 'Locked'}</b><small>${d.ch2 ? 'The passage and the server room' : 'Play Chapter 2 first'}</small></button>` +
      `<button class="chb" data-act="pdch4" ${d.ch3 ? '' : 'disabled'}><span>Chapter 4</span><b>${d.ch3 ? 'Mandalink Island' : 'Locked'}</b><small>${d.ch3 ? 'Mandalink world' : 'Play Chapter 3 first'}</small></button>` +
      `<button class="chb" data-act="pdch5" ${d.ch4 ? '' : 'disabled'}><span>Chapter 5</span><b>${d.ch4 ? 'The Siege' : 'Locked'}</b><small>${d.ch4 ? 'Mandalink world, at night' : 'Play Chapter 4 first'}</small></button></div>` + '<button class="pbtn" data-act="close">Back</button>'); return true;
    case 'story': panel('<h3>The story</h3><div class="sty"><p>Past Due is set in the world of rayanupadhyay.com. You don’t need to have played Paid in Full.</p><p>Leo is back from Dubai, with nothing owed. Vox lets him stay the night in Rayan’s room. Rayan isn’t there. The room is.</p><p>Vox is Rayan’s assistant. By morning the Registry has come for Leo’s file, and the only way out is through the moon gate behind the bookshelf, into Mandalink world, where Sun Wukong lives now.</p><p>Five chapters. Chapter 5, The Siege, is the last.</p></div><button class="pbtn" data-act="close">Back</button>'); return true;
    case 'controls': panel('<h3>Controls</h3><div class="ctl"><div><h4>Keyboard and mouse</h4><p><kbd>WASD</kbd> walk · mouse to look (click to start) · <kbd>Shift</kbd> run<br><kbd>C</kbd> crouch · <kbd>E</kbd> use<br><kbd>Enter</kbd> next line · <kbd>X</kbd> skip scene · <kbd>Esc</kbd> pause</p><p><b>Chapter 5:</b> left click fire · right click aim · <kbd>R</kbd> reload · <kbd>Tab</kbd> or the wheel swaps guns · <kbd>Shift</kbd> sprint · <kbd>Space</kbd> roll (jump if standing) · <kbd>C</kbd> slide while sprinting · <kbd>V</kbd> shove · <kbd>1</kbd>–<kbd>5</kbd> Wukong’s powers. In the fist fight: left click light, right click heavy, hold <kbd>Q</kbd> block, <kbd>Space</kbd> dodge, <kbd>E</kbd> grab.</p></div><div><h4>Touch</h4><p>Drag on the left half to walk and on the right half to look. <b>Sneak</b> crouches, <b>Action</b> uses. Tap to read on.</p><p>In Chapter 5: Fire (drag it to turn), Aim, Reload, Swap, Shove, Roll, Slide and Use on the right, and Wukong’s powers in a ring above them. In the fist fight they become Punch, Heavy, Block, Dodge and Grab.</p></div><div><h4>Controller</h4><p>Left stick walk · right stick look · <b>A</b> use · <b>B</b> crouch · <b>Start</b> pause</p></div></div><button class="pbtn" data-act="close">Done</button>'); return true;
    case 'settings': {
      const row = (k, l) => `<label class="tog" tabindex="0"><span>${l}</span><input type="checkbox" data-set="${k}" ${SET[k] ? 'checked' : ''}><i></i></label>`;
      const seg = R3.ok ? ['auto', 'low', 'medium', 'high'].map(k => `<button class="seg ${R3.pref === k ? 'on' : ''}" data-gfx="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('') : '';
      panel(`<h3>Settings</h3><label class="tog"><span>Look speed</span><input class="rng" type="range" min=".4" max="2.2" step=".1" value="${SET.sens}" data-sens></label>${row('invert', 'Invert look')}${row('snd', 'Sound')}${row('mus', 'Music')}${R3.ok ? `<div class="tog"><span>Graphics</span><span class="segs">${seg}</span></div>` : ''}<div class="tog"><span>Difficulty (Chapter 5)</span><span class="segs">${Object.keys(PD_DIFF).map(k => `<button class="seg ${pdDiffK() === k ? 'on' : ''}" data-act="pddiff:${k}">${PD_DIFF[k].name}</button>`).join('')}</span></div><button class="pbtn ghost" data-act="pdreset">Reset Past Due</button><button class="pbtn" data-act="close">Done</button>`);
      return true;
    }
    case 'pddiff:story': case 'pddiff:normal': case 'pddiff:brutal': store.set('pd-diff', a.slice(7)); return pdMenuAct('settings');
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
  if (PD.sg) pdSgShow(false);
  pdUI(); Object.assign(PD, { on: true, ch: i, sc: null, free: false, lock: true, shot: null, hid: -1, rate: 0 });
  if (!R3.ok || !R3.T3) { await until(() => R3.ok || R3.err || G.run !== run).catch(() => { }); }
  if (!R3.ok) { panel('<h3>Past Due needs 3D</h3><p>This browser couldn’t start WebGL, which Past Due is drawn with.</p><button class="pbtn" data-act="menu">Title screen</button>'); return; }
  try { await pdLoadData(); } catch (e) { panel('<h3>Couldn’t load the room</h3><p>Check the connection and try again.</p><button class="pbtn" data-act="menu">Title screen</button>'); return; }
  if (G.run !== run) return;
  pdCam(); pdRoomInit(); pdReset();
  if (i >= 3) { try { await pdLoadMl(); } catch (e) { panel('<h3>Couldn’t load Mandalink world</h3><p>Check the connection and try again.</p><button class="pbtn" data-act="menu">Title screen</button>'); return; } if (G.run !== run) return; }
  [pdChapter1, pdChapter2, pdChapter3, pdChapter4, pdChapter5][i](G.cp).catch(e => { if (e !== FAILSYM) console.error(e); });
}
function pdStop() {
  if (!PD.on) return; PD.on = false; PD.free = false; PD.sc = null; pdLofi(false); if (PD.sg) pdSgShow(false); clearInterval(PD.knockT); IN.sneak = false;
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
    else { const s = Math.min(d, (F.cr > .5 ? (PD.ch === 4 ? 2.6 : 1.5) : PD.ch >= 3 ? 3.2 : 1.9) * dt); F.x += dx / d * s; F.z += dz / d * s; walking = true; F.want = pdYaw(dx, dz); }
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
  if (PD.where === 'uni') pdUniStep(dt);
  if (PD.sg && PD.sg.pr) pdPrimeStep(dt);
  if (PD.sg && PD.sg.on) pdSgStep(dt); else pdMove(dt);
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
  if (PD.free && !G.scene && $('panel').classList.contains('hide') && IN.act && !(PD.sg && PD.sg.on && PD.sg.mode === 'fist')) { const pr = pdPrompt(); if (pr) pr.fn(); }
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
  const sg = PD.sg && PD.sg.on; if (sg) { pdSgHud(); setCls('bAct', 'hide', true); setCls('lookpad', 'hide', !PD.free || !IN.touch); }
  const hint = $('pdHint'); hint.textContent = sg ? (!locked() && !PD.noLock ? 'Click to aim · Esc to pause' : PD.sg.mode === 'fist' ? 'WASD move · LMB light · RMB heavy · Q block · Space dodge · E grab' : 'WASD · Shift run · LMB fire · RMB aim · R reload · Tab swap · Space roll · C slide · V shove · 1–5 powers') : !locked() && !PD.noLock ? 'Click to look around · Esc to pause' : PD.ch === 1 ? 'WASD walk · C crouch · E use · Esc pause' : 'WASD walk · E use · Esc pause'; hint.classList.toggle('hide', !PD.free);
}
function pdRender() {
  const r = R3.rnd, T = R3.T3, sc = PD.sc;
  if (!sc || !PD.cam) { R3.show(false); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
  if (!R3.shown) { R3.show(true); R3.octx.setTransform(1, 0, 0, 1, 0, 0); R3.octx.clearRect(0, 0, R3.ov.width, R3.ov.height); }
  const c = PD.cam, sg = PD.sg && PD.sg.on ? PD.sg : null; c.aspect = V.W / V.H; c.fov = (V.H > V.W ? 82 : 68) * (sg && !PD.lock ? 1 - .3 * sg.ads : 1); c.updateProjectionMatrix();
  if (!PD.lock) { c.position.set(PD.x, PD.eye + (PD.gy || 0), PD.z); c.rotation.set(PD.pitch + (sg && !RM ? sg.kick : 0), PD.yaw, 0); }
  else if (PD.shot) {
    const s = PD.shot, f = s.d ? Math.min(1, s.t / s.d) : 1, k = f * f * (3 - 2 * f), L = (a, b) => a + (b - a) * k;
    c.position.set(L(s.p0[0], s.p1[0]), L(s.p0[1], s.p1[1]), L(s.p0[2], s.p1[2])); c.lookAt(L(s.l0[0], s.l1[0]), L(s.l0[1], s.l1[1]), L(s.l0[2], s.l1[2]));
  }
  const tm = r.toneMapping, ex = r.toneMappingExposure, sh = r.shadowMap.enabled, st = r.shadowMap.type;
  r.toneMapping = sc.userData.tm ?? T.NoToneMapping; r.toneMappingExposure = sc.userData.exp || 1; r.shadowMap.enabled = !!sc.userData.sh; r.shadowMap.type = T.PCFShadowMap;
  try { r.setClearColor(0x000000, 1); r.clear(); r.render(sc, c); if (sg) pdSgDrawVM(r); }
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
function pdOkMl(x, z) { return !pdSgBlocked(x, z) && pdOkBase(x, z); }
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
  pdSaveSet({ ch: 4, cp: 0, ch4: true });
  fd.classList.add('on'); await wait(.6);
  if (PD.run === run) startChapter(4, 0, 'pd');
}

/* ---------- Chapter 5: The Siege ---------- */
/* The last chapter. Dusk to night on Mandalink world: Leo with his pistol from Dubai and the shotgun and rifle Wukong
   copies, Wukong's powers on cooldowns, Vox with blocks, ammo and patch kits, and the Registry's agents; then Assessor
   Vance in the Assessor frame, and the fist fight. Ids and file names stay neutral (the downloads are linked from
   rayanupadhyay.com): fx_red, down, gone. */
LOOK.prime = { name: 'Prime', skin: '#b98d6b', hair: '#121214', top: '#141416', top2: '#7c1414', legs: '#141416', col: '#d23a3a' };
const PD_DIFF = {
  story: { name: 'Story', n: .7, stamp: 1.7, kits: 7, dmg: .55, bolt: 1.5, vs: .8, tele: .75, hp: 80 },
  normal: { name: 'Normal', n: 1, stamp: 1.2, kits: 4, dmg: 1, bolt: 1, vs: 1, tele: .55, hp: 100 },
  brutal: { name: 'Brutal', n: 1.35, stamp: .8, kits: 2, dmg: 1.35, bolt: .75, vs: 1.25, tele: .42, hp: 120 }
};
function pdDiffK() { const k = store.get('pd-diff', 'normal'); return PD_DIFF[k] ? k : 'normal'; }
function pdDiff() { return PD_DIFF[pdDiffK()]; }
// Leo's guns: his pistol from Dubai, and the shotgun and rifle Wukong copies (七十二变)
const PD_GUN = {
  pistol: { name: 'Pistol', cap: 12, max: 60, cd: .2, dmg: 34, pel: 1, spr: .02, ads: .004, rl: 1.25, kick: .016, auto: false, kb: 0, range: 70 },
  shotgun: { name: 'Shotgun', cap: 6, max: 30, cd: .85, dmg: 15, pel: 8, spr: .085, ads: .055, rl: 2.1, kick: .05, auto: false, kb: 9, range: 20 },
  rifle: { name: 'Rifle', cap: 24, max: 120, cd: .11, dmg: 25, pel: 1, spr: .03, ads: .006, rl: 1.8, kick: .012, auto: true, kb: 0, range: 90 }
};
const PD_GUNS = ['pistol', 'shotgun', 'rifle'];
// Wukong's powers, each on its own cooldown (keys 1 to 5, or the ring on a phone)
const PD_PW = [
  { k: 'frz', name: 'Freeze', zh: '定', cd: 16 },
  { k: 'staff', name: 'Staff', zh: '棒', cd: 11 },
  { k: 'eyes', name: 'Eyes', zh: '眼', cd: 20 },
  { k: 'decoy', name: 'Decoy', zh: '变', cd: 22 },
  { k: 'clones', name: 'Clones', zh: '分', cd: 30 }
];
// the kinds of agent: regular agents, Sealers (they Seal the stepping stones), shield agents and runners
const PD_KIND = { reg: { hp: 60, spd: 2.0, h: 1.84 }, sealer: { hp: 55, spd: 1.8, h: 1.84 }, shield: { hp: 95, spd: 1.5, h: 1.88 }, runner: { hp: 36, spd: 4.1, h: 1.78 } };
// the stepping stones (the ones a Sealer can Seal)
const PD_STONES = PD_MLP.filter(p => p.r === .55);
const pdPolar = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];

/* the HUD, the phone buttons and the input */
function pdSgUI() {
  if ($('sgHud')) return;
  const st = document.createElement('style');
  st.textContent = `
#sgHud{position:fixed;inset:0;pointer-events:none;z-index:3;font-family:Barlow,sans-serif;color:#fff}
#sgHud.hide,#sgTb.hide{display:none}
body.cine #sgHud,body.paused #sgHud,body.cine #sgTb,body.paused #sgTb,body.cine #sgLow{display:none}
#sgHp{position:absolute;left:calc(16px + var(--sl,0px));bottom:calc(18px + var(--sb,0px));width:min(260px,44vw)}
#sgHp b,#sgAm span,#sgBoss b{font:700 11px Barlow,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.75)}
#sgHp i,#sgBoss i{display:block;height:9px;margin-top:5px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.25);border-radius:5px;overflow:hidden}
#sgHpF{display:block;height:100%;width:100%;background:linear-gradient(90deg,#e8f2ff,#ffffff);transition:width .15s}
#sgHp.low #sgHpF{background:linear-gradient(90deg,#ff6a5a,#ff9a7a)}
#sgHp em{display:block;font:600 12px Barlow,sans-serif;font-style:normal;margin-top:4px;color:rgba(255,255,255,.7)}
#sgAm{position:absolute;right:calc(18px + var(--sr,0px));bottom:calc(18px + var(--sb,0px));text-align:right}
#sgAm b{display:block;font:800 30px 'Big Shoulders Display','Bebas Neue',Impact,sans-serif;letter-spacing:.02em;line-height:1}
#sgAm b small{font-size:18px;color:rgba(255,255,255,.6)}
#sgPw{position:absolute;left:50%;bottom:calc(16px + var(--sb,0px));transform:translateX(-50%);display:flex;gap:8px}
.sgp{position:relative;width:46px;height:46px;border-radius:12px;background:rgba(12,14,32,.66);border:2px solid rgba(255,201,60,.55);color:#ffd96a;display:grid;place-items:center;overflow:hidden;pointer-events:auto;touch-action:none;padding:0}
.sgp span{font:700 19px 'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif;line-height:1}
.sgp b{position:absolute;left:4px;top:2px;font:700 10px Barlow,sans-serif;color:rgba(255,255,255,.7)}
.sgp i{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.62);height:0}
.sgp.off{opacity:.28;border-color:rgba(255,255,255,.2)}.sgp.rdy{box-shadow:0 0 12px rgba(255,201,60,.55)}
#sgBoss{position:absolute;left:50%;top:calc(58px + var(--st,0px));transform:translateX(-50%);width:min(420px,76vw);text-align:center}
#sgBoss.hide{display:none}#sgBossF{display:block;height:100%;width:100%;background:linear-gradient(90deg,#c9cdd6,#f4f8ff);transition:width .2s}
#sgBoss em{display:block;font:600 12px Barlow,sans-serif;font-style:normal;margin-top:4px;color:rgba(255,255,255,.75)}
#sgX{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-50%)}
#sgX::before,#sgX::after{content:'';position:absolute;background:rgba(255,255,255,.85);box-shadow:0 0 2px #000}
#sgX::before{left:10px;top:0;width:2px;height:22px}#sgX::after{left:0;top:10px;width:22px;height:2px}
#sgX.hit::before,#sgX.hit::after{background:#ff5a4a}#sgX.ads{transform:translate(-50%,-50%) scale(.45)}#sgX.hide{display:none}
#sgStamp{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:800 34px 'Big Shoulders Display','Bebas Neue',Impact,sans-serif;letter-spacing:.08em;color:#f4f8ff;text-shadow:0 0 18px rgba(200,220,255,.9)}
#sgStamp.hide{display:none}
#sgLow{position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(70,70,74,.55) 80%,rgba(40,40,44,.85) 100%);-webkit-backdrop-filter:grayscale(1);backdrop-filter:grayscale(1);-webkit-mask-image:radial-gradient(ellipse at center,transparent 42%,#000 85%);mask-image:radial-gradient(ellipse at center,transparent 42%,#000 85%);transition:opacity .3s}
#sgHurt{position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(170,20,20,.55) 100%);transition:opacity .25s}
#sgHurt.on{opacity:1;transition:none}#sgHurt.bl{opacity:.38}
#sgTb{position:fixed;inset:0;pointer-events:none;z-index:4}
#sgTb button{position:absolute;border-radius:50%;background:rgba(15,17,32,.62);border:2px solid rgba(255,255,255,.26);color:#fff;font:800 10px Barlow,sans-serif;letter-spacing:.05em;text-transform:uppercase;pointer-events:auto;touch-action:none;display:grid;place-items:center;padding:2px;line-height:1.05;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
#sgTb button.on{background:rgba(255,255,255,.3)}#sgTb button.lit{background:rgba(255,179,71,.3);border-color:#ffc93c}
#sgTb button.hide{display:none}
#sgTb .fire{background:rgba(255,90,90,.28);border-color:#ff8a8a}
body.touch #sgPw{left:auto;right:calc(10px + var(--sr,0px));bottom:calc(250px + var(--sb,0px));transform:none;gap:6px}
body.touch .sgp{width:44px;height:44px}
body.touch #sgAm{bottom:auto;top:calc(54px + var(--st,0px));right:calc(14px + var(--sr,0px))}
body.touch #sgAm b{font-size:24px}
body.touch #sgHp{bottom:auto;top:calc(54px + var(--st,0px));width:min(200px,42vw)}
body.touch #sgBoss{top:calc(104px + var(--st,0px))}
body.sg #btns{display:none!important}
body.sg.touch #pdHint{display:none}
`;
  document.head.appendChild(st);
  const h = document.createElement('div'); h.id = 'sgHud'; h.className = 'hide';
  h.innerHTML = '<div id="sgHp"><b>Leo</b><i><span id="sgHpF"></span></i><em id="sgKits"></em></div><div id="sgAm"><b id="sgAmV"></b><span id="sgAmW"></span></div>' +
    '<div id="sgPw">' + PD_PW.map((p, i) => `<button class="sgp" data-pw="${i}" aria-label="${p.name}"><b>${i + 1}</b><span>${p.zh}</span><i></i></button>`).join('') + '</div>' +
    '<div id="sgBoss" class="hide"><b id="sgBossN">Assessor Vance</b><i><span id="sgBossF"></span></i><em id="sgBossS"></em></div><div id="sgX"></div><div id="sgStamp" class="hide">Stamped</div>';
  document.body.appendChild(h);
  for (const id of ['sgLow', 'sgHurt']) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); }
  // the phone's buttons: Fire, Aim, Reload, Swap, Shove, Roll, Slide and Use; in the fist fight they become Punch,
  // Heavy, Block, Dodge and Grab
  const tb = document.createElement('div'); tb.id = 'sgTb'; tb.className = 'hide';
  const B = [['fire', 'Fire', 78, 14, 18], ['aim', 'Aim', 58, 100, 20], ['shove', 'Shove', 54, 164, 22], ['reload', 'Reload', 56, 20, 104], ['swap', 'Swap', 54, 84, 92], ['roll', 'Roll', 54, 146, 84], ['slide', 'Slide', 48, 22, 168], ['use', 'Use', 48, 78, 156]];
  tb.innerHTML = B.map(([k, l, s, r, b]) => `<button data-sg="${k}" class="${k === 'fire' ? 'fire' : ''}" style="width:${s}px;height:${s}px;right:calc(${r}px + var(--sr,0px));bottom:calc(${b}px + var(--sb,0px))"><span>${l}</span></button>`).join('');
  document.body.appendChild(tb);
  const S = PD.sg, LK = new Map();
  tb.querySelectorAll('button').forEach(b => {
    const k = b.dataset.sg;
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); AU.init(); goTouch(e); b.classList.add('on');
      if (k === 'fire') { S.tin.fire = true; S.tin.punch = true; try { b.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } LK.set(e.pointerId, [e.clientX, e.clientY]); }
      else if (k === 'aim') { S.tin.aimT = true; S.tin.heavy = true; }
      else if (k === 'reload') { S.tin.reload = true; S.tin.block = true; }
      else if (k === 'swap') { S.tin.swap = true; S.tin.grab = true; }
      else if (k === 'shove') S.tin.shove = true;
      else if (k === 'roll') { S.tin.roll = true; S.tin.dodge = true; }
      else if (k === 'slide') S.tin.slide = true;
      else if (k === 'use') S.tin.use = true;
    });
    // dragging on Fire also turns, as on the game's own Fire button
    b.addEventListener('pointermove', e => { const p = LK.get(e.pointerId); if (!p) return; const kk = .0058 * SET.sens; lookAX += (e.clientX - p[0]) * kk; lookAY += (e.clientY - p[1]) * kk * (SET.invert ? -1 : 1); LK.set(e.pointerId, [e.clientX, e.clientY]); });
    const up = e => { b.classList.remove('on'); LK.delete(e.pointerId); if (k === 'fire') S.tin.fire = false; if (k === 'reload') S.tin.block = false; };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', e => { if (k !== 'fire') up(e); });
  });
  h.querySelectorAll('.sgp').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.init(); goTouch(e); S.tin.pw[+b.dataset.pw] = true; }));
}
// what the player asked for this frame
function pdSgIn() {
  const S = PD.sg, t = S.tin, d = {};
  const edge = c => { const on = !!K[c], was = S.kprev[c]; S.kprev[c] = on; return on && !was; };
  d.fire = !!(mouseFire || K.KeyF || t.fire); d.fireE = d.fire && !S.firePrev; S.firePrev = d.fire;
  if (t.aimT) S.adsT = !S.adsT;
  d.aim = !!(mouseBlock || S.adsT);
  d.reload = IN.reload || t.reload; d.swap = IN.swap || IN.sw || t.swap; d.shove = IN.view || t.shove; d.roll = IN.dodge || t.roll;
  const sn = IN.sneak; d.slide = (sn && !S.snPrev) || t.slide; if (sn) IN.sneak = false; S.snPrev = false;
  d.pw = [0, 1, 2, 3, 4].map(i => edge('Digit' + (i + 1)) || t.pw[i]);
  d.punch = (mouseFire && !S.mfPrev) || edge('KeyJ') || t.punch; S.mfPrev = mouseFire;
  d.heavy = (mouseBlock && !S.mbPrev) || edge('KeyK') || t.heavy; S.mbPrev = mouseBlock;
  d.block = !!(K.KeyQ || K.KeyL || BTN.block || t.block); d.dodge = IN.dodge || t.dodge; d.grab = IN.act || t.grab;
  d.use = t.use;
  if (K.KeyF && S.fist) d.punch = d.punch || edge('KeyF');
  Object.assign(t, { aimT: false, reload: false, swap: false, shove: false, roll: false, slide: false, punch: false, heavy: false, dodge: false, grab: false, use: false, pw: [0, 0, 0, 0, 0] });
  return d;
}

/* the state of a fight, set up once per visit to Mandalink world and reset at every checkpoint */
function pdSgInit() {
  const M = PD.ml, T = R3.T3, root = M.root;
  if (PD.sg && PD.sg.root === root) return PD.sg;
  const S = PD.sg = { root, on: false, mode: 'gun', tin: { pw: [0, 0, 0, 0, 0] }, kprev: {}, ag: [], bolts: [], tr: [], sh: [], pk: [], bl: [], obs: [], br: [], walls: [], sealed: [], q: [], cl: [] };
  // the lights of the exported scene (dimmed as night comes), its fog and its sky
  S.L = []; root.traverse(o => { if (o.isLight) S.L.push([o, o.intensity, o.color.clone()]); });
  S.fog0 = root.fog ? root.fog.color.clone() : null; S.fogN = root.fog ? [root.fog.near, root.fog.far] : null;
  S.sky0 = M.sky && M.sky.material.color ? M.sky.material.color.clone() : null;
  // lanterns on the barricades and round the hub: a fixed pool of lights, never switched on or off, so nothing recompiles
  S.lan = []; const lanM = pdMat('MeshStandardMaterial', { color: 0xFFD27A, emissive: 0xFFB84A, emissiveIntensity: .9 });
  for (let k = 0; k < 4; k++) {
    const l = new T.PointLight(0xFFB65C, 0, 11, 2); root.add(l);
    const g = new T.Group(); const pole = new T.Mesh(new T.CylinderGeometry(.04, .05, 1.9, 8), M.woodM); pole.position.y = .95; g.add(pole);
    const lan = new T.Mesh(new T.SphereGeometry(.17, 14, 10), lanM); lan.scale.y = 1.3; lan.position.set(0, 1.98, 0); g.add(lan); g.visible = false; root.add(g);
    S.lan.push({ l, g });
  }
  // seams the agents step out of (pooled, with their lights)
  S.seam = []; for (let k = 0; k < 4; k++) { const s = pdSeam(0, 0, 0, 1, root); S.seam.push(s); }
  S.seamI = 0;
  // the agents
  const lookR = Object.assign({}, LOOK.agent, { top: '#33363c', top2: '#2c2f35' });
  const shM = pdMat('MeshStandardMaterial', { color: 0x8a8d93, roughness: .45, metalness: .5 }), rimM = pdMat('MeshStandardMaterial', { color: 0xb8913a, roughness: .3, metalness: .8 });
  const sealT = PD.room.reg.seal.material.map;
  const N = 12;
  for (let k = 0; k < N; k++) {
    const runner = k % 6 === 5, e = pdPerson(runner ? lookR : LOOK.agent, runner ? 1.76 : 1.84, root); pdRegDress(e); e.o.visible = false;
    const sl = e.arms[1].hd.children[e.arms[1].hd.children.length - 1];
    const shield = new T.Group(); const sb = new T.Mesh(new T.BoxGeometry(.06, 1.05, .62), shM); shield.add(sb);
    for (const y of [-.53, .53]) { const r = new T.Mesh(new T.BoxGeometry(.08, .05, .66), rimM); r.position.y = y; shield.add(r); }
    const win = new T.Mesh(new T.PlaneGeometry(.34, .1), pdMat('MeshBasicMaterial', { color: 0xd8ecff })); win.position.set(.035, .3, 0); win.rotation.y = Math.PI / 2; shield.add(win);
    shield.visible = false; root.add(shield);
    const disc = new T.Mesh(new T.CircleGeometry(.13, 30), new T.MeshBasicMaterial({ map: sealT, transparent: true, depthWrite: false, side: T.DoubleSide })); disc.visible = false; root.add(disc);
    const beam = new T.Mesh(new T.CylinderGeometry(.012, .012, 1, 6, 1, true), pdMat('MeshBasicMaterial', { color: 0xf4f8ff, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false }));
    beam.visible = false; root.add(beam);
    const ring = new T.Mesh(new T.TorusGeometry(.45, .03, 6, 32), M.wk.gold); ring.rotation.x = Math.PI / 2; ring.visible = false; root.add(ring);
    S.ag.push({ e, sl, shield, disc, beam, ring, runner, on: false, h: runner ? 1.76 : 1.84 });
  }
  // bolts (an agent's Stamp, thrown), tracers, shards, the blocks Vox throws and what he passes over
  const boltM = pdMat('MeshBasicMaterial', { color: 0xf4f8ff, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false });
  for (let k = 0; k < 18; k++) { const m = new T.Mesh(new T.SphereGeometry(.09, 10, 8), boltM); m.visible = false; root.add(m); S.bolts.push({ m, on: false }); }
  const trM = () => pdMat('MeshBasicMaterial', { color: 0xFFE3A0, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  for (let k = 0; k < 14; k++) { const m = new T.Mesh(new T.CylinderGeometry(.01, .01, 1, 5, 1, true), trM()); m.visible = false; root.add(m); S.tr.push({ m, t: 0 }); }
  const shG = new T.BoxGeometry(.05, .01, .07);
  for (let k = 0; k < 24; k++) { const m = new T.Mesh(shG, pdMat('MeshBasicMaterial', { color: 0xd8ecff })); m.visible = false; root.add(m); S.sh.push({ m, t: 0, v: [0, 0, 0] }); }
  for (let k = 0; k < 4; k++) { const m = new T.Mesh(M.blockG, M.blockM[k]); m.visible = false; root.add(m); S.bl.push({ m, on: false }); }
  const kitT = pdTex(64, 64, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8302a'; g.fillRect(24, 10, 16, 44); g.fillRect(10, 24, 44, 16); });
  const ammoT = pdTex(64, 64, (g, w, h) => { g.fillStyle = '#5a5f3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a33a'; for (let i = 0; i < 5; i++) g.fillRect(8 + i * 11, 14, 6, 36); });
  const kitM = pdMat('MeshStandardMaterial', { map: kitT, roughness: .8 }), ammoM = pdMat('MeshStandardMaterial', { map: ammoT, roughness: .8 });
  for (let k = 0; k < 6; k++) { const kit = k < 3, m = new T.Mesh(new T.BoxGeometry(kit ? .34 : .4, kit ? .2 : .24, kit ? .26 : .26), kit ? kitM : ammoM); m.visible = false; root.add(m); S.pk.push({ m, kit, on: false }); }
  // ammo crates behind the barricades (Vox stacks them)
  S.crates = []; for (let k = 0; k < 3; k++) { const g = new T.Group(); for (let j = 0; j < 3; j++) { const b = new T.Mesh(new T.BoxGeometry(.5, .3, .36), ammoM); b.position.set((j % 2) * .1 - .05, .15 + j * .3, 0); b.rotation.y = j * .3; g.add(b); } g.visible = false; root.add(g); S.crates.push({ g, x: 0, z: 0, cd: 0 }); }
  // the seals on stepping stones (a Sealer's), the eyes' marks, and the walls Vance Seals the hub with
  S.sealM = []; for (let k = 0; k < 4; k++) {
    const g = new T.Group(); const d = new T.Mesh(new T.CircleGeometry(.5, 40), new T.MeshBasicMaterial({ map: sealT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); d.rotation.x = -Math.PI / 2; d.position.y = .03; g.add(d);
    const c = new T.Mesh(new T.CylinderGeometry(.55, .55, 2.4, 24, 1, true), pdMat('MeshBasicMaterial', { color: 0xf4f8ff, transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); c.position.y = 1.2; g.add(c);
    g.visible = false; root.add(g); S.sealM.push(g);
  }
  S.eyeM = []; for (let k = 0; k < 6; k++) {
    const g = new T.Group(); const ring = new T.Mesh(new T.RingGeometry(.55, .75, 40), pdMat('MeshBasicMaterial', { color: 0xFFC93C, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .02; g.add(ring);
    const col = new T.Mesh(new T.CylinderGeometry(.5, .5, 9, 24, 1, true), pdMat('MeshBasicMaterial', { color: 0xFFC93C, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false })); col.position.y = 4.5; g.add(col);
    g.visible = false; root.add(g); S.eyeM.push(g);
  }
  const wallT = pdTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(244,248,255,0)'); gr.addColorStop(.25, 'rgba(244,248,255,.55)'); gr.addColorStop(1, 'rgba(244,248,255,.85)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.stroke(); } }, true);
  for (let k = 0; k < 3; k++) { const m = new T.Mesh(new T.PlaneGeometry(1, 2.6), new T.MeshBasicMaterial({ map: wallT, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); m.visible = false; root.add(m); S.walls.push({ m, on: false }); }
  // a second staff, for bridges, while the first one sweeps
  S.stf = pdSgStaffMesh(); S.stf.visible = false; root.add(S.stf);
  pdSgNav(); pdSgVM(); pdSgUI();
  return S;
}
function pdSgStaffMesh() {
  const T = R3.T3, g = new T.Group(), red = pdMat('MeshStandardMaterial', { color: 0xC0271C, roughness: .5 }), gold = pdMat('MeshStandardMaterial', { color: 0xE8B930, roughness: .35, metalness: .6 });
  const rod = new T.Mesh(new T.CylinderGeometry(.09, .09, 1, 14), red); rod.rotation.z = Math.PI / 2; rod.position.x = .5; g.add(rod);
  const caps = [0, 1].map(() => { const c = new T.Mesh(new T.CylinderGeometry(.115, .115, .28, 14), gold); c.rotation.z = Math.PI / 2; g.add(c); return c; });
  g.userData = { rod, caps }; return g;
}
function pdSgStaffSet(g, ax, ay, az, bx, by, bz, k) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, h = Math.hypot(dx, dz), L = Math.max(.6, Math.hypot(h, dy) * k), u = g.userData;
  u.rod.scale.y = L; u.rod.position.x = L / 2; u.caps[0].position.x = 0; u.caps[1].position.x = L;
  g.position.set(ax, ay, az); g.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, h));
}

/* where agents can go: the walkable plan without the seals (a gap up to 1.45 m is a hop), and a small graph over it */
function pdOkBase(x, z) {
  if (PD_MLP.some(p => pdOnPlat(x, z, p)) || pdOnPlat(x, z, PD_FAR)) return true;
  if (PD.ml && PD.ml.staffK > .99 && pdOnPlat(x, z, PD_STAFF)) return true;
  const S = PD.sg; return !!(S && S.br.some(b => pdOnPlat(x, z, b)));
}
function pdSgCan(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / .2)); let gap = 0;
  for (let i = 1; i <= n; i++) { if (pdOkBase(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) gap = 0; else if ((gap += d / n) > 1.45) return false; }
  return true;
}
function pdSgNav() {
  const S = PD.sg, P = [[0, 0]];
  for (let i = 0; i < 6; i++) { const a = -90 + i * 60; P.push(pdPolar(a, 11.5)); P.push(pdPolar(a, 3.8)); }
  for (const a of [-30, 30, 90, 150, 210]) { P.push(pdPolar(a, 18.5)); P.push(pdPolar(a, 25.5)); }
  for (let a = 0; a < 360; a += 15) P.push(pdPolar(a, 33.05));
  for (const a of [-60, 0, 60, 120, 180, 240]) P.push(pdPolar(a, 38));
  P.push([0, -21], [0, -31], [PD_FAR.x, PD_FAR.z]);
  const E = P.map(() => []);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d > 16) continue;
    if (pdSgCan(P[i][0], P[i][1], P[j][0], P[j][1])) { E[i].push([j, d]); E[j].push([i, d]); }
  }
  S.nav = { P, E };
}
// the next point an agent walks to on its way to (tx, tz)
function pdSgRoute(ax, az, tx, tz) {
  if (pdSgCan(ax, az, tx, tz)) return [tx, tz];
  const { P, E } = PD.sg.nav, near = (x, z) => P.map((p, i) => [i, Math.hypot(p[0] - x, p[1] - z)]).sort((a, b) => a[1] - b[1]).slice(0, 7).filter(([i]) => pdSgCan(x, z, P[i][0], P[i][1]));
  const A = near(ax, az), B = near(tx, tz); if (!A.length || !B.length) return [tx, tz];
  const dist = new Array(P.length).fill(1e9), prev = new Array(P.length).fill(-1), done = new Array(P.length).fill(false);
  for (const [i, d] of A) { dist[i] = d; }
  const goal = new Map(B.map(([i, d]) => [i, d]));
  let best = -1, bestD = 1e9;
  for (; ;) {
    let u = -1, ud = 1e9; for (let i = 0; i < P.length; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
    if (u < 0 || ud >= bestD) break; done[u] = true;
    if (goal.has(u) && ud + goal.get(u) < bestD) { bestD = ud + goal.get(u); best = u; }
    for (const [v, w] of E[u]) if (ud + w < dist[v]) { dist[v] = ud + w; prev[v] = u; }
  }
  if (best < 0) return [tx, tz];
  let u = best; while (prev[u] >= 0) u = prev[u];
  return P[u];
}
// what blocks Leo (and only Leo): Sealed stepping stones, Vance's Seal walls and the barricades across the road
function pdSgBlocked(x, z) {
  const S = PD.sg; if (!S || !S.on) return false;
  for (const s of S.sealed) if (Math.hypot(x - s.x, z - s.z) < .62) return true;
  for (const w of S.walls) if (w.on && pdSegD(x, z, w) < .35) return true;
  return false;
}
function pdSegD(x, z, s) { const dx = s.bx - s.ax, dz = s.bz - s.az, t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t)); }
function pdSegX(ax, az, bx, bz, s) { // do two segments cross?
  const d = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  return d(ax, az, bx, bz, s.ax, s.az) * d(ax, az, bx, bz, s.bx, s.bz) < 0 && d(s.ax, s.az, s.bx, s.bz, ax, az) * d(s.ax, s.az, s.bx, s.bz, bx, bz) < 0;
}

/* Leo's guns, in his hands: their own little scene, drawn over the world */
function pdSgVM() {
  const S = PD.sg, T = R3.T3, vs = S.vs = new T.Scene(), vc = S.vc = new T.PerspectiveCamera(55, 1, .01, 10);
  const hemi = new T.HemisphereLight(0xffffff, 0x404458, 2.2), dir = new T.DirectionalLight(0xffffff, 1.6); dir.position.set(.4, 1, .6); vs.add(hemi, dir); S.vmL = [[hemi, 2.2], [dir, 1.6]];
  const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: .3 }, o || {}));
  const steel = M(0x2b2e35, { metalness: .75, roughness: .32 }), dark = M(0x17181c, { roughness: .7 }), red = M(0xC0271C, { roughness: .5 }), gold = M(0xE8B930, { roughness: .35, metalness: .6 });
  const skin = M(LOOK.leo.skin, { metalness: 0, roughness: .7 }), sleeve = M(LOOK.leo.top, { metalness: 0, roughness: .85 });
  const box = (w, h, d, m, x, y, z, p) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); p.add(b); return b; };
  const cyl = (r, l, m, x, y, z, p) => { const c = new T.Mesh(new T.CylinderGeometry(r, r, l, 12), m); c.rotation.x = Math.PI / 2; c.position.set(x, y, z); p.add(c); return c; };
  const hand = (p, x, y, z) => { box(.07, .08, .1, skin, x, y, z, p); const s = cyl(.05, .26, sleeve, x, y - .03, z + .17, p); s.rotation.x = Math.PI / 2 - .15; };
  const G = {};
  // the pistol from Dubai
  let g = G.pistol = new T.Group(); box(.04, .045, .21, steel, 0, .02, -.05, g); box(.036, .05, .19, dark, 0, -.005, -.04, g); const pg = box(.034, .11, .05, dark, 0, -.065, .03, g); pg.rotation.x = -.25; hand(g, 0, -.09, .05);
  g.userData.mz = new T.Vector3(0, .02, -.17);
  // the shotgun and the rifle Wukong copied: red, with gold bands, like his staff
  g = G.shotgun = new T.Group(); cyl(.022, .62, steel, 0, .02, -.3, g); cyl(.02, .5, steel, 0, -.02, -.25, g); box(.05, .06, .2, red, 0, -.01, .02, g); box(.055, .045, .16, dark, 0, -.04, -.22, g); box(.045, .09, .2, red, 0, -.05, .2, g);
  for (const z of [-.5, -.12]) cyl(.026, .025, gold, 0, .02, z, g); hand(g, 0, -.08, .06); hand(g, -.01, -.07, -.22);
  g.userData.mz = new T.Vector3(0, .02, -.62);
  g = G.rifle = new T.Group(); box(.05, .07, .32, red, 0, 0, -.05, g); cyl(.016, .36, steel, 0, .015, -.38, g); box(.035, .12, .06, dark, 0, -.09, -.08, g).rotation.x = .15; box(.045, .07, .2, red, 0, -.02, .2, g);
  cyl(.022, .16, dark, 0, .07, -.06, g); box(.01, .03, .03, gold, 0, .045, -.13, g); for (const z of [-.24, .08]) box(.056, .074, .02, gold, 0, 0, z, g); hand(g, 0, -.08, .05); hand(g, -.01, -.06, -.24);
  g.userData.mz = new T.Vector3(0, .015, -.57);
  // fists, for the fight with Vance
  g = G.fists = new T.Group(); G.fl = new T.Group(); G.fr = new T.Group();
  for (const [f, x] of [[G.fl, -.17], [G.fr, .17]]) { box(.09, .085, .1, skin, 0, 0, 0, f); box(.095, .03, .03, skin, 0, .03, -.05, f); const s = cyl(.052, .3, sleeve, 0, -.02, .19, f); s.rotation.x = Math.PI / 2 - .1; f.position.set(x, -.17, -.36); g.add(f); }
  S.knuck = [skin, M(0x9a3a30, { metalness: 0, roughness: .7 })];
  for (const k in G) if (G[k].isGroup && k !== 'fl' && k !== 'fr') { G[k].visible = false; vs.add(G[k]); }
  const fl = new T.Mesh(new T.PlaneGeometry(.16, .16), new T.MeshBasicMaterial({ color: 0xFFD27A, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); vs.add(fl);
  S.vm = { G, fl, kick: 0, rot: 0, sw: 0, dip: 0, bob: 0, punch: [0, 0], guard: 0 };
}

/* starting a fight (or a checkpoint of one) */
function pdSgReset(o) {
  const S = PD.sg, D = pdDiff();
  for (const a of S.ag) pdAgOff(a);
  for (const b of S.bolts) { b.on = false; b.m.visible = false; } for (const t of S.tr) t.m.visible = false; for (const s of S.sh) s.m.visible = false;
  for (const b of S.bl) { b.on = false; b.m.visible = false; } for (const p of S.pk) { p.on = false; p.m.visible = false; }
  for (const g of S.sealM) g.visible = false; for (const g of S.eyeM) g.visible = false;
  for (const w of S.walls) { w.on = false; w.m.visible = false; } for (const s of S.seam) { s.to = 0; s.k = 0; pdSeamStep(s, 0); }
  S.br = []; S.sealed = []; S.q = []; S.stf.visible = false; S.brT = 0;
  for (const c of S.cl) { S.root.remove(c.o); } S.cl = [];
  Object.assign(S, {
    on: true, mode: 'gun', hpMax: D.hp, hp: D.hp, kits: D.kits, kitCd: 4, ammoCd: 3, gun: 0, have: ['pistol', 'shotgun', 'rifle'], cd: 0, rl: 0, swapT: 0, ads: 0, adsT: false, kick: 0, bloom: 0,
    mv: null, rollCd: 0, shoveCd: 0, hurtT: 0, stampImm: 0, frzT: 0, eyesT: 0, decoy: null, down: 0, spawned: 0, eye: 1.6, sprint: false, limp: 0, last: [],
    pw: PD_PW.map(() => ({ cd: 0 })), pwN: 1, wkT: 2, wk: { mode: 'follow', a: null }, vox: { t: 3, duck: 0, job: null }, sweep: null, boss: null, fist: null, firePrev: false, hitT: 0, cap: IN.touch ? 8 : 11,
    noVox: false, noWk: false, waveOn: false
  }, o || {});
  S.g = { pistol: { mag: 12, res: 48 }, shotgun: { mag: 6, res: 18 }, rifle: { mag: 24, res: 72 } };
  PD.stampT = 0; PD.hop = null; S.firePrev = true;
  pdSgShow(true);
}
function pdSgShow(on) {
  const S = PD.sg; if (!$('sgHud')) return;
  $('sgHud').classList.toggle('hide', !on); $('sgTb').classList.toggle('hide', !on); document.body.classList.toggle('sg', !!on);
  if (!on) { S.on = false; $('sgLow').style.opacity = 0; for (const k of ['pistol', 'shotgun', 'rifle', 'fists']) S.vm.G[k].visible = false; }
}
function pdAgOff(a) { a.on = false; a.e.o.visible = false; a.shield.visible = false; a.disc.visible = false; a.beam.visible = false; a.ring.visible = false; }
const pdLeoP = () => [PD.x, (PD.gy || 0) + 1.15, PD.z];
// an agent steps out of a seam
function pdSgSpawn(kind, x, z) {
  const S = PD.sg, K = PD_KIND[kind];
  const a = S.ag.find(a => !a.on && (kind === 'runner') === a.runner) || S.ag.find(a => !a.on); if (!a) return null;
  const s = S.seam[S.seamI++ % S.seam.length], ry = Math.atan2(PD.x - x, PD.z - z) + Math.PI / 2;
  s.m.position.set(x, 1.15 + pdMlGround(x, z), z); s.m.rotation.y = ry; s.l.position.set(x, 1.6, z); s.to = 1; s.close = 2.6;
  Object.assign(a, { on: true, kind, hp: K.hp * (kind === 'shield' ? 1 : 1), x, z, gy: pdMlGround(x, z), yaw: pdYaw(PD.x - x, PD.z - z), st: 'in', t: 0, walk: 0, aim: 0, cd: 1 + Math.random() * 1.5, frz: 0, stag: 0, kv: [0, 0], vy: 0, slate: true, wp: null, wpT: 0, mel: 0, sealT: 0, seal: null, vault: 0, shUp: kind === 'shield', strafe: Math.random() < .5 ? 1 : -1 });
  a.e.o.visible = true; a.e.o.scale.setScalar(.001); a.sl.visible = true; a.shield.visible = kind === 'shield'; a.disc.visible = kind === 'sealer';
  S.spawned++; AU.sfx('whoosh', .35);
  return a;
}
const pdSgLive = () => PD.sg.ag.filter(a => a.on && a.st !== 'fall' && a.st !== 'out' && a.st !== 'down');
// a queue of agents to come through: [delay, kind, x, z]
function pdSgWave(list) { const S = PD.sg; let t = 0; for (const [d, k, x, z] of list) { t += d; S.q.push({ t, k, x, z }); } S.qT = 0; }
// hurting Leo
function pdSgHurt(d, why) {
  const S = PD.sg; if (!S.on || G.failed || G.scene) return;
  if (S.mv && (S.mv.k === 'roll' || S.mv.k === 'vault')) return;
  if (S.fist && S.fist.dodge > 0) return;
  S.hp -= d * pdDiff().dmg * (S.fist && S.fist.block ? .2 : 1); S.hurtT = .3; AU.sfx('hurt'); haptic(40);
  const el = $('sgHurt'); el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 120);
  if (S.hp <= 0) { S.hp = 0; PD.free = false; pdSgShow(false); G.fail(S.fist ? 'pdko' : 'pddown'); }
}
function pdSgStamp(dur) {
  const S = PD.sg; if (S.stampImm > 0 || (S.mv && S.mv.k === 'roll') || G.scene) return false;
  PD.stampT = dur || 1.5; S.stampImm = PD.stampT + 1.6; S.mv = null; AU.sfx('stamp'); pdFlash(); haptic(60); return true;
}

/* every frame of a fight */
function pdSgStep(dt) {
  const S = PD.sg; if (!S || !S.on) return;
  const busy = !PD.free || G.scene || G.failed || !$('panel').classList.contains('hide');
  const inp = pdSgIn();
  pdSgNightStep(dt); pdSgWallStep(dt);
  if (!busy && inp.use) { const pr = pdPrompt(); if (pr) pr.fn(); }
  if (!busy) {
    if (S.mode === 'gun') pdSgGunStep(dt, inp); else if (S.mode === 'fist') pdFistStep(dt, inp);
    pdSgMove(dt, inp);
    if (S.mode === 'gun') pdSgPowers(dt, inp);
    pdSgQueue(dt);
  }
  pdSgAgents(dt, busy);
  if (S.mode === 'gun') { pdSgWukong(dt, busy); pdSgVox(dt, busy); }
  if (S.boss) pdVanceStep(dt, busy);
  pdSgFx(dt);
  pdSgVMStep(dt);
  const W = PD.ml.wk; if (W.ko) { W.o.position.y = pdMlGround(W.x, W.z) + .14; W.o.rotation.set(0, W.o.rotation.y, 1.45); W.fly = 0; }
}
// Leo on his feet: walking, sprinting, a slide, a roll, vaulting a barricade, and the hops between stones
function pdSgMove(dt, inp) {
  const S = PD.sg;
  PD.yaw -= IN.lookX; PD.pitch = clamp(PD.pitch - IN.lookY, -1.3, 1.3);
  S.rollCd -= dt; S.shoveCd -= dt;
  if (S.fist && S.fist.lock) { /* the fist fight turns Leo gently towards Vance (pdFistStep) */ }
  if (PD.stampT > 0) { S.eye += (1.5 - S.eye) * Math.min(1, dt * 8); PD.eye = S.eye; S.mv = null; return; }
  if (PD.hop) { PD.eye = S.eye; return; }
  const ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw);
  let f = -IN.my, s = IN.mx; const m = Math.hypot(f, s), D = pdDiff();
  const lim = S.hp / S.hpMax < .3; S.limp = lim ? 1 : 0;
  // what Leo does with Space: a roll if he's moving, a little jump if he isn't (both get him through a Stamp wave)
  if (inp.roll && !S.mv && S.rollCd <= 0 && (!S.fist || S.mode === 'gun')) {
    if (m > .1) { const dx = (-sa * f + ca * s) / m, dz = (-ca * f - sa * s) / m; S.mv = { k: 'roll', t: 0, d: .5, dx, dz, sp: 7.2 }; S.rollCd = .75; AU.sfx('whoosh', .5); pdVanceAudit('roll', dx, dz); }
    else { S.mv = { k: 'jump', t: 0, d: .55, dx: 0, dz: 0, sp: 0 }; S.rollCd = .6; AU.sfx('whoosh', .3); }
  }
  if (inp.slide && !S.mv && S.sprint && m > .1) { const dx = (-sa * f + ca * s) / m, dz = (-ca * f - sa * s) / m; S.mv = { k: 'slide', t: 0, d: .75, dx, dz, sp: 7.5 }; AU.sfx('whoosh', .4); }
  if (inp.shove && S.shoveCd <= 0 && S.mode === 'gun') pdSgShove();
  let vx = 0, vz = 0, eyeW = 1.6;
  if (S.mv) {
    const v = S.mv; v.t += dt; const k = Math.min(1, v.t / v.d);
    if (v.k === 'roll') { vx = v.dx * v.sp * (1 - k * .5); vz = v.dz * v.sp * (1 - k * .5); eyeW = RM ? 1.6 : 1.6 - Math.sin(k * Math.PI) * .7; }
    else if (v.k === 'slide') { const sp = v.sp * (1 - k * .65); vx = v.dx * sp; vz = v.dz * sp; eyeW = 1.0; pdSgSlideHit(); }
    else if (v.k === 'jump') { eyeW = 1.6 + (RM ? 0 : Math.sin(k * Math.PI) * .45); }
    else if (v.k === 'vault') { PD.x = v.x0 + (v.x1 - v.x0) * k; PD.z = v.z0 + (v.z1 - v.z0) * k; eyeW = 1.6 + (RM ? 0 : Math.sin(k * Math.PI) * .5); }
    if (k >= 1) S.mv = null;
  } else if (m > .05) {
    S.sprint = IN.sprint && !inp.aim && !S.fist && f > .2;
    const base = S.fist ? 2.6 : S.sprint ? 5.2 : inp.aim ? 1.9 : 3.1, sp = base * (lim ? .68 : 1) * (IN.point ? clamp(m * 1.3, .4, 1) : 1) / Math.max(1, m);
    vx = (-sa * f + ca * s) * sp; vz = (-ca * f - sa * s) * sp;
    if ((PD.stepT -= dt) <= 0) { PD.stepT = (S.sprint ? .3 : .44) * (lim ? 1.25 : 1); AU.sfx('step', .7); }
  } else S.sprint = false;
  if (S.mv && S.mv.k === 'vault') { S.eye += (eyeW - S.eye) * Math.min(1, dt * 12); PD.eye = S.eye; return; }
  if (vx || vz) {
    const nx = PD.x + vx * dt, nz = PD.z + vz * dt;
    const bar = S.obs.find(b => b.hp > 0 && pdSegD(nx, nz, b) < .42);
    if (bar) {
      // pushing into a barricade vaults it, if there's ground on the other side
      const n = pdSegN(bar, PD.x, PD.z), x1 = PD.x - n[0] * 1.15, z1 = PD.z - n[1] * 1.15;
      if (pdOkMl(x1, z1) && (vx * -n[0] + vz * -n[1]) > 1 && (!S.mv || S.mv.k !== 'roll')) { S.mv = { k: 'vault', t: 0, d: .5, x0: PD.x, z0: PD.z, x1, z1 }; AU.sfx('whoosh', .4); }
    } else if (pdOk(nx, nz)) { PD.x = nx; PD.z = nz; }
    else if (!S.mv && pdHop(vx * dt, vz * dt)) { /* hopping to the next stone */ }
    else if (pdOk(nx, PD.z)) PD.x = nx; else if (pdOk(PD.x, nz)) PD.z = nz;
    else if (S.mv && S.mv.k !== 'jump') S.mv = null;
  }
  // the limp: an uneven bob (not with reduced motion), and his breathing
  S.bob = (S.bob || 0) + dt * (Math.hypot(vx, vz) > .5 ? (lim ? 7 : 9) : 0);
  const bobY = RM || !(vx || vz) ? 0 : lim ? Math.abs(Math.sin(S.bob)) * -.09 : Math.sin(S.bob * 2) * .025;
  S.eye += (eyeW + bobY - S.eye) * Math.min(1, dt * 12); PD.eye = S.eye;
  if (lim) { S.breath = (S.breath || 0) - dt; if (S.breath <= 0) { S.breath = 1.9; AU.noise(.5, .05, 700, .6, 'bandpass'); } }
}
// which side of a barricade Leo is on (the unit normal pointing at him)
function pdSegN(b, x, z) { const dx = b.bx - b.ax, dz = b.bz - b.az, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, s = Math.sign((x - b.ax) * nx + (z - b.az) * nz) || 1; return [nx * s, nz * s]; }
function pdSgSlideHit() { for (const a of pdSgLive()) if (Math.hypot(a.x - PD.x, a.z - PD.z) < 1.1 && a.st !== 'in') { a.stag = Math.max(a.stag, 1.2); a.shUp = false; const d = Math.hypot(a.x - PD.x, a.z - PD.z) || 1; a.kv = [(a.x - PD.x) / d * 3, (a.z - PD.z) / d * 3]; } }
function pdSgShove() {
  const S = PD.sg; S.shoveCd = 1.1; AU.sfx('hit', .6); S.vm.punch[1] = .25;
  const fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw);
  for (const a of pdSgLive()) { const dx = a.x - PD.x, dz = a.z - PD.z, d = Math.hypot(dx, dz); if (d < 1.9 && (dx * fx + dz * fz) / (d || 1) > .45) { a.kv = [dx / d * 6.5, dz / d * 6.5]; a.stag = 1.2; a.shUp = false; a.aim = 0; } }
}

/* the guns */
function pdSgGunStep(dt, inp) {
  const S = PD.sg, id = S.have[S.gun], W = PD_GUN[id], A = S.g[id];
  S.cd -= dt; S.bloom = Math.max(0, S.bloom - dt * 1.6); S.kick += (0 - S.kick) * Math.min(1, dt * 10);
  const stamped = PD.stampT > 0;
  if (inp.swap && S.swapT <= 0 && S.have.length > 1) { S.gun = (S.gun + 1) % S.have.length; S.swapT = .38; S.rl = 0; AU.sfx('swap'); return; }
  if (S.swapT > 0) { S.swapT -= dt; return; }
  const aimOn = inp.aim && !S.sprint && !(S.mv && S.mv.k !== 'jump') && !stamped; S.ads += ((aimOn ? 1 : 0) - S.ads) * Math.min(1, dt * 12);
  if (S.rl > 0) { S.rl -= dt; if (S.rl <= 0) { const n = Math.min(W.cap - A.mag, A.res); A.mag += n; A.res -= n; AU.sfx('click', .6); } return; }
  if ((inp.reload || (A.mag === 0 && inp.fireE)) && A.mag < W.cap && A.res > 0 && !stamped) { S.rl = W.rl; AU.sfx('reload'); S.ads = 0; return; }
  const want = W.auto ? inp.fire : inp.fireE;
  if (want && S.cd <= 0 && !stamped && !(S.mv && (S.mv.k === 'roll' || S.mv.k === 'vault'))) {
    if (A.mag <= 0) { S.cd = .25; AU.sfx('click'); return; }
    S.sprint = false; A.mag--; S.cd = W.cd; pdSgFire(W); if (A.mag === 0 && A.res > 0) S.rl = W.rl + .15;
  }
}
// the ray a shot travels along, with its spread
function pdSgRay(spr) {
  const c = PD.cam, ya = PD.yaw + (Math.random() - .5) * 2 * spr, pi = PD.pitch + (S_KICK() || 0) + (Math.random() - .5) * 2 * spr;
  const cp = Math.cos(pi); return { o: [PD.x, PD.eye + (PD.gy || 0), PD.z], d: [-Math.sin(ya) * cp, Math.sin(pi), -Math.cos(ya) * cp], c };
}
const S_KICK = () => RM ? 0 : PD.sg.kick;
function pdRaySph(r, p, rad) { const ox = p[0] - r.o[0], oy = p[1] - r.o[1], oz = p[2] - r.o[2], t = ox * r.d[0] + oy * r.d[1] + oz * r.d[2]; if (t < 0) return -1; const qx = ox - r.d[0] * t, qy = oy - r.d[1] * t, qz = oz - r.d[2] * t; return qx * qx + qy * qy + qz * qz < rad * rad ? t : -1; }
let PD_V3 = null;
function pdWp(o) { if (!PD_V3) PD_V3 = new R3.T3.Vector3(); o.updateWorldMatrix(true, false); const v = PD_V3.setFromMatrixPosition(o.matrixWorld); return [v.x, v.y, v.z]; }
function pdSgFire(W) {
  const S = PD.sg, moving = Math.hypot(IN.mx, IN.my) > .1, spr = (W.spr + (W.ads - W.spr) * S.ads) * (moving ? 1.45 : 1) + S.bloom * .03;
  AU.sfx(W.pel > 1 ? 'shotE' : 'shot', W.pel > 1 ? 1 : .8); haptic(W.pel > 1 ? 30 : 12);
  S.kick += W.kick * (1 - S.ads * .45); S.bloom = Math.min(1, S.bloom + (W.auto ? .25 : .5)); S.vm.kick = 1; S.vm.flash = .05;
  let hitAny = false;
  for (let p = 0; p < W.pel; p++) {
    const r = pdSgRay(spr); let best = null;
    for (const a of S.ag) {
      if (!a.on || a.st === 'fall' || a.st === 'out' || a.st === 'down' || a.st === 'in') continue;
      const sc = a.h / 1.84, y = a.gy;
      // the shield, from the front, stops everything
      if (a.kind === 'shield' && a.shUp && a.stag <= 0) {
        const fx = Math.cos(a.yaw), fz = -Math.sin(a.yaw), ddx = PD.x - a.x, ddz = PD.z - a.z, dd = Math.hypot(ddx, ddz) || 1;
        if ((fx * ddx + fz * ddz) / dd > .35) { const t = pdRaySph(r, [a.x + fx * .45, y + 1.0, a.z + fz * .45], .62); if (t > 0 && (!best || t < best.t)) { best = { t, a, part: 'shield' }; continue; } }
      }
      if (a.slate) { const sp = pdWp(a.sl), t = pdRaySph(r, sp, .17); if (t > 0 && (!best || t < best.t)) best = { t, a, part: 'slate' }; }
      for (const [part, hy, rr] of [['head', 1.66, .14], ['body', 1.3, .25], ['body', .95, .23], ['legs', .5, .2]]) {
        const t = pdRaySph(r, [a.x, y + hy * sc, a.z], rr); if (t > 0 && (!best || t < best.t)) best = { t, a, part };
      }
    }
    if (S.boss) { const h = pdVanceRay(r); if (h && (!best || h.t < best.t)) best = h; }
    const len = best ? Math.min(best.t, W.range) : W.range * .6;
    if (p < 3) pdSgTracer(r, len);
    if (!best || best.t > W.range) continue;
    hitAny = true;
    if (best.boss) { pdVanceHit(best, W.dmg, W, r); continue; }
    const a = best.a;
    if (best.part === 'shield') { AU.sfx('ric', .5); pdSgShard(r.o[0] + r.d[0] * best.t, r.o[1] + r.d[1] * best.t, r.o[2] + r.d[2] * best.t, 2, 0xb8913a); if (W.kb) { a.kv[0] += r.d[0] * W.kb / W.pel; a.kv[1] += r.d[2] * W.kb / W.pel; a.stag = Math.max(a.stag, .5); } continue; }
    let dmg = W.dmg * (best.part === 'head' ? 2 : best.part === 'legs' ? .75 : 1) * (a.frz > 0 ? 1.5 : 1);
    if (best.part === 'slate') { pdSgSlate(a); dmg *= .6; }
    a.hp -= dmg; a.flash = .12;
    if (W.kb) { a.kv[0] += r.d[0] * W.kb / W.pel; a.kv[1] += r.d[2] * W.kb / W.pel; a.stag = Math.max(a.stag, .45); }
    if (a.hp <= 0) pdAgDown(a, r.d);
  }
  if (hitAny) { AU.sfx('hitm', .5); S.hitT = .12; }
}
function pdSgSlate(a) {
  if (!a.slate) return; a.slate = false; a.sl.visible = false; a.aim = 0; a.beam.visible = false; AU.sfx('crash', .5);
  const p = pdWp(a.sl); pdSgShard(p[0], p[1], p[2], 8, 0xd8ecff);
  if (!PD.sg.slateTold) { PD.sg.slateTold = 1; pdBark('His slate’s gone. He can’t Stamp you now', 3); }
}
function pdAgDown(a, dir) {
  const S = PD.sg; if (a.st === 'down' || a.st === 'fall') return;
  a.st = 'down'; a.t = 0; a.beam.visible = false; a.ring.visible = false; S.down++; AU.sfx('hit', .7);
  if (dir) { a.kv[0] += dir[0] * 2; a.kv[1] += dir[2] * 2; }
  if (a.seal) pdSgUnseal(a.seal);
}
function pdSgTracer(r, len) {
  const S = PD.sg, t = S.tr.find(t => !t.m.visible) || S.tr[0], T = R3.T3, m = t.m;
  const s = .7, ox = r.o[0] + r.d[0] * s, oy = r.o[1] - .12 + r.d[1] * s, oz = r.o[2] + r.d[2] * s, L = Math.max(.1, len - s);
  m.position.set(ox + r.d[0] * L / 2, oy + r.d[1] * L / 2, oz + r.d[2] * L / 2); m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(r.d[0], r.d[1], r.d[2])); m.visible = true; m.material.opacity = .8; t.t = .07;
}
function pdSgShard(x, y, z, n, col) {
  const S = PD.sg; for (let i = 0; i < n; i++) { const s = S.sh.find(s => !s.m.visible); if (!s) return; s.m.visible = true; s.m.material.color.setHex(col || 0xd8ecff); s.m.position.set(x, y, z); s.v = [(Math.random() - .5) * 4, 1 + Math.random() * 3, (Math.random() - .5) * 4]; s.t = .8; }
}

/* Wukong's powers: 1 freeze (定身法), 2 the staff, 3 the fiery golden eyes, 4 a decoy Leo, 5 clones (分身) */
function pdSgPowers(dt, inp) {
  const S = PD.sg; S.pw.forEach(p => { p.cd = Math.max(0, p.cd - dt); });
  if (S.noWk || PD.stampT > 0) return;
  inp.pw.forEach((on, i) => { if (on && i < S.pwN && S.pw[i].cd <= 0) { if (pdSgPower(i)) S.pw[i].cd = PD_PW[i].cd * (pdDiffK() === 'brutal' ? 1.2 : 1); else AU.sfx('buzz', .4); } });
}
function pdSgPower(i) {
  const S = PD.sg, M = PD.ml, W = M.wk, fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw), wsay = (zh, py) => bark('wukong', zh + ' <i>' + py + '</i>', 2.2);
  pdVanceAudit('pw' + i);
  if (i === 0) {
    // 定身法: every agent in front of Leo, out to 11 m, held still for a while; Vance too, until he isn't
    if (S.boss && S.boss.immune) { wsay('定！', 'Dìng!'); return true; }
    let n = 0;
    for (const a of pdSgLive()) { const dx = a.x - PD.x, dz = a.z - PD.z, d = Math.hypot(dx, dz); if (d < 11 && (dx * fx + dz * fz) / (d || 1) > .55) { a.frz = pdDiffK() === 'brutal' ? 4 : 5; a.aim = 0; a.beam.visible = false; n++; } }
    if (S.boss && !S.boss.out) { const B = S.boss, d = Math.hypot(B.x - PD.x, B.z - PD.z); if (d < 13) { B.frz = 2.2; n++; } }
    wsay('定！', 'Dìng!'); AU.sfx('stamp', .6); pdFlash(); if (!n) toast('Nobody in front of you to freeze', 1.6); return true;
  }
  if (i === 1) {
    // a Sealed gap near Leo: the staff bridges it; otherwise it sweeps the lane in front of him
    const gap = pdSgGapNear();
    if (gap) { pdSgBridge(gap); wsay('金箍棒，长！', 'Jīngū bàng, cháng!'); return true; }
    if (S.br.length) return false;
    const sx = W.x, sz = W.z, ex = PD.x + fx * 8.5, ez = PD.z + fz * 8.5;
    S.sweep = { t: .9, ax: PD.x, az: PD.z, bx: ex, bz: ez, sx, sz, hit: new Set() }; S.stf.visible = true; if (W.hand) W.hand.visible = false;
    wsay('长！', 'Cháng!'); AU.sfx('whoosh'); return true;
  }
  if (i === 2) {
    // 火眼金睛: where the next seams will open, and every agent, picked out in gold
    S.eyesT = 9; pdWkEyes(true); AU.voice(660, .5, 'sine', .05, 990); wsay('火眼金睛！', 'Huǒyǎn jīnjīng!');
    const next = S.q.slice(0, 6); S.eyeM.forEach((g, k) => { const n = next[k]; g.visible = !!n; if (n) g.position.set(n.x, pdMlGround(n.x, n.z), n.z); });
    return true;
  }
  if (i === 3) {
    // 七十二变: a decoy Leo where he's looking; agents (and their Stamps) go for it
    let px = PD.x + fx * 5, pz = PD.z + fz * 5; for (let k = 5; k > 1.5 && !pdOkMl(px, pz); k -= .5) { px = PD.x + fx * k; pz = PD.z + fz * k; }
    if (!pdOkMl(px, pz)) { px = PD.x + fz * 1.6; pz = PD.z - fx * 1.6; if (!pdOkMl(px, pz)) return false; }
    const D = M.decoy; D.o.visible = true; D.o.position.set(px, pdMlGround(px, pz), pz); D.o.rotation.y = pdYaw(fx, fz); S.decoy = { x: px, z: pz, t: 9, hp: 4 };
    pdPuff(px, 1, pz); wsay('变！', 'Biàn!'); return true;
  }
  if (i === 4) {
    // 分身: three of him, fighting
    pdSgClones(3, 13); wsay('分身！', 'Fēnshēn!'); return true;
  }
  return false;
}
function pdSgClones(n, life) {
  const S = PD.sg, W = PD.ml.wk;
  for (let k = 0; k < n; k++) {
    const o = W.o.clone(), a = PD.yaw + (k - 1) * 1.1 + Math.PI, x = PD.x + Math.sin(a) * 1.6, z = PD.z + Math.cos(a) * 1.6;
    o.position.set(x, .2, z); o.visible = true; S.root.add(o); S.cl.push({ o, x, z, t: life, cd: .6 + k * .3, tgt: null, p: k * 2 }); pdPuff(x, 1, z);
  }
}
// a Sealed stone near Leo: the staff lays across the whole gap, from the island to the hub
function pdSgGapNear() {
  const S = PD.sg; for (const s of S.sealed) if (Math.hypot(PD.x - s.x, PD.z - s.z) < 5.5) return s; return null;
}
function pdSgBridge(s) {
  const S = PD.sg, a = Math.atan2(s.z, s.x), ax = Math.cos(a) * 4.6, az = Math.sin(a) * 4.6, bx = Math.cos(a) * 8.9, bz = Math.sin(a) * 8.9;
  const b = { ax, az, bx, bz, w: .8, t: 16, g: S.stf }; S.br = [b]; S.stf.visible = true; S.brT = 0; S.brSeg = [ax, .09, az, bx, .09, bz];
  AU.sfx('whoosh'); if (!S.brTold) { S.brTold = 1; pdBark('Walk the staff. It won’t stay long', 3); }
}
function pdSgSeal(s, a) {
  const S = PD.sg; if (S.sealed.includes(s)) return; const g = S.sealM.find(g => !g.visible); if (!g) return;
  g.visible = true; g.position.set(s.x, 0, s.z); s.g = g; s.by = a; S.sealed.push(s); a.seal = s; AU.sfx('stamp', .7);
  // Leo standing on a stone that's just been Sealed is moved off it, back towards the hub
  if (Math.hypot(PD.x - s.x, PD.z - s.z) < .62) { const d = Math.hypot(s.x, s.z); PD.x = s.x * (d - 1.2) / d; PD.z = s.z * (d - 1.2) / d; if (!pdOkMl(PD.x, PD.z)) { PD.x = s.x * 4 / d; PD.z = s.z * 4 / d; } }
}
function pdSgUnseal(s) { const S = PD.sg, i = S.sealed.indexOf(s); if (i < 0) return; S.sealed.splice(i, 1); if (s.g) s.g.visible = false; if (s.by) s.by.seal = null; AU.sfx('crash', .4); }

/* the queue of agents still to come */
function pdSgQueue(dt) {
  const S = PD.sg; if (!S.q.length) return; S.qT += dt;
  while (S.q.length && S.qT >= S.q[0].t) {
    if (pdSgLive().length >= S.cap) { S.qT = S.q[0].t - .5; break; }
    const n = S.q.shift(); pdSgSpawn(n.k, n.x, n.z);
  }
}

/* the agents */
function pdSgAgents(dt, busy) {
  const S = PD.sg, D = pdDiff(), stamped = PD.stampT > 0; let near = 0;
  for (const a of S.ag) {
    if (!a.on) continue; const e = a.e, sc = a.h / 1.8 / M8; let mv = false;
    a.t += dt; a.flash = Math.max(0, (a.flash || 0) - dt);
    // knocked about: a shotgun blast, a shove, the staff; off an edge, he falls
    const kv = Math.hypot(a.kv[0], a.kv[1]);
    if (kv > .05 && a.st !== 'fall') {
      const nx = a.x + a.kv[0] * dt, nz = a.z + a.kv[1] * dt;
      if (!pdOkBase(nx, nz) && kv > 1.6) { a.x = nx; a.z = nz; if (a.st !== 'down') { S.down++; if (a.seal) pdSgUnseal(a.seal); } a.st = 'fall'; a.vy = 1.5; a.beam.visible = false; a.ring.visible = false; AU.sfx('whoosh', .4); }
      else if (pdOkBase(nx, nz)) { a.x = nx; a.z = nz; }
      const k = Math.exp(-4.5 * dt); a.kv[0] *= k; a.kv[1] *= k;
    }
    if (a.st === 'in') { e.o.scale.setScalar(Math.max(.001, RM ? 1 : Math.min(1, a.t / .6)) * sc); if (a.t > .7) a.st = 'go'; }
    else if (a.st === 'fall') { a.vy -= 14 * dt; a.gy += a.vy * dt; a.x += a.kv[0] * dt; a.z += a.kv[1] * dt; if (a.gy < -9) { pdAgOff(a); continue; } }
    else if (a.st === 'down') {
      const k = Math.min(1, a.t / .55); e.o.rotation.set(0, a.yaw, -k * 1.45);
      if (a.t > 1.1) { const f = Math.min(1, (a.t - 1.1) / .45); e.o.scale.set(sc * (1 - f * .95), sc, sc * (1 - f * .95)); if (f >= 1) { pdPuff(a.x, a.gy + .4, a.z); pdAgOff(a); continue; } }
    }
    else if (a.frz > 0) { a.frz -= dt; a.aim = 0; a.beam.visible = false; }
    else if (a.stag > 0) { a.stag -= dt; a.aim = 0; a.beam.visible = false; if (a.stag <= 0 && a.kind === 'shield') a.shUp = true; }
    else if (a.vault > 0) { a.vault -= dt; if (a.vault <= 0 && a.vto) { a.x = a.vto[0]; a.z = a.vto[1]; a.vto = null; } }
    else if (a.st === 'go' && !busy) mv = pdAgThink(a, dt, D, stamped);
    if (a.st === 'go' && stamped && a.frz <= 0 && a.stag <= 0 && Math.hypot(a.x - PD.x, a.z - PD.z) < 1.05) near++;
    // where he stands
    if (a.st !== 'fall') { const ok = pdOkBase(a.x, a.z); a.gy += ((ok ? pdMlGround(a.x, a.z) : (a.gy || 0) + 0) + (ok ? 0 : .25) - a.gy) * Math.min(1, dt * 12); }
    e.o.position.set(a.x, a.gy + (a.vault > 0 ? .5 : 0), a.z); if (a.st !== 'down') e.o.rotation.set(0, a.yaw, a.stag > 0 && !RM ? -.18 : 0);
    a.walk += mv ? dt * (a.kind === 'runner' ? 12 : 8) : 0; const sw = mv && !RM ? Math.sin(a.walk) : 0, fz = a.frz > 0;
    e.legs[0].rotation.z = fz ? .3 : sw * .5; e.legs[1].rotation.z = fz ? -.2 : -sw * .5;
    e.arms[0].a.rotation.z = fz ? .6 : a.kind === 'shield' && a.shUp ? 1.4 : -sw * .4; e.arms[1].a.rotation.z = fz ? 1.6 : a.aim > 0 || a.sealing ? 1.6 : a.mel > 0 ? 2.2 : 1.1;
    // his shield and his seal, carried in front of him
    const fx = Math.cos(a.yaw), fzz = -Math.sin(a.yaw);
    if (a.kind === 'shield') { a.shield.visible = a.st === 'go' || a.st === 'in'; a.shield.position.set(a.x + fx * .42, a.gy + (a.shUp ? 1.0 : .7), a.z + fzz * .42); a.shield.rotation.set(0, a.yaw, a.shUp ? 0 : .6); }
    if (a.kind === 'sealer') { a.disc.visible = a.st === 'go' || a.st === 'in'; a.disc.position.set(a.x + fx * .17, a.gy + 1.28 * a.h / 1.84, a.z + fzz * .17); a.disc.rotation.set(0, a.yaw + Math.PI / 2, 0); }
    a.ring.visible = (a.frz > 0 || S.eyesT > 0) && a.st === 'go';
    if (a.ring.visible) a.ring.position.set(a.x, a.frz > 0 ? a.gy + .9 + (RM ? 0 : Math.sin(G.time * 4) * .3) : a.gy + .06, a.z);
    if (a.beam.visible) { const p = pdWp(a.sl), q = a.btgt; pdBeam(a.beam, p, q); }
  }
  if (near >= 2 && !G.failed && !busy) { PD.free = false; AU.sfx('stamp'); pdFlash(); pdSgShow(false); G.fail('pdstamped'); }
  // the Stamps in flight
  for (const b of S.bolts) {
    if (!b.on) continue; b.t -= dt; const px = b.p[0], pz = b.p[2];
    b.p[0] += b.v[0] * dt; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt; b.m.position.set(b.p[0], b.p[1], b.p[2]);
    const L = pdLeoP(); let hit = false;
    if (b.p[1] - pdMlGround(b.p[0], b.p[2]) < 1.3 && S.obs.some(o => o.hp > 0 && pdSegX(px, pz, b.p[0], b.p[2], o))) hit = true;
    else if (S.decoy && Math.hypot(b.p[0] - S.decoy.x, b.p[2] - S.decoy.z) < .55 && Math.abs(b.p[1] - 1.1) < .9) { hit = true; S.decoy.hp--; }
    else if (Math.hypot(b.p[0] - L[0], b.p[2] - L[2]) < .5 && Math.abs(b.p[1] - L[1]) < .8) { hit = true; if (!busy) { if (b.far) pdSgHurt(9); else { pdSgHurt(5); pdSgStamp(b.dur || 1.5); } } }
    if (hit || b.t <= 0) { b.on = false; b.m.visible = false; if (hit) pdSgShard(b.p[0], b.p[1], b.p[2], 3, 0xf4f8ff); }
  }
}
function pdBeam(m, p, q) {
  const T = R3.T3, dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz) || .01;
  m.position.set(p[0] + dx / 2, p[1] + dy / 2, p[2] + dz / 2); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx / L, dy / L, dz / L));
}
function pdSgBolt(from, to, o) {
  const S = PD.sg, b = S.bolts.find(b => !b.on); if (!b) return; const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], L = Math.hypot(dx, dy, dz) || 1, sp = (o && o.sp) || 15;
  Object.assign(b, { on: true, p: from.slice(), v: [dx / L * sp, dy / L * sp, dz / L * sp], t: 3, far: !!(o && o.far), dur: o && o.dur }); b.m.visible = true; b.m.scale.setScalar(o && o.big ? 2.2 : 1); b.m.position.set(from[0], from[1], from[2]); AU.sfx('whoosh', .25);
}
// what an agent does next: walk towards Leo (or the decoy), keep his distance, Stamp, strike, or Seal a stepping stone
function pdAgThink(a, dt, D, stamped) {
  const S = PD.sg, K = PD_KIND[a.kind];
  let tx = PD.x, tz = PD.z, decoy = false;
  if (S.decoy && Math.hypot(S.decoy.x - a.x, S.decoy.z - a.z) < 16 && Math.hypot(S.decoy.x - a.x, S.decoy.z - a.z) < Math.hypot(PD.x - a.x, PD.z - a.z) * 1.6) { tx = S.decoy.x; tz = S.decoy.z; decoy = true; }
  const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
  a.cd -= dt; a.sealT -= dt; a.wpT -= dt;
  const want = a.far ? 0 : stamped && !decoy ? 0 : a.kind === 'runner' ? 0 : a.kind === 'shield' ? 1.1 : a.kind === 'sealer' ? 7 : 4.6 + (a.strafe > 0 ? .8 : 0);
  let mv = false;
  // a melee strike up close
  if (a.mel > 0) { a.mel -= dt; if (a.mel <= 0) { if (decoy && d < 1.6) { S.decoy.hp -= 2; } else if (!decoy && d < 1.6) pdSgHurt(a.kind === 'shield' ? 14 : 11); a.cd = Math.max(a.cd, 1.2); } a.yaw = pdYaw(dx, dz); return false; }
  if (d < 1.25 && a.cd <= 0 && !a.far) { a.mel = .38; AU.sfx('whoosh', .3); return false; }
  // Sealing a stone: his slate held on it until it's Sealed
  if (a.sealing) {
    const s = a.sealing; a.aim += dt; a.btgt = [s.x, .2, s.z]; a.beam.visible = true; a.yaw = pdYaw(s.x - a.x, s.z - a.z);
    if (a.aim > 1.3) { a.aim = 0; a.beam.visible = false; pdSgSeal(s, a); a.sealing = null; a.sealT = 9; }
    return false;
  }
  if (a.kind === 'sealer' && S.sealOK && a.slate && a.sealT <= 0 && !a.seal) {
    const s = PD_STONES.find(s => !S.sealed.includes(s) && Math.hypot(s.x - PD.x, s.z - PD.z) < 9 && Math.hypot(s.x - a.x, s.z - a.z) < 11 && !PD.sg.ag.some(b => b.sealing === s));
    if (s) { a.sealing = s; a.aim = 0; return false; }
  }
  // a Stamp, thrown: the slate held up (a line of light shows it), then the bolt
  const range = a.far ? 34 : 9;
  if (a.slate && a.kind !== 'runner' && a.kind !== 'shield' && d > 2 && d < range && a.cd <= 0 && (decoy || !stamped)) {
    a.aim += dt; a.yaw = pdYaw(dx, dz); a.btgt = decoy ? [tx, 1.1, tz] : pdLeoP(); a.beam.visible = true; a.beam.material.opacity = .25 + Math.min(1, a.aim / (D.tele + .45)) * .5;
    if (a.aim >= D.tele + .45) { const p = pdWp(a.sl); a.beam.visible = false; a.aim = 0; a.cd = (a.far ? 2.4 : 3) * D.bolt + Math.random() * 1.6; pdSgBolt(p, a.btgt, { far: a.far, sp: a.far ? 19 : 15 }); }
    return false;
  }
  a.aim = 0; a.beam.visible = false;
  if (a.far) { a.yaw = pdYaw(dx, dz); return false; }
  // walking
  let gx = tx, gz = tz;
  if (d > want + .4) {
    if (a.wpT <= 0 || !a.wp) { a.wp = pdSgRoute(a.x, a.z, tx, tz); a.wpT = .45; }
    gx = a.wp[0]; gz = a.wp[1];
  } else if (want > 2) { // keeping his distance, stepping sideways
    gx = a.x - dz / (d || 1) * a.strafe * 2; gz = a.z + dx / (d || 1) * a.strafe * 2; if (!pdOkBase(gx, gz) || Math.random() < dt * .3) { a.strafe *= -1; gx = a.x; gz = a.z; }
  } else { gx = a.x; gz = a.z; }
  const ex = gx - a.x, ez = gz - a.z, ed = Math.hypot(ex, ez);
  if (ed > .08) {
    const sp = Math.min(ed, K.spd * (stamped && !decoy ? 1.45 : 1) * D.vs * (d <= want + .4 ? .45 : 1) * dt), nx = a.x + ex / ed * sp, nz = a.z + ez / ed * sp;
    const bar = S.obs.find(o => o.hp > 0 && pdSegD(nx, nz, o) < .45);
    if (bar) { const n = pdSegN(bar, a.x, a.z); a.vault = 1.25; a.vto = [a.x - n[0] * 1.1, a.z - n[1] * 1.1]; }
    else if (pdOkBase(nx, nz) || pdSgCan(a.x, a.z, gx, gz)) { a.x = nx; a.z = nz; mv = true; }
    if (d > want + .4 || want <= 2) a.yaw = pdYaw(ex, ez); else a.yaw = pdYaw(dx, dz);
  } else a.yaw = pdYaw(dx, dz);
  return mv;
}

/* Wukong in the fight: by Leo, and now and then he flies at the nearest agent with his staff */
function pdSgWukong(dt, busy) {
  const S = PD.sg, M = PD.ml, W = M.wk; if (S.noWk || busy) return;
  const fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw);
  S.wkT -= dt;
  if (S.wk.mode === 'strike') {
    const a = S.wk.a;
    if (!a.on || a.st !== 'go') { S.wk.mode = 'follow'; }
    else { W.tgt = [a.x, a.z]; W.sp = 11; if (Math.hypot(W.x - a.x, W.z - a.z) < 1.1) { a.hp -= 28; a.stag = 1; a.shUp = false; const d = Math.hypot(a.x - PD.x, a.z - PD.z) || 1; a.kv = [(a.x - PD.x) / d * 3.5, (a.z - PD.z) / d * 3.5]; AU.sfx('hit'); if (a.hp <= 0) pdAgDown(a); S.wk.mode = 'follow'; S.wkT = pdDiffK() === 'story' ? 2.6 : pdDiffK() === 'brutal' ? 4 : 3.2; } }
  }
  if (S.wk.mode === 'boss') {
    const B = S.boss; if (!B || B.out) S.wk.mode = 'follow';
    else { W.tgt = [B.x + Math.sin(G.time) * 1.2, B.z + Math.cos(G.time) * 1.2]; W.sp = 10; if (Math.hypot(W.x - B.x, W.z - B.z) < 1.8) { pdVanceDmgAny(16); AU.sfx('hit'); pdPuff(W.x, 1.4, W.z); S.wk.mode = 'follow'; } }
  }
  if (S.wk.mode === 'follow') {
    const tx = PD.x - fz * 1.7 - fx * .4, tz = PD.z + fx * 1.7 - fz * .4;
    if (Math.hypot(W.x - tx, W.z - tz) > 1.4) { W.tgt = [tx, tz]; W.sp = 7; } W.face = null;
    if (S.wkT <= 0 && S.boss && !S.boss.out && !S.boss.dead) { S.wk.mode = 'boss'; S.wkT = 4.4; }
    else if (S.wkT <= 0 && !S.boss) {
      let best = null, bd = 8; for (const a of pdSgLive()) { if (a.st !== 'go' || a.far) continue; const d = Math.hypot(a.x - PD.x, a.z - PD.z); if (d < bd) { bd = d; best = a; } }
      if (best) { S.wk.mode = 'strike'; S.wk.a = best; } else S.wkT = .5;
    }
  }
  // the staff's sweep
  if (S.sweep) {
    const w = S.sweep; w.t -= dt;
    if (w.t < .5) for (const a of pdSgLive()) { if (w.hit.has(a) || a.st === 'in') continue; if (pdSegD(a.x, a.z, w) < 1.2) { w.hit.add(a); a.hp -= 45; a.stag = 1.4; a.shUp = false; const ux = w.bx - w.ax, uz = w.bz - w.az, L = Math.hypot(ux, uz); a.kv = [ux / L * 7.5, uz / L * 7.5]; AU.sfx('hit'); if (a.hp <= 0) pdAgDown(a); } }
    if (S.boss && !w.boss && w.t < .5 && pdSegD(S.boss.x, S.boss.z, w) < 1.6) { w.boss = 1; pdVanceDmgAny(40); }
    const k = w.t > .65 ? (RM ? 1 : (.9 - w.t) / .25) : w.t < .25 ? Math.max(0, w.t / .25) : 1;
    pdSgStaffSet(S.stf, w.sx, 1.0 + pdMlGround(w.sx, w.sz), w.sz, w.bx, 1.0, w.bz, Math.max(.05, k));
    if (w.t <= 0) { S.sweep = null; if (!S.br.length) S.stf.visible = false; if (W.hand) W.hand.visible = true; }
  }
}
function pdSgVox(dt, busy) {
  const S = PD.sg, F = PD.ruf; if (S.noVox || busy || !F) return;
  const fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw), V = S.vox;
  V.t -= dt; S.kitCd -= dt; S.ammoCd -= dt;
  // ducking out of sight when an agent comes close (he never gets hit)
  let thr = null, td = 4; for (const a of pdSgLive()) { const d = Math.hypot(a.x - F.x, a.z - F.z); if (d < td && a.st === 'go') { td = d; thr = a; } }
  if (S.boss && !S.boss.out && Math.hypot(S.boss.x - F.x, S.boss.z - F.z) < 5) thr = S.boss;
  if (thr) { F.crW = 1; const dx = F.x - thr.x, dz = F.z - thr.z, d = Math.hypot(dx, dz) || 1, tx = F.x + dx / d * 2.5, tz = F.z + dz / d * 2.5; if (pdOkMl(tx, tz)) F.tgt = [tx, tz]; V.job = null; }
  else {
    F.crW = 0;
    // rebuilding a barricade nobody's near
    const b = S.obs.find(b => b.hp < b.max && !pdSgLive().some(a => Math.hypot(a.x - (b.ax + b.bx) / 2, a.z - (b.az + b.bz) / 2) < 5));
    if (b) { const n = pdSegN(b, PD.x, PD.z), mx = (b.ax + b.bx) / 2 + n[0] * .8, mz = (b.az + b.bz) / 2 + n[1] * .8; if (Math.hypot(F.x - mx, F.z - mz) > .4) F.tgt = [mx, mz]; else { b.reb = (b.reb || 0) + dt; pdRufAct('grab', .3); if (b.reb > 1.6) { b.hp = b.max; b.reb = 0; pdSgBarLook(b); AU.sfx('door', .4); } } }
    else {
      const tx = PD.x - fx * 2.6 + fz * 1.2, tz = PD.z - fz * 2.6 - fx * 1.2;
      if (Math.hypot(F.x - PD.x, F.z - PD.z) > 3.4) F.tgt = pdOkMl(tx, tz) ? [tx, tz] : [PD.x - fx * 1.4, PD.z - fz * 1.4];
      if (Math.hypot(F.x - PD.x, F.z - PD.z) > 16) { F.x = PD.x - fx * 1.5; F.z = PD.z - fz * 1.5; F.tgt = null; }
    }
  }
  F.face = null;
  // blocks at agents (a stagger, never more)
  if (V.t <= 0 && !thr) {
    let best = null, bd = 12; for (const a of pdSgLive()) { if (a.st !== 'go' || a.far) continue; const d = Math.hypot(a.x - F.x, a.z - F.z); if (d < bd) { bd = d; best = a; } }
    if (S.boss && !S.boss.out && Math.hypot(S.boss.x - F.x, S.boss.z - F.z) < 12) best = best || S.boss;
    if (best) { pdSgThrow('block', [best.x, best.gy != null ? best.gy : 0, best.z], best); V.t = pdDiffK() === 'story' ? 3.4 : 4.6; } else V.t = .6;
  }
  // patch kits and ammo
  if (S.hp < S.hpMax * .5 && S.kits > 0 && S.kitCd <= 0) { S.kits--; S.kitCd = 9; pdSgThrow('kit', pdSgNearLeo()); pdBark(pdPick1(['Patch kit. Catch', 'Kit. By your feet', 'Here. Patch yourself up']), 2.4); }
  const id = S.have[S.gun], A = S.g[id], W = PD_GUN[id];
  if (A.mag + A.res < W.cap * 1.5 && S.ammoCd <= 0) { S.ammoCd = 8; pdSgThrow('ammo', pdSgNearLeo()); pdBark(pdPick1(['Ammo', 'More rounds. Left of you', 'Ammo box, catch']), 2.2); }
}
function pdSgNearLeo() {
  const fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw);
  for (const [f, s] of [[1.3, .6], [.9, -.8], [-.8, .9], [0, 1], [0, -1], [.5, 0]]) { const x = PD.x + fx * f - fz * s, z = PD.z + fz * f + fx * s; if (pdOkMl(x, z)) return [x, pdMlGround(x, z), z]; }
  return [PD.x, PD.gy || 0, PD.z];
}
// something Vox throws: a block (at an agent, or at Vance), a patch kit or an ammo box
function pdSgThrow(k, to, a) {
  const S = PD.sg, F = PD.ruf, T = R3.T3;
  const o = k === 'block' ? S.bl.find(b => !b.on) : S.pk.find(p => !p.on && p.kit === (k === 'kit')); if (!o) return;
  o.on = true; o.m.visible = true; o.k = k; o.a = a; o.p0 = [F.x, (F.gy || 0) + 1.3, F.z]; o.p1 = [to[0], to[1] + (k === 'block' ? 1.1 : .12), to[2]]; o.t = 0; o.d = k === 'block' ? .55 : .7; o.land = false;
  pdRufAct('grab', .4); AU.sfx('whoosh', .3);
}
function pdSgFx(dt) {
  const S = PD.sg, M = PD.ml, W = M.wk;
  for (const t of S.tr) if (t.m.visible) { t.t -= dt; t.m.material.opacity = Math.max(0, t.t / .07) * .8; if (t.t <= 0) t.m.visible = false; }
  for (const s of S.sh) if (s.m.visible) { s.t -= dt; s.v[1] -= 9 * dt; s.m.position.x += s.v[0] * dt; s.m.position.y += s.v[1] * dt; s.m.position.z += s.v[2] * dt; s.m.rotation.x += dt * 9; s.m.rotation.y += dt * 7; if (s.t <= 0) s.m.visible = false; }
  for (const s of S.seam) { if (s.close != null) { s.close -= dt; if (s.close <= 0) { s.to = 0; s.close = null; } } pdSeamStep(s, dt); }
  // what's in the air, and what's on the ground
  for (const o of [...S.bl, ...S.pk]) {
    if (!o.on) continue;
    if (!o.land) {
      o.t += dt; const k = Math.min(1, o.t / o.d); o.m.position.set(o.p0[0] + (o.p1[0] - o.p0[0]) * k, o.p0[1] + (o.p1[1] - o.p0[1]) * k + Math.sin(k * Math.PI) * 1.4, o.p0[2] + (o.p1[2] - o.p0[2]) * k); o.m.rotation.x += dt * 6; o.m.rotation.z += dt * 4;
      if (k >= 1) {
        o.land = true; o.t = 0; o.m.rotation.set(0, Math.random() * 3, 0);
        if (o.k === 'block') { const a = o.a; AU.sfx('hit', .5); if (a === S.boss) pdVanceBlock(); else if (a && a.on && Math.hypot(a.x - o.p1[0], a.z - o.p1[2]) < 1.6) { a.stag = Math.max(a.stag, 1.1); a.shUp = false; a.aim = 0; a.beam.visible = false; a.sealing = null; } }
      }
    } else {
      o.t += dt;
      if (o.k === 'block') { o.m.position.y -= dt * 3; if (o.t > .5) { o.on = false; o.m.visible = false; } continue; }
      o.m.rotation.y += dt * 1.5;
      if (Math.hypot(PD.x - o.m.position.x, PD.z - o.m.position.z) < 1.25 && PD.free) {
        o.on = false; o.m.visible = false; AU.sfx('pick');
        if (o.k === 'kit') { S.hp = Math.min(S.hpMax, S.hp + 40); toast('+40 health', 1.4); }
        else { for (const id of PD_GUNS) { const A = S.g[id]; A.res = Math.min(PD_GUN[id].max, A.res + PD_GUN[id].cap * 2); } toast('Ammo', 1.2); }
      }
      if (o.t > 30) { o.on = false; o.m.visible = false; }
    }
  }
  for (const c of S.crates) if (c.g.visible) { c.cd -= dt; if (c.cd <= 0 && Math.hypot(PD.x - c.x, PD.z - c.z) < 1.5 && PD.free) { c.cd = 10; for (const id of PD_GUNS) S.g[id].res = PD_GUN[id].max; AU.sfx('reload'); toast('Ammo from the crate', 1.4); } }
  // the staff across a Sealed gap
  if (S.br.length) {
    const b = S.br[0], on = pdOnPlat(PD.x, PD.z, b); if (!on || b.t > 0) b.t -= dt; S.brT = Math.min(1, S.brT + dt / (RM ? .01 : .8));
    const k = b.t < 0 ? Math.max(0, 1 + b.t / .6) : S.brT, s = S.brSeg; pdSgStaffSet(S.stf, s[0], s[1], s[2], s[3], s[4], s[5], k);
    if (b.t < -.6) { S.br = []; S.stf.visible = false; } else if (b.t < 0 && on) b.t = .01;
  }
  // the clones
  for (let i = S.cl.length - 1; i >= 0; i--) {
    const c = S.cl[i]; c.t -= dt; c.cd -= dt;
    if (c.t <= 0) { pdPuff(c.x, 1, c.z); S.root.remove(c.o); S.cl.splice(i, 1); continue; }
    if (!c.tgt || (c.tgt !== S.boss && (!c.tgt.on || c.tgt.st !== 'go'))) { c.tgt = null; let bd = 1e9; for (const a of pdSgLive()) { if (a.st !== 'go' || a.far) continue; const d = Math.hypot(a.x - c.x, a.z - c.z); if (d < bd) { bd = d; c.tgt = a; } } if (!c.tgt && S.boss && !S.boss.out) c.tgt = S.boss; }
    const t = c.tgt; let tx = PD.x + Math.sin(c.p) * 2, tz = PD.z + Math.cos(c.p) * 2;
    if (t) { tx = t.x; tz = t.z; }
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
    if (d > 1) { const s = Math.min(d - .9, 6.5 * dt); c.x += dx / d * s; c.z += dz / d * s; }
    else if (t && c.cd <= 0) { c.cd = 1.1; AU.sfx('hit', .45); if (t === S.boss) pdVanceDmgAny(10); else { t.hp -= 22; t.stag = Math.max(t.stag, .6); t.shUp = false; if (t.hp <= 0) pdAgDown(t); } }
    c.o.position.set(c.x, pdMlGround(c.x, c.z) + .2 + (RM ? 0 : Math.sin(G.time * 2.4 + c.p) * .14), c.z); c.o.rotation.y = Math.atan2(dx, dz);
  }
  if (S.decoy) { const D = S.decoy; D.t -= dt; if (D.t <= 0 || D.hp <= 0) { pdPuff(D.x, 1, D.z); M.decoy.o.visible = false; S.decoy = null; } }
  if (S.eyesT > 0) { S.eyesT -= dt; if (S.eyesT <= 0) { pdWkEyes(false); for (const g of S.eyeM) g.visible = false; } else for (const g of S.eyeM) if (g.visible) g.children[0].rotation.z += RM ? 0 : dt; }
  S.stampImm -= dt; S.hitT -= dt;
}

/* dusk into night: the exported lights dimmed, the fog and the sky darkened step by step, and the lanterns */
function pdSgNight(k, snap) { const S = PD.sg; S.nightTo = k; if (snap || RM) S.night = k; }
function pdSgNightStep(dt) {
  const S = PD.sg, M = PD.ml, root = S.root; if (S.night == null) S.night = 0; if (S.nightTo == null) S.nightTo = 0;
  S.night += (S.nightTo - S.night) * Math.min(1, dt * .35); const k = S.night;
  if (!S.sun) S.sun = new R3.T3.Color(1, .72, .52);
  for (const [l, b, c] of S.L) { l.intensity = b * (1 - .72 * k); l.color.copy(c); if (S.warm) l.color.lerp(S.sun, .55); }
  for (const [l, b] of S.vmL) l.intensity = b * (1 - .45 * k);
  const T = R3.T3; if (!S.cc) S.cc = { dusk: new T.Color(0xD99A8E), warm: new T.Color(0xF0A27E), night: new T.Color(0x161C38), sD: new T.Color(1, .76, .66), sW: new T.Color(1, .66, .5), sN: new T.Color(.2, .24, .44), w: new T.Color(1, 1, 1) };
  const C = S.cc, mix = (c0, d, n, out) => { if (k < .4) out.copy(c0).lerp(d, k / .4); else out.copy(d).lerp(n, (k - .4) / .6); return out; };
  if (root.fog && S.fog0) { mix(S.fog0, S.warm ? C.warm : C.dusk, C.night, root.fog.color); root.fog.near = S.fogN[0] * (1 - .25 * k); root.fog.far = S.fogN[1] * (1 - .2 * k); }
  if (M.sky && S.sky0) mix(S.sky0, S.warm ? C.sW : C.sD, C.sN, M.sky.material.color);
  for (const l of S.lan) l.l.intensity = l.g.visible ? 1.6 + 3.2 * k : 0;
}
function pdSgLantern(i, x, z) { const L = PD.sg.lan[i]; L.g.visible = true; L.g.position.set(x, pdMlGround(x, z), z); L.l.position.set(x, pdMlGround(x, z) + 2.1, z); }

/* the barricades, turned across the road: Vox's blocks in three rows between two poles, with a red cloth */
function pdSgBar(x, z, ang, w) {
  const S = PD.sg, M = PD.ml, T = R3.T3, g = new T.Group(); w = w || 2.4;
  g.position.set(x, pdMlGround(x, z), z); g.rotation.y = -ang; S.root.add(g);
  const blocks = [], n0 = Math.round(w / .44);
  for (let r = 0; r < 3; r++) { const n = n0 - r - (r > 1 ? 1 : 0); for (let i = 0; i < n; i++) { const b = new T.Mesh(M.blockG, M.blockM[(i + r) % 4]); b.position.set(0, .21 + r * .42, -(n - 1) * .22 + i * .44); b.rotation.y = ((i + r) % 3 - 1) * .05; g.add(b); blocks.push(b); } }
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(.06, .07, 1.7, 8), M.woodM); p.position.set(0, .85, s * (w / 2 + .1)); g.add(p); }
  const cl = new T.Mesh(new T.PlaneGeometry(w + .2, .16), M.clothM); cl.position.set(0, 1.36, 0); cl.rotation.y = Math.PI / 2; g.add(cl);
  const c = Math.cos(ang), s = Math.sin(ang), hw = w / 2;
  // ang is the road's direction at that point; the barricade runs across it (from the inside edge to the outside)
  const b = { g, blocks, ax: x - c * hw, az: z - s * hw, bx: x + c * hw, bz: z + s * hw, hp: 100, max: 100, w: .5 };
  g.rotation.y = Math.atan2(-s, c) + Math.PI / 2; S.obs.push(b); return b;
}
function pdSgBarLook(b) { const n = b.blocks.length, keep = Math.ceil(n * Math.max(0, b.hp) / b.max); b.blocks.forEach((m, i) => { m.visible = i < keep; }); }
function pdSgBarHit(b, d) { b.hp = Math.max(0, b.hp - d); pdSgBarLook(b); const mx = (b.ax + b.bx) / 2, mz = (b.az + b.bz) / 2; pdSgShard(mx, 1, mz, 6, 0xC9BFAC); AU.sfx('crash', .6); }

/* the guns in his hands */
function pdSgVMStep(dt) {
  const S = PD.sg, V = S.vm, G2 = V.G, show = S.on && PD.free && !PD.lock && !G.scene && !G.failed;
  S.vmOn = show;
  const cur = S.mode === 'fist' ? 'fists' : S.have[S.gun];
  for (const k of ['pistol', 'shotgun', 'rifle', 'fists']) G2[k].visible = show && k === cur;
  if (!show) return;
  const g = G2[cur], ads = S.ads, mov = Math.hypot(IN.mx, IN.my) > .1;
  V.kick += (0 - V.kick) * Math.min(1, dt * 14);
  const rl = S.rl > 0 ? Math.sin(Math.min(1, 1 - S.rl / PD_GUN[S.have[S.gun]].rl) * Math.PI) : 0, sw = S.swapT > 0 ? Math.sin(S.swapT / .38 * Math.PI) : 0;
  const spr = S.sprint ? 1 : 0; V.sw += (spr - V.sw) * Math.min(1, dt * 8);
  const bob = RM ? 0 : (mov ? 1 : .2) * (1 - ads * .8), bx = Math.sin((S.bob || 0)) * .012 * bob, by = Math.abs(Math.cos((S.bob || 0))) * .012 * bob;
  if (cur === 'fists') {
    const F = S.fist || {}, gd = F.block ? 1 : 0; V.guard += (gd - V.guard) * Math.min(1, dt * 14);
    V.punch[0] = Math.max(0, V.punch[0] - dt * 4); V.punch[1] = Math.max(0, V.punch[1] - dt * 3);
    const wl = F.wind > 0 ? Math.min(1, F.wind / .3) : 0;
    G2.fl.position.set(-.17 + V.guard * .08, -.17 + V.guard * .09 + by, -.36 - Math.sin(V.punch[0] * Math.PI) * .22 + V.guard * .06); G2.fl.rotation.set(V.guard * .5, 0, V.guard * -.3);
    G2.fr.position.set(.17 - V.guard * .08 + wl * .06, -.17 + V.guard * .09 + by + wl * .04, -.36 - Math.sin(V.punch[1] * Math.PI) * .28 + V.guard * .06 + wl * .1); G2.fr.rotation.set(V.guard * .5, 0, V.guard * .3);
    g.position.set(bx, 0, 0); return;
  }
  const W = PD_GUN[cur], hip = [.22, -.22, -.5], aim = cur === 'pistol' ? [0, -.105, -.3] : [0, -.095, -.36];
  const L = (i) => hip[i] + (aim[i] - hip[i]) * ads;
  g.position.set(L(0) + bx + V.sw * -.06, L(1) + by - rl * .12 - sw * .25 - V.sw * .06, L(2) + V.kick * .05);
  g.rotation.set(V.kick * .14 * (W.pel > 1 ? 1.6 : 1) - rl * .5 + V.sw * -.25, V.sw * .5, rl * .6);
  const fl = V.fl; V.flash = (V.flash || 0) - dt;
  if (V.flash > 0) { const p = g.userData.mz.clone(); g.localToWorld(p); fl.position.copy(p); fl.material.opacity = 1; fl.rotation.z = Math.random() * 3; fl.scale.setScalar(W.pel > 1 ? 1.6 : 1); } else fl.material.opacity = 0;
}
// drawn after the world, on top of it
function pdSgDrawVM(r) {
  const S = PD.sg; if (!S || !S.on || !S.vmOn) return;
  S.vc.aspect = V.W / V.H; S.vc.fov = (V.H > V.W ? 70 : 55) - 8 * S.ads; S.vc.updateProjectionMatrix(); r.clearDepth(); r.render(S.vs, S.vc);
}
function pdSgHud() {
  const S = PD.sg, D = pdDiff(); if (!S || !S.on) return;
  const show = PD.free && !G.scene; $('sgHud').classList.toggle('hide', !show); $('sgTb').classList.toggle('hide', !show || !IN.touch);
  if (!show) { $('sgLow').style.opacity = 0; return; }
  const hp = Math.max(0, S.hp / S.hpMax); $('sgHpF').style.width = (hp * 100).toFixed(1) + '%'; $('sgHp').classList.toggle('low', hp < .3);
  setText('sgKits', S.fist ? 'Bare hands' : S.noVox ? 'Vox is cut off' : 'Vox’s kits: ' + S.kits);
  $('sgLow').style.opacity = hp < .3 ? (.55 + (.3 - hp) * 1.5).toFixed(2) : 0;
  if (S.mode === 'gun') { const id = S.have[S.gun], A = S.g[id]; $('sgAmV').innerHTML = (S.rl > 0 ? '··' : A.mag) + ' <small>/ ' + A.res + '</small>'; setText('sgAmW', PD_GUN[id].name + (S.rl > 0 ? ' · reloading' : '')); }
  else { $('sgAmV').innerHTML = ''; setText('sgAmW', 'Fists'); }
  $('sgAm').classList.toggle('hide', S.mode !== 'gun');
  $('sgPw').classList.toggle('hide', S.mode !== 'gun' || S.noWk);
  document.querySelectorAll('#sgPw .sgp').forEach((b, i) => { const lk = i >= S.pwN, p = S.pw[i]; b.classList.toggle('hide', lk); b.classList.toggle('off', p.cd > 0); b.classList.toggle('rdy', p.cd <= 0); b.querySelector('i').style.height = (p.cd / PD_PW[i].cd * 100).toFixed(0) + '%'; });
  const x = $('sgX'); x.classList.toggle('hit', S.hitT > 0); x.classList.toggle('ads', S.ads > .5); x.classList.toggle('hide', S.mode !== 'gun');
  $('sgStamp').classList.toggle('hide', !(PD.stampT > 0)); if (PD.stampT > 0) setText('sgStamp', 'Stamped · ' + PD.stampT.toFixed(1));
  const B = S.boss; $('sgBoss').classList.toggle('hide', !B);
  if (B) { const v = pdVanceBar(); $('sgBossF').style.width = (v.k * 100).toFixed(1) + '%'; setText('sgBossN', v.name); setText('sgBossS', v.sub); }
  // the phone's buttons: guns, or fists
  if (IN.touch) {
    const f = S.mode === 'fist', lab = { fire: f ? 'Punch' : 'Fire', aim: f ? 'Heavy' : 'Aim', reload: f ? 'Block' : 'Reload', swap: f ? 'Grab' : 'Swap', roll: f ? 'Dodge' : 'Roll' };
    document.querySelectorAll('#sgTb button').forEach(b => { const k = b.dataset.sg; if (lab[k]) b.firstChild.textContent = lab[k]; b.classList.toggle('hide', f && (k === 'shove' || k === 'slide' || k === 'use')); if (k === 'aim') b.classList.toggle('lit', !f && S.adsT); if (k === 'use') { const pr = pdPrompt(); b.classList.toggle('lit', !!pr); b.firstChild.textContent = pr ? pr.label.split(' ')[0] : 'Use'; } });
  }
}

/* ---------- Assessor Vance, and the Assessor frame ---------- */
/* The frame is original: charcoal plates over his suit, grey joints, brass trim, white light in the seams, and the heavy
   slate built into the right forearm. Two layers of plating, four glowing joints (knees and elbows) and the slate. */
function pdVanceBuild(ph) {
  const S = PD.sg, T = R3.T3, root = S.root;
  if (S.vb) { root.remove(S.vb.g); for (const d of S.vb.deb) root.remove(d.m); }
  const g = new T.Group(); root.add(g);
  const mat = (c, o) => pdMat('MeshStandardMaterial', Object.assign({ color: c, roughness: .5, metalness: .4 }, o || {}));
  const charcoal = mat(0x2a2c31, { roughness: .45, metalness: .55 }), inner = mat(0x5a5d64, { roughness: .6 }), suit = mat(0x25272b, { roughness: .8, metalness: 0 });
  const grey = mat(0x8a8d93, { metalness: .6, roughness: .35 }), brass = mat(0xb8913a, { metalness: .8, roughness: .3 });
  const glow = pdMat('MeshBasicMaterial', { color: 0xf4f8ff }), dead = mat(0x3a3c40, { roughness: .9 }), slateM = pdMat('MeshBasicMaterial', { color: 0xd8ecff });
  const box = (w, h, d, m, x, y, z, p) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); p.add(b); return b; };
  const grp = (x, y, z, p) => { const q = new T.Group(); q.position.set(x, y, z); p.add(q); return q; };
  const B = S.vb = { g, deb: [], plates: [], joints: [], parts: {}, glow, dead };
  // the body
  const hips = grp(0, 1.15, 0, g), torso = grp(0, 0, 0, hips);
  box(.6, .9, .98, suit, 0, .55, 0, torso); box(.66, .14, 1.02, grey, 0, .05, 0, torso);
  for (const z of [-.5, .5]) box(.5, .02, .015, glow, 0, .55, z * 1.01, torso);
  box(.62, .015, 1.0, glow, 0, .14, 0, torso);
  // his head, inside an open cage of brass and glass (the visor stops a shot)
  const ve = pdPerson(LOOK.vance, 1.86, torso); pdRegDress(ve, true); ve.o.position.set(0, -.62, 0); ve.o.rotation.y = 0;
  for (const a of ve.arms) a.a.visible = false; for (const l of ve.legs) l.visible = false;
  for (const z of [-.2, .2]) box(.04, .5, .04, brass, .17, 1.18, z, torso);
  box(.04, .04, .44, brass, .17, 1.42, 0, torso);
  const visor = new T.Mesh(new T.PlaneGeometry(.42, .36), pdMat('MeshBasicMaterial', { color: 0xd8ecff, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide })); visor.position.set(.19, 1.2, 0); visor.rotation.y = Math.PI / 2; torso.add(visor);
  B.ve = ve; B.head = visor;
  // plates: an outer layer (charcoal, with brass trim) over an inner one (grey)
  const plate = (name, p, w, h, d, x, y, z, r) => {
    const mi = box(w * .9, h * .9, d * .9, inner, x, y, z, p), mo = box(w, h, d, charcoal, x, y, z, p);
    box(w * 1.02, .03, d * 1.02, brass, 0, h / 2 - .015, 0, mo);
    const P = { name, mo, mi, r, l: ph >= 3 ? 2 : 1, hp1: 55, hp2: 70 }; if (P.l === 2) mo.visible = false; B.plates.push(P); return P;
  };
  plate('chest', torso, .1, .72, .84, .33, .58, 0, .42); plate('back', torso, .1, .72, .84, -.33, .58, 0, .42);
  // arms, from the shoulders; the elbow is a joint
  B.arm = [-1, 1].map(s => {
    const sh = grp(0, .88, s * .64, torso); box(.3, .6, .3, suit, 0, -.3, 0, sh);
    plate(s < 0 ? 'left shoulder' : 'right shoulder', sh, .42, .22, .42, 0, .02, 0, .3);
    const el = grp(0, -.64, 0, sh), j = new T.Mesh(new T.SphereGeometry(.13, 16, 12), glow); el.add(j);
    box(.32, .6, .32, grey, 0, -.32, 0, el); box(.3, .22, .3, charcoal, 0, -.7, 0, el);
    let sl = null; if (s > 0) { sl = box(.38, .52, .09, slateM, 0, -.34, .21, el); box(.4, .54, .02, brass, 0, -.34, .17, el); }
    B.joints.push({ m: j, hp: 60, name: s < 0 ? 'left elbow' : 'right elbow' }); return { sh, el, sl };
  });
  B.legs = [-1, 1].map(s => {
    const hp = grp(0, 0, s * .3, hips); box(.34, .6, .34, suit, 0, -.3, 0, hp);
    plate(s < 0 ? 'left thigh' : 'right thigh', hp, .42, .42, .42, 0, -.25, 0, .3);
    const kn = grp(0, -.62, 0, hp), j = new T.Mesh(new T.SphereGeometry(.13, 16, 12), glow); kn.add(j);
    box(.34, .5, .34, grey, 0, -.27, 0, kn); box(.52, .12, .32, charcoal, .08, -.53, 0, kn);
    B.joints.push({ m: j, hp: 60, name: s < 0 ? 'left knee' : 'right knee' }); return { hp, kn };
  });
  B.slate = { m: B.arm[1].sl, hp: 120 };
  B.hips = hips; B.torso = torso;
  // where the slam lands, and the Stamp wave: rings on the ground
  const rm = () => { const m = new T.Mesh(new T.RingGeometry(.9, 1, 64), pdMat('MeshBasicMaterial', { color: 0xf4f8ff, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); m.rotation.x = -Math.PI / 2; m.visible = false; root.add(m); B.deb.push({ m, keep: 1 }); return m; };
  B.slamR = rm(); B.waveR = rm(); B.audR = rm();
  return B;
}
function pdVanceStart(ph, x, z) {
  const S = PD.sg, B = pdVanceBuild(ph);
  S.boss = { ph, x, z, yaw: pdYaw(PD.x - x, PD.z - z), st: 'walk', t: 0, cd: { slam: 2, thr: 3, wave: 6, leap: 9, seal: 6 }, frz: 0, out: false, immune: ph >= 3, y: 0, walk: 0, vy: 0, wave: null, aud: null, dead: false };
  B.g.position.set(x, pdMlGround(x, z), z);
}
// what a shot hits on the frame
function pdVanceRay(r) {
  const S = PD.sg, B = S.vb, V = S.boss; if (!V || V.out || V.dead) return null;
  let best = null; const tst = (p, rad, o) => { const t = pdRaySph(r, p, rad); if (t > 0 && (!best || t < best.t)) best = Object.assign({ t, boss: 1 }, o); };
  for (const P of B.plates) if (P.l > 0) tst(pdWp(P.l === 1 ? P.mo : P.mi), P.r, { plate: P });
  for (const j of B.joints) if (j.hp > 0) tst(pdWp(j.m), .17, { joint: j });
  if (B.slate.hp > 0) tst(pdWp(B.slate.m), .27, { slate: 1 });
  tst(pdWp(B.head), .24, { visor: 1 });
  const gp = [V.x, (V.y || 0) + pdMlGround(V.x, V.z) + 1.7, V.z]; tst(gp, .5, { core: 1 });
  return best;
}
function pdVanceHit(h, dmg, W, r) {
  const S = PD.sg, V = S.boss, B = S.vb, p = [r.o[0] + r.d[0] * h.t, r.o[1] + r.d[1] * h.t, r.o[2] + r.d[2] * h.t];
  const ric = () => { AU.sfx('ric', .5); pdSgShard(p[0], p[1], p[2], 2, 0xb8913a); };
  if (V.frz > 0) dmg *= 1.4;
  if (h.plate) {
    const P = h.plate;
    if (P.l === 1) { P.hp1 -= dmg; pdSgShard(p[0], p[1], p[2], 2, 0x2a2c31); AU.sfx('hit', .4); if (P.hp1 <= 0) pdVancePlateOff(P); }
    else if (P.l === 2 && V.ph >= 3) { P.hp2 -= dmg; pdSgShard(p[0], p[1], p[2], 2, 0x5a5d64); AU.sfx('hit', .4); if (P.hp2 <= 0) pdVancePlateOff(P); }
    else ric();
  } else if (h.joint) {
    if (V.ph < 3) return ric();
    h.joint.hp -= dmg; pdSgShard(p[0], p[1], p[2], 3, 0xf4f8ff);
    if (h.joint.hp <= 0) { h.joint.m.material = B.dead; AU.sfx('crash', .6); pdBark(pdPick1(['That’s a joint gone. He’s slower', 'One less joint. Keep going']), 2.2); }
  } else if (h.slate) {
    if (V.ph < 3 || B.joints.some(j => j.hp > 0)) { ric(); if (!S.slTold) { S.slTold = 1; toast('The slate’s locked while his joints still glow', 2.4); } return; }
    B.slate.hp -= dmg; pdSgShard(p[0], p[1], p[2], 3, 0xd8ecff); AU.sfx('hit', .6);
    if (B.slate.hp <= 0) { V.dead = true; pdSgShard(p[0], p[1], p[2], 14, 0xd8ecff); AU.sfx('crash'); }
  } else ric();
}
// a hit from Wukong, a clone or the staff: the nearest plate still on (this layer)
function pdVanceDmgAny(d) {
  const S = PD.sg, V = S.boss; if (!V || V.out || V.dead) return;
  const P = S.vb.plates.find(P => P.l === 1) || (V.ph >= 3 && S.vb.plates.find(P => P.l === 2)); if (!P) return;
  if (P.l === 1) { P.hp1 -= d; if (P.hp1 <= 0) pdVancePlateOff(P); } else { P.hp2 -= d; if (P.hp2 <= 0) pdVancePlateOff(P); }
}
function pdVanceBlock() { const V = PD.sg.boss; if (V && V.st === 'walk') { V.t = 0; V.st = 'walk'; V.stg = .5; } }
function pdVancePlateOff(P) {
  const S = PD.sg, B = S.vb, T = R3.T3, m = P.l === 1 ? P.mo : P.mi, p = pdWp(m);
  const q = m.clone(); q.position.set(p[0], p[1], p[2]); q.quaternion.copy(m.getWorldQuaternion(new T.Quaternion())); S.root.add(q); m.visible = false;
  B.deb.push({ m: q, v: [(Math.random() - .5) * 4, 3, (Math.random() - .5) * 4], t: 2.2 });
  P.l = P.l === 1 ? 2 : 0; AU.sfx('crash', .7); pdSgShard(p[0], p[1], p[2], 6, 0x2a2c31);
  if (P.l === 2) { P.mi.visible = true; }
}
function pdVanceBar() {
  const S = PD.sg, V = S.boss, B = S.vb;
  if (S.fist) { const F = S.fist; return { k: Math.max(0, F.vhp / 100), name: 'Vance', sub: F.kd >= 3 ? 'He’s barely standing' : 'Knockdowns ' + F.kd + ' of 3' }; }
  if (V.ph < 3) { const k = B.plates.reduce((s, P) => s + (P.l === 1 ? Math.max(0, P.hp1) : 0), 0) / (55 * B.plates.length); return { k, name: 'Assessor Vance · the frame', sub: 'Outer plating' }; }
  const tot = B.plates.length * 70 + B.joints.length * 60 + 120, now = B.plates.reduce((s, P) => s + (P.l === 2 ? Math.max(0, P.hp2) : P.l === 1 ? 70 : 0), 0) + B.joints.reduce((s, j) => s + Math.max(0, j.hp), 0) + Math.max(0, B.slate.hp);
  const jl = B.joints.filter(j => j.hp > 0).length;
  return { k: now / tot, name: 'Assessor Vance · the frame', sub: jl ? 'Glowing joints: ' + jl + ' · then the slate' : 'The forearm slate' };
}
// Audit: a move repeated is a move he's already waiting for
function pdVanceAudit(k, dx, dz) {
  const S = PD.sg, V = S && S.boss; if (!V || V.out || V.dead || V.frz > 0 || G.scene) return;
  const L = S.last; let key = k;
  if (k === 'roll') { const rx = PD.x - V.x, rz = PD.z - V.z, d = Math.hypot(rx, rz) || 1, side = (dx * -rz + dz * rx) / d, fwd = (dx * rx + dz * rz) / d; key = 'roll' + (Math.abs(side) > Math.abs(fwd) ? side > 0 ? 'L' : 'R' : fwd > 0 ? 'B' : 'F'); }
  L.push(key); if (L.length > 3) L.shift();
  if (L.length === 3 && L[0] === L[1] && L[1] === L[2]) {
    L.length = 0;
    if (k === 'roll') { const ex = PD.x + dx * 2.9, ez = PD.z + dz * 2.9; V.aud = { x: ex, z: ez, t: .5 }; const R = S.vb.audR; R.visible = true; R.position.set(ex, pdMlGround(ex, ez) + .04, ez); R.scale.setScalar(1.1); R.material.opacity = .9; }
    else { V.aud = { x: PD.x, z: PD.z, t: .35, now: 1 }; }
    bark('vance', 'Audit.', 1.6); AU.sfx('stamp', .5);
  }
}
function pdVanceStep(dt, busy) {
  const S = PD.sg, V = S.boss, B = S.vb, D = pdDiff(); if (!V || !B) return;
  for (let i = B.deb.length - 1; i >= 0; i--) { const d = B.deb[i]; if (d.keep) continue; d.t -= dt; d.v[1] -= 10 * dt; d.m.position.x += d.v[0] * dt; d.m.position.y += d.v[1] * dt; d.m.position.z += d.v[2] * dt; d.m.rotation.x += dt * 3; if (d.t <= 0) { S.root.remove(d.m); B.deb.splice(i, 1); } }
  if (V.out) return;
  const gy = pdMlGround(V.x, V.z), dx = PD.x - V.x, dz = PD.z - V.z, d = Math.hypot(dx, dz), jd = B.joints.filter(j => j.hp <= 0).length, slow = (1 - .15 * jd) * D.vs;
  let walk = false, armR = 0, armL = 0, crouch = 0;
  if (!busy && !V.dead) {
    V.t += dt; for (const k in V.cd) V.cd[k] -= dt * (V.ph >= 3 ? 1.15 : 1);
    if (V.stg > 0) V.stg -= dt;
    // Audit's Stamp, where he knew Leo would be
    if (V.aud) { V.aud.t -= dt; if (V.aud.t <= 0) { const a = V.aud; V.aud = null; B.audR.visible = false; if (Math.hypot(PD.x - a.x, PD.z - a.z) < 1.3) { S.stampImm = 0; S.mv = null; pdSgStamp(a.now ? 1.5 : 3); pdSgHurt(6); } } }
    if (V.frz > 0) { V.frz -= dt; }
    else if (V.st === 'walk') {
      V.yaw += angDiff(V.yaw, pdYaw(dx, dz)) * Math.min(1, dt * 4);
      if (d > 3.2) { const sp = 1.7 * slow * dt, nx = V.x + dx / d * sp, nz = V.z + dz / d * sp; if (pdOkBase(nx, nz) || pdSgCan(V.x, V.z, PD.x, PD.z)) { V.x = nx; V.z = nz; walk = true; } }
      const c = V.cd;
      if (V.stg > 0) { /* a block knocked him off his stride */ }
      else if (d < 3.8 && c.slam <= 0) { V.st = 'slam'; V.t = 0; AU.voice(90, .5, 'sawtooth', .05, 60); }
      else if (V.ph >= 3 && c.seal <= 0) { V.st = 'seal'; V.t = 0; }
      else if (c.wave <= 0 && d < 13) { V.st = 'wave'; V.t = 0; }
      else if ((d > 9 && c.leap <= 0) || c.leap < -6) { V.st = 'leap'; V.t = 0; }
      else if (d > 4.5 && d < 24 && c.thr <= 0 && !(PD.stampT > 0)) { V.st = 'thr'; V.t = 0; }
    } else if (V.st === 'slam') {
      const tw = D.tele * 1.3 + .3, k = V.t / tw; armR = armL = k < 1 ? 2.8 * k : 2.8 - Math.min(1, (V.t - tw) / .15) * 3.2; crouch = k < 1 ? k * .15 : .25;
      B.slamR.visible = true; B.slamR.position.set(V.x, gy + .04, V.z); B.slamR.scale.setScalar(3.6 * Math.min(1, k)); B.slamR.material.opacity = .25 + .5 * Math.min(1, k);
      if (V.t >= tw && !V.hit) { V.hit = 1; AU.sfx('crash'); haptic(50); B.slamR.material.opacity = 1; if (d < 3.7 && !(S.mv && (S.mv.k === 'roll' || S.mv.k === 'jump'))) { pdSgHurt(28); PD.x += dx / (d || 1) * 1.2; PD.z += dz / (d || 1) * 1.2; if (!pdOkMl(PD.x, PD.z)) { PD.x -= dx / (d || 1) * 1.2; PD.z -= dz / (d || 1) * 1.2; } } for (const b of S.obs) if (pdSegD(V.x, V.z, b) < 4.2 && b.hp > 0) pdSgBarHit(b, 60); }
      if (V.t >= tw + .6) { V.st = 'walk'; V.hit = 0; V.cd.slam = 4.5; B.slamR.visible = false; }
    } else if (V.st === 'thr') {
      const tw = D.tele * 1.5 + .4; armR = V.t < tw ? -1.2 * Math.min(1, V.t / tw) : 1.6; V.yaw += angDiff(V.yaw, pdYaw(dx, dz)) * Math.min(1, dt * 6);
      B.slate.m.material.color.setHex(V.t < tw && Math.floor(V.t * 10) % 2 ? 0xffffff : 0xd8ecff);
      if (V.t >= tw && !V.hit) { V.hit = 1; pdSgBolt(pdWp(B.slate.m), pdLeoP(), { sp: 13, dur: 3, big: 1 }); }
      if (V.t >= tw + .5) { V.st = 'walk'; V.hit = 0; V.cd.thr = 6; }
    } else if (V.st === 'wave') {
      crouch = V.t < .7 ? V.t / .7 * .3 : .3 - Math.min(.3, (V.t - .7));
      if (V.t >= .7 && !V.wave) { V.wave = { r: .5, hit: false }; AU.sfx('stamp', .7); }
      if (V.t >= 1.4) { V.st = 'walk'; V.cd.wave = 9; }
    } else if (V.st === 'leap') {
      if (!V.lp) { let tx = PD.x - dx / (d || 1) * 2.6, tz = PD.z - dz / (d || 1) * 2.6; if (!pdOkBase(tx, tz)) { tx = PD.x * .8; tz = PD.z * .8; } if (!pdOkBase(tx, tz)) { tx = 0; tz = 0; } V.lp = { x0: V.x, z0: V.z, x1: tx, z1: tz }; }
      const L = V.lp, k = clamp((V.t - .45) / 1.1, 0, 1); crouch = V.t < .45 ? V.t / .45 * .35 : 0;
      V.x = L.x0 + (L.x1 - L.x0) * k; V.z = L.z0 + (L.z1 - L.z0) * k; V.y = Math.sin(k * Math.PI) * 5;
      if (k >= 1 && !V.hit) { V.hit = 1; V.y = 0; AU.sfx('crash'); haptic(60); const ld = Math.hypot(PD.x - V.x, PD.z - V.z); if (ld < 4.2 && !(S.mv && (S.mv.k === 'roll' || S.mv.k === 'jump'))) pdSgHurt(20); B.slamR.visible = true; B.slamR.position.set(V.x, pdMlGround(V.x, V.z) + .04, V.z); B.slamR.scale.setScalar(4.2); B.slamR.material.opacity = .8; }
      if (k >= 1 && V.t > 1.55 + .5) { V.st = 'walk'; V.hit = 0; V.lp = null; V.cd.leap = 11; B.slamR.visible = false; }
    } else if (V.st === 'seal') {
      armR = 1.6; if (V.t > .6 && !V.hit) { V.hit = 1; pdVanceWall(); }
      if (V.t > 1) { V.st = 'walk'; V.hit = 0; V.cd.seal = 11; }
    }
  }
  // the Stamp wave: a ring, rolled or jumped through
  if (V.wave) {
    const w = V.wave; w.r += dt * 6.5; const R = B.waveR; R.visible = true; R.position.set(V.x, gy + .3, V.z); R.scale.setScalar(w.r); R.material.opacity = Math.max(0, .9 - w.r / 16);
    const ld = Math.hypot(PD.x - V.x, PD.z - V.z);
    if (!w.hit && Math.abs(ld - w.r) < .4) { w.hit = true; if (!(S.mv && (S.mv.k === 'roll' || S.mv.k === 'jump'))) { pdSgStamp(1.5); pdSgHurt(8); } }
    if (w.r > 15) { V.wave = null; R.visible = false; }
  }
  if (V.poseR != null) armR = V.poseR;
  // the frame's pose
  B.g.position.set(V.x, gy + (V.y || 0) - crouch, V.z); B.g.rotation.y = V.yaw;
  V.walk += walk ? dt * 5 * slow : 0; const sw = walk && !RM ? Math.sin(V.walk) : 0;
  B.legs[0].hp.rotation.z = sw * .45 + crouch; B.legs[1].hp.rotation.z = -sw * .45 + crouch; B.legs[0].kn.rotation.z = B.legs[1].kn.rotation.z = -crouch * 2;
  B.arm[0].sh.rotation.z = armL || -sw * .3; B.arm[1].sh.rotation.z = armR || sw * .3; B.arm[0].el.rotation.z = B.arm[1].el.rotation.z = .25;
  if (V.dead) { B.arm[0].sh.rotation.z = B.arm[1].sh.rotation.z = -.2; }
  for (const j of B.joints) if (j.hp > 0) j.m.scale.setScalar(RM ? 1 : 1 + Math.sin(G.time * 5) * .08);
}
// a Seal wall across the hub, between Leo and wherever he was heading
function pdVanceWall() {
  const S = PD.sg, w = S.walls.find(w => !w.on) || S.walls[0], V = S.boss;
  const a = Math.atan2(PD.z - V.z, PD.x - V.x) + Math.PI / 2 + (Math.random() - .5) * .6, cx = (PD.x + V.x) / 2, cz = (PD.z + V.z) / 2, L = 7;
  pdSgWallSet(w, cx - Math.cos(a) * L / 2, cz - Math.sin(a) * L / 2, cx + Math.cos(a) * L / 2, cz + Math.sin(a) * L / 2, 8);
  AU.sfx('stamp', .8);
}
function pdSgWallSet(w, ax, az, bx, bz, life) {
  const L = Math.hypot(bx - ax, bz - az); Object.assign(w, { on: true, ax, az, bx, bz, t: life || 1e9 });
  w.m.visible = true; w.m.position.set((ax + bx) / 2, 1.3, (az + bz) / 2); w.m.scale.set(L, 1, 1); w.m.rotation.y = Math.atan2(-(bz - az), bx - ax);
  // Leo pushed out of it, to his own side
  if (pdSegD(PD.x, PD.z, w) < .4) { const n = pdSegN(w, PD.x, PD.z); PD.x += n[0] * .5; PD.z += n[1] * .5; }
}
function pdSgWallStep(dt) { for (const w of PD.sg.walls) if (w.on) { w.t -= dt; w.m.material.opacity = Math.min(1, w.t) * (RM ? 1 : .85 + Math.sin(G.time * 6) * .15); if (w.t <= 0) { w.on = false; w.m.visible = false; } } }

/* ---------- the fist fight ---------- */
// Vance out of the frame, his gloves off. Light punch, heavy punch, block, dodge, grab; he telegraphs his combos and
// punishes mashing. Three knockdowns, then a last heavy punch.
function pdFistStart() {
  const S = PD.sg, T = R3.T3;
  if (!S.ve) {
    const e = S.ve = pdPerson(LOOK.vance, 1.86, S.root); const brass = pdMat('MeshStandardMaterial', { color: 0xb8913a, roughness: .3, metalness: .8 });
    const bd = new T.Mesh(new T.BoxGeometry(.012, .05, .04), brass); bd.position.set(.165, 1.33, -.09); e.body.add(bd);
    const red = pdMat('MeshBasicMaterial', { color: 0x8e1d18 });
    e.brow = new T.Mesh(new T.BoxGeometry(.02, .035, .07), red); e.brow.position.set(.19, 1.68, .05); e.body.add(e.brow);
    e.collar = new T.Mesh(new T.BoxGeometry(.03, .07, .26), red); e.collar.position.set(.15, 1.44, 0); e.body.add(e.collar);
    e.glove = pdMat('MeshStandardMaterial', { color: 0x8a8d93, roughness: .6 }); e.skin = null;
    e.arms.forEach(a => a.hd.traverse(o => { if (o.isMesh && !e.skin) e.skin = o.material; }));
    const tell = new T.Mesh(new T.RingGeometry(.55, .62, 48), pdMat('MeshBasicMaterial', { color: 0xf4f8ff, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); tell.rotation.x = -Math.PI / 2; S.root.add(tell); e.tell = tell;
  }
  const e = S.ve; e.o.visible = true; e.brow.visible = false; e.collar.visible = false;
  e.arms.forEach(a => a.hd.traverse(o => { if (o.isMesh) o.material = e.skin; }));
  S.mode = 'fist'; S.hp = S.hpMax = 100;
  S.fist = { vx: PD.x - Math.sin(PD.yaw) * 2.4, vz: PD.z - Math.cos(PD.yaw) * 2.4, vyaw: 0, st: 'circle', t: 0, vhp: 100, kd: 0, next: 1.4, combo: 0, mash: [], cd: 0, gcd: 0, dodge: 0, wind: 0, block: false, open: 0, sp: 1, side: 1, groggy: false, ko: false, hits: 0 };
}
function pdFistStep(dt, inp) {
  const S = PD.sg, F = S.fist, e = S.ve, D = pdDiff(), V = S.vm; if (!F) return;
  const dx = F.vx - PD.x, dz = F.vz - PD.z, d = Math.hypot(dx, dz);
  // Leo turns towards him, gently (so it plays on a phone)
  const want = Math.atan2(-dx, -dz), diff = angDiff(PD.yaw, want); if (Math.abs(diff) < 1.4 || IN.touch) PD.yaw += diff * Math.min(1, dt * (IN.touch ? 4 : 2.2));
  F.cd -= dt; F.gcd -= dt; F.dodge -= dt; F.block = inp.block && F.dodge <= 0 && F.wind <= 0;
  const facing = Math.abs(angDiff(PD.yaw, want)) < .7, reach = d < 1.85 && facing;
  const land = (dmg, heavy) => {
    if (F.st === 'down' || F.st === 'ko') return;
    if (F.groggy && heavy) { F.st = 'ko'; F.t = 0; AU.sfx('crash'); haptic(80); return; }
    if (F.st === 'block' && !heavy) { AU.sfx('hit', .3); F.vhp -= 1.5; return; }
    if (F.st === 'block' && heavy) { F.st = 'open'; F.t = 0; F.open = .8; }
    const k = F.st === 'open' ? 1.5 : 1; F.vhp -= dmg * k * (F.groggy ? .3 : 1); AU.sfx('hit', heavy ? 1 : .6); haptic(heavy ? 30 : 15); F.hits++;
    if (F.vhp <= 0 && !F.groggy) { F.st = 'down'; F.t = 0; F.kd++; AU.sfx('crash', .7); e.brow.visible = F.kd >= 1; e.collar.visible = F.kd >= 2; if (F.kd >= 1) S.vm.G.fl.children[0].material = S.knuck[1]; }
  };
  // light, heavy, block, dodge, grab
  if (PD.stampT <= 0) {
    if (inp.punch && F.cd <= 0 && !F.block && F.wind <= 0) {
      F.cd = .36; V.punch[0] = 1; AU.sfx('whoosh', .25); const now = G.time; F.mash.push(now); F.mash = F.mash.filter(t => now - t < 1.8);
      if (F.mash.length >= 5 && F.st !== 'down' && F.st !== 'ko' && !F.groggy) { F.mash = []; F.st = 'parry'; F.t = 0; bark('vance', pdPick1(['Noted.', 'Predictable.']), 1.4); }
      else if (reach) setTimeout(() => { if (S.fist === F && F.st !== 'parry') land(6, false); }, 110);
    }
    if (inp.heavy && F.cd <= 0 && !F.block && F.wind <= 0) { F.wind = .32; F.cd = .95; }
    if (F.wind > 0) { F.wind -= dt; if (F.wind <= 0) { V.punch[1] = 1; AU.sfx('whoosh', .5); const dd = Math.hypot(F.vx - PD.x, F.vz - PD.z); if (dd < 1.95 && Math.abs(angDiff(PD.yaw, Math.atan2(-(F.vx - PD.x), -(F.vz - PD.z)))) < .7) land(15, true); } }
    if (inp.dodge && F.dodge < -.25) {
      F.dodge = .42; const s = IN.mx < -.2 ? -1 : IN.mx > .2 ? 1 : (F.side = -F.side); const ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw), nx = PD.x + ca * s * 1.3, nz = PD.z - sa * s * 1.3;
      if (pdOkMl(nx, nz)) { S.mv = { k: 'vault', t: 0, d: .3, x0: PD.x, z0: PD.z, x1: nx, z1: nz }; } AU.sfx('whoosh', .4);
      if (F.st === 'combo') { F.dodged = 1; }
    }
    if (inp.grab && F.gcd <= 0 && d < 1.6) {
      F.gcd = 1.2;
      if (F.st === 'combo' || F.st === 'tele') { pdSgHurt(12); bark('vance', 'No.', 1.2); }
      else if (F.st !== 'down' && F.st !== 'ko') { F.vhp -= 12; F.st = 'open'; F.t = 0; F.open = 1.5; AU.sfx('hit'); const ux = dx / (d || 1), uz = dz / (d || 1); const nx = F.vx + ux * 1.4, nz = F.vz + uz * 1.4; if (pdOkMl(nx, nz)) { F.vx = nx; F.vz = nz; } if (F.vhp <= 0 && !F.groggy) land(0, false); }
    }
  }
  // Vance
  F.t += dt; const sp = (1 + F.kd * .12) * D.vs;
  let armR = 1.1, armL = 1.1, lean = 0, fall = 0;
  if (F.st === 'circle') {
    F.next -= dt; const tx = PD.x + dx / (d || 1) * 1.45, tz = PD.z + dz / (d || 1) * 1.45, side = F.side * (F.groggy ? .3 : 1) * 1.1 * dt;
    let nx = F.vx + (tx - F.vx) * Math.min(1, dt * 2) - dz / (d || 1) * side, nz = F.vz + (tz - F.vz) * Math.min(1, dt * 2) + dx / (d || 1) * side;
    if (pdOkMl(nx, nz)) { F.vx = nx; F.vz = nz; } else F.side = -F.side;
    armR = armL = 2.0;
    if (F.next <= 0) { if (!F.groggy && Math.random() < .33) { F.st = 'block'; F.t = 0; } else { F.st = 'tele'; F.t = 0; F.combo = F.groggy ? 1 : 2 + (Math.random() < .5 + F.kd * .15 ? 1 : 0); AU.voice(110, .35, 'sawtooth', .04, 80); } }
  } else if (F.st === 'block') { armR = armL = 2.7; if (F.t > 1.2) { F.st = 'circle'; F.next = .8 + Math.random() / sp; } }
  else if (F.st === 'tele') {
    // the tell: his right arm drawn back, and a white ring under him
    const tw = (D.tele * 1.6 + .25) / sp * (F.groggy ? 1.6 : 1); armR = -.6 - Math.min(1, F.t / tw) * .8; lean = -.12;
    e.tell.material.opacity = .25 + Math.min(1, F.t / tw) * .6;
    if (F.t >= tw) { F.st = 'combo'; F.t = 0; F.hitI = 0; F.dodged = 0; }
  } else if (F.st === 'combo') {
    const gap = .36 / sp, i = Math.floor(F.t / gap); armR = i % 2 ? 1.2 : 2.6; armL = i % 2 ? 2.6 : 1.2; lean = .12;
    if (i >= F.hitI && F.hitI < F.combo) { F.hitI++; AU.sfx('whoosh', .5); if (Math.hypot(F.vx - PD.x, F.vz - PD.z) < 1.95 && F.dodge <= 0) { pdSgHurt(9); } }
    if (F.t >= gap * F.combo + .1) { F.st = 'open'; F.t = 0; F.open = F.dodged ? 1.1 : .7; }
  } else if (F.st === 'open') { armR = armL = .8; lean = -.05; if (F.t > F.open) { F.st = 'circle'; F.next = (1 + Math.random() * 1.2) / sp; } }
  else if (F.st === 'parry') {
    armR = F.t < .25 ? 2.6 : 1.4; armL = 2.4;
    if (F.t > .25 && !F.hit) { F.hit = 1; pdSgHurt(16); AU.sfx('hit'); }
    if (F.t > .9) { F.st = 'circle'; F.hit = 0; F.next = 1; }
  } else if (F.st === 'down') {
    fall = Math.min(1, F.t / .5);
    if (F.t > 3.2) { F.st = 'circle'; F.next = 1.5; F.vhp = 100; fall = 0; if (F.kd >= 3) { F.groggy = true; F.vhp = 1; } bark('vance', ['', 'You’re improvising.', 'Again.', 'Still standing.'][F.kd] || '', 2); }
  } else if (F.st === 'ko') { fall = Math.min(1, F.t / .6); }
  if (F.st !== 'tele') e.tell.material.opacity = Math.max(0, e.tell.material.opacity - dt * 3);
  F.vyaw = pdYaw(PD.x - F.vx, PD.z - F.vz);
  const gy = pdMlGround(F.vx, F.vz); e.o.position.set(F.vx, gy, F.vz); e.o.rotation.set(0, F.vyaw, -fall * 1.5 + lean);
  e.tell.position.set(F.vx, gy + .03, F.vz);
  e.arms[0].a.rotation.z = armL; e.arms[1].a.rotation.z = armR; e.legs[0].rotation.z = F.groggy && !RM ? Math.sin(G.time * 3) * .15 : .15; e.legs[1].rotation.z = -.15;
  // Leo bloodied too: the red edge stays once he's been hurt badly
  $('sgHurt').classList.toggle('bl', S.hp < 60);
}

/* ---------- Chapter 5: the script ---------- */
const pdN = n => Math.max(1, Math.round(n * pdDiff().n));
// a queue of agents from a few seams: count of each kind, spread over the spots, a gap apart
function pdSgMix(spots, kinds, gap) {
  const L = []; let i = 0; for (const [k, n] of kinds) for (let j = 0; j < pdN(n); j++) { const s = spots[(i++) % spots.length]; L.push([gap, k, s[0] + (Math.random() - .5) * .8, s[1] + (Math.random() - .5) * .8]); }
  for (let j = L.length - 1; j > 0; j--) { const r = Math.random() * (j + 1) | 0; [L[j], L[r]] = [L[r], L[j]]; } L[0][0] = .3; return L;
}
const pdSgClear = () => !PD.sg.q.length && !pdSgLive().length;
// the objective's beacon: a gold ring and column where Leo should go
function pdSgGoal(x, z) { const g = PD.ml.marks[0].g; if (x == null) { g.visible = false; return; } g.visible = true; g.position.set(x, pdMlGround(x, z), z); }
function pdSgToast(k, t) { toast(IN.touch ? t : k, 5); }
async function pdChapter5(cp) {
  const run = PD.run, F = PD.ruf, fd = $('fade');
  pdMlInit(); const M = PD.ml, W = M.wk; pdMlReset();
  PD.sc = M.root; PD.where = 'ml'; PD.area = 'ml'; PD.gy = 0; PD.hop = null; PD.stampT = 0; PD.task = '';
  M.root.add(F.e.o); F.gy = 0; F.hold = 0; F.tgt = null; F.crW = 0; F.cr = 0;
  const S = pdSgInit(); pdSgSetClear(); pdSgReset(); pdSgShow(false); S.on = true; S.boss = null; S.fist = null; S.mode = 'gun'; S.warm = false; S.keepStaff = false;
  if (S.ve) { S.ve.o.visible = false; S.ve.tell.material.opacity = 0; } if (S.vb) { S.root.remove(S.vb.g); for (const d of S.vb.deb) S.root.remove(d.m); S.vb = null; }
  W.o.rotation.set(0, 0, 0); W.ko = false; W.o.visible = true; $('sgHurt').classList.remove('bl');
  M.seams.forEach(s => { s.to = s.k = 1; });
  const wsay = (zh, py, en) => say('wukong', pdWk(zh, py, en));
  const night = [.12, .45, .58, .7, .82, .9, .95, .95][Math.min(cp, 7)]; pdSgNight(night, true);
  const fpos = (x, z, tx, tz) => pdFree(x, z, Math.atan2(-(tx - x), -(tz - z)));
  let cont = false;
  fd.classList.add('on');
  if (cp < 1) {
    await chapterCard(5, 'The Siege', 'Mandalink world · dusk');
    // the road at dusk, the barricades turned across it, Vox stacking ammo behind them
    pdSgCp0Set();
    PD.x = Math.cos(0) * 33; PD.z = 0; F.x = 32.6; F.z = -1.2; W.x = 32.4; W.z = 1.6; W.lift = 0; W.tgt = null;
    pdShot([30.2, 2.2, 4.6], [35, .8, -1.5], [30.6, 1.9, 3.4], [35, .9, -.5], 5);
    fd.classList.remove('on');
    await scene(async () => {
      caption('Mandalink world', 'The ring road, at dusk');
      await say('vox', 'They’ll come through where Wukong saw the seams. I turned the barricades across the road');
      pdShot([31.2, 1.6, .9], [33, 1.2, 0]);
      await say('leo', 'I’ve still got this. From Dubai.');
      await wsay('那是什么？', 'Nà shì shénme?', 'What’s that?');
      await say('leo', 'A pistol. Point it, pull this.');
      pdShot([31.4, 1.5, 2.6], [W.x, 1.1, W.z]);
      await wsay('看一次就会。', 'Kàn yí cì jiù huì.', 'See it once, I can do it.');
      // 七十二变: two hairs from his head, blown, and changed
      pdPuff(W.x + .5, 1.1, W.z - .3); await wait(RM ? .1 : .35); pdPuff(W.x + .2, 1.1, W.z + .5); AU.voice(520, .3, 'sine', .05, 880);
      await say('leo', 'A shotgun. And a rifle.');
      await wsay('红的，好看！', 'Hóng de, hǎokàn!', 'Red ones. They look better!');
      pdShot([31.6, 1.7, -.6], [F.x, 1.0, F.z]);
      await say('vox', 'Ammo’s in the crates behind the barricades. The patch kits stay with me. I’ll throw them');
    });
    if (PD.run !== run) return;
    pdSgReset({ pwN: 1 }); fpos(33, 0, 40, 0); pdSgNight(.2);
    G.obj = 'Hold the road';
    pdSgToast('Left click fire · right click aim · R reload · Tab swap guns · Shift run, Space roll, C slide', 'Fire, Aim, Reload and Swap are on the right. Drag Fire to turn while you shoot.');
    pdBark('Stay behind the barricades. A Stamp can’t get through the blocks', 4);
    const m30 = pdPolar(30, 33.15), mN = pdPolar(-30, 33.15), m0 = pdPolar(0, 36.4);
    pdSgWave(pdSgMix([m30, mN], [['reg', 3]], 1.4));
    await until(() => pdSgClear());
    if (PD.run !== run) return;
    await wait(1);
    bark('wukong', '定身法！我帮你。<i>Dìngshēnfǎ! Wǒ bāng nǐ.</i> The freezing spell. I’ll help', 3.5);
    pdSgToast('Press 1: Wukong freezes every agent in front of you (定)', 'Tap 定 for Wukong’s freeze: every agent in front of you');
    pdSgNight(.27);
    pdSgWave(pdSgMix([m30, mN, m30], [['reg', 4], ['runner', 1]], 1.6));
    await until(() => pdSgClear());
    if (PD.run !== run) return;
    await wait(1);
    pdSgNight(.35);
    pdBark('Behind you. The third mark, out on the island', 3.5);
    pdSgWave(pdSgMix([m0, m30, mN], [['reg', 3], ['shield', 1], ['runner', 1]], 1.4));
    let told = false;
    await until(() => { if (!told && pdSgLive().some(a => a.kind === 'shield')) { told = true; pdBark('Shield. Get round its side, or freeze it and go round', 3.5); } return pdSgClear(); });
    if (PD.run !== run) return;
    checkpoint(1); cp = 1;
  }
  if (cp < 2) {
    // more seams than the road can hold: back to the hub across the islands, the long way, to the lookout's staff
    pdSgReset({ pwN: 3 }); pdSgCp0Set(true); pdSgNight(.42);
    PD.x = 32.6; PD.z = 0; const st = pdPolar(30, 33); fd.classList.remove('on');
    F.x = st[0] - .8; F.z = st[1] - 1; W.x = st[0] + .6; W.z = st[1] - .8;
    await scene(async () => {
      pdShot([st[0] - 1.4, 2, st[1] - 2], [st[0] + 6, 9, st[1] + 2]);
      M.seams.forEach((s, i) => { if (i % 2) s.to = 1; }); AU.sfx('whoosh');
      await say('vox', 'More seams, all along the road. There are too many to hold here');
      await say('leo', 'Then we don’t hold it.');
      await wsay('跟我来！走岛上！', 'Gēn wǒ lái! Zǒu dǎo shang!', 'Follow me! Over the islands!');
      await say('vox', 'Back to the hub, then the 木 island, then out to where the lookout is. Keep moving');
    });
    if (PD.run !== run) return;
    fpos(st[0], st[1], 0, 0); G.obj = 'Back to the hub across the islands';
    pdSgToast('2: the staff (sweeps a lane, or bridges a Sealed gap) · 3: the fiery golden eyes (where the next seams open)', '棒 is the staff: it sweeps a lane, or bridges a Sealed gap. 眼 shows where the next seams open.');
    S.sealOK = true;
    const route = [pdPolar(30, 24), pdPolar(30, 11.5), [0, 0], pdPolar(-30, 11.5), pdPolar(-30, 21), [PD_STAFF.ax, PD_STAFF.az]];
    const names = ['Down the golden path', 'The 女 island', 'The hub', 'The 木 island', 'The golden path out', 'Where the staff goes out to the lookout'];
    let wi = 0, spT = 1.5, budget = pdN(16), sealers = 0, toldSeal = false, lt = G.time;
    pdSgGoal(route[0][0], route[0][1]);
    await until(() => {
      const w = route[wi]; G.obj = names[wi];
      if (Math.hypot(PD.x - w[0], PD.z - w[1]) < (wi === route.length - 1 ? 1.6 : 3)) { wi++; if (wi >= route.length) return true; pdSgGoal(route[wi][0], route[wi][1]); if (wi === 2 && !sealers) { sealers = 2; pdSgSpawn('sealer', ...pdPolar(90, 2.5)); pdSgSpawn('sealer', ...pdPolar(-30, 2.5)); pdBark('Sealers. They’ll cut the stones in front of you', 3.5); } if (wi === 4 && sealers < 3) { sealers = 3; pdSgSpawn('sealer', ...pdPolar(-90, 2.5)); } }
      if (!toldSeal && S.sealed.length) { toldSeal = true; pdSgToast('A Sealed stone: press 2 next to it and Wukong’s staff bridges the gap', 'A Sealed stone: tap 棒 next to it and the staff bridges the gap'); }
      // agents keep coming through behind him
      const dt = G.time - lt; lt = G.time; spT -= dt; if (spT <= 0 && budget > 0 && pdSgLive().length < Math.min(S.cap, 6)) {
        spT = 3.2 / pdDiff().n; const back = Math.atan2(PD.z - route[wi][1], PD.x - route[wi][0]);
        for (let k = 0; k < 8; k++) { const r = 7 + Math.random() * 6, a = back + (Math.random() - .5) * 1.6, x = PD.x + Math.cos(a) * r, z = PD.z + Math.sin(a) * r; if (pdOkBase(x, z)) { pdSgSpawn(['reg', 'reg', 'runner', 'reg', 'shield'][budget % 5], x, z); budget--; break; } }
      }
      return false;
    });
    if (PD.run !== run) return;
    pdSgGoal();
    checkpoint(2); cp = 2;
  }
  if (cp < 3) {
    // the lookout: agents on the far island, firing at range; the staff, grown out to it
    pdSgReset({ pwN: 4 }); for (const a of S.ag) pdAgOff(a); pdSgNight(.55);
    const sx = PD_STAFF.ax - Math.cos(PD_FAR.a) * .8, sz = PD_STAFF.az - Math.sin(PD_FAR.a) * .8;
    PD.x = sx; PD.z = sz; F.x = sx - Math.cos(PD_FAR.a) * 1.6 + Math.sin(PD_FAR.a) * 1; F.z = sz - Math.sin(PD_FAR.a) * 1.6 - Math.cos(PD_FAR.a) * 1; W.x = sx + Math.sin(PD_FAR.a) * 1.3; W.z = sz - Math.cos(PD_FAR.a) * 1.3;
    pdLookout(); M.lookout.t = 9;
    const far = []; for (let k = 0; k < pdN(4); k++) { const a = PD_FAR.a + Math.PI + (k - (pdN(4) - 1) / 2) * .55, x = PD_FAR.x + Math.cos(a) * 1.4, z = PD_FAR.z + Math.sin(a) * 1.4; const g = pdSgSpawn(k % 3 === 2 ? 'sealer' : 'reg', x, z); if (g) { g.far = true; g.st = 'go'; g.cd = 2 + k; g.e.o.scale.setScalar(g.h / 1.8 / M8); far.push(g); } }
    fd.classList.remove('on');
    await scene(async () => {
      pdShot([sx, 1.7, sz], [PD_FAR.x, .9, PD_FAR.z]);
      await say('vox', 'They’ve taken the far island. Our lookout. They can see the whole road from there');
      await say('leo', 'And they can shoot the whole road from there.');
      await wsay('金箍棒，长！', 'Jīngū bàng, cháng!', 'Staff, grow!');
      pdStaffLay(PD_STAFF.ax, PD_STAFF.y0 + .09, PD_STAFF.az, PD_STAFF.bx, PD_STAFF.y1 + .38, PD_STAFF.bz); M.staffTo = 1; S.keepStaff = true;
      await wait(RM ? .3 : 2.2);
      await wsay('你走桥，我让他们看错人。', 'Nǐ zǒu qiáo, wǒ ràng tāmen kàn cuò rén.', 'You take the bridge. I’ll make them look at the wrong person.');
    });
    if (PD.run !== run) return;
    M.staffK = M.staffTo = 1; S.keepStaff = true;
    fpos(sx, sz, PD_FAR.x, PD_FAR.z); G.obj = 'Cross the staff and take back the far island';
    pdSgToast('4: a decoy Leo (变). Their Stamps go for it', 'Tap 变 for a decoy Leo. Their Stamps go for it');
    pdSgWave(pdSgMix([pdPolar(-40, 33), pdPolar(5, 33)], [['reg', 2]], 6)); S.qT = -8;
    await until(() => far.every(a => !a.on || a.st === 'down' || a.st === 'fall') && pdSgClear());
    if (PD.run !== run) return;
    checkpoint(3); cp = 3;
  }
  if (cp < 4) {
    // the last stand on the hub: every kind of agent, from every island, and Wukong's clones fighting
    pdSgReset({ pwN: 5 }); pdSgNight(.66); M.staffTo = 0; M.staff.visible = false; if (W.hand) W.hand.visible = true; S.keepStaff = false; M.staffK = 0;
    pdSgHubSet();
    PD.x = .6; PD.z = 1.6; F.x = -.8; F.z = 1.2; W.x = 1.4; W.z = -.6; fd.classList.remove('on');
    await scene(async () => {
      pdShot([0, 3.2, 6.5], [0, 1, 0]);
      await say('vox', 'Three barricades on the hub, ammo in the middle. This is the last place to go back to');
      await wsay('最后一次。全都来吧！', 'Zuìhòu yí cì. Quán dōu lái ba!', 'One last time. Come on, all of you!');
      pdShot([.6, 1.6, 1.6], [W.x, 1.1, W.z]);
      await wsay('分身！', 'Fēnshēn!', 'Clones!');
    });
    if (PD.run !== run) return;
    pdSgClones(3, 30); fpos(.6, 1.6, 0, -6); G.obj = 'The last stand: hold the hub';
    pdSgToast('5: clones (分身). Every power is yours now', 'Tap 分 for clones. Every power is yours now');
    const isl = [0, 1, 2, 3, 4, 5].map(i => pdPolar(-90 + i * 60, 11.5));
    for (const [w, kinds] of [[0, [['reg', 4], ['runner', 2]]], [1, [['reg', 3], ['shield', 2], ['sealer', 1], ['runner', 1]]], [2, [['reg', 4], ['shield', 2], ['sealer', 2], ['runner', 2]]]]) {
      pdSgWave(pdSgMix(isl, kinds, 1.5)); if (w) pdBark(['', 'From every island now', 'That’s all of them. The last of them'][w], 3);
      await until(() => pdSgClear());
      if (PD.run !== run) return;
      pdSgNight(.7 + w * .04); await wait(1.2);
    }
    checkpoint(4); cp = 4;
  }
  if (cp < 5) {
    // Assessor Vance, in the Assessor frame
    pdSgReset({ pwN: 5 }); pdSgHubSet(); pdSgNight(.82);
    PD.x = .4; PD.z = 2.4; F.x = -1.4; F.z = 2.2; W.x = 1.6; W.z = 1.4; fd.classList.remove('on');
    pdVanceStart(1, 0, -2.6); const V = S.boss; V.y = 12; S.vb.g.visible = false;
    await scene(async () => {
      pdShot([.4, 1.6, 2.4], [0, 8, -2.6]);
      M.seams.forEach(s => { s.to = 0; }); const big = S.seam[0]; big.m.position.set(0, 9, -2.6); big.m.rotation.y = 0; big.to = 1; big.close = null; AU.sfx('whoosh');
      await wait(RM ? .3 : 1.6);
      S.vb.g.visible = true; for (let i = 0; i <= 10; i++) { V.y = 12 * (1 - i / 10); pdVanceStep(0, true); await wait(RM ? 0 : .04); } V.y = 0; pdVanceStep(0, true); AU.sfx('crash'); haptic(80); big.to = 0;
      pdShot([.8, 1.4, 1.2], [0, 2.1, -2.6], [.6, 1.5, 1.6], [0, 2.3, -2.6], 3);
      caption('Assessor Vance', 'The Assessor frame');
      await say('vance', 'Leo. The file with the hole in it.');
      await say('leo', 'It’s paid. All of it.');
      await say('vance', 'Paid isn’t closed.');
      pdShot([.4, 1.6, 2.4], [W.x, 1.1, W.z]);
      await wsay('又一个无聊的。', 'Yòu yí ge wúliáo de.', 'Another boring one.');
      await say('vance', 'Assessment begins.');
    });
    if (PD.run !== run) return;
    pdSgClones(2, 22); fpos(.4, 2.4, 0, -2.6); G.obj = 'Break the frame’s outer plating';
    pdSgToast('Shoot the charcoal plates off. Watch for the slam, the thrown Stamp and the ring (roll or jump through it)', 'Shoot the charcoal plates off. Roll or jump through the white ring');
    let spT = 4, lt = G.time;
    await until(() => {
      spT -= G.time - lt; lt = G.time; if (spT <= 0 && pdSgLive().length < 3) { spT = 7 / pdDiff().n; const s = pdPolar(-90 + (Math.random() * 6 | 0) * 60, 11.5); pdSgSpawn(Math.random() < .3 ? 'runner' : 'reg', s[0], s[1]); }
      return S.vb.plates.every(P => P.l !== 1);
    });
    if (PD.run !== run) return;
    // his freeze fails; Vance takes the staff
    PD.free = false; for (const a of S.ag) if (a.on) { a.st = 'down'; a.t = .9; }
    await scene(async () => {
      V.st = 'walk'; V.wave = null; S.vb.waveR.visible = S.vb.slamR.visible = false;
      W.x = V.x + 3.2; W.z = V.z + 1.6; W.tgt = null; W.face = [V.x, V.z];
      pdShot([V.x + 4.4, 1.7, V.z + 4.6], [V.x + 1.4, 1.4, V.z + .6]);
      await wsay('定！', 'Dìng!', 'Freeze!'); AU.sfx('stamp', .6); pdFlash();
      await wait(RM ? .2 : .8);
      await say('vance', 'Noted.');
      // he takes hold of the staff, pulls Wukong in and slams him into the plaza
      pdStaffLay(W.x, 1.1, W.z, V.x + .4, 1.9, V.z); M.staffTo = 1; await wait(RM ? .1 : .5);
      V.poseR = 1.6;
      for (let i = 0; i <= 8; i++) { W.x += (V.x + .9 - W.x) * .35; W.z += (V.z + .3 - W.z) * .35; pdStaffLay(W.x, 1.1, W.z, V.x + .4, 1.9, V.z); M.staffK = 1; await wait(RM ? 0 : .05); }
      V.poseR = 2.8; await wait(RM ? .05 : .3); V.poseR = -.4;
      W.ko = true; AU.sfx('crash'); haptic(90); pdPuff(W.x, .3, W.z); M.staff.visible = false; if (W.hand) W.hand.visible = false;
      for (const c of S.cl) { pdPuff(c.x, 1, c.z); S.root.remove(c.o); } S.cl = [];
      pdShot([W.x + 1.8, 1.2, W.z + 1.4], [W.x, .2, W.z]);
      await wait(RM ? .3 : 1.2);
      await say('leo', 'Wukong?');
      // a Seal wall between Vox and the rest of the hub
      pdSgCutVox();
      pdShot([F.x + 1.6, 1.5, F.z + 2.4], [F.x, 1, F.z]);
      await say('vox', 'He’s breathing. He’s just out. It’s you now');
    });
    if (PD.run !== run) return;
    V.poseR = null; checkpoint(5); cp = 5; cont = true;
  }
  if (cp < 6) {
    // Leo alone against the frame
    if (!cont) { pdSgReset({ pwN: 0 }); pdSgHubSet(); pdVanceStart(3, 0, -2.4); PD.x = .4; PD.z = 2.4; } else { S.boss.ph = 3; S.boss.immune = true; S.boss.cd = { slam: 3, thr: 2, wave: 5, leap: 8, seal: 3 }; for (const P of S.vb.plates) if (P.l === 2) P.mi.visible = true; }
    pdSgNight(.88); S.noWk = true; S.pwN = 0; S.kits = 0; S.hp = S.hpMax; S.q = []; for (const a of S.ag) pdAgOff(a);
    pdSgKoWk(); pdSgCutVox(); fd.classList.remove('on');
    fpos(PD.x, PD.z, S.boss.x, S.boss.z);
    G.obj = 'Plates, then the glowing joints, then the forearm slate';
    pdSgToast('Every joint you break slows him. When they’re all dark, shoot the slate on his right forearm', 'Break the glowing joints to slow him. Then shoot the slate on his right forearm');
    await until(() => S.boss.dead);
    if (PD.run !== run) return;
    PD.free = false; const V = S.boss;
    await scene(async () => {
      // the suit dies: a blast of white that throws Leo's guns over the edge
      pdFlash(); AU.sfx('crash'); haptic(120); pdSgShard(V.x, 1.8, V.z, 20, 0xf4f8ff);
      for (const j of S.vb.joints) j.m.material = S.vb.dead; S.vb.slate.m.visible = false;
      pdShot([V.x + 3.6, 1.4, V.z + 3.8], [V.x, 1.4, V.z]);
      V.out = true; V.crouch = 1; S.vb.g.position.y = pdMlGround(V.x, V.z) - .45; S.vb.hips.rotation.z = .35;
      await wait(RM ? .3 : 1.2);
      caption('The frame is dead', 'Leo’s guns went over the edge in the blast');
      pdSgShow(false); S.on = true; S.mode = 'none';
      await wait(RM ? .4 : 1.6);
      // Vance climbs out, without his powers, and takes off his gloves
      pdFistStart(); S.mode = 'none'; const F2 = S.fist, e = S.ve; S.vb.ve.o.visible = false;
      F2.vx = V.x + .9; F2.vz = V.z + .8; e.o.position.set(F2.vx, pdMlGround(F2.vx, F2.vz), F2.vz); e.o.rotation.set(0, pdYaw(PD.x - F2.vx, PD.z - F2.vz), 0);
      e.arms.forEach(a => a.hd.traverse(o => { if (o.isMesh) o.material = e.glove; }));
      pdShot([F2.vx + Math.cos(PD.yaw) * 1.8 - Math.sin(PD.yaw) * 1.8, 1.7, F2.vz - Math.sin(PD.yaw) * 1.8 - Math.cos(PD.yaw) * 1.8], [F2.vx, 1.5, F2.vz]);
      await wait(RM ? .3 : 1.2);
      e.arms[1].a.rotation.z = 1.4; await wait(RM ? .1 : .5); e.arms[0].hd.traverse(o => { if (o.isMesh) o.material = e.skin; }); AU.sfx('pick', .4);
      await wait(RM ? .1 : .4); e.arms[1].hd.traverse(o => { if (o.isMesh) o.material = e.skin; }); e.arms[1].a.rotation.z = 1.1;
      await say('vance', 'Then we do this the old way.');
    });
    if (PD.run !== run) return;
    checkpoint(6); cp = 6; cont = true;
  }
  if (cp < 7) {
    // the fist fight
    if (!cont) { pdSgReset({ pwN: 0 }); pdSgHubSet(); pdVanceStart(3, 0, -2.4); PD.x = .2; PD.z = 1.6; }
    const V = S.boss; V.out = true; V.dead = true; S.vb.g.position.set(V.x, pdMlGround(V.x, V.z) - .45, V.z); S.vb.hips.rotation.z = .35; for (const j of S.vb.joints) j.m.material = S.vb.dead; S.vb.slate.m.visible = false; S.vb.ve.o.visible = false;
    for (const P of S.vb.plates) { P.mo.visible = false; P.mi.visible = P.l === 2; }
    S.q = []; for (const a of S.ag) pdAgOff(a); for (const w of S.walls) if (w.vox == null) { w.on = false; w.m.visible = false; }
    pdSgKoWk(); pdSgCutVox(); pdSgNight(.93); S.noWk = true; S.pwN = 0;
    fpos(PD.x, PD.z, V.x, V.z); fd.classList.remove('on');
    pdFistStart(); S.on = true; S.boss = V; pdSgShow(true);
    G.obj = 'Fight Vance';
    pdSgToast('Left click light punch · right click heavy · hold Q block · Space dodge · E grab. Watch for his arm drawn back', 'Punch, Heavy, Block (hold), Dodge and Grab. When his arm goes back, dodge or block');
    await until(() => S.fist.st === 'ko' && S.fist.t > .7);
    if (PD.run !== run) return;
    PD.free = false; checkpoint(7); cp = 7;
  }
  // Vance's end, the goodbye, Prime, and another universe
  await pdSiegeEnd(run);
}
// the road at the start: the three barricades across it, the ammo crates and lanterns behind them
function pdSgCp0Set(keep) {
  const S = PD.sg; if (keep && S.obs.length) return;
  for (const b of S.obs) S.root.remove(b.g); S.obs = [];
  const at = (deg, r) => pdPolar(deg, r);
  // across the road at ±16°, and across the neck of the outer island at 0°
  for (const deg of [-16, 16]) { const [x, z] = at(deg, 33.05), a = deg * Math.PI / 180; pdSgBar(x, z, a, 1.8); }
  { const [x, z] = at(0, 34.6); pdSgBar(x, z, Math.PI / 2, 2.6); }
  const cr = [at(-8, 32.55), at(8, 32.55), at(0, 33.4)]; S.crates.forEach((c, i) => { c.g.visible = true; c.x = cr[i][0]; c.z = cr[i][1]; c.g.position.set(c.x, 0, c.z); c.cd = 0; });
  pdSgLantern(0, ...at(-16, 32.35)); pdSgLantern(1, ...at(16, 32.35)); pdSgLantern(2, ...at(-4, 33.75)); pdSgLantern(3, ...at(4, 33.75));
}
// the hub for the last stand and for Vance: barricades facing three of the islands, the crates and four lanterns
function pdSgHubSet() {
  const S = PD.sg; for (const b of S.obs) S.root.remove(b.g); S.obs = [];
  for (const deg of [-30, 90, 210]) { const [x, z] = pdPolar(deg, 3.5), a = deg * Math.PI / 180; pdSgBar(x, z, a + Math.PI / 2, 1.8); }
  const cr = [[.5, 0], [-.4, .5], [0, -.6]]; S.crates.forEach((c, i) => { c.g.visible = true; c.x = cr[i][0]; c.z = cr[i][1]; c.g.position.set(c.x, 0, c.z); c.cd = 0; });
  [30, 150, 270, -90 + 180].forEach((deg, i) => pdSgLantern(i, ...pdPolar(deg + 15, 4.4)));
}
// Wukong, knocked out on the plaza (breathing)
function pdSgKoWk() { const W = PD.ml.wk; W.ko = true; W.tgt = null; if (W.x === 1.6 && W.z === -2.9 || Math.hypot(W.x, W.z) > 4.6) { W.x = -1.2; W.z = -2.2; } if (W.hand) W.hand.visible = false; }
// Vox, cut off behind a Seal wall at the edge of the hub
function pdSgCutVox() {
  const S = PD.sg, F = PD.ruf, w = S.walls[2], a = 2.3, c = Math.cos(a), s = Math.sin(a), d = 2.9, h = 4.4;
  pdSgWallSet(w, c * d + s * h, s * d - c * h, c * d - s * h, s * d + c * h, 1e9); w.vox = 1;
  F.x = c * 4.2; F.z = s * 4.2; F.tgt = null; F.crW = 1; S.noVox = true;
}
function pdSgSetClear() {
  const S = PD.sg; for (const b of S.obs) S.root.remove(b.g); S.obs = [];
  for (const c of S.crates) c.g.visible = false; for (const l of S.lan) { l.g.visible = false; l.l.intensity = 0; }
  for (const m of S.splats || []) S.root.remove(m); S.splats = []; if (S.hole && S.hole.parent) S.hole.parent.remove(S.hole); if (S.wkBlood && S.wkBlood.parent) S.wkBlood.parent.remove(S.wkBlood);
  if (S.view) { S.view.parent && S.view.parent.remove(S.view); S.view = null; } const M = PD.ml; M.rim1.material.opacity = .75; M.rim1.visible = true; M.home.visible = true;
  if (S.pr) { S.pr.e.o.visible = false; S.pr.on = false; } if (S.rift) S.rift.visible = false; if (S.redL) S.redL.intensity = 0;
  M.decoy.o.rotation.set(0, 0, 0); M.decoy.legs[0].rotation.z = M.decoy.legs[1].rotation.z = 0; M.decoy.arms[0].a.rotation.z = M.decoy.arms[1].a.rotation.z = 0; M.decoy.o.visible = false;
  if (PD.ruf) PD.ruf.e.o.visible = true; S.warm = false;
}

/* ---------- the end of Past Due ---------- */
// Prime: the site's Prime, the Traveller's evil variant. Black and red, a crown of black iron, the burned side of his
// face kept from the light. His magic is dark red.
function pdPrime(par) {
  const S = PD.sg, T = R3.T3; if (S.pr) { par.add(S.pr.e.o); return S.pr; }
  const e = pdPerson(LOOK.prime, 1.9, par), iron = pdMat('MeshStandardMaterial', { color: 0x141416, roughness: .35, metalness: .85 });
  const crown = new T.Group(); const band = new T.Mesh(new T.CylinderGeometry(.125, .13, .05, 20, 1, true), iron); crown.add(band);
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, s = new T.Mesh(new T.ConeGeometry(.022, k % 2 ? .1 : .16, 6), iron); s.position.set(Math.cos(a) * .125, .07 + (k % 2 ? 0 : .03), Math.sin(a) * .125); crown.add(s); }
  crown.position.set(0, 1.83, 0); e.body.add(crown);
  // the burned side of his face (his left), which he keeps turned from the light
  const burn = new T.Mesh(new T.BoxGeometry(.06, .13, .05), pdMat('MeshStandardMaterial', { color: 0x3a1512, roughness: .95 })); burn.position.set(.13, 1.67, -.085); e.body.add(burn);
  const glow = pdMat('MeshBasicMaterial', { color: 0xd8262a, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false });
  const arcs = []; for (let k = 0; k < 6; k++) { const m = new T.Mesh(new T.CylinderGeometry(.008, .008, 1, 4, 1, true), glow); m.visible = false; par.add(m); arcs.push(m); }
  const orb = new T.Mesh(new T.SphereGeometry(.09, 12, 10), glow); orb.visible = false; par.add(orb);
  S.pr = { e, arcs, orb, glow, on: false }; return S.pr;
}
// dark red magic crackling round his right hand
function pdPrimeStep(dt) {
  const S = PD.sg, P = S.pr; if (!P) return;
  for (const m of P.arcs) m.visible = P.on; P.orb.visible = P.on; if (!P.on) return;
  const h = pdWp(P.e.arms[1].hd); P.orb.position.set(h[0], h[1], h[2]); P.orb.scale.setScalar(RM ? 1 : .8 + Math.random() * .5);
  P.arcs.forEach(m => { const a = [h[0] + (Math.random() - .5) * .5, h[1] + (Math.random() - .5) * .5, h[2] + (Math.random() - .5) * .5]; if (!RM || !m.userData.set) { pdBeam(m, h, a); m.userData.set = 1; } });
  if (S.redL) S.redL.position.set(h[0], h[1], h[2]);
}
// the rift he steps out of: a silent tear, red at the edges and black in the middle
function pdRift(par) {
  const S = PD.sg, T = R3.T3; if (S.rift) { par.add(S.rift); return S.rift; }
  const t = pdTex(128, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, '#000'); gr.addColorStop(.55, '#050002'); gr.addColorStop(.8, 'rgba(200,24,30,.95)'); gr.addColorStop(1, 'rgba(120,0,10,0)'); g.fillStyle = gr; g.save(); g.scale(1, h / w); g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); g.fill(); g.restore(); });
  const m = new T.Mesh(new T.PlaneGeometry(1.4, 2.8), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide })); m.scale.set(.001, 1, 1); m.visible = false; par.add(m); S.rift = m; return m;
}
// the portal home, showing Rayan's room
function pdRoomView() {
  const T = R3.T3, r = R3.rnd, R = PD.room, rt = new T.WebGLRenderTarget(512, 512), cam = new T.PerspectiveCamera(62, 1, .05, 60);
  cam.position.set(.2, 1.45, 3.3); cam.lookAt(-.3, 1.2, -3.6);
  const hr = PD.hr; PD.hr = 18.6; pdPhase(true); const sc = R.root, tm = r.toneMapping, ex = r.toneMappingExposure;
  r.toneMapping = sc.userData.tm ?? T.NoToneMapping; r.toneMappingExposure = sc.userData.exp || 1;
  try { r.setRenderTarget(rt); r.setClearColor(0x000000, 1); r.clear(); r.render(sc, cam); } finally { r.setRenderTarget(null); r.toneMapping = tm; r.toneMappingExposure = ex; PD.hr = hr; }
  return rt;
}
async function pdSiegeEnd(run) {
  const S = PD.sg, M = PD.ml, W = M.wk, F = PD.ruf, T = R3.T3, fd = $('fade'), F5 = S.fist && S.ve && S.ve.o.visible ? S.fist : null;
  const wsay = (zh, py, en) => say('wukong', pdWk(zh, py, en));
  // resumed from this checkpoint: the hub as the fist fight left it, and Vance
  if (!S.obs.length) pdSgHubSet();
  if (!S.ve || !F5) { pdFistStart(); pdSgNight(.93, true); pdSgKoWk(); }
  const F6 = S.fist;
  pdSgShow(false); S.on = true; S.mode = 'none'; PD.free = false; fd.classList.remove('on');
  const e = S.ve, vx = F6 ? F6.vx : -.6, vz = F6 ? F6.vz : -1.2;
  if (e) { e.o.visible = true; e.o.position.set(vx, pdMlGround(vx, vz), vz); e.o.rotation.set(0, pdYaw(PD.x - vx, PD.z - vz), -1.5); e.brow.visible = e.collar.visible = true; e.tell.material.opacity = 0; }
  // 1. Vance's end (Vox is behind the Seal wall, and doesn't see it)
  if (F.e) F.e.o.visible = false;
  await scene(async () => {
    pdShot([vx + 2.2, 1.3, vz + 2], [vx, .3, vz]);
    caption('Vance', 'Out cold');
    await wait(RM ? .4 : 1.6);
    // Wukong wakes, bleeding, and walks over with his staff dragging
    const red = pdMat('MeshBasicMaterial', { color: 0x8e1d18 }), bl = new T.Mesh(new T.BoxGeometry(.05, .14, .05), red);
    W.o.updateWorldMatrix(true, true); const hp = W.o.worldToLocal(new T.Vector3(W.x, W.o.position.y + .95, W.z + .1)); bl.position.copy(hp); W.o.add(bl); S.wkBlood = bl;
    W.ko = false; W.o.rotation.set(0, 0, 0); W.lift = 0; if (W.hand) W.hand.visible = true;
    pdShot([W.x + 1.6, 1.0, W.z + 1.8], [W.x, .7, W.z]); AU.voice(160, .4, 'sine', .04, 120);
    await wait(RM ? .4 : 1.4);
    W.face = [vx, vz]; pdWkGo(vx + .9, vz + .5, 1.1);
    pdShot([vx + 3.2, 1.5, vz + 1.6], [vx + .5, .6, vz + .3]);
    await until(() => !W.tgt || SKIP.on); W.tgt = null; W.x = vx + .9; W.z = vz + .5;
    pdShot([W.x + .9, 1.25, W.z + 1], [W.x, 1.05, W.z]);
    await wsay('该回去了。', 'Gāi huíqù le.', 'Time to go back.');
    // the staff grows, and comes down once
    pdShot([vx + 3.6, 2.6, vz + 3.4], [vx, .5, vz]);
    pdStaffLay(W.x, 1.1, W.z, W.x + .2, 7, W.z - .1); M.staffTo = 1; await wait(RM ? .2 : 1);
    M.staffTo = 1; pdStaffLay(W.x, 1.1, W.z, vx, .1, vz); M.staffK = 1;
    AU.sfx('crash'); AU.sfx('hit'); haptic(120); pdFlash();
    if (e) e.o.visible = false;
    pdSgShard(vx, .4, vz, 16, 0x9a1410); setTimeout(() => { if (PD.on) pdSgShard(vx, .3, vz, 8, 0xf4f8ff); }, 60);
    const spl = pdSiegeSplat(vx, vz);
    await wait(RM ? .4 : 1.1);
    // what's left is pulled into his seam, and it tears shut
    const s = S.seam[1]; s.m.position.set(vx, 1.15, vz); s.m.rotation.y = 0; s.l.position.set(vx, 1.5, vz); s.to = 1; s.close = null;
    pdShot([vx + 2.6, 1.4, vz + 2.6], [vx, .8, vz]);
    await wait(RM ? .3 : 1); spl.material.opacity = .45; s.to = 0; AU.sfx('whoosh'); await wait(RM ? .2 : .8);
    M.staffTo = 0; await wait(RM ? .1 : .6); M.staff.visible = false; if (W.hand) W.hand.visible = true;
    // a shard of his slate, spinning on the stone
    const sh = new T.Mesh(new T.BoxGeometry(.11, .01, .08), pdMat('MeshBasicMaterial', { color: 0xd8ecff })); const rim = new T.Mesh(new T.BoxGeometry(.04, .012, .085), red); rim.position.x = .05; sh.add(rim);
    sh.position.set(vx + .4, .02, vz + .3); S.root.add(sh); S.shard = sh;
    pdShot([vx + .9, .5, vz + .9], [vx + .4, .02, vz + .3]);
    for (let i = 0; i < 24 && !SKIP.on; i++) { sh.rotation.y += RM ? 0 : .35 * (1 - i / 30); await wait(.04); }
    await say('registry', 'File escalated.');
    // hold on Wukong's face
    pdShot([W.x + Math.sin(W.o.rotation.y) * .9, 1.1, W.z + Math.cos(W.o.rotation.y) * .9], [W.x, 1.0, W.z]);
    await wait(RM ? 1 : 2.6);
  });
  if (PD.run !== run) return;
  // 2. the Seals break; the portal home shows Rayan's room; Leo stays; Vox goes
  fd.classList.add('on'); await wait(.6);
  for (const w of S.walls) { w.on = false; w.m.visible = false; } S.noVox = false;
  if (S.shard) { S.root.remove(S.shard); }
  F.crW = 0; F.cr = 0; F.x = -.9; F.z = 1.6; F.tgt = null; if (F.e) F.e.o.visible = true; W.x = 1.5; W.z = 2.2; W.face = null; PD.x = .5; PD.z = 2.2;
  const rt = pdRoomView(), view = new T.Mesh(new T.CircleGeometry(.84, 48), new T.MeshBasicMaterial({ map: rt.texture, side: T.DoubleSide, transparent: true, opacity: 0 }));
  view.position.set(0, 1.25, .01); M.home.add(view); S.view = view;
  const hp = M.home.getWorldPosition(new T.Vector3()); pdSgNight(.82, true);
  fd.classList.remove('on');
  await scene(async () => {
    pdShot([hp.x + .2, 1.6, hp.z + 4.4], [hp.x, 1.3, hp.z]);
    await wait(RM ? .3 : 1);
    M.seal1.visible = M.seal2.visible = false; AU.sfx('crash', .6); pdFlash(); AU.sfx('door');
    for (let i = 0; i <= 10; i++) { view.material.opacity = i / 10; await wait(RM ? 0 : .06); }
    M.rim2.visible = false;
    await say('vox', 'The Seals went with him. Both doorways');
    pdShot([hp.x + 1.4, 1.6, hp.z + 3], [hp.x, 1.25, hp.z]);
    await say('vox', 'That’s Rayan’s room. The lamp’s still on');
    await say('leo', 'I can see the beanbag.');
    pdShot([-1.2, 1.6, 4.3], [-.2, 1.3, 1.9]);
    await say('leo', 'I’m not going back through.');
    await say('vox', 'I didn’t think you were');
    await say('leo', 'Tell Rayan the room was good.');
    await say('vox', 'It was. I’ll leave the lamp on');
    // Vox steps through, and the portal closes behind him
    pdShot([hp.x + 2, 1.5, hp.z + 3.6], [hp.x, 1.2, hp.z]);
    F.face = null; pdRufGo(hp.x, hp.z + .6); await until(() => !F.tgt || SKIP.on);
    F.x = hp.x; F.z = hp.z + .6; F.tgt = null; F.e.o.visible = false; AU.sfx('whoosh', .5);
    await wait(RM ? .3 : .6);
    for (let i = 10; i >= 0; i--) { view.material.opacity = i / 10; M.rim1.material.opacity = .75 * i / 10; await wait(RM ? 0 : .06); }
    M.rim1.visible = false; view.visible = false; M.home.visible = false; AU.sfx('stamp', .3);
    await wait(RM ? .4 : 1.2);
    // Wukong sits with Leo at the edge of the hub
    const L = M.decoy; L.o.visible = true; const lx = Math.cos(1.2) * 4.55, lz = Math.sin(1.2) * 4.55; pdSeat(L, lx, lz, 1.2);
    W.x = Math.cos(1.45) * 4.4; W.z = Math.sin(1.45) * 4.4; W.lift = -.2; W.face = [W.x * 2, W.z * 2];
    pdShot([lx * .55 - 1, 1.5, lz * .55 - .4], [lx * 1.4, .5, lz * 1.4]);
    await wait(RM ? .6 : 2.4);
    await wsay('你休息吧。我去转转。', 'Nǐ xiūxi ba. Wǒ qù zhuànzhuan.', 'You rest. I’m going for a wander.');
    AU.sfx('hit', .2);
    W.lift = 0; pdWkGo(Math.cos(1.6) * 30, Math.sin(1.6) * 30, 6); for (let i = 0; i < 30 && !SKIP.on; i++) { W.lift += .1; await wait(.05); }
    pdPuff(W.x, 2, W.z);
    await wait(RM ? .3 : 1.2);
  });
  if (PD.run !== run) return;
  // 3. the next evening, at sunset; Leo alone at the edge of the hub
  fd.classList.add('on'); await wait(.8); W.o.visible = false; W.tgt = null;
  S.warm = true; pdSgNight(.4, true); M.seams.forEach(s => { s.to = s.k = 0; s.m.visible = false; });
  const L = M.decoy, lx = Math.cos(1.2) * 4.55, lz = Math.sin(1.2) * 4.55; pdSeat(L, lx, lz, 1.2);
  fd.classList.remove('on');
  await scene(async () => {
    caption('The next evening', 'Mandalink world');
    pdShot([lx * .45, 1.7, lz * .45 - 1.2], [lx * 2.4, .2, lz * 2.4], [lx * .6, 1.5, lz * .6 - .8], [lx * 2.4, .4, lz * 2.4], 6);
    await wait(RM ? 1.2 : 4.5);
    // 4. Prime: a rift opens silently behind him
    const P = pdPrime(M.root), rift = pdRift(M.root); if (!S.redL) { S.redL = new T.PointLight(0xd8262a, 0, 6, 2); M.root.add(S.redL); }
    const rx = lx * .45, rz = lz * .45; rift.position.set(rx, 1.4, rz); rift.rotation.y = Math.atan2(lx, lz); rift.visible = true;
    pdShot([lx * .5 + 1.6, 1.4, lz * .5 + 1.4], [rx, 1.3, rz]);
    for (let i = 0; i <= 12; i++) { rift.scale.x = Math.max(.001, i / 12); await wait(RM ? 0 : .07); }
    P.e.o.visible = true; P.e.o.position.set(rx, 0, rz); P.e.o.rotation.y = pdYaw(lx - rx, lz - rz);
    await wait(RM ? .4 : 1.2);
    P.on = true; S.redL.intensity = 3.5; AU.noise(1.2, .06, 220, 2, 'bandpass');
    pdShot([rx + (lx - rx) * .5 + 1.2, 1.5, rz + (lz - rz) * .5 + .4], [rx, 1.4, rz]);
    await wait(RM ? .4 : 1.2);
    // Leo turns
    L.o.rotation.y = pdYaw(rx - lx, rz - lz); L.legs[0].rotation.z = L.legs[1].rotation.z = 0; L.o.position.y = 0; L.o.position.set(lx, 0, lz);
    pdShot([lx + (lx - rx) * .3 + .4, 1.6, lz + (lz - rz) * .3 + .3], [rx, 1.6, rz]);
    await say('prime', 'You’re the error.');
    // one shot of red magic, through the chest
    const b = P.arcs[0]; const h = pdWp(P.e.arms[1].hd), ch = [lx, 1.25, lz];
    for (const m of P.arcs) m.visible = false; P.on = false; b.visible = true; b.scale.x = b.scale.z = 3; pdBeam(b, h, ch); AU.sfx('shotE'); pdFlash(); haptic(100);
    const hole = new T.Mesh(new T.CircleGeometry(.07, 20), pdMat('MeshBasicMaterial', { color: 0x120404 })); const ring = new T.Mesh(new T.RingGeometry(.07, .11, 24), pdMat('MeshBasicMaterial', { color: 0xff6a2a }));
    hole.add(ring); ring.position.z = .001; hole.position.set(.17, 1.28, 0); hole.rotation.y = Math.PI / 2; L.body.add(hole); S.hole = hole;
    await wait(.12); b.visible = false; b.scale.x = b.scale.z = 1;
    // he drops, already gone
    pdShot([lx + 1.6, 1.0, lz + 1.4], [lx, .4, lz]);
    for (let i = 0; i <= 8; i++) { L.o.rotation.set(0, L.o.rotation.y, -i / 8 * 1.5); await wait(RM ? 0 : .05); }
    const scorch = pdSiegeSplat(lx, lz, true); const smoke = [];
    for (let i = 0; i < 6; i++) setTimeout(() => { if (!PD.on) return; const m = new T.Mesh(new T.SphereGeometry(.12, 10, 8), pdMat('MeshBasicMaterial', { color: 0x55555c, transparent: true, opacity: .5, depthWrite: false })); m.position.set(lx + .05, .4, lz); S.root.add(m); smoke.push(m); }, i * 280);
    for (let i = 0; i < 50 && !SKIP.on; i++) { for (const m of smoke) { m.position.y += .02; m.scale.multiplyScalar(1.02); m.material.opacity *= .985; } ring.material.color.setHex(i < 30 ? 0xff6a2a : 0x6a2a1a); scorch.material.opacity = Math.max(.25, .85 - i / 60); await wait(.05); }
    // he doesn't look twice: he lifts the body and walks into the rift
    pdShot([rx + 2.4, 1.5, rz + 2.2], [rx, 1.2, rz]);
    L.o.rotation.set(0, P.e.o.rotation.y, -1.57); P.e.arms.forEach(a => { a.a.rotation.z = 1.4; });
    for (let i = 0; i <= 20; i++) { const k = i / 20; const px = lx + (rx - lx) * k, pz = lz + (rz - lz) * k; P.e.o.position.set(px, 0, pz); L.o.position.set(px + Math.cos(P.e.o.rotation.y) * .35, .95, pz - Math.sin(P.e.o.rotation.y) * .35); await wait(RM ? 0 : .09); }
    P.e.o.visible = false; L.o.visible = false; for (const m of smoke) S.root.remove(m);
    for (let i = 12; i >= 0; i--) { rift.scale.x = Math.max(.001, i / 12); await wait(RM ? 0 : .05); } rift.visible = false; S.redL.intensity = 0;
    pdShot([lx * .4, 1.8, lz * .4 - .6], [lx, 0, lz]);
    await wait(RM ? 1 : 2.4);
  });
  if (PD.run !== run) return;
  // 5. another universe
  fd.classList.add('on'); await wait(.8);
  const U = pdUniverse(), P = PD.sg.pr; U.sc.add(P.e.o); P.e.o.visible = true; P.e.o.position.set(0, 0, 6); P.e.o.rotation.y = pdYaw(0, -1); P.e.arms.forEach(a => { a.a.rotation.z = 1.1; });
  for (const m of P.arcs) U.sc.add(m); U.sc.add(P.orb);
  PD.sc = U.sc; PD.where = 'uni'; fd.classList.remove('on');
  await scene(async () => {
    caption('Somewhere else', 'A city that won’t kneel');
    pdShot([0, 1.7, 11], [0, 6, -12], [0, 2.4, 13], [0, 8, -12], 6);
    await wait(RM ? 1 : 3);
    pdShot([1.4, 1.5, 8.2], [0, 1.7, 6]);
    P.on = true; await wait(RM ? .5 : 1.4);
    // he pulls it apart: buildings shear, and everything folds into red light
    pdShot([0, 3, 16], [0, 7, -10]); U.go = 1; AU.noise(3, .08, 160, 1.2, 'lowpass'); AU.sfx('crash', .7);
    await until(() => U.k >= 1 || SKIP.on);
    U.k = 1; pdUniStep(0);
    pdShot([0, 1.6, 9.4], [0, 1.5, 6]); P.on = false;
    await wait(RM ? .4 : 1.2);
    await say('prime', 'I’ll be back for the monkey. And anyone else who thinks they can stop me.');
  });
  if (PD.run !== run) return;
  fd.classList.add('on'); await wait(1);
  PD.sc = null; pdSgShow(false); PD.sg.on = false;
  pdSaveSet({ ch: 4, cp: 0, done: true, ch5: true });
  const el = $('chap'); el.innerHTML = '<div><div class="n">Past Due</div><h2>The end</h2><div class="p">Thanks for playing</div><div class="tap">' + (IN.touch ? 'Tap' : 'Press Enter') + '</div></div>';
  el.classList.remove('hide'); G.scene = true; const t0 = performance.now();
  await until(() => (IN.adv && performance.now() - t0 > 800) || performance.now() - t0 > 9000);
  el.classList.add('hide'); G.scene = false;
  fd.classList.remove('on'); stampTo(showMenu);
}
// Leo sitting at the edge of the hub, looking out
function pdSeat(L, x, z, a) { L.o.visible = true; L.o.position.set(x, -.42, z); L.o.rotation.set(0, pdYaw(Math.cos(a), Math.sin(a)), 0); L.legs[0].rotation.z = L.legs[1].rotation.z = 1.45; L.arms[0].a.rotation.z = L.arms[1].a.rotation.z = -.35; }
// red on the stone (fx_red), or a scorch mark
function pdSiegeSplat(x, z, scorch) {
  const T = R3.T3, t = pdTex(128, 128, (g, w, h) => {
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = Math.random() * (scorch ? 30 : 46), rr = 6 + Math.random() * (scorch ? 22 : 16); g.fillStyle = scorch ? `rgba(${30 + Math.random() * 30},${10 + Math.random() * 10},8,.55)` : `rgba(${120 + Math.random() * 40},${10 + Math.random() * 12},${12 + Math.random() * 10},.85)`; g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, rr, 0, 6.28); g.fill(); }
    if (scorch) { const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 30); gr.addColorStop(0, 'rgba(255,80,30,.9)'); gr.addColorStop(1, 'rgba(255,40,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  });
  const m = new T.Mesh(new T.PlaneGeometry(scorch ? 1.6 : 2.4, scorch ? 1.6 : 2.4), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, .025, z); PD.sg.root.add(m); (PD.sg.splats = PD.sg.splats || []).push(m); return m;
}
// another universe: an original city at night, which Prime takes apart
function pdUniverse() {
  const S = PD.sg, T = R3.T3; if (S.uni) { pdUniReset(); return S.uni; }
  const sc = new T.Scene(); sc.background = new T.Color(0x0b0d18); sc.fog = new T.Fog(0x0b0d18, 18, 70); sc.userData.tm = T.NoToneMapping;
  sc.add(new T.HemisphereLight(0x8090c0, 0x202030, 1.6)); const dl = new T.DirectionalLight(0xffe0c0, 1.2); dl.position.set(-5, 10, 6); sc.add(dl);
  const red = new T.PointLight(0xd8262a, 0, 40, 1.5); red.position.set(0, 6, -6); sc.add(red);
  const win = pdTex(64, 128, (g, w, h) => { g.fillStyle = '#1c2030'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) { g.fillStyle = Math.random() < .55 ? '#ffd890' : '#2a3048'; g.fillRect(x, y, 6, 6); } }, true);
  const ground = new T.Mesh(new T.PlaneGeometry(120, 120), pdMat('MeshStandardMaterial', { color: 0x23252c, roughness: .9 })); ground.rotation.x = -Math.PI / 2; sc.add(ground);
  const plaza = new T.Mesh(new T.CircleGeometry(7, 40), pdMat('MeshStandardMaterial', { color: 0x3a3c44, roughness: .8 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = .01; sc.add(plaza);
  const B = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + (i % 3) * .1, r = 13 + (i % 4) * 6, x = Math.cos(a) * r, z = Math.sin(a) * r - 4; if (z > 8) continue;
    const w = 3 + (i % 3) * 1.4, h = 8 + ((i * 7) % 11) * 2.2, segs = [];
    for (let k = 0; k < 3; k++) { const m = new T.Mesh(new T.BoxGeometry(w, h / 3, w), pdMat('MeshStandardMaterial', { map: win, color: 0xffffff, emissive: 0x000000, roughness: .7 })); m.position.set(x, h / 6 + k * h / 3, z); sc.add(m); segs.push({ m, p0: m.position.clone(), r0: Math.random() * 2 - 1 }); }
    B.push({ segs, d: Math.hypot(x, z + 6) });
  }
  const core = new T.Mesh(new T.SphereGeometry(1, 24, 18), pdMat('MeshBasicMaterial', { color: 0xd8262a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); core.position.set(0, 6, -6); sc.add(core);
  S.uni = { sc, B, core, red, ground, plaza, k: 0, go: 0 }; return S.uni;
}
function pdUniReset() { const U = PD.sg.uni; U.k = 0; U.go = 0; for (const b of U.B) for (const s of b.segs) { s.m.visible = true; s.m.position.copy(s.p0); s.m.rotation.set(0, 0, 0); s.m.scale.setScalar(1); s.m.material.emissive.setHex(0); } U.core.material.opacity = 0; U.core.scale.setScalar(1); U.red.intensity = 0; U.ground.visible = U.plaza.visible = true; }
function pdUniStep(dt) {
  const U = PD.sg && PD.sg.uni; if (!U || !U.go) return; U.k = Math.min(1, U.k + dt / (RM ? 2.5 : 6)); const k = U.k;
  for (const b of U.B) b.segs.forEach((s, j) => {
    const sh = clamp(k * 2.2 - b.d / 60, 0, 1), fold = clamp(k * 2 - .9 - b.d / 80, 0, 1);
    s.m.position.set(s.p0.x + (j - 1) * sh * 1.6 * s.r0 + (U.core.position.x - s.p0.x) * fold, s.p0.y + sh * j * .6 + (U.core.position.y - s.p0.y) * fold, s.p0.z + (U.core.position.z - s.p0.z) * fold);
    s.m.rotation.set(sh * .3 * s.r0, sh * .5 * s.r0, sh * .2 * (j - 1)); s.m.scale.setScalar(Math.max(.001, 1 - fold)); s.m.material.emissive.setRGB(.85 * sh, .05 * sh, .06 * sh); s.m.visible = fold < .99;
  });
  U.core.material.opacity = clamp(k * 1.6 - .3, 0, 1) * (k > .9 ? (1 - k) * 10 : 1); U.core.scale.setScalar(1 + k * 5); U.red.intensity = 6 * Math.sin(k * Math.PI);
  U.ground.visible = U.plaza.visible = k < .97; U.sc.background.setRGB(.043 * (1 - k), .05 * (1 - k), .094 * (1 - k)); U.sc.fog.color.copy(U.sc.background);
}
