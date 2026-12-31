'use strict';
/* Past Due. Chapter 1, A Room to Chill: a taxi from the airport (a cutscene), then the room on
   floor 7, and dinner there until Leo dozes off on the beanbag. Chapter 2, The Knock: the Registry comes for
   Leo's file, and he hides in the room while two of its agents search it.
   It has its own scenes on the 3D renderer and first-person walking in metres. The room itself is the site's own scene (js/pdroomdata.js, loaded only when Past Due starts), drawn the
   way the site draws it (js/pdroom.js). Nothing in the room is clickable: the site's room is for the site. */

const PD = {
  on: false, run: 0, ch: 0, sc: null, cam: null, where: '', x: 0, z: 0, eye: 1.6, yaw: 0, pitch: 0, hr: 18, rate: 0,
  lock: false, free: false, stepT: 0, noLock: false, shot: null, hid: -1
};
const PD_SAVE = () => store.get('pd', { ch: 0, cp: 0, started: false, done: false });
// nothing is saved while a scene is being replayed
const pdSaveSet = o => { if (!PD.rp) store.set('pd', Object.assign(PD_SAVE(), o)); };
LOOK.cabbie = { name: 'Cab driver', skin: '#9c6a46', hair: '#141414', top: '#e9e6dc', top2: '#d6d2c4', legs: '#2c2c34', col: '#ffd23f' };
LOOK.courier = { name: 'Delivery', skin: '#a8714b', hair: '#141414', top: '#d9832b', top2: '#c4731f', legs: '#2c2c34', cap: '#c4731f', col: '#ffb347' };
LOOK.saffron = { name: 'Saffron Table', col: '#e9a23b' };
// The companion is Vox for the whole of Past Due. Paid in Full keeps its own unnamed 'boss';
// Vox is the same figure under his name.
LOOK.vox = Object.assign({}, LOOK.boss, { name: 'Vox' });
LOOK.registry = { name: 'Registry', skin: '#b58a68', hair: '#1c1a1a', top: '#2b2d31', top2: '#25272b', legs: '#2b2d31', col: '#dfe6ee' };
LOOK.agent = { name: 'Registry agent', skin: '#b58a68', hair: '#1c1a1a', top: '#4d5462', top2: '#454c59', legs: '#2b2d31', col: '#dfe6ee' };

// what Vox says, from the site companion's own pool (RUFP) where there's a line for it
const pdPick1 = a => Array.isArray(a) ? a[Math.random() * a.length | 0] : a;
const pdEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- Past Due's own title screen (the app at pastdue/index.html) ---------- */
// the Android app's file, once it's published; until then the Install panel only offers the browser's install
const PD_APK = null;
const PD_CPNAME = [['The taxi', 'The taxi', 'The lobby', 'The lift', 'Floor 7', 'Home'], ['The knock', 'Hiding'], ['The bookshelf', 'The passage', 'Back to the fork'], ['The moon gate', 'Seams in the sky', 'Getting ready'], ['The barricades', 'Pushed back', 'The lookout', 'The last stand', 'The Assessor', 'The far island', 'The seam', 'Goodbye', 'The aftermath']];
function pdMenu() {
  const d = PD_SAVE(), mid = d.started && !d.done, ch = d.ch || 0;
  $('mCont').classList.toggle('hide', !mid);
  $('mContS').textContent = mid ? 'Chapter ' + (ch + 1) + ' · ' + PD_CPNAME[ch][d.cp || 0] : '';
  $('mNewS').textContent = d.done && d.ch5 ? 'All chapters played' : '';
  document.querySelectorAll('[data-act="install"]').forEach(b => b.classList.toggle('hide', !document.querySelector('link[rel="manifest"]')));
  // back from a replayed scene: the Scenes list again
  if (PD.rpBack) { PD.rpBack = false; panel(pdScenesHTML()); }
}
function pdGo(ch, cp) { $('panel').classList.add('hide'); stampTo(() => startChapter(ch, cp, 'pd')); }
function pdMenuAct(a) {
  const d = PD_SAVE();
  if (a && a.startsWith('pdsc:')) { pdRpGo([a.slice(5)]); return true; }
  switch (a) {
    case 'pdcont': pdGo(d.ch || 0, d.cp || 0); return true;
    case 'pdnew': if (d.started && !d.done && !confirm('Start again? Your checkpoint will be replaced.')) return true; pdSaveSet({ ch: 0, cp: 0, started: true, done: false }); pdGo(0, 0); return true;
    case 'pdch1': pdSaveSet({ ch: 0, cp: 0, started: true, done: false }); pdGo(0, 0); return true;
    case 'pdch5': if (!d.ch4) return true; pdSaveSet({ ch: 4, cp: 0, started: true, done: false }); pdGo(4, 0); return true;
    case 'pdch4': if (!d.ch3) return true; pdSaveSet({ ch: 3, cp: 0, started: true, done: false }); pdGo(3, 0); return true;
    case 'pdch3': if (!d.ch2) return true; pdSaveSet({ ch: 2, cp: 0, started: true, done: false }); pdGo(2, 0); return true;
    case 'pdch2': if (!d.ch1) return true; pdSaveSet({ ch: 1, cp: 0, started: true, done: false }); pdGo(1, 0); return true;
    case 'pdch': panel('<h3>Chapters</h3><div class="chl"><button class="chb" data-act="pdch1"><span>Chapter 1</span><b>A Room to Chill</b><small>Floor 7</small></button>' +
      `<button class="chb" data-act="pdch2" ${d.ch1 ? '' : 'disabled'}><span>Chapter 2</span><b>${d.ch1 ? 'The Knock' : 'Locked'}</b><small>${d.ch1 ? 'Floor 7' : 'Play Chapter 1 first'}</small></button>` +
      `<button class="chb" data-act="pdch3" ${d.ch2 ? '' : 'disabled'}><span>Chapter 3</span><b>${d.ch2 ? 'Behind the Bookshelf' : 'Locked'}</b><small>${d.ch2 ? 'The passage and the server room' : 'Play Chapter 2 first'}</small></button>` +
      `<button class="chb" data-act="pdch4" ${d.ch3 ? '' : 'disabled'}><span>Chapter 4</span><b>${d.ch3 ? 'Mandalink Island' : 'Locked'}</b><small>${d.ch3 ? 'Mandalink world' : 'Play Chapter 3 first'}</small></button>` +
      `<button class="chb" data-act="pdch5" ${d.ch4 ? '' : 'disabled'}><span>Chapter 5</span><b>${d.ch4 ? 'The Siege' : 'Locked'}</b><small>${d.ch4 ? 'Mandalink world, at night' : 'Play Chapter 4 first'}</small></button></div>` + '<button class="pbtn" data-act="close">Back</button>'); return true;
    case 'pdscenes': panel(pdScenesHTML()); return true;
    case 'pdscall': pdRpGo(PD_SCN.map(r => r[0])); return true;
    case 'story': panel('<h3>The story</h3><div class="sty"><p>You don’t need to have played Paid in Full.</p><p>Leo is back from Dubai, with nothing owed. Vox lets him stay the night in a quiet room on floor 7.</p><p>By morning the Registry has come for Leo’s file, and the only way out is through the moon gate behind the bookshelf, into Mandalink world, where Sun Wukong lives now.</p><p>Five chapters. Chapter 5, The Siege, is the last.</p></div><button class="pbtn" data-act="close">Back</button>'); return true;
    case 'controls': panel('<h3>Controls</h3><div class="ctl"><div><h4>Keyboard and mouse</h4><p><kbd>WASD</kbd> walk · mouse to look (click to start) · <kbd>Shift</kbd> run<br><kbd>C</kbd> crouch · <kbd>E</kbd> use<br><kbd>Enter</kbd> next line · <kbd>X</kbd> skip scene · <kbd>Esc</kbd> pause</p><p><b>Chapter 5:</b> left click fire · right click aim · <kbd>R</kbd> reload · <kbd>Tab</kbd> or the wheel swaps guns · <kbd>Shift</kbd> sprint · <kbd>Space</kbd> dodge (a roll, or a jump if standing) · <kbd>C</kbd> slide while sprinting · <kbd>V</kbd> shove · <kbd>1</kbd>–<kbd>5</kbd> Wukong’s powers. In the fist fight: left click light, right click heavy, hold <kbd>Q</kbd> block, <kbd>Space</kbd> dodge, <kbd>E</kbd> grab.</p></div><div><h4>Touch</h4><p>Drag on the left half to walk and on the right half to look. <b>Sneak</b> crouches, <b>Action</b> uses. Tap to read on.</p><p>In Chapter 5: Fire (drag it to turn), Aim, Reload, Swap, Shove, Dodge, Slide and Use on the right, and Wukong’s powers in a ring above them. In the fist fight they become Punch, Heavy, Block, Dodge and Grab.</p></div><div><h4>Controller</h4><p>Left stick walk · right stick look · <b>A</b> use · <b>B</b> crouch · <b>Start</b> pause</p></div></div><button class="pbtn" data-act="close">Done</button>'); return true;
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

/* ---------- Scenes: every cutscene, to watch again ----------
   A scene is listed once it has played in this browser (pd-scenes), skipped or not. Replaying one starts its chapter
   at the checkpoint before it with PD.rp set: nothing is saved (pdSaveSet and checkpoint do nothing), and behind a
   black cover, with the sound off, the scenes before it run skipped (pdSeg) and the play between them is passed over
   (pdGate puts things where playing it would have). Then the cover lifts and the scene plays as it does in the game:
   the same cameras, letterbox, music, Skip and reduced motion. When it ends, or is skipped, it's back to the list, or
   on to the next one for Watch all. */
const PD_SCG = ['Prologue', 'Chapter 1 · A Room to Chill', 'Chapter 2 · The Knock', 'Chapter 3 · Behind the Bookshelf', 'Chapter 4 · Mandalink Island', 'Chapter 5 · The Siege', 'The ending', 'After the credits'];
// [id, group, title, chapter, checkpoint to start from], in the order they play
const PD_SCN = [
  ['pro-hq', 0, 'Registry headquarters', 0, 0], ['pro-dubai', 0, 'Dubai', 0, 0], ['pro-find', 0, 'Now find Leo', 0, 0], ['pro-title', 0, 'Past Due', 0, 0],
  ['c1-taxi', 1, 'The taxi from the airport', 0, 1], ['c1-lift', 1, 'Floor four', 0, 3], ['c1-hall', 1, 'The lights on floor 7', 0, 4], ['c1-door', 1, 'The yellow door', 0, 4],
  ['c1-welcome', 1, 'Home', 0, 5], ['c1-pan', 1, 'A knock', 0, 5],
  ['c2-knock', 2, 'The knock', 1, 0], ['c2-dark', 2, 'The lights go out', 1, 0], ['c2-still', 2, 'Don’t move', 1, 1],
  ['c3-shelf', 3, 'The red book', 2, 0], ['c3-deadend', 3, 'Dead end', 2, 2],
  ['c4-wake', 4, 'The moon gate wakes', 3, 0], ['c4-stamp', 4, 'The Stamp', 3, 0], ['c4-arm', 4, 'Mandalink world', 3, 0],
  ['c4-wukong', 4, 'Sun Wukong', 3, 0], ['c4-tag', 4, 'Caught', 3, 0], ['c4-review', 4, 'Your file is under review', 3, 1], ['c4-freeze', 4, 'The freezing spell', 3, 1],
  ['c4-eyes', 4, 'Fiery golden eyes', 3, 2], ['c4-staff', 4, 'The staff bridge', 3, 2], ['c4-lookout', 4, 'Seventy-two transformations', 3, 2],
  ['c5-dusk', 5, 'The ring road at dusk', 4, 0], ['c5-seams', 5, 'Too many seams', 4, 1], ['c5-far', 5, 'The far island', 4, 2], ['c5-hub', 5, 'The last stand', 4, 3],
  ['c5-vance', 5, 'Assessor Vance', 4, 4], ['c5-takeoff', 5, 'He takes off', 4, 4], ['c5-seam', 5, 'The seam', 4, 6], ['c5-noted', 5, 'Noted', 4, 6], ['c5-voxtaken', 5, 'They take Vox', 4, 6], ['c5-file', 5, 'His file', 4, 6], ['c5-down', 5, 'Zero', 4, 6],
  ['c5-badge', 5, 'File escalated', 4, 7], ['c5-run', 5, 'Go, go', 4, 7], ['c5-grip', 5, 'The grip', 4, 7], ['c5-rim', 5, 'At the rim', 4, 7],
  ['e-cell', 6, 'A holding cell', 4, 8], ['e-wake', 6, 'Who they were', 4, 8], ['e-sent', 6, 'Go back', 4, 8], ['e-summit', 6, 'The summit', 4, 8],
  ['p-vox', 7, 'Vox wakes', 4, 20]
];
// the holding cell used to play after the credits (p-wukong); it's part of the ending now (e-cell)
const pdScSeen = () => { const s = store.get('pd-scenes', []); return Array.isArray(s) ? s.map(id => id === 'p-wukong' ? 'e-cell' : id) : []; };
function pdScSeenAdd(id) { const s = pdScSeen(); if (!s.includes(id)) { s.push(id); store.set('pd-scenes', s); } }
function pdScenesHTML() {
  const s = pdScSeen(), esc = pdEsc; let h = '<h3>Scenes</h3><div class="chl scl" id="pdScl">', g = -1, n = 0;
  for (const [id, gi, t] of PD_SCN) {
    if (gi !== g) {
      g = gi; const any = PD_SCN.some(r => r[1] === gi && s.includes(r[0]));
      // a chapter's name stays hidden until something in it has been seen, as on the Chapters list
      h += `<div class="sch">${any || gi === 0 ? PD_SCG[gi] : PD_SCG[gi].split(' · ')[0]}</div>`;
    }
    if (s.includes(id)) { n++; h += `<button class="chb" data-act="pdsc:${id}"><b>${esc(t)}</b></button>`; }
    else h += '<button class="chb" disabled aria-label="Locked scene"><b>Locked</b></button>';
  }
  h += '</div>';
  h += n ? `<button class="pbtn" data-act="pdscall">Watch all<small> · ${n} scene${n > 1 ? 's' : ''}</small></button>` : '<p class="dim">A scene unlocks once you’ve seen it in the game.</p>';
  return h + '<button class="pbtn ghost" data-act="close">Back</button>';
}
// play these scenes, one after another
function pdRpGo(ids) {
  const q = ids.filter(id => PD_SCN.some(r => r[0] === id) && pdScSeen().includes(id)); if (!q.length) return;
  $('panel').classList.add('hide'); pdRpStart(q.shift(), q);
}
function pdRpCover(on) {
  let c = $('pdRpCov');
  if (!c) { c = document.createElement('div'); c.id = 'pdRpCov'; c.setAttribute('role', 'status'); c.innerHTML = '<span>Setting the scene…</span>'; document.body.appendChild(c); }
  c.classList.toggle('hide', !on);
}
function pdRpStart(id, q) {
  const r = PD_SCN.find(x => x[0] === id); if (!r) return pdRpExit();
  PD.rp = { id, q: q || [], live: false, t0: performance.now() }; PD.rpBack = false;
  pdRpCover(true); document.body.classList.add('pdrp');
  startChapter(r[3], r[4], 'pd');
}
// the scenes before the chosen one, skipped; the chosen one, played as it is
async function pdSeg(id, fn) {
  const rp = PD.rp;
  if (!rp) { await fn(false); pdScSeenAdd(id); return; }
  if (id !== rp.id || rp.live) return fn(true);
  rp.live = true; pdRpLive();
  await fn(false);
  pdRpDone(); throw FAILSYM;
}
const pdScene = (id, body) => pdSeg(id, ff => scene(async () => { if (ff) SKIP.on = true; await body(); }));
// the play between two scenes: in a replay, it's passed over
function pdGate(fn, ff) { if (PD.rp && !PD.rp.live) { if (ff) ff(); return Promise.resolve(); } return until(fn); }
// the cooking, done in a moment: each step's own action, in order, until it reaches st
function pdCookTo(st) { for (let i = 0; i < 24 && PD.cook && PD.cook.st !== st; i++) { const p = pdCookPrompt(() => true); if (!p) break; p.fn(); } }
// while a replay is getting to its scene: every wait, line and card runs straight through, silently
function pdRpStep() {
  const rp = PD.rp; if (!rp || rp.live) return;
  G.scene = true; SKIP.on = true; IN.adv = true; if (AU.out) AU.out.gain.value = 0;
  if (performance.now() - rp.t0 > 120000) { toast('That scene couldn’t be set up.'); pdRpDone(); }
}
function pdRpLive() {
  G.scene = false; SKIP.on = false; IN.adv = false; AU.apply(); hideDlg(); clearTimeout(bark.t); clearTimeout(toast.t);
  for (const id of ['phone', 'chap']) $(id).classList.add('hide');
  for (const id of ['cap', 'bark', 'toast']) $(id).classList.add('out');
  pdRpCover(false);
}
function pdRpDone() {
  const rp = PD.rp; if (!rp) return;
  PD.rp = null; PD.run++; G.run++; abortWaits(); pdRpCover(true);
  const next = rp.q.find(id => pdScSeen().includes(id)), rest = next ? rp.q.slice(rp.q.indexOf(next) + 1) : [];
  // a moment for what the scene's chapter was doing to wind down first
  setTimeout(() => { if (next) { pdStop(true); pdRpStart(next, rest); } else pdRpExit(); }, 80);
}
function pdRpExit() { PD.rp = null; PD.rpBack = true; showMenu(); }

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
    'body.pd #dlgT{white-space:pre-line}' +
    '#pdMeter{position:fixed;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:14px;z-index:3;pointer-events:none;font:600 11px Barlow,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.7)}' +
    '#pdMeter>div{display:flex;align-items:center;gap:6px}#pdMeter i{display:block;width:74px;height:5px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}#pdMeter b{display:block;height:100%;width:0;background:#cfe3ff;transition:width .1s}' +
    '#pdMeter .hot b{background:#ff6a55}#pdMeter .hot{color:#ffb0a4}body:not(.pd) #pdMeter,body.cine #pdMeter,body.paused #pdMeter{display:none}' +
    '#pdBal{position:fixed;right:calc(14px + env(safe-area-inset-right));top:calc(58px + env(safe-area-inset-top));z-index:3;pointer-events:none;padding:7px 12px 8px;border-radius:12px;background:rgba(12,14,20,.78);border:1px solid rgba(255,255,255,.12);font:600 11px Barlow,sans-serif;color:#fff;text-align:right}' +
    '#pdBal small{display:block;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.55)}#pdBal b{display:block;font:700 15px Barlow,sans-serif;color:#ff8a78;font-variant-numeric:tabular-nums}#pdBal.tick b{animation:pdBalT .5s}' +
    '@keyframes pdBalT{from{color:#fff}to{color:#ff8a78}}body:not(.pd) #pdBal,body.paused #pdBal,#pdBal.cine{display:none}#pdBal.hide{display:none}' +
    '@media (max-width:520px){#pdBal{top:calc(96px + env(safe-area-inset-top))}}' +
    '#pdFlash{position:fixed;inset:0;background-color:#f4f8ff;opacity:0;pointer-events:none;z-index:6;transition:opacity .12s}#pdFlash.on{opacity:.92}' +
    // the last caption after the credits: the four characters only, so the font is just those four (Noto Serif SC, OFL)
    "@font-face{font-family:PDSage;font-weight:900;src:url(data:font/woff2;base64,d09GMgABAAAAAAVkABIAAAAACagAAAUGAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGYFeGx4cQAZgP1NUQVQqAFQRCAqGRIVBCw4AATYCJAMSBCAFhBQHIAwHFyQYDhvbB8jE4P9P+zn3BtqkYKqsSjh0uyCzFNo+82/h/M+laqZAfArmRSk35r/MvYQD3LXxsFjBgvQVFItdZBesY8lmECmigwDCV14FA6zC4spGpMrH2wwIVtuUegRrpCYtUvVSkxSpBmmfCcFgoQrp+lCMwCQE1oSU1wsuYNUE40DTT1EYH/7QMmB3JILlMdYthgeLsp0Acc4DTbei8XRuBcDQylUyrVzVp1UozTaz0YSQ4sEf/iw2qYcDBhWr0wmF9/izkb0k7eHiYGkwKoyR3sugf6ZngQlQC6gFcBWxGulGPEmMURQFh5aw6ZnhP2a6qKxX+ZWSmpoS5EKypZa2OOcxXYypJLCXRdgr9FLU18OBdS3AWSB4hB3+oMaqNX0kB6qWB/GhZx0Lelgokp5GdjOQK3sF4BxZt6RlZFtIW9iW2mWPlh5x/rz3x93f7f629xQY5VQTEKcTIg4/evSBoJeY/wCQiUOAEQLTQi/r27AYNE3TbKGQwecL3EQCgUjE5wn5rvwmtitLpxYqlexxIpWKpbavWjWK4tHtAwMDA00eJ19KBgcHm+UtTat2jnr5U6/X0NBQCx9CsXX6vkuPwlbxhGJR0/R9ly6FreK5iEUTp7ewq3K2HRlz2EYCHWsjbXDim2eDzQMNHblAeN66bciGDgofTRwauLTx4s30zYPh0pcvf2o6b5EtlDNTQiGbFKtWjcJGXA8h0rX9S6advMnj0fKxf0n+Wuqf5ZjUdS3LER92o2NSlqPrWnyWA9UW7oWRurUrD46LLd9quFv6bZieI/gnreDE4sDXhvOHU6du826pmj6hLSnPeHj+C+/A9JUR7+edPRFryPLvWqi+gpvXPGNzfB9OdL8zByeX/ybJEa+Z+A8SZizBwK+h+V5vefP1N5eL/Ya5kW7WCb89WQ7rvJN9M2Mn9Vcs21lxzP8q/dTiSOCVpM9XTnJoNMF8XW7pkqYU29qiQyOOsKuQcHw4bj5nx3m95dn0p93m4uYxVuHP/ajPWxp5LtOoka+rVwfwyzPzJjVH9k0uWxqygpMXFEOUrJPiTTnzbX2nemcFG8dkLptdudp/H3XVBJ8bbeXsRk8/c8McOn50gWLduuixg4602lvCiO0B77u2LQjoahkWUbK882LigKeJ8C8mFM5Y5vZ/7WFH/CSRFi+fJuXmiDsmrnezcr8nBlFgV039ytx+99QK/86i2CrX+vDVX9w5j9z6mTWT/MVXAQAgeBv338rZNu5UjyjzNYem/2qK/nJn68X4ob9sP35ifvyXb2QPu8MG6mf4JcbUL78A/LOfmJ/T+ca3YQEgXAq8ZR+g/4IXfOAL7/4ii9Ih53eZ6Hh4mPI+zQyu7G8l2bmCIJj4KCgICU9BIxsPVxn9Cia6YVKwMAKVciGS4ZUnBAJAfIr4gAcgHwZIIYceLVBCCzU06PPb+2CBHemIkfiZYYESJqhghgl9MEALee1tO5SIhhk2qFENM/rMnzZACRu0UKEBBYiCh+ZWxi6jEPwkiEc0YhGLBEShFHHIgIYc5H3MGFkYh/vpDBgh5UHJpVVQYhyHc5AMMQXoaktQgxqUIGNZwnqvGv1low11VSKDRNaUZEMhR9j01bGIQwqi0ofjkQgJ8qCAGbLlGUMPE5dgrBuMhrQforebNiIGYTxHP45LzlOIh/PeWeKcfZSxGMQF5NUXwW2UfXn9OXri7WIIex9oC8QIRCRE) format('woff2')}" +
    '#pdSage{position:fixed;left:50%;bottom:calc(13vh + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:12;text-align:center;pointer-events:none;width:calc(100vw - 32px);transition:opacity 1.4s;animation:pdSageIn 1.4s ease-out}' +
    '#pdSage b{display:block;font:900 clamp(52px,15vw,120px)/1.05 PDSage,"Noto Serif SC",serif;letter-spacing:.08em;color:#ffd75a;text-shadow:0 0 18px rgba(255,190,60,.75),0 0 46px rgba(255,140,0,.45),0 3px 0 #5a3400}' +
    '#pdSage span{display:block;margin-top:8px;font:600 13px Barlow,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#f3e3b6}#pdSage.hide{display:none}' +
    '@keyframes pdSageIn{from{opacity:0;letter-spacing:.3em}to{opacity:1}}@media (prefers-reduced-motion:reduce){#pdSage{animation:none}}';
  document.head.appendChild(st);
  const d = document.createElement('div'); d.id = 'pdHint'; d.className = 'hide'; document.body.appendChild(d);
  const fl = document.createElement('div'); fl.id = 'pdFlash'; document.body.appendChild(fl);
  const sg = document.createElement('div'); sg.id = 'pdSage'; sg.className = 'hide'; sg.innerHTML = '<b lang="zh">齐天大圣</b><span>Great Sage, Equal of Heaven</span>'; document.body.appendChild(sg);
  const me = document.createElement('div'); me.id = 'pdMeter'; me.className = 'hide'; me.innerHTML = '<div id="pdmN">Noise<i><b></b></i></div><div id="pdmS">Seen<i><b></b></i></div>'; document.body.appendChild(me);
  document.addEventListener('pointerlockerror', () => { PD.noLock = true; });
}
async function pdStart(i, cp) {
  abortWaits(); const run = ++G.run; PD.run = run;
  hideOverlays(); hideDlg(); G.mode = 'play'; G.paused = false; G.failed = false; G.won = false; G.scene = false; G.flags = {}; G.ch = i; G.cp = cp || 0; G.card = null; G.level = null; SKIP.on = false; G.free = false; G.memory = false;
  document.body.classList.remove('cine', 'carded', 'menu', 'paused'); document.body.classList.add('pd');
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
function pdStop(keepRp) {
  // left in the middle of a replay (Quit to title): back to the Scenes list
  if (PD.rp && !keepRp) { PD.rp = null; PD.rpBack = true; }
  if (!keepRp) { document.body.classList.remove('pdrp'); if ($('pdRpCov')) pdRpCover(false); AU.apply(); }
  if (!PD.on) return; PD.on = false; PD.free = false; PD.sc = null; pdLofi(false); pdHomeDrop(); pdBal(null); PD.taxi = null; PD.still = false; if (PD.sg) pdSgShow(false); clearInterval(PD.knockT); IN.sneak = false;
  document.body.classList.remove('pd'); if ($('pdHint')) $('pdHint').classList.add('hide');
}
function pdCam() {
  if (PD.cam) return; const T = R3.T3;
  PD.cam = new T.PerspectiveCamera(68, 1, .05, 600); PD.cam.rotation.order = 'YXZ';
}
// the canvas textures drawn here are sRGB, like the site's
function pdTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = R3.ctex(c, rep); t.userData.cv = c; return t; }
const pdYaw = (dx, dz) => Math.atan2(-dz, dx); // the models' forward is +x
// contact shadows: a soft dark patch under everything that stands on a floor (furniture, crates, plinths), so nothing
// looks pasted on. One instanced mesh per call; measured once from the meshes' boxes, so it suits things that don't move.
let PD_BLOBT = null, PD_HALOT = null;
function pdContact(root, o = {}) {
  const T = R3.T3, fy = o.y || 0, skip = o.skip || (() => false), maxW = o.maxW || 2.6, list = [], bx = new T.Box3();
  root.updateMatrixWorld(true);
  root.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || !m.visible || skip(m) || (m.userData && m.userData.noBlob)) return;
    const mt = m.material; if (!mt || mt.transparent || mt.isMeshBasicMaterial || (Array.isArray(mt) && mt.every(x => x.isMeshBasicMaterial))) return;
    for (let p = m.parent; p; p = p.parent) if (!p.visible) return;
    bx.setFromObject(m); const w = bx.max.x - bx.min.x, d = bx.max.z - bx.min.z, h = bx.max.y - bx.min.y;
    if (bx.min.y < fy - .03 || bx.min.y > fy + (o.lift || .08) || h < (o.minH || .12) || w > maxW || d > maxW || w < .03 || d < .03) return;
    list.push([(bx.min.x + bx.max.x) / 2, (bx.min.z + bx.max.z) / 2, w, d, Math.min(1, .6 + h * .4)]);
  });
  if (!list.length) return null;
  return pdBlobs(o.par || root, list, fy, o.a || .55, o.spread || 1.15);
}
// soft dark patches at [x, z, width, depth, strength], on a floor at height fy: one instanced draw
function pdBlobs(par, list, fy, a, k) {
  const T = R3.T3;
  if (!PD_BLOBT) PD_BLOBT = pdTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.35, 'rgba(0,0,0,.82)'); r.addColorStop(.7, 'rgba(0,0,0,.3)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const geo = new T.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const mat = new T.MeshBasicMaterial({ map: PD_BLOBT, color: 0xffffff, transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor = vec4(0.0, 0.0, 0.0, diffuseColor.a * vBlobA);').replace('#include <common>', '#include <common>\nvarying float vBlobA;'); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float blobA; varying float vBlobA;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vBlobA = blobA;'); };
  mat.customProgramCacheKey = () => 'pdblob';
  const im = new T.InstancedMesh(geo, mat, list.length), m4 = new T.Matrix4(), ba = new Float32Array(list.length);
  list.forEach(([x, z, w, d, s], i) => { m4.makeScale(w * k + .08, 1, d * k + .08).setPosition(x, fy + .003, z); im.setMatrixAt(i, m4); ba[i] = s; });
  geo.setAttribute('blobA', new T.InstancedBufferAttribute(ba, 1));
  im.renderOrder = 1; im.frustumCulled = false; im.userData.noGrit = true; im.userData.noBlob = true; im.castShadow = im.receiveShadow = false;
  par.add(im); return im;
}
// a person from the game's own builder, at a size in metres
function pdPerson(look, h, par) {
  const was = R3.dynGroup, hold = new R3.T3.Group(); R3.dynGroup = hold; const e = R3.person({ look }); R3.dynGroup = was;
  e.o.scale.setScalar((h || 1.78) / 1.8 / M8); (par || PD.room.root).add(e.o); e.o.traverse(o => { o.castShadow = true; }); return e;
}

/* ---------- the room: the site's scene, and what moves in it ---------- */
function pdRoomInit() {
  if (PD.room) return; const T = R3.T3;
  const root = pdRoomLoad(T, R3.rnd, PD_ROOM.scene); const R = PD.room = { root, eggs: {}, lights: {}, list: [] };
  root.userData.tm = T.NoToneMapping; root.userData.sh = true; root.userData.gritCls = 'room';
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
  // contact shadows under the room's furniture, measured before anyone moves in (the door swings, so it's left out)
  R.blob = pdContact(root, { skip: m => { for (let p = m; p; p = p.parent) if (p === R.door) return true; return false; } });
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
  // the Registry: the seal on the door, the seams they step out of, two agents and the light of where they're looking
  R.reg = pdRegistryBuild();
  R.kit = pdKitBuild();
}
// the kitchenette: a counter with a hob, a chopping board and a sink, cupboards over it, a small fridge; and what's
// cooked on it (an onion, the pan, the rice, the eggs, the plate). Drawn plainly, from boxes and canvases.
function pdKitBuild() {
  const T = R3.T3, R = PD.room, g = new T.Group(); R.root.add(g); const K0 = PD_KIT, y = K0.top;
  const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .6 }, o || {}));
  const box = (w, h, d, m, x, yy, z, p) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, yy, z); (p || g).add(b); return b; };
  const white = mat(0xeeeeea), steel = mat(0xb8bcc2, { metalness: .7, roughness: .3 });
  // the mini fridge, door facing the room
  const [f0, f1, f2, f3] = K0.fridge, fx = (f0 + f2) / 2, fz = (f1 + f3) / 2;
  box(f2 - f0, .82, f3 - f1, white, fx, .41, fz); box(.22, .03, .02, steel, fx + .1, .62, f3 + .012);
  R.fridgeDoor = box(f2 - f0 - .02, .78, .025, white, fx, .41, f3 + .013); R.fridgeDoor.userData.p0 = R.fridgeDoor.position.clone();
  // the hot plate, its glowing ring, and the board
  const [hx, hz] = K0.hob, out = new T.Group(); out.visible = false; g.add(out);   // the hot plate and the board live in the desk drawer until he sits down to cook
  box(.34, .045, .3, mat(0x1b1c20, { roughness: .3 }), hx, y + .022, hz, out); box(.03, .012, .03, steel, hx + .12, y + .05, hz + .12, out);
  const ringM = new T.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0 }); const flame = new T.Mesh(new T.TorusGeometry(.08, .01, 6, 24), ringM); flame.rotation.x = Math.PI / 2; flame.position.set(hx, y + .05, hz); g.add(flame);
  const [bx, bz] = K0.board; box(.32, .022, .22, mat(0xc49a62), bx, y + .011, bz, out);
  const pan = new T.Group(); const pb = new T.Mesh(new T.CylinderGeometry(.13, .11, .05, 20), mat(0x26272b, { metalness: .5, roughness: .4 })); pan.add(pb);
  const hd = new T.Mesh(new T.BoxGeometry(.2, .02, .03), mat(0x26272b)); hd.position.x = .2; pan.add(hd);
  const fill = new T.Mesh(new T.CylinderGeometry(.11, .11, .01, 20), mat(0xc8a26a)); fill.position.y = .02; fill.visible = false; pan.add(fill);
  pan.position.set(hx, y + .075, hz); pan.visible = false; g.add(pan);
  const onion = new T.Mesh(new T.SphereGeometry(.045, 12, 10), mat(0xc9a3c4)); onion.position.set(bx, y + .065, bz); onion.visible = false; g.add(onion);
  const bits = []; for (let i = 0; i < 8; i++) { const b = box(.025, .015, .025, mat(0xe8d7e6), bx - .06 + (i % 4) * .03, y + .03, bz - .03 + Math.floor(i / 4) * .05); b.visible = false; bits.push(b); }
  const items = [box(.07, .09, .07, mat(0xd4473a), bx + .26, y + .045, bz + .02), box(.11, .09, .07, mat(0xefe6d2), bx + .4, y + .045, bz + .02), box(.09, .05, .07, mat(0xf3efe4), bx + .4, y + .025, bz - .1)]; items.forEach(i => i.visible = false);
  const plate = new T.Group(); const pl = new T.Mesh(new T.CylinderGeometry(.12, .09, .02, 24), white); plate.add(pl);
  const food = new T.Mesh(new T.CylinderGeometry(.085, .09, .03, 18), mat(0xd9a441)); food.position.y = .022; plate.add(food);
  const egg = new T.Mesh(new T.CylinderGeometry(.04, .04, .012, 14), mat(0xfff6dc)); egg.position.set(.03, .042, .02); plate.add(egg);
  plate.position.set(K0.plate[0], y + .035, K0.plate[1]); plate.visible = false; R.root.add(plate);
  const smT = pdTex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(80,80,80,.7)'); gr.addColorStop(1, 'rgba(80,80,80,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const smoke = []; for (let i = 0; i < 8; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: smT, transparent: true, opacity: 0, depthWrite: false })); sp.scale.setScalar(.3); sp.position.set(hx, y + .1, hz); g.add(sp); smoke.push({ sp, t: i / 8 }); }
  return { g, out, flame, pan, fill, onion, bits, items, plate, smoke, burn: 0, plateOn: false };
}
function pdKitReset() {
  const K = PD.room.kit; K.out.visible = false; K.flame.material.opacity = 0; K.pan.visible = false; K.fill.visible = false; K.onion.visible = false; K.bits.forEach(b => b.visible = false); K.items.forEach(i => i.visible = false);
  K.plate.visible = false; K.plateOn = false; if (K.plate.parent !== PD.room.root) PD.room.root.add(K.plate); K.plate.scale.setScalar(1); K.plate.rotation.set(0, 0, 0); K.plate.position.set(PD_KIT.plate[0], PD_KIT.top + .035, PD_KIT.plate[1]);
  K.burn = 0; K.smoke.forEach(s => s.sp.material.opacity = 0); K.fill.material.color.setHex(0xc8a26a); PD.room.fridgeDoor.rotation.y = 0; PD.room.fridgeDoor.position.copy(PD.room.fridgeDoor.userData.p0);
  PD.cook = null;
}
function pdKitStep(dt) {
  const K = PD.room.kit; if (!K) return;
  K.flame.material.opacity += ((K.pan.visible && PD.cook && PD.cook.fire ? .9 : 0) - K.flame.material.opacity) * Math.min(1, dt * 6);
  if (!RM && K.flame.material.opacity > .1) K.flame.scale.setScalar(1 + Math.sin(G.time * 30) * .06);
  for (const s of K.smoke) { if (K.burn > 0) { s.t = (s.t + dt * .5) % 1; s.sp.position.set(PD_KIT.hob[0] + Math.sin(s.t * 9) * .05, PD_KIT.top + .12 + s.t * .9, PD_KIT.hob[1]); s.sp.scale.setScalar(.15 + s.t * .5); s.sp.material.opacity = (1 - s.t) * .55 * Math.min(1, K.burn); } else s.sp.material.opacity = Math.max(0, s.sp.material.opacity - dt); }
  if (K.burn > 0 && PD.cook && !PD.cook.burning) K.burn = Math.max(0, K.burn - dt * .3);
  // the timed stir: the pan heats (slower under reduced motion), and the objective shows how close it is to catching
  const C = PD.cook;
  if (C && C.st === 'stir' && PD.seat && !G.paused && !G.scene) {
    C.heat += dt * (RM ? .13 : .2);
    const n = Math.min(5, Math.floor(C.heat * 5)); G.obj = `Stir before it catches · ${Math.max(0, 2 - C.n)} more  ${'▮'.repeat(n)}${'▯'.repeat(5 - n)}`;
    if (C.heat >= 1) { C.st = 'off'; C.burning = true; C.burnt = true; K.burn = 1.2; K.fill.material.color.setHex(0x2a1d12); AU.voice(90, .25, 'sawtooth', .04); bark('vox', 'Leo. The pan', 2.4); G.obj = 'It caught. Take the pan off and start again'; }
  }
}
// the desk's right half, cleared for cooking: the stack of papers and the voicemail go on top of the mini fridge,
// the desk phone to the empty left end; put back the way they were when the room is reset
function pdDeskClear(on) {
  const R = PD.room, T = R3.T3;
  if (!R.deskMv) {
    R.deskMv = []; const bx = new T.Box3(), c = new T.Vector3(), sz = new T.Vector3(); R.root.updateMatrixWorld(true);
    const kit = new Set(); if (R.kit) { R.kit.g.traverse(o => kit.add(o)); R.kit.plate.traverse(o => kit.add(o)); }
    const tops = new Set(); R.root.traverse(o => { if (!o.isMesh || kit.has(o)) return; bx.setFromObject(o); bx.getCenter(c); bx.getSize(sz);
      if (c.y < .77 || c.y > 1.0 || sz.x > .5 || sz.z > .5) return;
      let d = null; if (c.x > -2.48 && c.x < -2.05 && c.z > -4.5 && c.z < -3.95) d = [.65, .03, -.4]; else if (c.x > -2.8 && c.x < -2.5 && c.z > -4.26 && c.z < -3.94) d = [-.96, 0, .12];
      if (!d) return; let top = o; while (top.parent && top.parent !== R.root && !top.parent.userData.egg && top.parent.children.length === 1) top = top.parent; if (tops.has(top)) return; tops.add(top);
      R.deskMv.push({ o: top, p0: top.position.clone(), d }); });
  }
  for (const m of R.deskMv) {
    m.o.position.copy(m.p0); if (!on) continue;
    const w = new T.Vector3(); m.o.getWorldPosition(w); w.x += m.d[0]; w.y += m.d[1]; w.z += m.d[2]; m.o.parent.worldToLocal(w); m.o.position.copy(w);
  }
  R.deskOn = on;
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
  R.leo.o.visible = false; R.courier.o.visible = false; pdLofi(false); clearInterval(PD.knockT); pdPassReset(); if (R.kit) pdKitReset();
  Object.assign(F, { tgt: null, route: null, face: null, act: null, actT: 0, cr: 0, crW: 0, hold: 0 }); F.e.o.visible = true;
  if (F.e.o.parent !== R.root) R.root.add(F.e.o);
  pdDubaiDrop(); pdHqDrop();
  document.body.classList.remove('sgboss'); PD.sc = R.root; PD.where = 'room'; PD.area = 'room'; PD.still = false; PD.tp = false; PD.duel = null; PD.fovK = 1; PD.roll = 0; PD.shake = 0; pdBlur(false); PD.hid = -1; PD.shot = null; PD.lock = true; PD.free = false; PD.seat = false; if (R.deskOn) pdDeskClear(false); PD.eye = 1.6; PD.gy = 0; PD.hop = null; PD.pitch = 0; IN.sneak = false; PD.autoSn = null;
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
// Leo's speakers: "Chills" by Holizna (CC0, MUSIC.md), looped on its exact length; the score rests while they play.
// If the file can't be loaded, the old synthesised loop (pdLofiSynth) plays instead.
function pdLofi(on) {
  const a = AU.ac; AU.spk = !!on && !!a;
  if (!on) { const l = PD.lofi; PD.lofi = null; if (l && a) { l.bus.gain.cancelScheduledValues(a.currentTime); l.bus.gain.setValueAtTime(l.bus.gain.value, a.currentTime); l.bus.gain.linearRampToValueAtTime(0, a.currentTime + .8); clearInterval(l.timer); setTimeout(() => { try { if (l.src) l.src.stop(); if (l.crackle) l.crackle.stop(); l.bus.disconnect(); } catch (e) { /* gone */ } }, 1000); } return; }
  if (PD.lofi || !a) return;
  const bus = a.createGain(); bus.gain.setValueAtTime(0, a.currentTime); bus.gain.linearRampToValueAtTime(.5, a.currentTime + 1.5); bus.connect(AU.fx);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; lp.connect(bus);
  const L = PD.lofi = { bus, timer: null, crackle: null, src: null };
  AU.af('lofi-room').then(buf => {
    if (PD.lofi !== L) return;
    if (buf) { lp.frequency.value = 5200; L.src = AU.afLoop('lofi-room', buf, lp); return; }
    Object.assign(L, pdLofiSynth(a, lp));
  });
}
function pdLofiSynth(a, lp) {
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
  return { timer, crackle };
}

/* ---------- the taxi from the airport ---------- */
function pdTaxiBuild() {
  const T = R3.T3, sc = new T.Scene(), S = { sc, move: [], v: 0, d: 0 };
  sc.userData.tm = T.ACESFilmicToneMapping; sc.userData.exp = 1.05;
  sc.background = pdTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2B2660'); gr.addColorStop(.55, '#7A4A78'); gr.addColorStop(1, '#F28C5B'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  sc.fog = new T.Fog(0x7a5a78, 40, 230);
  sc.add(new T.HemisphereLight(0xffd8c0, 0x2a2238, 1.3)); const sun = new T.DirectionalLight(0xffa860, 1.6); sun.position.set(-40, 18, -60); sc.add(sun);
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
  // the street is one group (road, kerbs, ground, buildings, lamps), laid out twice over a 320 m stretch, that moves
  // past as one and jumps back a stretch at a time: nothing on it slides against anything else. Traffic moves on its own.
  const PER = 320, st = new T.Group(); sc.add(st); S.st = st; S.per = PER;
  const roadT = pdTex(128, 512, (g, w, h) => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = '#d8d4c4'; for (let y = 0; y < h; y += 128) { g.fillRect(w / 2 - 2, y, 4, 64); } g.fillRect(4, 0, 3, h); g.fillRect(w - 7, 0, 3, h); }, true);
  roadT.repeat.set(1, 45); const road = new T.Mesh(new T.PlaneGeometry(14, 720), R3.ahead(std(0xffffff, { map: roadT, roughness: .9 }), 2)); road.rotation.x = -Math.PI / 2; road.position.z = 20 - 360; st.add(road);   // one dash every 16 m, so a stretch of 320 m holds a whole number
  for (const sx of [-1, 1]) { const pv = new T.Mesh(new T.BoxGeometry(5, .16, 720), std(0x5a5650)); pv.position.set(sx * 9.5, .08, 20 - 360); st.add(pv); }
  const ground = new T.Mesh(new T.PlaneGeometry(400, 760), std(0x3a3a34)); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, 20 - 360); st.add(ground);
  const facade = (lit, base) => pdTex(128, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 8; y < h - 8; y += 22) for (let x = 8; x < w - 8; x += 20) { const on = Math.random() < lit; g.fillStyle = on ? (Math.random() < .7 ? '#ffd79a' : '#cfe6ff') : 'rgba(20,24,36,.85)'; g.fillRect(x, y, 12, 13); } }, true);
  const facs = [facade(.35, '#8a8178'), facade(.3, '#6e7480'), facade(.4, '#9a8a74'), facade(.25, '#5e5a66')];
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (const sx of [-1, 1]) for (let z = 20; z > 20 - PER + 14; z -= rnd(14, 22)) {
    const w = rnd(10, 16), d = rnd(10, 14), h = rnd(9, 38), t = facs[Math.random() * 4 | 0].clone(); t.needsUpdate = true; t.repeat.set(w / 12, h / 22);
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), std(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 }));
    m.position.set(sx * (16 + w / 2 + rnd(0, 4)), h / 2, z); st.add(m); const m2 = m.clone(); m2.position.z -= PER; st.add(m2);
  }
  const lampM = new T.MeshBasicMaterial({ color: 0xffd9a0 }), poleM = std(0x2a2c30);
  for (const sx of [-1, 1]) for (let z = 10; z > 10 - 2 * PER; z -= 26.667) {   // 12 to a stretch
    const g = new T.Group(); const p = new T.Mesh(new T.CylinderGeometry(.08, .1, 7, 6), poleM); p.position.y = 3.5; g.add(p);
    const arm = new T.Mesh(new T.BoxGeometry(1.6, .08, .08), poleM); arm.position.set(-sx * .8, 7, 0); g.add(arm);
    const hd = new T.Mesh(new T.BoxGeometry(.5, .12, .25), lampM); hd.position.set(-sx * 1.5, 6.9, 0); g.add(hd);
    g.position.set(sx * 7.6, 0, z); st.add(g);
  }
  // traffic: cars and autos in both directions
  const veh = (col, auto) => { const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(auto ? 1.4 : 1.8, auto ? 1.5 : 1.1, auto ? 2.6 : 4.2), std(col, { roughness: .5 })); b.position.y = auto ? .95 : .75; g.add(b);
    if (!auto) { const c = new T.Mesh(new T.BoxGeometry(1.6, .6, 2.2), std(0x1a1e26, { roughness: .2 })); c.position.y = 1.55; g.add(c); }
    const tl = new T.Mesh(new T.BoxGeometry(auto ? 1.2 : 1.6, .15, .05), new T.MeshBasicMaterial({ color: 0xff4030 })); tl.position.set(0, auto ? .7 : .8, (auto ? 1.3 : 2.1) + .03); g.add(tl); return g; };
  S.cars = [];
  // lanes, so nothing ever overlaps: the taxi keeps x 0 to itself; the lane to its left (x -3.6) and the two oncoming
  // lanes (x 3.1 and 5.4) are each wide enough for a car, and everything in one lane moves at that lane's one speed
  [[-3.6, -30, 0xcfd2d6, 0, 11], [-3.6, -95, 0x2a3550, 0, 11], [-3.6, -150, 0x3a8a4a, 1, 11], [3.1, -10, 0xb03030, 0, -12], [5.4, -60, 0x3a8a4a, 1, -10], [-3.6, -210, 0xe9e6dc, 0, 11], [3.1, -140, 0x6a6f78, 0, -12]].forEach(([x, z, c, a, v]) => { const g = veh(c, a); if (v < 0) g.rotation.y = Math.PI; g.position.set(x, 0, z); sc.add(g); S.cars.push({ g, v }); });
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
  pdTaxiExtras(S);
  return S;
}
function pdTaxiStep(dt) {
  const S = PD.taxi; if (!S) return;
  // reduced motion: the street holds still outside the windows
  if (RM) return;
  S.v = S.stop ? Math.max(0, S.v - dt * 7) : Math.min(14, S.v + dt * 5);
  const dz = S.v * dt; S.d += dz;
  S.st.position.z += dz; if (S.st.position.z >= S.per) S.st.position.z -= S.per;   // the whole street, together
  for (const m of S.move) { m.position.z += dz; if (m.position.z > 30) m.position.z -= 330; }   // the red light, once it's behind
  for (const c of S.cars) { if (c.ahead) { c.g.position.z -= (c.v - S.v) * dt; if (c.g.position.z < -120) c.g.visible = false; continue; } c.g.position.z += dz - c.v * dt * S.v / 14; if (c.g.position.z > 40) c.g.position.z -= 300; if (c.g.position.z < -280) c.g.position.z += 300; }
  S.cab.position.y = Math.sin(G.time * 9) * .006 * (S.v / 14);
}

/* ---------- Chapter 1: the way home ----------
   Leo is already being looked for. Four short beats on the way up to floor 7, each teaching one piece of Chapter 2's
   hiding, with clear warnings and a long grace before anything counts: the taxi at a red light (get down: low is out of
   sight), the lobby (where the agent is looking shows on the floor; stay low behind the sofas and the planter, move
   when he turns to the desk), the lift stopping on four, which nobody pressed (a front corner by the doors can't be seen
   from outside), and floor 7 with its lights going out one by one (noise: creep, don't run). One scene holds the lobby
   (round the origin), the lift (x 40) and floor 7's hall (x 80). Being seen or heard only restarts that beat. */
const PD_HM = {
  see: { r: 9.5, a: .42, near: 1.2, grace: 1.3 },
  // the lobby: [x0, z0, x1, z1, tall]; low things hide Leo only while he's crouched behind them, tall ones always do
  lobby: [[-5.6, -3, -4.4, 1, 0], [-1.4, 1.7, 1.4, 2.5, 0], [2.4, -2.6, 3.2, .2, 0], [3.9, -1.6, 4.5, -.8, 0], [.5, -3.6, 1.1, -3.0, 1], [-.6, -.3, .6, .3, 0], [-5.95, -4.95, 5.95, -4.7, 1]],
  ag: [-3.6, -1.2],
  // where the lobby's agent looks, in turn: the point he faces, for how long, and how far his head sweeps
  look: [[0, 5, 5.5, .45], [-6, -1.2, 6.5, .12], [6, -1.4, 4.5, .3], [-6, -.8, 6, .12]],
  btn: [5.9, .1],
  lift: { x: 40, hide: .4 },
  hall: { x: 80, door: [80, -2.55], lamps: [2, 0, -2] }
};
const pdHmEye = () => IN.sneak ? 1.02 : 1.6;
// is the line from (ax, az) to (bx, bz) blocked by a rect? (Liang–Barsky, on the floor)
function pdHmCross(ax, az, bx, bz, r) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [p, q] of [[-dx, ax - r[0]], [dx, r[2] - ax], [-dz, az - r[1]], [dz, r[3] - az]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t0 < t1;
}
function pdHmCone(par, r, a) {
  const T = R3.T3, t = pdTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(225,238,255,.8)'); gr.addColorStop(1, 'rgba(225,238,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const m = new T.Mesh(new T.CircleGeometry(r, 28, -a, a * 2), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; const g = new T.Group(); g.add(m); g.position.y = .02; par.add(g); g.userData.m = m; return g;
}
// an agent for the way home: the Registry's suit and helmet, a torch beam if he carries one, where he looks on the floor
function pdHmAgent(par, torch) {
  const T = R3.T3, e = pdPerson(LOOK.agent, 1.84, par); pdRegDress(e);
  const A = { e, x: 0, z: 0, yaw: 0, walk: 0, cone: pdHmCone(par, torch ? 4.2 : PD_HM.see.r, PD_HM.see.a) };
  if (torch) {
    const bm = new T.Mesh(new T.ConeGeometry(.55, 3.4, 18, 1, true), new T.MeshBasicMaterial({ color: 0xe6f0ff, transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    bm.rotation.z = Math.PI / 2; bm.position.x = 1.7; const tg = new T.Group(); tg.add(bm); tg.position.y = 1.3; par.add(tg); A.beam = tg;
    A.lt = new T.PointLight(0xdfeaff, 0, 4.5, 1.6); par.add(A.lt);
  }
  return A;
}
function pdHmPlace(A, dt, mv, on) {
  const e = A.e; e.o.position.set(A.x, 0, A.z); e.o.rotation.y = A.yaw;
  A.walk += mv ? dt * 7 : 0; const sw = mv && !RM ? Math.sin(A.walk) : 0;
  e.legs[0].rotation.z = sw * .45; e.legs[1].rotation.z = -sw * .45; e.arms[0].a.rotation.z = -sw * .35; e.arms[1].a.rotation.z = A.beam ? 1.3 : 1.0;
  A.cone.visible = on; A.cone.position.x = A.x; A.cone.position.z = A.z; A.cone.rotation.y = A.yaw;
  if (A.beam) {
    A.beam.visible = on; A.beam.position.x = A.x; A.beam.position.z = A.z; A.beam.rotation.y = A.yaw;
    A.lt.intensity = on ? 2.2 : 0; A.lt.position.set(A.x + Math.cos(A.yaw) * 1.6, 1.1, A.z - Math.sin(A.yaw) * 1.6);
  }
}
// does he see Leo? In his cone, in reach, and not behind something that hides him (low things only hide him crouched)
function pdHmSees(A, r, rects) {
  const dx = PD.x - A.x, dz = PD.z - A.z, d = Math.hypot(dx, dz);
  if (d < PD_HM.see.near && !IN.sneak) return true;
  if (d > r || Math.abs(angDiff(A.yaw, pdYaw(dx, dz))) > PD_HM.see.a) return false;
  for (const b of rects || []) if ((b[4] || IN.sneak) && pdHmCross(A.x, A.z, PD.x, PD.z, b)) return false;
  return true;
}
function pdHomeBuild() {
  if (PD.home) return PD.home;
  // three scenes, one per beat, so each only carries its own lights
  const T = R3.T3, H = {}, mk = () => { const s = new T.Scene(); s.userData.tm = T.ACESFilmicToneMapping; s.userData.exp = 1.1; s.background = new T.Color(0x07080c); return s; };
  let sc = H.lobby = mk();
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
  const bx = (w, h, d, m, x, y, z, p = sc) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  const plane = (w, d, m, x, y, z, rx, ry) => { const o = new T.Mesh(new T.PlaneGeometry(w, d), m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, 0); sc.add(o); return o; };
  const tile = pdTex(256, 256, (g, w, h) => { g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,70,60,.25)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(90,80,70,${Math.random() * .06})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, true);
  const steel = std(0x9aa0a8, { roughness: .35, metalness: .7 }), wall = std(0x8e8a84), dark = std(0x24262c), wood = std(0x6e4a32, { roughness: .6 }), sofa = std(0x3c4a5c, { roughness: .95 });

  // the lobby: the tower lobby (floor G), in its finishes, fittings, colours and light, round
  // this lobby's own layout. Every solid keeps its size and place, so the cover (PD_HM.lobby) is unchanged. It's drawn
  // the way the site draws it (r128): colours used as they are, sRGB textures, the site's lights (pdLegacyLights), no
  // tone mapping. The rest of the beat (the agent, the lift and the hall) is drawn as before.
  sc.userData.tm = T.NoToneMapping; sc.userData.exp = 1; sc.userData.gritCls = 'room';
  const lg = new T.Group(); sc.add(lg);
  const cm0 = T.ColorManagement.enabled; T.ColorManagement.enabled = false;
  try {
    const rr = (a, b) => a + Math.random() * (b - a), M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {}));
    const lb = (w, h, d, m, x, y, z) => bx(w, h, d, m, x, y, z, lg), lp = (w, d, m, x, y, z, rx, ry) => { const o = new T.Mesh(new T.PlaneGeometry(w, d), m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, 0); lg.add(o); return o; };
    const rep = (t, x, y) => { t.repeat.set(x, y); t.needsUpdate = true; return t; };
    const grain = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } };
    // terrazzo, 512 px to 2.4 m, as the site's
    const terr = pdTex(512, 512, (g, w, h) => { g.fillStyle = '#E2DDD2'; g.fillRect(0, 0, w, h); const cols = ['#B8AFA0', '#8A8478', '#C9B89A', '#F6F2EA', '#6A6E74', '#A89C88'];
      for (let i = 0; i < 2600; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = rr(.35, .85); g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rr(.8, 3.2), rr(.8, 2.4), rr(0, 3), 0, 7); g.fill(); }
      g.globalAlpha = 1; g.strokeStyle = 'rgba(70,64,56,.22)'; g.lineWidth = 1.5; for (let i = 0; i <= w; i += 256) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, true);
    lp(12, 10, M(0xffffff, { map: rep(terr, 12 / 2.4, 10 / 2.4), roughness: .32 }), 0, 0, 0, -Math.PI / 2);
    // the ceiling: acoustic tiles that glow a little, a light panel over each light
    const ceilT = pdTex(512, 512, (g, w, h) => { g.fillStyle = '#ECEAE4'; g.fillRect(0, 0, w, h); grain(g, w, h, 7000, .06); g.strokeStyle = '#CDC9BF'; g.lineWidth = 2; for (let i = 0; i <= w; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, true);
    rep(ceilT, 12 / 2.4, 10 / 2.4); lp(12, 10, M(0xffffff, { map: ceilT, emissive: 0xffffff, emissiveMap: ceilT, emissiveIntensity: .32, roughness: 1 }), 0, 3.6, 0, Math.PI / 2);
    // the walls in the site's lobby colour, a dark skirting and a warm cove light just under the ceiling
    const wm = M(0xEEF1F5, { roughness: .9 }), sk = M(0x2E3138, { roughness: .6 }), cove = new T.MeshBasicMaterial({ color: 0xFFE2B0 });
    lb(12, 3.6, .2, wm, 0, 1.8, -5.1); lb(.2, 3.6, 10, wm, -6.1, 1.8, 0); lb(.2, 3.6, 10, wm, 6.1, 1.8, 0);
    lb(4.9, 3.6, .2, wm, -3.55, 1.8, 5.1); lb(4.9, 3.6, .2, wm, 3.55, 1.8, 5.1); lb(2.2, 1.2, .2, wm, 0, 3, 5.1);
    for (const [w, x, z, ax] of [[11.9, 0, -4.985, 0], [10, -5.985, 0, 1], [10, 5.985, 0, 1], [4.8, -3.55, 4.985, 0], [4.8, 3.55, 4.985, 0]]) {
      if (ax) { lb(.03, .12, w - .1, sk, x, .06, z); lb(.05, .035, w - .1, cove, x + (x < 0 ? .01 : -.01), 3.5, z); } else { lb(w, .12, .03, sk, x, .06, z); lb(w, .035, .05, cove, x, 3.5, z + (z < 0 ? .01 : -.01)); }
    }
    // the glass front doors to the street, as the site's (pale blue, a little glow)
    lb(2.2, 2.4, .05, new T.MeshStandardMaterial({ color: 0x9FD8FF, transparent: true, opacity: .35, emissive: 0x9FD8FF, emissiveIntensity: .3 }), 0, 1.2, 5.1); plane(14, 6, new T.MeshBasicMaterial({ color: 0x1a2032 }), 0, 2, 8.5, 0, Math.PI);
    // the slatted wood wall behind the reception desk
    const slats = pdTex(512, 256, (g, w, h) => { g.fillStyle = '#2A1E16'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = `rgb(${150 + rr(-12, 12) | 0},${108 + rr(-10, 10) | 0},${70 + rr(-8, 8) | 0})`; g.fillRect(x + 3, 0, 10, h); } }, true);
    lp(4.6, 3.4, M(0xffffff, { map: rep(slats, 1.15, 1), roughness: .6 }), -5.975, 1.72, -1, 0, Math.PI / 2);
    // the reception desk: its dark body and a stone top
    const marble = pdTex(512, 256, (g, w, h) => { g.fillStyle = '#EDEAE4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,110,100,.3)'; for (let i = 0; i < 16; i++) { g.lineWidth = rr(.5, 2); g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += rr(-30, 30); y += rr(10, 40); g.lineTo(x, y); } g.stroke(); } });
    lb(1.2, 1.1, 4, M(0x3A3D44), -5, .55, -1); lb(1.45, .07, 4.3, M(0xffffff, { map: marble, roughness: .25 }), -5, 1.135, -1);
    // three pendant lights over it
    const pm = M(0x16181D, { roughness: .4, metalness: .4 }), panelM = new T.MeshBasicMaterial({ color: 0xFFF4E2 });
    for (const z of [-2.5, -1, .5]) { const c = new T.Mesh(new T.CylinderGeometry(.006, .006, 1.3, 4), M(0x16181D)); c.position.set(-5, 2.95, z); lg.add(c);
      const sh = new T.Mesh(new T.CylinderGeometry(.08, .2, .28, 16), pm); sh.position.set(-5, 2.2, z); lg.add(sh); lp(.36, .36, panelM, -5, 2.058, z, Math.PI / 2).geometry = new T.CircleGeometry(.18, 16); }
    // the mailboxes on the north wall, the site's twelve steel doors
    for (let i = 0; i < 12; i++) lb(.4, .5, .05, M(0x8A8F99, { metalness: .6 }), -3.9 + (i % 6) * .5, 1 + Math.floor(i / 6) * .6, -4.975);
    // the sofas, in the site's blue fabric, with arms and seat cushions (inside their old outline)
    const fab = M(0xffffff, { map: pdTex(128, 128, (g, w, h) => { g.fillStyle = '#4E5F78'; g.fillRect(0, 0, w, h); grain(g, w, h, 3000, .12); }, true), roughness: 1 }), cus = M(0x5A6C86, { roughness: 1 });
    lb(2.8, .45, .8, fab, 0, .22, 2.1); lb(2.8, .5, .2, fab, 0, .6, 2.45); lb(.14, .2, .6, fab, -1.33, .55, 2.0); lb(.14, .2, .6, fab, 1.33, .55, 2.0); lb(1.22, .06, .58, cus, -.62, .475, 2.0); lb(1.22, .06, .58, cus, .62, .475, 2.0);
    lb(.8, .45, 2.8, fab, 2.8, .22, -1.2); lb(.2, .5, 2.8, fab, 3.15, .6, -1.2); lb(.6, .2, .14, fab, 2.7, .55, -2.53); lb(.6, .2, .14, fab, 2.7, .55, .13); lb(.58, .06, 1.22, cus, 2.7, .475, -1.82); lb(.58, .06, 1.22, cus, 2.7, .475, -.58);
    // the planter by the lift, and the column
    lb(.6, .7, .6, M(0x5A4632, { roughness: .6 }), 4.2, .35, -1.2); const leaf = M(0x3F6B4A, { roughness: .9 });
    for (let i = 0; i < 6; i++) { const q = new T.Mesh(new T.SphereGeometry(.32, 8, 6), leaf); q.position.set(4.2 + Math.cos(i) * .18, .95 + (i % 3) * .14, -1.2 + Math.sin(i) * .18); lg.add(q); }
    lb(.6, 3.6, .6, M(0xD8D4CC, { roughness: .6 }), .8, 1.8, -3.3);
    lb(1.2, .4, .6, M(0x5A4632, { roughness: .5 }), 0, .2, 0);   // a low table between the sofas
    // the lift: a brushed-steel portal and doors, the call button, the floor on a display over them
    const steelT = pdTex(128, 256, (g, w, h) => { g.fillStyle = '#AEB4BD'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '40,44,52'},${rr(.02, .12)})`; g.fillRect(x, 0, 1, h); } });
    const steel = new T.MeshStandardMaterial({ map: steelT, metalness: .75, roughness: .32 });
    lb(.1, 2.6, 1.9, steel, 6.0, 1.3, -1.2); lb(.12, .14, 2.2, steel, 5.99, 2.67, -1.2); lb(.12, 2.6, .14, steel, 5.99, 1.3, -2.22); lb(.12, 2.6, .14, steel, 5.99, 1.3, -.18);
    H.ld = [lb(.06, 2.3, .78, steel, 5.94, 1.15, -1.6), lb(.06, 2.3, .78, steel, 5.94, 1.15, -.8)];
    H.btn = lb(.04, .09, .09, new T.MeshBasicMaterial({ color: 0x8090a0 }), 5.96, 1.15, .1);
    const disp = lp(1.1, .34, new T.MeshBasicMaterial({ map: pdTex(330, 102, (g, w, h) => { g.fillStyle = '#0B0D10'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFB547'; g.font = '700 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('G · LOBBY', w / 2 + 14, h / 2 + 2, w - 60); g.font = '700 26px sans-serif'; g.fillText('▲', 22, h / 2 - 12); g.fillText('▼', 22, h / 2 + 14); }) }), 5.93, 3.05, -1.2, 0, -Math.PI / 2); void disp;
    // the light: the site's lobby (a warm sky, the light colour twrReal gives it, the same range and falloff)
    lg.add(new T.HemisphereLight(0xFFF3E0, 0x2A2D33, .75));
    for (const [x, z] of [[-2.5, -1], [2.5, 1]]) { const l = new T.PointLight(0xFFF0DC, .55, 18, 2); l.position.set(x, 3.2, z); lg.add(l); lp(1.2, 1.2, panelM, x, 3.585, z, Math.PI / 2); lb(1.32, .01, 1.32, M(0xD8D4CC, { roughness: .6 }), x, 3.594, z); }   // the trim sits above the panel, so only its rim shows
  } finally { T.ColorManagement.enabled = cm0; }
  pdLegacyLights(T, lg);
  H.lag = pdHmAgent(sc, false);

  // the lift car (x 40): brushed steel, a handrail, a mirror, the display over the doors; what's outside is floor four, dark
  const L = PD_HM.lift.x; sc = H.lift = mk(); sc.add(new T.HemisphereLight(0xe8eef6, 0x202226, .35));
  plane(2, 2, std(0x3a3a3e, { roughness: .6 }), L, 0, 0, -Math.PI / 2); plane(2, 2, std(0xcfd3d8), L, 2.4, 0, Math.PI / 2);
  bx(2, 2.4, .05, steel, L, 1.2, -1.02); bx(.05, 2.4, 2, steel, L - 1.02, 1.2, 0); bx(.05, 2.4, 2, steel, L + 1.02, 1.2, 0);
  bx(.5, 2.4, .05, steel, L - .77, 1.2, 1.02); bx(.5, 2.4, .05, steel, L + .77, 1.2, 1.02); bx(2, .3, .05, steel, L, 2.25, 1.02);
  bx(1.6, 1.1, .02, std(0x9aa6b0, { roughness: .05, metalness: .95 }), L, 1.5, -.99); bx(1.8, .05, .05, steel, L, .95, -.92);
  H.cd = [bx(.52, 2.1, .04, std(0xb8bec6, { roughness: .25, metalness: .8 }), L - .26, 1.05, 1.06), bx(.52, 2.1, .04, std(0xb8bec6, { roughness: .25, metalness: .8 }), L + .26, 1.05, 1.06)];
  const dcv = document.createElement('canvas'); dcv.width = 128; dcv.height = 48; const dtx = new T.CanvasTexture(dcv); dtx.colorSpace = T.SRGBColorSpace;
  H.disp = bx(.34, .13, .02, new T.MeshBasicMaterial({ map: dtx }), L, 2.25, 1.0); H.disp.rotation.y = Math.PI; H.disp.userData.cv = dcv; H.disp.userData.t = dtx;
  H.carL = new T.PointLight(0xfff4e0, 3, 4, 1.4); H.carL.position.set(L, 2.2, 0); sc.add(H.carL);
  // floor four through the doors: a corridor with no lights on, an exit sign, the doors of empty flats
  plane(3, 8, std(0x2a2826), L, 0, 5, -Math.PI / 2); bx(.1, 2.6, 8, dark, L - 1.6, 1.3, 5); bx(.1, 2.6, 8, dark, L + 1.6, 1.3, 5);
  for (const z of [3, 6]) { bx(.05, 2.1, .9, std(0x4a4036), L - 1.54, 1.05, z); bx(.05, 2.1, .9, std(0x4a4036), L + 1.54, 1.05, z + 1.2); }
  bx(.4, .14, .03, new T.MeshBasicMaterial({ color: 0x2bd46a }), L, 2.35, 8.5).rotation.y = Math.PI;
  H.lfa = pdHmAgent(sc, true);

  // floor 7's hall (x 80): the bedroom hallway's look, the lift on the east wall, the yellow door at the north end, the ladder south
  const X = PD_HM.hall.x; sc = H.hall = mk();
  plane(3, 6, std(0x3a3530), X, 0, 0, -Math.PI / 2); plane(3, 6, std(0x23262d), X, 3.2, 0, Math.PI / 2);
  const hw = std(0x2a2d35); bx(.1, 3.2, 6.2, hw, X - 1.55, 1.6, 0); bx(.1, 3.2, 6.2, hw, X + 1.55, 1.6, 0); bx(3.2, 3.2, .1, hw, X, 1.6, 3.05);
  bx(3.2, 3.2, .1, std(0x6a5a4a), X, 1.6, -3.1);
  H.door = new T.Group(); H.door.position.set(X - .5, 0, -3.02); sc.add(H.door);
  bx(1.0, 2.1, .06, std(0xf2c230, { roughness: .5 }), .5, 1.05, 0, H.door); bx(.06, .06, .08, steel, .88, 1.0, .05, H.door);
  bx(1.16, .08, .1, std(0xf2f0ea), X, 2.15, -3.03); bx(.08, 2.15, .1, std(0xf2f0ea), X - .55, 1.07, -3.03); bx(.08, 2.15, .1, std(0xf2f0ea), X + .55, 1.07, -3.03);
  H.under = bx(.96, .03, .02, new T.MeshBasicMaterial({ color: 0xffc070 }), X, .015, -2.99);   // the room's light, under the door
  H.roomL = new T.PointLight(0xffb060, 0, 5, 1.6); H.roomL.position.set(X, 1.2, -2.6); sc.add(H.roomL);
  // the room beyond the door: a warm glow in the doorway, behind the door (hidden inside it while it's shut)
  plane(.98, 2.08, new T.MeshBasicMaterial({ color: 0xc8823e }), X, 1.05, -3.045, 0, 0);
  // the emergency sign by the lift, the only light left once the lamps go
  bx(.34, .14, .04, new T.MeshBasicMaterial({ color: 0x2bd46a }), X + 1.48, 2.62, 1.2).rotation.y = Math.PI / 2;
  H.exitL = new T.PointLight(0x40ff90, .5, 4, 1.8); H.exitL.position.set(X + 1.2, 2.5, 1.2); sc.add(H.exitL);
  bx(.1, 2.6, 1.9, steel, X + 1.5, 1.3, 0); H.hd = [bx(.05, 2.3, .78, std(0xb8bec6, { roughness: .25, metalness: .8 }), X + 1.47, 1.15, -.4), bx(.05, 2.3, .78, std(0xb8bec6, { roughness: .25, metalness: .8 }), X + 1.47, 1.15, .4)];
  for (let i = 0; i < 7; i++) bx(.5, .04, .04, steel, X, .4 + i * .4, 2.95);
  bx(.05, 2.8, .05, steel, X - .27, 1.4, 2.95); bx(.05, 2.8, .05, steel, X + .27, 1.4, 2.95);
  H.hatchM = new T.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0 }); bx(.8, .02, .8, H.hatchM, X, 3.19, 2.55);
  H.lamps = PD_HM.hall.lamps.map(z => { const m = new T.MeshBasicMaterial({ color: 0xffe8c8 }), p = bx(.4, .04, .4, m, X, 3.17, z), l = new T.PointLight(0xffd9a8, 2.4, 5, 1.6); l.position.set(X, 2.9, z); sc.add(l); return { m, p, l }; });
  H.night = new T.AmbientLight(0x3a4a70, .18); sc.add(H.night);
  H.hag = pdHmAgent(sc, true);
  for (const A of [H.lag, H.lfa, H.hag]) { A.e.o.visible = false; A.cone.visible = false; if (A.beam) A.beam.visible = false; }
  return PD.home = H;
}
function pdHmDisp(f) { const H = PD.home, g = H.disp.userData.cv.getContext('2d'); g.fillStyle = '#0c0d10'; g.fillRect(0, 0, 128, 48); g.fillStyle = '#ffb347'; g.font = '700 34px Barlow, sans-serif'; g.textAlign = 'center'; g.fillText(String(f), 64, 36); H.disp.userData.t.needsUpdate = true; }
function pdHomeDrop() {
  const H = PD.home; if (!H) return;
  for (const k of ['lobby', 'lift', 'hall']) H[k].traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m && !(m.userData && m.userData.keep)) { if (m.map) m.map.dispose(); m.dispose(); } }); });
  PD.home = null; PD.hb = null; PD.hm = null;
}
function pdOkHome(x, z) {
  const b = PD.hb, r = .22;
  if (b === 'lobby') { if (x < -5.7 || x > 5.75 || z < -4.6 || z > 4.6) return false; return !PD_HM.lobby.some(q => x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r); }
  if (b === 'lift') { const L = PD_HM.lift.x; return x > L - .78 && x < L + .78 && z > -.78 && z < .8; }
  if (b === 'hall') { const X = PD_HM.hall.x; return x > X - 1.28 && x < X + 1.3 && z > -2.75 && z < 2.6; }
  return false;
}
// the balance on Leo's phone: zero when he landed, and climbing again
function pdBal(on) {
  let el = $('pdBal');
  if (on == null) { if (el) el.classList.add('hide'); PD.bal = null; return; }
  if (!el) { el = document.createElement('div'); el.id = 'pdBal'; el.innerHTML = '<small>Balance due</small><b></b>'; document.body.appendChild(el); }
  if (PD.bal == null) { PD.bal = 0; PD.balT = 6; }
  el.classList.remove('hide'); el.querySelector('b').textContent = 'AED ' + PD.bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function pdBalStep(dt) {
  if (PD.bal == null || G.paused) return;
  const el0 = $('pdBal'), sk = $('skip'); if (el0) el0.classList.toggle('cine', !!G.scene || !!(sk && !sk.classList.contains('hide')));   // out of the way of Skip scene
  if ((PD.balT -= dt) > 0) return; PD.balT = 4 + Math.random() * 3;
  PD.bal = Math.round((PD.bal * 1.18 + 12 + Math.random() * 30) * 100) / 100; pdBal(true); AU.voice(1400, .03, 'sine', .02);
  const el = $('pdBal'); if (el && !RM) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
}
// the Seen and Noise bars (Chapter 2's), and a heartbeat while a light is close
function pdHmMeter(show, seen, grace, close) {
  const me = $('pdMeter'); if (!me) return; me.classList.toggle('hide', !show); if (!show) return;
  me.querySelector('#pdmN b').style.width = ((PD.noise || 0) * 100).toFixed(0) + '%'; me.querySelector('#pdmS b').style.width = (Math.min(1, seen / grace) * 100).toFixed(0) + '%';
  me.querySelector('#pdmS').classList.toggle('hot', seen > 0 || close); me.querySelector('#pdmN').classList.toggle('hot', (PD.noise || 0) > .3);
  if ((close || seen > 0) && (PD.hbT = (PD.hbT || 0) - 1 / 60) <= 0) { PD.hbT = seen > 0 ? .4 : .8; AU.voice(55, .12, 'sine', .07, 40); }
}
function pdHmFail(why) { PD.free = false; PD.hm.on = false; pdHmMeter(false); AU.sfx('stamp'); G.fail(why); }

// the taxi at a red light: the cars stop, an agent walks the line of them shining a torch in at every window
// made with the taxi's scene, hidden, so nothing new is compiled when the light turns red
function pdTaxiExtras(S) {
  const T = R3.T3; S.ag = pdHmAgent(S.sc, true); S.ag.cone.userData.m.material.opacity = .22; S.ag.e.o.visible = false; S.ag.cone.visible = false; S.ag.beam.visible = false;
  S.rl = (() => { const g = new T.Group(); const p = new T.Mesh(new T.CylinderGeometry(.08, .08, 5, 6), new T.MeshStandardMaterial({ color: 0x2a2c30 })); p.position.y = 2.5; g.add(p); const h = new T.Mesh(new T.BoxGeometry(.4, 1, .3), new T.MeshStandardMaterial({ color: 0x1a1a1a })); h.position.y = 5.2; g.add(h); const m = new T.MeshBasicMaterial({ color: 0xff3020 }); const b = new T.Mesh(new T.SphereGeometry(.12, 10, 8), m); b.position.set(0, 5.45, .16); g.add(b); g.userData.m = m; g.position.set(-7.4, 0, -16); g.visible = false; S.sc.add(g); return g; })();
}
function pdTaxiStop() {
  const S = PD.taxi; S.stop = true; S.hm = { t: 0, seen: 0, done: false, warned: false };
  Object.assign(S.ag, { x: -1.7, z: -9, yaw: pdYaw(0, 1) }); S.ag.e.o.visible = true;
  // the traffic stops where it is; the car ahead in his lane, the left lane clear for the man walking the line
  // the car ahead in his lane is its own one, which only shows at the light and pulls away faster than the taxi once
  // it's green, so the taxi never drives into it; the lane to the left stays clear for the man walking the line
  if (!S.ahead) { const g = S.cars[0].g.clone(); S.sc.add(g); S.ahead = { g, v: 0, ahead: true }; S.cars.push(S.ahead); }
  S.ahead.v = 0; S.ahead.g.visible = true; S.ahead.g.position.set(0, 0, -6.5);
  S.cars.forEach(c => { if (!c.ahead && c.v > 0 && c.g.position.z > -12 && c.g.position.z < 6) c.g.position.z = -14; });
  S.rl.position.z = -16; S.rl.visible = true; S.rl.userData.m.color.setHex(0xff3020);
}
function pdTaxiDuckStep(dt) {
  const S = PD.taxi, H = S && S.hm; if (!H || H.done) return;
  PD.eye += ((IN.sneak ? .74 : 1.24) - PD.eye) * (RM ? 1 : Math.min(1, dt * 8));
  const A = S.ag;
  if (!PD.free || G.scene || G.failed) { pdHmPlace(A, 0, false, true); return; }
  H.t += dt;
  // he walks up the line, stopping a moment beside each car, the torch on its windows
  const stops = [-6.5, .4], spd = 1.15; let mv = true;
  const at = stops.find(z => Math.abs(A.z - z) < .05 && (H.hold || 0) > 0);
  if (at != null) { H.hold -= dt; mv = false; A.yaw = pdYaw(1, 0) + (RM ? 0 : Math.sin(H.t * 2) * .12); }
  else { const nx = stops.find(z => z > A.z + .04); const goal = nx != null ? Math.min(nx, A.z + spd * dt) : A.z + spd * dt; if (nx != null && goal >= nx) { A.z = nx; H.hold = nx === .4 ? 2.2 : 1.4; } else A.z = goal; A.yaw = pdYaw(.15, 1); }
  pdHmPlace(A, dt, mv, true);
  if (!H.warned && H.t > .8) { H.warned = true; toast(IN.touch ? 'Someone is checking the cars. <b>Crouch</b> to get down, and stay down until the light has passed.' : 'Someone is checking the cars. <b>C</b> to get down, and stay down until the light has passed.', 6); bark('leo', 'That helmet.', 2.4); }
  const lit = Math.abs(A.z - .4) < .9 && at === .4;
  if (lit && !IN.sneak) H.seen += dt; else H.seen = Math.max(0, H.seen - dt * 2);
  pdHmMeter(true, H.seen, .9, Math.abs(A.z - .4) < 3);
  if (H.seen >= .9) { pdHmFail('pdtaxi'); return; }
  if (A.z > 4.5) { H.done = true; if (S.ahead) S.ahead.v = 17; A.e.o.visible = false; A.cone.visible = false; A.beam.visible = false; A.lt.intensity = 0; pdHmMeter(false); S.rl.userData.m.color.setHex(0x30ff70); S.stop = false; if (!S.move.includes(S.rl)) S.move.push(S.rl); }
}
// one step of the way home, by beat
function pdHomeStep(dt) {
  const H = PD.home, M = PD.hm; if (!H || !M) return;
  PD.eye += (pdHmEye() - PD.eye) * (RM ? 1 : Math.min(1, dt * 8));
  PD.noise = Math.max(0, (PD.noise || 0) - dt * (IN.sneak ? .6 : .4));
  const live = M.on && PD.free && !G.scene && !G.failed;
  if (PD.hb === 'lobby') {
    const A = H.lag; M.t = (M.t || 0) + (live ? dt : 0);
    // where he's looking, in turn; a loud step close by turns him towards it for a few seconds
    const cyc = PD_HM.look, tot = cyc.reduce((s, c) => s + c[2], 0); let t = M.t % tot, k = 0; while (t > cyc[k][2]) { t -= cyc[k][2]; k++; }
    const c = cyc[k]; let want = pdYaw(c[0] - A.x, c[1] - A.z) + (RM ? 0 : Math.sin(M.t * 1.1) * c[3]);
    if (live && PD.noise > .45 && Math.hypot(PD.x - A.x, PD.z - A.z) < 6 && !M.inv) { M.inv = { x: PD.x, z: PD.z, t: 3 }; pdRadio(); bark('agent', pdPick1(PD_AGSAY.heard), 2.2); }
    if (M.inv) { want = pdYaw(M.inv.x - A.x, M.inv.z - A.z); if ((M.inv.t -= dt) <= 0) M.inv = null; }
    A.yaw += angDiff(A.yaw, want) * (RM ? 1 : Math.min(1, dt * 3.5));
    // turning back from the desk: a word of warning, a second and a half before
    if (live && !M.inv && (k === 1 || k === 3) && cyc[k][2] - t < 1.6 && M.wk !== Math.floor(M.t / tot) * 4 + k) { M.wk = Math.floor(M.t / tot) * 4 + k; toast('He’s turning back.', 1.8); }
    pdHmPlace(A, dt, false, true);
    if (!live) return pdHmMeter(false);
    const sees = pdHmSees(A, PD_HM.see.r, PD_HM.lobby);
    M.seen = sees ? M.seen + dt : Math.max(0, M.seen - dt * 1.5);
    const close = Math.abs(angDiff(A.yaw, pdYaw(PD.x - A.x, PD.z - A.z))) < PD_HM.see.a + .3 && Math.hypot(PD.x - A.x, PD.z - A.z) < PD_HM.see.r + .6;
    pdHmMeter(true, M.seen, PD_HM.see.grace, close);
    if (M.seen >= PD_HM.see.grace) return pdHmFail('pdlobby');
    // the lift: called, it comes down in a few seconds; the doors open; step in
    if (M.call > 0) { M.call -= dt; if (M.call <= 0) { AU.voice(988, .25, 'sine', .07); M.open = true; } }
    const o = M.open ? 1 : 0; H.ld[0].position.z += ((-1.6 - o * .76) - H.ld[0].position.z) * Math.min(1, dt * 4); H.ld[1].position.z += ((-.8 + o * .76) - H.ld[1].position.z) * Math.min(1, dt * 4);
    if (M.open && PD.x > 5.4 && PD.z > -1.9 && PD.z < -.5) { M.on = false; M.inLift = true; pdHmMeter(false); }
    return;
  }
  if (PD.hb === 'lift') {
    const L = PD_HM.lift.x, o = M.open ? 1 : 0; H.cd[0].position.x += ((L - .26 - o * .5) - H.cd[0].position.x) * (RM ? 1 : Math.min(1, dt * 4)); H.cd[1].position.x += ((L + .26 + o * .5) - H.cd[1].position.x) * (RM ? 1 : Math.min(1, dt * 4));
    const A = H.lfa; if (!M.ag) return;
    M.t = (M.t || 0) + dt;
    // a moment of footsteps; then he comes along the corridor, turns to the lift, holds the light on it, and walks on
    const tl = M.t - 2.4; if (tl < 0) { if (live) pdHmMeter(true, 0, 1, false); return; } A.e.o.visible = true;
    if (tl < 3.2) { A.x = L - 3 + tl / 3.2 * 3; A.z = 3.6; A.yaw = pdYaw(1, 0); pdHmPlace(A, dt, true, true); }
    else if (tl < 6.6) { A.x = L; A.z = 3.6; A.yaw += angDiff(A.yaw, pdYaw(0, -1) + (RM ? 0 : Math.sin(tl * 1.6) * .18)) * Math.min(1, dt * 4); pdHmPlace(A, dt, false, true); }
    else { A.x = L + (tl - 6.6) * 1.1; A.yaw = pdYaw(1, 0); pdHmPlace(A, dt, true, A.x < L + 3); if (tl > 9.4) { A.e.o.visible = false; A.cone.visible = false; A.beam.visible = false; A.lt.intensity = 0; M.passed = true; } }
    if (!live) return pdHmMeter(false);
    // the doorway's view: only the floor between the doors' edges, and not low in a front corner
    const inView = Math.abs(PD.x - L) < PD_HM.lift.hide || PD.z < .3 || !IN.sneak;
    const lit = tl > 3.4 && tl < 6.6;
    M.seen = lit && inView ? M.seen + dt : Math.max(0, M.seen - dt * 1.5);
    pdHmMeter(true, M.seen, 1.1, lit);
    if (M.seen >= 1.1) return pdHmFail('pdlift');
    return;
  }
  if (PD.hb === 'hall') {
    const X = PD_HM.hall.x, o = M.open ? 1 : 0; H.hd[0].position.z += ((-.4 - o * .76) - H.hd[0].position.z) * (RM ? 1 : Math.min(1, dt * 4)); H.hd[1].position.z += ((.4 + o * .76) - H.hd[1].position.z) * (RM ? 1 : Math.min(1, dt * 4));
    if (M.door != null) H.door.rotation.y += (M.door - H.door.rotation.y) * (RM ? 1 : Math.min(1, dt * 3));
    const A = H.hag; if (!M.ag) return; M.t = (M.t || 0) + dt; if (M.tap) M.tapT = (M.tapT || 0) + (live ? dt : 0);
    // he stands under the hatch at the far end, in the dark, listening; a noise turns his torch on and towards it
    if (live && PD.noise > .32 && !M.inv) { M.inv = { x: PD.x, z: PD.z, t: 3.6 }; pdRadio(); bark('agent', pdPick1(PD_AGSAY.heard), 2.2); }
    let want = pdYaw(0, -1) + (RM ? 0 : Math.sin(M.t * .7) * .25), on = false;
    if (M.inv) { want = pdYaw(M.inv.x - A.x, M.inv.z - A.z) + (RM ? 0 : Math.sin(M.t * 2.2) * .2); on = true; if ((M.inv.t -= dt) <= 0) { M.inv = null; bark('agent', 'Nothing. Noted.', 2); } }
    A.yaw += angDiff(A.yaw, want) * (RM ? 1 : Math.min(1, dt * 3)); A.e.head.rotation.y = on || RM ? 0 : Math.sin(M.t * .9) * .5;
    pdHmPlace(A, dt, false, on);
    if (!live) return pdHmMeter(false);
    // in the dark his torch is what sees: standing in its beam counts; crouched, under it, doesn't
    const sees = on && pdHmSees(A, 4.2, []) && !IN.sneak;
    M.seen = sees ? M.seen + dt : Math.max(0, M.seen - dt * 1.5);
    pdHmMeter(true, M.seen, PD_HM.see.grace, on);
    if (M.seen >= PD_HM.see.grace) return pdHmFail('pdhall');
  }
}
function pdHomePrompt() {
  const M = PD.hm, H = PD.home; if (!M || !H) return null; const near = (x, z, r) => Math.hypot(PD.x - x, PD.z - z) < r;
  if (PD.hb === 'lobby' && !M.call && !M.open && near(PD_HM.btn[0] - .3, PD_HM.btn[1], 1.1)) return { label: 'Call the lift', fn: () => { M.call = RM ? 3 : 4.5; H.btn.material.color.setHex(0xffffff); AU.voice(880, .1, 'sine', .06); G.obj = 'Wait for the lift, out of sight'; } };
  if (PD.hb === 'hall' && M.ag && !M.tap && near(PD_HM.hall.door[0], PD_HM.hall.door[1], 1)) return { label: 'Tap on the door, softly', fn: () => { M.tap = true; AU.sfx('knock', .25); PD.noise = Math.min(1, (PD.noise || 0) + .15); } };
  return null;
}

/* ---------- walking and looking ---------- */
// the room's floor, minus the furniture (the site's own boxes, in metres): [x0, z0, x1, z1]
const PD_BOX = [[-4, -4.8, -2, -3], [-1.45, -4.15, -.35, -3.05], [.85, -4.95, 1.65, -3.95], [2.15, -4.95, 3.85, -4.25], [3.85, -3.75, 4.35, -2.85], [-4.5, -3.1, -4.1, -2.7],
  [4.54, -.63, 4.95, 1.23], [-4.75, 2.85, -4.35, 3.25], [-4.57, 3.58, -3.26, 4.62], [3.35, 3.51, 4.05, 4.25], [2.1, 4.36, 2.7, 4.95]];
// Leo cooks at the desk: a hot plate and a chopping board on it, and a mini fridge beside it (PD_KIT.fridge, solid)
// the kitchen is the desk: its right half cleared (pdDeskClear), the hot plate at the back, the board and the plate at the front;
// Leo cooks sitting in the desk chair, from the seat's view (eye, look)
const PD_KIT = { top: .8, fridge: [-1.95, -4.92, -1.45, -4.38], hob: [-2.3, -4.3], board: [-2.66, -3.98], plate: [-2.3, -3.97], eye: [-2.85, 1.2, -3.2], look: [-2.45, .78, -4.12] };
function pdOkRoom(x, z, r = .22) {
  const K = PD.room && PD.room.kit && PD.room.kit.g.visible ? PD_KIT.fridge : null;
  if (K && x > K[0] - r && x < K[2] + r && z > K[1] - r && z < K[3] + r) return false;
  if (x < -4.95 + r || x > 4.95 - r || z < -4.95 + r || z > 4.9 - r) return false;
  for (const b of PD_BOX) if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return false;
  return true;
}
function pdMove(dt) {
  if (PD.seat) { IN.lookX = IN.lookY = 0; return; }
  if (!PD.free || G.scene || !$('panel').classList.contains('hide')) return;
  PD.yaw -= IN.lookX;
  if (PD.hop || PD.stampT > 0 || PD.still) { PD.pitch = clamp(PD.pitch - IN.lookY, -1.3, 1.3); return; } PD.pitch = clamp(PD.pitch - IN.lookY, -1.3, 1.3);
  let f = -IN.my, s = IN.mx; const m = Math.hypot(f, s);
  if (m < .05) return;
  const sp = (PD.drag ? 1.5 : IN.sneak ? 1.3 : IN.sprint ? 3.4 : 2.2) * (IN.point ? clamp(m * 1.3, .4, 1) : 1) / Math.max(1, m), ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw);
  const dx = (-sa * f + ca * s) * sp * dt, dz = (-ca * f - sa * s) * sp * dt;
  if (pdOk(PD.x + dx, PD.z + dz)) { PD.x += dx; PD.z += dz; } else if (PD.area === 'ml' && pdHop(dx, dz)) { /* hopping to the next island */ }
  else if (pdOk(PD.x + dx, PD.z) && Math.abs(dx) > Math.abs(dz) * .25) PD.x += dx; else if (pdOk(PD.x, PD.z + dz) && Math.abs(dz) > Math.abs(dx) * .25) PD.z += dz;
  else {
    // round a corner: try the step turned a little either way, so a corner where two walkable pieces meet doesn't snag
    for (const r of [.5, -.5, 1, -1]) { const c = Math.cos(r), s2 = Math.sin(r), rx = dx * c - dz * s2, rz = dx * s2 + dz * c; if (pdOk(PD.x + rx, PD.z + rz)) { PD.x += rx; PD.z += rz; break; } }
  }
  if ((PD.stepT -= dt) <= 0) { PD.stepT = IN.sneak ? .62 : IN.sprint ? .32 : .46; AU.sfx('step', IN.sneak ? .35 : .8); }
  // how much noise Leo's making (Chapter 2's hiding): creeping is nearly silent, walking carries, running is loud
  PD.noise = Math.min(1, (PD.noise || 0) + dt * (IN.sneak ? .03 : IN.sprint ? 1.5 : .5));
}
// a camera move for the scenes: from one position and point of view to another (a cut with reduced motion)
function pdShot(p0, l0, p1, l1, d) {
  PD.lock = true; PD.shot = { p0, l0, p1: p1 || p0, l1: l1 || l0, t: 0, d: RM ? 0 : d || 0 };
  // the tests' camera audit: is anything solid between this camera and what it looks at?
  if (PD.shotAudit && PD.sc) { const L = Math.hypot(l0[0] - p0[0], l0[1] - p0[1], l0[2] - p0[2]), k = Math.max(0, 1 - .4 / (L || 1)); const q = [p0[0] + (l0[0] - p0[0]) * k, p0[1] + (l0[1] - p0[1]) * k, p0[2] + (l0[2] - p0[2]) * k]; if (!pdSeeOk(p0, q)) PD.shotAudit.push({ ch: PD.ch, p0, l0, obj: G.obj }); }
}
function pdKnock(n = 3, gap = .28, v = 1) { for (let k = 0; k < n; k++) setTimeout(() => { if (PD.on) AU.sfx('knock', v); }, k * gap * 1000); }
function pdBark(t, d) { bark('vox', pdEsc(t), d || 3.6); }

/* ---------- Vox ---------- */
function pdRufGo(x, z, fx, fz) { const F = PD.ruf; F.tgt = [x, z]; F.face = fx != null ? [fx, fz] : null; }
function pdRufAct(a, d) { const F = PD.ruf; F.act = a; F.actT = d; }
function pdRufStep(dt) {
  const F = PD.ruf; if (!F) return; const e = F.e, o = e.o, Rg = PD.room.reg;
  if (F.hang) return pdRufHang(dt);
  // in Chapter 2 it keeps with Leo, and when he hides it gets down beside him; the Registry pays it no attention
  if (PD.ch === 3 && PD.free && !G.scene && !F.hold) {
    F.crW = 0; F.face = null;
    const ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw), tx = PD.x + sa * .9 + ca * .8, tz = PD.z + ca * .9 - sa * .8;
    if (Math.hypot(F.x - PD.x, F.z - PD.z) > 2.1) F.tgt = pdOkMl(tx, tz, 1) ? [tx, tz] : [PD.x + sa * 1.1, PD.z + ca * 1.1];
    if (Math.hypot(F.x - PD.x, F.z - PD.z) > 14) { F.x = PD.x + sa * 1.2; F.z = PD.z + ca * 1.2; F.tgt = null; }
  }
  if ((PD.ch === 1 || PD.ch === 0) && PD.free && !G.scene && !F.hold) {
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
  o.position.set(F.x, F.gy - .22 * F.cr + (F.jy || 0), F.z); o.rotation.y = F.yaw;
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
  Rg.seal = new T.Mesh(new T.CircleGeometry(.17, 40), R3.ahead(new T.MeshBasicMaterial({ map: sealT, transparent: true, depthWrite: false }), 4));
  Rg.seal.position.set((b.min.x + b.max.x) / 2, 1.35, zf - .005); Rg.seal.rotation.y = Math.PI; Rg.seal.visible = false; root.add(Rg.seal);
  // the agents: charcoal suits, grey gloves, blank brass badges, and where they're looking shown on the floor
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
  // the emergency light: one dim red lamp over the door that pulses while the power's out (made now, so nothing recompiles later)
  Rg.emer = new T.PointLight(0xff3a2a, 0, 14, 1.4); Rg.emer.position.set(-.15, 2.9, 3.9); root.add(Rg.emer);
  return Rg;
}
// the blackout: every light in the room scaled down together (the emergency light and the seams' lights aside)
function pdDark(k) {
  const R = PD.room, Rg = R.reg;
  if (!R.darkL) { R.darkL = []; R.root.traverse(o => { if (o.isLight && o !== Rg.emer && !(R.gate && o === R.gate.l) && !(R.seamY && (o === R.seamY.l || o === R.seamV.l))) R.darkL.push(o); }); }
  const own = new Set((R.passL || []).map(a => a[0]));   // the passage has its own lights (they stay on)
  if (k < 1 && R.darkK == null) for (const l of R.darkL) if (!own.has(l)) l.userData.i0 = l.intensity;
  R.darkK = k < 1 ? k : null; R.root.userData.bloom = k < 1 ? .3 : 0;   // on High, what still glows in the blackout glows
  for (const l of R.darkL) if (l.userData.i0 != null && !own.has(l)) { l.intensity = l.userData.i0 * k; if (k >= 1) l.userData.i0 = null; }
}
function pdRegReset() {
  const Rg = PD.room.reg; Object.assign(Rg, { on: false, turn: false, done: false, ph: '', doorW: 0, warned: {}, seenT: 0, emerOn: false, barkT: 6 }); Rg.doorM.opacity = 0; Rg.seal.visible = false;
  Rg.emer.intensity = 0; pdDark(1); PD.noise = 0; const me = $('pdMeter'); if (me) me.classList.add('hide');
  for (const a of Rg.ag) { a.e.o.visible = false; a.cg.visible = false; a.seam.visible = false; a.seam.material.opacity = 0; }
}
function pdRegStep(dt) {
  const Rg = PD.room.reg;
  Rg.doorM.opacity += (Rg.doorW - Rg.doorM.opacity) * (RM ? 1 : Math.min(1, dt * 3));
  // the emergency light: a slow red pulse (steady with reduced motion)
  if (Rg.emerOn) Rg.emer.intensity = RM ? 1.4 : .5 + Math.pow(.5 + .5 * Math.sin(G.time * 2.2), 3) * 2.4;
  PD.noise = Math.max(0, (PD.noise || 0) - dt * (IN.sneak || PD.hid >= 0 ? .7 : .35));
  const me = $('pdMeter'), show = Rg.on && Rg.ph === 'search' && PD.free;
  if (me) { me.classList.toggle('hide', !show); if (show) { const nb = me.querySelector('#pdmN b'), sb = me.querySelector('#pdmS b'); nb.style.width = (PD.noise * 100).toFixed(0) + '%'; sb.style.width = (Math.min(1, (Rg.seenT || 0) / Rg.grace) * 100).toFixed(0) + '%'; $('pdmN').classList.toggle('hot', PD.noise > .6); $('pdmS').classList.toggle('hot', (Rg.seenT || 0) > 0 || Rg.close); } }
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
  Rg.T += dt; const T = Rg.T; Rg.grace = PD_SEE.grace + (Rg.emerOn ? .5 : 0); Rg.close = false;
  for (const a of Rg.ag) {
    const s = pdAgAt(a.segs, T); a.s = s;
    // heard: a noise within earshot (louder carries further) draws him off his search to where it came from
    const ear = PD.noise * 6.5, dl = Math.hypot(PD.x - a.x, PD.z - a.z);
    if (!Rg.turn && s.on && PD.free && PD.noise > .25 && dl < ear && !a.inv) { a.inv = { x: PD.x, z: PD.z, t: 4.5 }; a.barkI = 1; pdRadio(); bark('agent', pdPick1(PD_AGSAY.heard), 2.4); }
    let gx = s.x, gz = s.z, gyaw = s.yaw;
    if (a.inv) {
      a.inv.t -= dt; const ix = a.inv.x - a.x, iz = a.inv.z - a.z, id = Math.hypot(ix, iz);
      if (a.inv.t > 1.6 && id > .9) { const k = Math.min(1, 1.5 * dt / id); gx = a.x + ix * k; gz = a.z + iz * k; if (!pdOkRoom(gx, gz, .2)) { gx = a.x; gz = a.z; } gyaw = pdYaw(ix, iz); }
      else { gx = a.x; gz = a.z; gyaw = pdYaw(ix, iz) + Math.sin(T * 2.4) * .6; }
      if (a.inv.t <= 0) a.inv = null;
    }
    if (Rg.turn) { const n = Rg.near === a, d = Math.hypot(PD.x - a.x, PD.z - a.z); if (n && d > 1.2 && !RM && !(Rg.hes > 0)) { a.x += (PD.x - a.x) / d * dt * .6; a.z += (PD.z - a.z) / d * dt * .6; } }
    else if (RM || a.inv) { a.x += (gx - a.x) * (RM ? 1 : Math.min(1, dt * 6)); a.z += (gz - a.z) * (RM ? 1 : Math.min(1, dt * 6)); }
    else {
      // people walking a search: a steady pace towards where the plan has them, and the head looking about as they go
      a.x += (gx - a.x) * Math.min(1, dt * 6); a.z += (gz - a.z) * Math.min(1, dt * 6);
    }
    if (a.e.head) {
      // a slow look left and right while walking or checking; still and straight ahead when they turn on Leo
      a.lk = (a.lk || 0) - dt; if (a.lk <= 0) { a.lk = 1.6 + Math.random() * 1.8; a.lkTo = Rg.turn || RM ? 0 : (Math.random() - .5) * (s.check >= 0 ? .9 : .6); }
      a.e.head.rotation.y += ((a.lkTo || 0) - a.e.head.rotation.y) * (RM ? 1 : Math.min(1, dt * 2.5));
    }
    const want = Rg.turn ? pdYaw(PD.x - a.x, PD.z - a.z) : gyaw; a.yaw += angDiff(a.yaw, want) * (RM ? 1 : Math.min(1, dt * 5));
    const e = a.e, mv = s.moving && !Rg.turn; e.o.position.set(a.x, 0, a.z); e.o.rotation.y = a.yaw;
    a.walk += mv ? dt * 7 : 0; const sw = mv && !RM ? Math.sin(a.walk) : 0;
    e.legs[0].rotation.z = sw * .45; e.legs[1].rotation.z = -sw * .45; e.arms[0].a.rotation.z = -sw * .35; e.arms[1].a.rotation.z = s.check >= 0 || Rg.turn ? 1.35 : 1.0;
    // the one nearest him, his hand halfway up, stops; it shakes; then it goes on (they aren't all sure)
    if (Rg.hes > 0 && Rg.near === a) { Rg.hes -= dt; e.arms[1].a.rotation.z = .95 + (RM ? 0 : Math.sin(G.time * 38) * .05); }
    a.cg.visible = s.on; a.cg.position.x = a.x; a.cg.position.z = a.z; a.cg.rotation.y = a.yaw;
    a.cone.material.opacity += ((s.check >= 0 || Rg.turn ? .42 : .26) - a.cone.material.opacity) * Math.min(1, dt * 6);
    // the seam they came through closes behind them
    if (a.seam.visible) { const k = T < 1.5 ? 1 : Math.max(0, 1 - (T - 1.5) / 1.2); a.seam.scale.x = .02 + .6 * k; a.seam.material.opacity = .85 * k; if (k <= 0) a.seam.visible = false; }
  }
  if (Rg.turn) return;
  if (PD.free && !G.failed) {
    const a = Rg.ag.find(a => pdSees({ x: a.x, z: a.z, yaw: a.yaw, check: a.s.check, on: a.s.on }, PD.x, PD.z, PD.hid));
    Rg.seenT = a ? Rg.seenT + dt : Math.max(0, Rg.seenT - dt * 2); if (a && Rg.seenT >= Rg.grace) { pdSeen(a); return; }
    // close: a light within a step of him (the Seen meter goes red, and his heart's in his ears)
    Rg.close = Rg.ag.some(b => b.s.on && Math.hypot(PD.x - b.x, PD.z - b.z) < PD_SEE.r + .6 && Math.abs(angDiff(b.yaw, pdYaw(PD.x - b.x, PD.z - b.z))) < PD_SEE.a + .35);
    if ((Rg.close || Rg.seenT > 0) && (Rg.hbT = (Rg.hbT || 0) - dt) <= 0) { Rg.hbT = Rg.seenT > 0 ? .4 : .75; AU.voice(55, .12, 'sine', .07, 40); }
    // running into them: loud and close is as good as seen
    if (PD.noise > .85 && Rg.ag.some(b => b.s.on && Math.hypot(PD.x - b.x, PD.z - b.z) < 2.4)) { pdSeen(Rg.ag[0], 'pdheard'); return; }
  }
  // what they say to each other while they search: plain and quiet, about the file
  if (Rg.emerOn && (Rg.barkT -= dt) <= 0) { Rg.barkT = 7 + Math.random() * 5; const n = Rg.ag.filter(b => b.s.on); if (n.length) { pdRadio(); bark('agent', pdPick1(PD_AGSAY.search), 3.2); } }
  // Vox whispers when one of them is about to check where Leo is
  if (PD.hid >= 0) Rg.ag.forEach((a, i) => { for (const g of a.segs) if (g.k === 'check' && g.spot === PD.hid && g.t0 > T && g.t0 - T < PD_WARN && !Rg.warned[i + ':' + g.t0]) { Rg.warned[i + ':' + g.t0] = 1; if (Rg.emerOn) toast(pdWarn(g.spot, T), 5); else pdBark(pdWarn(g.spot, T), 5); } });
  if (T >= Rg.endT) Rg.done = true;
}
function pdWarn(spot, T) {
  const all = PD.room.reg.ag.flatMap(a => a.segs.filter(g => g.k === 'check'));
  const safe = [0, 1, 2].find(s => s !== spot && all.some(g => g.spot === s && g.t1 < T) && !all.some(g => g.spot === s && g.t1 > T && g.t0 < T + 14));
  return 'Footsteps, heading ' + PD_SPOT[spot].to + '. ' + (safe != null ? 'They’ve already looked ' + PD_SPOT[safe].name : 'Move once its light has passed');
}
function pdSeen(a, why) {
  const Rg = PD.room.reg; Rg.on = false; PD.free = false; a.cone.material.opacity = .8; AU.sfx('stamp'); G.fail(why || 'pdseen');
}
// the agents' lines while they search: plain voices, said to each other, about Leo's file (a little radio click before each)
function pdRadio() { AU.noise(.07, .018, 2200, 1.6, 'bandpass'); }
const PD_AGSAY = {
  search: ['File L-0. Subject: Leo. Status: overdue.', 'The subject was here. The cushion is still warm.', 'Check under everything. Files do not walk.', 'Balance zero. That is not a number we allow.',
    'The guest file lists a companion. It is not on our list.', 'Twelve minutes on this room. Note it.', 'He breathes louder than his file says.'],
  heard: ['Sound. Over there.', 'Something moved.', 'Noted. Checking.', 'There.']
};

/* ---------- people in cutscenes: weight, nods, a point ----------
   Anyone registered here (Vance, wherever he's built) shifts their weight from foot to foot during a scene; while the
   line on screen is theirs they nod along with it, and on about every other line they point at whoever they're talking
   to. Only in scenes, so the fight code keeps its own poses; reduced motion keeps them still. */
const PD_TALK = [];
function pdTalk(e, who) { PD_TALK.push({ e, who, t: Math.random() * 6, pt: 0, len: 0, a0: null }); }
function pdTalkStep(dt) {
  const box = $('dlg'), on = box && !box.classList.contains('hide'), tx = $('dlgT'), len = tx ? tx.textContent.length : 0;
  for (const P of PD_TALK) {
    const e = P.e; if (!e.o.visible || !G.scene) { if (P.a0 != null) { e.arms[1].a.rotation.z = P.a0; P.a0 = null; } P.pt = 0; continue; }
    P.t += dt; const me = on && DLG_KEY === P.who;
    if (me && len < P.len) P.pt = Math.random() < .5 ? 1.4 : 0;   // a new line of theirs
    P.len = me ? len : 0;
    if (RM) continue;
    e.body.rotation.x = Math.sin(P.t * .8) * .04;
    e.head.rotation.z += ((me ? -.06 + Math.sin(P.t * 4.2) * .07 : 0) - e.head.rotation.z) * Math.min(1, dt * 6);
    if (P.pt > 0) {
      if (P.a0 == null) P.a0 = e.arms[1].a.rotation.z;
      P.pt -= dt; const k = Math.min(1, Math.min(1.4 - P.pt, P.pt) / .3);
      e.arms[1].a.rotation.z = P.a0 + (1.5 - P.a0) * k * k * (3 - 2 * k);
      if (P.pt <= 0) { e.arms[1].a.rotation.z = P.a0; P.a0 = null; }
    }
  }
}

/* ---------- the frame ---------- */
// the score's bed for where Leo is (AU.mood: 1 explore, 2 stealth, 3 chase, 0 just the place); the theme, at the title
// and the summit, wins. The taxi through Bangalore at night and the emptied Dubai have no music: the city is the sound.
function pdMood() {
  const w = PD.where, R = PD.room, S = PD.sg;
  if (S && S.on) return S.aft ? 1 : S.boss && !S.boss.dead ? 4 : 3;      // the siege (The Hunt), Vance one-on-one (Vicegrip); then the quiet after
  if (w === 'room' && R) {
    if (PD.duel) return 4;                                                // the duel at the gate: one-on-one
    if (PD.chase && PD.chase.on) return 3;                                // the run through the passage
    if (R.reg && R.reg.on) return 2;                                      // the agents in the room
    return PD.ch === 0 ? 1 : 2;                                           // home is quiet in Chapter 1; after the Knock it isn't
  }
  if (w === 'hq') return 2;
  if (w === 'home') return PD.hb === 'lift' && !(PD.hm && PD.hm.ag) ? 0 : 2;   // the way home; the lift is quiet until the footsteps
  if (w === 'ml') return 1;
  return 0;                                                               // the summit and after the credits: the theme's own
}
function pdStep(dt) {
  if (!PD.on) return; pdRpStep(); AU.mood = pdMood(); if (G.scene || !$('panel').classList.contains('hide')) unlockPointer();
  if (G.paused) return;
  if (PD.where === 'taxi') { pdTaxiStep(dt); pdTaxiDuckStep(dt); }
  if (PD.where === 'home') pdHomeStep(dt);
  pdBalStep(dt);
  if (PD.where === 'ml' && PD.ml) pdMlStep(dt);
  if (PD.where === 'peak') pdPeakStep(dt);
  if (PD.where === 'hq') pdHqStep(dt);
  if (PD.where === 'dxb') pdDubaiStep(dt);
  if (PD.where === 'post') { pdPostDxbStep(dt); pdPostCellStep(dt); if (PD.dxb) pdDubaiStep(dt); }
  pdTalkStep(dt); pdMarkStep();
  if (PD.sg && PD.sg.on) pdSgStep(dt); else pdMove(dt);
  if (PD.shot) PD.shot.t += dt;
  if (PD.shake > 0) PD.shake = Math.max(0, PD.shake - dt * 2.5);
  if (PD.sg && PD.sg.aft) pdAftStep(dt);
  if (PD.where === 'room' && PD.room) {
    const R = PD.room;
    if (PD.rate) { PD.hr += dt * PD.rate; if (PD.hrStop && PD.hr >= PD.hrStop) { PD.hr = PD.hrStop; PD.rate = 0; PD.hrStop = 0; } }
    pdPhase(false); pdClock(false);
    if (R.clockHand) { const d = new Date(), s = d.getSeconds(); R.clockHand.rotation.z = -((RM ? s : s + d.getMilliseconds() / 1000) / 60) * Math.PI * 2; }
    if (R.doorTw) { const w = R.doorTw; w.e = Math.min(1, w.e + dt / w.d); const k = w.e < .5 ? 2 * w.e * w.e : 1 - Math.pow(-2 * w.e + 2, 2) / 2; R.door.rotation.y = w.f + (w.t - w.f) * k; if (w.e >= 1) R.doorTw = null; }
    PD.eye += ((IN.sneak && PD.free ? 1.02 : 1.6) - PD.eye) * (RM ? 1 : Math.min(1, dt * 8));
    PD.hid = -1;
    // a crouch the hide prompt turned on lasts only while Leo's in that hiding place: a step away and he stands up straight
    if (PD.autoSn && (!IN.sneak || Math.hypot(PD.x - PD.autoSn.x, PD.z - PD.autoSn.z) > .9)) { if (IN.sneak) IN.sneak = false; PD.autoSn = null; }
    if (!PD.free && PD.roll) PD.roll = 0;
    if (PD.ch === 1 && IN.sneak) PD_SPOT.forEach((s, i) => { if (Math.hypot(PD.x - s.x, PD.z - s.z) < .55) PD.hid = i; });
    pdRufStep(dt); pdRegStep(dt); pdPassStep(dt); pdGateStep(dt); pdKitStep(dt); if (PD.duel) pdDuelStep(dt);
    if (R.reg.turn && !RM) { const a = R.reg.near; if (a) { const want = Math.atan2(-(a.x - PD.x), -(a.z - PD.z)); PD.yaw += angDiff(PD.yaw, want) * Math.min(1, dt * 3); PD.pitch += (-.05 - PD.pitch) * Math.min(1, dt * 3); } }
  }
  if (PD.free && !G.scene && $('panel').classList.contains('hide') && IN.act) { const pr = pdPrompt(); if (pr) pr.fn(); }
}
function pdPrompt() {
  if (PD.free && PD.where === 'ml') return pdMlPrompt();
  if (PD.free && PD.where === 'home') return pdHomePrompt();
  if (!PD.free || PD.where !== 'room') return null;
  const near = (x, z, r) => Math.hypot(PD.x - x, PD.z - z) < r;
  if (PD.duel && !PD.duel.done) return { label: 'Strike', fn: pdDuelHit };
  if (PD.task === 'eve') return pdEvePrompt(near);
  if (PD.task === 'cook') return pdCookPrompt(near);
  if (PD.task === 'door' && near(-.15, 4.35, 1.4)) return { label: 'Bolt the door', fn: () => { PD.task = 'speakers'; AU.voice(420, .06, 'square', .05); AU.sfx('door', .25); } };
  if (PD.task === 'speakers' && near(3, -3.85, 1.45)) return { label: 'Switch off the speakers', fn: () => { PD.task = 'sealed'; pdLofi(false); AU.voice(180, .06, 'square', .05); } };
  if (PD.task === 'rack' && PD.room.rackTo === 0 && PD.x > 13.6 && PD.z > .36 && PD.z < 1.25) return { label: 'Swing Rack 07’s door', fn: pdRackSwing };
  if (PD.task === 'hide' && !IN.sneak && PD_SPOT.some(s => near(s.x, s.z, .6))) return { label: 'Crouch to hide', fn: () => { IN.sneak = true; PD.autoSn = { x: PD.x, z: PD.z }; } };
  return null;
}
function pdHud() {
  setText('obj', G.obj || ''); const pr = PD.free && !G.scene ? pdPrompt() : null, key = IN.touch ? '' : IN.last === 'pad' ? '<kbd>A</kbd>' : '<kbd>E</kbd>';
  setText('prompt', pr ? key + pr.label : ''); setCls('prompt', 'hide', !pr); setCls('prompt', 'hot', false);
  // a scene can start while Leo is still free to move: the play controls go, so a tap anywhere reads the scene on
  const live = PD.free && !G.scene;
  setText('bActL', pr ? pr.label.split(' ')[0] : 'Use'); setCls('bAct', 'lit', !!pr); setCls('bAct', 'hide', !live);
  setCls('bSneak', 'hide', !(live && (PD.ch === 1 || PD.where === 'home' || (PD.where === 'taxi' && PD.still)))); setCls('bSneak', 'on2', IN.sneak);
  setCls('lookpad', 'hide', !live);
  const sg = PD.sg && PD.sg.on && !PD.sg.aft; if (PD.sg && PD.sg.aft && !sg) { setCls('bAct', 'hide', true); }
  if (sg) { pdSgHud(); setCls('bAct', 'hide', true); setCls('lookpad', 'hide', !live || !IN.touch); }
  const hint = $('pdHint'); hint.textContent = sg ? (!locked() && !PD.noLock ? 'Click to aim · Esc to pause' : 'WASD · Shift run · LMB fire · RMB aim · R reload · walk into blocks for cover · Space roll · C slide · V shove · 1–5 powers') : !locked() && !PD.noLock ? 'Click to look around · Esc to pause' : PD.ch === 1 ? 'WASD walk · C crouch · E use · Esc pause' : 'WASD walk · E use · Esc pause'; hint.classList.toggle('hide', !PD.free);
}
// layering: every flat thing laid on another one (a disc on an island's top, a door in its frame, a plate on a wall,
// a road's markings) is drawn a few small steps towards the camera (R3.ahead), so it never fights what it's laid on;
// the big ground planes are left alone. Run on each scene now and then, since things are added as the story goes.
function pdDecals(sc) {
  const T = R3.T3, bb = new T.Box3(), sz = new T.Vector3(); let n = 0;
  sc.traverse(o => {
    if (!o.isMesh || o.userData.noAhead || o.userData.r3d) return; o.userData.r3d = 1;
    const ms = [].concat(o.material || []); if (!ms.length || ms.every(m => m.userData.r3a != null)) return;
    const g = o.geometry, t = g && g.type; if (!g) return;
    if (!g.boundingBox) g.computeBoundingBox(); bb.copy(g.boundingBox); bb.getSize(sz); sz.multiply(o.scale);
    const d = [sz.x, sz.y, sz.z].sort((a, b) => a - b), P = g.parameters || {}, sk = Math.max(o.scale.x, o.scale.z);
    // a ring's or a disc's own area, not its box's: a thin ring round an island is a small thing laid on it
    const area = t === 'RingGeometry' ? Math.PI * ((P.outerRadius || 0) ** 2 - (P.innerRadius || 0) ** 2) * sk * sk : t === 'CircleGeometry' ? Math.PI * (P.radius || 0) ** 2 * sk * sk : d[1] * d[2];
    const flat = t === 'CircleGeometry' || t === 'RingGeometry' || t === 'PlaneGeometry' || d[0] <= .06;
    if (!flat || area > (t === 'CircleGeometry' || t === 'RingGeometry' ? 2500 : 600)) return;
    // the smaller it is, the further forward, so a small disc on a bigger one still wins: 2 steps for the biggest, up to 6
    R3.ahead(ms.filter(m => m.userData.r3a == null), Math.max(2, Math.min(6, 2 + Math.round(Math.log2(600 / Math.max(area, .01)) / 3)))); n++;
  });
  sc.userData.zd = performance.now(); return n;
}
function pdRender() {
  const r = R3.rnd, T = R3.T3, sc = PD.sc;
  if (!sc || !PD.cam) { R3.show(false); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
  if (!sc.userData.zd || performance.now() - sc.userData.zd > 2000) pdDecals(sc);
  if (!R3.shown) { R3.show(true); R3.octx.setTransform(1, 0, 0, 1, 0, 0); R3.octx.clearRect(0, 0, R3.ov.width, R3.ov.height); }
  const c = PD.cam, sg = PD.sg && PD.sg.on ? PD.sg : null; c.aspect = V.W / V.H; c.fov = (V.H > V.W ? 82 : 68) * (sg && !PD.lock ? 1 - .3 * sg.ads : 1) * (PD.fovK || 1); c.updateProjectionMatrix();
  if (!PD.lock && PD.tp) pdTpCam(c);
  else if (!PD.lock) { c.position.set(PD.x, PD.eye + (PD.gy || 0), PD.z); c.rotation.set(PD.pitch + (sg && !RM ? sg.kick : 0), PD.yaw, PD.roll || 0); }
  else if (PD.shot) {
    const s = PD.shot, f = s.d ? Math.min(1, s.t / s.d) : 1, k = f * f * (3 - 2 * f), L = (a, b) => a + (b - a) * k;
    c.position.set(L(s.p0[0], s.p1[0]), L(s.p0[1], s.p1[1]), L(s.p0[2], s.p1[2])); c.lookAt(L(s.l0[0], s.l1[0]), L(s.l0[1], s.l1[1]), L(s.l0[2], s.l1[2]));
    if (PD.shake > 0 && !RM) { const q = PD.shake * .12; c.position.x += (Math.random() - .5) * q; c.position.y += (Math.random() - .5) * q; }
  }
  R3.gritUnits(true);
  const tm = r.toneMapping, ex = r.toneMappingExposure, sh = r.shadowMap.enabled, st = r.shadowMap.type;
  r.toneMapping = sc.userData.tm ?? T.NoToneMapping; r.toneMappingExposure = sc.userData.exp || 1; r.shadowMap.enabled = !!sc.userData.sh; r.shadowMap.type = T.PCFShadowMap;
  pdGrit(sc);
  // on High the glow and grade only run where a scene asks for them (userData.bloom, the dark scenes): over a bright
  // pastel world they only wash it out, so the daylight scenes are drawn as they always were
  try { r.setClearColor(0x000000, 1); r.clear(); if (!(sc.userData.bloom && R3.postRender(sc, c, sc.userData.bloom, true))) r.render(sc, c); if (sg && sg.mode !== 'none') pdSgDrawVM(r); }
  finally { r.toneMapping = tm; r.toneMappingExposure = ex; r.shadowMap.enabled = sh; r.shadowMap.type = st; }
}
// realism: the grit (noise in roughness and colour, darker where things meet the floor) on every standard material in a
// scene, once when it's first drawn and again a few seconds later for what the scene adds as it runs. It only compiles on
// High (R3.grit's own check), so Low and Medium keep their shaders.
function pdGrit(sc) {
  const u = sc.userData, now = performance.now(), hi = R3.hiFx();
  // the graphics setting changed under this scene: its gritted materials recompile with or without the grit
  if (u.gritHi !== undefined && u.gritHi !== hi) sc.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && m.userData.grit) m.needsUpdate = true; });
  u.gritHi = hi;
  if (u.gritAt && (u.gritN >= 2 || now - u.gritAt < 3000)) return;
  u.gritAt = now; u.gritN = (u.gritN || 0) + 1;
  sc.traverse(o => { if (!o.isMesh || o.userData.noGrit) return; for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial) R3.grit(m, u.gritCls || 'obj'); });
}
// the card at the end of a chapter
async function pdNext(title, line) {
  const el = $('chap'); el.innerHTML = '<div><div class="n">Past Due · Next</div><h2>' + title + '</h2><div class="p">' + line + '</div><div class="tap">' + (IN.touch ? 'Tap' : 'Press Enter') + '</div></div>';
  el.classList.remove('hide'); AU.sting(); G.scene = true; const t0 = performance.now();
  await until(() => (IN.adv && performance.now() - t0 > 600) || performance.now() - t0 > 8000);
  el.classList.add('hide'); G.scene = false;
}
function pdFree(x, z, yaw) { Object.assign(PD, { x, z, yaw, pitch: 0, lock: false, shot: null, free: true, eye: 1.6 }); }

/* ---------- Prologue: the Registry ----------
   Registry headquarters, as a working office that happens to be the size of a sky: desks to the horizon, clerks
   stamping files, screens showing other universes, retrieval agents filing out on assignments, the workers who aren't
   built like people. Then the office at the end of the hall: Ranger, who runs the Registry, only a shape against his
   window and a voice (his face is never seen), Vance's report, a
   projection of Dubai, the order, and Dubai simply stops existing: no blast, no fire, buildings and streets and people
   just aren't there any more. Then the order about Leo, and the title. All built here from boxes and canvases. */
LOOK.clerk = { name: 'Registry clerk', skin: '#9c9a96', hair: '#2a2a2a', top: '#3a3d44', top2: '#33363c', legs: '#2b2d31', col: '#dfe6ee' };
LOOK.official = { name: 'Registry official', skin: '#b08766', hair: '#3b3b3e', top: '#1f2126', top2: '#7c1414', legs: '#1f2126', col: '#dfe6ee' };
// the other universes on the Registry's screens: paintings and pixel art released into the public domain (CC0) on
// OpenGameArt.org, credited in MUSIC.md (Two Suns and Winter Line: "Oil painting landscapes" by jap; Tide Line: the
// beach background by bevouliin.com; Night Market: "Warped City" by ansimuz; Ember: "2D Platformer Volcano Pack" by
// Tio Aimar). Earth is drawn. Each is cropped to the screen and kept small, inline, so the one-file download has them.
const PD_UNI = {
  a: 'data:image/jpeg;base64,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',
  b: 'data:image/jpeg;base64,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',
  c: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAkGBwgHBgkIBwgKCgkLDRYPDQwMDRsUFRAWIB0iIiAdHx8kKDQsJCYxJx8fLT0tMTU3Ojo6Iys/RD84QzQ5Ojf/2wBDAQoKCg0MDRoPDxo3JR8lNzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzf/wAARCAEYAcADASIAAhEBAxEB/8QAHAAAAgMBAQEBAAAAAAAAAAAABAUCAwYAAQcI/8QAPRAAAgEDAwIFAwIEBAYCAgMAAQIDAAQRBRIhMUEGEyJRYRQycYGRI0JSoRUzwdEHJGJyseEWQyVjU4Lx/8QAGQEAAwEBAQAAAAAAAAAAAAAAAQIDAAQF/8QAKREAAgICAgIDAAIBBQEAAAAAAAECEQMSITEEQRMiUTJhIxQzcYGRof/aAAwDAQACEQMRAD8A0ckltn1BV+BVB+ic8g0tRW4J5zRlvHtYFlyK9fVHlE2hsG+5VPzV8NjAw/hAY/FExNHx/CU/kU/0y2SeIHywue1TlKkFKzPx6Osh5Aor/AkQBgRkdq1CaaFXI4qD2hXO7mo/Lfsp8bXYhSz28Yx+K54NnIkb96PubJ2OIm21R/hdwT/EckfFMmv0VoHimmzhWzRUfnMQCMk+1HWlgkYxtJNNYbZEA9IFJPJFDwg2A2VhuGZCc0V9BCvLZP5osDA4rxgGHNc7m2zoUEkVxCGLhABU9yE8jr8VDYqnJ5/NDzyykERDB961WwbUgp3ijGXYKO+aWXN/p5zumX9azOqy3bzkS7h2+DSt7SdwSEbHc10wwVy2Rlmv0H3siyTN5QjKE8ECqFj59WKqtLe4cbI42P6U3tdIuGA8zj4q9pEKbFjM6t6Mj8UfHejygGhLOKaxaOox6Sxo+20pFILIPxipyyRHWORlZWuLg4Vdi+wFRj095pFDDIHXNbkWUePtA/Aqs6chOQBSfPEf4JCS0soYQAUH6VK70S2uFLovrxwPenRsF214lsY8gZ/Wl+X2mH4mu0ZSHRJhJhlIH4p/YaJDEu51yfxTWJSOteliTwKSWaT4Q0cUVyylLGEdVBqTWNuw5jX9BVoY96kGJqW0v0slD8KFsoF6JVyQog9KiuIbPWuAas237Ckl6JFVx0FVvHGeqCoyuVGMUK7tjrRjFiymvwhcRwjrhSexpTeaZBcA7lH5ApjL6u+T81XkjgZNXVohKmZC98MBmJhdfwaXnw2UP8R1/St3JHv7Uvn0+RzlSf1NWjkftk3H8M3FoFsBlyTRC6PaqOI1/Jp1Dp7hxu9X603tLNBj+COO5FaWSjKNmMk0uDGfKB/Aof6K2Rv8g5+a+mpaxlcNEo/Sh7jSbWXrEM/FTXkL2O8Lo+e+Vbnjbt/Sq2hC8pg/ithcaJaqTw5+AKWXGiBm/gh/2q0ciZNxaMxMr44WltxBI5LN29q2knh2dkyA2fmgX0a4TKyQ7h7iqRmhWmZNYgv3c1YscbDhcVo302JRtkhA/I5oCXTdrEwhsfNNsmATyWgbp+9RFgv89NvKKfeK82I1a2YVi3hj+1AT79a5gfbFHusSnA5NVMqnvRswA24VWxb5o90T3zVLRp1Bx+aOxgJ1EilXGQaAksipO05FNJlCjIahmckcLW7MK5ImXrVeKMuNz9qGYYPStQT6BbzZ4C5x70yt5iMblH5pTA6py5wO4o62u7eQlVYqfY1ORh3azwE4Jx+lMUv2tcHaJI+zL1FZs3EQHByfirrO53Eht23tUnCxlKjTReJIDwQ360Qut2kg6kH5pJDp8Fz6vtPyKZW+lxxgENnFSlCCKKcmMYjDcqGjPWi4oiq4OD+aGhjSMDGKKRmPfIqEv6KxX6WKMdhXFsda7p3r3I9xUypwOe1RYheSeKkCPcVB9re1ZGZ6Crj3r0oOmBVJ9HOaoluircNxTKLfQmyXZZNp8M33LXiadbqMbQRVJutwyWJr1JHk7kCnqddi3H8CI7GCMYRQB8VasKL0AqhVOMk/3qQYjvSu/wBGTS9BIAr2hvNNTEy45pXFjqaLia4VBHDfbUx80vQydnE4qOc9qliu/FYLTIHNcPxUsHua9rWLR5jNd0r3ioNtPUmsF8EgQa9ziqsKP5q93IOrCjQNj0qG6kVEQR55UGvfMj/qFR+pj9z+1b7egfX2em3iPVBXC3iHRBViurD0nNe1rY2sfwpa1ib+UVS9gp+04oog+9ejPvRUmvYrjF+gOO0CHnmilXaOK9Jx2qmSRu2f2rW5C0olx4rzIzzQu6Rjgc1NBIO4/FHWjbWXeWpOSortg7KKhvkH8oNcrSN7Chya0elSape2RjkrRGOOST+KrLleimim/QGl7BpdOglHrQUuuNBUkmPp7U0lvFjHrGPzQkmpxjneAPzVYvJ6JyUBavhuJyRIDz3pRfeFZhnyXDD26Gn83iCKMYBzQq+IEZuUyv55q0XlXJJqAhtfC87nEo2nPcUf/wDD1ZchhmtDZaja3JASQBj/ACnrRVzcxWsfmO5x2A70JZsl0MoRqzJJ4LU53t+gNLr/AMGXCkmAqR2BNa069zhbc4+TQ11q8v3GDavvTRnlvkVqB8/ufDt3AT5kDY9+1Lp7QxnBUj9K+lpqSTDBjDe9DXVhZXOWMG1v+mqrK1/JCUvR80a2yeaj9KqnJUGtvc6XbAkBTS6XRwT/AA2/eqKdgFbPI/Uc1dDZzOM7SBRdtGgwWGTTKOREABpmwUB2enyBgXJFPrG2aMgpsI+RVEdyAOgP4qwahjgJU22zIdR7VxyF+M0UrErlWz8VnfrN3IyDRUGpFB6xmpSix1JDlZT2NWfWGMctikcmpxtyvGKDOoI8u2R8L70vx32HejRNqSE8vVUmpgDAJNImntW+12FeCWPsxorGjbscLqUhcYbA/NWzX1zGu5ug71lri6ZZMo3FSGqSlcM2RTfELux6dYlY4J/arVu2lXBHPvWZjmdnyM9eKdWMrkgSAH8CtKCSCpNje0UkZajUoKKQAYFXCQjGDUHyUTCwRjrXvOOlCecRzmpJOwPpbFJqx9i1iR0qIc56VYkoz6sfpU3kQDKjJrX/AEY6OYDqpB+KuFyO4oF5GJ9qgWz1NDRMKm10MTcr2Ga8+pH9P96CT81MgYoaIPySCDd+y1E3bdgBQ7YAqI5oqCA5y/S9bhyetERMH69aBU4OavicZyKEo/hlL9CygoZ+pxUmkz3qGc0sU0NJpkGXIqG01aW7CoswqiEIq7xn0nFWfVyAdF/aqWYYqlmwetHVPs2zXQUb6UfyLUf8QkByVGKDeYCh3nJ46Cisa/APJL9HsN3HKOoB9jUnuIk6tn8VmfqWQ+k0XBciQYJ5pXhoKzMYzXRfhOBVQLcEHBqsZ7VLJFMkl0C7JeY4P3n96tW5kX7vV+aozXpHvWaTMmwr6wAdKElv5QDgDP4rw1BgDWjGJnJinUDPNkl2JHY0mlWTPOa1EsW6l9xaqc5FdEZJcEJL2IgpbrVLgoaaSWwUk0NKFIIYVRMWiq1nMUgdTg04hvY5eJicH5rPShkb0jiqHklA7gVnBSCnRsBLp8bcyHPtUb2+0+OP1OHB7CsS10w+4mg7m7d+Mk4oLDz2HY0c2sQxyFoVAHaqTrkh6NWZEhJ5qYf5qmkRTTxa0mcSxq35qxr+3YZRdp9gayhlAPWvGuAo60PjQRusmOlTEwxg0IAxPTFTII60QBKykHg1aJs9TS5pMdjUGmfHANajDY3IH81VG9ycFqUGRu+RXm49c1qMNJb3HQ1V9T3J60CG968LijRg03fzUWuM9GNAMa8BNGgDCOdmONxouE46ilkAJNNbaNsAnpSswwtlyAabWw2DJ60qgJUgntRPmknrU5KxkNROF4zUxdcdaVeeMdag04pNA2NGujng1OO5OecUmEpzwTU1nPvzR1NsaGOfNW+d7GkC3TY+4/vU1uz/AFUjgNsPN4PUivQwJ6ik4us96sS4OeKGhthyp4ri/wA0Glydo3VE3ILYpNWPYUZKiJqGacCoNID0NGgWFiWprJg0vD4Oa9acqa2prGYkJ713m46UAlxnrUjOOxoah2DPN2jOarM2eaCefPeq/OxRUQOQe0y+9VPMtBNOO5AqiW4A6Giogcgt5wDxQ8k6nvS6a4JPWhzcHtVFERsYSTCp212qHk4pRJdcUO11Ta2CzbwXCyKCGq7eaxFvqjxEBWOKdW+sbwN2DU5Y2h1Ieh6l5gFKheKRxUGvB0zSah2GjTComdfelLXWaqa6+aZQBsNXnB71TIynvSw3Pu3FR+qGeDTKAuwexQj1DiqHjtpAQcA0LJcEigZpzk7cn8UyiwWW3cCRH0ODSi8kZQcDirJppWPCsTQ0gmI5XNUSoABK5Jqhm7UTJBKDnZVDwy//AMZp7MVE816CAKi8cy//AFt+1VN5g6o37UTEpHAqhnzXjh26A/tVbRynojftW6Ma/wCpix6k/XFQku4scL/alQuDj1MDUHuBS0YNkvB/Koqhp3b2oMzAmvDMKJgrzGP9NQMhB5xQxmbooqJkPcUTBZuMV4J89RQgJNWIDWMFKwY9KIii3HpVNvGWPNNIYsAUGzE7W3VecZo5BxwKqiAFEAgCkbMTXgVPNVhscmotJQMWM9QLZqtnrwv2rGJs5B616rmqPN55FTVxWMX+Yamjmhw1WK1YIUjkmio5cUvWTbVonGOaVoweZ6gZ8HNCiVDUHlUdKFGsJjuSWIY1asxzSnzfX1q4TcVnE1jMzfNVPMD1oHzT1zXSSZANZINhwnwK43HsaAEnHWvDJRoAa1yfeq3uOOtBGTHeq2lramCmn96pkuM96GaTjrVLyZNGgF0s/wA0K0596i7FqI0/SbrUmPkgBR1dulNwkEFeXjrVJkyea0Z8NJAM3E7P/wBMa1UbeKLKw2mB7t1poLboD47EiLI5yinA71fHJJGc8GjJYZ5fSgVF+K7/AAslc78H81dQx1yybc74JwX4JCtkGrpLjA3bqosbIzTtaXHGRlJB2NU3UE9lKYbpSvsezfIrnnBRlRSLtWXteE8CvFlY0H5yDoakJd3filowYDn7mqQZR3oEzheB1qJmOMk0QjAyL0qt5VUYGKAM57VAyknnmsAJeUnuKrZiaHMpqqSU460TBDEdzVbBfahfNx7moPcsKxgguFPU1BpFPehDNnk1DzxnpRMEvz0IqmRHIO0814Lhce1RM47ZNYwMW45rzOa8xmuzjpRMec14c47V4zc15n3omJLnuakME1AHvU1BNAxNaJhTJ+KrjTJo2GPkVrMFWyAc0YGwKHTCirFOeTSmCIzxmpGSqS3zXhbA5rGLTPjvUDMexqlmB71WWI6VqCEib3NSaTC5oLfUzJ6K1ALPONTEuaCBzU1JrGDBIwqYmb4oQMe9SBPatRgtZGPerA596EUmrcmgYuLmoNIaiz+1Us9YxaJM9amkxwRmgi+Kj5pU0aMM0k45qTScYoGGXd1q1pOaWjBDP7VEv+lQDYHNeEisY5nFQLA968YjsKrY0THrNVbGvGNTt0VpAZOntTQg5AlKgnT7MzyAspIz0rYWSC3jCIMt/SvQVnBqIiXy7ROe7n/SrrS9uEGBnrnmmyY5NfiDCaTNDNJJjkqvxSW8Znfhsj4qUs7Mhd8rjrzQckhDAKQc80uOFMac7LU44xVoQMORQyu4/loy3bcRkU0lQqp8ErO3xeKVrRtbRT2+ydVdQOjDIpdaKsZ3kc+9TvLzbFtWTZ74Ga5clzaotFKK5EV7b6al6YJ4V8ljgPHwyH/UUBrOgPYwG7spjPbDlh3Ue9ESeTNcLHFEZpZGHLHkmtZDpNvbQkSSEFhgqTkfIp8rWOv0XHFzs+YJIMZyK8aTd3o3xDpRsLuV7Ub7bOcD+X/1ShZVPOadcqxGqYQzkV4JMfmqfM3H2qYYY5ogPd/PNRZx+tRZhUCwHasYmWqp2FRc596ocE/zVjE2ZPiqmKVAqR3qJHuaJjmcDpmoGQ+5rmwOhqtvisEILDFRJFRJFRJogJ5ArgCTUVxVoBNExwQnvV8SYHTmuRMDFEonTIoGJRJgZ70QnsK8ghlmkEcMbOx4AUZNaGx8NXOzz75GjjXny1I3N8fFK5JBSbFlpaz3LhLeJ5W9kXNPbbwnqcwzIkcI/wD2N/tWz0I2K2qRWaJEQo3xA+oH59/zTKTpXFPyZJ0lR0xwKrbMTb+CZyQZ7yPb3CKTTF9AtrOPbGm5h/MwzmnO5oXXaxCA8rjOaulVJ4yUINJ8075fA3xwrjsygstPlkEd9ZRlSceamUYftVWo+CoplMmkXOD18uQ5H6GmWqw7baSQDBXrRGlXgl0qIxMGm24YA45qspSS2ixEov6yR851LSdR0xyLy1dVH86jK/vQG+voa+JZbS5a01q1PlHgSYyce5HQj8V7rPhGx1OAXOltHbysNwK/Y4/HaqfK41uqv36E+NStwZ86D81Lefmml14Z1m2cqbMyD+qIhhS+SzvI22yWsqn2KGrKSfRJprs8WQjuasWQ/mqPLlH8jD8g1Yqyf0H9q1mCY3JPNWb81VBbXU3+XA5HuFOBRC2wjfZcSFXHVFHP7mik30BuiG/A+apkPPFPI9FguLdZFuHQnoSMilt/pF3atjb5qHo6dDS2roNOrF5aoM1XzadepEZTBJtHJIHSgN/OGogComNFIe5oGKQDtR1rBPcttgjZj8CgEuDZNSGX4VST8Cn+l+GGdd95Mqt18tDk/qatWD6XVRaxHbFtBJA5pFNO6Dq12Z1La4kOI4JGPwpqz/Cb09Ydo/6iBWg1WKaN1lt5WKFcY9qV2N3L9YFnbdtODn2qkYuUdkBtJ0xVc2U9uhkfYVB5w3P7VQr4BwOT3o++k+puZTG2Ytx2g+1VRWxJ5xj2Fd0OI8nNLmXBdYwM+DjinMEC4A4oO3byU27CfwKJtpPMkUeUQ2eGHaubJJstBJBZt8gjOQR3rNXDtFdNEw27ScfitbcQlgGV9rAUj1HTmlQyIVkf9jQwTSfI2WLa4FRuXU+hjj2NXwalIjetf1oJo5EbEsbL+RVqmEeoyZ4+2uyUYtdHMm17HR1cCDdu5pVNe3N2wXdjccACgzgkt0HYUVpnqvI80nxxxptDbym6s1OjQW+lQNey7pJlTLEDO0fFHWt5HfXCOWyhPTNWW8KCAxuMhhg/ikjadJaTEqSilvQ46H/Y15bqbbk+TuVxSS6NNqukQ3sJZFAkA49mHsa+Z+IPDs1huurVGeAH1qBzGf8Aat5bX11aqN/rXvg9a6W82T/UhRJayjEyEdvf8ikhvDjtDyUZ/wBHyITbjipmRjxmnPjfQP8ACL/6i0H/ACc/qTHRc9qzAkbPOa6otNWjnap0w0s3vUS/u1C72rs5ogCN61xZfehua7J9qxi8lD71EhD2qoFuwr3e2OlAxzBaqYe1TJY9hUdp74omI7TnJzmpbaJKE/FerD8UbMVIvxREMTOwCjJNWiLYPVx8VfCmSOMCrQwyly+ETlkS6Hen+DdTvYIri3Ns0UgyGEvSn9h4CMZD6ldBgP8A64h1/U1LwXNdWluUTaY2O7y3OM/j5rbxSJcR7lz7EHqDXmZ8mSEnG+DsxY4TjfsRR2VnYxlLeFYwByR1ro5xJDkjdH7irdTt2EjBuUYcH2NAaA0kd3PZTodjEuhHQe4rLmOwHw6FlyrQXW+1kZXHKsDg1ptA1Y38ZimGJ0HJxwaA1qxjhjNwTtVOSfasfcau8F2s9hI6uv8APjG4firLF/qI8f8AonyfFLk+nXkXoLKOlYqfxRNp+rOiRBoQdsik9fmjtK8RPLp4lmeWedjt2EYUfnFZDWkkXUrgyLjccjHtW8bB9pQyIbPkpKUDby6zY6lZTbG2MyENG3UcVh7HUri3ZvJbt9tVRE7Dg/8Aaf8AShoA4myOua7MWCMItHNkyOTTG9zfPdxwyTjLq21h8GnelXs1i7WHmFoSMx/GaRSWTTqJEO0Zyx+K12hQWdwzzzyedOVAxt2jFRzyiodFcae3Yj1DxHPFdwG2kJYelieeQa3Gj3E91ZCa7iRGJ4x3HvSbXPC1tqEfn2aiC4HYfa3+35qtNW1Gz0+S31C2YTxrhZl5Vx8/NcmTTLBLGuff6XhtCTcuhvq2q6bpygXPlu5PEagE1TLqCNp0eoWdp50TfcoAyBXz+8WW8kaViTJnNPvBGqtbXBspz/ClbjP8rf8Aumn4qhj2XLXYFm2nq+EPReRazZMLceWy/eo9qyOo2P0WoBJlbJxyxyDW3n0kwXf1umsI5M/xIz9jjv8Ag1PV9MttZt/Kd9siHKuvVT/tSYs6xy46f/wbJhc1/ZkY7n6G4QLzGDkr7itNHYGVRLbMrQSYZAe1KrjRbPcitdmRk6+XxRei6jCsFxZwsy+WCU3HP5psr2W0BYR1dSHCwQRwuksysCMNnGB+lZrUPCmjzGW5gd0CqXMajIP4oa0unW7u4JGz5g3c1Xb311BPmMbkXJOewoLFOL4YXOMlygKwbSpbeWIWy290ATC5yytjsfY038KXBacJJMVV/SqjgHilOr2Ko0d5aqfIm9QA/l+KBt55bO5R48gI4aut44zg9fZzqbhJWbaK6aKbY7dG2N8/NUsAdUnDf5iRAiq9UjMc8d1GrG3uyM4/kc/71PUrqO2iiuX+/wAvYx71yx9V7Kyf76PLeVGsXkmI2x7ix+BWOFwTJLLjBckge2aMuL2R7OWFThZDyKAEZCgkcV6WHHrd+zjyz2qipc564AqaysOmaizqDgLmujmVZMuu4bTgD37V0NkUjQaI8R9Uz5PQA02aJUYyRenI5HzWVspHyDkAe1aC1nVlHmPhcc1xZ4VKzqxStUQluHjRpc5QHHPvQb6tGM4Qk/FEa3eWo08RWpBLvz8YrOFgBzT4cakraFyTcXSYxl1JmztQfg80tcB3Lv1PsK4PnpUX3SHBbj4rqjFR6INt9kS4Z8DoOK0Gg2ADC6l4UdM0s0nTnvbtYowdo5ZvYVqjYuAVHpijXHxXN5GVL6JlsONv7F8V4HkfH2J1o6yu7S53wy4weMnoaydzdPHmCPqx5NFWaBBtJJYYOfeuOeG4nTDJyOr7TJEJNk+/H/1N1/Q96VfWiPdBOhjOeQw71o7KRbm2VS+HX7W7g0r161kuI/XABMo/zF/nqGOXOsis48XELhW11K0+hvI1f0ejPcfFYDxF4PNoXn07Lxjkxkc/p/tWu0ufdZRs2fMt5Rk98GtUY4Z4/UisrD260HN4n/QVD5F/Z+eGwjFWUgjqDXb19q+ta/4Fs79mmtwUkPYHBr5vrGhXWlTtHPG23PDYrphljPohOEodi4SKexrjIv8ATUNmPevCPinEJGYf01Eyj2qJVj2rghPWtwYkJR7V6Xz0Gajswa92gfmtwYZJbs34PWrlQKdqDJHUntV2cDAwBXi4UcfvXowwxickskpEFiLP8571oNKt7CG5+mvUkW5BHUZX+1IS/GRWw8Isup8Sx5mjTasw647A1PypOML9D4EpSocyaXJ5aeThWT1JgcGjdNuJCSyqRMnEsX9Q+PmlN74ifSpxa3482PHpaI4dPz2NONGmtdRkW9tZQcKQ6989ifavGyKetyXB6WPVy+rGsypc2+V5VhxXzzUNSvLHXYpPKMaQSfaT947/ALivoyxqhYrkBuSO1Z7xXpYurfeibnWh4s47ay6Zs8G1a7GmbbVLM7cSQyrWB1rw7NZs5iBaMHjFEeHNbbTJzb3O5oD7clTWzM1rf2jSJIhjxkse35q0XPxZ0uiTUcsb9mN8F3Nul4kM4X1ZX1e/Y1ofFmj289nJdKAjxLnP9Q9qxesmyivvN0+Ys4bLbR6c/BqhtSv9TnihnuZZEBHpJ4ArpeCcsiyxdElmiofHJWWW9mQrkthR0PtRFpFbZeRot5UcHHBqu9kIAhj5Zz/amkMCi3RTgHoarJtK37Jrl1+FkzJ5HQDjGKlprGIh1OMUunuPMuRAnOTim9tbBkCLIquRwG71KS1jyUi9nwauKUGKOaIgqw5x2q8pFIh3BWVh6gRkEVmrd7rTPLaaNhCzYYHoKfWTQyEyQyHBHKE15U468o74SvgBufDWnykvDGYn6gKxANXQaFp8Cem2UO3Bfqc/rTWuYblINL8k2qbH0jd0CXCsnEZbIGBULSIR4kz6jnIPtV4lAkEUo5P2nsahf2zTxDyW2yIcqayfpgr2hRrOkM0v19iQsijc6dnFZxplj1lmgXAlTOPYmtONSkt2EV3GU7ZxxWe1NYYL+KcDaGBBI6GuzC3/ABl/0c2VLhoH8r/8vIrNhvLGKOYxiMxxsElkUplvtb/3VWo2DzxJqNsCXiAEgHdexFCXlrcxW6vJG2yQB42HIq1qdcicxsfWto76HHF5e6S3JV07kVVq2lLc2UM8EYSVFGRjrUtM1QWslu10SI50ALezDoa0c/lsm8EFSO1cznPHMrpGURdYXUdxZLGAA6Aek9iKy/i6dTcQwp0C72Hyab3sbafqEMyH+HIQGpH4k8ttSypGNoyRXT4sF8ikjnzyelCoEKu5v0FUz3G2PaBlmrpiGYYPFDz+kZNeolycRDczGpBGPsKivHOann3OKLMgiFCpBMuPxV8t3hditmgCSe9VsxJwBQ1t2zXRe07Ocdfk1wTcfU1Vwxs0g9qJkxnCimf4CisKcn+1F2lnLcZ8teF+5j0FQhQySpEmNzEAZNaLw55LWt5Zyr5d0rZ9Xt0rnzZXCNopix7PkYaP5OnWgQMi7uSz9WP4pkbyK4s5gWUrg+sDGPmk8EtjFeCKVdzE43NzmpeMGW0s08gBVm4O3uK81w3yJPtncpawf9GctSbm+VM43t1+K0mrpBY2kc6DG0Y/7qx1pci3uY5TkhTzinOpaol7p5hDHHUAryP1rszQfyRro58Ulo/0c6Ez30BeKXynJ6dqbwveW8oiuVEsTcbiPtrD6HqgsTtkPo6hgeRT+HxgmQroHX3bg1yZ8GTZ0rR04s0NVb5H01vAYpQY1TfyWQYyfmgrK5uFQR78qDjJ6imVo0F7As0B4YcrmhrnTJRuktJAJP6W4B+K5YyX8ZFnF9o8lvLiN9sThvhqomSLWbSWG9t4pCpHB60slu2O5LiMq6HDqeCKFt9QkikMgYnY3X3FW+Li0T+T0zIeLPDjaPN5sILWzHp3T/1WdyB0Br7vfWtrqenDzVBSRf8AzXyHxPoFxod2VZSYHOY3HQinx5NlT7EyY9eV0Jc89K7PxXueK4Ae1VskRJHsa8yP6f3qZ+K859s1rMOWcDr+1VyMx4FWiPnceTUggFexZ54OqueBTrw5d3Onyu8BIGfUe2KHtrR5gXCMUXk4FGWsn1KkIgRV6Iv/AJrnzyUotFsUXsme3sN1q99POCGmzkoDzjtiqtLvbnS74S2zFJF4eM9GHsahL5sF35sLFX6qwPSrrhGvpBMoVbkHD9g3zUK+ur6Lc3a7PpujatbatbCWBsMPvjPVTUtWuIbWylmndURVPJ7n2r5xpstzp99HPEwjf26hvg/FU+Ib+8vpw13KTj7Yxwq/gVwx8K8vD4OqXk1Dlcg9vIZLiQqcnaTn2NPLK4aWwvVHDCH1IONwxyazVjOsLt8jFOtMuUhtbme44V0devUEYr0M0KXBx45ciBeh5qdpMYJHYD1EYFDrIMkURaossqqzhATyTXW6rk512PNFsnud15I3woqi4vmimeOPDSZxn2Fe3eqpFbraWRIVeGf3pUh2gufuaueEHJuUv+ispKKpBaSmAmTeTIfaoG8n3iRpWLUOMk+9Sxmr6r2S2ZrrPxgGt/I1O2EkZXGY+D+1VT6/bxMH08zqR1EgFZgKe9STBbaTXI/DxJ2kdC8jI1Vm60PxUbiQR3Kdf5q0sN5BKMq+Pg8V8+0mKDy1zHl1/mrSW+4jPvXn58ENvrwduLNKuTSAq3IINSrMzJKnqjkYfg0HLqt7bji6IA/qUGudeM5dMq86XaNXc20VzGUlUEe9ZfxPBbRaY9tuzLGwMZH9x+1Br4vmt42D5nmP4Cj9qzeoajPfTvJO33HO0dBXX4/h5VK5cJHPm8nG48dmt0zxDbQ2kMMyqHCbCv8AvTfT7+2vYHgMIjaHgxkcY+K+bWyl5Dyi7QXy3x2rTWtyEvIJ4TmKReoPbHINN5HjRj/EXFmlJcjXxNp0NxpaXFrjEQyMdxUPD9281mkUpJHQE0y0ho7rTHhyDglWFUi0S0UJEu1e2etcqn9dH6Zdx+2yBvEfOjx5+9WA/Y1jLhJC5d8nPett4mUf4aG7BhWRaTfGwbqK7/DbUP8As4/J/kKMk7qhO+VWr9u0MxoR8kfFeh7s5fRysWbip17GuF6VYI1xzQbCiv8ASpouauigz6nJC+1ExiIIdqD8nmttSNXIJ5oQbU6+9eZK896sSMZJNQlK9MVm16MlZEMd4f8AmFaDUZYZNOtNSBZbtwY22HAYjuazgfYea0Gm2X+KaayRS7hG3qixzHn+Ye4PeufOkqk+i2K3cUAW85knMsrFu5pl4pu/NsbOLdkrk9e2KXXukX9hIUkgcjsVGc0Eyu7/AMUEEcYagoxnNTT6M5OMXF+wnRbmG2uxLPF5qgY2EZzmtetzo1yDBPbtCCMkMMCsLsZWyoNEXd6zoAWy+MGhmw/JJNDY8mseS3V4LVNVaHTz5kOBgg55pjb6dbQWyyXCO8h5IHb4pTo9wlrdLLJuwO69RWxtpPrsfRXFrcPjJjlXa1TzzlBKPr9GwwUm5EtG1S3tQEjWRU7jqBWphlSeMSRMGU9xWXexLvGy2bw3AYbh/Lin2m2os4mUHhmzj2rzcyi+V2ehitcPoD17SnugLi1A+oUYI6bxWeg0y9DMxtnKk4KkY5rd5FeEgdaSGeUVqaWKMnYms1kFl9NLG8bD7d3tVEkcd9bS6drFv5kR4WQDt/oacuA7hvaplEON2OO9ZyAouz494l8IXOkM09o31NkTlXX7l+CP9ayxK+9fetStIZPtOxj1IHB/Ir5x4j8G3DXbTaf5RR+Sm7bg/Ga6sU9lyc+SFPgxoK+9dnPem48Lajna3kIfmUU40jwFPeORLeIMcnyxnH6mqtpK2TSbdIAjQuwVAWY9ABTjT9MgVw2oSEHr5Q6/rUFeWU7rCyaK2LdV5Yj5NVXOn3Ss0q7ivU5PNd85uXF0c0IKPLVmpTVLCG1MFrFFjGGz3pXDZ28MxuoAUHePORS7RpLd9QSOUGKJlw3qzlu3NM9as5rC3SeGYyW5OOlcbhpLW+y++y2roHvoCk6zvEQp6jHFQCIk++M7gmCR7itjpTWWtaOIgeSuGU9VPvWM1y1n0u62MVPZSBgMKGHJu9Hw0Pkhqtl0XXMa3ETzW5yIm9Q7rSPVpd123PYD+1E2V28dxKqnC3ERUj8Uqmcy3LO34rswY3GXJz5ZposjUde9e3dyXjWJM7F/vVbSZbaPxXjphWNdNc8kLKBRbDbGoHXHNURLkg1ZISTTPsX0cikkKO9EMhGB7VXCQGB9qKmdfLz3NK3yYjEyr1FTkdCvHWh1LNwOB71dHH/Vzmg6CeKGc4QZNFQ2T5y1E2kCoN5phbxiRuMVz5MtdFYQLtKiKryMAU6s7hWbaozigJGjisZWiYO6DJC9aRwas4P8P0n3rk0eW2jp3WOkzZysuDzWI1zVBPcNFAfQpxuHerNU1id7QRRnBbIcjrikIBzyK6PG8fX7SI5s23CLd3FRz3qLnHAr3tiuw5yMrZTHzmmGjShAu5sDdyM0vkGUGDz7VZDG62plA4DCo5EnGi0G07HkWrzaXqPnQHIP3oTwabw+I4r+ULtZGPQHtWNvnL+W687hg0ysliaJN52OpyGxzXLkww1UmuS8Mktq9Gu8WTBdKjTu5BrFmUc571odbuFv7a2SIl3jjw2B1NILjT54ovMmGxfmj4msYU+xPITc7Qvml3HHRajyw9hVqxrn0gk1bEq5zwT8123SOYlaWklxlYl3MozgHnH471YsWxsOMEdj1q21hD3pwSqoNxIOMVcms3UUzbSksfTbMgb/AM1CTk39SiUa5BZi7+lcBfivYotowpzTrTtfjlu4ormzthG7YO2MCtRdy2FiwH065IypVBzXPPyZ43q4lo4VJbKRhItMuZz/AAoJG+dvFGw+GLmTHnMkK9yTk1oZdaj/AJY2FDvrCn+Q/vSvNmfSoZY8a7YvbwpZbQHvpd3wgxS+WzuNA1BJrK6ErpyQBg7e+R3FaJ5PqrR3tMmRCMis3f3LSXqzDO5eGB/uKGOU5WpO1+BkoqnFH0C3ni1CwiuYftdcge3xWE8TylLsq8Cqc8OO4ptol/Lbu8MBBgZDIFPQe9e+KLb67TVmgVWeNssB1AqOBfFlp9D5nvC0Y66uvNwFG0AdKGT1GuMb7iDV8MYX5NewlquDgbsts1jNwqShijcemtFYwfRtut5gme+Oaz0QKvuIxRDXbA5BOa58mNzZWGRQRubLUNyCPzdzZ+5m5pzEAqBpGH5zXyr6yUnvT/RmutuXL4PRSa4c3iUrTOrF5Lbpo2ct4q52YPyaDlvZH4UZFCxRyyfef0FGRwCP1OMKO5rl1hEs5SkVKt3N1cRp7LU0ElvMokdjHnkmjreWCVSIXViOo71a8SyLhwDU3k5podY/7EmspdMQYnDJ1VV4P6e9JJdQmjRkYq3/AEyLTrXJWsLcqzB0Y+nPVTWNvb6Sc8kmu/xce8f6OTPPWX9ldxcMXLekf9oxU9P1h7K6WQbvnDdRQEkr/wA1Dtya9B401TOVTadjPS9VgiTa8jJ75HFEX9xHeREWkxZx1x0IofVdEVg9zacRk5ZV421TYQz2jskkLJ2wwqC0l94vn8KvaP1a4KYrGfzVWQbB7mtNYx/XaReafnLjDR7jzuFAzyhITI/RRVmliZXV4gdznkjt7VPK3KNjY1ToS6dPLZ3u1w64OGUEqR+PmtNqWk3+oWAuPqUuYQu5WYbXA9jUdT8Pz3bGdI9kw5Ps1FeF797Z2sNQDCN+BvHAPt+tSy5NkskO12Uxwp6S6Zh590QGcB4n7dwaAZvWfk0/8X6U2l6zJsB+nn9cfx7j9KQPgGvUwNSgpL2ceVOMqfo8jb+PVkz5XAqEK8s5rnG44FV9kycQO0VFm9ZFcMg4r0Ljmh/ZiaNirRmQj2FVIhZsUQgAGF5oGJpxwBV8CHduaoxqB1o2zjMsqqB1NTnKkNGNs5WOeeg/tWl0m2VoFkYZUis9q0DQXEdsvVhuY/6U/wBEuC0Xkuei7f1rhzyuKaOrDGpOz3WbcC0keAYZVOcdxWKjkC5zW7uJAsUu7oEOawB5yfereJzFpk/I7RcCkxwS36VGWPyhw2QR3qlNyPnNWnLsdxJrqo5zyCPedz8+wq+SEBhggdq6EiPJI5HSmmlaX9QVuL6ZbeJjhS/Vj8Cp5MmitlIQ2dCme35iCDLZ6e9O7bQNSk090W1fBbKAkA1qdO02wsmWWFRK5OC78kfiml3MIlyDgNx06V5mTy26UUd0cCXLPm//AMb1cYD2pQD+phV/+HtYKk2oBimcbY62sN95Uiw3WHjmOFkU5GaT+I0MVtJHIOFbAJ9j0ow8ic5KMgSwqMdos7SZbK5tZJbWPY0X3KxycUn8Sur3aKGJAXOOwq7wqSouiftwAf70o1afzL2Vh0BwKvixVmdeiU53jVkLCNWYuxwAcUxNnazBmR8OBnNJ4pgi9/3r0zmQhE78V1ShJu7OdSSVUH6bdW0Jme7LktwEUdRQU7RvITChRc8AnNGDS5HH8PaDjgE9aEe3kicpIjK3yK0dbbTNLaqorjU+chBwc8fmnur6w0llaIRkx8MwpJErG5hVfuL4FTvI5IJJY5hjtj5qc0pTTY8W1Bk21Jn+1f3ryOeRmyx/SlW8g4FExO3GTVXFISzVeHLhkmkJOFZcU+e1tdUicFVEinG7HP5rGadcXEhZLWLeyKW4HQU+0u7mjtfMUFjjJwK4M+N7bLs6sU6VMtewk06cEqDG8ZXI96WWV1Il36mP3YYUXda8ZY3ic5OeBjpSa3lzckt3PNGGOTi3Ls0ppSVGvj0yxvGXfbxM5z2xzVOo+FluFX6cLAVPQIOaZ6XAstvHKpdJFOcno3/qmM06J/DLhZCMgVwvPkjL6s6vhhKPKMO3ha5V8PJlfhaNh0SOBf8AIQn3IzTmw1HffPBI4xjgk96aOhYkZFUn5WS6kJDBCriZGS0CHAhUfhaJiDRpu2cfAp88Tg8nilet3yWMW04y3StHK5ujOOvJbp9yrPhhgD3o66EdzAYww56GsZ/iR+laOJXM0nJYcACl41C5jBKXDgdwTmi/HcpWgLKkqY81VZ7KZJ03KejFff3prousyXSmOUBpFHUHG6kNl4kgmh+n1WMsOgkUZ/ehJXe0f6qwYyW+eHAPHwfaqPFtHWa5/RFLV7RfBodfkj1KwkCqyTwHdsYdR3rIR2rSzKB3NOIfEX1BVbiNMdC3fFKLi5NvcHyx6c8fIqvjxlBOImapPY1KaPpn0CpcDc5HMqjkUkufC8zlm02eK4Qds4YU30TV7SaNUeRUfphjwaYT2Ss/n2kht5gMh06MPkVH5cmOTTf/AKP8cJrozl1cxpPN5JzE+QV9x7UCNageFINRcCGIYjkzhgPn3rK3eryWTRqVMhaMnGaS6jererDsP2Ak+4yatj8durBLLRvH1PR3fal0Jf8ApcEA00M62McN3b5ReCOcgivk0YEkhBPJ6VqdC1Z5tNl0q89a9Y2J5U0+TFqu7QkJ2+j61BqqXeli4iUYYcleRmszqeohVaUJuKHBzSDwnqkllfSWsjf8vIOQTwGHerdcuZY551hx5UigP+M9RUIYdJNFZZdo2PZWh8RLHp93OIZ19UBcYLgjp+aR3fhO8t5dsskaDOAXOAfxSrVLlpTBI0mx1xtYdRjpWm0bxNaXlkLPW5zIy4xIDmqJ5cK+nX4LWPI/t2IdS0O+02NXlQNE3R4zuFLlJHavp0McS4FtIwjf35B/Q103hOy1HMkiCCTu0PAb8inh56XGRE5eK3/A+aBMmrNgzWq1jwbcWSeZaP56dxjBFZqRHjYoylWHUEdK7MeaGVXBnPPHKDqSPFVVXA616oweK4DjHevcbce5qhMIgwWA6n2rX+G9M3ATSL8igfDPh2aaRZrtfLQ8hW6kfit1HBHEqpGuABgV5Pl+TH+EWd/j4HW0jL+ItKBuFuQCCARmqLS3EMYlIxIcbh2rYTwpPGUcDms7qVsbfjOFHvUMWXdKLLzhq7Qs1Ny0MgQjJXmsrHblmAOSPimN5fNM7QwfaTgn3qva8IBXIzxuxXp4k8caODI1OQHfwLbyKo64yRVUZ5wBzUrkt5rZyxz1aog7B8nrXSv4kH2SWUxSBgoY579K2EsR1fw5BcR482NjvA45ArGgZOae6DqL6VdywPl7dmBYdh81yeVFtJx7R0+PKm0+mN9P1IPDweVUEinsM6XbiGThmXch9/cVikxDqlxsP8JmJH4PNMIb0JdwsGIQEjI7VxZcSfMTqhkrss8RTGxiaLkAuCvxVHiW9e8soJIzlSoZsfFT8YOt5DCY8McZO33HWhNNVZNLk3nKiJl/FPjSUYzfYs23JxF9nf8A08LxKcGVxz+hoCZtxOeueaO023s5kk+qlMcow0Z7HHUf3oCUhpGwc89a74Vu6OOd6orA/apRt5cisvUHNQd8YQde9Sg9Ugz3NW9Ex9YtLPIrM3JPFObwwLbkXShiOnHOaWaPc28U6K5OfftTTX4NlzER9r4Irzsj/wAiT4OuC+loyMyMJuMhhyKaQB7iNINURvJm/wAuYjlT757iqNRj23H64p1oLxahZvpczYkB3wuRnB7imzTqCkDFH7OJkb2yexu5IJANyNjPv81BAWNaDxRA63cRlGHMKhvyOKUxx46V0QnvBSZKcdZOJoPBwWKW4HRmj4qmS+lsr2a22hIt5Ib2z7/FR0RzFc9fuGKI8QxZiMoALLw3HUVySr5Xfs6I/wC3/wACm+nEs2EOR3NQi4lVh2IrxY/SD8V4rbMEdQc11JUqRC7dm7h1i3t0hUyZYY3Y7CmWpQG7tPMtiDKnqjI7/FYUQPIobacnIP5php2uy6Y6RTHzI84K5+2vLngbdw7O+OVJVLonc3Epu0meERSL9wxjNFTa9L5okARCoxx3/NMbhLbXbXzLVx5qdjwfwayWr2dxYuq3CMu4cHsaONRyPWSpoE3KCtdDuTxNIyHESbu1R89NZtDdPCokjU5Ue9ZePepGc4zTnQrxbW6ZZP8ALk4Iq0sMYK49k45HJ0zRabZRXWmRiRF3plc45xSTW9GW37DDZAIp/a3CWTsrnMEpyr+35qWo2MeoIYpmIJXCSKeh965YzlGd+jocVKFez5jsAnMe7gNgmnFtqslmnlR7DD0Ix1oe50m40+5eGVCxzwR3+RVKsF9FxDkDvjBFepJxml7Rwx2iRvZY5JvNiiCg9QvFBPOzHGMimyWEEo3W8+w+z9P3oG+s5Lc5lXGejKcg/rRxyhdGmpVYMXan2h6rOkTWzXJUdUDDIz/5FIYm2nkZFGxW8M5BilCP/SxpssIyVMXG2naMfdXHl3MExUMBFjBoAoq3J2fa/KijtWtxHp9ncq2RPGTj2wcf6UtYs0UUg6ocH/StD+JpdnpGxwenOab2w2hJkHXv80tul3fxF6EZNGaRNuRoH69VpZ/aNhjxIbW6fUpIWGGAzmidNfzJDb3LkqylAT7kcf3ro5I7W2llfgeXQOkXnn3nlCMOxGVXOCe/BqUW3FlGkmWXtjNO6iHLYHC96FbTb21USyW7qhON2K1ljqVvFMZWhw4OBERgg/NPvEuq29p4Z3zJG9xd/wCWjDP60HmmpKKXZlji03fQl8OXz2LR/VTpLaOPuUnKfkdq2sM8gKzWivMj49cZBUj5r4/DMUw3mMvHO2tF4P1eG3ncSSzorngbvR+q1LPg7Y+PLXB9V3hkZZMBh1rM6tpFtqu4xlYrlens1C3+vrcSSW8LEzwHlgeHWofVPcQmeJt0kPJA64+K5scZ43suC03GapmXvrOexlMVxGUPY9j+KFZtpyDzX0S3msdbsW8xFl2/5kbdR8j2rM6/4WeyU3VgxmtSMkfzJXpYvLjJ6z4ZxZPHa+0eUF6D4neOWNb9icenzfj5reW1zFdRLLC6uh6MpyK+Lrlep4pz4c12bSroDJeBz6kzUPJ8NSW0OymDyWnrI+nXLMvIOMVh/FGpzvI1uuFXoxFa2PU7GcFY7iIyuu7YzjIrN6zpdh5UtxNd7DzhVYHJ/Fc3i6xn9kX8hNr6sykM0cC5bqT1q8XqOAC2QOgpdM23hec9DUUODnOK9pwT5PMTLWkLyM56DpUM9z3qAIAyfemDWdtDo5vrqZ/NdtsUCger5J7ChKaj2GMXLoGtyGcU9tI1a6ZdvpcAEtWN+rfftibaPjvTFtXmnt1jQhRjDEdT+allTm6RbHUVbGF7K6uY4pANpKkjnI7VdZrNLbMoHrBBU/IrPxyMsoYk8VpdMZmeN7SRdzdQRkfqKnkjqqGi9mOrG1kkUJcR4LqQj/kdDWdsbjyLlrWbIjdih+O1bXS1ucmO7WPaxyhU9D7c0g1vT5LfVPqIoDIpbccDODXLimrlFlskXSkhFrOnmyu/LVmZCMgntQYAUcda0UOn3uvXbSyKYoVOCzA8VPVvDtlaKB/iDox7tEStdkfIhGoyfJzPFKVyiuDLBerE81IHB9NXXVhc2ymUp5tuD/nxepP/AF+tUwDe1dKkmrRFprsLgdlIbOMVuLjGo6DBPD6poQCQOvHWsbDbuwysbN+BmnmgSXFrcBQrordmHBri8lbJNdo6MDp0+mC3xEvrA5znFF+F3SKRHdRuLZz3zmmuo6dFcxvNbqFlX7lAxu/91nYHa1A/6GqSmsmNpFdXCdhXjSbfrSqeFEYApMNqjrTTxAv1Fstyx9QIAPvSMNxgnArowL/El+Es3+42MdOlJuUHYmnmrQs9lcH3jz+orO2rbWVsEY5rSG5N3bhY4zJ6drBTya587qSZXErTRkhMzoFFM9Ns1mZWkPGeBR8Xg26dBNBNGFbokuQRVq6FrEBTbBG6ocjZIOao/IxtUpCrDNO2jopPLjdT929v0pFPkuzMecmtDJpl+6SyfSSLIf5cUvk8O6uVH/LNk8n1A/60mHJBNttByRm0kkVaPqkun3AkibI6Mp7it5G1prNkrOiSxt1U9jWETwrrRORCo/LgUZp9truky7vJcL3x6lP7VPyIY8juElY+GU4KpLgY6r4fjtg8tmSUAy8R5Kj3HxWZJbeU6EcVq21SaWcSOmw4xtPce1J9Qt4hPvj4R+R8H2oYZSXEzZIp8xLNF1EzD6aZty9MGm9jcvBObKYkrn+Gx7ViY5Xs7xt3GTwadx6vHcRr9QGEifayjNPkw+10aGT9NgyW9+nlXUYMi9+h/INZHVzLp9/LBcRie3J9O7rj8+9NLTVBNaruyJV9Sk9ce1LdcnW6Yu3RwP0NQwxcZ0+iuRqUbXYLpiWLySo7OFf7MnlDQOrxS2jbC2VboezUCs+2QMp5Bp40ZvbUq4LRsNw91PuK7GtJqT6OZPaNGaUhj7VcDtIJHFXQSLZTNDcQpJg9SOo9xRrW1tcQNLZ8Y+5D1X/1V5zr/glGP4fOtRld9NsFz6Y0ZMf/ANs10CqbEgDnIBqzUIfL02AZBy+Rj2qOnsjI8LnBZs1r+nH6N1Lk5gVC5HpJxU7TFtfxMftzg/rR08UaQwpjIZiS3z2pdfTItyyqOBjFJF7cDNVyPbtDPpZRfuA2ms6nmJGlzESJIT1FP9PlMtoHHO7g0tjUQ6o8BH8OQng0mN62hpq0mGnU2vJRdMQZuPMH9XzXaxrVxrEkYmCosChERegA70tjiEN6ijIBJWrryNHvd8C7AYxke5xzTx1UkI7ovscPOid6shYwFljPqB6VXp8TtqEewdOTTDUbCWz1KPzUKrMgZfkGhKX35GjH6l2gFxqm25ODM2AxPcjitJpyXNldSzHDMSV8tuhFZi+DwvGQCoxlXPGSO4pjeeMbC0WIXBElztG9Y+mfzU8qcqa9hg6bRcJTa3pliynXIBptpmvzNIYWcL7iToRWIuvGFlLM8hgYFjkDdwKTX3iiUsWtRtY8b+4/FD4tlyg7V0fTtZfSo2WWeG2DnqqnH9hWV1bxPpVrE0djbxNP2IXhf1NfPp9RuZ2LSyu5PXJr21s7m8P8FSx/aqxx6r7MVu30N9PebVr5p57uSNwcIwPSnC6hf2Uv0+pFpVH2uev5z7VnbES2Fy0Ug2tWji1AXEPk3AV0APLHBWpym4ztdFFBSjTDjOJIwUPB6GrYI2kXy0DO55woyayDXMkcjCKVigPAzTHS/EF1YTJLEzK6dGU4P4roWe4/2c7wUzTf4TdlgZkMKf8AXwf2qOusqWKRhifL+2voPg7W7fxHpwmuI4zcKdrZXrST/iPoqR2SXFpEFXf6wO1ccfJlLMozVHS8Cjjconz1FJTPfrRFpNbm4xJnPQ84BNebN0fp9qWMjRswPcV2y5OaJrW0uWSFZrZQ6E4OD0pjoFm1reiW6Dxqgz6lIH70t/4eXkk15cWDvlHjLoD2K0/8Y315BboIFUWbABgByjg1yyyT2+NllCNbo06XdpNCrRzKfmvItf04TiLz45HzhgvJHbpWG8Pa56zDecxHo3dT/tQurQta3Amj9ILbo5B0POa5/gTesivyUrR9blmRLVpYyuwDOe1KZNX0udBHdTxZboDg4pXo2tjW9OlhDBLoxFZo/c9nX496wup6ddWU5W4Hf7h0JpMPjKTcZOmPlzNJOKtH0MaZHE31GkMhz96Kcq49iOlK9b8OwhVvtOj8vP8AmQAdD8CszpGrXulMJLcMV7rnOR+Kbal4yvLqEw2sawiQbWbGXOf/ABVo4s0J/VkpTxyj9ip5bmNlVWUKBkbehpnputxxW0s14oCxDqfekFzdQ6daKjuGlK4x7Vm9T1JriLYZNsKn7R/Ma6Xj+RUyEZampn8ebJH8tDhjyR2qqHVxeL57qQjnrjivnF/ck8INoqP191PZw2iyssSEk84zmneGEf4oynJ9n0fUdZtPpgJLgSJF/IpwBWaufFSrLst4lCe+Mms7NM0kawQ58tew6sfeh/LKZaTjimjClTA3btB99rV5dsQZWC+ynAqFtdXMSb/qJU+Q5FVAoYowFCjGSRVgMCJulJP9Kf609JIHbHGmeNNd09/+X1KcpkemT1D9jW8tP+JN9aNHFq1pE4kUNHPHwrg9xXyRpFkkYooUHGAKJe/lNnHbM26JCSoPbPtXJmwQk+UdGPJJLhn2d/8AiXYQXZtbq0lWQYLbWBGCMjHvTmy8beHrs7RqcMMg6pM2w/3r86XL+YRJ3xhqofkjPXsai/Cg1wU/1Ekz9P8A+OaTJ/l6lAflZAaOtpopo90dwsw/qUj/AEr8sw3EqlArsjL0IOKLg1O+gl82C6mjlU5BVyKR+D+MZeR/R+m7i0t7lcTRqfY9CKQalpCwKziVWhPUOQCPx718jtfHeqJgTS+ap67u1KbrU7qW7Ypdy7GO5QW6Z7UIePki+zTyRl6N7rEckdwIzyo5V8dRV1hEsiboz/FUcof5h8VldP169t9iXH/NwdSjnnHwa3egQ6fqkQuNNl80AZeBuJIz/r+a6ZZdY0yCx3K0WWgF1HiHieP+U8bhQ2pROumyXDAgIwTn3pvD5KzquwrLG2Q4HP61PxpeQHTTaYKvIocYHfPeoRl/kSSKNLRmBiBbNOdL1Y2ts9u65y2Q3tS22g3Rs+G2r/epWcAu7kRKdue5rvyazTTOSDlF8Bd/A13ceapUHHSvLWA27mR3IIHReeKKntFtYgbi5jQDpzkmgHvLPp9Q5XoSBxUlK40uh2qdmRu1SbTreZW9IBBHsRSqTMc6MhqBunW2WEH07txrzfuljA9wK6ox1jTJN2z6FYeGZ73RYrxnRUYblLVi7+HZfTRHBZe4PBrTHWLm00WO0gkYA5Lc9B8VjfqW+oMh5JPJNc3jqdtstlapJDTQ7kwybG+x/wCx7GjtXt9skV1GOVYZqPhW2srzWBZXrMsc6FY2BxtbqtNb+xltzJaT8sh4b39jSZJKOTgeCuAmuoyZYpQOpyakygxuR1VsfoaIGGgCn7lPFCXNzHawztL0YDHyaybZmkEWsvlXUTpjDLhsnpWvvNQ0vUdEt4NQvYYXtZCfMxlgmOg/2r4/LqEzyFt5XPtVElzI/DOzfk08sO7TbBGbibLxl4wTUvJs9Nj8uztlKxZA3N7sT7msWSXYs7Ek9c1BmzXKGboDVYxUY0uhW23bJMQO9eAF+Bk1aLcgBm79K9HpPHFDZGJJbMieZIAFHuaP0y88q8i3MEQHJpY5OQM145wRQfPZl+n0bUbfR9ejiaC6WC6UcPjhvzSDVLM6dmG4xI5Homjb0n8is1HPJGQyOQR3BoltQklXbKSRUviY6mXvG6qHwcHuOlREh7/3qiG7khbMbcHqDyDVzTxsQXi8vPdDxW1aDaY68OeJb7QLoS2j5TPqjbkNX1Gy/wCIWg65Zmz1RXtWlG1g3K/kGviWe6nIqW49Kjkwxk79jxyOPB9G13Rl05xLp11HeWznKhD6l/IrO3O5yD5Tq47EUDpHiG80txsKyxj+R+f2Patfb+ONIuQv19k0bd8gMP8AeqLLkiqasnpFvjgA8H295b67b3MSGOONsuz8Ar3H7Vub+7tL5pNPg2ytKpzkZA9qSwa/4YlGVKL/ANKuRmhpNfsre78yy+mSEDGZpcH9MVCblkldUysUoxqwW402XTJs7SUz93YVodMsRqViYCFZHHqQMDtPuKzt34sglm4kiPYrGCQfyTVY1mOBTJaCbc46W/FO1OS57FWqDr2CDw/cCVL/AGSx8qNwLClmp+KNX1xTbxRIEP3P5eP7npSo6tI9wxWxVGY/dKu4n85o9rkmFpXwo64HAzV4xSptWycrfTpAKw3kErAy8gZZt3AqmTWJUbEZ3Y6Ow5oa91B5wY0JCZyT/VQoICs7HCrXVGPuRzt+kENNLKWmnkOBySTQrsWXe/pUf2FDvNLN6gDsB4z0zV6QS3UqRE/J+B7mtKSXQUrApCbhsIMIKiuW9CDk8KBTHUxFbRCGEAds+9LoGKZfdtHTjqfgUqY1BTSR2cHlghpW+4jt8UAXed+TxUJTuYkcZqSny0wv3GijFzOQoRDioOfknFethBgct3PzV1rEpXe/OegrJ2zVSKoBIG8zACrzlu9Xj1cHAJ5xULiVVbaCDjoKlbtEMtK+Dj2pclNcBjZzLjNVEcYonhhkVW6g/FQjIq0VAZAPcVLdhg1SwBzmvVj8xgo4J96ewUQcjdleh7e1WIcFT81Ga3kgcJKpUmm+g6al/MYZJ4o/becZ/FCTSVmSthFrbSXETJFnzVGUB71da3VzYGO8tHltJ84O08A05mk0jTGW2e8VpUAGVBOP1q6KKy1JGEciOpHqIPIHvXO3/RRIfeFf+IsMji319EjlzgXUa8H/ALh2/NafxDoraqyXdo6SAoMAHqOxBr49f2ujWKlUupZpR1dFyM0T4a8dXfh2QRRObmxLZMEgII/7faovC72x9lN01rM2D2UllbXH1EboEPQqcnPt+1Y4SXtzcOLRXUE8seMCvsuj6zpvibTjLYThgVw6Hh4yexFZTXrvRtDlkivrqNXA5jHXH4qmHyWm048ksuBcNPg+ea1qa2cQhd2mm7sTyfx7CsvdXtxdDEkjBeyA4Ap/rmu6HdGQWGn5djzPN1P6dqy1zOjN/DjCYHOD1NdcZN+iOv4M7mzlihW42HyGYhWPeoWmGuI8+9ModW8+3itLjaIIuFVjmqLlbGFzKkpXHOxRnP4qiy2mmJp7Q7G10w3QjH9qy7D+MwHQMRVz60xG1QQB0A/3pe984YlFAJOcnmlxXGx5Kx9pwkWWOWMHzI2BGPcV9A17VdMfTYpri4jW4kAYKCCykdc/FfHmu7h/ulf96hiR+cH8mp5Mam02NCTjwjSXevW8Uj+TmTk4rP3l/NdyF5W47KOgqAgP83Nc0YHanSiujOytVZzwCamIWzzgVJWweCcVYVDDrWc2airYAeTj5rzJFenIOD0rzofitdmouSQeWqZ5BPFcw4qgnBzVytlaVrmzL8Km+4Cubrn4r2QfxAe2K5qY1EOgr1K8Ncp5FYxIDr+anuPA7YrztUM+qsCi9DgVYrk1T1Wujc9DStWNYQCakD+tVb693UnIxeI45OD6T7jkVXJbSxjPVexHIqIlK0TBLC7BXYoT84BoptApARU96YaZcPbyb2chB2NMH0G6KiRLS6dT9rCIsp/UcVdHYrYgPeRHzu0bjbt+TW3UuEDVrkZGYT2KymPy2Y4G7qfmhNV07VRbrJLARbAZ3KQR+TQ1xNbXOBcXMkn/AOuBCQKGubpLaJUjFyI342uSB+1ND6vgV8grjYuW6noK6RttuBLHxnhR3PzXJMryb2UMe3NFC8jZhFKkZb+UbM4qkptiqKFck7hlLADH2qOgo23uRbWzSH7379zRH+HfUXAcgkHou3FezxWUbhJSHYdQDgf/AOUu6CosQvI9xLlskmpzIEQZ5b29qbzXMUcZW0tIYxj725NJlWS4nCKCzscACinZmilYyxyeBVxiEI3yfcei02v1tLCKOMgPcIOFHv7mku5ncu5yetHZtGaOYNn1dTUmnKLgde1RcknNV7SxyaKYK5JJjq3Jr1jk1BuK8PTA61ghdvcqm1W6DvTI2wnTdCRu7rSAHBo+C7eLG1jkd6lkhzcR4ypch+l28Ml4Irk7GB4DDIb3Br6RaWGlXogae2jaeH/LYcduh+K+dWmqiO5SeWBJSo5B4o0eJLqNn+lcxqxzjNRnGUmUi0jUaz4ZivGy1xDbqv2sx/tWMvLFrCZtl3F6T6SrZP8AahdR1G6vmzcTO/wTwKD8zaOeTTRhKK7FbTZo9Linkh3GNtzHLOV6/rTJI7WzLTyX6CUqVCH1Yz8CsmuqXKxCNbiQIOi7uBQkt255aRyT80fjbNshzLFZecXub8vk8AITUZrvSIo8LFcSn3Zwg/YCkD3JbgZ/WqSxPJOafQWxxp/iLUNJvTc6RcSWkhG3KndkexB4P60Bd3U97cSXN3M800jbnkdslj80KW9q9DftRpXdG5o9JqPJqzymIB7GrTDsA9iOtHZGIqxyWBwai5Zjzk11dR9inZwMd68UFjx0rq6m9GRYuAeBVqsSNueDXV1TYSWcdaiwyK6upUMypgRVkTZGDXV1M+gHMuag3tXV1BdmINy2KsXjFdXURT11ziqiea6urIJxPFeA811dRMy0jAqA611dQQS4dKgeDXV1AzJivM4NdXUQkgcjBqKnqjdK6uoIA88NeKdU8Nzg2dw5gJ9ULHKH9O1OPEXjOw1maK8uNKZ7tU2MDJ/DPscV1dSvHG9vYdnRnbvX72f0xbLaMdEhXFBTXVxcACaZ3AOQGPSurqpSXRNniM6j0yY/TmvI7qS3ffGQG9z3rq6iwhR1i6KYDAZ6470C0rs5csSx711dWSRixGmnIjGTntR8UNxYgvDCzzYwHxwv4rq6lkAWSxyht0ytuY9W71JUbYWAO0dTXV1ExE88VIDaOetdXUTFUoHHvXIvc11dRAeFPVxUlGK6uoMdBEZ9yAK9LbeQeK6uqfsb0cCrdDUZpEVcMOa6uo+wLoCeUfyioZz1rq6qMx5XV1dShOrlHFdXVjBUJym32q+Jt8RRuo6GurqmwH//2Q==',
  d: 'data:image/jpeg;base64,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',
  e: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAkGBwgHBgkIBwgKCgkLDRYPDQwMDRsUFRAWIB0iIiAdHx8kKDQsJCYxJx8fLT0tMTU3Ojo6Iys/RD84QzQ5Ojf/2wBDAQoKCg0MDRoPDxo3JR8lNzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzf/wAARCAEYAcADASIAAhEBAxEB/8QAGwABAQEAAwEBAAAAAAAAAAAAAAIBAwQFBgf/xAA4EAACAgECBAIKAQIFBQEAAAAAEQECAwQSBSExUUFxBhMUIjJCUmGBkaEjsVNicsHRFTM0VJLh/8QAGQEBAQEBAQEAAAAAAAAAAAAAAAECAwQF/8QAHhEBAQADAAIDAQAAAAAAAAAAAAECERIDURMhMUH/2gAMAwEAAhEDEQA/APz8Gg+w7MBoAwGgDAaAMBoAwGgDAaAMBoAwGgDAaAMBoAwGgDAaAMBoAwGgDAaAMBoAwGgDAaAMBoAwGgDAaAMBoAwGgDAaAMBoAwGgDAaANBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCA0GoIgwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCAwGoIDAaggMBqCApBGgKxBGgDEEaAMQRoAxBGgDEEaAMQRoAxBGgDEEaAMQRoAxBGgDEEaAMQRoAxBGgDEEaAMQRoAxBGgDEEaAMQRoAxBGgDEEaAMQRoAxBGgDEEaAMQRoAxBGgDEEaAMQRoA0FIIgkFIICQUggJBSCAkFIICQUggJBSCAkFIICQUggJBSCAkFIICQUggJBSCAkFIICQUggJBSCAkFIICQUggJBSCAkFIICQUggJBSCAkFIICQUggJBSCAkFIICQUggJBSCA1BFACUEUAJQRQAlBFACUEUAJQRQAlBFACUEUAJQRQAlBFACUEUAJQRQAlBFACUEUAJQRQAlBFACUEUAJQRQAlBFACUEUAJQRQAlBFACUEUAJQRQAlBFACUEUAJQRQAlBFACkEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggKQRSCIJQRSCAlBFIICUEUvMICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICkEWggIQRaCAhHBq89NPhm15UzExWI6zJHEdbGlrsopy26R2jueHlyXy3m+S02tPjJjLPX0M9Zk/wAS/wD9Sehw3W5bZaYMk74tyiZ6weadrhn/AJ+Hz/2OeNux76CLQR3EIItBAQgi0EBCCLQQEIItBAQgi0EBCCLQQEIItBAQgi0EBCCLQQEIItBAQgi0EBCCLQQEIItBAQgi0EBCCLQQEIItBAQgi0EBCCLQQEIItBAQgi0EBCCLQQEIItBAQgi0EBSCKQQVKOtr9VXSYt0872+Gvc7aPnuNZN+tmsdMdYr+esmcrqDpZL2y3tfJM2taXMkgHBA7/B8dL6uLXyRW1eda/VJ0AWXVH1yCOpwnUW1Ol/qS70nbM9+x3Ud5dqlBFIIolBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlBFIICUEUggJQRSCAlHH63F6z1frKb/AKd0M6vGNXOnxRjxysl/GPCD58xlnqo+uQR5vB9bOaJwZpd6w62nxg9RGpdxUoIpBFEoIpBAUgjrcU1PsmktaJ/qW92nn3PnPa9T/wCxl/8AuTFykR9RqMtNPhvlyfDWH5/Y+Uy5Jy5b5LdbTMybkz5stduTLe8dVa0ycZzyy2AAMgAAO7wzXex5Ji8PFf4l1j7nvYtXps0xGPNS0z0h8z5QGplYPskEeDoOL5MKx6l5Mf1fNX/k97HemWkXx2i1Z6TB1mUqiCKQRRKCKQQEoIpBASgikEBKCKQQEoIpBASgikEBKCKQQEoIpBASgikEBKCKQQEoIpBASgikEB0OKaydHipNIrN7WURbsefi41l9bHrsdPV+O2JcHBxjUev1t4j4cfuR/v8AydE5XK7+kfY1VqxasuJhxMGo6XBMs5dBWJnnjma/8HfR0l3FSgikEUSgikagIR1tXrcGkj+rZ2XKkdZOHiPE8emrOPDMXzfbnFfP/g+eve2S83vabWtLmZ8TGWevxHJq9RfVZ7Zb8nyiO0djhAOQ5dLe2PU4r4/ii0L7n1qPjYmYlxymD6vh+prrNNXJHxRyvHaTphf4OdBFII6KlBFIID5biWtnW54vtmtKwq1menc6gB57doAAAAAAAAAAAd/g+rvp9XTHEzOPJaK2r5+J0DaWmlotWVasuJ+5ZdD7ZBHS4bxTFrNuO0TTPPy+E+R6CO0uxCCLQQEIItHl8T4vXR5Zw4se/JEQ5tKiBboeigjxdJx6bZYrq8da0n56Pl5we5Sa3rFqWi1Z6TEuJJLKJQRaCKIQRaCAhBFoICEEWggIQRaCAhBFoICEEWggIQRaCAhGrmUjh1maun0uXLafhrK8/AD47LO7Le3e0z/JABwH0Po3WfZctvCcnL8Qesjz/R61LcPitZib1tbdHjHM9NHbH8EIItBFEI+f43xC1sttNhtNaUlXmJ+Ke3kfQ5b1xYr5LdKVm0/g+Ivab3te3W0zMmM6MABzAAADt8M1k6PUxeZ/p25Xj7d/wdQCfQ+3hTETHOJ5xMBHj+jupy5d+C9ommOsTV9Y5/2PbR3l3BCCLQQHwoO17Pj/AM37KrhpX5X5nLmtc10wd2+OtqpRH3iDgtp7RDiYkXGlxrhABlkAAAAAAABtZmsxNZmJjpMSfUej+ovqNHauW02tjsnM814Hyx7Xo1q64s99PdR61TWf80eBrG/Y+jQRaODV6nDo8U5c9orHhHjae0HXYq81x0te8qtYcz2g+J1WadRqcmaet7TJ2OJcSza68uZpij4ccTy/PeTpHLLLYHp8D10aTUTTNea4Lxz7RPc8wEl0PvKq1YtWYms84mJ5Saj4/h/Es+hsqTuxz1x26fjsfRYOM6HLji1s0YreNL9YOkylHeR1tbrcGipFs9uc9K15zJ1NfxzT4ca0tq5sk9F8NfM+ZzZsmfLbJmvN726zJLlr8HuT6RR66Fp59U+czb3j28OTHnxxkxXi9J6TB8KfS+iszOlz18IyRMfmBjlbR7CCLQRsQgi0EBCCLQQEIItBAQjq67W4NDWs57S7TyrWHMnLr9TXRaW+e8PbyiO8+EHx+u1eTW55zZVEpRWOkQZyy0Pftx7RRDrGW09tiPG4nxPJrpiq2Yqy4o+s95OiDFytAAGRVL2pbdS1q2jxrKk7WLimtx2iY1F7LwtziTpgbH2HC9fTX4ZmI25a/HTt94+x3UfH8Gzzg4lhlqLW2W8pPs0dcbuDyPSLN6nh80ifey2iv46yfLHr+kuf1mujDE8sVVPnPOf9jyDGV3QBePFbJ05R3OzXDSvg/vJJjasm3TB3fV0+mv6MnDjn5V5F5q8umDsW08fLb9nBas1lWhSSyxLNL0+fLp8sZcN5rePGD2+FcZvlzRh1k1974bxC59pPAAlsR96gjzPRzU5NRo70y2m04rbYmeqXI9ZHWXY+OAAdQAAcOXDundTr4wde0TWVaJg7wmImFMMzcds3F0Ad3ZT6a/obKfTX9GeU5dIHeilY6ViPwcGfEvepHLxgXEuLgABlkAAHqYOPa3Dj2TamRQom8c4/PidDU6jNqss5M+Sb2+/h5HEbFbTDiszHkXdowAEAAAAAAAAA+q9GbYPYdlL1nNNpter5x2/g+VNpa1LRelpraOcTEqYLLqj9CQR0OBa+dfpHltHrsc7b/ftJ6SOsuxCCLRw6jU6fTQ8+fHj/ANVuf6AtBHQ/63w1r2mPPZZf2O5p9Tp9TD0+fHk/02c/obgtBFo4tTmppsGTNklUpVyB856U6rdmx6Ws8qRvv5z0/j+54JyZ818+fJmyT717TaTjOVu6AAIAAAAACqW2XrePltEn32S9aYrZbyq1runy6n5/9j6TiPEK5uEYcGG0esyUrGT/ACxEc4N41Xz2fLbPmyZb/Fe02n8l4cO73r8o7dzkpgrWXM7pOUTH21MfZHKFAANtAAAEZccZKrx8JLBB0ZiazMTCmDDt5cUZI5crdzK6ekfF70mOaxzXpejGqxYZ1GPNetImItE2+3I9HUcaw0cYKTknvPKDwYiIhRCgG59RZiA7+fSxkndSYrbx+5xexW+uv6J1HW+PKV1Qdr2K311/Q9it9df0OofHl6dUHbjRT43j8QVGir43n9DqHx5OkDvex4/qsTfRcvcvz7SOovx5OmCr0tSVeJiSSubr5cMvdSHHbsRGHJPyrzO2CcxnmOjas1lWhSIibSoiZ8jvAnJy6+PTz1vK+0HYiIiIiOUQAak0smnDnxbo3Vjn4/c6x3zr5sPzUjzgzlP6mUcAAMMAAAAAAAAObSarLo89c2CytH6mO0n0eP0n084ZnJgyVyxHKsS4mfPwPlgWWwd3V8U1mrtM5M961npSk7Yg6U85c857gEA2lrUtFqWmto6TEqYMAH1fAeM+0rTau0Rmj4bzy3//AL/c6PpNxKufJGkwWiceOXe0Tytbt+Dwga6utADlpgtaHKiJL9mjxvP6JqrquuDnnTdr/uBGmn5rfqBzTVcByUw2v4KO8nYpipTpDnvJZqY+2pi4q6ekdXP5N9Tj+n+TkBrUXUZWla/DWINACgLxYrZbKsec9js+xcv+5z8hbI1MLfx0wdr2K311/RVdF9V/1BOovx5enTB6MaXFELbM/k4suj8cc/iR1Fviyjpgq9LUlWiYn7klcwA59Lh9Zd2j3I6/cW6WTd1DDpr5I3cq17yck6KVyvE+cHcBz6r0TxYgAMugAAAAAAADLVi0K0RMfc62TR1nnjlfaeh2gWWxm4y/rz/ZMvaP2RbDkrPOlv0emDXdYvijyttvpn9F0wZb9KT+eR6QHaTwz2822DLXrSfxzOLoeuZalb/FWJ84EzL4fVeSD0Z0uKZ6THlIjS4Y+V+cl7jPx5PLvhpfmlPeDj9mj6p/R7Ps+H6IOO+jpPwTNft1JvGpfDXm1wY48H5lxER0iI/B3Y0XfJ/BUaPHHW1pL1jEniydEHoxpcUfLP7HsuH6f5kdxr48nnTET1iJOGNPXdMzMzHhB6ttHjnpNo/Jw5NHeOdJi326SNys3xV0baek9HEnDfDevg47wdy0TWVaJie0mFuMrncY6AO9NazLmsTPkZNKT1rH6M8s8ukDuepx/SbXHSvSsDmnNdI5MWKbzDhV8TtqO0foFmK8gOTFivln3Y5d56HZroq/PeZ8i2yOkwt/HSNis26RM+UHo00+KvSkT58zliF0J26Tw3+15fqcv+Hb9EzWa/FEx5wesJiJhTETH3J2vwz28gHo20uK3SJr5STGjxx1m0l6jHxZOgdjDpb35292v8ncphx4/hrET3LJc/TePj9spStKxWsKDQDDqAAKAADLVi0K0RMfc4LaTHPR18jsAstiXGX9daujxxPObSditYrERWFEeBoFtqTGT8AARpwII5No2nrfOcaCOTaNoHGgjk2jaBxoI5No2gcaCOTaNoRxoI5No2gcaCOTaNoHGgjk2jaBxoItDaFQC9o2gQC9o2hEAvaNoVAL2jaEQjEcm0bQONBHJtG0o40Ecm0bQONBHJtG0CEC9o2kEAvaNoEIIvaEBCCOTaNoVxoI5No2gcaCOTaNoHGgjk2jaBxoI5No2gcaCOTaNoRxoI5No2gcaCOTaNoVy7RtACG0bQAG0bQAG0bQAG0bQAG0bQAG0bQAMmDEAUEEAAQQABBAAEEAAQQABBAAEEAAQQABBAAEEAAQQABBAAEbEAAbtG0AgbRtAAbRtAAbRtAAbRtAAbRtAAbRtAA//9k='
};
const PD_UNI_CAP = { a: 'UNIVERSE 4-417 · TWO SUNS · CLOSED', b: 'UNIVERSE 88-B · TIDE LINE · CLOSED', c: 'UNIVERSE 12-F · WINTER LINE · CLOSED', d: 'UNIVERSE 301 · NIGHT MARKET · CLOSED', e: 'UNIVERSE 9-9 · EMBER · CLOSED', f: 'EARTH · DUBAI · DISCREPANCY' };
// the caption: a band big enough to read from the floor of the hall and from the cutscenes' cameras
function pdHqCap(g, w, h, kind) {
  const bh = Math.round(h * .17); g.fillStyle = 'rgba(6,8,12,.82)'; g.fillRect(0, h - bh, w, bh);
  g.fillStyle = kind === 'f' ? '#ffcf7a' : '#e8eef6'; g.font = `700 ${Math.round(bh * .5)}px Barlow, sans-serif`; g.textBaseline = 'middle';
  const t = PD_UNI_CAP[kind]; let fs = Math.round(bh * .5); while (fs > 12 && g.measureText(t).width > w - 36) { fs--; g.font = `700 ${fs}px Barlow, sans-serif`; }
  g.fillText(t, 18, h - bh / 2); g.textBaseline = 'alphabetic';
  g.strokeStyle = 'rgba(223,230,238,.6)'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, w - 5, h - 5);
}
function pdHqScreen(kind) {
  const W = 640, H = 400;
  const draw0 = (g, w, h) => { g.save(); g.scale(w / 320, h / 200); { const g2 = g; ((g, w, h) => {
    const sky = { a: ['#f3b46a', '#7a3d1d'], b: ['#0b2a4a', '#1aa3c9'], c: ['#cfe6f7', '#5f7f99'], d: ['#12051f', '#e0359b'], e: ['#3a0b07', '#e0582b'], f: ['#ffd9a0', '#7fb4e0'] }[kind];
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.55)';
    if (kind === 'a') { g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(90, 60, 20, 0, 7); g.arc(140, 80, 12, 0, 7); g.fill(); g.fillStyle = '#5a2a12'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 10) g.lineTo(x, 150 + Math.sin(x * .04) * 14); g.lineTo(w, h); g.fill(); }
    if (kind === 'b') { g.fillStyle = '#0a1e33'; for (let x = 20; x < w; x += 34) { const bh = 40 + (x * 7 % 60); g.fillRect(x, 140 - bh, 16, bh); } g.fillStyle = '#0d4f73'; g.fillRect(0, 140, w, 60); }
    if (kind === 'c') { g.fillStyle = '#2f4a5c'; for (let x = 0; x < w; x += 18) { g.beginPath(); g.moveTo(x, 170); g.lineTo(x + 9, 100 + (x * 13 % 40)); g.lineTo(x + 18, 170); g.fill(); } g.fillStyle = '#e8f3fb'; g.fillRect(0, 170, w, 30); }
    if (kind === 'd') { g.fillStyle = '#05010a'; for (let x = 0; x < w; x += 26) { const bh = 60 + (x * 11 % 90); g.fillRect(x, h - bh, 22, bh); } g.fillStyle = '#39f0ff'; for (let i = 0; i < 60; i++) g.fillRect((i * 53) % w, h - 20 - (i * 37) % 130, 3, 2); }
    if (kind === 'e') { g.fillStyle = '#ffcf9a'; g.beginPath(); g.arc(240, 60, 26, 0, 7); g.fill(); g.fillStyle = '#5c1a0c'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, 130 + (x * 17 % 40)); g.lineTo(w, h); g.fill(); }
    if (kind === 'f') { g.fillStyle = '#26303d'; g.fillRect(150, 30, 10, 130); g.fillRect(146, 70, 18, 90); for (let x = 10; x < w; x += 28) { if (x > 120 && x < 190) continue; const bh = 30 + (x * 9 % 60); g.fillRect(x, 160 - bh, 18, bh); } g.fillStyle = '#e3c18f'; g.fillRect(0, 160, w, 40); }
  })(g2, 320, 200); } g.restore(); };
  const tex = pdTex(W, H, (g, w, h) => { draw0(g, w, h); pdHqCap(g, w, h, kind); });
  const src = PD_UNI[kind]; if (!src) return tex;
  const im = new Image(); im.onload = () => {
    const g = tex.userData.cv.getContext('2d'), w = W, h = H; g.drawImage(im, 0, 0, w, h);
    if (kind === 'a') { for (const [x, y, r] of [[.62, .2, .07], [.78, .3, .04]]) { const gr = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w * 2.4); gr.addColorStop(0, 'rgba(255,248,220,1)'); gr.addColorStop(.35, 'rgba(255,220,150,.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(x * w, y * h, r * w, 0, 7); g.fill(); } }
    if (kind === 'e') { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ff8a50'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; const gr = g.createLinearGradient(0, h * .75, 0, h); gr.addColorStop(0, 'rgba(255,90,20,0)'); gr.addColorStop(1, 'rgba(255,110,30,.85)'); g.fillStyle = gr; g.fillRect(0, h * .75, w, h * .25); }
    pdHqCap(g, w, h, kind); tex.needsUpdate = true; };
  im.src = src; return tex;
}
function pdHqBuild() {
  if (PD.hq) return PD.hq; const T = R3.T3, sc = new T.Scene(); sc.background = new T.Color(0x0b0d12); sc.fog = new T.Fog(0x0b0d12, 30, 230); sc.userData.tm = T.NoToneMapping; sc.userData.bloom = .35;
  const H = PD.hq = { sc, clerks: [], marchers: [], screens: [], files: null, t: 0 };
  sc.add(new T.HemisphereLight(0xcfd8e6, 0x1a1c22, 1.1)); const sun = new T.DirectionalLight(0xe8eefc, 1.4); sun.position.set(20, 60, 10); sc.add(sun);
  // the floor: big slabs of polished dark stone, each a shade of its own, with faint veins and the scuffs of a million
  // footsteps down the aisle; it's glossy, so it carries the window's light and the lamps back down the hall
  const rn = pdPostRnd(41), floorT = pdTex(512, 512, (g, w, h) => {
    g.fillStyle = '#17191e'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 20 + Math.floor(rn() * 9); g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(x * 128, y * 128, 128, 128); }
    g.globalAlpha = .07; g.strokeStyle = '#8890a0'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { g.beginPath(); let x = rn() * w, y = rn() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rn() - .5) * 90; y += (rn() - .3) * 70; g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - 1, 0, 2, h); g.fillRect(0, i * 128 - 1, w, 2); }
    g.fillStyle = 'rgba(190,200,220,.05)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 + 1, 0, 1, h); g.fillRect(0, i * 128 + 1, w, 1); }
  });
  floorT.wrapS = floorT.wrapT = T.RepeatWrapping; floorT.repeat.set(240 / 8, 640 / 8);
  const floor = new T.Mesh(new T.PlaneGeometry(240, 640), new T.MeshStandardMaterial({ map: floorT, roughness: .24, metalness: .35, envMapIntensity: .9 })); floor.rotation.x = -Math.PI / 2; floor.position.z = -200; sc.add(floor);
  // the aisle, where the agents march: worn a little lighter down the middle
  const aisle = new T.Mesh(new T.PlaneGeometry(4.6, 640), new T.MeshBasicMaterial({ map: pdTex(64, 8, (g, w, h) => { const r = g.createLinearGradient(0, 0, w, 0); r.addColorStop(0, 'rgba(160,170,190,0)'); r.addColorStop(.5, 'rgba(160,170,190,.07)'); r.addColorStop(1, 'rgba(160,170,190,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  aisle.rotation.x = -Math.PI / 2; aisle.position.set(0, .002, -200); sc.add(aisle);
  // what the glossy things reflect: the dark hall, its lamps, and the round window burning at the far end (drawn once)
  try { const es = new T.Scene(); es.background = new T.Color(0x0d0f14); const wnd = new T.Mesh(new T.CircleGeometry(9, 32), new T.MeshBasicMaterial({ color: 0xff8a5a })); wnd.position.set(0, 13, -60); es.add(wnd);
    const st = new T.Mesh(new T.PlaneGeometry(200, 6), new T.MeshBasicMaterial({ color: 0x3a4250 })); st.position.set(0, 30, -20); st.rotation.x = Math.PI / 2; es.add(st);
    const pm = new T.PMREMGenerator(R3.rnd); floor.material.envMap = pm.fromScene(es, .03).texture; floor.material.needsUpdate = true; pm.dispose(); } catch (e) { }
  // walls lost in the haze, ranks of pillars, and the desks: thousands of them, to the horizon
  const wallM = new T.MeshStandardMaterial({ color: 0x1c1f26, roughness: .8 });
  for (const x of [-70, 70]) { const w = new T.Mesh(new T.BoxGeometry(2, 120, 640), wallM); w.position.set(x, 60, -200); sc.add(w); }
  const pil = new T.InstancedMesh(new T.BoxGeometry(2.4, 90, 2.4), wallM, 44), m4 = new T.Matrix4(); let k = 0;
  for (let i = 0; i < 22; i++) for (const x of [-30, 30]) { m4.makeTranslation(x, 45, -i * 24); pil.setMatrixAt(k++, m4); } sc.add(pil);
  // each pillar stands on a plinth and carries a band of brighter stone where it meets the screens' light
  const plM = new T.MeshStandardMaterial({ color: 0x262a32, roughness: .5, metalness: .2 }), pl = new T.InstancedMesh(new T.BoxGeometry(3.4, 1.2, 3.4), plM, 88); k = 0;
  for (let i = 0; i < 22; i++) for (const x of [-30, 30]) { m4.makeTranslation(x, .6, -i * 24); pl.setMatrixAt(k++, m4); m4.makeScale(1, .5, 1).setPosition(x, 14, -i * 24); pl.setMatrixAt(k++, m4); } sc.add(pl);
  const desks = [], deskG = new T.BoxGeometry(3.2, .9, 1.2), deskM = new T.MeshStandardMaterial({ color: 0x2a2d34, roughness: .6 }), lampM = new T.MeshBasicMaterial({ color: 0xdbe9ff });
  for (let z = -6; z > -400; z -= 3.4) for (let x = -62; x <= 62; x += 4.4) { const pz = Math.abs(z / 24 - Math.round(z / 24)) * 24; if (Math.abs(x) > 5 && !(Math.abs(Math.abs(x) - 30) < 3.1 && pz < 1.9)) desks.push([x, z]); }   // none through a pillar
  const dI = new T.InstancedMesh(deskG, deskM, desks.length), lI = new T.InstancedMesh(new T.BoxGeometry(.5, .04, .3), lampM, desks.length);
  const wI = new T.InstancedMesh(new T.BoxGeometry(.5, 1.5, .4), new T.MeshStandardMaterial({ color: 0x2b2d31, roughness: .7 }), desks.length), hI = new T.InstancedMesh(new T.BoxGeometry(.34, .36, .34), new T.MeshBasicMaterial({ color: 0x2f3238 }), desks.length);
  desks.forEach(([x, z], i) => { m4.makeTranslation(x, .45, z); dI.setMatrixAt(i, m4); m4.makeTranslation(x + .6, .93, z); lI.setMatrixAt(i, m4); const tall = i % 7 === 3 ? 1.9 : 1; m4.makeScale(1, tall, 1).setPosition(x, .75 * tall + .2, z + .95); wI.setMatrixAt(i, m4); m4.makeTranslation(x, 1.5 * tall + .4, z + .95); hI.setMatrixAt(i, m4); });
  sc.add(dI, lI, wI, hI);
  // every desk's lamp, a faint glow across the hall; a shadow under each desk and its worker
  sc.add(R3.points(desks.map(([x, z]) => [x + .6, 1.0, z, '#cfe0ff', .55, .45])));
  pdBlobs(sc, desks.map(([x, z]) => [x, z + .3, 3.2, 2.2, .75]), 0, .6, 1.1);
  // screens: other universes, hung high along the hall
  const kinds = ['a', 'b', 'c', 'd', 'e', 'f'];
  for (let i = 0; i < 14; i++) {
    const kind = kinds[i % 6], tex = pdHqScreen(kind), m = new T.Mesh(new T.PlaneGeometry(14, 8.75), new T.MeshBasicMaterial({ map: tex }));
    const side = i % 2 ? 1 : -1; m.position.set(side * 26.5, 18 + (i % 3) * 3, -20 - i * 26); m.rotation.y = -side * Math.PI / 2 + side * .25; sc.add(m); H.screens.push({ m, kind });
    const fr = new T.Mesh(new T.BoxGeometry(14.6, 9.3, .3), wallM); fr.position.copy(m.position); fr.rotation.copy(m.rotation); fr.translateZ(-.2); sc.add(fr);
    // the screen's own light on the haze round it
    const hc = { a: '#f3a060', b: '#2ab0d8', c: '#bcd6ea', d: '#e0359b', e: '#e0582b', f: '#ffd9a0' }[kind];
    const halo = new T.Mesh(new T.PlaneGeometry(26, 18), new T.MeshBasicMaterial({ map: PD_HALOT || (PD_HALOT = pdTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, w * .18, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); })), color: hc, transparent: true, opacity: .17, blending: T.AdditiveBlending, depthWrite: false }));
    halo.position.copy(m.position); halo.rotation.copy(m.rotation); halo.translateZ(.05); halo.userData.noGrit = true; sc.add(halo);
  }
  // the people at the desks near the camera's path: clerks stamping, and the workers who aren't built like people
  for (let i = 0; i < 16; i++) {
    const x = (i % 2 ? 1 : -1) * (6.2 + (i % 4 < 2 ? 0 : 4.4)), z = -6 - Math.floor(i / 4) * 3.4 * 3 - 3.4, odd = i % 5 === 2, squat = i % 5 === 4;
    const e = pdPerson(odd ? LOOK.agent : LOOK.clerk, 1.8, sc); e.o.position.set(x, 0, z + .95); e.o.rotation.y = pdYaw(0, -1); pdHelm(e, 'reg');
    if (odd) e.o.scale.set(e.o.scale.x * .72, e.o.scale.y * 1.55, e.o.scale.z * .72);        // a Registrar: far too tall, far too thin
    if (squat) { e.o.scale.set(e.o.scale.x * 1.35, e.o.scale.y * .78, e.o.scale.z * 1.35); for (const a of e.arms) a.a.scale.set(1.5, 1.5, 1.5); } // a Stamper: arms like a press
    H.clerks.push({ e, ph: Math.random() * 6, sp: squat ? 2.8 : 1.6 + Math.random() });
  }
  // a column of retrieval agents marching down the aisle, out on assignments
  for (let i = 0; i < 10; i++) { const e = pdPerson(LOOK.agent, 1.84, sc); pdRegDress(e); pdHelmKind(e, ['reg', 'sealer', 'shield', 'runner', 'reg'][i % 5]); e.o.position.set(i % 2 ? 1.1 : -1.1, 0, -30 - Math.floor(i / 2) * 2.2); e.o.rotation.y = pdYaw(0, 1); H.marchers.push({ e, z0: e.o.position.z }); }
  // files on a belt overhead, endless
  const fI = new T.InstancedMesh(new T.BoxGeometry(.5, .08, .36), new T.MeshStandardMaterial({ color: 0xc9b48a, roughness: .9 }), 120); H.files = fI; sc.add(fI);
  const belt = new T.Mesh(new T.BoxGeometry(1.2, .1, 400), wallM); belt.position.set(0, 9, -200); sc.add(belt);
  // Ranger's office: a raised floor at the end of the hall, a desk with a brass instrument on it, the round window onto
  // everything, and him in front of it, a shape and nothing more
  const O = H.office = new T.Group(); O.position.set(0, 0, -260); sc.add(O);
  const plat = new T.Mesh(new T.BoxGeometry(22, 4, 16), wallM); plat.position.y = 2; O.add(plat);
  for (let i = 0; i < 8; i++) { const st = new T.Mesh(new T.BoxGeometry(6, .5, .8), wallM); st.position.set(0, .25 + i * .5, 8 + 3.2 - i * .4); O.add(st); }
  const winT = pdTex(512, 512, (g, w, h) => { const c = w / 2, gr = g.createRadialGradient(c, c, 10, c, c, c); gr.addColorStop(0, '#fff2e0'); gr.addColorStop(.3, '#c0423a'); gr.addColorStop(.7, '#2a0d2e'); gr.addColorStop(1, '#05030a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 300; i++) { const a = Math.random() * 6.283, r = Math.random() * c; g.globalAlpha = Math.random(); g.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, 2, 2); } g.globalAlpha = 1; });
  const win = new T.Mesh(new T.CircleGeometry(9, 64), new T.MeshBasicMaterial({ map: winT })); win.position.set(0, 13, -7.5); O.add(win); H.win = win;
  const wg = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ map: PD_HALOT, color: 0xff7a4a, transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false })); wg.position.set(0, 13, -7.3); O.add(wg);
  const ring = new T.Mesh(new T.TorusGeometry(9.2, .35, 8, 64), new T.MeshStandardMaterial({ color: 0x141416, metalness: .8, roughness: .3 })); ring.position.copy(win.position); O.add(ring);
  const desk = new T.Mesh(new T.BoxGeometry(3.6, .9, 1.4), new T.MeshStandardMaterial({ color: 0x101012, metalness: .5, roughness: .3 })); desk.position.set(0, 4.45, -2.2); O.add(desk);
  const P = H.ranger = pdRanger(O, true).e; P.o.position.set(0, 4, -3.4); P.o.rotation.y = pdYaw(0, 1);
  const ins = H.dial = new T.Group(), brass = new T.MeshStandardMaterial({ color: 0xb58a3c, metalness: .85, roughness: .3 }); ins.position.set(1.3, 4.9, -2.4); O.add(ins);
  for (const [r, rx, ry] of [[.16, 0, 0], [.13, Math.PI / 2, 0], [.1, Math.PI / 2, Math.PI / 2]]) { const m = new T.Mesh(new T.TorusGeometry(r, .008, 6, 32), brass); m.rotation.set(rx, ry, 0); m.position.y = .2; ins.add(m); }
  const foot = new T.Mesh(new T.CylinderGeometry(.04, .07, .04, 12), brass); foot.position.y = .02; ins.add(foot); const stem = new T.Mesh(new T.CylinderGeometry(.008, .008, .05, 6), brass); stem.position.y = .06; ins.add(stem);
  const V = H.vance = pdPerson(LOOK.vance, 1.86, O); pdRegDress(V, true); pdTalk(V, 'vance'); V.o.position.set(-.6, 4, 1.6); V.o.rotation.y = pdYaw(0, -1);
  H.offs = [[-2.6, 2.3], [2.4, 2.1]].map(([x, z]) => { const e = pdPerson(LOOK.official, 1.82, O); pdRegDress(e, true); e.o.position.set(x, 4, z); e.o.rotation.y = pdYaw(-x * .2, -1); return e; });
  // the projection: Dubai in cold light over a table, a tall spire in the middle
  const proj = H.proj = new T.Group(); proj.position.set(0, 5.05, 0); O.add(proj); const pm = new T.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false });
  const tab = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, .08, 32), new T.MeshStandardMaterial({ color: 0x101012 })); tab.position.y = -.5; proj.add(tab);
  for (let i = 0; i < 40; i++) { const a = i * 2.4, r = .25 + (i % 9) * .13, hgt = .08 + ((i * 37) % 10) * .035; const b = new T.Mesh(new T.BoxGeometry(.08, hgt, .08), pm); b.position.set(Math.cos(a) * r, -.45 + hgt / 2, Math.sin(a) * r); proj.add(b); }
  const sp = new T.Mesh(new T.ConeGeometry(.05, .9, 6), pm); sp.position.y = -.0; proj.add(sp); proj.visible = false;
  return H;
}
function pdHqStep(dt) {
  const H = PD.hq; if (!H || PD.where !== 'hq') return; H.t += dt; const t = H.t;
  for (const c of H.clerks) { const k = RM ? 0 : Math.max(0, Math.sin(t * c.sp + c.ph)); c.e.arms[1].a.rotation.z = .6 + k * 1.6; c.e.arms[0].a.rotation.z = .9; c.e.head.rotation.z = -.25; c.e.head.rotation.y = RM ? 0 : Math.sin(t * .37 + c.ph * 2) * .35; c.e.body.rotation.x = RM ? 0 : Math.sin(t * .6 + c.ph) * .035; if (!RM && k > .98 && !c.hit) { c.hit = 1; if (Math.random() < .25) AU.sfx('stamp', .12); } if (k < .5) c.hit = 0; }
  for (const m of H.marchers) { const z = RM ? m.z0 : m.z0 + ((t * 1.6) % 60); m.e.o.position.z = z; const sw = RM ? 0 : Math.sin(t * 7 + m.z0); m.e.legs[0].rotation.z = sw * .45; m.e.legs[1].rotation.z = -sw * .45; m.e.arms[0].a.rotation.z = -sw * .35; m.e.arms[1].a.rotation.z = 1; }
  const m4 = PD_M4 || (PD_M4 = new R3.T3.Matrix4()); for (let i = 0; i < 120; i++) { m4.makeTranslation(0, 9.1, -((i * 3.3 + (RM ? 0 : t * 4)) % 400)); H.files.setMatrixAt(i, m4); } H.files.instanceMatrix.needsUpdate = true;
  if (!RM) { H.win.rotation.z += dt * .03; if (H.proj.visible) H.proj.rotation.y += dt * .4; }
  if (!RM) H.dial.children[1].rotation.y += dt * .4;
}
let PD_M4 = null;
// Dubai, as Part 1 built it: Part 1's own map (buildCity) through Part 1's own 3D builder (R3.build), scenery only,
// with no traffic, people, missions or HUD. Built only for the prologue's shot, and thrown away straight after it.
function pdDubaiBuild() {
  if (PD.dxb) return PD.dxb;
  const dg = R3.dynGroup; let L;
  try { L = buildCity(); R3.build(L); } catch (e) { console.warn('Part 1 Dubai unavailable', e); R3.dynGroup = dg; return null; }
  R3.dynGroup = dg;
  const sc = R3.scene; sc.userData.tm = R3.T3.ACESFilmicToneMapping; sc.userData.exp = 1.2; sc.userData.sh = false;
  return PD.dxb = { sc, L };
}
function pdDubaiStep(dt) {
  const D = PD.dxb; if (!D || (PD.where !== 'dxb' && PD.where !== 'post')) return;
  // what Part 1's own frame does for the scenery: ground under the camera, the sky round it, lamps nearby, the water
  const c = PD.cam; R3.cam.position.copy(c.position); R3.cam.quaternion.copy(c.quaternion);
  try { R3.updateGround(D.L); R3.poolStep(dt); } catch (e) { /* the far ground still shows */ }
  if (R3.waterT) R3.waterT.value = G.time;
  // the whole city in view, whatever the graphics setting: it's one shot
  let q = 1; try { q = [.55, .8, 1][R3.quality().lvl]; } catch (e) { /* full distance */ }
  // Part 1's camera looks down on the city, so its facades blur their windows from 140 m out, and its sky glows below
  // the horizon. Here the camera stands in the street: tower tops are far away, and from up high the sky shows past
  // the map's edge. So the windows stay sharp twice as far, and below the horizon the sky is the fog's colour
  if (R3.facFarK) R3.facFarK.value = .5; if (R3.skyUnder) R3.skyUnder.value = 0;
  // from the street the tower tops are 250 to 300 m away: the fog and the far plane stay well past them, or they fog
  // into flat dark slabs and their tops get cut off
  const far = Math.max(3600, R3.pal.far * q); D.sc.fog.near = 1500; D.sc.fog.far = far; c.near = 1.2; c.far = far + 400;
  // after the credits: close on Vox, and the other world far up in the sky (inside the sky's sphere)
  if (PD.post && PD.post.dxb) { c.near = PD.post.near || .3; c.far = R3.skyR * 1.05; }
  const ss = Math.min(1, c.far * .9 / R3.skyR); R3.sky.scale.setScalar(ss); R3.stars.scale.setScalar(ss); R3.sky.position.copy(c.position); R3.stars.position.copy(c.position);
  const k = R3.rnd.domElement.height / (2 * Math.tan(c.fov / 2 * Math.PI / 180)); D.sc.traverse(o => { if (o.isPoints && o.material.uniforms && o.material.uniforms.uScale) o.material.uniforms.uScale.value = k; });
}
// put everything the shot built away, and leave Part 1's renderer as Part 1 expects to find it
function pdDubaiDrop() {
  const D = PD.dxb; if (!D) return;
  try { R3.clearChunks(); R3.dispose(R3.scene); if (R3.envRT) { R3.envRT.dispose(); R3.envRT = null; } } catch (e) { /* gone already */ }
  if (R3.facFarK) R3.facFarK.value = 1; if (R3.skyUnder) R3.skyUnder.value = 1;
  R3.scene = null; R3.L = null; R3.pool = null; R3.applied = null; PD.dxb = null;
  PD.cam.near = .05; PD.cam.far = 600; PD.cam.updateProjectionMatrix();
}
function pdHqDrop() {
  const H = PD.hq; if (!H) return;
  H.sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m && !(m.userData && m.userData.keep)) { if (m.map) m.map.dispose(); m.dispose(); } }); });
  PD.hq = null;
}
async function pdPrologue(run) {
  const fd = $('fade'), H = pdHqBuild(), c = PD.cam;
  PD.sc = H.sc; PD.where = 'hq'; PD.lock = true; H.t = 0; H.proj.visible = false;
  const O = H.office.position, o = (x, y, z) => [O.x + x, O.y + y, O.z + z];
  await pdScene('pro-hq', async () => {
    // the hall, from high up, down into it
    pdShot([0, 46, 30], [0, 6, -120], [0, 14, -10], [0, 4, -90], 9);
    fd.style.transition = 'opacity 2s'; fd.classList.remove('on');
    caption('The Registry', 'Headquarters'); AU.voice(55, 6, 'sawtooth', .03, 50);
    await wait(RM ? 1.4 : 5); fd.style.transition = '';
    pdShot([7.5, 2.2, -12], [6.2, 1.4, -14.5], [7, 2.1, -16], [6.2, 1.3, -17.5], 5);
    await wait(RM ? 1 : 3.2);
    pdShot([-18, 16, -40], [-29, 19, -46], [-16, 15, -60], [-29, 19, -72], 5);
    await wait(RM ? 1 : 3.4);
    pdShot([3.5, 1.7, -22], [0, 1.5, -40], [3.5, 1.7, -24], [0, 1.4, -45], 4);
    await wait(RM ? .8 : 2.8);
    // Ranger's office: a shape against the window
    pdShot(o(0, 9, 22), o(0, 7, -4), o(0, 7.2, 9), o(0, 6.2, -3), 5);
    await wait(RM ? 1 : 3.6);
    pdShot(o(2.4, 5.6, -1.0), o(1.3, 5.1, -2.4), o(2.1, 5.5, -1.4), o(1.3, 5.1, -2.4), 3);   // the brass instrument on his desk
    AU.voice(90, 2, 'sine', .04, 92); await wait(RM ? .8 : 2.4);
    pdShot(o(-1.6, 6.0, 4.2), o(0, 5.9, -3.4));
    await say('vance', 'The Dubai file.');
    await say('vance', 'Leo came back from Dubai. He interfered with what was meant to happen there. It no longer reconciles.');
    pdShot(o(1.8, 6.4, 2.2), o(0, 5.4, 0)); H.proj.visible = true; AU.voice(300, .6, 'triangle', .03, 600);
    await wait(RM ? .4 : 1.4);
    pdShot(o(0, 5.9, 1.2), o(0, 5.9, -3.4));
    fd.style.transition = 'opacity .6s'; fd.classList.add('on'); await wait(.7);
  });
  if (PD.run !== run) return;
  // Dubai, Part 1's Dubai, in the projection: the creek and its abras, Deira's signs, the Spire over downtown. Ordinary, and left alone
  const D = pdDubaiBuild();
  if (D) {
    PD.sc = D.sc; PD.where = 'dxb'; pdDubaiStep(0);
    await pdScene('pro-dubai', async () => {
      pdShot([3900, 70, 1530], [2020, 700, 1420], [3500, 60, 1520], [2020, 760, 1420], 7);   // down the creek to the Spire
      fd.style.transition = 'opacity 1s'; fd.classList.remove('on'); AU.amb({ city: .5 });
      caption('Dubai', 'Deira Creek'); await wait(RM ? 1.2 : 3.6); fd.style.transition = '';
      pdShot([2860, 16, 1170], [2300, 60, 1150], [2700, 16, 1170], [2200, 70, 1150], 4); await wait(RM ? .8 : 2.6);   // a Deira street
      pdShot([2900, 1050, 2250], [2150, 200, 1350], [2840, 1020, 2180], [2150, 200, 1350], 9); await wait(RM ? .6 : 1.6);   // the whole city, from high over the desert
      await wait(RM ? 1 : 3.2);
      fd.style.transition = 'opacity .8s'; fd.classList.add('on'); await wait(.9);
    });
    pdDubaiDrop();
    if (PD.run !== run) return;
  }
  PD.sc = H.sc; PD.where = 'hq';
  await pdScene('pro-find', async () => {
    pdShot(o(-1.6, 6.0, 4.2), o(0, 5.9, -3.4)); fd.style.transition = 'opacity .8s'; fd.classList.remove('on'); H.proj.visible = false;
    await say('vance', 'The city reconciles. It’s him that doesn’t.');
    await say('vance', 'He flew home today. The plane came down in Bangalore. Not his Bangalore: the crossing shifted while he was in the air.');
    await say('vance', 'He’s on our side now.');
    pdShot(o(0, 5.9, 1.2), o(0, 5.9, -3.4));
    await say('rangerv', 'Find Leo.');
    pdShot(o(-1.6, 6.0, 4.2), o(0, 5.9, -3.4));
    await say('vance', 'His file will be corrected.');
    pdShot(o(0, 5.9, 1.2), o(0, 5.9, -3.4));
    await say('rangerv', 'Closed. By your hand.');
    pdShot(o(-1.6, 6.0, 4.2), o(-.6, 5.8, 1.6));
    await say('vance', 'Understood.');
    // the Registry mobilises: every screen shows the same file, and the agents turn as one
    for (const sc2 of H.screens) { sc2.m.material.map = pdTex(640, 400, (g, w, h) => { g.fillStyle = '#0b0d12'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5d4d'; g.font = '700 84px Barlow, sans-serif'; g.fillText('FILE: LEO', 34, 120); g.fillStyle = '#e8eef6'; g.font = '700 44px Barlow, sans-serif'; g.fillText('BALANCE  0', 34, 210); g.fillText('STATUS  PAST DUE', 34, 280); g.font = '600 38px Barlow, sans-serif'; g.fillText('ASSIGNED  ASSESSOR VANCE', 34, 350); g.strokeStyle = 'rgba(255,93,77,.7)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }); }
    pdShot([0, 12, -150], [0, 2, -60], [0, 6, -110], [0, 2, -40], 4); AU.sfx('alert'); await wait(RM ? 1 : 3.5);
    fd.style.transition = 'opacity .5s'; fd.classList.add('on'); await wait(.6);
  });
  fd.style.transition = '';
  if (PD.run !== run) return;
  // the title
  await pdSeg('pro-title', async () => {
    const el = $('chap'); el.innerHTML = '<div><div class="n">A Paid in Full story</div><h2 style="font-size:clamp(44px,12vw,96px);letter-spacing:.12em">PAST DUE</h2></div>';
    el.classList.remove('hide'); AU.sfx('stamp'); AU.theme('title'); const was = G.scene; G.scene = true; await wait(RM ? 1.6 : 3.2); G.scene = was; el.classList.add('hide');
  });
  pdPrologueEnd();
}
// leave nothing of the Registry or Dubai behind for Chapter 1: the scenes, the camera's state, the overlays
function pdPrologueEnd() {
  pdDubaiDrop(); pdHqDrop(); PD.sc = null; PD.where = 'room'; PD.shot = null; PD.roll = 0; PD.shake = 0; pdBlur(false);
  AU.amb({}); AU.theme(null); hideDlg(); const cp = $('cap'); if (cp) cp.classList.add('hide'); document.body.classList.remove('cine'); $('skip').classList.add('hide');
}

/* ---------- Chapter 1: A Room to Chill ----------
   The prologue, then the way home with the Registry already looking (the taxi, the lobby, the lift, floor 7), then the
   room: Vox, a short go at cooking, and a knock far too early, which is where Chapter 2 starts. Checkpoints: 1 the
   taxi, 2 the lobby, 3 the lift, 4 floor 7, 5 the room. */
// between scenes, in a replay that's still getting to its scene: no waiting
const pdW = s => playWait(PD.rp && !PD.rp.live ? 0 : s);
// the balance on his phone, where it had got to by each checkpoint
const PD_BAL0 = [0, 0, 64, 168, 341, 612];
async function pdChapter1(cp) {
  const run = PD.run, fd = $('fade');
  if (cp < 1) {
    fd.classList.add('on');
    await pdPrologue(run); pdPrologueEnd(); if (PD.run !== run) return;
    await chapterCard(1, 'A Room to Chill', 'Bangalore');
    checkpoint(1);
  }
  PD.bal = null; if (cp >= 2) { PD.bal = PD_BAL0[Math.min(5, cp)]; PD.balT = 5; pdBal(true); }
  if (cp < 2) { await pdC1Taxi(run); if (PD.run !== run) return; checkpoint(2); }
  if (cp < 3) { await pdC1Lobby(run); if (PD.run !== run) return; checkpoint(3); }
  if (cp < 4) { await pdC1Lift(run); if (PD.run !== run) return; checkpoint(4); }
  if (cp < 5) { await pdC1Hall(run); if (PD.run !== run) return; checkpoint(5); }
  await pdC1Home(run); if (PD.run !== run) return;
  pdBal(null); pdSaveSet({ ch: 1, cp: 0, ch1: true });
  startChapter(1, 0, 'pd');
}
// the taxi from the airport at dusk, from the back seat; at a red light, someone walks the line of cars with a torch
async function pdC1Taxi(run) {
  const fd = $('fade'); fd.classList.add('on');
  PD.taxi = pdTaxiBuild(); PD.sc = PD.taxi.sc; PD.where = 'taxi'; PD.area = 'taxi';
  const eye = [-.38, 1.24, .42];
  pdShot(eye, [-.1, 1.15, -12]);
  await pdScene('c1-taxi', async () => {
    fd.style.transition = 'opacity 1.2s'; fd.classList.remove('on');
    caption('Kempegowda International Airport', '6:40 pm');
    await wait(2.6);
    fd.style.transition = '';
    await phone('vox', [['them', 'Tower on the lake road. Floor 7. The yellow door.'], ['them', 'I’ll be waiting.'], ['me', 'Landed. On my way.']]);
    pdBal(true);
    pdShot(eye, [-9, 1.3, -1], eye, [-9, 1.3, -5], 7);
    await say('cabbie', 'First time in Bangalore?');
    await say('leo', 'First time with nothing owed.');
    pdShot(eye, [-.15, .7, -.5]);
    await say('leo', 'It said zero when I landed.');
    pdShot(eye, [.4, 1.36, -.3]);
    pdTaxiStop();
    await say('cabbie', 'Red light. A long one.');
  });
  if (PD.run !== run) return;
  if (!PD.taxi.hm) pdTaxiStop();
  // control: he can look round but not get out; crouching gets him down below the window
  Object.assign(PD, { x: eye[0], z: eye[2], yaw: 0, pitch: -.05, lock: false, shot: null, free: true, still: true, eye: 1.24 }); IN.sneak = false;
  G.obj = 'Get down, and stay down';
  await pdGate(() => PD.run !== run || PD.taxi.hm.done, () => { PD.taxi.hm.done = true; PD.taxi.stop = false; });
  if (PD.run !== run) return;
  PD.free = false; PD.still = false; IN.sneak = false; G.obj = ''; pdShot(eye, [-.1, 1.15, -12]);
  bark('leo', 'Since when do they check taxis?', 2.8); await pdW(2.2);
  bark('cabbie', 'Since never.', 2.4); await pdW(2.4);
  fd.style.transition = 'opacity .8s'; fd.classList.add('on'); await pdW(.9); fd.style.transition = '';
  PD.taxi = null;
}
// the lobby: an agent by the empty reception desk, looking round the room in turn; the lift is on the far wall
async function pdC1Lobby(run) {
  const H = pdHomeBuild(), fd = $('fade'), A = H.lag; fd.classList.add('on');
  PD.taxi = null; PD.sc = H.lobby; PD.where = 'home'; PD.area = 'home'; PD.hb = 'lobby'; PD.still = false;
  PD.hm = { on: false, t: PD_HM.look[0][2], seen: 0 };   // he starts on the desk, so Leo has a moment to get in
  A.x = PD_HM.ag[0]; A.z = PD_HM.ag[1]; A.yaw = pdYaw(-6 - A.x, 0); A.e.o.visible = true;
  H.ld[0].position.z = -1.6; H.ld[1].position.z = -.8; H.btn.material.color.setHex(0x8090a0);
  pdFree(0, 4.3, 0); IN.sneak = false; PD.noise = 0;
  fd.style.transition = 'opacity .8s'; fd.classList.remove('on');
  caption('The tower', 'The lobby');
  await pdW(.5); fd.style.transition = '';
  bark('leo', 'Another one. Nobody’s at the desk.', 3);
  await pdW(2.2); if (PD.run !== run) return;   // after the caption, so the two don't overlap
  toast(IN.touch ? 'Where he’s looking shows on the floor. <b>Crouch</b> behind the sofas and the planter, and move when he turns to the desk.' : 'Where he’s looking shows on the floor. <b>C</b> crouches behind the sofas and the planter. Move when he turns to the desk.', 6);
  PD.hm.on = true; G.obj = 'Get to the lift without being seen';
  await pdGate(() => PD.run !== run || PD.hm.inLift, () => { PD.hm.inLift = true; });
  if (PD.run !== run) return;
  PD.free = false; IN.sneak = false; G.obj = ''; pdHmMeter(false);
  fd.style.transition = 'opacity .5s'; fd.classList.add('on'); await pdW(.6); fd.style.transition = '';
}
// the lift: up from the ground floor, and it stops on four, which nobody pressed; the doors open on a dark corridor
async function pdC1Lift(run) {
  const H = pdHomeBuild(), fd = $('fade'), L = PD_HM.lift.x; fd.classList.add('on');
  PD.taxi = null; PD.sc = H.lift; PD.where = 'home'; PD.area = 'home'; PD.hb = 'lift'; PD.still = false;
  const M = PD.hm = { on: false, t: 0, seen: 0, open: false };
  H.cd[0].position.x = L - .26; H.cd[1].position.x = L + .26; H.lfa.e.o.visible = false; H.lfa.cone.visible = false; H.lfa.beam.visible = false; H.lfa.lt.intensity = 0;
  pdHmDisp('G'); H.carL.intensity = 3;
  pdShot([L + .2, 1.6, -.6], [L, 1.5, 1.2]);
  await pdScene('c1-lift', async () => {
    fd.style.transition = 'opacity .8s'; fd.classList.remove('on'); await wait(.8); fd.style.transition = '';
    for (const f of ['1', '2', '3']) { pdHmDisp(f); AU.voice(660, .05, 'sine', .03); await wait(RM ? .4 : .9); }
    pdHmDisp('4'); AU.voice(988, .25, 'sine', .07); await wait(RM ? .4 : 1);
    await say('leo', 'I pressed seven.');
    M.open = true; H.carL.intensity = 1.1; AU.sfx('door', .3); await wait(RM ? .4 : 1.4);
    pdShot([L - .4, 1.6, -.5], [L + .2, 1.2, 5]);
    await wait(RM ? .3 : 1);
    await say('leo', 'Four. Nobody lives on four.');
  });
  if (PD.run !== run) return;
  M.open = true; pdFree(L + .2, -.3, Math.PI); IN.sneak = false; PD.noise = 0;
  toast(IN.touch ? 'Footsteps. Get into a front corner, beside the doors, and <b>Crouch</b>.' : 'Footsteps. Get into a front corner, beside the doors, and crouch (<b>C</b>).', 6);
  G.obj = 'Hide in a front corner, low'; M.on = true; M.ag = true; M.t = 0;
  await pdGate(() => PD.run !== run || M.passed, () => { M.passed = true; });
  if (PD.run !== run) return;
  PD.free = false; M.on = false; G.obj = ''; pdHmMeter(false);
  bark('agent', 'Floor four. Nothing.', 2.2); await pdW(1.4);
  M.open = false; AU.sfx('door', .3); await pdW(1.2);
  for (const f of ['5', '6', '7']) { pdHmDisp(f); AU.voice(660, .05, 'sine', .03); await pdW(.7); }
  AU.voice(988, .25, 'sine', .07);
  fd.style.transition = 'opacity .5s'; fd.classList.add('on'); await pdW(.6); fd.style.transition = ''; IN.sneak = false;
}
// floor 7: the hall's lights go out one by one, from the ladder end; someone comes down through the hatch and listens
async function pdC1Hall(run) {
  const H = pdHomeBuild(), fd = $('fade'), X = PD_HM.hall.x, A = H.hag; fd.classList.add('on');
  PD.taxi = null; PD.sc = H.hall; PD.where = 'home'; PD.area = 'home'; PD.hb = 'hall'; PD.still = false;
  const M = PD.hm = { on: false, t: 0, seen: 0, open: false, door: 0 };
  H.door.rotation.y = 0; H.roomL.intensity = 0; H.under.visible = true; H.hatchM.opacity = 0; H.night.intensity = .18;
  for (const l of H.lamps) { l.l.intensity = 2.4; l.m.color.setHex(0xffe8c8); }
  H.hd[0].position.z = -.4; H.hd[1].position.z = .4;
  Object.assign(A, { x: X, z: 2.45, yaw: pdYaw(0, -1) }); A.e.o.visible = false; A.cone.visible = false; A.beam.visible = false; A.lt.intensity = 0;
  pdShot([X + 1.25, 1.6, 0], [X - 1.4, 1.5, 0]);
  await pdScene('c1-hall', async () => {
    fd.style.transition = 'opacity .8s'; fd.classList.remove('on'); M.open = true; AU.sfx('door', .3);
    caption('Floor 7', 'The top floor');
    await wait(RM ? .6 : 1.4); fd.style.transition = '';
    pdShot([X + .9, 1.6, 0], [X, 2.6, 2.8]);
    for (const l of H.lamps) { l.l.intensity = 0; l.m.color.setHex(0x2a2a2a); AU.sfx('buzz', .3); AU.voice(70, .25, 'sawtooth', .03, 40); await wait(RM ? .5 : 1.1); }
    H.night.intensity = .3; await wait(RM ? .3 : .8);
    H.hatchM.opacity = .9; AU.sfx('whoosh'); await wait(RM ? .4 : 1.1);
    A.e.o.visible = true; H.hatchM.opacity = .3; await wait(RM ? .4 : 1.2);
    pdShot([X + .9, 1.6, 0], [X, 1.3, -2.8]);
    await say('leo', 'The yellow door. Three steps.');
  });
  if (PD.run !== run) return;
  M.open = false; A.e.o.visible = true; H.hatchM.opacity = .3; H.night.intensity = .3; for (const l of H.lamps) { l.l.intensity = 0; l.m.color.setHex(0x2a2a2a); }
  pdFree(X + .9, 0, 0); IN.sneak = false; PD.noise = 0;
  toast(IN.touch ? 'In the dark, noise gives you away. <b>Crouch</b> and move slowly: creeping is silent, running is loud.' : 'In the dark, noise gives you away. Crouch (<b>C</b>) and move slowly: creeping is silent, running is loud.', 6);
  G.obj = 'Creep to the yellow door'; M.on = true; M.ag = true; M.t = 0;
  await pdGate(() => PD.run !== run || (M.tap && M.tapT > (RM ? 1.5 : 2.6)), () => { M.tap = true; M.tapT = 9; });
  if (PD.run !== run) return;
  PD.free = false; M.on = false; G.obj = ''; pdHmMeter(false); IN.sneak = false;
  await pdScene('c1-door', async () => {
    pdShot([X + .4, 1.5, -1.1], [X - .1, 1.2, -3]);
    M.door = 1.3; H.roomL.intensity = 2.2; H.under.visible = false; AU.sfx('door', .4);
    await say('vox', 'In');
    // behind him, the torch comes on, on the floor where he was standing
    pdShot([X - .3, 1.5, -3.4], [X + .5, 1.0, 1.6]); M.inv = { x: X + .5, z: -1.6, t: 3 };
    await wait(RM ? .8 : 1.8);
    M.door = 0; AU.sfx('door', .5); await wait(RM ? .3 : .7);
    fd.style.transition = 'opacity .5s'; fd.classList.add('on'); await wait(.6);
  });
  fd.style.transition = '';
}
// home: Vox, a little cooking, and the knock
async function pdC1Home(run) {
  const R = PD.room, F = PD.ruf, fd = $('fade');
  pdHomeDrop(); PD.taxi = null;
  pdReset(); PD.hr = 18.9; PD.rate = 0; pdPhase(true); pdClock(true); if (PD.bal != null) pdBal(true);
  PD.x = .1; PD.z = 3.9; PD.yaw = 0; F.x = -.9; F.z = 3.4; F.face = null; F.yaw = F.want = pdYaw(PD.x - F.x, PD.z - F.z);
  pdShot([.3, 1.6, 4.1], [-.9, 1.2, 3.2]);
  fd.classList.remove('on');
  await pdScene('c1-welcome', async () => {
    await wait(.6);
    await say('vox', 'Door’s shut. You’re in');
    await say('leo', 'One in the lobby. The lift stopped on four by itself. One out there now, by the ladder.');
    await say('vox', 'Four’s been empty since spring');
    pdShot([-.4, 1.6, 2.6], [.3, 1.5, 4.2]);
    await say('vox', 'Lights low, then. Music low');
    pdLofi(true);
    AU.hint();   // the one quiet hint of the theme in Chapter 1: home, with the door shut
    await say('leo', 'Somewhere quiet. That’s all I wanted.');
    await say('vox', 'Eat something. You look like you skipped lunch in two countries');
  });
  if (PD.run !== run) return;
  pdFree(.1, 3.6, 0);
  toast(IN.touch ? 'Drag on the left to walk, on the right to look. Action uses.' : 'WASD to walk, the mouse to look. E uses.', 4);
  await pdCooking(run); if (PD.run !== run) return;
  // the knock: too early, too polite
  await pdScene('c1-pan', async () => {
    PD.free = false; if (PD.cook) PD.cook.fire = false;
    pdShot([-2.85, 1.2, -3.2], [-.3, 1.2, 4.9], [-2.7, 1.25, -3.0], [-.3, 1.2, 4.9], 3);
    pdKnock(3, .55, .9); await wait(RM ? 1 : 2);
    await say('vox', 'Nobody knocks on this floor');
    pdKnock(3, .55, .8); await wait(RM ? .8 : 1.8);
    await say('leo', 'They know which door.');
    fd.style.transition = 'opacity .8s'; fd.classList.add('on'); await wait(.9);
  });
  fd.style.transition = ''; fd.classList.add('on'); PD.seat = false;
}
// cooking, a short beat: sit at the desk, the fridge, chop, then a timed stir. The pan heats while he works (the
// objective shows how close it is to catching); too slow and it burns once and he starts the pan again. On the first
// stir the lights dip; on the second, someone knocks.
async function pdCooking(run) {
  PD.task = 'cook'; PD.cook = { st: 'sit', n: 0, heat: 0, beat: 0 }; G.obj = 'Sit at the desk';
  await pdGate(() => PD.run !== run || PD.cook.st !== 'sit', () => pdCookTo('fridge')); if (PD.run !== run) return;
  G.obj = 'Get the ingredients from the mini fridge';
  await pdGate(() => PD.run !== run || PD.cook.st === 'chop', () => pdCookTo('chop')); if (PD.run !== run) return;
  G.obj = 'Chop the onion';
  await pdGate(() => PD.run !== run || PD.cook.st === 'stir', () => pdCookTo('stir')); if (PD.run !== run) return;
  // two stirs in, and someone knocks
  await pdGate(() => PD.run !== run || (PD.cook.st === 'stir' && PD.cook.n >= 2), () => { PD.cook.n = 2; }); if (PD.run !== run) return;
  PD.task = ''; G.obj = '';
}
// what goes slightly wrong while he stirs, one thing per stir
function pdCookBeat(n) {
  const C = PD.cook; if (!C || C.beat >= n) return; C.beat = n;
  if (n === 1) { const fl = RM ? [.5] : [.35, 1, .5, 1]; fl.forEach((k, i) => setTimeout(() => { if (PD.on && PD.cook) pdDark(k); }, i * 110)); setTimeout(() => { if (PD.on) pdDark(1); }, fl.length * 110 + 60); AU.sfx('buzz', .25); setTimeout(() => PD.on && bark('vox', 'The lights do that sometimes', 2.6), 500); }
}
function pdCookPrompt(near) {
  const C = PD.cook, K = PD.room.kit; if (!C || PD.chat) return null;
  const st = s2 => { C.st = s2; C.n = 0; };
  if (C.st === 'sit') return near(-2.95, -3.0, 1.2) ? { label: 'Sit at the desk', fn: () => {
    // the seat: the papers moved off the right half of the desk, the camera at the chair looking down at it, no walking
    pdDeskClear(true); K.out.visible = true; PD.seat = true; PD.yaw = 0; PD.pitch = -.6; pdShot(PD_KIT.eye, PD_KIT.look); AU.voice(160, .08, 'triangle', .03);
    st('fridge'); } } : null;
  if (!PD.seat) return null;
  if (C.st === 'fridge') return { label: 'Get the ingredients', fn: () => { const d = PD.room.fridgeDoor; d.position.z = d.userData.p0.z + .04; d.position.x = d.userData.p0.x - .22; d.rotation.y = -1.35; AU.sfx('door', .4); K.items.forEach(i => i.visible = true); K.onion.visible = true; bark('leo', 'Eggs. Yesterday’s rice. An onion. That’s a meal.', 3); setTimeout(() => { d.rotation.y = 0; d.position.copy(d.userData.p0); }, 1600); st('chop'); } };
  if (C.st === 'chop') return { label: 'Chop the onion', fn: () => { C.n++; AU.voice(520 + C.n * 30, .04, 'square', .04); for (let i = 0; i < Math.min(8, C.n * 3); i++) K.bits[i].visible = true; K.onion.scale.setScalar(Math.max(.2, 1 - C.n * .3)); if (C.n >= 3) { K.onion.visible = false; K.pan.visible = true; K.bits.forEach(b => b.visible = false); K.fill.visible = true; C.fire = true; C.heat = 0; AU.voice(220, .2, 'triangle', .03); st('stir'); } } };
  if (C.st === 'stir') return { label: 'Stir', fn: () => { C.n++; C.heat = Math.max(0, C.heat - .55); K.pan.rotation.y += .7; AU.voice(300 + C.n * 40, .08, 'triangle', .03); pdCookBeat(Math.min(3, C.n)); if (C.n >= 4) { C.fire = false; K.fill.material.color.setHex(0xd9a441); st('plate'); } } };
  if (C.st === 'off') return { label: 'Pan off, start again', fn: () => { AU.sfx('door', .3); C.burning = false; K.fill.material.color.setHex(0xc8a26a); C.heat = 0; C.fire = true; const n = C.n; st('stir'); C.n = Math.max(0, n - 2); } };
  if (C.st === 'plate') return { label: 'Plate it up', fn: () => { K.pan.visible = false; K.fill.visible = false; K.plate.visible = true; K.items.forEach(i => i.visible = false); AU.voice(660, .05, 'triangle', .03); st('eat'); } };
  if (C.st === 'eat') return { label: 'Eat', fn: () => { K.plateOn = true; AU.voice(500, .05, 'triangle', .03); st('done'); } };
  return null;
}
/* ---------- Chapter 2: The Knock ---------- */
async function pdChapter2(cp) {
  const run = PD.run, R = PD.room, F = PD.ruf, Rg = R.reg, fd = $('fade');
  PD.hr = 19.1; PD.rate = 1 / 120; pdPhase(true); pdClock(true);
  if (cp < 1) {
    fd.classList.add('on');
    await chapterCard(2, 'The Knock', 'Floor 7');
    R.door.rotation.y = 0; pdLofi(true);
    F.x = -1.7; F.z = -2.9; F.yaw = F.want = pdYaw(1, 1);
    pdShot(PD_KIT.eye, [-.3, 1.2, 4.9], [-2.7, 1.25, -3.0], [-.3, 1.2, 4.9], 4);
    fd.style.transition = 'opacity 2s'; fd.classList.remove('on');
    await pdScene('c2-knock', async () => {
      await wait(RM ? .6 : 2.4); fd.style.transition = '';
      await phone('registry', [['them', 'Please remain where you are. Your file is under review.']]);
      await say('leo', 'My file?');
      pdKnock(3, .55, .8); await wait(2);
      await say('vox', 'Still knocking');
      await say('leo', 'Bolt the door. Kill the music. Quietly.');
    });
    if (PD.run !== run) return;
    fd.style.transition = '';
    // shut the yellow door, switch off the speakers, while someone keeps knocking, politely
    pdFree(-2.6, -2.6, Math.PI); PD.task = 'door'; G.obj = 'Bolt the yellow door';
    toast(IN.touch ? 'Drag on the left to walk, on the right to look. Action uses.' : 'WASD to walk, the mouse to look. E uses.', 4);
    clearInterval(PD.knockT); PD.knockT = setInterval(() => { if (PD.on && !G.paused && !G.failed) pdKnock(3, .55, .7); }, 7000);
    await pdGate(() => PD.task !== 'door', () => { PD.task = 'speakers'; }); G.obj = 'Switch off the speakers';
    await pdGate(() => PD.task !== 'speakers', () => { PD.task = 'sealed'; pdLofi(false); }); clearInterval(PD.knockT);
    PD.free = false; G.obj = '';
    // the knocking stops. The lights flicker, and go out; the emergency light comes on; a seam round the door, the seal
    await pdScene('c2-dark', async () => {
      pdShot([.5, 1.6, 2.4], [-.15, 1.2, 4.9]);
      await wait(RM ? .4 : 1.4);
      await say('vox', 'The knocking’s stopped.');
      const fl = RM ? [.4, .4] : [.15, 1, .1, .8, .05, 1, .3, .02, .6, .02];
      for (const k of fl) { pdDark(k); AU.sfx('buzz', .3); await wait(RM ? .3 : .09 + Math.random() * .18); }
      pdDark(.04); AU.voice(48, .9, 'sawtooth', .06, 30); await wait(RM ? .4 : 1.2);
      Rg.emerOn = true; await wait(RM ? .3 : 1);
      await say('leo', 'Vox?');
      await say('vox', 'Here. Every light in the tower just went at once.');
      await wait(.6); Rg.doorW = .9; AU.sfx('whoosh');
      await wait(RM ? .5 : 1.6);
      Rg.seal.visible = true; AU.sfx('stamp'); Rg.doorW = .35;
      await wait(1.2);
      await say('leo', 'It’s locked. From outside.');
      await say('vox', 'Hide. The lamp, the beanbag, the bookshelf. Stay low and slow. I’ll be quiet now');
    });
    if (PD.run !== run) return;
    checkpoint(1);
  } else {
    R.door.rotation.y = 0; Rg.doorW = .35; Rg.seal.visible = true; F.x = .9; F.z = .4; fd.classList.remove('on'); pdLofi(false);
  }
  pdDark(.04); Rg.emerOn = true;
  Rg.seal.visible = true; Rg.doorW = .35; R.door.rotation.y = 0;
  // hide while they search
  pdFree(.3, 0, 0); PD.task = 'hide'; G.obj = 'Hide, and stay low'; IN.sneak = false;
  toast(IN.touch ? 'Sneak crouches. Stay low in a hiding place. Moving makes noise: creep, and they won’t hear you.' : 'C crouches. Stay low in a hiding place. Moving makes noise: creep (C), and they won’t hear you.', 5);
  Object.assign(Rg, { on: true, ph: 'wait', wt: 0, T: 0, warned: {}, done: false, turn: false });
  await pdGate(() => Rg.done, () => { Rg.done = true; });
  if (PD.run !== run) return;
  // they turn towards him
  PD.free = false; PD.task = ''; G.obj = '';
  Rg.near = Rg.ag.reduce((m, a) => Math.hypot(PD.x - a.x, PD.z - a.z) < Math.hypot(PD.x - m.x, PD.z - m.z) ? a : m); Rg.turn = true;
  await pdScene('c2-still', async () => {
    Rg.hes = RM ? 1.6 : 2.6; await wait(RM ? .8 : 2.4);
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
function pdOk(x, z) { return PD.area === 'home' ? pdOkHome(x, z) : PD.area === 'pass' ? pdOkPass(x, z) : PD.area === 'ml' ? pdOkMl(x, z) : pdOkRoom(x, z); }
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
// dress a person as the Registry: grey gloves, a blank brass badge (an empty anchor in the right hand marks where he points)
function pdRegDress(e, big) {
  const T = R3.T3, glove = new T.MeshStandardMaterial({ color: 0x8a8d93, roughness: .6 }), brass = new T.MeshStandardMaterial({ color: 0xb8913a, roughness: .3, metalness: .8 });
  for (const a of e.arms) a.hd.traverse(o => { if (o.isMesh) o.material = glove; });
  const bd = new T.Mesh(new T.BoxGeometry(.012, .05, .04), brass); bd.position.set(.165, 1.33, -.09); e.body.add(bd);
  if (!big) pdHelm(e, 'reg');
  if (!PD.suitM) PD.suitM = { shirt: new T.MeshStandardMaterial({ color: 0xe9ecef, roughness: .7 }), tie: new T.MeshStandardMaterial({ color: 0x0d0e10, roughness: .5 }), lap: new T.MeshStandardMaterial({ color: 0x3a3d44, roughness: .7 }) };
  const SM = PD.suitM, sh = new T.Mesh(new T.CylinderGeometry(.095, .02, .26, 3, 1), SM.shirt); sh.rotation.set(0, 0, -.16); sh.scale.set(.3, 1, 1); sh.position.set(.19, 1.4, 0); e.body.add(sh);
  // a high white collar up to the helmet, so no neck shows (as on the sticker)
  { const cl = new T.Mesh(new T.CylinderGeometry(.088, .1, .14, 16), SM.shirt); cl.position.set(0, 1.63, 0); e.body.add(cl); }
  const tie = new T.Mesh(new T.CapsuleGeometry(.018, .16, 2, 6), SM.tie); tie.position.set(.205, 1.33, 0); tie.rotation.z = -.16; e.body.add(tie);
  for (const sd of [-1, 1]) { const l = new T.Mesh(new T.BoxGeometry(.02, .22, .05), SM.lap); l.position.set(.2, 1.38, sd * .07); l.rotation.set(sd * .42, 0, -.16); e.body.add(l); }
  const sl = new T.Mesh(new T.BoxGeometry(big ? .14 : .11, big ? .02 : .012, big ? .2 : .16), new T.MeshBasicMaterial({ color: 0xd8ecff })); sl.position.set(.08, -.07, 0); sl.visible = false; e.arms[1].hd.add(sl); e.sl = sl;
}
/* ---------- the Registry's helmets ----------
   Every retrieval agent wears the same helmet, so they read as one service from across a room: an eight-sided shell
   that narrows to a flat crown, a black faceplate with a single lit slit, a ridge front to back, a jaw guard, and the
   Registry's mark (a ring crossed by a ledger line, three ticks under it) on the brow and on both temples. The class
   only changes the details: the colour of the light, how the slit is cut, the ridge, and the jaw.
     reg     cold white light, one horizontal slit
     sealer  amber, two short vertical slits (they stamp and seal)
     shield  red, two horizontal slits, a heavier jaw and brow
     runner  pale teal, a thin swept slit and a long ridge running back into a fin
     brute   orange, a wide double visor band, the heaviest jaw and brow, a bigger shell
     marksman violet, one narrow slit with a round lens over the right eye
   Officials (Vance, the Prologue's clerks) don't wear them. */
const PD_HELM = { reg: 0xdbe9ff, sealer: 0xffbf5c, shield: 0xff5d4d, runner: 0x8ff5e6, brute: 0xff8a3d, marksman: 0xc8a0ff };
function pdHelmMark() {
  if (PD.helmMark) return PD.helmMark;
  return PD.helmMark = pdTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineCap = 'round';
    g.lineWidth = 9; g.beginPath(); g.arc(64, 58, 38, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.moveTo(14, 58); g.lineTo(114, 58); g.stroke();
    g.lineWidth = 6; for (const x of [44, 64, 84]) { g.beginPath(); g.moveTo(x, 106); g.lineTo(x, 120); g.stroke(); }
  });
}
function pdHelm(e, kind) {
  const T = R3.T3, H = e.head;
  if (!PD.helmM) PD.helmM = {
    shell: new T.MeshStandardMaterial({ color: 0x66707f, roughness: .62, metalness: .05, envMapIntensity: .4 }),
    plate: new T.MeshStandardMaterial({ color: 0x0b0c0e, roughness: .42, metalness: .05, envMapIntensity: .5 }),
    trim: new T.MeshStandardMaterial({ color: 0x7a8494, roughness: .65, metalness: .05, envMapIntensity: .4 })
  };
  const M = PD.helmM;
  for (const o of H.children) o.visible = false; // the face and hair are under the helmet
  const g = new T.Group(); H.add(g);
  const box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  // the sticker look: a round shell with a domed crown, a faceplate with rounded corners, round ear pods, a soft jaw guard
  const lite = !R3.hiFx(), sg = lite ? 14 : 24;
  // one rounded shell (a capsule), like a toy's
  const shell = new T.Mesh(new T.CapsuleGeometry(.19, .12, lite ? 6 : 12, sg), M.shell); shell.position.y = .03; g.add(shell);
  if (!PD.helmPlateG) { const rr = new T.Shape(), w = .27, hh = .215, r = .045; rr.moveTo(-w / 2 + r, -hh / 2); rr.lineTo(w / 2 - r, -hh / 2); rr.quadraticCurveTo(w / 2, -hh / 2, w / 2, -hh / 2 + r); rr.lineTo(w / 2, hh / 2 - r); rr.quadraticCurveTo(w / 2, hh / 2, w / 2 - r, hh / 2); rr.lineTo(-w / 2 + r, hh / 2); rr.quadraticCurveTo(-w / 2, hh / 2, -w / 2, hh / 2 - r); rr.lineTo(-w / 2, -hh / 2 + r); rr.quadraticCurveTo(-w / 2, -hh / 2, -w / 2 + r, -hh / 2);
    PD.helmPlateG = new T.ExtrudeGeometry(rr, { depth: .018, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 4 }).rotateY(Math.PI / 2).translate(-.012, 0, 0); PD.helmPlateG.userData.keep = true; }
  const plate = new T.Mesh(PD.helmPlateG, M.plate); plate.position.set(.18, -.005, 0); plate.rotation.z = .1; plate.castShadow = true; g.add(plate);
  const ridge = new T.Mesh(new T.CapsuleGeometry(.02, .07, 3, 10).rotateZ(Math.PI / 2), M.trim); ridge.position.set(-.02, .262, 0); g.add(ridge);
  const jaw = new T.Mesh(new T.CapsuleGeometry(.045, .2, 3, 12).rotateX(Math.PI / 2), M.trim); jaw.position.set(.1, -.15, 0); jaw.scale.set(1.3, 1, 1); g.add(jaw);
  const neck = new T.Mesh(new T.CylinderGeometry(.1, .11, .1, sg), M.shell); neck.position.set(-.04, -.15, 0); g.add(neck);
  // the light: one material per helmet, so a class can change its colour
  const glow = R3.ahead(new T.MeshBasicMaterial({ color: PD_HELM.reg, fog: false }), 2), slits = new T.Group(); g.add(slits);
  // a lit band round the base of the shell, so an agent reads from any side and across the island's haze
  const band = new T.Mesh(new T.CylinderGeometry(.183, .183, .02, sg, 1, true), glow); band.position.y = -.1; g.add(band);
  const mark = R3.ahead(new T.MeshBasicMaterial({ map: pdHelmMark(), color: PD_HELM.reg, transparent: true, depthWrite: false, opacity: .85 }), 3);
  const brow = new T.Mesh(new T.PlaneGeometry(.075, .075), mark); brow.position.set(.2, .135, 0); brow.rotation.y = Math.PI / 2; brow.rotation.x = 0; g.add(brow);
  for (const sd of [-1, 1]) {
    const d = new T.Mesh(new T.CylinderGeometry(.06, .06, .04, lite ? 10 : 18).rotateX(Math.PI / 2), M.trim); d.position.set(0, .02, sd * .2); g.add(d);
    const dr = new T.Mesh(new T.TorusGeometry(.06, .01, 6, lite ? 10 : 18), M.shell); dr.position.set(0, .02, sd * .218); g.add(dr);
    const m = new T.Mesh(new T.PlaneGeometry(.07, .07), mark); m.position.set(0, .02, sd * .222); if (sd < 0) m.rotation.y = Math.PI; g.add(m);
  }
  // the runner's fin, the shield's brow plate: built once, shown by class
  const fin = box(.16, .07, .02, M.trim, -.2, .25, 0); fin.rotation.z = -.35;
  const browPl = box(.05, .045, .3, M.trim, .17, .14, 0);
  e.hel = { g, glow, mark, slits, fin, browPl, jaw, ridge, kind: '' };
  pdHelmKind(e, kind || 'reg');
}
function pdHelmKind(e, kind) {
  const h = e.hel; if (!h || h.kind === kind) return; h.kind = kind;
  const T = R3.T3, c = PD_HELM[kind] || PD_HELM.reg; h.glow.color.setHex(c); h.mark.color.setHex(c);
  for (const o of [...h.slits.children]) { h.slits.remove(o); o.geometry.dispose(); }
  const slit = (w, hh, y, z, rz) => { const o = new T.Mesh(new T.BoxGeometry(.008, hh * 1.4, w), h.glow); o.position.set(.198, y, z); if (rz) o.rotation.x = rz; h.slits.add(o); };
  if (kind === 'sealer') { slit(.022, .09, .03, -.05); slit(.022, .09, .03, .05); }
  else if (kind === 'shield') { slit(.21, .018, .055, 0); slit(.16, .014, .005, 0); }
  else if (kind === 'runner') { slit(.24, .012, .04, 0); slit(.05, .012, .04, -.12, .4); slit(.05, .012, .04, .12, -.4); }
  else if (kind === 'brute') { slit(.26, .026, .06, 0); slit(.26, .026, .015, 0); }
  else if (kind === 'marksman') { slit(.2, .012, .04, 0); const L = new T.Mesh(new T.CylinderGeometry(.04, .04, .012, 14), h.glow); L.rotation.z = Math.PI / 2; L.position.set(.2, .04, .07); h.slits.add(L); }
  else slit(.22, .02, .035, 0);
  const heavy = kind === 'shield' || kind === 'brute';
  h.fin.visible = kind === 'runner'; h.browPl.visible = heavy;
  h.jaw.scale.set(kind === 'brute' ? 1.5 : heavy ? 1.35 : 1, kind === 'brute' ? 1.55 : heavy ? 1.4 : 1, 1); h.g.scale.setScalar(kind === 'brute' ? 1.1 : kind === 'shield' ? 1.06 : kind === 'runner' ? .97 : 1);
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
  R.vance = pdPerson(LOOK.vance, 1.86); pdRegDress(R.vance, true); pdTalk(R.vance, 'vance'); R.vance.o.visible = false;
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
  // nobody is ever shut inside Rack 07's door: anyone standing where it swings is moved out to the nearer side of it
  // (before, walking into it while it swung left Leo stuck inside the door for good)
  if (R.rackK > .2) {
    const out = (x, z) => x > PD_RACK[0] - .05 && x < PD_RACK[2] + .05 && z > PD_RACK[1] - .05 && z < PD_RACK[3] + .05 ? (z < (PD_RACK[1] + PD_RACK[3]) / 2 ? PD_RACK[1] - .08 : PD_RACK[3] + .08) : null;
    const lz = PD.area === 'pass' ? out(PD.x, PD.z) : null; if (lz != null) PD.z = lz;
    if (PD.chase) for (const a of PD.chase.ag) if (a.on) { const z = out(a.x, a.z); if (z != null) a.z = z; }
  }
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
  // (everyone gets held up, however far behind: before, an agent who hadn't reached the server room yet wasn't, and
  // met Leo at the fork on his way back)
  // Everyone chasing him ends up behind the door, on its north side, and held up long enough for Leo to reach the fork:
  // before, an agent who was further back stayed between Leo and the fork, woke up and caught him on his way back.
  let i = 0;
  for (const a of C.ag) if (a.on && a.trail) {
    const spots = [[14.0, -.42], [13.55, -.42], [13.1, -.42]]; let p = spots.find((q, j) => j >= i && pdOkPass(q[0], q[1])) || [14.0, -.42]; i++;
    a.x = p[0]; a.z = p[1]; a.stun = 4.5 + i * .6; a.idx = PD.trail.length - 1; a.e.o.position.set(a.x, 0, a.z);
  }
}
async function pdChapter3(cp) {
  const run = PD.run, R = PD.room, F = PD.ruf, Rg = R.reg, fd = $('fade'), A = Rg.ag[0].e, B = Rg.ag[1].e;
  PD.hr = 19.95; PD.rate = 0; pdPhase(true); pdClock(true); pdPassReset();
  pdDark(.12); Rg.emerOn = true;   // the power's still out in the room; behind the bookshelf has its own
  Rg.ag.forEach(a => { a.cg.visible = false; a.seam.visible = false; });
  const stand = (e, x, z, yaw) => { e.o.visible = true; e.o.position.set(x, 0, z); e.o.rotation.y = yaw; e.legs.forEach(l => l.rotation.z = 0); e.arms[0].a.rotation.z = 0; e.arms[1].a.rotation.z = 1.35; };
  if (cp < 1) {
    fd.classList.add('on');
    await chapterCard(3, 'Behind the Bookshelf', 'The guest room');
    // where Chapter 2 left them: the door sealed, two agents, Leo backing towards the bookshelf
    Rg.seal.visible = true; Rg.doorW = .35; R.door.rotation.y = 0;
    stand(A, -.7, -.5, pdYaw(1, .3)); stand(B, .1, 2.0, pdYaw(1, -.5));
    stand(R.leo, 3.15, 1.15, pdYaw(-1, -.3)); R.leo.arms[1].a.rotation.z = 0;
    F.x = 4.25; F.z = .35; F.tgt = null; F.face = [4.64, -.34]; F.yaw = F.want = pdYaw(.4, -.7);
    pdShot([-2.2, 1.75, .9], [3.7, 1.2, .3], [-1.9, 1.7, .7], [3.7, 1.2, .3], 6);
    fd.style.transition = 'opacity 1.2s'; fd.classList.remove('on');
    await pdScene('c3-shelf', async () => {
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
      await say('vox', 'The red book opens the bookshelf. Through here');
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
    Object.assign(C.ag[0], { x: 14.0, z: -.42, on: true, stun: 4.5 }); Object.assign(C.ag[1], { x: 13.55, z: -.42, on: true, stun: 5 });
    F.x = 11.6; F.z = .9; F.route = []; F.tgt = null;
  }
  for (const a of C.ag) if (a.on) { a.e.o.visible = true; a.e.o.position.set(a.x, 0, a.z); a.yaw = a.want = pdYaw(PD.x - a.x, PD.z - a.z); }
  fd.classList.remove('on'); C.on = true;
  if (cp < 2) {
    G.obj = 'Run. Through the passage'; toast(IN.touch ? 'Drag on the left to walk. Keep ahead of them.' : 'WASD to walk, Shift to run. Keep ahead of them.', 4);
    await pdGate(() => PD.x > 9.1, () => { PD.x = 9.2; });
    // a seam opening in the courtyard: not that way
    R.seamY.to = 1; AU.sfx('whoosh'); G.obj = 'Straight on, into the server room';
    pdBark('Not left. Something’s coming through there. Straight on', 4.5); F.route = [[10.6, .65], [11.5, 1.0]];
    await pdGate(() => PD.x > 11.4, () => { PD.x = 11.5; });
    G.obj = 'Lead them round the console, then swing Rack 07’s door'; PD.task = 'rack';
    pdBark('Round the console. When they’re close behind, swing Rack 07’s door open in their way', 5.5);
    await pdGate(() => R.rackTo === 1, () => { R.rackTo = R.rackK = 1; });
    pdBark('Now back to the fork. Go', 3.5); G.obj = 'Back to the fork';
    C.ph = 'back'; checkpoint(2);
  } else { G.obj = 'Back to the fork'; C.ph = 'back'; }
  await pdGate(() => PD.x < 11.6 && PD.z < 1.2, () => { PD.x = 11.2; PD.z = .9; });
  // the courtyard's seam closes; one opens by the greenhouse's glass door, and Assessor Vance steps out of it
  R.seamY.to = 0; R.seamV.to = 1; AU.sfx('whoosh'); G.obj = 'Left, into the courtyard';
  pdBark('Left. The courtyard', 3.5); F.route = [[10.5, -1.4], [11.3, -4.7]];
  await wait(1.6);
  const V = C.ag[2]; Object.assign(V, { x: 9.5, z: .75, on: true }); V.e.o.visible = true; V.e.o.position.set(V.x, 0, V.z); V.yaw = V.want = pdYaw(PD.x - V.x, PD.z - V.z);
  bark('vance', 'Reconciling file.', 3);
  await wait(1.2); R.seamV.to = 0;
  await pdGate(() => PD.z < -3.6, () => { PD.x = 11.2; PD.z = -3.8; });
  await pdCornered(run);
}
// cornered at the moon gate: the end of Chapter 3 (Chapter 4 opens on the fight there)
function pdGatePlace() {
  const R = PD.room, C = PD.chase, L = R.leo;
  const [A, B, V] = C.ag, put = (a, x, z) => { a.on = false; a.x = x; a.z = z; a.e.o.visible = true; a.e.o.position.set(x, 0, z); a.e.o.rotation.y = pdYaw(10.6 - x, -5.0 - z); a.e.legs.forEach(l => l.rotation.z = 0); a.e.arms[0].a.rotation.z = 0; a.e.arms[1].a.rotation.z = 1.35; a.e.o.scale.setScalar(a.e.o.userData.s0 || (a.e.o.userData.s0 = a.e.o.scale.x)); a.e.o.rotation.z = 0; a.e.arms[1].a.visible = true; };
  put(V, 10.35, -3.05); put(A, 9.55, -2.75); put(B, 11.35, -2.7);
  L.o.visible = true; L.o.position.set(10.6, 0, -5.05); L.o.rotation.y = pdYaw(0, 1); L.legs.forEach(l => l.rotation.z = 0); L.arms.forEach(a => a.a.rotation.z = 0);
}
async function pdCornered(run) {
  const R = PD.room, F = PD.ruf, C = PD.chase, fd = $('fade');
  PD.free = false; C.on = false; G.obj = ''; PD.task = ''; IN.sneak = false;
  pdGatePlace(); const V = C.ag[2];
  F.route = []; F.tgt = null; F.x = 11.45; F.z = -5.0; F.face = [10.4, -3.0];
  await pdScene('c3-deadend', async () => {
    pdShot([12.15, 2.1, -2.75], [10.6, 1.2, -5.1], [12.0, 2.0, -3.0], [10.6, 1.2, -5.1], 5);
    await say('leo', 'Dead end.');
    pdShot([10.75, 1.6, -4.75], [10.3, 1.5, -3.05]);
    V.e.arms[1].a.rotation.z = 1.5;
    await say('vance', 'Leo. Your balance is zero. That is an error, and errors get reconciled.');
    pdShot([12.0, 1.7, -3.6], [10.6, 1.3, -6.0]);
    await say('vox', 'The moon gate goes to Mandalink world. I can wake it. I need a moment with it');
    fd.style.transition = 'opacity .8s'; fd.classList.add('on'); await wait(.9);
  });
  fd.style.transition = '';
  if (PD.run !== run) return;
  pdSaveSet({ ch: 3, cp: 0, ch3: true });
  startChapter(3, 0, 'pd');
}

/* ---------- the moon gate: the fight there, the Stamp, the fall through, and the way between ----------
   Chapter 4 opens in the courtyard. Vox wakes the gate (it charges as the fight goes on) while Leo holds off Vance's two
   agents, played in third person: Leo turns to face whoever is closest; an agent raises his hand before he strikes
   (a long, clear tell), and is open for a moment after; hits in that moment count double. The last agent down is
   thrown back into the waking gate, which shuts on him: his arm goes through. Then Vance's Stamp, the fall, and the
   way between worlds. Registry agents are not quite people: what's left glows white, nothing graphic. */
function pdGateInit() {
  const R = PD.room, T = R3.T3; if (R.gate) return R.gate;
  const swirl = (a, b) => pdTex(256, 256, (g, w, h) => {
    const c = w / 2, gr = g.createRadialGradient(c, c, 4, c, c, c); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, a); gr.addColorStop(.8, b); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); for (let t = 0; t < 1; t += .01) { const r = t * c * .95, an = k / 5 * 6.283 + t * 7; t ? g.lineTo(c + Math.cos(an) * r, c + Math.sin(an) * r) : g.moveTo(c, c); } g.stroke(); }
  });
  const mk = (tex, r, z) => { const m = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.position.set(10.6, 1.3, z); m.visible = false; R.root.add(m); return m; };
  const m = mk(swirl('rgba(120,220,255,.9)', 'rgba(110,60,220,.6)'), 1.1, -5.95), m2 = mk(swirl('rgba(255,170,240,.8)', 'rgba(40,120,255,.5)'), .78, -5.93);
  const l = new T.PointLight(0x9fe8ff, 0, 8, 2); l.position.set(10.6, 1.4, -5.2); R.root.add(l);
  // the arm that goes through: a charcoal sleeve, a grey glove, and a white glow where the gate shut
  const arm = new T.Group(), sleeve = new T.Mesh(new T.BoxGeometry(.5, .12, .12), new T.MeshStandardMaterial({ color: 0x2b2d31, roughness: .8 })); sleeve.position.x = .25; arm.add(sleeve);
  const glove = new T.Mesh(new T.BoxGeometry(.14, .1, .11), new T.MeshStandardMaterial({ color: 0x8a8d93, roughness: .6 })); glove.position.x = .56; arm.add(glove);
  const slate = new T.Mesh(new T.BoxGeometry(.11, .012, .16), new T.MeshBasicMaterial({ color: 0xd8ecff })); slate.position.set(.6, -.06, 0); slate.visible = false; arm.add(slate);
  const cut = new T.Mesh(new T.CircleGeometry(.07, 16), new T.MeshBasicMaterial({ color: 0xf4f8ff })); cut.rotation.y = -Math.PI / 2; cut.position.x = -.002; arm.add(cut);
  arm.visible = false; R.root.add(arm);
  return R.gate = { m, m2, l, k: 0, to: 0, flare: 0, arm, armFly: null };
}
function pdGateStep(dt) {
  const R = PD.room, Gt = R.gate; if (!Gt) return;
  Gt.k += (Gt.to - Gt.k) * (RM ? 1 : Math.min(1, dt * 1.6)); Gt.flare = Math.max(0, Gt.flare - dt * 1.5);
  const k = Math.min(1.3, Gt.k + Gt.flare), on = k > .01; Gt.m.visible = Gt.m2.visible = on;
  Gt.m.material.opacity = Math.min(1, k * .95); Gt.m2.material.opacity = Math.min(1, k * .8);
  if (!RM) { Gt.m.rotation.z -= dt * (.6 + k * 2.4); Gt.m2.rotation.z += dt * (1 + k * 3); const p = 1 + Math.sin(G.time * 7) * .03 * k; Gt.m.scale.setScalar(p); }
  Gt.l.intensity = on ? k * 4 * (RM ? 1 : .85 + Math.random() * .3) : 0;
  if (!RM) Gt.l.color.setHSL(.52 + Math.sin(G.time * .9) * .12, .8, .65);
  // the courtyard answers: its lights waver while the gate is awake
  if (on && R.passL) for (const [l, i] of R.passL) l.intensity = i * R.passK * (RM ? 1 : 1 - k * .35 * Math.random());
  const A = Gt.armFly;
  if (A) {
    A.t += dt; const f = Math.min(1, A.t / A.d), e = f * f;
    Gt.arm.position.set(A.p0[0] + (10.6 - A.p0[0]) * e, A.p0[1] + (1.3 - A.p0[1]) * f + Math.sin(f * Math.PI) * .5, A.p0[2] + (-6.0 - A.p0[2]) * e);
    if (!RM) { Gt.arm.rotation.z += dt * 9; Gt.arm.rotation.y += dt * 4; } Gt.arm.scale.setScalar(1 - f * .5);
    if (f >= 1) { Gt.arm.visible = false; Gt.armFly = null; Gt.flare = .8; AU.sfx('whoosh', .6); }
  }
}
// Leo in third person for the fight: the camera over his shoulder, kept inside the courtyard
function pdTpCam(c) {
  const ca = Math.sin(PD.yaw), cb = Math.cos(PD.yaw);
  let x = PD.x + ca * 2.3 + cb * .55, z = PD.z + cb * 2.3 - ca * .55, y = 2.15;
  if (z < -5.72) { y += (-5.72 - z) * .8; z = -5.72; } if (z > -2.4) z = -2.4; x = clamp(x, 8.95, 12.25);
  const P = PD.tpP || (PD.tpP = [x, y, z]), k = RM ? 1 : Math.min(1, G.dt * 8 || .15); P[0] += (x - P[0]) * k; P[1] += (y - P[1]) * k; P[2] += (z - P[2]) * k;
  c.position.set(P[0], P[1], P[2]); c.lookAt(PD.x - ca * 1.2, 1.25, PD.z - cb * 1.2);
}
function pdDuelStart() {
  const C = PD.chase, [A, B] = C.ag;
  PD.duel = { ag: [A, B].map((a, i) => ({ a, hp: 3, st: 'go', t: 0, stag: 0, side: i ? 1 : -1, cd: 1.4 + i * 1.6, fall: 0 })), hp: 3, cd: 0, swing: 0, inv: 0, done: false, down: 0, walk: 0, px: PD.x, pz: PD.z, fw: false };
  PD.tp = true; PD.tpP = null;
}
function pdDuelLive() { return PD.duel.ag.filter(g => g.st !== 'down' && g.st !== 'gone'); }
function pdDuelHit() {
  const D = PD.duel; if (!D || D.done || D.cd > 0) return;
  D.cd = .42; D.swing = .32; AU.sfx('whoosh', .4);
  let best = null; for (const g of pdDuelLive()) { const dx = g.a.x - PD.x, dz = g.a.z - PD.z, d = Math.hypot(dx, dz), off = Math.abs(angDiff(PD.yaw, Math.atan2(-dx, -dz))); if (d < 2.2 && off < 1.25 && (!best || d < best.d)) best = { g, d }; }
  if (!best) return;
  const g = best.g; PD.yaw += angDiff(PD.yaw, Math.atan2(-(g.a.x - PD.x), -(g.a.z - PD.z)));
  setTimeout(() => {
    if (PD.duel !== D || g.st === 'down' || g.st === 'gone') return;
    const open = g.st === 'open', dmg = open ? 2 : 1; g.hp -= dmg; g.stag = open ? .7 : .45; if (g.st === 'tell') { g.st = 'go'; g.cd = 1.1; }
    AU.sfx('hit', open ? 1 : .7); haptic(open ? 30 : 15);
    const dx = g.a.x - PD.x, dz = g.a.z - PD.z, d = Math.hypot(dx, dz) || 1, nx = g.a.x + dx / d * .35, nz = g.a.z + dz / d * .35; if (pdOkPass(nx, nz, 1)) { g.a.x = nx; g.a.z = nz; }
    if (g.hp <= 0) { g.st = 'down'; g.t = 0; D.down++; if (!pdDuelLive().length) pdDuelLast(g); else AU.sfx('crash', .5); }
  }, 110);
}
// the last one: knocked back into the gate as it wakes, and the gate shuts on him; only his arm goes through
function pdDuelLast(g) {
  const R = PD.room, Gt = R.gate, e = g.a.e; g.last = true; g.x0 = g.a.x; g.z0 = g.a.z; AU.sfx('crash', .7);
  Gt.to = Math.max(Gt.to, .95);
  setTimeout(() => {
    if (!PD.duel) return; const w = new R3.T3.Vector3(); e.arms[1].a.getWorldPosition(w);
    e.arms[1].a.visible = false; Gt.arm.visible = true; Gt.arm.position.copy(w); Gt.arm.rotation.set(0, e.o.rotation.y, 0); Gt.arm.scale.setScalar(1);
    Gt.armFly = { t: 0, d: RM ? .01 : .7, p0: [w.x, w.y, w.z] }; Gt.flare = 1; pdFlash(); AU.voice(160, .5, 'sawtooth', .05, 40);
  }, RM ? 10 : 650);
}
function pdDuelStep(dt) {
  const D = PD.duel; if (!D) return; const R = PD.room, L = R.leo;
  D.cd -= dt; D.swing = Math.max(0, D.swing - dt); D.inv -= dt;
  if (PD.free && !G.failed && !D.done) {
    const fire = IN.fire && !D.fw; D.fw = IN.fire; if (fire) pdDuelHit();
    // the lock: turn towards the nearest agent who's close
    let n = null; for (const g of pdDuelLive()) { const d = Math.hypot(g.a.x - PD.x, g.a.z - PD.z); if (d < 4.5 && (!n || d < n.d)) n = { g, d }; }
    if (n && !RM) PD.yaw += angDiff(PD.yaw, Math.atan2(-(n.g.a.x - PD.x), -(n.g.a.z - PD.z))) * Math.min(1, dt * 3.2);
  }
  for (const g of D.ag) {
    const a = g.a, e = a.e; g.t += dt; let mv = false;
    if (g.st === 'gone') continue;
    if (g.st === 'down') {
      if (g.last) { const f = Math.min(1, g.t / .55); a.x = g.x0 + (10.6 - g.x0) * f * .8; a.z = g.z0 + (-5.75 - g.z0) * f; e.o.rotation.z = -f * .5; }
      else e.o.rotation.z = -Math.min(1, g.t / .5) * 1.45;
      if (g.t > (g.last ? .9 : 1.1)) { const f = Math.min(1, (g.t - (g.last ? .9 : 1.1)) / .45), s0 = e.o.userData.s0 || e.o.scale.y; e.o.scale.set(s0 * (1 - f * .97), s0, s0 * (1 - f * .97)); if (f >= 1) { e.o.visible = false; g.st = 'gone'; } }
      e.o.position.set(a.x, 0, a.z); continue;
    }
    const dx = PD.x - a.x, dz = PD.z - a.z, d = Math.hypot(dx, dz);
    let armR = 1.35, armL = 0;
    if (g.stag > 0) { g.stag -= dt; armR = 1.9; armL = 1.6; }
    else if (g.st === 'go') {
      g.cd -= dt;
      // close in to arm's length, a little to his side of Leo; the other one waits his turn a step further out
      const other = D.ag.find(h => h !== g && (h.st === 'tell' || h.st === 'open')), want = other ? 2.3 : 1.3;
      const tx = PD.x - dx / (d || 1) * want - dz / (d || 1) * g.side * .5, tz = PD.z - dz / (d || 1) * want + dx / (d || 1) * g.side * .5;
      const ex = tx - a.x, ez = tz - a.z, ed = Math.hypot(ex, ez);
      if (ed > .08) { const sp = Math.min(ed, 1.7 * dt), nx = a.x + ex / ed * sp, nz = a.z + ez / ed * sp; if (pdOkPass(nx, nz, 1)) { a.x = nx; a.z = nz; mv = true; } }
      if (d < 1.7 && g.cd <= 0 && !other && PD.free) { g.st = 'tell'; g.t = 0; AU.voice(120, .4, 'sawtooth', .04, 90); }
    } else if (g.st === 'tell') {
      armR = 1.35 + Math.min(1, g.t / .8) * 1.5; a.sl && (a.sl.visible = true);
      if (g.t >= .8) {
        if (d < 1.8 && D.inv <= 0 && PD.free) {
          D.hp--; D.inv = 1; AU.sfx('hurt'); haptic(40); pdFlash();
          const nx = PD.x + dx / (d || 1) * .5, nz = PD.z + dz / (d || 1) * .5; if (pdOkPass(nx, nz)) { PD.x = nx; PD.z = nz; }
          if (D.hp <= 0) { PD.free = false; AU.sfx('stamp'); G.fail('pdgate'); }
          else pdBark(D.hp === 2 ? 'Step back when he raises it. Then hit him' : 'One more and you’re Stamped. Back off when it’s up', 3);
        }
        g.st = 'open'; g.t = 0; AU.sfx('whoosh', .5);
      }
    } else if (g.st === 'open') { armR = .4; armL = .2; if (g.t > 1.05) { g.st = 'go'; g.cd = 1.3 + Math.random() * 1.2; } }
    for (const h of D.ag) if (h !== g && h.st !== 'down' && h.st !== 'gone') { const ox = a.x - h.a.x, oz = a.z - h.a.z, od = Math.hypot(ox, oz); if (od > 0 && od < .7) { const k = (.7 - od) / 2, nx = a.x + ox / od * k, nz = a.z + oz / od * k; if (pdOkPass(nx, nz, 1)) { a.x = nx; a.z = nz; } } }
    a.yaw = pdYaw(dx, dz); e.o.position.set(a.x, 0, a.z); e.o.rotation.set(0, a.yaw, g.stag > 0 && !RM ? -.25 : g.st === 'open' && !RM ? .12 : 0);
    a.walk += mv ? dt * 8 : 0; const sw = mv && !RM ? Math.sin(a.walk) : 0;
    e.legs[0].rotation.z = sw * .5; e.legs[1].rotation.z = -sw * .5; e.arms[0].a.rotation.z = armL || -sw * .4; e.arms[1].a.rotation.z = armR;
  }
  // Leo's own body: walking, his guard up, the punch
  const mvd = Math.hypot(PD.x - D.px, PD.z - D.pz); D.px = PD.x; D.pz = PD.z; D.walk += mvd > .002 ? dt * 9 : 0;
  const sw = mvd > .002 && !RM ? Math.sin(D.walk) : 0, pk = D.swing > 0 ? Math.sin((1 - D.swing / .32) * Math.PI) : 0;
  L.o.visible = true; L.o.position.set(PD.x, 0, PD.z); L.o.rotation.set(0, pdYaw(-Math.sin(PD.yaw), -Math.cos(PD.yaw)), D.inv > .7 && !RM ? -.15 : 0);
  L.legs[0].rotation.z = sw * .5; L.legs[1].rotation.z = -sw * .5; L.arms[0].a.rotation.z = 1.3; L.arms[1].a.rotation.z = 1.3 + pk * 1.1; L.arms[1].a.rotation.x = -pk * .3;
  if (!pdDuelLive().length && !D.done && D.ag.every(g => g.st === 'gone') && !R.gate.armFly) D.done = true;
}
async function pdGateFight(run) {
  const R = PD.room, F = PD.ruf, fd = $('fade'), Rg = R.reg;
  pdReset(); pdPassInit(); pdGateInit(); PD.hr = 19.95; PD.rate = 0; pdPhase(true); pdClock(true); pdDark(.12); Rg.emerOn = true;
  R.shelfTo = R.shelfK = 1; R.passTo = R.passK = 1; Rg.seal.visible = true; Rg.doorW = .35; PD.area = 'pass'; Rg.ag.forEach(a => { a.cg.visible = false; a.seam.visible = false; });
  PD.chase = { on: false, T: 0, ph: 'back', ag: [pdChaser(Rg.ag[0].e, 9.55, -2.75, 1.9, .75), pdChaser(Rg.ag[1].e, 11.35, -2.7, 1.9, .75), pdChaser(R.vance, 10.35, -3.05, 1.3, .7)] }; PD.trail = [];
  const C = PD.chase, [A, B, V] = C.ag; pdGatePlace();
  F.hold = 1; F.route = []; F.tgt = null; F.x = 11.55; F.z = -5.35; F.face = [10.6, -6.0]; F.yaw = F.want = pdYaw(-.9, -.6);
  R.gate.to = 0; R.gate.k = 0; R.gate.arm.visible = false; R.gate.armFly = null;
  fd.classList.add('on');
  await chapterCard(4, 'Mandalink Island', 'The moon gate');
  pdShot([12.2, 1.8, -3.4], [10.6, 1.3, -6.0], [11.9, 1.7, -3.9], [10.6, 1.3, -6.0], 4);
  fd.style.transition = 'opacity .8s'; fd.classList.remove('on');
  await pdScene('c4-wake', async () => {
    await wait(RM ? .3 : 1); fd.style.transition = '';
    pdRufAct('point', 2); R.gate.to = .25; AU.voice(80, 2.4, 'sawtooth', .05, 160); AU.sfx('whoosh', .5);
    await say('vox', 'It’s waking. Keep them off me until it’s open');
    pdShot([10.75, 1.6, -4.75], [10.3, 1.5, -3.05]);
    await say('vance', 'Collect him.');
    await say('leo', 'Come on, then.');
  });
  if (PD.run !== run) return;
  // the fight
  pdFree(10.6, -4.6, Math.PI); pdDuelStart(); const D = PD.duel;
  G.obj = 'Hold them off while the moon gate wakes';
  toast(IN.touch ? 'Strike to hit the closest agent. When one raises his hand, step back, then hit him while he’s open.' : 'E or click to hit the closest. When one raises his hand, step back, then hit him while he’s open.', 5);
  await pdGate(() => { R.gate.to = Math.max(R.gate.to, .3 + D.down * .3); return D.done; }, () => { D.done = true; });
  if (PD.run !== run) return;
  PD.free = false; PD.tp = false; PD.duel = null; G.obj = '';
  // the Stamp, and the fall through the gate
  const L = R.leo; L.o.position.set(10.6, 0, -5.05); L.o.rotation.set(0, pdYaw(0, 1), 0); L.arms.forEach(a => { a.a.rotation.z = 0; a.a.rotation.x = 0; }); L.legs.forEach(l => l.rotation.z = 0);
  V.e.o.position.set(10.35, 0, -3.05); V.e.o.rotation.y = pdYaw(.25, -2); R.gate.to = 1;
  await pdScene('c4-stamp', async () => {
    pdShot([12.15, 2.1, -2.75], [10.6, 1.2, -5.1], [12.0, 2.0, -3.0], [10.6, 1.2, -5.1], 4);
    await say('vox', 'It’s open. Now');
    pdShot([10.75, 1.6, -4.75], [10.3, 1.5, -3.05]);
    V.e.arms[1].a.rotation.z = 1.5;
    await say('vance', 'Two agents. That goes in your file as well.');
    AU.sfx('stamp'); pdFlash(); R.stampM.visible = true; R.stampM.position.set(10.6, 1.28, -4.86); R.stampM.rotation.y = 0;
    pdShot([10.05, 1.5, -3.6], [10.85, 1.2, -5.1]);
    await say('leo', 'I can’t move.');
    pdRufGo(11.05, -5.2, 10.6, -5.05);
    await say('vox', 'You don’t have to. Hold on');
    await say('vance', 'Reconciling file.'); hideDlg();
    F.act = 'grab'; F.actT = 9; L.o.visible = false; R.stampM.visible = false;
    pdShot([10.6, 1.6, -5.05], [10.4, 1.5, -3.0], [10.6, 1.3, -6.6], [10.45, 1.75, -3.0], 2.4);
    AU.sfx('whoosh'); await wait(RM ? .6 : 2.5);
  });
  F.act = null; F.hold = 0; for (const a of C.ag) a.e.o.visible = false; L.o.visible = false; R.gate.to = 0;
}
// the arm, out of a small tear over the hub: it tumbles down, bounces, and rolls to a stop
function pdArmDrop(par) {
  const R = PD.room, Gt = pdGateInit(), arm = Gt.arm.clone(true), A = { rest: false };
  par.add(arm); arm.visible = true; arm.scale.setScalar(1); arm.position.set(.4, 5.2, -1.1); arm.rotation.set(.3, .5, 0); PD.armHub = arm;
  pdFlash(); AU.sfx('whoosh', .7);
  const v = [.05, -.5, .9], spin = [3.1, 1.7, 2.3]; let bounces = 0;
  const step = () => {
    if (!PD.on || arm.parent !== par) return; const dt = 1 / 60;
    if (RM) { arm.position.set(.5, pdMlGround(.5, .45) + .06, .45); arm.rotation.set(0, .9, Math.PI / 2); A.rest = true; return; }
    v[1] -= 9.8 * dt; arm.position.x += v[0] * dt; arm.position.y += v[1] * dt; arm.position.z += v[2] * dt;
    arm.rotation.x += spin[0] * dt; arm.rotation.y += spin[1] * dt; arm.rotation.z += spin[2] * dt;
    const gy = pdMlGround(arm.position.x, arm.position.z) + .06;
    if (arm.position.y < gy) {
      arm.position.y = gy; AU.sfx(bounces ? 'step' : 'hit', bounces ? .5 : .6); bounces++;
      if (bounces >= 3 || Math.abs(v[1]) < 1.2) { arm.rotation.set(0, arm.rotation.y, Math.PI / 2); A.rest = true; return; }
      v[1] = -v[1] * .35; v[0] *= .5; v[2] *= .5; spin[0] *= .4; spin[1] *= .4; spin[2] *= .4;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return A;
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
    P.push({ x: c * 6.1, z: s * 6.1, r: .55, deg: i * 60 - 90 }, { x: c * 7.5, z: s * 7.5, r: .55, deg: i * 60 - 90 }, { x: c * 11.5, z: s * 11.5, r: 3, deg: i * 60 - 90 });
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
  // a clearer hub for the fights: the two bushy trees beside the paths and the crate stack by the portal go (none of them is solid)
  { const bb = new T.Box3(), c = new T.Vector3(); root.children.slice().forEach(o => { const u = o.userData || {}; if (u.home || u.mldoor || u.mk || u.walk) return;
      bb.setFromObject(o); if (bb.isEmpty()) return; bb.getCenter(c);
      if ([[-3.6, 2.2], [3.6, 2.2], [-1.6, 3.2]].some(([x, z]) => Math.hypot(c.x - x, c.z - z) < .8) && c.y < 2.2) o.visible = false; }); }
  // no signs on the main island: its boards, the quest board, the map, the labels and the floating character cards go,
  // with the posts that held them; the radical islands and every other island keep theirs, and no door is touched (the
  // portal and both faces of the moon door stay). Nothing here is solid (where you can walk is PD_MLP), so no collider
  // goes with them. M.signs keeps what went, for the tests.
  const pdUpData = (o, k) => { for (let q = o; q; q = q.parent) if (q.userData && q.userData[k]) return true; return false; };
  const sbb = new T.Box3(), pbb = new T.Box3(), sc = new T.Vector3(), ssz = new T.Vector3(); M.signs = []; root.updateMatrixWorld(true);
  const pic = m => m && m.map && (m.map.image || m.map.source && m.map.source.data);
  const hub = o => { sbb.setFromObject(o); if (sbb.isEmpty()) return false; sbb.getCenter(sc); return Math.hypot(sc.x, sc.z) < PD_HUB_SIGNS; };
  const door = o => pdUpData(o, 'mldoor') || pdUpData(o, 'door');
  const hide = o => { if (o.visible) { o.visible = false; M.signs.push(o); } };
  const boards = [];
  root.traverse(o => { const m = o.material; if (!o.visible || door(o)) return;
    const flat = o.isMesh && !Array.isArray(m) && pic(m) && o.geometry && o.geometry.type === 'PlaneGeometry';
    const board = o.isMesh && Array.isArray(m) && m.some(pic);
    if ((o.isSprite || flat || board) && hub(o)) boards.push(o); });
  for (const b of boards) {
    const P = b.parent, u = (P && P.userData) || {};
    // a group that is just a sign (the welcome sign on its stand, the quest board, the map) goes whole, posts and all
    if (P && P !== root && (u.mlsign || u.questboard || u.mlmap)) { hide(P); continue; }
    hide(b);
    // posts: thin upright meshes beside it, standing under the board's footprint, no taller than the board
    sbb.setFromObject(b); const x0 = sbb.min.x - .2, x1 = sbb.max.x + .2, z0 = sbb.min.z - .2, z1 = sbb.max.z + .2, top = sbb.max.y + .05;
    for (const q of (P || root).children) { if (q === b || !q.isMesh || !q.visible || door(q)) continue;
      pbb.setFromObject(q); pbb.getSize(ssz); pbb.getCenter(sc);
      if (Math.max(ssz.x, ssz.z) < .3 && ssz.y > .3 && sc.x > x0 && sc.x < x1 && sc.z > z0 && sc.z < z1 && pbb.max.y <= top && pbb.min.y < sbb.min.y) hide(q); }
  }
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
  // the Registry: two agents, and the seam on the 木 island they step out of
  for (let k = 0; k < 2; k++) { const e = pdPerson(LOOK.agent, 1.84, root); pdRegDress(e); e.o.visible = false; M.ag.push({ e, x: 0, z: 0, yaw: 0, on: false, walk: 0, frz: 0, fold: 0, aim: 0, rest: 0 }); }
  const ia = -Math.PI / 2 + Math.PI / 3, sx = Math.cos(ia) * 13.2, sz = Math.sin(ia) * 13.2;
  M.seamA = pdSeam(sx, sz, -ia - Math.PI / 2, 1, root); M.seamA.m.position.y = 1.15; M.seamAt = [sx, sz];
  M.aura = new T.Mesh(new T.TorusGeometry(.5, .03, 8, 40), W.gold); M.aura.rotation.x = Math.PI / 2; M.aura.visible = false; root.add(M.aura);
  // Leo, for Wukong's seventy-two transformations (a decoy that looks just like him)
  M.decoy = pdPerson(LOOK.leo, 1.76, root); M.decoy.o.visible = false;
  M.puffs = []; M.clones = [];
  M.lookout = null;
  // realism, the game's own (the site keeps its look): the haze held further off and a shade deeper, so the islands
  // across the water keep their colour; a little less flat fill and a little more sun, so things have a lit side and a
  // shade side; and contact shadows under what stands on the main island (nothing that bobs, drifts or moves)
  if (root.fog && root.fog.isFog) { root.fog.near = 42; root.fog.far = 150; root.fog.color.lerp(new T.Color(0xcfe4f4), .2); }
  root.traverse(o => { if (o.isAmbientLight) o.intensity *= .8; else if (o.isDirectionalLight) o.intensity *= 1.15; });
  const moving = new Set([...M.bob.map(b => b[0]), ...M.drift]);
  M.blob = pdContact(root, { skip: m => { for (let q = m; q; q = q.parent) if (moving.has(q) || (q.userData && (q.userData.mk || q.userData.mldoor))) return true; return false; }, maxW: 3.2 });
}
function pdMlReset() {
  if (PD.armHub) { if (PD.armHub.parent) PD.armHub.parent.remove(PD.armHub); PD.armHub = null; }
  const M = PD.ml, W = M.wk; M.staffK = M.staffTo = 0; M.staff.visible = false; if (W.hand) W.hand.visible = true;
  for (const s of M.seams) { s.k = s.to = 0; s.m.visible = false; }
  for (const k of M.marks) { k.g.visible = false; k.done = false; k.rows = 0; }
  PD.drag = null; M.stock = 0; M.buildEnd = false; if (M.pile) { M.pile.visible = false; M.dragC.visible = false; }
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
// a barricade along the outer edge of the road, facing out to where the seam will open, built a row at a time: each
// crate Leo drags over is one row (five blocks, then four, then two), and the posts and flag go up with the first
function pdBarRow(mk) {
  const T = R3.T3, M = PD.ml, g = new T.Group(), a = mk.p.an, tx = -Math.sin(a), tz = Math.cos(a), x = Math.cos(a) * 33.5, z = Math.sin(a) * 33.5;
  g.position.set(x, 0, z); g.rotation.y = Math.atan2(-tz, tx); M.root.add(g);
  const r = mk.rows || 0, blocks = [];
  const put = (lx, y, m) => { const b = new T.Mesh(M.blockG, M.blockM[m % 4]); b.position.set(lx, y + .21, 0); b.rotation.y = (m % 3 - 1) * .04; b.scale.setScalar(.001); g.add(b); blocks.push(b); };
  if (r === 0) for (let i = 0; i < 5; i++) put(-.88 + i * .44, 0, i);
  else if (r === 1) for (let i = 0; i < 4; i++) put(-.66 + i * .44, .42, i + 1);
  else for (let i = 0; i < 2; i++) put(-.22 + i * .44, .84, i + 2);
  if (r === 0) {
    for (const sx of [-1.25, 1.25]) { const p = new T.Mesh(new T.CylinderGeometry(.06, .07, 1.7, 8), M.woodM); p.position.set(sx, .85, 0); g.add(p); }
    const cl = new T.Mesh(new T.PlaneGeometry(.45, .3), M.clothM); cl.position.set(1.5, 1.5, 0); g.add(cl);   // a small flag on one post, not a banner across
  }
  mk.rows = r + 1; const B = { g, blocks, t: 0 }; M.bar.push(B); return B;
}
// Vox's pile of crates on the road between the first two marks, and the one Leo is dragging
const PD_PILE = (() => { const a = 15 * Math.PI / 180; return { x: Math.cos(a) * 32.7, z: Math.sin(a) * 32.7 }; })();
function pdPileSet(n) {
  const T = R3.T3, M = PD.ml;
  if (!M.pile) {
    M.pile = new T.Group(); M.root.add(M.pile); M.crateG = new T.BoxGeometry(.56, .5, .56); M.pileC = [];
    for (let i = 0; i < 8; i++) { const c = new T.Mesh(M.crateG, M.woodM); c.position.set((i % 3 - 1) * .6, .25 + Math.floor(i / 3) * .5, (Math.floor(i / 3) % 2) * .1); c.rotation.y = (i % 2 - .5) * .12; M.pile.add(c); M.pileC.push(c); }
    M.pile.position.set(PD_PILE.x, 0, PD_PILE.z); M.pile.rotation.y = -15 * Math.PI / 180;
    M.dragC = new T.Mesh(M.crateG, M.woodM); M.dragC.visible = false; M.root.add(M.dragC);
  }
  M.pile.visible = n > 0 || PD.task === 'build'; M.pileC.forEach((c, i) => { c.visible = i < n; });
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
  if (PD.drag && M.dragC) { const bx = PD.x + Math.sin(PD.yaw) * .95, bz = PD.z + Math.cos(PD.yaw) * .95; M.dragC.position.set(bx, pdMlGround(bx, bz) + .25, bz); M.dragC.rotation.y = PD.yaw; }
  pdBuildStep(dt);
  pdMlAgStep(dt);
  pdRufStep(dt);
}
// an agent: walks straight for Leo (hopping the gaps between stones), holds up his hand when he's close (a Stamp holds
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
      // the Stamp: his hand held out at Leo for a second holds him still for a moment, while the agent writes it up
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
// within r of (x, z) and facing it (the view within about 50 degrees of it): the same test on a phone and a desktop
function pdFacing(x, z, r) {
  const dx = x - PD.x, dz = z - PD.z, d = Math.hypot(dx, dz); if (d > r) return false; if (d < .8) return true;
  return (-Math.sin(PD.yaw) * dx - Math.cos(PD.yaw) * dz) / d > .64;
}
function pdMlPrompt() {
  const M = PD.ml, near = (x, z, r) => Math.hypot(PD.x - x, PD.z - z) < r;
  if (PD.task === 'portal' && near(0, 3.4, 1.5)) return { label: 'Try the portal home', fn: () => { PD.task = 'door'; AU.sfx('stamp', .5); pdFlash(); pdBark('Sealed. From the room’s side', 3.5); G.obj = 'Try the Mandalink door'; } };
  if (PD.task === 'door' && near(-2.1, -1.05, 1.5)) return { label: 'Try the Mandalink door', fn: () => { PD.task = 'doors'; AU.sfx('stamp', .5); pdFlash(); } };
  if (PD.task === 'build') {
    if (!PD.drag && M.stock > 0 && near(PD_PILE.x, PD_PILE.z, 1.8)) return { label: 'Drag a crate', fn: () => pdDragStart() };
    if (PD.drag) { const k = M.marks.find(k => (k.rows || 0) < 3 && near(k.p.x, k.p.z, 1.8)); if (k) return { label: k.rows ? 'Stack it higher' : 'Set it down here', fn: () => pdMlBuild(k) }; }
  }
  if (PD.task === 'staff' && (near(PD_STAFF.ax, PD_STAFF.az, 1.7) || pdFacing(M.wk.x, M.wk.z, .4 + 2.8))) return { label: 'Ask Wukong for his staff', fn: () => { PD.task = 'staffing'; } };
  if (PD.task === 'lookout' && pdOnPlat(PD.x, PD.z, PD_FAR)) return { label: 'Set up the lookout', fn: () => { PD.task = 'lookingout'; } };
  return null;
}
function pdDragStart() {
  const M = PD.ml; M.stock--; pdPileSet(M.stock); PD.drag = { st: 0 }; M.dragC.visible = true;
  AU.sfx('door', .4); AU.voice(70, .18, 'sawtooth', .04, 50); haptic(20);
}
// a crate set down at a mark: a thud, a snap as it locks into the row, and Vox squares the blocks up
function pdMlBuild(k) {
  const F = PD.ruf, M = PD.ml; PD.drag = null; M.dragC.visible = false;
  AU.sfx('crash', .55); AU.voice(1200, .05, 'square', .035); haptic([30, 20, 40]); PD.shake = Math.max(PD.shake || 0, .25);
  pdBarRow(k); k.done = true; if (k.rows >= 3) k.g.visible = false;
  F.x = k.p.x - Math.cos(k.p.an) * .7 + Math.sin(k.p.an) * .9; F.z = k.p.z - Math.sin(k.p.an) * .7 - Math.cos(k.p.an) * .9; F.tgt = null; pdRufAct('grab', 1.2);
  const bare = M.marks.filter(m => !m.rows).length;
  pdBark(M.stock <= 0 ? 'That’s every crate. Whatever’s thin stays thin' : bare ? pdPick1(['Good. ' + bare + ' still bare', 'That holds. ' + bare + ' mark' + (bare > 1 ? 's' : '') + ' with nothing']) : pdPick1(['All three have something. Thicken one?', k.rows >= 3 ? 'That one’s a wall now' : 'Higher’s better. Your call where']), 3);
}
// the building phase's clock: the seams creep open and the sound of them comes closer; the objective counts down
function pdBuildStep(dt) {
  const M = PD.ml; if (PD.task !== 'build' || !PD.free || G.scene || G.paused || M.buildEnd) return;
  M.buildT -= dt; const k = 1 - Math.max(0, M.buildT) / M.build0;
  G.obj = `Barricade the marks · ${M.stock} crate${M.stock === 1 ? '' : 's'} left · ${Math.max(0, Math.ceil(M.buildT))}s` + (PD.drag ? ' · dragging' : '');
  M.seams.forEach((sm, i) => { sm.to = i < Math.ceil(k * M.seams.length) ? .12 + k * .25 : 0; });
  if ((M.nearT -= dt) <= 0) { M.nearT = 5.5 - 4.2 * k; AU.voice(55 + 70 * k, .7, 'sine', .012 + .04 * k, 40 + 50 * k); if (k > .35) AU.sfx('whoosh', .15 + .5 * k); }
  if (M.buildT < 10 && Math.ceil(M.buildT) !== M.tick) { M.tick = Math.ceil(M.buildT); AU.voice(880, .05, 'square', .03); }
  if (PD.drag && (Math.abs(IN.mx) + Math.abs(IN.my) > .1) && (PD.drag.st -= dt) <= 0) { PD.drag.st = .32; AU.voice(90 + Math.random() * 30, .1, 'sawtooth', .015); }
  if (M.buildT <= 0 || (M.stock <= 0 && !PD.drag)) M.buildEnd = true;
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
    // the moon gate (the fight there, the Stamp, the fall), and straight out over the island
    await pdGateFight(run); if (PD.run !== run) return;
    PD.sc = M.root; PD.where = 'ml'; PD.area = 'ml'; M.root.add(F.e.o); F.gy = 0; F.hold = 0; F.act = null;
    // out of the white, high over the island, in cloud that thins as they come down: the island shows itself slowly
    W.o.visible = false; F.tgt = null; F.x = 1.55; F.z = -.15; F.face = [0, .9]; F.yaw = F.want = pdYaw(-1.55, 1.05);   // (the moon gate left him a spot to walk to)
    const fog = M.root.fog, f0 = fog ? [fog.near, fog.far] : null;
    const f = $('pdFlash'); f.style.transition = 'none'; f.classList.add('on'); fd.classList.remove('on'); await wait(.05);
    await pdScene('c4-arm', async () => {
      if (fog) { fog.near = .5; fog.far = 6; }
      pdShot([6, 52, 40], [0, 0, 0], [2, 12, 13], [0, .6, 0], RM ? 0 : 7);
      f.style.transition = 'opacity 2.4s'; f.classList.remove('on'); AU.voice(220, 4, 'triangle', .03, 440);
      for (let i = 1; i <= 40; i++) { if (fog) { const k = RM ? 1 : i / 40; fog.near = .5 + (f0[0] - .5) * k * k; fog.far = 6 + (f0[1] - 6) * k * k; } await wait(RM ? 0 : .17); }
      if (fog) { fog.near = f0[0]; fog.far = f0[1]; }
      caption('Mandalink world', '');
      // and they come down into it: Leo and Vox drop the last few metres onto the hub, in shot the whole time
      F.e.o.visible = true; const L = pdLeoBody(true, 0, .9, pdYaw(1.55, -1.05)), ly = L.o.position.y;
      pdShot([2, 12, 13], [0, .6, 0], [2.4, 2.2, 4.4], [.5, 1, .2], 4);
      if (RM) { L.o.position.y = ly; F.jy = 0; }
      else { for (let i = 0; i <= 24; i++) { const k = 1 - i / 24, h = 7 * k * k; L.o.position.y = ly + h; F.jy = h; L.arms.forEach(a => a.a.rotation.z = 2.6 * k); await wait(.05); }
        F.jy = 0; L.o.position.y = ly; pdPuff(0, .1, .9); pdPuff(1.55, .1, -.15); AU.sfx('hit', .5); L.arms.forEach(a => a.a.rotation.z = .1); }
      await wait(RM ? .6 : 2.8); f.style.transition = '';
      // something else came through behind them
      const arm = pdArmDrop(M.root);
      pdShot([.6, 1.5, 2.8], [.4, 2.4, -1], [.6, 1.4, 2.8], [.5, .3, .5], 2.2);
      const tA = performance.now(); await until(() => arm.rest || SKIP.on || performance.now() - tA > 6000);
      pdShot([1.2, 1.3, 1.6], [.5, .15, .45]);
      await say('leo', 'That came through after us.');
      await say('vox', 'The gate shut on him. That’s all of him that made it');
      await say('leo', 'They’ll want it back.');
      await say('leo', 'I can move again.');
      await say('vox', 'The Stamp wore off on the way through. This is Mandalink world');
      pdShot([2.6, 1.5, 2.2], [.7, 1.1, .3]);
      await say('leo', 'Then let’s go back before they follow us.');
    });
    pdLeoBody(false);
    if (PD.run !== run) return;
    pdFree(0, .9, Math.PI); PD.task = 'portal'; G.obj = 'Try the portal home';
    toast(IN.touch ? 'Drag on the left to walk. Walk off an edge towards a stone to hop across.' : 'WASD to walk. Walk off an edge towards a stone to hop across.', 4.5);
    await pdGate(() => PD.task === 'doors', () => { PD.task = 'doors'; });
    PD.free = false; G.obj = '';
    await pdScene('c4-wukong', async () => {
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
    await pdGate(() => !W.tgt && Math.hypot(PD.x - W.x, PD.z - W.z) < 1.9, () => { W.tgt = null; PD.x = W.x + 1; PD.z = W.z; });
    PD.free = false; G.obj = '';
    await pdScene('c4-tag', async () => {
      // from the side, so both of them are in the shot
      const mx = (PD.x + W.x) / 2, mz = (PD.z + W.z) / 2, dx = W.x - PD.x, dz = W.z - PD.z, dl = Math.hypot(dx, dz) || 1;
      pdShot([mx - dz / dl * 2.6, 1.7 + PD.gy, mz + dx / dl * 2.6], [mx, 1.0 + PD.gy, mz]);
      F.tgt = null; F.x = PD.x + dz / dl * 1.1 - dx / dl * .5; F.z = PD.z - dx / dl * 1.1 - dz / dl * .5;
      await wsay('哈哈！你好快！', 'Hāhā! Nǐ hǎo kuài!', 'Haha! You’re fast!');
      await say('vox', 'This is Leo. He’s my guest');
    });
    if (PD.run !== run) return;
    checkpoint(1); cp = 1;
  }
  if (cp < 2) {
    // seams open in the sky over the hub; Wukong decides the Registry is the most boring thing he's ever seen
    const ix = Math.cos(-Math.PI / 2 + 2 * Math.PI / 3) * 11.5, iz = Math.sin(-Math.PI / 2 + 2 * Math.PI / 3) * 11.5;
    W.x = 2.2; W.z = -2.4; W.lift = 0; F.x = -.4; F.z = -.2; F.tgt = null;
    PD.x = .9; PD.z = 1.0; PD.yaw = Math.atan2(-(5 - .9), -(-3 - 1)); fd.classList.remove('on');
    if (!PD.ml.seen1 || PD.rp) await pdScene('c4-review', async () => {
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
    pdBark('Get his attention on the 木 island, then lead him back to Wukong. Don’t let him get a hand on you', 5.5);
    await pdGate(() => { if (!a.chase && (Math.hypot(PD.x - a.x, PD.z - a.z) < 6.5)) { a.chase = true; bark('agent', 'Please remain where you are.', 2.5); } return a.chase && Math.hypot(a.x - W.x, a.z - W.z) < 3.2; }, () => { a.chase = true; a.x = W.x + 1.5; a.z = W.z; });
    // 定身法: Wukong's own Stamp, turned back on the Registry; then the staff knocks the seam shut
    PD.free = false; G.obj = ''; a.chase = false; a.frz = 1; AU.sfx('stamp'); pdFlash();
    await pdScene('c4-freeze', async () => {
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
    await pdScene('c4-eyes', async () => {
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
  // seven crates for three marks, three rows each at most: every one is a choice, and the clock is running
  PD.task = 'build'; for (const k of M.marks) k.g.visible = true;
  M.stock = 7; M.build0 = M.buildT = { story: 120, normal: 95, brutal: 75 }[pdDiffK()]; M.buildEnd = false; M.nearT = 0; M.tick = 0; pdPileSet(M.stock);
  pdFree(PD.x, PD.z, PD.yaw);
  pdWkGo(10, 4, 4.5); W.face = null;
  pdBark('Seven crates. Three marks. Not enough for all of them, so pick', 4);
  toast(IN.touch ? 'Action by the pile to drag a crate, Action at a gold mark to set it down. Each crate is one row.' : 'E by the pile drags a crate; E at a gold mark sets it down. Each crate is one row.', 5);
  await pdGate(() => M.buildEnd, () => { M.stock = 0; [[0, 3], [1, 2], [2, 2]].forEach(([i, n]) => { for (let r = 0; r < n; r++) pdBarRow(M.marks[i]); M.marks[i].done = true; }); M.buildEnd = true; pdPileSet(0); });
  if (PD.drag) { PD.drag = null; M.dragC.visible = false; }
  for (const k of M.marks) k.g.visible = false; M.seams.forEach(sm => { sm.to = 0; });
  // what's built goes to the siege: the thinnest barricade is where they come through first
  const rows = M.marks.map(k => k.rows || 0); pdSaveSet({ bars: rows });
  const weak = rows.indexOf(Math.min(...rows));
  pdBark(rows[weak] === 0 ? 'One mark has nothing on it. They’ll find that' : rows.every(r => r === rows[0]) ? 'Even all round. Nowhere obvious for them' : 'The thin one’s the worry', 4);
  // the lookout, past the road: Wukong's staff grows into a bridge
  PD.task = 'staff'; G.obj = 'Meet Wukong where the road looks out to the far island';
  pdWkGo(PD_STAFF.ax - Math.cos(PD_FAR.a) * .2 + Math.sin(PD_FAR.a) * 1.1, PD_STAFF.az - Math.sin(PD_FAR.a) * .2 - Math.cos(PD_FAR.a) * 1.1, 6);
  pdBark('From that little island past the road you could see every seam', 4.5);
  await pdGate(() => PD.task === 'staffing', () => { PD.task = 'staffing'; PD.x = PD_STAFF.ax; PD.z = PD_STAFF.az; });
  PD.free = false; G.obj = '';
  await pdScene('c4-staff', async () => {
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
  await pdGate(() => PD.task === 'lookingout', () => { PD.task = 'lookingout'; PD.x = PD_FAR.x; PD.z = PD_FAR.z; });
  PD.free = false; G.obj = '';
  pdLookout(); F.x = PD_FAR.x + Math.sin(PD_FAR.a) * 1; F.z = PD_FAR.z - Math.cos(PD_FAR.a) * 1; F.tgt = null; pdRufAct('grab', 1.4);
  await pdScene('c4-lookout', async () => {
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
    await say('vox', 'They’ll have to get through all of it');
  });
  if (PD.run !== run) return;
  pdSaveSet({ ch: 4, cp: 0, ch4: true });
  fd.classList.add('on'); await wait(.6);
  if (PD.run === run) startChapter(4, 0, 'pd');
}

/* ---------- Chapter 5: The Siege ---------- */
/* The last chapter. Dusk to night on Mandalink world: Leo with the rifle Wukong copies from his pistol, Wukong's powers on cooldowns, Vox with blocks, ammo and patch kits, and the Registry's agents; then Assessor
   Vance in the Assessor frame, and the fist fight. Ids and file names stay neutral (the downloads are linked from
   the site): fx_red, down, gone. */
const PD_DIFF = {
  story: { name: 'Story', n: .55, stamp: 1.9, kits: 9, dmg: .4, bolt: 1.7, vs: .75, tele: .8, hp: 160 },
  normal: { name: 'Normal', n: .75, stamp: 1.4, kits: 6, dmg: .7, bolt: 1.25, vs: .9, tele: .62, hp: 130 },
  brutal: { name: 'Brutal', n: 1.1, stamp: 1, kits: 3, dmg: 1.1, bolt: .9, vs: 1.1, tele: .5, hp: 120 }
};
function pdDiffK() { const k = store.get('pd-diff', 'normal'); return PD_DIFF[k] ? k : 'normal'; }
function pdDiff() { return PD_DIFF[pdDiffK()]; }
// Leo's gun: the rifle Wukong copies (七十二变) from the pistol Leo kept from Dubai
const PD_GUN = {
  // one gun: the rifle Wukong copies. Steady, generous, and harder-hitting up close (close: the multiplier at point blank,
  // falling to 1 by 9 m)
  rifle: { name: 'Rifle', cap: 40, max: 400, cd: .1, dmg: 26, close: 1.5, pel: 1, spr: .026, ads: .005, rl: 1.5, kick: .011, auto: true, kb: 0, range: 90 }
};
const PD_GUNS = ['rifle'];
// Wukong's powers, each on its own cooldown (keys 1 to 5, or the ring on a phone)
const PD_PW = [
  { k: 'frz', name: 'Freeze', zh: '定', cd: 16 },
  { k: 'staff', name: 'Staff', zh: '棒', cd: 11 },
  { k: 'eyes', name: 'Eyes', zh: '眼', cd: 20 },
  { k: 'decoy', name: 'Decoy', zh: '变', cd: 22 },
  { k: 'clones', name: 'Clones', zh: '分', cd: 30 }
];
// the kinds of agent: regular agents, Sealers (they Seal the stepping stones), shield agents and runners
// Brutes (big, slow; a telegraphed slam that shakes the ground and smashes barricades, then a long recovery when they're
// open) and marksmen (they keep their distance and aim a red line at Leo for over a second before a fast, hard shot)
// need other answers than the rest: roll out of the ring and punish the recovery; break the line or hide behind blocks.
const PD_KIND = { reg: { hp: 60, spd: 2.0, h: 1.84 }, sealer: { hp: 55, spd: 1.8, h: 1.84 }, shield: { hp: 95, spd: 1.5, h: 1.88 }, runner: { hp: 36, spd: 4.1, h: 1.76 },
  brute: { hp: 120, spd: 1.35, h: 2.14 }, marksman: { hp: 42, spd: 1.9, h: 1.84 } };
// the stepping stones (the ones a Sealer can Seal)
const PD_STONES = PD_MLP.filter(p => p.r === .55);
const pdPolar = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];

/* the HUD, the phone buttons and the input */
function pdSgUI() {
  if ($('sgHud')) return;
  const st = document.createElement('style');
  st.textContent = `
#sgHud{position:fixed;inset:0;pointer-events:none;z-index:7;font-family:Barlow,sans-serif;color:#fff}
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
#sgTb{position:fixed;inset:0;pointer-events:none;z-index:7}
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
body.sgboss #toast{top:calc(110px + var(--st,0px))}body.touch.sgboss #toast{top:calc(156px + var(--st,0px))}
@media (max-width:640px) and (orientation:portrait){body.sgboss #toast{top:calc(178px + var(--st,0px))}}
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
  // the phone's buttons: Fire, Aim, Reload, Shove, Roll, Slide and Use (cover is just walking into the blocks)
  const tb = document.createElement('div'); tb.id = 'sgTb'; tb.className = 'hide';
  const B = [['fire', 'Fire', 78, 14, 18], ['aim', 'Aim', 58, 100, 20], ['shove', 'Shove', 54, 164, 22], ['reload', 'Reload', 56, 20, 104], ['roll', 'Dodge', 54, 84, 92], ['slide', 'Slide', 48, 22, 168], ['use', 'Use', 48, 78, 156], ['hol', 'Holster', 48, 134, 214]];
  tb.innerHTML = B.map(([k, l, s, r, b]) => `<button data-sg="${k}" class="${k === 'fire' ? 'fire' : ''}" style="width:${s}px;height:${s}px;right:calc(${r}px + var(--sr,0px));bottom:calc(${b}px + var(--sb,0px))"><span>${l}</span></button>`).join('');
  document.body.appendChild(tb);
  const S = PD.sg, LK = new Map();
  tb.querySelectorAll('button').forEach(b => {
    const k = b.dataset.sg;
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); AU.init(); goTouch(e); b.classList.add('on');
      if (k === 'fire') { S.tin.fire = true; try { b.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } LK.set(e.pointerId, [e.clientX, e.clientY]); }
      else if (k === 'aim') S.tin.aimT = true;
      else if (k === 'reload') S.tin.reload = true;
      else if (k === 'shove') S.tin.shove = true;
      else if (k === 'roll') S.tin.roll = true;
      else if (k === 'slide') S.tin.slide = true;
      else if (k === 'use') S.tin.use = true;
      else if (k === 'hol') S.tin.hol = true;
    });
    // dragging on Fire also turns, as on the game's own Fire button
    b.addEventListener('pointermove', e => { const p = LK.get(e.pointerId); if (!p) return; const kk = .0058 * SET.sens; lookAX += (e.clientX - p[0]) * kk; lookAY += (e.clientY - p[1]) * kk * (SET.invert ? -1 : 1); LK.set(e.pointerId, [e.clientX, e.clientY]); });
    const up = e => { b.classList.remove('on'); LK.delete(e.pointerId); if (k === 'fire') S.tin.fire = false; };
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
  d.reload = IN.reload || t.reload; d.shove = IN.view || t.shove; d.roll = IN.dodge || t.roll;
  const sn = IN.sneak; d.slide = (sn && !S.snPrev) || t.slide; if (sn) IN.sneak = false; S.snPrev = false;
  d.pw = [0, 1, 2, 3, 4].map(i => edge('Digit' + (i + 1)) || t.pw[i]);
  d.use = t.use; d.hol = IN.hol || t.hol;
  Object.assign(t, { aimT: false, reload: false, shove: false, roll: false, slide: false, use: false, hol: false, pw: [0, 0, 0, 0, 0] });
  return d;
}

/* the state of a fight, set up once per visit to Mandalink world and reset at every checkpoint */
function pdSgInit() {
  const M = PD.ml, T = R3.T3, root = M.root;
  if (PD.sg && PD.sg.root === root) return PD.sg;
  const S0 = [...root.children], S = PD.sg = { root, ruinC: S0, on: false, mode: 'gun', tin: { pw: [0, 0, 0, 0, 0] }, kprev: {}, ag: [], bolts: [], tr: [], sh: [], pk: [], bl: [], obs: [], br: [], walls: [], sealed: [], q: [], cl: [] };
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
// what's sunk can't be walked on: the platforms pdSgDecay has sent under (centre over 27 m out from level 1, over 14.5 m
// from level 2; the ring road never goes), and Vox's island with its stepping stones once it goes under (S.voxSunk)
function pdPlatSunk(p) {
  const S = PD.sg; if (!S || !S.on) return false;
  if (p.deg === 30 && S.voxSunk) return true;
  if (p.deg != null && (p.deg === S.vfGone || (p.deg === S.vfTorn && p.r < 1))) return true;
  const lv = S.decay || 0; if (!lv || p.hole) return false;
  const r = p.ax !== undefined ? Math.hypot((p.ax + p.bx) / 2, (p.az + p.bz) / 2) : Math.hypot(p.x, p.z);
  return r > 27 || (lv >= 2 && r >= 14.5);
}
function pdOkBase(x, z) {
  if (PD_MLP.some(p => pdOnPlat(x, z, p) && !pdPlatSunk(p)) || (pdOnPlat(x, z, PD_FAR) && !pdPlatSunk(PD_FAR))) return true;
  if (PD.ml && PD.ml.staffK > .99 && pdOnPlat(x, z, PD_STAFF)) return true;
  const S = PD.sg; return !!(S && (S.br.some(b => pdOnPlat(x, z, b)) || pdVfGround(x, z)));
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
// after something sinks: a new graph over what's left, every agent re-routes, and any agent left on sunk ground is gone
function pdSgRenav() {
  const S = PD.sg; if (!S) return; pdSgNav();
  for (const a of S.ag || []) { a.wp = null; a.wpT = 0; if (a.on && ![...Array(9).keys()].some(k => k === 8 ? pdOkBase(a.x, a.z) : pdOkBase(a.x + Math.cos(k * .785) * 1.5, a.z + Math.sin(k * .785) * 1.5))) pdAgOff(a); }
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
  if (S.vf && S.vf.anc) for (const a of S.vf.anc) if (a.on && Math.hypot(x - a.x, z - a.z) < .4) return true;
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
  // the rifle Wukong copied: red, with gold bands, like his staff
  let g;
  g = G.rifle = new T.Group(); box(.05, .07, .32, red, 0, 0, -.05, g); cyl(.016, .36, steel, 0, .015, -.38, g); box(.035, .12, .06, dark, 0, -.09, -.08, g).rotation.x = .15; box(.045, .07, .2, red, 0, -.02, .2, g);
  cyl(.022, .16, dark, 0, .07, -.06, g); box(.01, .03, .03, gold, 0, .045, -.13, g); for (const z of [-.24, .08]) box(.056, .074, .02, gold, 0, 0, z, g); hand(g, 0, -.08, .05); hand(g, -.01, -.06, -.24);
  g.userData.mz = new T.Vector3(0, .015, -.57);
  for (const k in G) { G[k].visible = false; vs.add(G[k]); }
  const fl = new T.Mesh(new T.PlaneGeometry(.16, .16), new T.MeshBasicMaterial({ color: 0xFFD27A, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); vs.add(fl);
  S.vm = { G, fl, kick: 0, rot: 0, sw: 0, dip: 0, bob: 0 };
}

/* starting a fight (or a checkpoint of one) */
function pdSgReset(o) {
  document.body.classList.remove('sgboss');
  const S = PD.sg, D = pdDiff();
  for (const a of S.ag) pdAgOff(a);
  for (const b of S.bolts) { b.on = false; b.m.visible = false; } for (const t of S.tr) t.m.visible = false; for (const s of S.sh) s.m.visible = false;
  for (const b of S.bl) { b.on = false; b.m.visible = false; } for (const p of S.pk) { p.on = false; p.m.visible = false; }
  for (const g of S.sealM) g.visible = false; for (const g of S.eyeM) g.visible = false;
  for (const w of S.walls) { w.on = false; w.m.visible = false; } for (const s of S.seam) { s.to = 0; s.k = 0; pdSeamStep(s, 0); }
  S.br = []; S.sealed = []; S.q = []; S.stf.visible = false; S.brT = 0;
  for (const c of S.cl) { S.root.remove(c.o); } S.cl = [];
  Object.assign(S, {
    on: true, mode: 'gun', hpMax: D.hp, hp: D.hp, kits: D.kits, kitCd: 4, ammoCd: 3, gun: 0, have: ['rifle'], cd: 0, rl: 0, swapT: 0, ads: 0, adsT: false, kick: 0, bloom: 0,
    mv: null, rollCd: 0, shoveCd: 0, hurtT: 0, stampImm: 0, frzT: 0, eyesT: 0, decoy: null, down: 0, spawned: 0, eye: 1.6, sprint: false, limp: 0, last: [],
    pw: PD_PW.map(() => ({ cd: 0 })), pwN: 1, wkT: 2, wk: { mode: 'follow', a: null }, vox: { t: 3, duck: 0, job: null }, sweep: null, boss: null, fist: null, firePrev: false, hitT: 0, cap: IN.touch ? 8 : 11,
    noVox: false, noWk: false, waveOn: false, pwOnly: null, leoStaff: false, stfT: 0, staffHits: 0, slTold: 0, pulseTold: 0, sealTold: 0
  }, o || {});
  for (const k of ['vgWall', 'vgRing', 'vgRingW']) if (S[k]) S[k].visible = false;
  for (const q of S.sinks || []) q.g.visible = false; S.sinks = [];
  S.vf = null; S.vfTorn = S.vfGone = null; S.vfSt = null; pdIslReset(); if (S.vfG) { S.vfG.traverse(o => { if (o !== S.vfG && o.parent === S.vfG) o.visible = false; }); S.vfM.seam.to = S.vfM.seam.k = 0; S.vfM.seam.l.intensity = 0; }
  S.vfTold1 = S.vfTold2 = S.vfTold3 = S.vfTold4 = S.vfTold5 = S.vfTold6 = S.vfTold7 = 0;
  S.g = { rifle: { mag: 40, res: 240 } }; S.topT = 0;
  PD.stampT = 0; PD.hop = null; S.firePrev = true;
  pdSgShow(true);
}
function pdSgShow(on) {
  const S = PD.sg; if (!$('sgHud')) return;
  $('sgHud').classList.toggle('hide', !on); $('sgTb').classList.toggle('hide', !on); document.body.classList.toggle('sg', !!on);
  if (!on) { S.on = false; document.body.classList.remove('sgboss'); $('sgLow').style.opacity = 0; S.vm.G.rifle.visible = false; }
}
function pdAgOff(a) { a.on = false; a.e.o.visible = false; a.shield.visible = false; a.disc.visible = false; a.beam.visible = false; a.ring.visible = false; }
const pdLeoP = () => [PD.x, (PD.gy || 0) + Math.min(1.35, (PD.sg && PD.sg.eye || 1.6) - .25), PD.z];
// an agent steps out of a seam
function pdSgSpawn(kind, x, z) {
  const S = PD.sg, K = PD_KIND[kind];
  const a = S.ag.find(a => !a.on && (kind === 'runner') === a.runner) || S.ag.find(a => !a.on); if (!a) return null;
  const s = S.seam[S.seamI++ % S.seam.length], ry = Math.atan2(PD.x - x, PD.z - z) + Math.PI / 2;
  s.m.position.set(x, 1.15 + pdMlGround(x, z), z); s.m.rotation.y = ry; s.l.position.set(x, 1.6, z); s.to = 1; s.close = 2.6;
  Object.assign(a, { on: true, kind, hp: K.hp * (kind === 'shield' ? 1 : 1), x, z, gy: pdMlGround(x, z), yaw: pdYaw(PD.x - x, PD.z - z), st: 'in', t: 0, walk: 0, aim: 0, cd: 1 + Math.random() * 1.5, frz: 0, stag: 0, kv: [0, 0], vy: 0, slate: true, wp: null, wpT: 0, mel: 0, sealT: 0, seal: null, vault: 0, shUp: kind === 'shield', strafe: Math.random() < .5 ? 1 : -1, h: kind === 'runner' || a.runner ? 1.76 : K.h, slam: 0, rec: 0, slamAt: null });
  a.e.o.visible = true; a.e.o.scale.setScalar(.001); a.sl.visible = false; pdHelmKind(a.e, kind); a.shield.visible = kind === 'shield'; a.disc.visible = kind === 'sealer'; a.beam.material.color.setHex(kind === 'marksman' ? 0xff4a3a : 0xf4f8ff);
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
  S.hp -= d * pdDiff().dmg; S.hurtT = .3; AU.sfx('hurt'); haptic(40);
  const el = $('sgHurt'); el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 120);
  if (S.hp <= 0) { S.hp = 0; PD.free = false; pdSgShow(false); G.fail('pddown'); }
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
  if (S.mode === 'gun' && inp.hol) { S.hol = !S.hol; S.rl = 0; S.ads = 0; AU.sfx('swap'); }
  if (S.hol && !busy && inp.fireE) { S.hol = false; S.drawHold = true; AU.sfx('swap'); }
  // the press that drew it doesn't fire, even held (the rifle is automatic): it fires from the next press
  if (S.drawHold) { if (!inp.fire) S.drawHold = false; else inp.fire = inp.fireE = false; }
  pdSgNightStep(dt); pdSgWallStep(dt);
  if (!busy && inp.use) { const pr = pdPrompt(); if (pr) pr.fn(); }
  if (!busy) {
    if (S.mode === 'gun' && !S.hol) pdSgGunStep(dt, inp);
    pdSgMove(dt, inp);
    if (S.mode === 'gun') pdSgPowers(dt, inp);
    pdSgQueue(dt);
  }
  pdSgAgents(dt, busy);
  if (S.mode === 'gun') { pdSgWukong(dt, busy); pdSgVox(dt, busy); }
  if (S.boss) (S.boss.vf ? pdVfStep : pdVgStep)(dt, busy);
  pdSgHz(dt, busy);
  pdSgFx(dt);
  pdSgVMStep(dt);
  const W = PD.ml.wk; if (W.ko) { const kz = W.koZ == null ? 1.45 : W.koZ; W.o.position.y = pdMlGround(W.x, W.z) + .14 + (1.45 - kz) * .3; W.o.position.x = W.x; W.o.position.z = W.z; W.o.rotation.set(0, W.o.rotation.y, kz); W.fly = 0; }
}
// Leo on his feet: walking, sprinting, a slide, a roll, vaulting a barricade, and the hops between stones
function pdSgMove(dt, inp) {
  const S = PD.sg;
  PD.yaw -= IN.lookX; PD.pitch = clamp(PD.pitch - IN.lookY, -1.3, 1.3);
  S.rollCd -= dt; S.shoveCd -= dt;
  if (PD.stampT > 0) { S.eye += (1.5 - S.eye) * Math.min(1, dt * 8); PD.eye = S.eye; S.mv = null; return; }
  if (PD.hop) { PD.eye = S.eye; return; }
  const ca = Math.cos(PD.yaw), sa = Math.sin(PD.yaw);
  let f = -IN.my, s = IN.mx; const m = Math.hypot(f, s), D = pdDiff();
  const lim = S.hp / S.hpMax < .3 || !!S.drag; S.limp = lim ? 1 : 0;
  // what Leo does with Space: a roll if he's moving, a little jump if he isn't (both get him through a Stamp wave)
  if (inp.roll && !S.mv && S.rollCd <= 0 && S.mode === 'gun') {
    if (m > .1) { const dx = (-sa * f + ca * s) / m, dz = (-ca * f - sa * s) / m; S.mv = { k: 'roll', t: 0, d: .5, dx, dz, sp: 7.2 }; S.rollCd = .75; AU.sfx('whoosh', .5); }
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
    S.sprint = IN.sprint && !inp.aim && f > .2;
    if (S.drag) S.sprint = false;
    const base = (S.sprint ? 5.2 : inp.aim ? 1.9 : 3.1) * (S.drag ? S.drag.k : 1), sp = base * (lim ? .68 : 1) * (IN.point ? clamp(m * 1.3, .4, 1) : 1) / Math.max(1, m);
    vx = (-sa * f + ca * s) * sp; vz = (-ca * f - sa * s) * sp;
    if ((PD.stepT -= dt) <= 0) { PD.stepT = (S.sprint ? .3 : .44) * (lim ? 1.25 : 1); AU.sfx('step', .7); }
  } else S.sprint = false;
  if (S.mv && S.mv.k === 'vault') { S.eye += (eyeW - S.eye) * Math.min(1, dt * 12); PD.eye = S.eye; return; }
  if (vx || vz) {
    const nx = PD.x + vx * dt, nz = PD.z + vz * dt;
    const bar = S.obs.find(b => b.hp > 0 && pdSegD(nx, nz, b) < .42);
    if (bar) {
      // running into a barricade vaults it, if there's ground on the other side; walking into it is taking cover, and
      // he slides along it
      const n = pdSegN(bar, PD.x, PD.z), x1 = PD.x - n[0] * 1.15, z1 = PD.z - n[1] * 1.15;
      if (S.sprint && pdOkMl(x1, z1) && (vx * -n[0] + vz * -n[1]) > 1 && (!S.mv || S.mv.k !== 'roll')) { S.mv = { k: 'vault', t: 0, d: .5, x0: PD.x, z0: PD.z, x1, z1 }; AU.sfx('whoosh', .4); }
      else {
        const L = Math.hypot(bar.bx - bar.ax, bar.bz - bar.az) || 1, tx = (bar.bx - bar.ax) / L, tz = (bar.bz - bar.az) / L, d = (vx * tx + vz * tz) * dt, sx = PD.x + tx * d, sz = PD.z + tz * d;
        if (!S.obs.some(b => b.hp > 0 && pdSegD(sx, sz, b) < .42) && pdOk(sx, sz)) { PD.x = sx; PD.z = sz; }
      }
    } else if (pdOk(nx, nz)) { PD.x = nx; PD.z = nz; }
    else if (!S.mv && pdHop(vx * dt, vz * dt)) { /* hopping to the next stone */ }
    else if (pdOk(nx, PD.z)) PD.x = nx; else if (pdOk(PD.x, nz)) PD.z = nz;
    else if (S.mv && S.mv.k !== 'jump') S.mv = null;
  }
  // cover: standing by a barricade he keeps down behind it, and comes up to aim or fire (shots over the blocks only reach
  // him while he's up)
  const up = inp.aim || inp.fire || S.cd > -.35 || PD.stampT > 0;
  S.cover = !S.mv && !S.sprint && !S.drag && S.mode === 'gun' && S.obs.some(b => b.hp > 0 && pdSegD(PD.x, PD.z, b) < .95);
  if (S.cover && !up) eyeW = 1.02;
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
  // Vox keeps topping the reserve up a little at a time, so it never runs dry
  if ((S.topT += dt) > .5) { S.topT = 0; if (A.res + A.mag < 120) A.res++; }
  const aimOn = inp.aim && !S.sprint && !(S.mv && S.mv.k !== 'jump') && !stamped; S.ads += ((aimOn ? 1 : 0) - S.ads) * Math.min(1, dt * 12);
  if (S.rl > 0) { S.rl -= dt; if (S.rl <= 0) { const n = Math.min(W.cap - A.mag, A.res); A.mag += n; A.res -= n; AU.sfx('click', .6); } return; }
  if ((inp.reload || (A.mag === 0 && inp.fireE)) && A.mag < W.cap && A.res > 0 && !stamped) { S.rl = W.rl; AU.sfx('reload'); S.ads = 0; return; }
  const want = W.auto ? inp.fire : inp.fireE;
  if (want && S.cd <= 0 && !stamped && !(S.mv && (S.mv.k === 'roll' || S.mv.k === 'vault'))) {
    if (A.mag <= 0) { S.cd = .25; AU.sfx('click'); return; }
    S.sprint = false; A.mag--; if (!A.mag) S.dryT = G.time; S.cd = W.cd; pdSgFire(W); if (A.mag === 0 && A.res > 0) S.rl = W.rl + .15;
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
      for (const [part, hy, rr] of [['head', 1.66, .14], ['body', 1.3, .25], ['body', .95, .23], ['legs', .5, .2]]) {
        const t = pdRaySph(r, [a.x, y + hy * sc, a.z], rr); if (t > 0 && (!best || t < best.t)) best = { t, a, part };
      }
    }
    if (S.boss) { const h = pdVgRay(r); if (h && (!best || h.t < best.t)) best = h; }
    const len = best ? Math.min(best.t, W.range) : W.range * .6;
    if (p < 3) pdSgTracer(r, len);
    if (!best || best.t > W.range) continue;
    hitAny = true;
    const cl = 1 + ((W.close || 1) - 1) * Math.max(0, 1 - best.t / 9);
    if (best.boss) { pdVgHit(best, W.dmg * cl, r); continue; }
    const a = best.a;
    if (best.part === 'shield') { AU.sfx('ric', .5); pdSgShard(r.o[0] + r.d[0] * best.t, r.o[1] + r.d[1] * best.t, r.o[2] + r.d[2] * best.t, 2, 0xb8913a); if (W.kb) { a.kv[0] += r.d[0] * W.kb / W.pel; a.kv[1] += r.d[2] * W.kb / W.pel; a.stag = Math.max(a.stag, .5); } continue; }
    const dmg = W.dmg * cl * (best.part === 'head' ? 1.4 : 1) * (a.frz > 0 ? 1.5 : 1);
    a.hp -= dmg; a.flash = .12;
    if (W.kb) { a.kv[0] += r.d[0] * W.kb / W.pel; a.kv[1] += r.d[2] * W.kb / W.pel; a.stag = Math.max(a.stag, .45); }
    if (a.hp <= 0) pdAgDown(a, r.d);
  }
  if (hitAny) { AU.sfx('hitm', .5); S.hitT = .12; }
}
function pdAgDown(a, dir) {
  const S = PD.sg; if (a.st === 'down' || a.st === 'fall') return;
  a.st = 'down'; a.t = 0; a.beam.visible = false; a.ring.visible = false; S.down++; AU.sfx('hit', .7);
  if (dir) { a.kv[0] += dir[0] * 2; a.kv[1] += dir[2] * 2; }
  if (a.seal) pdSgUnseal(a.seal);
  pdKeepDrop(a);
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
  if ((S.noWk && S.pwOnly == null) || PD.stampT > 0) return;
  inp.pw.forEach((on, i) => { if (on && (S.pwOnly == null ? i < S.pwN : i === S.pwOnly) && S.pw[i].cd <= 0) { if (pdSgPower(i)) S.pw[i].cd = PD_PW[i].cd * (pdDiffK() === 'brutal' ? 1.2 : 1); else AU.sfx('buzz', .4); } });
}
function pdSgPower(i) {
  const S = PD.sg, M = PD.ml, W = M.wk, fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw), wsay = (zh, py) => bark('wukong', zh + ' <i>' + py + '</i>', 2.2);
  if (i === 0) {
    // 定身法: every agent in front of Leo, out to 11 m, held still for a while; Vance too, until he isn't
    if (S.boss && S.boss.immune) { wsay('定！', 'Dìng!'); return true; }
    let n = 0;
    for (const a of pdSgLive()) { const dx = a.x - PD.x, dz = a.z - PD.z, d = Math.hypot(dx, dz); if (d < 11 && (dx * fx + dz * fz) / (d || 1) > .55) { a.frz = pdDiffK() === 'brutal' ? 4 : 5; a.aim = 0; a.beam.visible = false; n++; } }
    if (S.boss && !S.boss.out) { const B = S.boss, d = Math.hypot(B.x - PD.x, B.z - PD.z); if (d < 13) { B.frz = 2.2; n++; } }
    wsay('定！', 'Dìng!'); AU.sfx('stamp', .6); pdFlash(); if (!n) toast('Nobody in front of you to freeze', 1.6); return true;
  }
  if (i === 1 && S.vf && S.vf.ph === 3 && S.boss && S.boss.shield) return pdVfStaff();
  if (i === 1 && S.leoStaff) return pdVgStaff();
  if (i === 1) {
    // a Sealed gap near Leo: the staff bridges it; otherwise it sweeps the lane in front of him
    const gap = S.vf ? null : pdSgGapNear();   // not in Vance's fight: the islands it cuts off are meant to stay cut off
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
    const bk = a.kind === 'brute' ? .35 : 1, kv = Math.hypot(a.kv[0], a.kv[1]) * bk;
    if (a.kind === 'brute' && a.stag > .35) a.stag = .35;
    if (kv > .05 && a.st !== 'fall') {
      const nx = a.x + a.kv[0] * dt * bk, nz = a.z + a.kv[1] * dt * bk;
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
    // a brute's slam: both fists raised over his head through the tell, then down; slumped while he recovers
    if (a.kind === 'brute' && !fz && (a.slam > 0 || a.rec > 0)) { const up = a.slam > 0 ? 2.95 : .25; e.arms[0].a.rotation.z = e.arms[1].a.rotation.z = up; e.o.rotation.z = a.rec > 0 && !RM ? -.22 : 0; }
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
    if (b.p[1] - pdMlGround(b.p[0], b.p[2]) < 1.2 && S.obs.some(o => o.hp > 0 && pdSegX(px, pz, b.p[0], b.p[2], o))) hit = true;
    else if (S.decoy && Math.hypot(b.p[0] - S.decoy.x, b.p[2] - S.decoy.z) < .55 && Math.abs(b.p[1] - 1.1) < .9) { hit = true; S.decoy.hp--; }
    else if (Math.hypot(b.p[0] - L[0], b.p[2] - L[2]) < .5 && Math.abs(b.p[1] - L[1]) < .8) { hit = true; if (!busy) { if (b.far) pdSgHurt(b.vg ? PD_VG.bolt : b.mk ? 14 : 9); else { pdSgHurt(5); pdSgStamp(b.dur || 1.5); } } }
    if (hit || b.t <= 0) { b.on = false; b.m.visible = false; if (hit) pdSgShard(b.p[0], b.p[1], b.p[2], 3, 0xf4f8ff); }
  }
}
function pdBeam(m, p, q) {
  const T = R3.T3, dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz) || .01;
  m.position.set(p[0] + dx / 2, p[1] + dy / 2, p[2] + dz / 2); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx / L, dy / L, dz / L));
}
function pdSgBolt(from, to, o) {
  const S = PD.sg, b = S.bolts.find(b => !b.on); if (!b) return; const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], L = Math.hypot(dx, dy, dz) || 1, sp = (o && o.sp) || 15;
  Object.assign(b, { on: true, p: from.slice(), v: [dx / L * sp, dy / L * sp, dz / L * sp], t: 3, far: !!(o && o.far), mk: !!(o && o.mk), vg: !!(o && o.vg), dur: o && o.dur }); b.m.visible = true; b.m.scale.setScalar(o && o.big ? 2.2 : 1); b.m.position.set(from[0], from[1], from[2]); AU.sfx('whoosh', .25);
}
// what an agent does next: walk towards Leo (or the decoy), keep his distance, Stamp, strike, or Seal a stepping stone
function pdAgThink(a, dt, D, stamped) {
  const S = PD.sg, K = PD_KIND[a.kind];
  let tx = PD.x, tz = PD.z, decoy = false;
  if (S.decoy && Math.hypot(S.decoy.x - a.x, S.decoy.z - a.z) < 16 && Math.hypot(S.decoy.x - a.x, S.decoy.z - a.z) < Math.hypot(PD.x - a.x, PD.z - a.z) * 1.6) { tx = S.decoy.x; tz = S.decoy.z; decoy = true; }
  const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
  a.cd -= dt; a.sealT -= dt; a.wpT -= dt;
  const want = a.far ? 0 : a.kind === 'brute' ? 1.5 : a.kind === 'marksman' ? 12.5 : stamped && !decoy ? 0 : a.kind === 'runner' ? 0 : a.kind === 'shield' ? 1.1 : a.kind === 'sealer' ? 7 : 4.6 + (a.strafe > 0 ? .8 : 0);
  let mv = false;
  if (a.kind === 'brute') { const r = pdBrute(a, dt, D, dx, dz, d); if (r !== null) return r; }
  // a melee strike up close
  if (a.mel > 0) { a.mel -= dt; if (a.mel <= 0) { if (decoy && d < 1.6) { S.decoy.hp -= 2; } else if (!decoy && d < 1.6) pdSgHurt(a.kind === 'shield' ? 14 : 11); a.cd = Math.max(a.cd, 1.2); } a.yaw = pdYaw(dx, dz); return false; }
  if (d < 1.25 && a.cd <= 0 && !a.far && a.kind !== 'brute') { a.mel = .38; AU.sfx('whoosh', .3); return false; }
  // Sealing a stone: his hand held out at it until it's Sealed
  if (a.sealing) {
    const s = a.sealing; a.aim += dt; a.btgt = [s.x, .2, s.z]; a.beam.visible = true; a.yaw = pdYaw(s.x - a.x, s.z - a.z);
    if (a.aim > 1.3) { a.aim = 0; a.beam.visible = false; pdSgSeal(s, a); a.sealing = null; a.sealT = 9; }
    return false;
  }
  if (a.kind === 'sealer' && S.sealOK && a.slate && a.sealT <= 0 && !a.seal) {
    const s = PD_STONES.find(s => !S.sealed.includes(s) && Math.hypot(s.x - PD.x, s.z - PD.z) < 9 && Math.hypot(s.x - a.x, s.z - a.z) < 11 && !PD.sg.ag.some(b => b.sealing === s));
    if (s) { a.sealing = s; a.aim = 0; return false; }
  }
  // a Stamp, thrown: his hand pointed at Leo (a line of light shows it), then the bolt
  const mk = a.kind === 'marksman', range = a.far ? 34 : mk ? 27 : 9, tw = mk ? D.tele + 1.15 : D.tele + .45;
  if (a.slate && a.kind !== 'runner' && a.kind !== 'shield' && a.kind !== 'brute' && d > 2 && d < range && a.cd <= 0 && (decoy || !stamped || mk)) {
    a.aim += dt; a.yaw = pdYaw(dx, dz); a.btgt = decoy ? [tx, 1.1, tz] : pdLeoP(); a.beam.visible = true; a.beam.material.opacity = (mk ? .35 : .25) + Math.min(1, a.aim / tw) * (mk ? .6 : .5);
    // a marksman's line is blocked by a barricade between them: he loses the shot and has to find another
    if (mk && S.obs.some(o => o.hp > 0 && pdSegX(a.x, a.z, PD.x, PD.z, o))) { a.aim = Math.max(0, a.aim - dt * 2); if (a.aim <= 0) { a.beam.visible = false; a.strafe *= -1; a.cd = .6; } }
    if (a.aim >= tw) { const p = pdWp(a.sl); a.beam.visible = false; a.aim = 0; a.cd = (a.far ? 2.4 : mk ? 3.6 : 3) * D.bolt + Math.random() * 1.6; pdSgBolt(p, a.btgt, { far: a.far || mk, mk, sp: mk ? 30 : a.far ? 19 : 15 }); if (mk) AU.voice(520, .12, 'square', .03, 300); }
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

// a brute: walk in, then the slam (its ring shows where and how big, and fills as it comes), then a long recovery.
// Returns null to walk on with the others' walking code.
function pdBrute(a, dt, D, dx, dz, d) {
  const S = PD.sg;
  if (a.slam > 0) {
    a.slam -= dt; a.yaw += angDiff(a.yaw, pdYaw(dx, dz)) * Math.min(1, dt * 1.2);
    if (a.slam <= 0) {
      const s = a.slamAt; AU.sfx('crash', .8); haptic(50); S.kick += RM ? 0 : .035; pdPuff(s.x, a.gy + .2, s.z); pdSgShard(s.x, a.gy + .3, s.z, 6, 0x6b6157);
      const ld = Math.hypot(PD.x - s.x, PD.z - s.z);
      if (ld < 2.3 && !(S.mv && (S.mv.k === 'roll' || S.mv.k === 'jump' || S.mv.k === 'vault'))) {
        pdSgHurt(20); const ux = (PD.x - s.x) / (ld || 1), uz = (PD.z - s.z) / (ld || 1);
        if (pdOkMl(PD.x + ux * 1.1, PD.z + uz * 1.1)) { PD.x += ux * 1.1; PD.z += uz * 1.1; }
      }
      for (const b of S.obs) if (b.hp > 0 && pdSegD(s.x, s.z, b) < 2.3) pdSgBarHit(b, 35);
      a.cd = 3 + Math.random(); a.rec = 1.5;
    }
    return false;
  }
  if (a.rec > 0) { a.rec -= dt; return false; }
  if (d < 3 && a.cd <= 0 && !a.far) {
    const tw = D.tele * 1.6 + .55, k = Math.min(1.4, d) / (d || 1);
    a.slam = tw; a.slamAt = { x: a.x + dx * k, z: a.z + dz * k }; pdSgTele(a.slamAt.x, a.slamAt.z, 2.3, tw, 0xff6a2a);
    AU.voice(70, .6, 'sawtooth', .05, 50); return false;
  }
  return null;
}
// warning rings on the ground: a red ring the size of what's coming, filling in until it lands
function pdSgTele(x, z, r, t, col) {
  const S = PD.sg, T = R3.T3; S.tele = S.tele || [];
  let w = S.tele.find(w => !w.on);
  if (!w) {
    if (S.tele.length >= 10) return null;
    const ring = new T.Mesh(new T.RingGeometry(.93, 1, 40), pdMat('MeshBasicMaterial', { color: 0xff4a3a, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
    const fill = new T.Mesh(new T.CircleGeometry(1, 40), pdMat('MeshBasicMaterial', { color: 0xff4a3a, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
    ring.rotation.x = fill.rotation.x = -Math.PI / 2; const g = new T.Group(); g.add(ring, fill); S.root.add(g); w = { g, ring, fill }; S.tele.push(w);
  }
  Object.assign(w, { on: true, x, z, r, t, t0: t }); w.ring.material.color.setHex(col || 0xff4a3a); w.fill.material.color.setHex(col || 0xff4a3a);
  w.g.visible = true; w.g.position.set(x, pdMlGround(x, z) + .05, z); w.g.scale.setScalar(r); w.fill.scale.setScalar(.01);
  return w;
}
// the island coming apart: rocks falling out of the torn sky (each with its ring first), and the far islands sinking
function pdSgRock(x, z) {
  const S = PD.sg, T = R3.T3; S.rocks = S.rocks || [];
  let k = S.rocks.find(k => !k.on);
  if (!k) { if (S.rocks.length >= 6) return; const m = new T.Mesh(new T.DodecahedronGeometry(.55, 0), pdMat('MeshStandardMaterial', { color: 0x5b534b, roughness: .95, emissive: 0x3a1206, emissiveIntensity: .6 })); m.visible = false; S.root.add(m); k = { m }; S.rocks.push(k); }
  const tw = 1.6; Object.assign(k, { on: true, x, z, t: 0, tw, land: false, tele: pdSgTele(x, z, 1.45, tw) }); k.m.visible = true; k.m.scale.setScalar(.8 + Math.random() * .5);
}
function pdSgHz(dt, busy) {
  const S = PD.sg;
  for (const w of S.tele || []) if (w.on) { w.t -= dt; const f = 1 - Math.max(0, w.t) / w.t0; w.fill.scale.setScalar(Math.max(.01, f)); w.ring.material.opacity = .55 + .4 * (RM ? 1 : Math.abs(Math.sin(G.time * 9))); if (w.t <= -.15) { w.on = false; w.g.visible = false; } }
  for (const k of S.rocks || []) if (k.on) {
    k.t += dt; const gy = pdMlGround(k.x, k.z);
    if (!k.land) {
      const f = clamp((k.t - (k.tw - .5)) / .5, 0, 1); k.m.position.set(k.x, gy + .4 + (1 - f) * 16, k.z); k.m.visible = f > 0; k.m.rotation.x += dt * 4;
      if (k.t >= k.tw) {
        k.land = true; AU.sfx('crash', .5); pdPuff(k.x, gy + .3, k.z); pdSgShard(k.x, gy + .4, k.z, 5, 0x5b534b); S.kick += RM ? 0 : .015;
        if (!busy && Math.hypot(PD.x - k.x, PD.z - k.z) < 1.45 && !(S.mv && (S.mv.k === 'roll' || S.mv.k === 'jump'))) pdSgHurt(16);
        for (const a of pdSgLive()) if (Math.hypot(a.x - k.x, a.z - k.z) < 1.45) { a.hp -= 40; a.stag = 1; if (a.hp <= 0) pdAgDown(a); }
      }
    } else { const f = clamp((k.t - k.tw - 1.2) / .6, 0, 1); k.m.position.y = gy + .4 - f * .9; if (f >= 1) { k.on = false; k.m.visible = false; } }
  }
  // the spawner: every few seconds a rock somewhere near Leo (never right on him: there's always time to step out)
  if (S.hzRate > 0 && !busy && S.mode === 'gun') {
    S.hzT = (S.hzT ?? S.hzRate) - dt;
    if (S.hzT <= 0) { S.hzT = S.hzRate * (.7 + Math.random() * .6); for (let i = 0; i < 8; i++) { const an = Math.random() * 6.283, r = 1.2 + Math.random() * 3.5, x = PD.x + Math.cos(an) * r, z = PD.z + Math.sin(an) * r; if (pdOkBase(x, z)) { pdSgRock(x, z); break; } } }
  }
  // the sinking: each piece eases down to where it's going, a little tilted
  for (const q of S.ruin || []) { const to = q.to || 0; if (Math.abs(q.k - to) > .001) { q.k += (to - q.k) * (RM ? 1 : Math.min(1, dt * (q.d || .6))); q.o.position.y = q.y0 - q.k * q.drop; q.o.rotation.x = q.rx0 + q.k * q.tx; q.o.rotation.z = q.rz0 + q.k * q.tz; } }
}
// how far gone the island is: 0 whole, 1 the far islands and the ring road sinking, 2 the six radical islands going too,
// 3 everything past the hub. Only what nobody walks on any more goes (the hub and its bridges always stay).
function pdSgDecay(lv, snap) {
  const S = PD.sg, T = R3.T3;
  if (!S.ruin) {
    S.ruin = []; const bb = new T.Box3(), c = new T.Vector3(), sz = new T.Vector3(); S.root.updateMatrixWorld(true);
    for (const o of S.ruinC || []) {
      if (!(o.isMesh || o.isGroup) || o.isInstancedMesh || o === PD.ml.wk.o || S.ag.some(a => a.e.o === o)) continue;
      bb.setFromObject(o); if (bb.isEmpty()) continue; bb.getCenter(c); bb.getSize(sz);
      const r = Math.hypot(c.x, c.z); if (r < 14.5 || Math.max(sz.x, sz.z) > 18 || sz.y > 30) continue;
      o.matrixAutoUpdate = true; S.ruin.push({ o, r, y0: o.position.y, rx0: o.rotation.x, rz0: o.rotation.z, k: 0, to: 0, drop: 0, tx: (Math.random() - .5) * .3, tz: (Math.random() - .5) * .3, d: .3 + Math.random() * .5 });
    }
  }
  pdSgBurnBuild();
  if ((S.decay || 0) !== lv && !snap && lv > (S.decay || 0)) { AU.sfx('crash', .45); S.kick += RM ? 0 : .02; }
  const chg = (S.decay || 0) !== lv; S.decay = lv;
  // the map gets smaller: rebuild the agents' graph without what went under, and send everyone on a fresh route
  if (chg || !S.nav) pdSgRenav();
  for (const q of S.ruin) {
    const far = q.r > 27, go = lv >= 3 || (lv >= 2) || (lv >= 1 && far);
    q.to = go ? 1 : 0; q.drop = far ? (lv >= 2 ? 6 : 3.5) : (lv >= 3 ? 3.5 : 1.6);
    if (snap) { q.k = q.to; q.o.position.y = q.y0 - q.k * q.drop; q.o.rotation.x = q.rx0 + q.k * q.tx; q.o.rotation.z = q.rz0 + q.k * q.tz; }
  }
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
    else { W.tgt = [B.x + Math.sin(G.time) * 1.2, B.z + Math.cos(G.time) * 1.2]; W.sp = 10; if (Math.hypot(W.x - B.x, W.z - B.z) < 1.8) { pdVgDmg(16); AU.sfx('hit'); pdPuff(W.x, 1.4, W.z); S.wk.mode = 'follow'; } }
  }
  if (S.wk.mode === 'follow') {
    const tx = PD.x - fz * 1.7 - fx * .4, tz = PD.z + fx * 1.7 - fz * .4;
    if (Math.hypot(W.x - tx, W.z - tz) > 1.4) { W.tgt = [tx, tz]; W.sp = 7; } W.face = null;
    if (S.wkT <= 0 && S.boss && !S.boss.out && !S.boss.dead && !S.boss.shield && !(S.boss.alt > 1)) { S.wk.mode = 'boss'; S.wkT = 4.4; }
    else if (S.wkT <= 0 && !S.boss) {
      let best = null, bd = 8; for (const a of pdSgLive()) { if (a.st !== 'go' || a.far) continue; const d = Math.hypot(a.x - PD.x, a.z - PD.z); if (d < bd) { bd = d; best = a; } }
      if (best) { S.wk.mode = 'strike'; S.wk.a = best; } else S.wkT = .5;
    }
  }
  // the staff's sweep
  if (S.sweep) {
    const w = S.sweep; w.t -= dt;
    if (w.t < .5) for (const a of pdSgLive()) { if (w.hit.has(a) || a.st === 'in') continue; if (pdSegD(a.x, a.z, w) < 1.2) { w.hit.add(a); a.hp -= 45; a.stag = 1.4; a.shUp = false; const ux = w.bx - w.ax, uz = w.bz - w.az, L = Math.hypot(ux, uz); a.kv = [ux / L * 7.5, uz / L * 7.5]; AU.sfx('hit'); if (a.hp <= 0) pdAgDown(a); } }
    if (S.boss && !w.boss && w.t < .5 && pdSegD(S.boss.x, S.boss.z, w) < 1.6) { w.boss = 1; pdVgDmg(30); }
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
        if (o.k === 'block') { const a = o.a; AU.sfx('hit', .5); if (a === S.boss) pdVgDmg(4); else if (a && a.on && Math.hypot(a.x - o.p1[0], a.z - o.p1[2]) < 1.6) { a.stag = Math.max(a.stag, 1.1); a.shUp = false; a.aim = 0; a.beam.visible = false; a.sealing = null; } }
      }
    } else {
      o.t += dt;
      if (o.k === 'block') { o.m.position.y -= dt * 3; if (o.t > .5) { o.on = false; o.m.visible = false; } continue; }
      o.m.rotation.y += dt * 1.5;
      if (Math.hypot(PD.x - o.m.position.x, PD.z - o.m.position.z) < 1.7 && PD.free) {
        o.on = false; o.m.visible = false; AU.sfx('pick');
        if (o.k === 'kit') { S.hp = Math.min(S.hpMax, S.hp + 40); toast('+40 health', 1.4); }
        else { for (const id of PD_GUNS) { const A = S.g[id]; A.res = Math.min(PD_GUN[id].max, A.res + PD_GUN[id].cap * 2); } toast('Ammo', 1.2); }
      }
      if (o.t > 30) { o.on = false; o.m.visible = false; }
    }
  }
  for (const c of S.crates) if (c.g.visible) { c.cd -= dt; if (c.cd <= 0 && Math.hypot(PD.x - c.x, PD.z - c.z) < 1.5 && PD.free) { c.cd = 10; for (const id of PD_GUNS) S.g[id].res = PD_GUN[id].max; if (S.crHeal) S.hp = Math.min(S.hpMax, S.hp + 35); AU.sfx('reload'); toast('Ammo from the crate', 1.4); } }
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
    else if (t && c.cd <= 0) { c.cd = 1.1; AU.sfx('hit', .45); if (t === S.boss) pdVgDmg(10); else { t.hp -= 22; t.stag = Math.max(t.stag, .6); t.shUp = false; if (t.hp <= 0) pdAgDown(t); } }
    c.o.position.set(c.x, pdMlGround(c.x, c.z) + .2 + (RM ? 0 : Math.sin(G.time * 2.4 + c.p) * .14), c.z); c.o.rotation.y = Math.atan2(dx, dz);
  }
  if (S.decoy) { const D = S.decoy; D.t -= dt; if (D.t <= 0 || D.hp <= 0) { pdPuff(D.x, 1, D.z); M.decoy.o.visible = false; S.decoy = null; } }
  if (S.eyesT > 0) { S.eyesT -= dt; if (S.eyesT <= 0) { pdWkEyes(false); for (const g of S.eyeM) g.visible = false; } else for (const g of S.eyeM) if (g.visible) g.children[0].rotation.z += RM ? 0 : dt; }
  S.stampImm -= dt; S.hitT -= dt;
}

/* dusk into night: the exported lights dimmed, the fog and the sky darkened step by step, and the lanterns */
/* the island burning: fires with smoke columns, embers in the air, fallen and broken trees, scorched ground and rubble,
   and a redder sky, worse at each stage (S.decay). It all sits on the six radical islands, beside their walking line
   (tangent to it, 2.1 m from the centre, so the bridges in and out stay clear) and low round the hub's rim, so no
   sightline is blocked. Cheap on phones: sprites and one Points, instanced rubble, no new lights, fewer of everything
   on the lowest graphics setting; under reduced motion it holds still */
function pdSgBurnBuild() {
  const S = PD.sg, T = R3.T3, root = S.root; if (S.burn) return S.burn;
  let lo = false; try { lo = R3.quality().lvl === 0; } catch (e) { /* full */ }
  const tex = (w, f) => { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const rad = (stops) => tex(64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (const [k, c] of stops) r.addColorStop(k, c); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const flameT = rad([[0, 'rgba(255,244,200,1)'], [.25, 'rgba(255,170,60,.9)'], [.6, 'rgba(220,60,20,.35)'], [1, 'rgba(120,20,0,0)']]);
  const smokeT = rad([[0, 'rgba(40,36,36,.85)'], [.55, 'rgba(30,28,30,.45)'], [1, 'rgba(20,20,24,0)']]);
  const scorchT = rad([[0, 'rgba(8,6,6,.9)'], [.6, 'rgba(20,12,8,.55)'], [1, 'rgba(30,20,10,0)']]);
  const flameM = new T.SpriteMaterial({ map: flameT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
  const scorchM = new T.MeshBasicMaterial({ map: scorchT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const bark = pdMat('MeshStandardMaterial', { color: 0x2a1f19, roughness: .95 }), char = pdMat('MeshStandardMaterial', { color: 0x161312, roughness: 1, emissive: 0x3a0e04, emissiveIntensity: .35 });
  const B = S.burn = { fires: [], smoke: [], items: [], k: 0 };
  const isl = []; for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + i * Math.PI / 3; isl.push([Math.cos(an), Math.sin(an)]); }
  const add = (o, lv) => { o.visible = false; root.add(o); B.items.push({ o, lv }); return o; };
  const scorch = (x, z, r, lv) => { const m = new T.Mesh(new T.CircleGeometry(r, 20), scorchM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6; m.position.set(x, .012, z); m.userData.noDecal = 1; return add(m, lv); };
  // the order the islands catch: three at the start, five by the gunfight, all six after
  const lvOf = [0, 1, 0, 2, 0, 1];
  isl.forEach(([c, s], i) => {
    const cx = c * 11.5, cz = s * 11.5, tx = -s, tz = c, lv = lvOf[i];
    // a fire on one side of the walking line, with its smoke column
    const fx = cx + tx * 2.1, fz = cz + tz * 2.1, F = new T.Group(); F.position.set(fx, 0, fz);
    const fl = []; for (let j = 0; j < 3; j++) { const sp = new T.Sprite(flameM); sp.position.set((j - 1) * .28, .45, (j % 2 - .5) * .2); sp.scale.set(.9, 1.2, 1); F.add(sp); fl.push(sp); }
    add(F, lv); B.fires.push({ g: F, fl, ph: Math.random() * 6, lv });
    scorch(fx, fz, 1.15, lv);
    const n = lo ? 3 : 6, col = [];
    for (let j = 0; j < n; j++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, opacity: 0 })); root.add(sp); sp.visible = false; col.push({ sp, t: j / n }); }
    B.smoke.push({ x: fx, z: fz, col, lv });
    // a fallen tree on the other side, lying along the line (out of the way), its broken stump beside it, burnt black
    const gx = cx - tx * 2.1, gz = cz - tz * 2.1, Tr = new T.Group(); Tr.position.set(gx, 0, gz); Tr.rotation.y = Math.atan2(c, s) + (Math.random() - .5) * .4;
    const tr = new T.Mesh(new T.CylinderGeometry(.1, .14, 2.1, 7), bark); tr.rotation.x = Math.PI / 2; tr.rotation.z = .08; tr.position.y = .13; Tr.add(tr);
    const crown = new T.Mesh(new T.IcosahedronGeometry(.45, 0), char); crown.position.set(0, .3, 1.15); crown.scale.set(1, .55, 1.2); Tr.add(crown);
    const st = new T.Mesh(new T.CylinderGeometry(.13, .16, .45, 7), char); st.position.set(.35, .22, -1.15); Tr.add(st);
    const br = new T.Mesh(new T.ConeGeometry(.12, .22, 5), char); br.position.set(.35, .55, -1.15); br.rotation.z = .5; Tr.add(br);
    add(Tr, Math.min(2, lv + (i % 2)));
    scorch(gx, gz, .8, lv + 1);
  });
  // rubble: low broken stone (never taller than a shin) on the islands and round the hub's rim, one instanced mesh
  const spots = []; isl.forEach(([c, s], i) => spots.push([c * 11.5 + s * 1.2 - c * 1.6, s * 11.5 - c * 1.2 - s * 1.6, lvOf[i]]));
  for (const [x, z] of [[4.2, -1], [-4.2, -.6], [3.3, 3.0], [-.6, -4.4]]) spots.push([x, z, 2]);
  const per = 5, rub = new T.InstancedMesh(new T.DodecahedronGeometry(.13, 0), pdMat('MeshStandardMaterial', { color: 0x5b5650, roughness: .95 }), spots.length * per);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
  spots.forEach(([x, z], i) => { for (let j = 0; j < per; j++) { e.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); q.setFromEuler(e); const k = .5 + Math.random() * .9; sc.set(k, k * .6, k); v.set(x + (Math.random() - .5) * .9, .05 * k, z + (Math.random() - .5) * .9); rub.setMatrixAt(i * per + j, m4.compose(v, q, sc)); } });
  const keep = []; for (let i = 0; i < spots.length * per; i++) { const mm = new T.Matrix4(); rub.getMatrixAt(i, mm); keep.push(mm); }
  rub.instanceMatrix.needsUpdate = true; B.rub = { m: rub, spots, per, keep, lv: -1 }; root.add(rub);
  for (const [x, z, lv] of spots.slice(6)) scorch(x, z, .9, lv);
  // embers: one Points round Leo, rising and drifting
  const N = lo ? 60 : 140, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 24; pos[i * 3 + 1] = Math.random() * 7; pos[i * 3 + 2] = (Math.random() - .5) * 24; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
  B.emb = new T.Points(pg, new T.PointsMaterial({ color: 0xff8a3a, size: .07, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending, fog: false })); B.emb.frustumCulled = false; root.add(B.emb);
  return B;
}
function pdSgBurnStep(dt) {
  const S = PD.sg; if (!S || !S.burn) return; const B = S.burn, lv = S.decay || 0, t = G.time;
  for (const it of B.items) it.o.visible = lv >= it.lv;
  // rubble shows island by island: hidden ones are scaled to nothing
  if (B.rub.lv !== lv) { B.rub.lv = lv; const m4 = new R3.T3.Matrix4(); B.rub.spots.forEach(([x, z, l], i) => { for (let j = 0; j < B.rub.per; j++) { const n = i * B.rub.per + j; B.rub.m.setMatrixAt(n, lv >= l ? B.rub.keep[n] : m4.makeScale(0, 0, 0)); } }); B.rub.m.instanceMatrix.needsUpdate = true; }
  for (const f of B.fires) if (lv >= f.lv) f.fl.forEach((sp, j) => { const k = RM ? 1 : 1 + Math.sin(t * 9 + f.ph + j * 2.1) * .14 + Math.sin(t * 23 + j) * .06; sp.scale.set(.9 * (2 - k), 1.25 * k, 1); });
  for (const c of B.smoke) { const on = lv >= c.lv; for (const p of c.col) { p.sp.visible = on; if (!on) continue; if (!RM) p.t = (p.t + dt * .09) % 1; const k = p.t; p.sp.position.set(c.x + Math.sin(k * 5 + c.x) * .4 + k * 1.6, .8 + k * 9, c.z + k * .9); p.sp.scale.setScalar(.9 + k * 3.2); p.sp.material.opacity = .38 * Math.sin(k * Math.PI); } }
  const e = B.emb; e.visible = true; e.position.set(PD.x, 0, PD.z); e.material.opacity = .45 + .15 * Math.min(3, lv);
  if (!RM) { const a = e.geometry.attributes.position, A = a.array; for (let i = 0; i < A.length; i += 3) { A[i + 1] += dt * (.5 + (i % 7) * .08); A[i] += Math.sin(t + i) * dt * .25; if (A[i + 1] > 7) { A[i + 1] = 0; A[i] = (Math.random() - .5) * 24; A[i + 2] = (Math.random() - .5) * 24; } } a.needsUpdate = true; }
  B.k += ((.6 + .14 * Math.min(3, lv)) - B.k) * Math.min(1, dt * .5);
}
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
  // the lanterns: softer than they were (they lit the pale ground near white), and on High they glow instead, once it's dark
  for (const l of S.lan) l.l.intensity = l.g.visible && !(S.lantOff && l.offAt && G.time > l.offAt) ? 1.0 + 1.9 * k : 0;
  root.userData.bloom = k > .45 ? .15 : 0;
  // the burning: a red cast over the fog and the sky, stronger at each stage (not once the island is quiet, S.warm)
  // (these colours are linear: a little goes a long way on screen, so the targets are dark)
  if (S.burn) { pdSgBurnStep(dt); const b = S.warm ? 0 : S.burn.k; if (!C.red) { C.red = new T.Color(.09, .018, .01); C.sR = new T.Color(.12, .02, .012); C.fl = new T.Color(1, .5, .25); }
    if (root.fog && S.fog0) root.fog.color.lerp(C.red, .75 * b); if (M.sky && S.sky0) M.sky.material.color.lerp(C.sR, Math.min(1, 1.15 * b));
    for (const [l, b0] of S.L) { l.intensity *= 1 - .3 * b; l.color.lerp(C.fl, .35 * b); } }
}
function pdSgLantern(i, x, z) { const L = PD.sg.lan[i]; L.g.visible = true; L.g.position.set(x, pdMlGround(x, z), z); L.l.position.set(x, pdMlGround(x, z) + 2.1, z); }

/* the barricades, turned across the road: Vox's blocks in three rows between two poles, with a red cloth */
function pdSgBar(x, z, ang, w) {
  const S = PD.sg, M = PD.ml, T = R3.T3, g = new T.Group(); w = w || 2.4;
  g.position.set(x, pdMlGround(x, z), z); g.rotation.y = -ang; S.root.add(g);
  const blocks = [], n0 = Math.round(w / .44);
  for (let r = 0; r < 3; r++) { const n = n0 - r - (r > 1 ? 1 : 0); for (let i = 0; i < n; i++) { const b = new T.Mesh(M.blockG, M.blockM[(i + r) % 4]); b.position.set(0, .21 + r * .42, -(n - 1) * .22 + i * .44); b.rotation.y = ((i + r) % 3 - 1) * .05; g.add(b); blocks.push(b); } }
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(.06, .07, 1.4, 8), M.woodM); p.position.set(0, .7, s * (w / 2 + .1)); g.add(p); }
  // (no banner along the top any more: at eye height it hid the heads and shoulders of whoever was behind the next one)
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
  const cur = 'rifle'; G2.rifle.visible = show && !S.hol;
  if (!show) return;
  const g = G2[cur], ads = S.ads, mov = Math.hypot(IN.mx, IN.my) > .1;
  V.kick += (0 - V.kick) * Math.min(1, dt * 14);
  const rl = S.rl > 0 ? Math.sin(Math.min(1, 1 - S.rl / PD_GUN[S.have[S.gun]].rl) * Math.PI) : 0, sw = 0;
  const spr = S.sprint ? 1 : 0; V.sw += (spr - V.sw) * Math.min(1, dt * 8);
  const bob = RM ? 0 : (mov ? 1 : .2) * (1 - ads * .8), bx = Math.sin((S.bob || 0)) * .012 * bob, by = Math.abs(Math.cos((S.bob || 0))) * .012 * bob;
  const W = PD_GUN[cur], hip = [.22, -.22, -.5], aim = [0, -.095, -.36];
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
  setText('sgKits', (S.voxHeld ? 'They’ve got Vox' : S.noVox ? 'Vox is cut off' : 'Vox’s kits: ' + S.kits) + (S.cover ? ' · In cover' : ''));
  $('sgLow').style.opacity = hp < .3 ? (.55 + (.3 - hp) * 1.5).toFixed(2) : 0;
  if (S.mode === 'gun' && S.hol) { $('sgAmV').innerHTML = 'Holstered'; setText('sgAmW', IN.touch ? 'Fire to draw' : 'H or fire to draw'); }
  else if (S.mode === 'gun') { const id = S.have[S.gun], A = S.g[id]; $('sgAmV').innerHTML = (S.rl > 0 ? '··' : A.mag) + ' <small>/ ' + A.res + '</small>'; setText('sgAmW', PD_GUN[id].name + (S.rl > 0 ? ' · reloading' : '')); }
  else { $('sgAmV').innerHTML = ''; setText('sgAmW', ''); }
  $('sgAm').classList.toggle('hide', S.mode !== 'gun');
  $('sgPw').classList.toggle('hide', S.mode !== 'gun' || (S.noWk && S.pwOnly == null));
  document.querySelectorAll('#sgPw .sgp').forEach((b, i) => { const lk = S.pwOnly == null ? i >= S.pwN : i !== S.pwOnly, p = S.pw[i]; b.classList.toggle('hide', lk); b.classList.toggle('off', p.cd > 0); b.classList.toggle('rdy', p.cd <= 0); b.querySelector('i').style.height = (p.cd / PD_PW[i].cd * 100).toFixed(0) + '%'; });
  const x = $('sgX'); x.classList.toggle('hit', S.hitT > 0); x.classList.toggle('ads', S.ads > .5); x.classList.toggle('hide', S.mode !== 'gun');
  $('sgStamp').classList.toggle('hide', !(PD.stampT > 0)); if (PD.stampT > 0) setText('sgStamp', 'Stamped · ' + PD.stampT.toFixed(1));
  const B = S.boss; $('sgBoss').classList.toggle('hide', !B); document.body.classList.toggle('sgboss', !!B);
  if (B) { const v = pdVgBar(); $('sgBossF').style.width = (v.k * 100).toFixed(1) + '%'; setText('sgBossN', v.name); setText('sgBossS', v.sub); }
  // the phone's buttons
  if (IN.touch) {
    document.querySelectorAll('#sgTb button').forEach(b => { const k = b.dataset.sg; if (k === 'aim') b.classList.toggle('lit', S.adsT); if (k === 'use') { const pr = pdPrompt(); b.classList.toggle('lit', !!pr); b.firstChild.textContent = pr ? pr.label.split(' ')[0] : 'Use'; } });
  }
}

/* ---------- Assessor Vance: a gunfight from cover ----------
   No frame and no weak points. He fights the way Leo does: from behind cover, with a Registry sidearm, a few agents
   with him. Before every burst he stands up, raises his hand at Leo, and a red line runs from it to him for over a
   second with a rising tone: that's the moment to get down behind something. Hit him anywhere (his head a little
   more); while he's down behind his own cover the shots hit the cover. He changes cover every couple of bursts, and
   sooner if Leo gets round the side of him. */
// easier through numbers only: he takes more from every hit (hk), his shots hurt Leo less (bolt), and he aims longer and fires slower
// Vance is a real boss: a lot of health, no hit takes more than cap, and for iv seconds after a hit he can't be hurt,
// so a full magazine into him does no more than a few careful shots. Several minutes of cover play (PD.sg.boss.hits and t0
// are what the test reads). His bolts still only take 5, and his tells stay slow.
const PD_VG = { hp: 2600, half: 1730, tw: 1.85, burst: 3, gap: .45, sp: 1.9, hk: 1.3, bolt: 5, cap: 12, iv: .4 };
// his cover (the far side of the hub) and Leo's (the near side), and the crates by Leo's
const PD_VG_LEO = [[-1.4, 1.5], [1.4, 1.5], [-2.7, 2.7]], PD_VG_HIS = [[-1.8, -2.0], [1.8, -2.0], [0, -3.3]], PD_VG_CR = [[0, 2.4], [2.5, 2.6], [-1.6, .7]];
// his armour, as the frame had it: charcoal plates with brass trim over his suit (chest, back, shoulders, thighs),
// grey joints at the elbows and knees, white light in the seams, and the slate on the right forearm. All of it is
// look only: a hit anywhere on him counts the same (pdVgDmg), and nothing on it glows as a target
function pdVanceArmour(e) {
  const T = R3.T3, mat = (c, o) => pdMat('MeshStandardMaterial', Object.assign({ color: c, roughness: .5, metalness: .4 }, o || {}));
  const charcoal = mat(0x2a2c31, { roughness: .45, metalness: .55 }), inner = mat(0x5a5d64, { roughness: .6 }), grey = mat(0x8a8d93, { metalness: .6, roughness: .35 });
  const brass = mat(0xb8913a, { metalness: .8, roughness: .3 }), seam = pdMat('MeshBasicMaterial', { color: 0xf4f8ff }), slateM = pdMat('MeshBasicMaterial', { color: 0xd8ecff });
  const box = (w, h, d, m, x, y, z, p) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; p.add(b); return b; };
  const plate = (p, w, h, d, x, y, z) => { box(w * .9, h * .9, d * .9, inner, x - .01 * Math.sign(x || 1), y, z, p); const mo = box(w, h, d, charcoal, x, y, z, p); box(w * 1.04, .022, d * 1.04, brass, 0, h / 2 - .011, 0, mo); return mo; };
  const B = e.body;
  plate(B, .07, .4, .4, .155, 1.2, 0); plate(B, .07, .4, .4, -.155, 1.2, 0);           // chest and back
  box(.3, .05, .44, grey, 0, .99, 0, B);                                                // the belt of the frame
  for (const z of [-.2, .2]) box(.012, .34, .012, seam, .195, 1.2, z, B);              // light in the seams, either side of the chest plate
  box(.012, .012, .36, seam, .195, 1.02, 0, B);
  e.arms.forEach(({ a }, i) => {
    plate(a, .19, .1, .17, 0, .02, 0);                                                   // shoulder
    box(.09, .09, .09, grey, 0, -.34, 0, a);                                              // elbow joint
    box(.13, .22, .12, grey, 0, -.5, 0, a);                                               // forearm guard
    if (i === 1) { box(.15, .2, .03, slateM, 0, -.5, .07, a); box(.16, .21, .01, brass, 0, -.5, .055, a); }   // the slate on the right forearm
  });
  e.legs.forEach(l => {
    plate(l, .17, .26, .16, .01, -.2, 0);                                                 // thigh
    box(.1, .1, .1, grey, .02, -.42, 0, l);                                               // knee joint
    box(.13, .2, .12, charcoal, .02, -.6, 0, l);                                          // shin guard
  });
}
function pdVancePerson() {
  const S = PD.sg, T = R3.T3;
  if (!S.ve) {
    const e = S.ve = pdPerson(LOOK.vance, 1.86, S.root); pdTalk(e, 'vance'); const brass = pdMat('MeshStandardMaterial', { color: 0xb8913a, roughness: .3, metalness: .8 });
    const bd = new T.Mesh(new T.BoxGeometry(.012, .05, .04), brass); bd.position.set(.165, 1.33, -.09); e.body.add(bd);
    const red = pdMat('MeshBasicMaterial', { color: 0x8e1d18 });
    e.brow = new T.Mesh(new T.BoxGeometry(.02, .035, .07), red); e.brow.position.set(.19, 1.68, .05); e.body.add(e.brow);
    e.collar = new T.Mesh(new T.BoxGeometry(.03, .07, .26), red); e.collar.position.set(.15, 1.44, 0); e.body.add(e.collar);
    const glove = pdMat('MeshStandardMaterial', { color: 0x8a8d93, roughness: .6 }); e.arms.forEach(a => a.hd.traverse(o => { if (o.isMesh) o.material = glove; }));
    pdVanceArmour(e);
    // his sidearm: a short grey Registry piece in the right hand
    const gun = new T.Group(), gm = pdMat('MeshStandardMaterial', { color: 0x2b2d31, roughness: .4, metalness: .6 });
    const g1 = new T.Mesh(new T.BoxGeometry(.05, .05, .2), gm); g1.position.set(0, 0, -.06); gun.add(g1); const g2 = new T.Mesh(new T.BoxGeometry(.04, .1, .05), gm); g2.position.set(0, -.06, .02); gun.add(g2);
    gun.position.set(.06, -.08, 0); gun.rotation.y = Math.PI / 2; gun.scale.setScalar(1 / (M8 * e.o.scale.x)); e.arms[1].hd.add(gun); e.gun = gun;
    const tell = new T.Mesh(new T.RingGeometry(.55, .62, 48), pdMat('MeshBasicMaterial', { color: 0xff4a3a, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); tell.rotation.x = -Math.PI / 2; S.root.add(tell); e.tell = tell;
    e.beam = new T.Mesh(new T.CylinderGeometry(.012, .012, 1, 5, 1, true), pdMat('MeshBasicMaterial', { color: 0xff4a3a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); e.beam.visible = false; S.root.add(e.beam);
  }
  const e = S.ve; e.o.visible = true; e.brow.visible = false; e.collar.visible = false; e.gun.visible = true; e.o.rotation.set(0, 0, 0);
  return e;
}
// the hub for the gunfight: three barricades on each side, the crates behind Leo's, the lanterns
function pdVgSet() {
  const S = PD.sg; for (const b of S.obs) S.root.remove(b.g); S.obs = [];
  for (const [x, z] of PD_VG_LEO.concat(PD_VG_HIS)) pdSgBar(x, z, 0, 1.6);
  S.crates.forEach((c, i) => { c.g.visible = true; c.x = PD_VG_CR[i][0]; c.z = PD_VG_CR[i][1]; c.g.position.set(c.x, pdMlGround(c.x, c.z), c.z); c.cd = 0; });
  [30, 150, 270, 90].forEach((deg, i) => pdSgLantern(i, ...pdPolar(deg + 15, 4.4)));
}
function pdVgStart(x, z, hp) {
  const S = PD.sg, e = pdVancePerson();
  S.boss = { x, z, hp: hp == null ? PD_VG.hp : hp, max: PD_VG.hp, st: 'hide', t: 0, hideT: 1.5, n: 0, cv: 2, cr: 1, frz: 0, flash: 0, k: 0, out: false, dead: false, walk: 0, told: 0, iv: 0, hits: 0, t0: G.time };
  e.o.position.set(x, pdMlGround(x, z), z); pdVgPose(0); return S.boss;
}
// the spot behind one of his barricades, on the side away from Leo
function pdVgSpot(i) { const [x, z] = PD_VG_HIS[i]; return [x, z - .7]; }
// is there a barricade between him and Leo?
function pdVgCovered(B) { return PD.sg.obs.some(o => o.hp > 0 && pdSegX(B.x, B.z, PD.x, PD.z, o)); }
function pdVgStep(dt, busy) {
  const S = PD.sg, B = S.boss, e = S.ve; if (!B || !e) return;
  const D = pdDiff(); B.flash = Math.max(0, B.flash - dt); B.iv = Math.max(0, (B.iv || 0) - dt);
  const hand = () => pdWp(e.arms[1].hd);
  if (!busy && !B.out && !B.dead) {
    B.t += dt;
    if (B.frz > 0) { B.frz -= dt; if (B.st === 'aim' || B.st === 'fire') { B.st = 'hide'; B.t = 0; B.hideT = 1; } }
    else if (B.st === 'move') {
      const [tx, tz] = pdVgSpot(B.cv), dx = tx - B.x, dz = tz - B.z, d = Math.hypot(dx, dz);
      if (d < .12) { B.x = tx; B.z = tz; B.st = 'hide'; B.t = 0; B.hideT = 1.2 + Math.random() * .8; }
      else { const sp = Math.min(d, PD_VG.sp * D.vs * dt); B.x += dx / d * sp; B.z += dz / d * sp; B.walk += dt * 8; B.yaw = pdYaw(dx, dz); }
    } else if (B.ph === 3 && pdVgSeal(dt, B, D)) {
      // phase 3: Sealed in front of his seam, or staggered by the staff, or getting back to it (pdVgSeal)
    } else if (B.st === 'hide') {
      // Leo's round the side of his cover: he moves
      if (B.t > .6 && !pdVgCovered(B) && B.n > 0) { B.cv = (B.cv + 1 + (Math.random() * 2 | 0)) % 3; B.st = 'move'; B.t = 0; B.n = 0; }
      else if (B.t > B.hideT) {
        if (B.n >= 2) { B.cv = (B.cv + 1 + (Math.random() * 2 | 0)) % 3; B.st = 'move'; B.t = 0; B.n = 0; }
        else { B.st = 'aim'; B.t = 0; AU.voice(330, PD_VG.tw * .9, 'triangle', .035, 660); if (!B.told++) pdBark('Red line on you: get down behind the blocks', 3.4); }
      }
    } else if (B.st === 'aim') {
      if (B.t >= PD_VG.tw * D.tele / .55) { B.st = 'fire'; B.t = 0; B.k = 0; }
    } else if (B.st === 'fire') {
      if (B.t >= B.k * PD_VG.gap) { const L = pdLeoP(), h = hand(); pdSgBolt(h, [L[0] + (Math.random() - .5) * .2, L[1], L[2] + (Math.random() - .5) * .2], { far: true, sp: 20, vg: 1 }); AU.sfx('shot', .5); B.k++; }
      if (B.k >= PD_VG.burst) { B.st = 'hide'; B.t = 0; B.n++; B.hideT = (2.4 + Math.random() * 1.4) / D.vs; }
    }
  }
  if (B.ph === 2 && !busy && !B.out && !B.dead) pdVgSlam(dt, B, D);
  pdVgFx(dt, busy);
  pdVgPose(dt);
  // the red line from his hand to Leo while he aims, filling in as it comes
  const aim = B.st === 'aim' && !B.out && !B.dead && !busy;
  e.beam.visible = aim; e.tell.material.opacity = aim ? .25 + Math.min(1, B.t / (PD_VG.tw * D.tele / .55)) * .6 : Math.max(0, e.tell.material.opacity - dt * 3);
  e.tell.position.set(B.x, pdMlGround(B.x, B.z) + .03, B.z);
  if (aim) { const k = Math.min(1, B.t / (PD_VG.tw * D.tele / .55)); e.beam.material.opacity = .25 + k * .65; pdBeam(e.beam, hand(), pdLeoP()); }
}
// how he stands: down behind cover, up to aim and fire, walking between, or frozen by Wukong
function pdVgPose(dt) {
  const S = PD.sg, B = S.boss, e = S.ve; if (!B || !e || B.out) return;
  const up = B.st === 'hide' && B.ph !== 3 ? 1 : B.st === 'move' || B.st === 'stun' ? .2 : 0;
  B.cr += (up - B.cr) * (RM || !dt ? 1 : Math.min(1, dt * 7));
  const gy = pdMlGround(B.x, B.z), yaw = B.st === 'move' ? B.yaw : pdYaw(PD.x - B.x, PD.z - B.z), sw = B.st === 'move' && !RM ? Math.sin(B.walk) : 0, c = B.cr;
  e.o.position.set(B.x, gy - c * .42, B.z); e.o.rotation.set(0, yaw, B.flash > 0 && !RM ? -.12 : 0);
  e.body.rotation.z = c * .32;
  e.legs[0].rotation.z = sw * .5 - c * 1.1; e.legs[1].rotation.z = -sw * .5 + c * .5;
  e.arms[0].a.rotation.z = B.frz > 0 ? .6 : -sw * .4 + c * .5; e.arms[1].a.rotation.z = B.frz > 0 ? 1.6 : B.st === 'aim' || B.st === 'fire' ? 1.6 : B.st === 'pulse' || (B.sl && B.ph === 2) ? 2.4 : .4 + c * .7;
  if (B.st === 'stun') { e.body.rotation.z = .55; e.arms[0].a.rotation.z = e.arms[1].a.rotation.z = -.2; }
}
// Leo's shots: while he's down behind cover, they hit the cover
function pdVgRay(r) {
  const S = PD.sg, B = S.boss; if (B && B.vf) return pdVfRay(r, B.out || B.dead || B.shield || (B.st === 'seam' && B.t > .35) ? null : pdVfBody(r, B));
  if (!B || B.out || B.dead || B.cr > .6) return null;
  if (B.sealed && S.vgWall && r.d[2] < -.05) { const t = (S.vgWall.position.z - r.o[2]) / r.d[2], x = r.o[0] + r.d[0] * t, y = r.o[1] + r.d[1] * t; if (t > 0 && Math.abs(x - S.vgWall.position.x) < 1.5 && y < 2.7) return { t, boss: 1, part: 'seal' }; return null; }
  const gy = pdMlGround(B.x, B.z) - B.cr * .42; let best = null;
  for (const [part, hy, rr] of [['head', 1.68, .15], ['body', 1.32, .28], ['body', .98, .26], ['body', .55, .22]]) { const t = pdRaySph(r, [B.x, gy + hy, B.z], rr); if (t > 0 && (!best || t < best.t)) best = { t, boss: 1, part }; }
  return best;
}
function pdVgHit(h, dmg, r) {
  const S = PD.sg, B = S.boss, p = [r.o[0] + r.d[0] * h.t, r.o[1] + r.d[1] * h.t, r.o[2] + r.d[2] * h.t];
  if (h.part === 'anc') { pdVfAnc(h.i, 1); return; }
  if (h.part === 'seal') { pdSgShard(p[0], p[1], p[2], 2, 0xdfeaff); AU.sfx('buzz', .2); if (!S.sealTold) { S.sealTold = 1; bark('leo', 'Nothing gets through that.', 2.6); } return; }
  pdVgDmg(dmg * (h.part === 'head' ? 1.4 : 1)); pdSgShard(p[0], p[1], p[2], 3, 0xfff1d6);
}
function pdVgDmg(d) { const B = PD.sg.boss; if (!B || B.out || B.dead || B.iv > 0 || B.shield) return; const mul = B.vf ? pdVfMul(B) : 1; B.hp = Math.max(B.floor || 0, B.hp - Math.min(PD_VG.cap * mul, d * PD_VG.hk * mul)); B.iv = PD_VG.iv; B.hits = (B.hits || 0) + 1; B.flash = .12; AU.sfx('hit', .5); if (B.hp <= 0) B.dead = true; }
const PD_VF_SUB = { aim: 'Red line: step out of it', fire: 'Red line: step out of it', reload: 'Reloading: hit him now', fan: 'The fan: jump or slide over the bar', sweep: 'The fan: jump or slide over the bar', seam: 'White crack: he comes out there', dive: 'The ring: get out of it', ground: 'Stuck: hit him now', rain: 'Rows: stand in one that’s landed', call: 'Two agents', stun: 'Frozen: hit him now', fall: 'Down', down: 'Down' };
function pdVgBar() {
  const S = PD.sg, B = S.boss;
  if (B.vf) { const V = S.vf, sub = V.ph === 3 && B.shield ? 'Shielded: ' + (3 - V.broken) + (3 - V.broken === 1 ? ' anchor left' : ' anchors left') : V.ph === 'br' ? (V.str ? 'Strafing the bridge' : 'Over the far island') : V.ph === 'st' ? 'The stones: wait for each ring' : PD_VF_SUB[B.st] || ''; return { k: B.hp / B.max, name: 'Assessor Vance', sub }; }
  const sub = B.st === 'pulse' ? 'The seam’s flaring: get behind a block' : B.sl ? 'The ring: off that block' : B.st === 'aim' ? 'Aiming: get down' : B.sealed ? (S.leoStaff ? 'Sealed: shut the seam with the staff' : 'Sealed') : B.st === 'stun' || B.st === 'reseal' ? 'Open: now' : B.cr > .6 ? 'In cover' : 'Out of cover: now';
  return { k: B.hp / B.max, name: 'Assessor Vance', sub };
}
const pdVgP3 = () => Math.round(PD_VG.hp / 3);
// the red ring for his slate (phase 2) and the white one for the seam's flare (phase 3), and the Seal in front of him
function pdVgRing(k, col) {
  const S = PD.sg, T = R3.T3, key = k ? 'vgRingW' : 'vgRing';
  if (!S[key]) { const m = new T.Mesh(new T.RingGeometry(.92, 1.12, 48), pdMat('MeshBasicMaterial', { color: col, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.noDecal = 1; S.root.add(m); S[key] = m; }
  return S[key];
}
function pdVgWallMesh() {
  const S = PD.sg, T = R3.T3;
  if (!S.vgWall) { const m = new T.Mesh(new T.PlaneGeometry(2.9, 2.7), pdMat('MeshBasicMaterial', { color: 0xdfeaff, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.visible = false; m.userData.noDecal = 1; S.root.add(m); S.vgWall = m; }
  return S.vgWall;
}
// phase 2: his slate. He marks the barricade Leo's nearest with a red ring, the tone climbs, and the stone under it
// drops away with the blocks on it. The last of Leo's three always stays
function pdVgSlam(dt, B, D) {
  const S = PD.sg, ring = pdVgRing(0, 0xff4a3a);
  if (!B.sl) {
    B.slT = (B.slT == null ? 6 : B.slT) - dt;
    if (B.slT > 0 || B.st !== 'hide') return;
    const mine = S.obs.slice(0, 3).filter(o => o.hp > 0 && !o.gone);
    if (mine.length < 2) { B.slT = 1e9; return; }
    let b = mine[0], bd = 1e9; for (const o of mine) { const d = Math.hypot((o.ax + o.bx) / 2 - PD.x, (o.az + o.bz) / 2 - PD.z); if (d < bd) { bd = d; b = o; } }
    const x = (b.ax + b.bx) / 2, z = (b.az + b.bz) / 2;
    B.sl = { b, x, z, t: 0, T: 2.1 * D.tele / .55 }; B.st = 'hide'; B.t = 0; B.hideT = 99;
    ring.visible = true; ring.position.set(x, pdMlGround(x, z) + .03, z); ring.scale.setScalar(1.35);
    AU.voice(160, B.sl.T, 'sawtooth', .035, 520);
    if (!S.slTold) { S.slTold = 1; pdBark('His slate’s up. The ring: that block’s going. Move', 3.4); }
    return;
  }
  const L = B.sl; L.t += dt; const k = Math.min(1, L.t / L.T);
  ring.material.opacity = .3 + k * .6; if (!RM) ring.scale.setScalar(1.35 * (1 + .06 * Math.sin(L.t * (6 + k * 14))));
  if (L.t < L.T) return;
  // it goes: the blocks, the posts, and the stone under them
  ring.visible = false; const b = L.b; b.hp = 0; b.gone = true; pdSgBarLook(b); S.sinks = S.sinks || []; S.sinks.push({ g: b.g, y0: b.g.position.y, t: 0 });
  AU.sfx('crash', .8); pdSgShard(L.x, .5, L.z, 10, 0xC9BFAC); if (!RM) { S.kick += .05; haptic(70); }
  if (Math.hypot(PD.x - L.x, PD.z - L.z) < 1.5) pdSgHurt(18, 'slate');
  B.sl = null; B.slT = (8 + Math.random() * 3) / D.vs; B.hideT = 1.2; B.t = 0;
}
// phase 3: Sealed in front of his seam (shots stop at the light), he fires and, every third time, the seam flares:
// a white ring runs out from him and anyone not behind a block is held and hurt. Wukong's staff shuts the seam
// (pdVgStaff), and he's open until he gets back to it. Returns true while this owns his state
function pdVgSeal(dt, B, D) {
  const S = PD.sg, wr = pdVgRing(1, 0xeef4ff), [hx, hz] = pdVgSpot(2);
  if (B.st === 'stun') { B.stT -= dt; if (B.stT <= 0) { B.st = 'reseal'; B.t = 0; } return true; }
  if (B.st === 'reseal') {
    const dx = hx - B.x, dz = hz - B.z, d = Math.hypot(dx, dz);
    if (d > .12) { const sp = Math.min(d, PD_VG.sp * D.vs * dt); B.x += dx / d * sp; B.z += dz / d * sp; B.walk += dt * 8; B.yaw = pdYaw(dx, dz); return true; }
    if (B.t > 1.6) { pdVgSealOn(true); B.st = 'hide'; B.t = 0; B.hideT = 1.4; B.n = 0; } else S.seam[0].to = 1;
    return true;
  }
  if (B.st === 'pulse') {
    const T = 1.9 * D.tele / .55, k = Math.min(1, B.t / T);
    wr.visible = true; wr.position.set(B.x, pdMlGround(B.x, B.z) + .04, B.z); wr.scale.setScalar(RM ? 7 : 1 + k * 6); wr.material.opacity = .25 + k * .55;
    S.seam[0].to = 1 + k * .6;
    if (B.t >= T) {
      wr.visible = false; S.seam[0].to = 1; AU.sfx('stamp', .7); pdFlash();
      if (!pdVgCovered(B)) { pdSgHurt(20, 'seal'); pdSgStamp(1.1); } else for (const o of S.obs.slice(0, 3)) if (o.hp > 0 && pdSegX(B.x, B.z, PD.x, PD.z, o)) pdSgBarHit(o, 20);
      B.st = 'hide'; B.t = 0; B.n = 0; B.hideT = (2 + Math.random()) / D.vs;
    }
    return true;
  }
  if (B.st === 'hide' && B.sealed && B.n >= 2 && B.t > B.hideT) {
    B.st = 'pulse'; B.t = 0; AU.voice(240, 1.9 * D.tele / .55, 'triangle', .045, 880);
    if (!S.pulseTold) { S.pulseTold = 1; pdBark('The seam’s flaring. Get a block between you', 3.2); }
    return true;
  }
  return false;
}
function pdVgSealOn(on) {
  const S = PD.sg, B = S.boss, w = pdVgWallMesh(); if (!B) return;
  B.sealed = on; w.visible = on;
  if (on) { const [hx, hz] = pdVgSpot(2); w.position.set(hx, pdMlGround(hx, hz) + 1.35, hz + .95); w.rotation.set(0, 0, 0); const sm = S.seam[0]; sm.m.position.set(hx, 1.15 + pdMlGround(hx, hz - .55), hz - .55); sm.m.rotation.y = 0; sm.to = 1; sm.close = null; AU.sfx('whoosh', .5); }
  else S.seam[0].to = 0;
}
// the staff in Leo's hands: at the seam (out to 11 m) it shuts it, and Vance staggers; anywhere else it sweeps
function pdVgStaff() {
  const S = PD.sg, M = PD.ml, B = S.boss, fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw);
  if (B && B.sealed && Math.hypot(B.x - PD.x, B.z - PD.z) < 11) {
    pdStaffLay(PD.x + fx * .4, 1.1 + pdMlGround(PD.x, PD.z), PD.z + fz * .4, B.x, 1.4, B.z - .5); M.staffTo = 1; S.stfT = .9;
    pdVgSealOn(false); B.st = 'stun'; B.stT = pdDiffK() === 'brutal' ? 4 : 5.5; B.t = 0; B.flash = .2; B.iv = 0;
    B.hp = Math.max(B.floor || 0, B.hp - Math.round(PD_VG.hp * .08)); B.hits = (B.hits || 0) + 1; if (B.hp <= 0) B.dead = true;
    S.staffHits = (S.staffHits || 0) + 1;
    AU.sfx('stamp', .8); pdFlash(); if (!RM) { S.kick += .05; haptic(90); }
    if (S.staffHits === 1) bark('leo', 'Shut.', 1.8);
    return true;
  }
  toast(B && B.sealed ? 'Closer to the seam' : 'Only while he’s Sealed', 1.6); return false;
}
// the dropping stone, the staff going back, and picking the staff up off the stone in phase 3
function pdVgFx(dt, busy) {
  const S = PD.sg, M = PD.ml, B = S.boss;
  if (S.sinks) for (const q of S.sinks) if (q.t < 1.2) { q.t += dt; const k = RM ? 1 : Math.min(1, q.t / 1.2); q.g.position.y = q.y0 - k * k * 3; if (k >= 1) q.g.visible = false; }
  if (S.stfT > 0) { S.stfT -= dt; if (S.stfT <= 0) { M.staffTo = 0; M.staff.visible = false; } }
  if (B && B.ph === 3 && !S.leoStaff && !busy && S.wkAt && Math.hypot(PD.x - S.wkAt[0], PD.z - S.wkAt[1]) < 1.1) {
    S.leoStaff = true; S.pwOnly = 1; S.pw[1].cd = 0; M.staff.visible = false; pdSgGoal(null); AU.sfx('pick');
    G.obj = 'Shut his seam with the staff, then shoot';
    pdSgToast('Press 2 to shut the seam (out to 11 m). Shoot him while it’s shut', 'Tap 棒 to shut the seam. Shoot him while it’s shut');
  }
}
function pdSgWallStep(dt) { for (const w of PD.sg.walls) if (w.on) { w.t -= dt; w.m.material.opacity = Math.min(1, w.t) * (RM ? 1 : .85 + Math.sin(G.time * 6) * .15); if (w.t <= 0) { w.on = false; w.m.visible = false; } } }

/* ---------- Chapter 5: the script ---------- */
const pdN = n => Math.max(1, Math.round(n * pdDiff().n));
// a queue of agents from a few seams: count of each kind, spread over the spots, a gap apart
/* ---------- Assessor Vance: three islands, three phases ----------
   No cover and no ducking: Leo dodges (a sidestep, a slide, a jump) and hits back while Vance is open. One attack at a
   time, each with its own colour, sound and shape, and always a warning first:
   - the hub, on foot: his burst (a red line that follows Leo, then locks for a moment before three shots: step out of
     it), his sweep (an orange fan on the ground that turns towards Leo, then a bar runs across it: jump or slide over
     it) and his seam step (a white crack where he'll come out). After a burst he reloads and the slate on his arm
     flashes: that's when hits count most (B.open);
   - the staff bridge: Wukong's staff across to the far island, and Vance strafing it from the air (amber marks along it,
     landing one after another from the far end; there are gaps between them). A hit knocks Leo off, and he's put back
     at the start of the bridge;
   - the far island, in the air: a dive (an orange ring that grows, then he slams down and is stuck for 2 s), rain (amber
     rows crossing the island one at a time: stand in one that's landed) and, once, two agents. Wukong's freeze drops him;
   - the stepping stones to the seam island, each dropping in turn after a red ring;
   - the seam island: he hangs shielded in front of a huge seam that three anchors hold open, and his violet beam turns
     round the island at waist height (jump or slide over it), a little faster for each anchor Leo breaks (shoot them,
     or Wukong's staff, 2). The last one drops his shield and him;
   - after Noted and his file, the last of him on the hub, alone, as on foot before.
   Falling never fails you, and losing goes back to the start of the phase (its checkpoint). Reduced motion keeps every
   warning; it only drops the shake and the flashes. */
const PD_VF = { rim: 4.2, open: 1.5, hiK: 2, loK: .55, alt: 4.6, last: .1 };
const PD_VF_FAR = pdPolar(-90, 11.5), PD_VF_SEAM = pdPolar(-150, 11.5);
// the stepping stones from the far island to the seam island (centres along the line between them)
const PD_VF_ST = [4, 5.75, 7.5].map(t => { const dx = PD_VF_SEAM[0] - PD_VF_FAR[0], dz = PD_VF_SEAM[1] - PD_VF_FAR[1], L = Math.hypot(dx, dz); return { x: PD_VF_FAR[0] + dx / L * t, z: PD_VF_FAR[1] + dz / L * t, r: .55 }; });
const pdVfLast = () => Math.round(PD_VG.hp * PD_VF.last);
const pdVfDodging = () => { const v = PD.sg.mv; return !!(v && (v.k === 'roll' || v.k === 'jump' || v.k === 'slide')); };
// how long his warnings last: never under 0.8 s, longer on the easier settings
const pdVfTw = (base) => Math.max(.8, base * pdDiff().tele / .55);
// the pieces of a radical island (and of the stones on its spoke) from the exported scene, to sink it
function pdIslPieces(deg) {
  const S = PD.sg, M = PD.ml, F = PD.ruf, T = R3.T3; S.isk = S.isk || {}; if (S.isk[deg]) return S.isk[deg];
  const skip = new Set([F && F.e && F.e.o, M.decoy && M.decoy.o, M.wk.o, S.ve && S.ve.o, S.crack, S.vfG, ...(S.ag || []).map(a => a.e.o), ...(S.grab || []).map(g => g.e.o), ...(S.crates || []).map(c => c.g)].filter(Boolean));
  const ic = pdPolar(deg, 11.5), st = [pdPolar(deg, 6.1), pdPolar(deg, 7.5)], bb = new T.Box3(), c = new T.Vector3(), sz = new T.Vector3(), L = S.isk[deg] = [];
  M.root.updateMatrixWorld(true);
  // the exported island (the fight's own things in S.root come and go by themselves; its fires are handled below)
  for (const o of M.root.children) {
    if (skip.has(o) || o === S.root || !(o.isMesh || o.isGroup || o.isSprite) || o.isInstancedMesh) continue; const u = o.userData || {}; if (u.home || u.mldoor || u.mk) continue;
    bb.setFromObject(o); if (bb.isEmpty()) continue; bb.getCenter(c); bb.getSize(sz); if (Math.max(sz.x, sz.z) > 8) continue;
    const isSt = st.some(p => Math.hypot(c.x - p[0], c.z - p[1]) < .9);
    if (Math.hypot(c.x - ic[0], c.z - ic[1]) < 3.7 || isSt) L.push({ o, y0: o.position.y, rx0: o.rotation.x, rz0: o.rotation.z, v0: o.visible, st: isSt });
  }
  return L;
}
// k: 0 where it was, 1 gone under; only the stones on its spoke with `st`
function pdIslSink(deg, k, st) {
  const S = PD.sg, ic = pdPolar(deg, 11.5);
  if (!st && S.burn && k > .02) for (const it of S.burn.items) if (it.vf == null && Math.hypot(it.o.position.x - ic[0], it.o.position.z - ic[1]) < 3.7) { it.vf = it.lv; it.lv = 99; it.o.visible = false; }
  for (const q of pdIslPieces(deg)) { if (st && !q.st) continue; const d = k * k * 30; q.o.position.y = q.y0 - d; q.o.rotation.x = q.rx0 + k * .12; q.o.rotation.z = q.rz0 - k * .08; q.o.visible = k < 1 && q.v0; }
}
function pdIslReset() { const S = PD.sg; if (!S) return; if (S.burn) for (const it of S.burn.items) if (it.vf != null) { it.lv = it.vf; it.vf = null; } if (!S.isk) return; for (const L of Object.values(S.isk)) for (const q of L) { q.o.position.y = q.y0; q.o.rotation.x = q.rx0; q.o.rotation.z = q.rz0; q.o.visible = q.v0; } }
// everything the fight draws: the fan, the crack, the slate, the rows, the strafe marks, the stones, the anchors, his
// shield, the beam, the big seam and the light down his back
function pdVfMesh() {
  const S = PD.sg, T = R3.T3; if (S.vfG) return S.vfG;
  const g = S.vfG = new T.Group(); S.root.add(g);
  const flat = (geo, col, op) => { const m = new T.Mesh(geo, pdMat('MeshBasicMaterial', { color: col, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; R3.ahead(m.material, 4); return m; };
  const glow = (col, op) => pdMat('MeshBasicMaterial', { color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending });
  // the fan: 6.5 m, 63°, pointing along +x of its group; the bar that runs across it
  const fan = new T.Group(); fan.add(flat(new T.CircleGeometry(6.5, 28, -.55, 1.1), 0xff7a2a, .3));
  const barP = new T.Group(), bar = new T.Mesh(new T.BoxGeometry(6.5, .1, .14), glow(0xffa05a, .95)); bar.position.set(3.25, .08, 0); barP.add(bar); fan.add(barP); fan.visible = false; g.add(fan);
  // the crack: a jagged white line on the ground and a ring round it
  const crack = new T.Group(), cm = glow(0xeef4ff, .9);
  [[-.9, .1, .5, .5], [-.45, -.1, .55, -.6], [0, .05, .5, .7], [.45, -.05, .55, -.5], [.9, .1, .45, .4]].forEach(([x, z, l, a]) => { const s = new T.Mesh(new T.BoxGeometry(l, .03, .06), cm); s.position.set(x, .04, z); s.rotation.y = a; crack.add(s); });
  const cr = flat(new T.RingGeometry(1.15, 1.25, 40), 0xeef4ff, .7); cr.position.y = .03; crack.add(cr); crack.visible = false; g.add(crack);
  // rows of rain: five strips across the far island
  const rows = []; for (let i = 0; i < 5; i++) { const m = flat(new T.PlaneGeometry(6.2, .95), 0xffb02a, 0); m.visible = false; g.add(m); rows.push(m); }
  // strafe marks on the bridge
  const marks = []; for (let i = 0; i < 4; i++) { const m = flat(new T.CircleGeometry(.42, 24), 0xffb02a, 0); m.visible = false; g.add(m); marks.push(m); }
  // the stones: plain stone like the island's own, their tops at the ground
  const sm = pdMat('MeshStandardMaterial', { color: 0x9a9182, roughness: .95 }), stones = PD_VF_ST.map(p => { const m = new T.Mesh(new T.CylinderGeometry(.55, .42, .5, 18), sm); m.position.set(p.x, -.25, p.z); m.visible = false; g.add(m); return m; });
  // the anchors: a dark post with a glowing crystal, and a thread of light from it to the seam
  const am = pdMat('MeshStandardMaterial', { color: 0x2b2d31, roughness: .5, metalness: .6 }), cm2 = glow(0xbfe6ff, .95);
  const anc = [0, 1, 2].map(() => { const a = new T.Group(); const p = new T.Mesh(new T.CylinderGeometry(.16, .24, 1.1, 10), am); p.position.y = .55; a.add(p); const c = new T.Mesh(new T.OctahedronGeometry(.3, 0), cm2); c.position.y = 1.35; a.add(c); a.userData.c = c; a.visible = false; g.add(a); const th = new T.Mesh(new T.CylinderGeometry(.02, .02, 1, 5, 1, true), glow(0xbfe6ff, .45)); th.visible = false; g.add(th); a.userData.th = th; return a; });
  const shield = new T.Mesh(new T.SphereGeometry(1.35, 24, 16), glow(0xdfeaff, .2)); shield.visible = false; g.add(shield);
  const beamP = new T.Group(), beam = new T.Mesh(new T.BoxGeometry(3.4, .09, .09), glow(0xb48cff, .95)); beam.position.x = 1.7; beamP.add(beam); beamP.visible = false; g.add(beamP);
  const seam = pdSeam(0, 0, 0, 3.4, g);
  Object.assign(S, { vfM: { fan, barP, crack, rows, marks, stones, anc, shield, beamP, seam } });
  return g;
}
// the light down his back while he flies, and the slate on his left arm
function pdVfGear(e) {
  if (e.vfBack) return; const T = R3.T3, gl = pdMat('MeshBasicMaterial', { color: 0xdfeaff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
  e.vfBack = []; for (const z of [-.09, .09]) { const s = new T.Mesh(new T.BoxGeometry(.012, .46, .03), gl); s.position.set(-.17, 1.32, z); e.body.add(s); e.vfBack.push(s); }
  const sl = new T.Mesh(new T.BoxGeometry(.13, .02, .09), pdMat('MeshBasicMaterial', { color: 0x3a3a3a })); sl.position.set(0, .02, 0); sl.scale.setScalar(1 / (M8 * e.o.scale.x)); e.arms[0].hd.add(sl); e.vfSlate = sl;
}
function pdVfStart(ph, x, z, hp) {
  const S = PD.sg, B = pdVgStart(x, z, hp); B.vf = 1; B.cr = 0; B.st = 'walk'; B.t = 0; B.cd = 1.6; B.alt = 0; B.ang = Math.atan2(z, x) * 180 / Math.PI; B.open = 0; B.last = '';
  pdVfMesh(); pdVfGear(S.ve);
  S.vf = { ph, atk: null, called: 0, broken: 0, bAng: 0, bIv: 0, strT: 1, beep: 0, c: ph === 4 ? PD_VF_SEAM : [0, 0], rim: ph === 4 ? 2 : PD_VF.rim };
  return B;
}
// a hit counts more while he's open (reloading, stuck after a dive, frozen), less otherwise; nothing through his shield
function pdVfMul(B) { return B.open > 0 ? PD_VF.hiK : PD_VF.loK; }
function pdVfClear() {
  const S = PD.sg, M = S.vfM, V = S.vf; if (!M) return;
  M.fan.visible = false; M.crack.visible = false; M.rows.forEach(r => { r.visible = false; }); M.marks.forEach(m => { m.visible = false; });
  if (V) V.atk = null; if (S.ve) { S.ve.beam.visible = false; S.ve.tell.material.opacity = 0; }
}
// the next attack: never the same one twice in a row, except his burst
// each of a phase's attacks once, in order, so they're all seen; then at random by weight, never the same twice but the burst
function pdVfPick(B, list) {
  const u = B.used || (B.used = {}), nw = list.find(([k]) => !u[k]); if (nw) { u[nw[0]] = 1; return nw[0]; }
  const ok = list.filter(([k]) => k === 'burst' || k !== B.last), W = ok.reduce((s, [, w]) => s + w, 0); let r = Math.random() * W; for (const [k, w] of ok) if ((r -= w) <= 0) return k; return ok[0][0];
}
function pdVfStep(dt, busy) {
  const S = PD.sg, B = S.boss, e = S.ve, V = S.vf; if (!B || !e || !V) return;
  const D = pdDiff(); B.flash = Math.max(0, B.flash - dt); B.iv = Math.max(0, (B.iv || 0) - dt); B.open = Math.max(0, B.open - dt); V.bIv -= dt;
  if (!busy && !B.out && !B.dead) {
    if (B.frz > 0) {
      // Wukong's freeze: whatever he was doing stops, and in the air he drops to the ground for a moment
      B.frz -= dt; if (V.atk) pdVfClear(); B.st = 'stun'; B.open = Math.max(B.open, .3);
      if (B.alt > 0) B.alt = Math.max(0, B.alt - dt * 9);
      if (B.frz <= 0) { B.st = V.ph === 2 ? 'rise' : 'walk'; B.t = 0; B.cd = 1.2; }
    } else if (V.ph === 1 || V.ph === 4) pdVf1(dt, B, D);
    else if (V.ph === 'br') pdVfBridge(dt, B, D);
    else if (V.ph === 2) pdVf2(dt, B, D);
    else if (V.ph === 'st') pdVfStones(dt, B, D);
    else if (V.ph === 3) pdVf3(dt, B, D);
    if (V.ph === 4 && B.hp <= 0) B.dead = true;
  }
  pdVfFall();
  pdVgFx(dt, busy);
  if (B.out) { pdSeamStep(S.vfM.seam, dt); return; }
  pdVgPose(dt);
  // in the air: legs together, arms out, and the frame's seams lit down his back
  const fly = Math.min(1, B.alt / 1.2), sk = (V.ph === 1 || V.ph === 4) && B.st === 'seam' ? Math.max(.001, 1 - Math.min(1, B.t / .35)) : 1;
  e.o.position.y += B.alt + (fly > 0 && !RM ? Math.sin(G.time * 2) * .12 * fly : 0); e.o.scale.setScalar((e.o.userData.s0 || (e.o.userData.s0 = e.o.scale.x)) * sk); e.o.visible = sk > .01 && !(B.st === 'seam' && B.t > .35 && B.t < B.tw);
  if (fly > 0) { e.legs[0].rotation.z = e.legs[1].rotation.z = -.15 * fly; if (B.st !== 'stun') { e.arms[0].a.rotation.z = .9; } e.body.rotation.z = .15 * fly; }
  for (const s of e.vfBack) s.material.opacity = Math.max(fly, B.st === 'lift' ? 1 : 0) * (RM ? .9 : .7 + Math.sin(G.time * 9) * .2);
  e.vfSlate.material.color.setHex(B.open > 0 && (RM || Math.sin(G.time * 18) > -.3) ? 0xffd36a : 0x3a3a3a);
  const M = S.vfM; M.shield.visible = !!B.shield && !B.out; if (B.shield) { M.shield.position.set(B.x, pdMlGround(B.x, B.z) + B.alt + 1.1, B.z); M.shield.material.opacity = RM ? .22 : .18 + Math.sin(G.time * 3) * .05; }
  pdSeamStep(M.seam, dt);
}
// Leo off the stones or the bridge: back to where that crossing starts, unhurt
function pdVfFall() {
  const S = PD.sg, V = S.vf; if (!V || PD.hop || !PD.free || G.scene) return;
  if (V.ph === 'st' && Math.hypot(PD.x, PD.z) < 6.6 && PD.free) pdVfBack('Back to the stones');
  if ((V.ph === 'st' || V.ph === 'br') && !pdOkBase(PD.x, PD.z)) pdVfBack(V.ph === 'st' ? 'The stone went. Back to the start' : 'Knocked off. Back to the start of the bridge');
}
function pdVfBack(msg) {
  const S = PD.sg, V = S.vf, fd = $('fade'); S.mv = null; PD.hop = null; AU.sfx('whoosh', .5);
  const [x, z, tx, tz] = V.ph === 'st' ? [...pdVfStStart(), PD_VF_SEAM[0], PD_VF_SEAM[1]] : [...pdPolar(-90, 4.1), PD_VF_FAR[0], PD_VF_FAR[1]];
  if (!RM) { fd.classList.add('on'); setTimeout(() => fd.classList.remove('on'), 350); }
  pdFree(x, z, Math.atan2(-(tx - x), -(tz - z))); toast(msg, 2.2);
}
const pdVfStStart = () => { const dx = PD_VF_SEAM[0] - PD_VF_FAR[0], dz = PD_VF_SEAM[1] - PD_VF_FAR[1], L = Math.hypot(dx, dz); return [PD_VF_FAR[0] + dx / L * 2.4, PD_VF_FAR[1] + dz / L * 2.4]; };
// phase 1 (and the last of him, phase 4): on foot round the hub's rim
function pdVf1(dt, B, D) {
  const S = PD.sg, V = S.vf, M = S.vfM, e = S.ve, hand = () => pdWp(e.arms[1].hd), [cx, cz] = V.c, rim = V.rim; B.t += dt;
  if (B.st === 'walk' || B.st === 'stun') {
    // he keeps to the rim, round towards the far side of the hub from Leo (on the seam island, to Leo's side instead,
    // so the island's tablet in the middle isn't between them)
    B.st = 'walk'; const lp = Math.atan2(PD.z - cz, PD.x - cx) * 180 / Math.PI, la = V.ph === 4 ? lp + (((B.ang - lp + 540) % 360) - 180 >= 0 ? 95 : -95) : lp + 180, d = ((la - B.ang + 540) % 360) - 180, step = Math.sign(d) * Math.min(Math.abs(d), PD_VG.sp * D.vs * dt / rim * 57.3);
    if (Math.abs(d) > 25) { B.ang += step; B.walk += dt * 8; const [px, pz] = pdPolar(B.ang, rim), nx = cx + px, nz = cz + pz; B.yaw = pdYaw(nx - B.x, nz - B.z); B.x = nx; B.z = nz; B.st = 'move'; }
    B.cd -= dt;
    if (B.cd <= 0) {
      const k = pdVfPick(B, [['burst', 3], ['sweep', 1.5], ['seam', 1.2]]); B.last = k; B.t = 0; V.atk = k;
      if (k === 'burst') { B.st = 'aim'; B.tw = pdVfTw(1.3); B.lock = null; AU.voice(330, B.tw, 'triangle', .035, 660); if (!S.vfTold1++) pdBark('Red line: step out of it before it fires', 3.2); }
      else if (k === 'sweep') { B.st = 'fan'; B.tw = pdVfTw(1.1); M.fan.visible = true; M.barP.visible = false; M.fan.position.set(B.x, pdMlGround(B.x, B.z) + .05, B.z); M.fan.rotation.y = pdYaw(PD.x - B.x, PD.z - B.z); AU.voice(150, B.tw, 'sawtooth', .03, 300); if (!S.vfTold2++) pdBark('The fan: jump or slide over the bar', 3.2); }
      else {
        // his seam step: the crack shows where he'll come out, on the rim, to one side of Leo
        const la2 = Math.atan2(PD.z - cz, PD.x - cx) * 180 / Math.PI + (Math.random() < .5 ? 70 : -70), q = pdPolar(la2, rim); B.to = [cx + q[0], cz + q[1]]; B.st = 'seam'; B.tw = pdVfTw(1.2);
        M.crack.visible = true; M.crack.position.set(B.to[0], pdMlGround(B.to[0], B.to[1]), B.to[1]); M.crack.rotation.y = Math.random() * 3;
        const s = M.seam; s.m.position.set(B.x, 1.15 + pdMlGround(B.x, B.z), B.z); s.m.scale.y = 1; s.to = .6; s.l.position.set(B.x, 1.5, B.z); AU.voice(900, B.tw, 'sine', .03, 1300); if (!S.vfTold3++) pdBark('White crack: that’s where he comes out', 3);
      }
    } else if (B.st !== 'move') B.st = 'walk';
    if (B.st === 'move' && B.cd > 0) B.st = 'walk';
    return;
  }
  if (B.st === 'aim') {
    // the red line follows Leo, then holds still for the last moment before he fires
    const hold = Math.min(.4, B.tw * .3);
    if (B.t >= B.tw - hold && !B.lock) { B.lock = pdLeoP(); AU.sfx('swap', .5); }
    e.beam.visible = true; e.beam.material.opacity = B.lock ? .95 : .3 + Math.min(1, B.t / B.tw) * .4; pdBeam(e.beam, hand(), B.lock || pdLeoP());
    e.tell.material.opacity = .25 + Math.min(1, B.t / B.tw) * .6; e.tell.position.set(B.x, pdMlGround(B.x, B.z) + .03, B.z);
    if (B.t >= B.tw) { B.st = 'fire'; B.t = 0; B.k = 0; e.beam.visible = false; }
    return;
  }
  if (B.st === 'fire') {
    if (B.t >= B.k * .16) { const h = hand(), L = B.lock, dx = L[0] - h[0], dy = L[1] - h[1], dz = L[2] - h[2], n = Math.hypot(dx, dy, dz) || 1; pdSgBolt(h, [h[0] + dx / n * 30, h[1] + dy / n * 30, h[2] + dz / n * 30], { far: true, sp: 24, vg: 1 }); AU.sfx('shot', .5); B.k++; }
    if (B.k >= 3) { B.st = 'reload'; B.t = 0; B.open = PD_VF.open; e.tell.material.opacity = 0; AU.sfx('swap', .6); if (!S.vfTold4++) pdBark('He’s reloading. His slate’s lit: now', 2.6); }
    return;
  }
  if (B.st === 'reload') { if (B.t >= PD_VF.open) { B.st = 'walk'; B.t = 0; B.cd = (1.4 + Math.random()) / D.vs; V.atk = null; } return; }
  if (B.st === 'fan') {
    // the fan turns towards Leo (slowly), then the bar runs across it
    const want = pdYaw(PD.x - B.x, PD.z - B.z); M.fan.rotation.y += angDiff(M.fan.rotation.y, want) * Math.min(1, dt * 1.6); B.yaw = M.fan.rotation.y;
    M.fan.children[0].material.opacity = .18 + Math.min(1, B.t / B.tw) * .3;
    if (B.t >= B.tw) { B.st = 'sweep'; B.t = 0; B.hit = false; M.barP.visible = true; AU.sfx('whoosh', .8); }
    return;
  }
  if (B.st === 'sweep') {
    const k = Math.min(1, B.t / .45), a = -.55 + k * 1.1; M.barP.rotation.y = a;
    // where Leo is in the fan, and whether the bar's on him (and he isn't over it)
    const dx = PD.x - B.x, dz = PD.z - B.z, d = Math.hypot(dx, dz), la = angDiff(M.fan.rotation.y, pdYaw(dx, dz));
    if (!B.hit && d < 6.5 && Math.abs(la - a) < .14 && !pdVfDodging()) { B.hit = true; pdSgHurt(12, 'sweep'); }
    if (k >= 1) { M.fan.visible = false; B.st = 'walk'; B.t = 0; B.cd = (1.1 + Math.random() * .8) / D.vs; V.atk = null; }
    return;
  }
  if (B.st === 'seam') {
    if (B.t >= B.tw) {
      // out of the crack: anyone standing on it is knocked back
      M.crack.visible = false; const [x, z] = B.to; B.x = x; B.z = z; B.ang = Math.atan2(z - cz, x - cx) * 180 / Math.PI; M.seam.to = 0; AU.sfx('stamp', .6);
      const s = M.seam; s.m.position.set(x, 1.15 + pdMlGround(x, z), z); s.k = .6; s.to = 0;
      if (Math.hypot(PD.x - x, PD.z - z) < 1.25 && !pdVfDodging()) { pdSgHurt(10, 'seam'); const d = Math.hypot(PD.x - x, PD.z - z) || 1, nx = PD.x + (PD.x - x) / d * .9, nz = PD.z + (PD.z - z) / d * .9; if (pdOkMl(nx, nz)) { PD.x = nx; PD.z = nz; } }
      B.st = 'walk'; B.t = 0; B.cd = .6; B.last = 'seam'; V.atk = null;
    } else if (B.t > .35) M.seam.to = 0;
    return;
  }
}
// the staff bridge: he hovers over the far island and strafes the bridge
function pdVfBridge(dt, B, D) {
  const S = PD.sg, V = S.vf, M = S.vfM, b = S.br[0]; B.t += dt;
  B.la = (B.la || 0) + dt * .6; B.x = PD_VF_FAR[0] + Math.cos(B.la) * 1.6; B.z = PD_VF_FAR[1] + Math.sin(B.la) * 1.6; B.alt += (PD_VF.alt - B.alt) * Math.min(1, dt * 2); B.st = 'hover';
  if (!b) return;
  const onB = pdOnPlat(PD.x, PD.z, b) || Math.hypot(PD.x, PD.z) > 3.4 && Math.hypot(PD.x - PD_VF_FAR[0], PD.z - PD_VF_FAR[1]) > 2.8;
  if (!V.str) {
    if (onB) V.strT -= dt; else V.strT = Math.min(V.strT, 1);
    if (V.strT <= 0) {
      // the marks, all at once, then landing from the far end; the next run uses the other places, so there are gaps
      const alt = (V.strN = (V.strN || 0) + 1) % 2, fr = alt ? [.95, .66, .37, .08] : [.82, .53, .24], tw = pdVfTw(.8);
      V.str = fr.map((f, i) => ({ x: b.ax + (b.bx - b.ax) * f, z: b.az + (b.bz - b.az) * f, t: tw + i * .18, m: M.marks[i] }));
      for (const q of V.str) { q.m.visible = true; q.m.position.set(q.x, .1, q.z); q.m.material.opacity = .35; q.m.scale.setScalar(1); }
      AU.voice(500, tw, 'square', .02, 760); V.atk = 'strafe'; if (!S.vfTold5++) pdBark('He’s strafing it. Stop short, or run through the gaps', 3.2);
    }
    return;
  }
  let left = 0;
  for (const q of V.str) {
    if (q.t == null) continue; q.t -= dt; left++;
    q.m.material.opacity = q.t > 0 ? .3 + (RM ? .3 : Math.abs(Math.sin(G.time * 10)) * .35) : .9;
    if (q.t <= 0 && !q.done) { q.done = true; AU.sfx('shot', .35); pdSgShard(q.x, .3, q.z, 3, 0xffb02a); if (Math.hypot(PD.x - q.x, PD.z - q.z) < .55 && !pdVfDodging() && PD.free) { pdSgHurt(8, 'strafe'); if (S.hp > 0) pdVfBack('Knocked off. Back to the start of the bridge'); } }
    if (q.t < -.25) { q.m.visible = false; q.t = null; }
  }
  if (!left) { V.str = null; V.strT = 2.4 / D.vs; V.atk = null; }
}
// phase 2: in the air over the far island
function pdVf2(dt, B, D) {
  const S = PD.sg, V = S.vf, M = S.vfM; B.t += dt; const [cx, cz] = PD_VF_FAR;
  if (B.st === 'rise' || B.st === 'stun') { B.st = 'rise'; B.alt = Math.min(PD_VF.alt, B.alt + dt * 4); if (B.alt >= PD_VF.alt) { B.st = 'loop'; B.t = 0; } return; }
  if (B.st === 'loop' || B.st === 'hover') {
    B.st = 'loop'; B.la = (B.la || 0) + dt * .7; const tx = cx + Math.cos(B.la) * 2, tz = cz + Math.sin(B.la) * 2; B.yaw = pdYaw(tx - B.x, tz - B.z); B.x += (tx - B.x) * Math.min(1, dt * 3); B.z += (tz - B.z) * Math.min(1, dt * 3);
    B.alt += (PD_VF.alt - B.alt) * Math.min(1, dt * 2); B.cd -= dt;
    if (B.cd <= 0) {
      const opts = [['dive', 2], ['rain', 1.2]]; if (!V.called && B.hp < (PD_VG.half + pdVgP3()) / 2) opts.push(['call', 9]);
      const k = pdVfPick(B, opts); B.last = k; B.t = 0; V.atk = k;
      if (k === 'dive') {
        // the ring where Leo is now, kept on the island
        let x = PD.x, z = PD.z; const d = Math.hypot(x - cx, z - cz); if (d > 1.4) { x = cx + (x - cx) / d * 1.4; z = cz + (z - cz) / d * 1.4; }
        B.to = [x, z]; B.st = 'dive'; B.tw = pdVfTw(1.2); B.ring = pdSgTele(x, z, 1.6, B.tw, 0xff8a2a); AU.voice(120, B.tw, 'sawtooth', .04, 60); if (!S.vfTold6++) pdBark('The ring: get out of it. Then he’s stuck', 3);
      } else if (k === 'rain') {
        const a = Math.random() * Math.PI, ux = Math.cos(a), uz = Math.sin(a), wx = -uz, wz = ux, tw = pdVfTw(.9);
        V.rain = M.rows.map((m, i) => { const off = (i - 2) * 1.2; m.visible = true; m.position.set(cx + wx * off, .06, cz + wz * off); m.rotation.set(-Math.PI / 2, 0, -a); m.material.opacity = .3; return { m, off, t: tw + i * .75, wx, wz }; });
        B.st = 'rain'; AU.voice(700, .6, 'square', .02, 400); if (!S.vfTold7++) pdBark('Rows. Stand in one that’s already come down', 3.2);
      } else {
        V.called = 1; B.st = 'call'; for (const a of [0, 180]) { const [x, z] = pdPolar(a + Math.atan2(PD.z - cz, PD.x - cx) * 57.3 + 90, 2.2); pdSgSpawn('reg', cx + x, cz + z); }
        AU.sfx('whoosh'); pdBark('He’s called two of them', 2.4);
      }
    }
    return;
  }
  if (B.st === 'dive') {
    const [x, z] = B.to; B.x += (x - B.x) * Math.min(1, dt * 4); B.z += (z - B.z) * Math.min(1, dt * 4);
    if (B.t >= B.tw) { B.alt = Math.max(0, B.alt - dt * 30); if (B.alt <= 0) { B.x = x; B.z = z; AU.sfx('crash', .9); haptic(80); if (!RM) S.kick += .06; pdPuff(x, .3, z); if (Math.hypot(PD.x - x, PD.z - z) < 1.6 && !pdVfDodging()) pdSgHurt(18, 'dive'); B.st = 'ground'; B.t = 0; B.open = 2; V.atk = null; } }
    return;
  }
  if (B.st === 'ground') { if (B.t >= 2) { B.st = 'rise'; B.t = 0; B.cd = (1.4 + Math.random() * .6) / D.vs; } return; }
  if (B.st === 'rain') {
    let left = 0;
    for (const r of V.rain) {
      if (r.t == null) continue; r.t -= dt;
      if (r.t > 0) { left++; r.m.material.opacity = .25 + (RM ? .3 : Math.abs(Math.sin(G.time * 9)) * .35); r.m.material.color.setHex(0xffb02a); continue; }
      if (!r.done) {
        r.done = true; AU.sfx('crash', .3); r.m.material.color.setHex(0x8a7a60); r.m.material.opacity = .25;
        const off = (PD.x - cx) * r.wx + (PD.z - cz) * r.wz; if (Math.abs(off - r.off) < .5 && Math.hypot(PD.x - cx, PD.z - cz) < 3 && !pdVfDodging()) pdSgHurt(12, 'rain');
      }
      if (r.t < -1.4) { r.m.visible = false; r.t = null; } else left++;
    }
    if (!left) { B.st = 'loop'; B.t = 0; B.cd = (1.6 + Math.random() * .8) / D.vs; V.atk = null; V.rain = null; }
    return;
  }
  if (B.st === 'call') { B.alt = Math.min(PD_VF.alt + 1.5, B.alt + dt); if (B.t > 3) { B.st = 'loop'; B.cd = 2.5; V.atk = null; } return; }
}
// where stone i is in its 4.2 s cycle: up with a red ring until 1.2, down until 2.6, then up. The wave runs on ahead
// of Leo (stone 0 first), so each one goes just after he's stepped off it, if he keeps going
const pdVfStU = i => (((PD.sg.vf.stT || 0) - i * 1.4) % 4.2 + 4.2) % 4.2;
// the stepping stones to the seam island: each drops in turn, a red ring on it first; he waits over the seam island
function pdVfStones(dt, B) {
  const S = PD.sg, V = S.vf, M = S.vfM; V.stT = (V.stT || 0) + dt;
  const tx = PD_VF_SEAM[0] + Math.cos(-150 * Math.PI / 180) * 3.6, tz = PD_VF_SEAM[1] + Math.sin(-150 * Math.PI / 180) * 3.6; B.x += (tx - B.x) * Math.min(1, dt * 1.2); B.z += (tz - B.z) * Math.min(1, dt * 1.2); B.alt += (2.6 - B.alt) * Math.min(1, dt * 2); B.st = 'hover';
  for (let i = 0; i < 3; i++) {
    const p = S.vfSt[i], u = pdVfStU(i), m = M.stones[i];
    const warn = u < 1.2, down = u >= 1.2 && u < 2.6;
    if (warn && !p.w) { p.w = 1; pdSgTele(p.x, p.z, .62, 1.2, 0xff4a3a); AU.voice(260, .5, 'triangle', .02, 180); }
    if (!warn) p.w = 0;
    if (down && p.up) { p.up = false; AU.sfx('crash', .3); }
    if (!down && !p.up) p.up = true;
    m.position.y += ((p.up ? -.25 : -1.6) - m.position.y) * (RM ? 1 : Math.min(1, dt * 7));
  }
  // the far island trembling as it goes
  if (!RM) for (const q of pdIslPieces(-90)) if (!q.st) { q.o.rotation.x = q.rx0 + Math.sin(G.time * 13 + q.y0) * .006; q.o.rotation.z = q.rz0 + Math.cos(G.time * 11) * .006; }
}
// phase 3: the anchors, the shield, the beam
function pdVf3(dt, B, D) {
  const S = PD.sg, V = S.vf, M = S.vfM, [cx, cz] = PD_VF_SEAM; B.t += dt;
  if (B.st === 'fall') {
    // the last anchor's gone: down onto the island
    const [x, z] = B.to; B.x += (x - B.x) * Math.min(1, dt * 3); B.z += (z - B.z) * Math.min(1, dt * 3); B.alt = Math.max(0, B.alt - dt * 6);
    if (B.alt <= 0) { B.st = 'down'; AU.sfx('crash', .8); if (!RM) S.kick += .05; pdPuff(x, .3, z); }
    return;
  }
  if (B.st === 'down') return;
  B.st = 'hover'; B.yaw = pdYaw(cx - B.x, cz - B.z);
  // the beam round the island, at his waist height for Leo
  const sp = (.55 + V.broken * .28) * D.vs, a0 = V.bAng; V.bAng += sp * dt; M.beamP.visible = true; M.beamP.position.set(cx, pdMlGround(cx, cz) + 1.0, cz); M.beamP.rotation.y = V.bAng;
  const dx = PD.x - cx, dz = PD.z - cz, r = Math.hypot(dx, dz), la = pdYaw(dx, dz), ahead = ((la - a0) % 6.2832 + 6.2832) % 6.2832;
  if (r < 3.4 && ahead <= sp * dt + .02 && V.bIv <= 0 && !pdVfDodging() && PD.free) { V.bIv = .9; pdSgHurt(14, 'beam'); }
  if (r < 3.4 && ahead < .7 && ahead > sp * dt && (V.beep -= dt) <= 0) { V.beep = .25; AU.voice(440 + (.7 - ahead) * 600, .08, 'sine', .02); }
  for (const a of V.anc) if (a.on) { a.g.userData.c.rotation.y += RM ? 0 : dt * 1.4; pdBeam(a.g.userData.th, [a.x, 1.35, a.z], [B.x, pdMlGround(B.x, B.z) + B.alt + 1.4, B.z]); }
}
// an anchor hit (by a shot, n = 1) or broken outright (by the staff)
function pdVfAnc(i, n) {
  const S = PD.sg, V = S.vf, B = S.boss, a = V && V.anc[i]; if (!a || !a.on) return;
  a.hp -= n; pdSgShard(a.x, 1.35, a.z, 2, 0xbfe6ff); AU.sfx('hit', .4);
  if (a.hp > 0) return;
  a.on = false; a.g.visible = false; a.g.userData.th.visible = false; V.broken++; pdPuff(a.x, 1.2, a.z); pdSgShard(a.x, 1.3, a.z, 8, 0xbfe6ff); AU.sfx('crash', .7); haptic(60); if (!RM) pdFlash();
  B.hp = Math.max(pdVfLast(), B.hp - Math.round((pdVgP3() - pdVfLast()) / 3)); B.flash = .2;
  if (V.broken < 3) { pdBark(V.broken === 1 ? 'One down. His beam’s quicker' : 'One left', 2.4); return; }
  // the last one: the seam shuts, his shield goes and so does he
  B.shield = false; S.vfM.seam.to = 0; B.st = 'fall'; B.t = 0; S.vfM.beamP.visible = false;
  const d = Math.hypot(B.x - PD_VF_SEAM[0], B.z - PD_VF_SEAM[1]) || 1; B.to = [PD_VF_SEAM[0] + (B.x - PD_VF_SEAM[0]) / d * 1.6, PD_VF_SEAM[1] + (B.z - PD_VF_SEAM[1]) / d * 1.6];
}
// Wukong's staff on the seam island: the nearest anchor in front of Leo, out to 7 m
function pdVfStaff() {
  const S = PD.sg, V = S.vf, M = PD.ml, fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw); let best = -1, bd = 7;
  V.anc.forEach((a, i) => { if (!a.on) return; const dx = a.x - PD.x, dz = a.z - PD.z, d = Math.hypot(dx, dz); if (d < bd && (dx * fx + dz * fz) / (d || 1) > .4) { bd = d; best = i; } });
  if (best < 0) { toast('Face an anchor, closer', 1.6); return false; }
  const a = V.anc[best]; pdStaffLay(PD.x + fx * .4, 1.1 + pdMlGround(PD.x, PD.z), PD.z + fz * .4, a.x, 1.3, a.z); M.staffTo = 1; S.stfT = .7;
  bark('wukong', '长！ <i>Cháng!</i>', 1.8); pdVfAnc(best, 99); return true;
}
// the anchors round the seam island, and the stones (S.vfSt, walkable while they're up)
function pdVfAnchors() {
  const S = PD.sg, V = S.vf, M = S.vfM, [cx, cz] = PD_VF_SEAM;
  V.anc = [90, 210, 330].map((deg, i) => { const [x, z] = pdPolar(deg + 30, 2), g = M.anc[i]; g.visible = true; g.position.set(cx + x, pdMlGround(cx + x, cz + z), cz + z); g.userData.th.visible = true; return { x: cx + x, z: cz + z, hp: 5, on: true, g }; });
}
function pdVfStonesOn(on) {
  const S = PD.sg, M = pdVfMesh() && S.vfM; S.vfSt = on ? PD_VF_ST.map(p => ({ ...p, up: true, w: 0 })) : null;
  M.stones.forEach(m => { m.visible = !!on; m.position.y = on ? -.25 : -1.6; });
}
// is (x, z) on one of the fight's own pieces of ground (the stones while they're up)?
const pdVfGround = (x, z) => { const S = PD.sg; return !!(S && S.vfSt && S.vfSt.some(p => p.up && pdOnPlat(x, z, p))); };
// Leo's shots at the anchors, and the shield in front of him
function pdVfRay(r, best) {
  const S = PD.sg, V = S.vf, B = S.boss;
  if (V && V.anc) V.anc.forEach((a, i) => { if (!a.on) return; const t = pdRaySph(r, [a.x, 1.25, a.z], .42); if (t > 0 && (!best || t < best.t)) best = { t, boss: 1, part: 'anc', i }; });
  if (B && B.shield) { const t = pdRaySph(r, [B.x, pdMlGround(B.x, B.z) + B.alt + 1.1, B.z], 1.35); if (t > 0 && (!best || t < best.t || best.boss && best.part !== 'anc')) best = { t, boss: 1, part: 'seal' }; }
  return best;
}
// his body, wherever he is (in the air too)
function pdVfBody(r, B) {
  const gy = pdMlGround(B.x, B.z) + B.alt; let best = null;
  for (const [part, hy, rr] of [['head', 1.68, .15], ['body', 1.32, .28], ['body', .98, .26], ['body', .55, .22]]) { const t = pdRaySph(r, [B.x, gy + hy, B.z], rr); if (t > 0 && (!best || t < best.t)) best = { t, boss: 1, part }; }
  return best;
}
// the fight's ground, crates and helpers, set for each phase; Vox stays back on the hub from the bridge on
function pdVfSet(ph) {
  const S = PD.sg, F = PD.ruf; for (const b of S.obs) S.root.remove(b.g); S.obs = []; pdVfMesh();
  const cr = ph === 1 ? PD_VG_CR : ph === 2 ? [[PD_VF_FAR[0] + 1.3, PD_VF_FAR[1] + .9]] : ph === 3 || ph === 4 ? [[PD_VF_SEAM[0] + 1.2, PD_VF_SEAM[1] + .9]] : [];
  S.crates.forEach((c, i) => { const p = cr[i]; c.g.visible = !!p; if (!p) return; c.x = p[0]; c.z = p[1]; c.g.position.set(c.x, pdMlGround(c.x, c.z), c.z); c.cd = 0; });
  [30, 150, 270, 90].forEach((deg, i) => pdSgLantern(i, ...pdPolar(deg + 15, 4.4)));
  S.crHeal = true; S.hzRate = 0; S.hzT = null; S.noVox = ph !== 1;
  if (S.noVox && F) { F.x = -1.6; F.z = 3.2; F.tgt = null; F.crW = 1; }
  // the stones on the far island's spoke go when he takes off; the far island itself goes before the seam
  S.vfTorn = ph === 1 || ph === 4 ? null : -90; S.vfGone = ph === 3 || ph === 4 ? -90 : null; pdIslReset();
  if (S.vfTorn) pdIslSink(-90, 1, true); if (S.vfGone) pdIslSink(-90, 1);
  pdSgRenav();
}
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
  // checkpoint 20: just the two scenes after the credits (for the tests)
  if (cp >= 20) { fd.classList.add('on'); await pdPost(run); if (PD.run !== run) return; fd.classList.remove('on'); stampTo(showMenu); return; }
  pdMlInit(); const M = PD.ml, W = M.wk; pdMlReset();
  PD.mark = null; PD.markBack = null; for (const g of PD.markHid || []) g.visible = true; PD.markHid = [];
  PD.sc = M.root; PD.where = 'ml'; PD.area = 'ml'; PD.gy = 0; PD.hop = null; PD.stampT = 0; PD.task = '';
  M.root.add(F.e.o); F.gy = 0; F.hold = 0; F.tgt = null; F.crW = 0; F.cr = 0;
  const S = pdSgInit(); pdSgSetClear(); pdSgReset(); pdSgShow(false); S.on = true; S.boss = null; S.crHeal = false; S.mode = 'gun'; S.warm = false; S.keepStaff = false; S.aft = null; S.drag = null; PD.roll = 0; pdBlur(false); if (S.tree) S.tree.g.visible = false;
  if (S.ve) { S.ve.o.visible = false; S.ve.tell.material.opacity = 0; S.ve.beam.visible = false; }
  W.o.rotation.set(0, 0, 0); W.ko = false; W.koZ = null; W.o.visible = true; pdWkCloud(true); $('sgHurt').classList.remove('bl');
  // what the end of the last run left: the crack, the two holding Vox, Vox hanging, his island sunk
  if (S.crack) S.crack.visible = false; for (const g of S.grab || []) g.e.o.visible = false; S.voxHeld = false; S.voxSunk = false; S.wkAt = null; if (PD.ruf) PD.ruf.hang = null; pdVoxIslReset();
  M.seams.forEach(s => { s.to = s.k = 1; });
  const wsay = (zh, py, en) => say('wukong', pdWk(zh, py, en));
  const night = [.12, .45, .58, .7, .82, .9, .95, .95][Math.min(cp, 7)]; pdSgNight(night, true);
  // how far the island has come apart by this checkpoint, and whether rocks are falling
  pdSgDecay(cp < 4 ? 0 : cp < 5 ? 1 : cp < 6 ? 2 : 3, true); S.hzRate = 0; S.hzT = null;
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
    await pdScene('c5-dusk', async () => {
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
    // the first push comes through the thinnest barricade Leo built: a weak one is broken open, a bare mark is already open
    const wk = pdWeak();
    if (wk.even) pdSgWave(pdSgMix([m30, mN], [['reg', 3]], 1.4));
    else {
      const wb = S.obs.find(b => b.mark === wk.i); if (wb) pdSgBarHit(wb, wk.rows[wk.i] ? 30 : 100);
      pdBark(wk.rows[wk.i] ? 'They went straight for the thin one' : 'Nothing at that mark. They’re walking through it', 3.5);
      pdSgWave(pdSgMix([wk.pt, wk.pt, wk.i === 2 ? m30 : mN], [['reg', 3 + (wk.rows[wk.i] ? 0 : 1)]], 1.4));
    }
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
    pdSgWave(pdSgMix([m0, m30, mN], [['reg', 3], ['shield', 1], ['runner', 1], ['marksman', 1]], 1.4));
    let told = false, toldM = false;
    await until(() => {
      if (!told && pdSgLive().some(a => a.kind === 'shield')) { told = true; pdBark('Shield. Get round its side, or freeze it and go round', 3.5); }
      else if (!toldM && pdSgLive().some(a => a.kind === 'marksman' && a.aim > 0)) { toldM = true; pdBark('Red line. That one’s aiming at you. Put a barricade between you', 3.8); }
      return pdSgClear();
    });
    if (PD.run !== run) return;
    checkpoint(1); cp = 1;
  }
  if (cp < 2) {
    // more seams than the road can hold: back to the hub across the islands, the long way, to the lookout's staff
    pdSgReset({ pwN: 3 }); pdSgCp0Set(true); pdSgNight(.42);
    PD.x = 32.6; PD.z = 0; const st = pdPolar(30, 33); fd.classList.remove('on');
    F.x = st[0] - .8; F.z = st[1] - 1; W.x = st[0] + .6; W.z = st[1] - .8;
    await pdScene('c5-seams', async () => {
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
    await pdScene('c5-far', async () => {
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
    await pdScene('c5-hub', async () => {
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
    // the island's coming apart under them: the far islands go down, and rocks fall out of the torn sky
    pdSgDecay(1); S.hzRate = 8;
    for (const [w, kinds] of [[0, [['reg', 4], ['runner', 2]]], [1, [['reg', 3], ['shield', 2], ['sealer', 1], ['runner', 1], ['brute', 1]]], [2, [['reg', 3], ['shield', 2], ['sealer', 2], ['runner', 2], ['brute', 1], ['marksman', 2]]]]) {
      pdSgWave(pdSgMix(isl, kinds, 1.5)); if (w) pdBark(['', 'From every island now', 'That’s all of them. The last of them'][w], 3);
      if (!w) setTimeout(() => { if (PD.on && PD.run === run) pdBark('The far islands are going under. Watch for the red rings. Things are falling', 4); }, 2500);
      let toldB = false;
      await until(() => { if (!toldB && pdSgLive().some(a => a.kind === 'brute')) { toldB = true; pdBark('The big one. When its ring shows, roll out. Hit it while it gets back up', 4); } return pdSgClear(); });
      if (PD.run !== run) return;
      pdSgNight(.7 + w * .04); await wait(1.2);
    }
    checkpoint(4); cp = 4;
  }
  if (cp < 5) {
    // Assessor Vance steps out of a seam on the far side of the hub. No cover now: the barricades are gone, the crates stay
    pdSgReset({ pwN: 5 }); pdSgNight(.82); pdSgDecay(2);
    PD.x = .4; PD.z = 2.6; F.x = -1.6; F.z = 3.2; W.x = 1.9; W.z = 2.4; fd.classList.remove('on');
    const V = pdVfStart(1, 0, -4.5); pdVfSet(1); V.st = 'in'; S.ve.o.visible = false;
    await pdScene('c5-vance', async () => {
      pdLeoMark('vance in', .4, 3.4, 0, -3);
      pdShot(...pdOts(pdLA(), { x: 0, z: -3.0, h: 1.86 }));
      M.seams.forEach(s => { s.to = 0; }); const big = S.seam[0]; big.m.position.set(0, 1.15 + pdMlGround(0, -4.5), -4.5); big.m.rotation.y = 0; big.to = 1; big.close = null; AU.sfx('whoosh');
      await wait(RM ? .3 : 1.4);
      // he walks out of it, unhurried, onto the rim
      S.ve.o.visible = true; V.x = 0; V.z = -4.5; V.yaw = pdYaw(0, 1);
      await pdTween(RM ? .05 : 1.3, k => { V.z = -4.5 + k * .3; V.walk += .25; V.st = 'move'; pdVgPose(0); });
      [V.x, V.z] = pdPolar(-90, PD_VF.rim); V.ang = -90; V.st = 'stand'; pdVgPose(0); big.to = 0;
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.86 }, 3));
      caption('Assessor Vance', 'Registry, retrievals');
      await say('vance', 'Leo. The file with the hole in it.');
      pdShot(...pdOts({ x: V.x, z: V.z, h: 1.86, o: S.ve.o }, pdLA(), 3));
      await say('leo', 'It’s paid. All of it.');
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.86 }, 3));
      await say('vance', 'Paid isn’t closed.');
      pdShot(...pdOts(pdLA(), { x: W.x, z: W.z, h: 1.5, o: W.o }, 3));
      await wsay('又一个无聊的。', 'Yòu yí ge wúliáo de.', 'Another boring one.');
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.86 }, 3));
      await say('vance', 'Assessment begins.');
      pdLeoUnmark();
    });
    if (PD.run !== run) return;
    V.st = 'walk'; V.t = 0; V.cd = 1.8; V.floor = PD_VG.half;
    pdSgClones(2, 22); fpos(.4, 2.6, V.x, V.z); G.obj = 'Vance: dodge, and hit him while his slate’s lit';
    pdSgToast('No cover. Red line: step out of it. The fan: jump (Space) or slide over the bar. Hit him while he reloads', 'No cover. Red line: step aside. The fan: Dodge over the bar. Hit him while he reloads');
    await pdGate(() => V.hp <= PD_VG.half, () => { V.hp = PD_VG.half; });
    if (PD.run !== run) return;
    // two thirds of him left: the frame's seams light down his back, he lifts off, and the stones to the far island go
    // with him
    PD.free = false; pdVfClear(); for (const a of S.ag) if (a.on) pdAgOff(a);
    await pdScene('c5-takeoff', async () => {
      pdLeoMark('takeoff', .4, 2.6, V.x, V.z); V.st = 'lift'; V.cr = 0; pdVgPose(0);
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.6 }, 2.6)); AU.sfx('whoosh'); AU.voice(220, 1.2, 'sine', .04, 660);
      await pdTween(RM ? .05 : 1.1, k => { V.alt = k * 1.6; });
      pdShot([2.9, 1.3, 4.4], [PD_VF_FAR[0] * .5, 3.4, PD_VF_FAR[1] * .5]);
      const x0 = V.x, z0 = V.z, a0 = V.alt;
      await pdTween(RM ? .05 : 1.6, k => { V.x = x0 + (PD_VF_FAR[0] - x0) * k; V.z = z0 + (PD_VF_FAR[1] - z0) * k; V.alt = a0 + (PD_VF.alt - a0) * k; pdIslSink(-90, k, true); });
      S.vfTorn = -90; pdIslSink(-90, 1, true); pdSgRenav(); AU.sfx('crash', .5);
      caption('Assessor Vance', 'The far island');
      await wait(RM ? .3 : .8);
      pdLeoUnmark();
    });
    if (PD.run !== run) return;
    // the staff bridge: Wukong's staff across to the far island, and Vance strafing it from the air
    pdVfSet('br'); S.vf.ph = 'br'; [V.x, V.z] = PD_VF_FAR; V.alt = PD_VF.alt; V.st = 'hover';
    pdSgBridge({ x: 0, z: -1 }); S.br[0].t = 1e9; bark('wukong', '金箍棒，长！ <i>Jīngū bàng, cháng!</i>', 2.4);
    fpos(.4, 2.6, 0, -9); G.obj = 'Cross the staff to the far island'; pdSgGoal(PD_VF_FAR[0], PD_VF_FAR[1]);
    pdSgToast('Amber marks on the bridge: he’s strafing it. Stop short of them, or run through the gaps', 'Amber marks: stop short of them, or run the gaps');
    await pdGate(() => Math.hypot(PD.x - PD_VF_FAR[0], PD.z - PD_VF_FAR[1]) < 2.6, () => { PD.x = PD_VF_FAR[0]; PD.z = PD_VF_FAR[1] + 1.6; });
    if (PD.run !== run) return;
    pdSgGoal(null); pdVfClear(); if (S.br[0]) S.br[0].t = .2;
    checkpoint(5); cp = 5; cont = true;
  }
  if (cp < 6) {
    // phase 2: in the air over the far island. Wukong's freeze drops him for a moment
    if (!cont) { pdSgReset({ pwN: 5 }); pdVfStart(2, PD_VF_FAR[0], PD_VF_FAR[1], PD_VG.half); fpos(PD_VF_FAR[0], PD_VF_FAR[1] + 1.8, PD_VF_FAR[0], PD_VF_FAR[1]); W.x = PD_VF_FAR[0] + 1.2; W.z = PD_VF_FAR[1] + 2; }
    const V = S.boss; fd.classList.remove('on'); pdSgNight(.86); pdVfSet(2); S.vf.ph = 2; V.st = 'rise'; V.alt = Math.max(V.alt || 0, 2); V.floor = pdVgP3(); V.cd = 1.6; V.t = 0;
    S.hp = S.hpMax; for (const id of PD_GUNS) { S.g[id].mag = PD_GUN[id].cap; S.g[id].res = 240; }
    G.obj = 'Vance, in the air: hit him when he’s down';
    pdSgToast('The orange ring: get out of it, then hit him while he’s stuck. Amber rows: stand in one that’s landed', 'Orange ring: get out, then hit him. Rows: stand in one that’s landed');
    await pdGate(() => V.hp <= V.floor, () => { V.hp = V.floor; });
    if (PD.run !== run) return;
    // a third of him left: he tears the far island loose; the stones to the seam island come up and drop in turn
    pdVfClear(); for (const a of S.ag) if (a.on) pdAgOff(a); V.alt = Math.max(V.alt, 2);
    AU.sfx('crash', .8); haptic(90); if (!RM) S.kick += .08;
    pdVfStonesOn(true); S.vf.ph = 'st'; S.vf.stT = 0; V.st = 'hover';
    pdBark('He’s tearing it loose. The stones: wait for each red ring to pass', 3.6);
    G.obj = 'Over the stones to the seam island'; pdSgGoal(PD_VF_SEAM[0], PD_VF_SEAM[1]);
    await pdGate(() => Math.hypot(PD.x - PD_VF_SEAM[0], PD.z - PD_VF_SEAM[1]) < 2.6, () => { PD.x = PD_VF_SEAM[0] + 1.6; PD.z = PD_VF_SEAM[1] + .9; });
    if (PD.run !== run) return;
    pdSgGoal(null); S.vfGone = -90; pdSgRenav(); AU.sfx('crash', .6);
    pdTween(RM ? .05 : 3, k => pdIslSink(-90, k));
    checkpoint(6); cp = 6; cont = true;
  }
  if (cp < 7) {
    // phase 3: he hangs shielded in front of a huge seam that three anchors hold open, and his beam turns round the island
    const out = pdPolar(-150, 1), hx = PD_VF_SEAM[0] + out[0] * 3.7, hz = PD_VF_SEAM[1] + out[1] * 3.7;
    if (!cont) { pdSgReset({ pwN: 5 }); pdVfStart(3, hx, hz, pdVgP3()); }
    const V = S.boss; pdSgNight(.92); pdVfSet(3); pdVfStonesOn(false); S.vf.ph = 3; S.vf.broken = 0; S.vf.bAng = pdYaw(-out[0], -out[1]) + 2.2;
    V.x = hx; V.z = hz; V.alt = 2.6; V.shield = true; V.st = 'hover'; V.floor = pdVfLast(); pdVfAnchors();
    S.hp = S.hpMax; for (const id of PD_GUNS) { S.g[id].mag = PD_GUN[id].cap; S.g[id].res = 240; }
    const sm = S.vfM.seam; sm.m.position.set(hx + out[0] * .7, 3.4, hz + out[1] * .7); sm.m.rotation.y = Math.atan2(out[0], out[1]) + Math.PI / 2; sm.m.scale.y = 2.8; sm.l.position.set(hx, 3.4, hz); sm.to = 1.6;
    // beside the island's tablet (it stands just out from the middle), so it's never between him and Leo
    const lx = PD_VF_SEAM[0] - out[1] * 1.7, lz = PD_VF_SEAM[1] + out[0] * 1.7; W.x = lx - out[0] * 1.1; W.z = lz - out[1] * 1.1;
    PD.free = false; fd.classList.remove('on');
    await pdScene('c5-seam', async () => {
      pdLeoMark('the seam', lx, lz, hx, hz);
      pdShot(...pdOts(pdLA(), { x: hx, z: hz, h: 4.4 }, 3));
      caption('The seam', 'Three anchors hold it open');
      await wait(RM ? .4 : 1.6);
      pdShot([lx - out[0] * 2.4 + 1.2, 3.2, lz - out[1] * 2.4 - .8], [PD_VF_SEAM[0], .9, PD_VF_SEAM[1]]);
      await say('leo', 'Three of them. Holding it open.');
      pdLeoUnmark();
    });
    if (PD.run !== run) return;
    fpos(lx, lz, hx, hz); G.obj = 'Break the three anchors (shoot them, or Wukong’s staff)';
    pdSgToast('The violet beam: jump (Space) or slide over it. Shoot the anchors, or 2 for Wukong’s staff', 'Violet beam: Dodge over it. Shoot the anchors, or tap 棒');
    await pdGate(() => V.st === 'down', () => { for (let i = 0; i < 3; i++) pdVfAnc(i, 99); V.alt = 0; [V.x, V.z] = V.to; V.st = 'down'; });
    if (PD.run !== run) return;
    // Wukong's freeze fails on him; Vance takes the staff and drives him into the stone, and the Registry drags him off.
    // Then two more of them come out of the seam on the island next to the hub and take Vox
    PD.free = false; pdVfClear(); S.vfM.beamP.visible = false; for (const a of S.ag) if (a.on) pdAgOff(a);
    await pdScene('c5-noted', async () => {
      V.st = 'stand'; V.cr = 0; V.floor = 0; pdVgPose(0); S.ve.beam.visible = false;
      const d = Math.hypot(lx - V.x, lz - V.z) || 1; pdLeoMark('freeze', V.x + (lx - V.x) / d * 2.6, V.z + (lz - V.z) / d * 2.6, V.x, V.z);
      W.x = V.x + 1.6; W.z = V.z + 1.2; W.tgt = null; W.face = [V.x, V.z];
      pdShot(...pdOts({ x: W.x, z: W.z, h: 1.5, o: W.o }, { x: V.x, z: V.z, h: 1.86 }));
      await wsay('定！', 'Dìng!', 'Freeze!'); AU.sfx('stamp', .6); pdFlash();
      await wait(RM ? .2 : .8);
      pdShot(...pdOts({ x: W.x, z: W.z, h: 1.5, o: W.o }, { x: V.x, z: V.z, h: 1.86 }));
      await say('vance', 'Noted.');
      // he takes hold of the staff and pulls Wukong in
      const e = S.ve; pdStaffLay(W.x, 1.1, W.z, V.x + .4, 1.9, V.z); M.staffTo = 1; await wait(RM ? .1 : .5);
      e.arms[1].a.rotation.z = 1.6;
      for (let i = 0; i <= 8; i++) { W.x += (V.x + .9 - W.x) * .35; W.z += (V.z + .3 - W.z) * .35; pdStaffLay(W.x, 1.1, W.z, V.x + .4, 1.9, V.z); M.staffK = 1; await wait(RM ? 0 : .05); }
      await pdWkDown(V, run);
      pdLeoUnmark();
    });
    if (PD.run !== run) return;
    await pdScene('c5-voxtaken', async () => {
      pdLeoMark('vox taken', lx, lz, PD_VOX_ISL[0], PD_VOX_ISL[1]);
      await pdVoxTaken(run);
      pdLeoUnmark();
    });
    if (PD.run !== run) return;
    // the turn: his slate shows his own file
    pdSgKoWk(); pdSgHoldVox();
    await pdScene('c5-file', async () => {
      pdLeoMark('his file', lx, lz, V.x, V.z); V.st = 'stand'; V.cr = 0; pdVgPose(0); S.ve.beam.visible = false; S.ve.tell.material.opacity = 0;
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.3 }, 2.6));
      AU.sfx('buzz', .4); await wait(RM ? .3 : 1);
      caption('Assessor Vance', 'Balance outstanding');
      await say('leo', 'That’s your name on it.');
      pdShot(...pdOts({ x: V.x, z: V.z, h: 1.86, o: S.ve.o }, pdLA(), 3));
      await say('vance', 'Everyone has a file.');
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.86 }, 3));
      await say('leo', 'How much is left on yours?');
      await say('vance', 'Less, every time I close one.');
      pdShot(...pdOts({ x: V.x, z: V.z, h: 1.86, o: S.ve.o }, pdLA(), 3));
      await say('leo', 'And mine?');
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.86 }, 2.4));
      await say('vance', 'Yours is the last one.');
      pdLeoUnmark();
    });
    if (PD.run !== run) return;
    // the last of him, on the seam island, and Leo alone
    S.vf.ph = 4; S.vf.c = PD_VF_SEAM; S.vf.rim = 2; pdVfSet(4); V.st = 'walk'; V.t = 0; V.cd = 1.6; V.floor = 0; V.ang = Math.atan2(V.z - PD_VF_SEAM[1], V.x - PD_VF_SEAM[0]) * 180 / Math.PI;
    S.noWk = true; S.pwN = 0; S.q = [];
    fpos(lx, lz, V.x, V.z); G.obj = 'Vance';
    await pdGate(() => V.dead, () => { V.hp = 0; V.dead = true; });
    if (PD.run !== run) return;
    PD.free = false; pdVfClear(); for (const a of S.ag) if (a.on) pdAgOff(a); for (const k of ['vgRing', 'vgRingW']) if (S[k]) S[k].visible = false;
    await pdScene('c5-down', async () => {
      // his slate reads zero, and the line he opened with comes back to him
      pdLeoMark('vance down', lx, lz, V.x, V.z); const e = S.ve; V.out = true; e.beam.visible = false; e.tell.material.opacity = 0; e.gun.visible = false; AU.sfx('hit'); haptic(80);
      e.o.rotation.set(0, e.o.rotation.y, 0); e.body.rotation.z = .55;
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.3 }, 2.6));
      caption('Assessor Vance', 'Balance 0');
      await say('vance', 'Zero.');
      await say('leo', 'Paid.');
      pdShot(...pdOts({ x: V.x, z: V.z, h: 1.5, o: e.o }, pdLA(), 2.6));
      await say('vance', 'Paid isn’t—');
      pdShot(...pdOts(pdLA(), { x: V.x, z: V.z, h: 1.2 }));
      for (let i = 0; i <= 12; i++) { const k = i / 12; e.o.rotation.set(0, e.o.rotation.y, -k * 1.5); e.o.position.y = pdMlGround(V.x, V.z) - .42 * (1 - k); await wait(RM ? 0 : .05); }
      caption('Vance', 'Down');
      await wait(RM ? .5 : 1.6); pdLeoUnmark();
    });
    if (PD.run !== run) return;
    S.lantOff = false;
    checkpoint(7); cp = 7; cont = true;
  }
  if (cp < 7) { checkpoint(7); cp = 7; }
  // Vance's end, Vox's fall, Wukong's anger, and the summit
  await pdSiegeEnd(run, cp);
}
// the road at the start: the three barricades across it, the ammo crates and lanterns behind them
function pdSgCp0Set(keep) {
  const S = PD.sg; if (keep && S.obs.length) return;
  for (const b of S.obs) S.root.remove(b.g); S.obs = [];
  const at = (deg, r) => pdPolar(deg, r);
  // across the road at ±16°, and across the neck of the outer island at 0°
  for (const deg of [-16, 16]) { const [x, z] = at(deg, 33.05), a = deg * Math.PI / 180; pdSgBar(x, z, a, 1.8); }
  { const [x, z] = at(0, 34.6); pdSgBar(x, z, Math.PI / 2, 2.6); }
  // as strong as Leo built them in Chapter 4: the 30° mark's crates are the +16° barricade, 0° the outer neck, −30° the −16°
  const rows = pdBarRows(); [[1, 0], [2, 1], [0, 2]].forEach(([bi, mi]) => { const b = S.obs[bi]; b.mark = mi; b.max = 100; b.hp = [30, 55, 80, 100][rows[mi]]; pdSgBarLook(b); });
  const cr = [at(-8, 32.55), at(8, 32.55), at(0, 33.4)]; S.crates.forEach((c, i) => { c.g.visible = true; c.x = cr[i][0]; c.z = cr[i][1]; c.g.position.set(c.x, 0, c.z); c.cd = 0; });
  pdSgLantern(0, ...at(-16, 32.35)); pdSgLantern(1, ...at(16, 32.35)); pdSgLantern(2, ...at(-4, 33.75)); pdSgLantern(3, ...at(4, 33.75));
}
// the rows Leo stacked at each mark in Chapter 4 (an old save, or a replay, gets the even default)
function pdBarRows() { const b = (store.get('pd', {}) || {}).bars; return Array.isArray(b) && b.length === 3 ? b.map(n => clamp(n | 0, 0, 3)) : [3, 2, 2]; }
// the weakest of them: where the first push comes through
function pdWeak() { const rows = pdBarRows(), i = rows.indexOf(Math.min(...rows)), even = rows.every(r => r === rows[0]); return { i, rows, even, pt: [pdPolar(30, 33.15), pdPolar(0, 36.4), pdPolar(-30, 33.15)][i] }; }
// the hub for the last stand and for Vance: barricades facing three of the islands, the crates and four lanterns
function pdSgHubSet() {
  const S = PD.sg; for (const b of S.obs) S.root.remove(b.g); S.obs = [];
  for (const deg of [-30, 90, 210]) { const [x, z] = pdPolar(deg, 3.5), a = deg * Math.PI / 180; pdSgBar(x, z, a + Math.PI / 2, 1.8); }
  const cr = [[.5, 0], [-.4, .5], [0, -.6]]; S.crates.forEach((c, i) => { c.g.visible = true; c.x = cr[i][0]; c.z = cr[i][1]; c.g.position.set(c.x, 0, c.z); c.cd = 0; });
  [30, 150, 270, -90 + 180].forEach((deg, i) => pdSgLantern(i, ...pdPolar(deg + 15, 4.4)));
}
// the radical island next to the hub at 30°, where the Registry holds Vox (his spot, and the seam at its near edge)
const PD_HUB_SIGNS = 6;   // how far from the hub's centre the sign removal reaches (the main island only)
const PD_VOX_ISL = pdPolar(30, 9.7), PD_VOX_SEAM = pdPolar(30, 9.1);
// the way from the hub to it: the rim, the two stepping stones, the island's near edge
const PD_VOX_WAY = [pdPolar(30, 4.3), pdPolar(30, 6.1), pdPolar(30, 7.5), pdPolar(30, 8.8)];
// an animation on the real clock (so a slow frame rate doesn't stretch it): f(k) from 0 to 1 over d seconds; a skip
// jumps to the end; reduced motion jumps to the end too
async function pdTween(d, f) {
  const t0 = performance.now();
  for (; ;) { const k = RM || SKIP.on ? 1 : Math.min(1, (performance.now() - t0) / 1000 / d); f(k); if (k >= 1) return; await wait(.02); }
}
// Wukong after the knockout: gone through the seam; only his staff is left, lying on the plaza where he went down
function pdSgKoWk() {
  const S = PD.sg, M = PD.ml, W = M.wk; W.ko = false; W.koZ = null; W.tgt = null; W.o.visible = false; S.noWk = true; if (W.hand) W.hand.visible = false;
  const [x, z] = S.wkAt || [-1.2, -2.2]; pdStaffLay(x - .85, .05, z - .2, x + .85, .05, z + .25); M.staffTo = M.staffK = .98;
  pdSgCrack(x, z);
}
// his cloud: the white puffs under him (found once), hidden when it scatters
function pdWkCloud(on) {
  const W = PD.ml.wk, T = R3.T3;
  if (!W.cloudM) { W.cloudM = []; W.o.updateMatrixWorld(true); const y0 = W.o.getWorldPosition(new T.Vector3()).y, v = new T.Vector3();
    W.o.traverse(o => { if (!o.isMesh || !o.material || !o.material.color) return; const c = o.material.color; if (c.r > .85 && c.g > .85 && c.b > .85 && o.getWorldPosition(v).y < y0 + .35 * W.o.scale.y / (W.o.scale.y || 1)) W.cloudM.push(o); }); }
  for (const o of W.cloudM) o.visible = on;
}
// the plaza cracked where he hit it: a canvas of cracks running out from a dent, flat on the stone
function pdSgCrack(x, z) {
  const S = PD.sg, T = R3.T3;
  if (!S.crackT) S.crackT = pdTex(256, 256, (g, w) => {
    const c = w / 2; g.clearRect(0, 0, w, w); const r = g.createRadialGradient(c, c, 0, c, c, 46); r.addColorStop(0, 'rgba(20,16,14,.85)'); r.addColorStop(1, 'rgba(20,16,14,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(18,14,12,.9)'; g.lineCap = 'round';
    for (let i = 0; i < 11; i++) { let a = i / 11 * 6.283 + Math.random() * .4, x0 = c, y0 = c, L = 50 + Math.random() * 70; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x0, y0);
      for (let k = 0; k < 6; k++) { a += (Math.random() - .5) * .7; x0 += Math.cos(a) * L / 6; y0 += Math.sin(a) * L / 6; g.lineTo(x0, y0); g.lineWidth = Math.max(.8, 3.2 - k * .45); } g.stroke(); }
  });
  if (!S.crack) { S.crack = new T.Mesh(new T.CircleGeometry(1.5, 28), new T.MeshBasicMaterial({ map: S.crackT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); S.crack.rotation.x = -Math.PI / 2; S.crack.userData.noDecal = 1; S.root.add(S.crack); }
  S.crack.position.set(x, pdMlGround(x, z) + .014, z); S.crack.visible = true;
}
// two Registry agents for the scenes (not fighters: nobody shoots them, they never fight back)
function pdGrabbers() {
  const S = PD.sg; if (S.grab) return S.grab;
  S.grab = [0, 1].map(() => { const e = pdPerson(LOOK.agent, 1.84, S.root); pdRegDress(e); pdHelmKind(e, 'reg'); e.o.visible = false; return { e, x: 0, z: 0, walk: 0 }; });
  return S.grab;
}
function pdGrabPut(g, x, z, fx, fz, walk) {
  const e = g.e; e.o.visible = true; if (walk) g.walk += walk; g.x = x; g.z = z;
  e.o.position.set(x, pdMlGround(x, z), z); e.o.rotation.set(0, pdYaw(fx - x, fz - z), 0);
  const sw = RM ? 0 : Math.sin(g.walk) * .45 * (walk ? 1 : 0); e.legs[0].rotation.z = sw; e.legs[1].rotation.z = -sw;
}
// Vox, held by the two of them on the island across the gap, for the rest of the fight
function pdSgHoldVox() {
  const S = PD.sg, F = PD.ruf, [x, z] = PD_VOX_ISL, a = Math.atan2(z, x), tx = -Math.sin(a), tz = Math.cos(a);
  F.x = x; F.z = z; F.tgt = null; F.route = []; F.crW = 0; F.face = [0, 0]; F.hang = null; if (F.e) F.e.o.visible = true; S.noVox = true; S.voxHeld = true;
  const G2 = pdGrabbers();
  G2.forEach((g, i) => { const k = i ? 1 : -1, gx = x + tx * k * .62 + Math.cos(a) * .35, gz = z + tz * k * .62 + Math.sin(a) * .35; pdGrabPut(g, gx, gz, x, z);
    g.e.arms[0].a.rotation.set(0, 0, 1.15); g.e.arms[1].a.rotation.set(0, 0, 1.15); });
}
// the half-health scene, part 1: Vance drives Wukong into the plaza, the stone cracks, his cloud scatters, he tries
// to stand and can't, and two agents drag him off into a seam on the island next to the hub. Nothing graphic.
async function pdWkDown(V, run) {
  const S = PD.sg, M = PD.ml, W = M.wk, e = S.ve;
  // the staff goes up over his head with Wukong on the end of it, and comes down
  e.arms[1].a.rotation.z = 2.8; W.lift = 1.1; pdStaffLay(V.x + .4, 1.9, V.z, W.x, 2.6, W.z); M.staffK = 1;
  pdShot([W.x + 2.8, 1.3, W.z + 2.4], [W.x, 1.2, W.z]);
  await wait(RM ? .2 : .5);
  e.arms[1].a.rotation.z = -.4; W.lift = 0; W.ko = true; W.koZ = 1.45; S.wkAt = [W.x, W.z];
  AU.sfx('crash'); AU.sfx('hit'); haptic(140); pdFlash(); if (!RM) S.kick += .05;
  pdSgCrack(W.x, W.z); pdSgShard(W.x, .2, W.z, 14, 0x8c8a86);
  pdWkCloud(false); for (let k = 0; k < 5; k++) pdPuff(W.x + Math.cos(k * 1.26) * .7, .35, W.z + Math.sin(k * 1.26) * .7);
  M.staff.visible = false; if (W.hand) W.hand.visible = false;
  for (const c of S.cl) { pdPuff(c.x, 1, c.z); S.root.remove(c.o); } S.cl = [];
  pdShot([W.x + 1.7, .6, W.z + 1.4], [W.x, .2, W.z], [W.x + 1.5, .55, W.z + 1.2], [W.x, .2, W.z], 4);
  await wait(RM ? .4 : 1.3);
  await say('leo', 'Wukong?');
  // he tries to get up, twice, and can't
  for (let n = 0; n < 2 && PD.run === run; n++) {
    await pdTween(.7, k => { W.koZ = 1.45 - .75 * Math.sin(k * Math.PI / 2) * (n ? .6 : 1); });
    await wait(RM ? .2 : .35);
    await pdTween(.25, k => { W.koZ = 1.45 - .75 * (1 - k) * (n ? .6 : 1); }); AU.sfx('hit', .3);
    await wait(RM ? .3 : .6);
  }
  W.koZ = 1.45;
  // a seam opens on the island next to the hub; two of them come out, and drag him across the stones into it
  const sm = S.seam[2], [sx, sz] = PD_VOX_SEAM, sa = Math.atan2(sz, sx);
  sm.m.position.set(sx, 1.15 + pdMlGround(sx, sz), sz); sm.m.rotation.y = Math.atan2(-Math.cos(sa), -Math.sin(sa)); sm.l.position.set(sx, 1.5, sz); sm.to = 1; sm.close = null; AU.sfx('whoosh');
  const G2 = pdGrabbers(), way = [[W.x, W.z], ...PD_VOX_WAY.slice(0, 3).map(p => p.slice()), [sx, sz]];
  // the path's length, and the point and heading k of the way along it
  const seg = []; let tot = 0; for (let i = 1; i < way.length; i++) { const d = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); seg.push(d); tot += d; }
  const at = k => { let d = k * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = Math.min(1, d / seg[i]), a = way[i], b = way[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])]; } d -= seg[i]; } return [sx, sz, sa]; };
  const put = k => { const [x, z, h] = at(k), ux = Math.cos(h), uz = Math.sin(h);
    W.x = x; W.z = z; W.o.rotation.y = pdYaw(-ux, -uz);
    G2.forEach((g, i) => { const s = i ? 1 : -1; pdGrabPut(g, x + ux * .55 - uz * s * .42, z + uz * .55 + ux * s * .42, x + ux * 3, z + uz * 3, k > 0 && k < 1 ? .25 : 0); g.e.arms[0].a.rotation.set(0, 0, -.55); g.e.arms[1].a.rotation.set(0, 0, -.55); }); };
  put(0);
  pdShot([W.x + 2.4, 1.5, W.z + 3.2], [W.x, .6, W.z]);
  await wait(RM ? .4 : 1.2);
  pdShot([1.2, 2.3, 5.4], [5.6, .6, 3.1], [1.5, 2.2, 5.2], [6.4, .6, 3.6], 7);
  await pdTween(6, put);
  W.o.visible = false; G2.forEach(g => { g.e.o.visible = false; }); AU.sfx('whoosh', .5);
  await wait(RM ? .3 : .8);
  // what's left: his staff, alone on the plaza
  const [wx, wz] = S.wkAt; pdStaffLay(wx - .85, .05, wz - .2, wx + .85, .05, wz + .25); M.staffTo = M.staffK = .98;
  pdFaceShot(wx, .1, wz, .6, 2.1, .35, 4);
  await wait(RM ? .8 : 2.2);
}
// the half-health scene, part 2: Vox runs after him; the two come back out of the seam and take hold of him
async function pdVoxTaken(run) {
  const S = PD.sg, F = PD.ruf, G2 = pdGrabbers(), [x, z] = PD_VOX_ISL, sm = S.seam[2];
  F.hang = null; if (F.e) F.e.o.visible = true; S.noVox = true; F.crW = 0;
  if (Math.hypot(F.x, F.z) > 4.8) { F.x = -1.4; F.z = 2.8; }
  pdShot(...pdOts(pdLA(), { x: F.x, z: F.z, h: 1.2, o: F.e && F.e.o }, 3));
  await say('vox', 'No. Not him');
  F.face = null; F.tgt = null; F.route = [...PD_VOX_WAY.map(p => p.slice()), [x, z]];
  pdShot([1.2, 2.3, 5.4], [5.4, .6, 3.0], [1.4, 2.2, 5.2], [7.4, .6, 4.2], 4);
  await until(() => (!F.tgt && !F.route.length) || SKIP.on || PD.run !== run); F.route = []; F.tgt = null; F.x = x; F.z = z;
  // they step back out of the seam, either side of him
  const a = Math.atan2(z, x), tx = -Math.sin(a), tz = Math.cos(a), [sx, sz] = PD_VOX_SEAM;
  await pdTween(1.1, k => G2.forEach((g, i) => { const s = i ? 1 : -1, gx = sx + (x + tx * s * .62 + Math.cos(a) * .35 - sx) * k, gz = sz + (z + tz * s * .62 + Math.sin(a) * .35 - sz) * k; pdGrabPut(g, gx, gz, x, z, k < 1 ? .25 : 0); }));
  pdSgHoldVox(); sm.to = 0; pdRufAct('grab', 1.4); AU.sfx('hit', .4);
  pdShot(...pdOts(pdLA(), { x, z, h: 1.2, o: F.e && F.e.o }, 3));
  await wait(RM ? .3 : .9);
  await say('vox', 'Leo. Don’t stop shooting.');
}

function pdSgSetClear() {
  const S = PD.sg; for (const b of S.obs) S.root.remove(b.g); S.obs = [];
  for (const c of S.crates) c.g.visible = false; for (const l of S.lan) { l.g.visible = false; l.l.intensity = 0; }
  for (const m of S.splats || []) S.root.remove(m); S.splats = []; if (S.hole && S.hole.parent) S.hole.parent.remove(S.hole); if (S.wkBlood && S.wkBlood.parent) S.wkBlood.parent.remove(S.wkBlood);
  if (S.view) { S.view.parent && S.view.parent.remove(S.view); S.view = null; } const M = PD.ml; M.rim1.material.opacity = .75; M.rim1.visible = true; M.home.visible = true;
  for (const g of S.keeps || []) S.root.remove(g); S.keeps = []; for (const c of S.civ || []) c.e.o.visible = false;
  M.decoy.o.rotation.set(0, 0, 0); M.decoy.legs[0].rotation.z = M.decoy.legs[1].rotation.z = 0; M.decoy.arms[0].a.rotation.z = M.decoy.arms[1].a.rotation.z = 0; M.decoy.o.visible = false;
  if (PD.ruf) PD.ruf.e.o.visible = true; S.warm = false;
}

/* ---------- the end of the siege: Vance taken back, and Vox falls ----------
   The seam takes Vance. The two holding Vox are called back; he runs for the hub as his island sinks, jumps from the
   last stone, falls short and catches the rim with one hand. A grip Leo can't win (about six seconds, whatever he
   does: holding only changes the lines), and then his hand slides out. One shot from above as he shrinks into the
   cloud; no impact, no sound, no body. The island goes under. Leo says nothing. */
const PD_GRIP = { t: 6, beats: [1.6, 3.2, 4.8] };
// Vox's island and its two stepping stones: everything of the world that sits on them (found once), to sink
function pdVoxIsl() {
  const S = PD.sg, M = PD.ml, F = PD.ruf, T = R3.T3; if (S.vsk) return S.vsk;
  const skip = new Set([F && F.e && F.e.o, M.decoy && M.decoy.o, M.wk.o, S.ve && S.ve.o, S.crack, ...(S.ag || []).map(a => a.e.o), ...(S.grab || []).map(g => g.e.o)].filter(Boolean));
  const ic = pdPolar(30, 11.5), st = [pdPolar(30, 6.1), pdPolar(30, 7.5)], bb = new T.Box3(), c = new T.Vector3(), sz = new T.Vector3(); S.vsk = [];
  M.root.updateMatrixWorld(true);
  for (const par of [M.root, S.root]) for (const o of par.children) {
    if (skip.has(o) || o === S.root || !(o.isMesh || o.isGroup || o.isSprite) || o.isInstancedMesh) continue; const u = o.userData || {}; if (u.home || u.mldoor || u.mk) continue;
    bb.setFromObject(o); if (bb.isEmpty()) continue; bb.getCenter(c); bb.getSize(sz); if (Math.max(sz.x, sz.z) > 8) continue;
    if (Math.hypot(c.x - ic[0], c.z - ic[1]) < 3.7 || st.some(p => Math.hypot(c.x - p[0], c.z - p[1]) < .9)) S.vsk.push({ o, y0: o.position.y, rx0: o.rotation.x, rz0: o.rotation.z, v0: o.visible, st: st.some(p => Math.hypot(c.x - p[0], c.z - p[1]) < .9) });
  }
  // the island's fire and smoke go with it
  const B = S.burn; if (B) for (const it of B.items) { if (S.vsk.some(q => q.o === it.o)) { it.lv0 = it.lv; } }
  return S.vsk;
}
// k: 0 where it was, 1 gone under (the stones first)
function pdVoxIslSink(k) {
  const S = PD.sg, B = S.burn;
  for (const q of pdVoxIsl()) { const kk = q.st ? Math.min(1, k * 2.2) : k, d = kk * kk * 30; q.o.position.y = q.y0 - d; q.o.rotation.x = q.rx0 + kk * .12; q.o.rotation.z = q.rz0 - kk * .08; if (kk >= 1) q.o.visible = false; }
  if (B && k > .02) for (const it of B.items) if (it.lv0 != null) it.lv = 99;
}
function pdVoxIslReset() {
  const S = PD.sg; if (!S || !S.vsk) return;
  for (const q of S.vsk) { q.o.position.y = q.y0; q.o.rotation.x = q.rx0; q.o.rotation.z = q.rz0; q.o.visible = q.v0; }
  if (S.burn) for (const it of S.burn.items) if (it.lv0 != null) it.lv = it.lv0;
}
// Vox hanging from the rim by one hand (F.hang: where his hand is, how far it's slid, how far he's fallen)
function pdRufHang(dt) {
  const F = PD.ruf, e = F.e, o = e.o, H = F.hang, T = R3.T3; H.t = (H.t || 0) + dt;
  const sw = RM ? 0 : Math.sin(H.t * 2.1) * .12;
  o.visible = true; o.rotation.set(0, H.yaw, 0);
  e.arms[1].a.rotation.set(0, 0, 2.72); e.arms[0].a.rotation.set(0, 0, H.fall > 0 ? 2.4 : .5 + (RM ? 0 : Math.sin(H.t * 3.3) * .25));
  e.legs[0].rotation.z = .15 + sw; e.legs[1].rotation.z = -.1 - sw; e.head.rotation.z = .35; e.body.rotation.z = 0; e.body.position.y = 0;
  if (e.cape) e.cape.rotation.z = -.05;
  // his hand on the grip point (slid out by H.slide), and the body hanging under it; falling, he goes straight down
  o.position.set(0, 0, 0); o.updateMatrixWorld(true); const h = e.arms[1].hd.getWorldPosition(new T.Vector3());
  const [gx, gy, gz] = H.at, ox = Math.cos(H.a) * H.slide, oz = Math.sin(H.a) * H.slide;
  o.position.set(gx + ox - h.x, gy - H.slide * .6 - h.y - (H.fall || 0), gz + oz - h.z);
}
// the low rim stones that crumble under his hand, one at each beat
function pdRimBits(at, a) {
  const S = PD.sg, T = R3.T3, m = pdMat('MeshStandardMaterial', { color: 0x8a8580, roughness: .95 }), bits = [];
  for (let i = 0; i < 9; i++) { const b = new T.Mesh(new T.BoxGeometry(.07 + Math.random() * .06, .05 + Math.random() * .05, .07 + Math.random() * .06), m); b.visible = false; S.root.add(b); bits.push({ b, v: 0 }); }
  return { bits, n: 0, at, a, drop(k) { for (let i = 0; i < 3 && this.n < bits.length; i++, this.n++) { const q = bits[this.n], s = (Math.random() - .5) * .5, ta = this.a + Math.PI / 2;
      q.b.position.set(this.at[0] + Math.cos(ta) * s + Math.cos(this.a) * .05, this.at[1] - .02, this.at[2] + Math.sin(ta) * s + Math.sin(this.a) * .05); q.b.visible = true; q.v = 0; } },
    step(dt) { for (const q of bits) if (q.b.visible) { q.v += 9.8 * dt; q.b.position.y -= q.v * dt; q.b.rotation.x += dt * 3; if (q.b.position.y < -14) q.b.visible = false; } },
    kill() { for (const q of bits) S.root.remove(q.b); } };
}
// Leo's arm in first person, reaching down from his shoulder to his hand on Vox's; the fingers can open
function pdGripArm() {
  const S = PD.sg, T = R3.T3; if (S.garm) return S.garm;
  const sleeve = pdMat('MeshStandardMaterial', { color: LOOK.leo.top || '#3b4a5c', roughness: .8 }), skin = pdMat('MeshStandardMaterial', { color: LOOK.leo.skin || '#c48a62', roughness: .7 });
  const g = new T.Group(), arm = new T.Mesh(new T.BoxGeometry(.075, 1, .075), sleeve), hand = new T.Group(), palm = new T.Mesh(new T.BoxGeometry(.1, .1, .05), skin), fp = new T.Group(), fing = new T.Mesh(new T.BoxGeometry(.1, .08, .035), skin);
  g.add(arm); g.add(hand); hand.add(palm); hand.add(fp); fp.add(fing); fing.position.y = -.04; fp.position.set(0, -.05, .02);
  g.visible = false; S.root.add(g); g.traverse(o => { if (o.isMesh) o.userData.noDecal = 1; });
  S.garm = { g, arm, hand, fp }; return S.garm;
}
// from the shoulder sh to the hand point hp (world); open 0 holding, 1 open
function pdGripArmPut(sh, hp, open) {
  const A = pdGripArm(), T = R3.T3, a = new T.Vector3(...sh), b = new T.Vector3(...hp), d = b.clone().sub(a), L = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
  A.g.visible = true; A.arm.scale.y = Math.max(.1, L - .06); A.arm.position.copy(a).addScaledVector(d, (L - .06) / 2 / L); A.arm.quaternion.copy(q);
  A.hand.position.copy(b); A.hand.quaternion.copy(q); A.fp.rotation.x = -open * 1.2;
}
// the playable grip: Hold E or the mouse button (desktop), or the big Hold button (phones). The meter drains; holding
// fills it back, more slowly each second; the rim crumbles at each beat; at about six seconds it always slips.
// Reduced motion: the meter steps down in three beats, and nothing shakes. Resolves with how much of it he held.
async function pdGrip(run, ctx) {
  const S = PD.sg, F = PD.ruf, A = pdGripArm(), H = F.hang, el = document.createElement('div');
  if (!$('pdgripcss')) { const st = document.createElement('style'); st.id = 'pdgripcss'; st.textContent = '.pdgrip{position:fixed;left:50%;bottom:calc(12% + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;text-align:center;color:#fff;font:600 16px/1.3 system-ui,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;width:min(86vw,420px)}.pdgrip .gp{font-size:20px;margin-bottom:8px}.pdgrip .gb{height:12px;border-radius:6px;background:rgba(255,255,255,.18);overflow:hidden;border:1px solid rgba(255,255,255,.35)}.pdgrip .gb i{display:block;height:100%;width:100%;background:#f3d7a0}.pdgrip.on .gb i{background:#ffe9b8}.pdgrip .gk{margin-top:6px;font-size:13px;opacity:.8}.pdgrip .gh{pointer-events:auto;margin-top:14px;width:132px;height:132px;border-radius:50%;border:2px solid rgba(255,255,255,.7);background:rgba(20,20,24,.55);color:#fff;font:700 22px system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none}.pdgrip.on .gh{background:rgba(243,215,160,.45)}'; document.head.appendChild(st); }
  el.className = 'pdgrip'; el.innerHTML = '<div class="gp">Hold on to him</div><div class="gb"><i></i></div><div class="gk">' + (IN.touch ? '' : 'Hold E or the mouse button') + '</div><button class="gh" type="button">Hold</button>';
  document.body.appendChild(el); const bar = el.querySelector('i'), btn = el.querySelector('.gh');
  if (!IN.touch) btn.style.display = 'none';
  let mouse = false, tb = false;
  const md = e => { if (e.button === 0 && e.target !== btn) mouse = true; }, mu = e => { if (e.button === 0) mouse = false; };
  const bd = e => { e.preventDefault(); tb = true; }, bu = () => { tb = false; };
  addEventListener('pointerdown', md); addEventListener('pointerup', mu); btn.addEventListener('pointerdown', bd); addEventListener('pointerup', bu); addEventListener('pointercancel', bu);
  $('skip').classList.add('hide');
  const t0 = performance.now(); let g = 1, last = t0, held = 0, said = 0, beat = 0, lastLine = null;
  const R = { held: 0, slip: false, t: 0 }; S.grip = R;
  try {
    for (; ;) {
      SKIP.on = false;
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000), t = (now - t0) / 1000; last = now;
      const hold = !!(K.KeyE || mouse || tb || IN.actHeld || IN.fire || window.__pdGripHold);
      if (hold) held += dt;
      g -= dt * .3; if (hold) g += dt * .42 * Math.max(0, 1 - t / 5.2); g = clamp(g, .04, 1);
      const shown = RM ? (t < 2 ? 1 : t < 4 ? .66 : .33) : Math.min(g, 1 - t / PD_GRIP.t * .35);
      bar.style.width = (Math.max(0, shown) * 100).toFixed(1) + '%'; el.classList.toggle('on', hold);
      // the rim crumbles at each beat (with a shake, but not with reduced motion)
      if (beat < PD_GRIP.beats.length && t >= PD_GRIP.beats[beat]) { beat++; ctx.bits.drop(); H.slide += .03; if (!RM) { S.kick += .03; haptic(40); } }
      ctx.bits.step(dt);
      // the lines: his hand's slipping; then, by what Leo did, the lamp or just his name
      if (!said && t > 1.1) { said = 1; bark('vox', 'Your hand’s slipping.', 2.6); }
      if (said === 1 && t > 4.1) { said = 2; lastLine = held / t >= .5 ? 'Keep the lamp on.' : 'Leo—'; bark('vox', lastLine, 2.4); }
      // first person: his arm down to Vox's hand, the view shaking a little as the stone goes
      const j = RM ? 0 : (beat ? Math.max(0, .02 - (t - PD_GRIP.beats[beat - 1]) * .03) : 0) + (1 - g) * .006;
      const eye = [ctx.eye[0] + (Math.random() - .5) * j, ctx.eye[1] + (Math.random() - .5) * j, ctx.eye[2] + (Math.random() - .5) * j];
      pdShot(eye, ctx.look);
      { const w = F.e.arms[1].hd.getWorldPosition(new R3.T3.Vector3()); pdGripArmPut(ctx.sh, [w.x + ctx.rt[0] * .075, w.y - .03, w.z + ctx.rt[1] * .075], 0); }
      if (t >= PD_GRIP.t || PD.run !== run) break;
      await wait(.02);
    }
  } finally {
    removeEventListener('pointerdown', md); removeEventListener('pointerup', mu); removeEventListener('pointerup', bu); removeEventListener('pointercancel', bu); el.remove(); $('skip').classList.remove('hide');
  }
  R.held = +(held / PD_GRIP.t).toFixed(2); R.slip = true; R.t = +((performance.now() - t0) / 1000).toFixed(2); R.line = lastLine; return R;
}
async function pdSiegeEnd(run, cp0) {
  if (cp0 >= 8) return pdAfter(run);
  const S = PD.sg, M = PD.ml, W = M.wk, F = PD.ruf, T = R3.T3, fd = $('fade');
  // resumed from this checkpoint: the hub as the gunfight left it, and Vance down behind his cover
  if (!S.obs.length) pdVgSet();
  const B0 = S.boss && S.boss.out ? S.boss : null;
  if (!B0) { pdVgStart(...pdVgSpot(2), 0); S.boss.out = true; pdSgNight(.93, true); pdSgKoWk(); pdSgHoldVox(); }
  const B = S.boss; S.boss = null; S.vgLog = { hits: B.hits || 0, t: +(G.time - (B.t0 || G.time)).toFixed(1) };
  pdSgShow(false); S.on = true; S.mode = 'none'; S.crHeal = false; PD.free = false; fd.classList.remove('on');
  for (const a of S.ag) pdAgOff(a);
  const e = S.ve, vx = B.x, vz = B.z;
  if (e) { e.o.visible = true; e.gun.visible = false; e.beam.visible = false; e.o.position.set(vx, pdMlGround(vx, vz), vz); e.o.rotation.set(0, pdYaw(PD.x - vx, PD.z - vz), -1.5); e.brow.visible = e.collar.visible = true; e.tell.material.opacity = 0; }
  // 1. the seam comes for Vance
  await pdScene('c5-badge', async () => {
    const gv = pdMlGround(vx, vz);
    pdFaceShot(vx, gv + .35, vz, .8, 2.9, .9, 4);
    caption('Vance', 'Out cold');
    await wait(RM ? .4 : 1.6);
    const s = S.seam[1]; s.m.position.set(vx, 1.15 + gv, vz); s.m.rotation.y = 0; s.l.position.set(vx, 1.5, vz); s.to = 1; s.close = null; AU.sfx('whoosh');
    pdFaceShot(vx, gv + .8, vz, .8, 3.7, .6, 3);
    await wait(RM ? .3 : 1);
    if (e) await pdTween(1.2, k => { e.o.position.y = gv + k * .9; e.o.scale.setScalar(e.o.userData.s0 || (e.o.userData.s0 = e.o.scale.x)); e.o.scale.multiplyScalar(Math.max(.02, 1 - k)); });
    if (e) { e.o.visible = false; e.o.scale.setScalar(e.o.userData.s0 || 1); }
    s.to = 0; AU.sfx('whoosh', .4); await wait(RM ? .2 : .8);
    // his blank brass badge, spinning on the stone
    const sh = new T.Mesh(new T.BoxGeometry(.05, .012, .07), pdMat('MeshStandardMaterial', { color: 0xb8913a, roughness: .3, metalness: .8 }));
    sh.position.set(vx + .4, .02, vz + .3); S.root.add(sh); S.shard = sh;
    pdFaceShot(vx + .4, gv + .03, vz + .3, .8, 1.25, .5, 3);
    for (let i = 0; i < 24 && !SKIP.on; i++) { sh.rotation.y += RM ? 0 : .35 * (1 - i / 30); await wait(.04); }
    await say('registry', 'File escalated.');
  });
  if (PD.run !== run) return;
  // 2. the two holding Vox are called back; he breaks free and runs for the hub as his island goes; he jumps short
  const G2 = pdGrabbers(), [ix, iz] = PD_VOX_ISL, a30 = Math.atan2(iz, ix), at = [Math.cos(a30) * 5.0, .02, Math.sin(a30) * 5.0];
  const kneel = pdPolar(30, 4.4), yawOut = pdYaw(Math.cos(a30), Math.sin(a30));
  pdVoxIsl();
  await pdScene('c5-run', async () => {
    const lm = pdPolar(30, 4.5); pdLeoMark('vox falls', lm[0], lm[1], ix, iz);
    pdShot(...pdOts(pdLA(), { x: ix, z: iz, h: 1.2, o: F.e && F.e.o }, 3));
    const sm = S.seam[2], [sx, sz] = PD_VOX_SEAM; sm.to = 1; AU.sfx('whoosh', .5);
    await wait(RM ? .3 : .9);
    // they let go and step back through
    await pdTween(.9, k => G2.forEach((g, i) => { const s = i ? 1 : -1, tx = -Math.sin(a30), tz = Math.cos(a30), x0 = ix + tx * s * .62 + Math.cos(a30) * .35, z0 = iz + tz * s * .62 + Math.sin(a30) * .35; pdGrabPut(g, x0 + (sx - x0) * k, z0 + (sz - z0) * k, sx, sz, k < 1 ? .25 : 0); }));
    G2.forEach(g => { g.e.o.visible = false; }); sm.to = 0; S.voxHeld = false;
    // the island starts to go; he runs
    let sinkK = 0; const sinkT0 = performance.now(), sink = () => { sinkK = Math.min(1, (performance.now() - sinkT0) / 1000 / (RM ? 1 : 9)); pdVoxIslSink(sinkK * .08); };   // only a shudder while he runs: the stones stay under him
    AU.sfx('crash', .5); if (!RM) S.kick += .04;
    await say('vox', 'Go. Go, go');
    F.face = null; F.route = [pdPolar(30, 7.5), pdPolar(30, 6.6)]; F.tgt = null;
    { const c = pdPolar(30, 6.4), t = [-Math.sin(a30), Math.cos(a30)]; pdShot([c[0] + t[0] * 4.2, 1.7, c[1] + t[1] * 4.2], [Math.cos(a30) * 7.6, .4, Math.sin(a30) * 7.6]); }
    await until(() => { sink(); return (!F.tgt && !F.route.length) || SKIP.on || PD.run !== run; }); F.route = []; F.tgt = null; [F.x, F.z] = pdPolar(30, 6.6);
    // the stones drop from under him as he jumps for the rim; his own island stays behind him, only starting to go,
    // so every shot of the jump and the hang shows where he came from (it goes under later, in the grip and after)
    pdVoxIslSink(.1); AU.sfx('crash', .4);
    const [jx, jz] = pdPolar(30, 6.6), H = F.hang = { at, a: a30, yaw: pdYaw(-Math.cos(a30), -Math.sin(a30)), slide: 0, fall: 0, t: 0 };
    F.hang = null;
    const low = [lm[0] - Math.cos(a30) * 1.1 - Math.sin(a30) * .7, 1.95, lm[1] - Math.sin(a30) * 1.1 + Math.cos(a30) * .7];
    // side-on and close, outside the rim: the jump, short, and his hand on the stone
    { const tx = -Math.sin(a30), tz = Math.cos(a30), mx = (jx + at[0]) / 2, mz = (jz + at[2]) / 2;
      pdShot([mx + tx * 3.1 + Math.cos(a30) * .4, .5, mz + tz * 3.1 + Math.sin(a30) * .4], [mx, -.1, mz]); }
    await pdTween(RM ? .05 : .8, k => { F.x = jx + (at[0] * 1.02 - jx) * k; F.z = jz + (at[2] * 1.02 - jz) * k; F.jy = Math.sin(k * Math.PI) * .7 - k * 1.1; pdVoxIslSink(.1 + k * .1); });
    pdVoxIslSink(.2);
    F.jy = 0; F.hang = H; AU.sfx('hit', .5); haptic(60); if (!RM) S.kick += .05;
    await wait(RM ? .4 : 1);
    // low, over Leo's shoulder: one hand on the rim
    pdShot(low, [at[0] * 1.06, -.5, at[2] * 1.06]);
    await wait(RM ? .4 : 1.1);
    pdLeoUnmark(false);
  });
  if (PD.run !== run) return;
  // 3. the grip, in first person: Leo kneels at the rim and has his hand
  const fwd = [Math.cos(a30), Math.sin(a30)], rt = [-Math.sin(a30), Math.cos(a30)];
  const eye = [Math.cos(a30) * 4.9 - rt[0] * .42, 1.05, Math.sin(a30) * 4.9 - rt[1] * .42], look = [at[0] + fwd[0] * .25 + rt[0] * .05, -1.0, at[2] + fwd[1] * .25 + rt[1] * .05];
  const ctx = { eye, look, rt, sh: [eye[0] - fwd[0] * .05 + rt[0] * .34, eye[1] - .26, eye[2] - fwd[1] * .05 + rt[1] * .34], bits: pdRimBits(at, a30) };
  PD.ml.decoy.o.visible = false; PD.x = kneel[0]; PD.z = kneel[1]; PD.yaw = yawOut;
  let R = null;
  await pdScene('c5-grip', async () => {
    pdVoxIslSink(.6); F.hang.at = [at[0] + fwd[0] * .1, .16, at[2] + fwd[1] * .1];
    R = await pdGrip(run, ctx);
    // 4. the slip: his hand slides out; hold on Leo's empty hand
    await pdTween(.7, k => { F.hang.slide = .1 + k * .14; pdGripArmPut(ctx.sh, [at[0] + fwd[0] * .05, at[1] + .02, at[2] + fwd[1] * .05], k); ctx.bits.step(.02); });
    F.hang.fall = .4;
    const hp = [at[0] + fwd[0] * .05, at[1] + .02, at[2] + fwd[1] * .05];
    pdShot([eye[0] - rt[0] * .05, eye[1] - .2, eye[2] - rt[1] * .05], hp);
    for (let i = 0; i <= 8 && !SKIP.on; i++) { F.hang.fall = .4 + i * i * .02; pdGripArmPut(ctx.sh, hp, 1); await wait(RM ? .02 : .05); }
    S.garm.g.visible = false;
    // out of his eyes: Leo flat on the rim, his arm still down over the edge, and Vox going away under him
    const L = pdReachRim(M.decoy, at, a30), cl = pdFallCloud(at);
    const below = f => [at[0] + fwd[0] * 1.5 + rt[0] * .9, at[1] - 1.6 - f, at[2] + fwd[1] * 1.5 + rt[1] * .9];
    if (RM) { F.hang.fall = 1.2; pdRufHang(0); pdShot(below(1.2), [at[0], at[1] + .4, at[2]]); await wait(1.6); }
    else await pdTween(2.8, k => { F.hang.fall = 1 + k * k * 9; pdRufHang(0); const c = below(F.hang.fall); pdShot(c, [at[0] - fwd[0] * .2, at[1] + .5, at[2] - fwd[1] * .2]); });
    await wait(RM ? .3 : .5);
    // from over his shoulder: Vox, small now, into the cloud, and it closes over him. No sound.
    ctx.bits.kill();
    const top = [at[0] + fwd[0] * 1.6 + rt[0] * .5, at[1] + 1.9, at[2] + fwd[1] * 1.6 + rt[1] * .5];
    pdShot(top, [at[0] + fwd[0] * 1.9, -24, at[2] + fwd[1] * 1.9]);
    await pdTween(RM ? .1 : 4.5, k => { F.hang.fall = 10 + k * k * 28; cl.close(k); });
    if (RM) { F.hang.fall = 40; cl.close(1); await wait(1.2); }
    F.e.o.visible = false; F.hang = null;
    await wait(RM ? .4 : 1.4);
    // the island goes under, and Leo is still lying there
    pdShot([Math.cos(a30) * 3 - Math.sin(a30) * 3.5, 1.4, Math.sin(a30) * 3 + Math.cos(a30) * 3.5], [ix, -1, iz]);
    await pdTween(RM ? .1 : 3.2, k => { pdVoxIslSink(.6 + k * .4); });
    pdVoxIslSink(1); S.voxSunk = true; pdSgRenav();
    await wait(RM ? .5 : 1);
    cl.kill(); pdLeoUnmark(false);
  });
  if (PD.run !== run) return;
  // 5. Leo sits at the rim where he went over, his legs over the edge. He says nothing.
  await pdScene('c5-rim', async () => {
    const L = M.decoy, sx = Math.cos(a30) * 4.96, sz = Math.sin(a30) * 4.96;
    pdLeoMark('seated', sx, sz, sx * 2, sz * 2); pdSeatRim(L, sx, sz, a30);
    pdShot(...pdSeatShot(L, a30));
    await wait(RM ? 1.6 : 4.5);
    pdLeoUnmark(false);
  });
  if (PD.run !== run) return;
  S.grip = S.grip || R; W.o.visible = false; W.tgt = null; checkpoint(8);
  await pdAfter(run);
}
// Leo flat on his front at the rim where Vox went over, facing out, one arm still down over the edge. He's put on a
// mark at his feet (so the mark check holds); sh is where his shoulders are, for the shot over them
function pdReachRim(L, at, a) {
  const c = Math.cos(a), s = Math.sin(a), len = 1.45, fx = at[0] - c * len, fz = at[2] - s * len;   // (in metres: the body's scale is in px)
  pdLeoMark('reaching', fx, fz, at[0], at[2]);
  L.o.position.set(fx, pdMlGround(fx, fz) + .14, fz); L.o.rotation.set(0, pdYaw(c, s), -1.5);
  L.arms[1].a.rotation.set(0, 0, 1.2); L.arms[0].a.rotation.set(0, 0, 2.4); L.legs[0].rotation.set(0, 0, .05); L.legs[1].rotation.set(0, 0, -.08);
  if (L.head) L.head.rotation.set(0, 0, -.55);
  return { o: L.o, sh: [at[0] - c * .25, at[2] - s * .25] };
}
// the cloud below the islands, and the part of it that closes over where he fell
function pdFallCloud(at) {
  const S = PD.sg, T = R3.T3;
  if (!S.cloudT) S.cloudT = pdTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(206,182,176,.95)'); r.addColorStop(.6, 'rgba(150,110,104,.6)'); r.addColorStop(1, 'rgba(90,50,44,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const m = new T.SpriteMaterial({ map: S.cloudT, transparent: true, depthWrite: false, fog: false }), sp = [];
  for (let i = 0; i < 9; i++) { const s = new T.Sprite(m), a = i / 9 * 6.283, r = i === 8 ? 0 : 7 + (i % 3) * 2; s.userData.p = [Math.cos(a) * r, Math.sin(a) * r]; s.scale.set(9, 9, 1); S.root.add(s); sp.push(s); }
  const put = k => sp.forEach((s, i) => { const [ox, oz] = s.userData.p, f = i === 8 ? 1 : 1 - k * .8; s.position.set(at[0] + ox * f, -32, at[2] + oz * f); s.material.opacity = .7 + k * .3; s.scale.setScalar(9 + k * 5); });
  put(0);
  return { close: put, kill: () => sp.forEach(s => S.root.remove(s)) };
}
// Leo sitting on the rim: his hips on the edge, his legs hanging down over it, his hands on the stone beside him
function pdSeatRim(L, x, z, a) {
  L.o.visible = true; pdGhost(L, 0); const sc = L.o.scale.y || 1, hip = .86 * 1.76 / 1.8;
  L.o.position.set(x, .06 - hip * sc / (sc || 1), z); L.o.rotation.set(0, pdYaw(Math.cos(a), Math.sin(a)), 0);
  L.legs[0].rotation.set(0, 0, .85); L.legs[1].rotation.set(0, 0, .74);
  L.arms[0].a.rotation.set(0, 0, -.35); L.arms[1].a.rotation.set(0, 0, -.35); if (L.head) L.head.rotation.set(0, 0, -.3);
  L.body.rotation.z = .05;
}
// side-on and low from outside the rim, so his legs over the edge are in the frame
function pdSeatShot(L, a) {
  const T = R3.T3, ox = Math.cos(a), oz = Math.sin(a), tx = -oz, tz = ox, p = L.o.position;
  const look = [p.x + ox * .3, .1, p.z + oz * .3];
  for (const side of [1, -1]) for (const [r, t, y] of [[1.4, 2.6, .25], [1.8, 3, .45], [1, 2.2, .1]]) {
    const c = [p.x + ox * r + tx * side * t, y, p.z + oz * r + tz * side * t];
    if (pdSeeOk(c, [p.x + ox * .45, -.4, p.z + oz * .45], [L.o]) && pdSeeOk(c, [p.x, .9, p.z], [L.o])) return [c, look, [c[0] - tx * side * .2, c[1], c[2] - tz * side * .2], look, 5];
  }
  return [[p.x + ox * 1.4 + tx * 2.6, .25, p.z + oz * 1.4 + tz * 2.6], look, null, null, 0];
}
/* ---------- Ranger ----------
   The man who runs the Registry. Only ever a voice and a shape in Past Due: a silhouette against his window in the
   Prologue, and at the very end a masked man on the summit of the Far Range. His face is never seen and he never says
   his name (Paid in Full 3 is where both come out). His own design: a smooth pale mask with one thin line of gold across
   it, a long dark coat hung with small brass instruments. sil: everything flat black, for the Prologue. */
LOOK.ranger = { name: 'The man in the mask', skin: '#a88466', hair: '#141416', top: '#17181c', top2: '#22242b', legs: '#141519', col: '#d8c08a', mask: '#d9d6cc' };
// in the Prologue he's only a voice and a shape: the portrait is a silhouette
LOOK.rangerv = Object.assign({}, LOOK.ranger, { sil: true });
function pdRanger(par, sil) {
  const T = R3.T3, e = pdPerson(LOOK.ranger, 1.88, par), H = e.head;
  const coat = pdMat('MeshStandardMaterial', { color: 0x17181c, roughness: .8 }), brass = pdMat('MeshStandardMaterial', { color: 0xb58a3c, roughness: .3, metalness: .85 });
  const mask = pdMat('MeshStandardMaterial', { color: 0xece6da, roughness: .22, metalness: .05 }), gold = pdMat('MeshStandardMaterial', { color: 0xd9a83a, roughness: .2, metalness: 1, emissive: 0x3a2808 });
  const dark = new T.MeshBasicMaterial({ color: 0x050506, fog: false });
  // his own head: a dark hood over it, and the mask in front (the face under it is never built)
  for (const o of H.children) o.visible = false;
  const hg = new T.Group(); H.add(hg);
  const box = (w, h, d, m, x, y, z, p) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; (p || hg).add(o); return o; };
  const sph = (m, x, y, z, sx, sy, sz, p) => { const o = new T.Mesh(new T.SphereGeometry(1, 24, 16), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; (p || hg).add(o); return o; };
  // the hood is an open shell that stops at the rim's plane (x .105), so its front never crosses the mask; the rim's
  // opening is wider than the mask, and the rim's tube covers the hood's cut edge
  const hcut = Math.acos((.105 + .035) / .19), hgeo = new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, hcut, Math.PI - hcut); hgeo.rotateZ(-Math.PI / 2);
  const hood = new T.Mesh(hgeo, coat); hood.position.set(-.035, .03, 0); hood.scale.set(.19, .225, .195); hood.castShadow = true; hg.add(hood);
  if (!coat.userData.dbl) { coat.side = T.DoubleSide; coat.userData.dbl = 1; }
  const rim = new T.Mesh(new T.TorusGeometry(.15, .03, 10, 28), coat); rim.rotation.y = Math.PI / 2; rim.position.set(.105, .03, 0); hg.add(rim);
  // the mask: a shallow shell, centred on the hood, whose edge at the rim's plane stays inside the rim's opening (.12)
  const MK = [.07, .135, .11], MC = [.14, .03, 0];
  sph(mask, MC[0], MC[1], MC[2], ...MK);
  // the gold line runs across the mask's surface, corner to corner
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, th = -.95 + t * 1.9, ph = .5 - t * .85, r = 1.025; pts.push(new T.Vector3(MC[0] + MK[0] * r * Math.cos(ph) * Math.cos(th * .9), MC[1] + MK[1] * r * Math.sin(ph), MC[2] + MK[2] * r * Math.cos(ph) * Math.sin(th * .9))); }
  const line = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .0045, 6), gold); hg.add(line); void line;
  for (const s of [-1, 1]) { const yy = .035, zz = .045, ex = MC[0] + MK[0] * Math.sqrt(1 - (yy / MK[1]) ** 2 - (zz / MK[2]) ** 2) + .001; const ey = sph(dark, ex, MC[1] + yy, s * zz, .006, .007, .022); ey.castShadow = false;
    const sq = Math.sqrt(1 - (yy / MK[1]) ** 2 - (zz / MK[2]) ** 2); ey.rotation.y = -s * Math.atan(MK[0] * zz / (MK[2] * MK[2]) / sq); }   // the slit follows the mask's curve
  // the coat: a high collar, the skirt down to his knees, and the brass on it (a compass, two vials, a small ring dial)
  const col = new T.Mesh(new T.TorusGeometry(.17, .075, 12, 28), coat); col.rotation.x = Math.PI / 2; col.position.set(0, 1.55, 0); col.castShadow = true; e.body.add(col);
  // a standing collar inside the roll, up to the hood's rim
  const stand = new T.Mesh(new T.CylinderGeometry(.135, .15, .16, 24, 1, true), coat); stand.position.set(0, 1.64, 0); e.body.add(stand);
  const sk = new T.Mesh(new T.CylinderGeometry(.21, .29, .6, 10, 1, true), coat); sk.position.set(0, .66, 0); e.body.add(sk);
  const dial = new T.Mesh(new T.TorusGeometry(.04, .009, 6, 18), brass); dial.position.set(.17, 1.3, .07); dial.rotation.y = Math.PI / 2; e.body.add(dial);
  box(.006, .05, .006, brass, .172, 1.3, .07, e.body);
  for (const s of [-1, 1]) { const v = new T.Mesh(new T.CylinderGeometry(.016, .016, .09, 8), brass); v.position.set(.16, .98, s * .14); e.body.add(v); }
  const ring = new T.Mesh(new T.TorusGeometry(.03, .006, 6, 16), brass); ring.position.set(.16, 1.12, -.12); e.body.add(ring);
  // a long gun slung across his back, brass-bound, and a short sidearm at his hip. He never fires either
  const steel = pdMat('MeshStandardMaterial', { color: 0x2a2c31, roughness: .45, metalness: .7 }), stockM = pdMat('MeshStandardMaterial', { color: 0x3a2618, roughness: .7 });
  const gun = new T.Group(); gun.position.set(-.2, 1.18, 0); gun.rotation.x = .62; e.body.add(gun);
  const bar = new T.Mesh(new T.CylinderGeometry(.015, .019, 1.0, 10), steel); bar.position.y = .32; gun.add(bar);
  box(.05, .4, .07, stockM, 0, -.34, 0, gun);
  for (const y of [-.1, .22, .56]) { const b = new T.Mesh(new T.CylinderGeometry(.026, .026, .035, 12), brass); b.position.y = y; gun.add(b); }
  const sling = box(.02, .78, .035, coat, .02, 0, 0, gun); sling.position.set(.19, .02, 0); sling.rotation.x = 0;
  box(.075, .16, .055, coat, .02, .9, -.21, e.body);
  const grip = box(.032, .085, .032, stockM, .045, 1.0, -.21, e.body); grip.rotation.z = -.35;
  const cap = new T.Mesh(new T.TorusGeometry(.02, .005, 6, 14), brass); cap.position.set(.05, 1.045, -.21); cap.rotation.x = Math.PI / 2; e.body.add(cap);
  if (sil) e.o.traverse(o => { if (o.isMesh) o.material = dark; });
  return { e };
}

/* ---------- after the siege: Wukong comes back, sees who they were, and sends Leo home ----------
   The hub, quiet. The agents Leo fought lie where they fell. Then Wukong breaks out of the Registry's cell; the people in
   the helmets wake up as themselves, and he sees it. He turns on Leo and sends him away. Nothing graphic: they were
   knocked down, and they get up. */
const pdCivLook = (name, skin, hair) => ({ name, skin, hair, top: '#24262b', top2: '#24262b', legs: '#24262b', col: '#dfe6ee' });
LOOK.civ0 = pdCivLook('A young man', '#b5835c', '#1c1a18'); LOOK.civ1 = pdCivLook('A woman', '#8f6446', '#2a1d16');
LOOK.civ2 = pdCivLook('An old man', '#c49a78', '#b9b6b0'); LOOK.civ3 = pdCivLook('A girl', '#9c6d4c', '#141210');
const PD_CIV = [{ k: 'civ0', at: [-2.3, 1.2], yaw: [1, -.2] }, { k: 'civ1', at: [2.6, -1.1], yaw: [-1, .3] }, { k: 'civ2', at: [-.9, -2.9], yaw: [.2, 1] }, { k: 'civ3', at: [2.4, 3.0], yaw: [-.3, -1], h: 1.5 }];
// what they had on them, under the suits: kept small and plain (beads, a child's drawing, a ribbon, a tin)
function pdKeepMesh(k) {
  const T = R3.T3, g = new T.Group();
  if (k === 0) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(.012, 8, 6), pdMat('MeshStandardMaterial', { color: [0xd04a3a, 0xe9c46a, 0x2a9d8f][i % 3], roughness: .4 })); b.position.set(Math.cos(a) * .04, .012, Math.sin(a) * .04); g.add(b); } }
  else if (k === 1) {
    const t = pdTex(128, 96, (c, w, h) => { c.fillStyle = '#f4efe3'; c.fillRect(0, 0, w, h); c.lineWidth = 4; c.strokeStyle = '#2f6fb5'; c.strokeRect(30, 44, 44, 34); c.beginPath(); c.moveTo(26, 46); c.lineTo(52, 22); c.lineTo(78, 46); c.strokeStyle = '#c0392b'; c.stroke(); c.fillStyle = '#f2b632'; c.beginPath(); c.arc(102, 20, 11, 0, 7); c.fill(); c.strokeStyle = '#3f8a4a'; c.beginPath(); c.moveTo(0, 84); c.lineTo(w, 84); c.stroke(); });
    const m = new T.Mesh(new T.PlaneGeometry(.16, .12), new T.MeshStandardMaterial({ map: t, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })); m.rotation.x = -Math.PI / 2; m.position.y = .004; g.add(m);
  } else if (k === 2) { const m = new T.Mesh(new T.BoxGeometry(.22, .006, .025), pdMat('MeshStandardMaterial', { color: 0xc8324a, roughness: .6 })); m.position.y = .003; m.rotation.y = .5; g.add(m); }
  else { const m = new T.Mesh(new T.CylinderGeometry(.04, .04, .025, 14), pdMat('MeshStandardMaterial', { color: 0x9aa3a8, roughness: .35, metalness: .7 })); m.position.y = .0125; g.add(m); }
  return g;
}
// an agent down in the siege sometimes leaves something behind on the stone. It stays there
function pdKeepDrop(a) {
  const S = PD.sg; S.keeps = S.keeps || [];
  if (S.keeps.length >= 6 || S.down % 4 !== 2) return;
  const g = pdKeepMesh(S.keeps.length % 4), x = a.x + .3, z = a.z - .2; g.position.set(x, pdMlGround(x, z), z); g.rotation.y = Math.random() * 6; S.root.add(g); S.keeps.push(g);
}
// a person in the suit, on the stone: k 0 lying on his back, 1 sitting up (the hip stays where it is)
function pdCivPose(c, k) {
  const o = c.e.o, [fx, fz] = c.f, y = pdMlGround(c.x, c.z), hip = .86 * c.h / 1.8, s = k * k * (3 - 2 * k);
  o.position.set(c.x + fx * hip * (1 - s), y + .12 - hip * s, c.z + fz * hip * (1 - s)); o.rotation.set(0, pdYaw(fx, fz), Math.PI / 2 * (1 - s));
  c.e.legs.forEach((l, i) => { l.rotation.z = s * (1.45 + i * .06); }); c.e.arms.forEach(a => { a.a.rotation.z = s * .5; });
}
function pdCivs() {
  const S = PD.sg; if (S.civ) { for (const c of S.civ) { c.e.o.visible = true; if (c.hel.parent !== c.e.head) { c.e.head.add(c.hel); c.hel.position.set(0, 0, 0); c.hel.rotation.set(0, 0, 0); } for (const o of c.e.head.children) o.visible = o === c.hel; pdCivPose(c, 0); } return S.civ; }
  S.civ = PD_CIV.map(d => { const h = d.h || 1.8, e = pdPerson(LOOK[d.k], h, S.root); pdRegDress(e); const n = Math.hypot(...d.yaw); const c = { e, h, x: d.at[0], z: d.at[1], f: [d.yaw[0] / n, d.yaw[1] / n], hel: e.hel.g, look: d.k }; pdCivPose(c, 0); return c; });
  return S.civ;
}
// the helmet comes off: from his head to the stone beside him
async function pdCivUnhelm(c) {
  const T = R3.T3, S = PD.sg, h = c.hel; h.updateWorldMatrix(true, false); S.root.attach(h);
  for (const o of c.e.head.children) o.visible = true;
  const p0 = h.position.clone(), p1 = new T.Vector3(c.x - c.f[1] * .45, pdMlGround(c.x, c.z) + .12, c.z + c.f[0] * .45), r0 = h.rotation.z;
  await pdTween(.8, k => { h.position.lerpVectors(p0, p1, k); h.position.y += Math.sin(k * Math.PI) * .25; h.rotation.z = r0 + k * 1.5; });
  AU.sfx('hit', .25);
}
// every frame after the siege: the wind, and now and then something falling away somewhere
function pdAftStep(dt) {
  const S = PD.sg, A = S.aft; if (!A) return;
  if (A.wind != null) { A.wind -= dt; if (A.wind <= 0) { A.wind = 3 + Math.random() * 3; AU.noise(2.6, .025, 260, .5, 'lowpass'); } }
  if (A.deb != null) { A.deb -= dt; if (A.deb <= 0) { A.deb = 6 + Math.random() * 6; setTimeout(() => { if (PD.on && S.aft) AU.sfx('crash', .12); }, 300); } }
}
function pdBlur(on) { const c = R3.rnd && R3.rnd.domElement; if (c) c.style.filter = on && !RM ? 'blur(1.1px)' : ''; }
// the hub after the siege: rubble, the barricades as they were left, no Wukong, no Vox, Vance gone, the agents down
function pdAftSet() {
  const S = PD.sg, M = PD.ml, W = M.wk, F = PD.ruf;
  if (!S.obs.length) pdSgHubSet();
  for (const l of S.lan) { l.g.visible = false; l.l.intensity = 0; }   // the lanterns are out
  for (const w of S.walls) { w.on = false; w.m.visible = false; } S.noVox = true; S.noWk = true; S.q = []; for (const a of S.ag) pdAgOff(a);
  W.o.visible = false; W.tgt = null; W.ko = false; if (F.e) F.e.o.visible = false; F.tgt = null;
  if (S.ve) { S.ve.o.visible = false; S.ve.tell.material.opacity = 0; S.ve.beam.visible = false; }
  // the portal home is dead: its frame still stands, dark, with nothing in it
  M.home.visible = true; M.rim1.visible = false; M.seal1.visible = M.seal2.visible = false; if (M.rim2) M.rim2.visible = false; M.seams.forEach(s => { s.to = s.k = 0; s.m.visible = false; }); if (S.shard && S.shard.parent) S.shard.parent.remove(S.shard);
  M.decoy.o.visible = false; pdSgDecay(3, true); S.hzRate = 0; S.hzT = null; S.warm = true; pdSgNight(.62, true);
  S.boss = null; pdCivs();
}
// his giant form on the hub, as the cell left him (pdWkFig at stage 2, with the cap, the chain mail and the boots):
// built once, a child of his own figure, so everything that moves him moves it. on: show it, the chibi figure hidden
function pdWkGiant(on) {
  const M = PD.ml, W = M.wk, T = R3.T3;
  if (on && !W.giant) {
    const mats = {}; const mm = c => mats[c] || (mats[c] = pdMat('MeshStandardMaterial', { color: c, roughness: .8 }));
    const F = pdWkFig(mm); pdWkGear(F); pdWkFigPose(F, 2); F.arms.forEach(L => { L.p.rotation.z = L.s * .12; });
    const o = new T.Group(); o.add(F.o); o.userData.wkg = 1; W.giant = { o, F };
    const st = new T.Group(); const rod = new T.Mesh(new T.CylinderGeometry(.05, .05, 3.9, 12), pdMat('MeshStandardMaterial', { color: 0xC0271C, roughness: .5 })); st.add(rod);
    [-1, 1].forEach(k => { const c = new T.Mesh(new T.CylinderGeometry(.065, .065, .16, 12), pdMat('MeshStandardMaterial', { color: 0xE8B930, roughness: .35, metalness: .6, emissive: 0x3a2500 })); c.position.y = k * 1.95; st.add(c); });
    F.hands[1].add(st); st.scale.setScalar(1 / (F.q.sc || 1)); W.giant.st = st;
    // the figure is built facing +z; his own figure turns by rotation.y towards what he faces, the same way
    W.o.add(o);
  }
  if (!W.giant) return;
  const sc = W.o.scale.x || 1; W.giant.o.scale.setScalar(1 / sc);
  W.giant.o.visible = on; W.o.children.forEach(c => { if (c !== W.giant.o) c.visible = !on; });
  W.big = on;
}
const pdWsay = (zh, py, en) => say('wukong', pdWk(zh, py, en));
async function pdAfter(run) {
  const S = PD.sg, M = PD.ml, W = M.wk, fd = $('fade'), L = M.decoy;
  fd.classList.add('on'); await wait(.5);
  pdAftSet(); pdSgShow(false); S.on = true; S.mode = 'none'; S.hp = S.hpMax = 100; S.drag = null; PD.roll = 0; PD.shake = 0; pdBlur(false);
  for (const b of S.obs || []) { b.hp = 0; pdSgBarLook(b); b.g.visible = false; }
  S.aft = { wind: .5, deb: 4 };
  // 1. the aftermath: walk about. It's quiet, and the agents lie where they fell
  pdFree(.6, 2.2, Math.atan2(-(.2), -(-2))); PD.eye = S.eye = 1.6;
  fd.classList.remove('on');
  caption('Mandalink world', 'After the siege');
  G.obj = 'Look around';
  const t0 = performance.now(); setTimeout(() => { if (PD.run === run && S.aft) bark('leo', 'Quiet.', 3); }, 2500);
  setTimeout(() => { if (PD.run === run && S.aft) bark('leo', 'They’re still breathing. All of them.', 4); }, 11000);
  await pdGate(() => PD.run !== run || performance.now() - t0 > 22000 || G.failed);
  if (PD.run !== run) return;
  PD.free = false; G.obj = ''; S.aft = null;
  // 2. somewhere else in the Registry, the cell that was holding him can't
  fd.classList.add('on'); await wait(.6);
  const mlSc = PD.sc; PD.post = { id: 0 };
  try { await pdPostWukong(run, 'e-cell'); } finally { if (PD.post) pdPostDrop(); PD.post = null; $('pdSage').classList.add('hide'); PD.shake = 0; }
  if (PD.run !== run) return;
  // 3. back on the hub: he comes down out of the sky, and they wake up
  PD.sc = mlSc; PD.where = 'ml'; PD.lock = true; PD.cam.near = .05; PD.cam.far = 600;
  const lx = .6, lz = 2.2, C = pdCivs();
  // out cold, the frame loop laid his figure on its side (rotation.z); stand it back up, still facing the way it was
  W.ko = false; W.koZ = null; W.lift = 0; W.o.rotation.set(0, W.o.rotation.y, 0); M.staff.visible = false; if (W.hand) W.hand.visible = true; pdWkCloud(true);
  await pdScene('e-wake', async () => {
    pdLeoMark('wake', lx, lz, 0, 0);
    // he comes back as the cell left him: the giant, in the cap, the chain mail and the boots, the staff in his hand
    W.o.visible = true; pdWkGiant(true); W.x = -9; W.z = -7; W.lift = 6; W.face = null; pdWkGo(-2.4, -2, 8);
    pdShot([lx + 3.4, 1.1, lz - .2], [-6, 6, -5], [lx + 3.8, 1, lz - .4], [-2.4, 3, -2], 2.2);
    fd.style.transition = 'opacity .8s'; fd.classList.remove('on'); AU.sfx('whoosh');
    for (let i = 0; i < 30 && W.lift > 0; i++) { W.lift = Math.max(0, W.lift - .2); await wait(.05); } W.lift = 0; fd.style.transition = '';
    AU.sfx('crash', .6); haptic(90); if (!RM) PD.shake = .5; pdSgCrack(W.x, W.z); await wait(RM ? .2 : .5); PD.shake = 0;
    await pdWsay('人呢？', 'Rén ne?', 'Where are they?');
    // the first one stirs, sits up, and pulls the helmet off
    const a = C[0]; W.face = [a.x, a.z];
    pdShot([a.x + a.f[0] * 2.4 - a.f[1] * 1.2, 1.2, a.z + a.f[1] * 2.4 + a.f[0] * 1.2], [a.x, .6, a.z]);
    await pdTween(RM ? .1 : 1.6, k => pdCivPose(a, k)); if (RM) await wait(.6);
    a.e.arms.forEach(r => { r.a.rotation.z = 2.4; }); await wait(RM ? .3 : .5);
    await pdCivUnhelm(a); a.e.arms.forEach(r => { r.a.rotation.z = .4; });
    await wait(RM ? .4 : .9);
    await say(a.look, '…Where is this?');
    // the others, one after another
    for (const c of C.slice(1)) pdTween(RM ? .1 : 1.8, k => pdCivPose(c, k));
    pdShot([2.4, 2.6, 4.6], [0, .4, 0], [2.6, 2.4, 4.2], [0, .5, 0], 4);
    await wait(RM ? .8 : 2);
    await Promise.all(C.slice(1).map(c => pdCivUnhelm(c)));
    // the woman finds a string of beads on the stone, and holds it
    const b = C[1], bd = pdKeepMesh(0); S.root.add(bd); bd.position.set(b.x + b.f[0] * .5, pdMlGround(b.x, b.z), b.z + b.f[1] * .5); S.civBeads = bd;
    pdShot([b.x + b.f[0] * 1.6 + b.f[1] * .9, 1.0, b.z + b.f[1] * 1.6 - b.f[0] * .9], [b.x + b.f[0] * .3, .35, b.z + b.f[1] * .3]);
    await wait(RM ? .5 : 1.2);
    b.e.arms[1].a.rotation.z = 1.2; const hd = b.e.arms[1].hd; bd.position.set(0, 0, 0); hd.updateWorldMatrix(true, false); hd.add(bd); bd.scale.setScalar(1 / (b.e.o.scale.x || 1)); bd.rotation.set(Math.PI / 2, 0, 0);
    await say(b.look, 'My daughter made this. I was at home.');
    await say(C[2].look, 'Who are you people?');
    // Wukong looks from them to Leo
    W.face = [C[3].x, C[3].z];
    pdShot(...pdOts(pdLA(), { x: W.x, z: W.z, h: 4.6, o: W.o }, 3));
    await wait(RM ? .8 : 2.2);
    W.face = [lx, lz];
    pdLeoUnmark(false);
  });
  if (PD.run !== run) return;
  // 4. he turns on Leo, and sends him away
  await pdScene('e-sent', async () => {
    pdLeoMark('sent', lx, lz, W.x, W.z);
    pdShot(...pdOts(pdLA(), { x: W.x, z: W.z, h: 4.6, o: W.o }, 3));
    await pdWsay('他们是人。', 'Tāmen shì rén.', 'They were people.');
    pdShot(...pdOts({ x: W.x, z: W.z, h: 4.6, o: W.o }, pdLA(), 3));
    await say('leo', 'I didn’t know.');
    pdShot(...pdOts(pdLA(), { x: W.x, z: W.z, h: 4.6, o: W.o }, 3));
    await pdWsay('你没问。', 'Nǐ méi wèn.', 'You didn’t ask.');
    pdWkGo(lx - (lx - W.x) * .35, lz - (lz - W.z) * .35, 3);
    await wait(RM ? .3 : 1);
    await say('leo', 'Wukong—');
    await pdWsay('回去。', 'Huíqù.', 'Go back.');
    // the staff comes down on the stone: a wind off it that takes Leo up and away
    pdShot([lx + 2.6, 1.4, lz + 2.2], [lx, 1.2, lz]); AU.sfx('crash'); AU.sfx('whoosh'); haptic(140); pdFlash(); if (!RM) PD.shake = .8;
    pdSgCrack(W.x, W.z);
    pdShot([lx, 1.6, lz], [lx, 30, lz - 40], [lx, 6, lz + 4], [lx, 60, lz - 80], 1.4);
    fd.style.transition = 'opacity .9s'; fd.style.background = '#f4f6f8'; fd.classList.add('on'); AU.noise(2.2, .06, 900, .6, 'lowpass');
    await wait(1.4); fd.style.transition = ''; PD.shake = 0;
    pdLeoUnmark(false);
  });
  fd.classList.add('on');
  if (PD.run !== run) return;
  // the hub left as it was: no one on it
  for (const c of S.civ || []) c.e.o.visible = false; if (S.civBeads && S.civBeads.parent) S.civBeads.parent.remove(S.civBeads);
  pdWkGiant(false); W.o.visible = false; pdWkCloud(false);
  await pdSummit(run);
}

/* ---------- the end: the summit of the Far Range ----------
   Leo comes to on the summit, by the flag, alone. Behind him, Bangalore and the water; ahead, for the first time, the
   patchwork of lands beyond the range. A man in a pale mask walks up the ridge and stands beside him. A few lines.
   Black. */
const PD_PEAK = { R: 1500, low: -430, tu: .53, tv: .59 };   // tu, tv: the red and white tower's top on the band
function pdPeakSky(w, h) {
  return pdTex(w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d1430'); gr.addColorStop(.45, '#2b3a66'); gr.addColorStop(.62, '#a2675a'); gr.addColorStop(.7, '#e2a06a'); gr.addColorStop(1, '#1a1c2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
// the band round the horizon: Bangalore's lights behind him (u .5, +z), the patchwork's far lands ahead (u 0, −z)
function pdPeakBand() {
  return pdTex(2048, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const hz = h * .62;
    // Bangalore: a long low glow and the city's lights, across the water
    const bx = w * .5, bw = w * .3, glow = g.createRadialGradient(bx, hz, 4, bx, hz, bw * .6); glow.addColorStop(0, 'rgba(255,190,120,.55)'); glow.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = glow; g.fillRect(bx - bw, 0, bw * 2, h);
    g.fillStyle = 'rgba(28,30,44,.95)'; for (let x = bx - bw / 2; x < bx + bw / 2; x += 6) { const t = 6 + ((x * 37) % 23) + (Math.abs(x - bx) < 60 ? 26 : 0); g.fillRect(x, hz - t, 5, t + 2); }
    for (let i = 0; i < 520; i++) { const x = bx - bw / 2 + ((i * 97) % bw), y = hz - ((i * 53) % 30); g.fillStyle = i % 5 ? 'rgba(255,214,150,.9)' : 'rgba(255,255,230,.95)'; g.fillRect(x, y, 2, 2); }
    // the shallows round it, turquoise, with a line of buoys; and a red and white tower that Leo's Bangalore never had
    const sh = g.createLinearGradient(0, hz, 0, hz + 28); sh.addColorStop(0, 'rgba(70,205,195,.9)'); sh.addColorStop(1, 'rgba(40,120,140,0)'); g.fillStyle = sh; g.fillRect(bx - bw * .62, hz + 1, bw * 1.24, 28);
    for (let i = 0; i < 22; i++) { const x = bx - bw * .55 + i * bw * 1.1 / 21; g.fillStyle = i % 2 ? '#ff8a3a' : '#ffe6c0'; g.fillRect(x, hz + 13 + Math.sin(i) * 1.5, 3, 3); }
    const tx = w * PD_PEAK.tu; for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? '#f2efe8' : '#c8352c'; g.fillRect(tx - 3, hz - 5 * (k + 1), 6, 5); } g.fillStyle = '#c8352c'; g.fillRect(tx - 5, hz - 54, 10, 4);
    // the patchwork's far lands: terraces, glowing trees, a kite on a cliff, a factory, a hill town, a wheeled town
    const sil = '#20263d', ahead = (u0, u1, f) => { for (let x = w * u0; x < w * u1; x += 4) f(x); };
    g.fillStyle = sil;
    ahead(.0, .08, x => { const t = 18 + ((x / 4) % 5) * 5; g.fillRect(x, hz - t, 4, t); });
    ahead(.08, .15, x => { const t = 26 + Math.sin(x * .05) * 10; g.fillRect(x, hz - t, 4, t); });
    for (let k = 0; k < 9; k++) { const x = w * (.09 + k * .007); g.fillStyle = 'rgba(150,255,210,.75)'; g.beginPath(); g.arc(x, hz - 34 - (k % 3) * 6, 5, 0, 7); g.fill(); }
    g.fillStyle = sil; ahead(.15, .2, x => g.fillRect(x, hz - 40 - ((x * 13) % 9), 4, 44)); g.fillRect(w * .17, hz - 70, 8, 30); g.fillRect(w * .185, hz - 62, 6, 22);
    ahead(.92, 1, x => { const t = 14 + Math.abs(Math.sin(x * .03)) * 26; g.fillRect(x, hz - t, 4, t); });
    g.strokeStyle = 'rgba(232,180,90,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * .955, hz - 40); g.lineTo(w * .965, hz - 64); g.stroke(); g.fillStyle = 'rgba(232,120,90,.9)'; g.fillRect(w * .962, hz - 72, 10, 10);
    g.fillStyle = sil; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(w * (.84 + k * .012), hz - 6, 6, 0, 7); g.fill(); } g.fillRect(w * .835, hz - 30, w * .07, 22);
  });
}
// far below, the land itself: the water round the range behind him, and the quilt of lands ahead, each its own colour,
// with his kingdom's walls the nearest thing on the far side
function pdPeakLand() {
  return pdTex(1024, 1024, (g, w, h) => {
    const c = w / 2; g.fillStyle = '#152238'; g.fillRect(0, 0, w, h);
    // behind (+z, the bottom of the canvas): the shallows round Bangalore and the city's lights
    const sea = g.createRadialGradient(c, h * .95, 20, c, h * .95, w * .45); sea.addColorStop(0, '#3a4a5a'); sea.addColorStop(.4, '#24506a'); sea.addColorStop(1, '#152238'); g.fillStyle = sea; g.fillRect(0, h * .55, w, h * .45);
    for (let i = 0; i < 900; i++) { const a = i * 2.39996, r = Math.sqrt(i) * 5.2; const x = c + Math.cos(a) * r, y = h * .93 + Math.sin(a) * r * .5; g.fillStyle = i % 4 ? 'rgba(255,210,140,.85)' : 'rgba(255,250,220,.9)'; g.fillRect(x, y, 2, 2); }
    // ahead (−z, the top): the patchwork, sector by sector out from a hub
    const cols = ['#5d7a43', '#7a6a48', '#3f6a6a', '#6b5a7a', '#8a6a3a', '#4f6b3a', '#6a4a3a', '#3a5a7a', '#7a7a4a', '#4a6a5a'];
    const hx = c, hy = h * .2;
    for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2, a1 = (k + 1) / 10 * Math.PI * 2; g.fillStyle = cols[k]; g.beginPath(); g.moveTo(hx, hy); g.arc(hx, hy, w * .42, a0, a1); g.closePath(); g.fill(); }
    // rough fields inside each, so it reads as land, not a pie
    for (let i = 0; i < 700; i++) { const a = (i * 2.39996) % (Math.PI * 2), r = 20 + ((i * 53) % 400); const x = hx + Math.cos(a) * r, y = hy + Math.sin(a) * r; g.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 3 ? 255 : 0},${i % 5 ? 255 : 0},.06)`; g.fillRect(x, y, 14 + (i % 4) * 6, 10 + (i % 3) * 5); }
    // terraces stepping down one sector, and a jungle that glows in another
    g.strokeStyle = 'rgba(214,232,160,.5)'; g.lineWidth = 3; for (let r = 50; r < 400; r += 13) { g.beginPath(); g.arc(hx, hy, r, Math.PI * .2 + .03, Math.PI * .4 - .03); g.stroke(); }
    for (let i = 0; i < 260; i++) { const a = Math.PI * .6 + .04 + ((i * 2.39996) % 1) * (Math.PI * .2 - .08), r = 40 + ((i * 53) % 360); g.fillStyle = i % 3 ? 'rgba(110,255,200,.7)' : 'rgba(190,140,255,.7)'; g.beginPath(); g.arc(hx + Math.cos(a) * r, hy + Math.sin(a) * r, 3 + i % 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(230,220,190,.35)'; g.lineWidth = 2; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a) * w * .42, hy + Math.sin(a) * w * .42); g.stroke(); }
    g.fillStyle = '#d8cfb8'; g.beginPath(); g.arc(hx, hy, 9, 0, 7); g.fill();
    // his kingdom: the nearest walls on the far side, at the foot of the range
    g.strokeStyle = '#d8cfb8'; g.lineWidth = 3; g.strokeRect(c - 22, h * .42, 44, 44); g.fillStyle = '#c9a85a'; g.fillRect(c - 6, h * .42 + 4, 12, 12);
    // the range itself, a dark band across the middle
    const rg = g.createLinearGradient(0, h * .47, 0, h * .6); rg.addColorStop(0, 'rgba(40,44,60,0)'); rg.addColorStop(.5, 'rgba(40,44,60,.95)'); rg.addColorStop(1, 'rgba(40,44,60,0)'); g.fillStyle = rg; g.fillRect(0, h * .47, w, h * .13);
  });
}
function pdPeakBuild() {
  if (PD.peak) return PD.peak;
  const T = R3.T3, sc = new T.Scene(); sc.userData.tm = T.NoToneMapping; sc.fog = new T.Fog(0x4a4a66, 420, 2600);
  sc.add(new T.HemisphereLight(0x8a9ac8, 0x2a2420, 1.0)); const sun = new T.DirectionalLight(0xffc896, 1.6); sun.position.set(-300, 120, -600); sc.add(sun);
  const sky = new T.Mesh(new T.SphereGeometry(2800, 32, 16), new T.MeshBasicMaterial({ map: pdPeakSky(16, 512), side: T.BackSide, fog: false, depthWrite: false })); sc.add(sky);
  const band = new T.Mesh(new T.CylinderGeometry(PD_PEAK.R, PD_PEAK.R, 260, 64, 1, true), new T.MeshBasicMaterial({ map: pdPeakBand(), side: T.BackSide, transparent: true, fog: false, depthWrite: false }));
  band.position.y = -260; band.rotation.y = -Math.PI / 2; sc.add(band);
  const land = new T.Mesh(new T.PlaneGeometry(3600, 3600), new T.MeshBasicMaterial({ map: pdPeakLand(), fog: true })); land.rotation.x = -Math.PI / 2; land.position.y = PD_PEAK.low; sc.add(land);
  // the mountain: rock, snow on its upper half, a small flat top with the flag and a cairn, and the ridge he came up
  const rock = pdMat('MeshStandardMaterial', { color: 0x5a5c66, roughness: .95, flatShading: true }), snow = pdMat('MeshStandardMaterial', { color: 0xe8edf4, roughness: .8, flatShading: true });
  const jag = (geo, a) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < geo.parameters.height / 2 - 1) { const s = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * a; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } } geo.computeVertexNormals(); return geo; };
  const mot = (geo, lo) => { const p = geo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = lo + (1 - lo) * ((Math.sin(i * 78.233 + p.getY(i)) * 43758.5453 % 1 + 1) % 1); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; } geo.setAttribute('color', new T.BufferAttribute(c, 3)); return geo; };
  const rockV = rock.clone(), snowV = snow.clone(); rockV.vertexColors = snowV.vertexColors = true;
  const m1 = new T.Mesh(mot(jag(new T.CylinderGeometry(3.4, 330, 430, 18, 6), .18), .7), rockV); m1.position.y = -215.2; sc.add(m1);
  const m2 = new T.Mesh(mot(jag(new T.CylinderGeometry(3.6, 64, 90, 24, 8), .12), .72), snowV); m2.position.y = -45.15; sc.add(m2);
  const top = new T.Mesh(new T.CylinderGeometry(3.7, 3.9, .3, 18), snow); top.position.y = -.15; sc.add(top);
  // the rest of the range round it, lower: peaks either side and behind, falling away, so the drop shows. Ahead
  // (-z) is left open onto the patchwork
  for (const [a, d, h, r] of [[-.72, 120, 22, 52], [.68, 135, 26, 56], [-.5, 230, 70, 90], [.48, 260, 85, 95], [-.85, 340, 110, 120], [.82, 380, 120, 130], [-1.25, 120, 28, 46], [1.3, 135, 22, 50], [-1.75, 95, 14, 38], [1.9, 105, 18, 40], [2.4, 150, 30, 60], [-2.45, 170, 40, 66], [3.0, 210, 60, 80], [-3.1, 240, 70, 90]]) {
    const x = Math.sin(a) * d, z = -Math.cos(a) * d, H = PD_PEAK.low * -1 - h, pk = new T.Mesh(mot(jag(new T.CylinderGeometry(2, r, H, 12, 4), .22), .65), rockV); pk.position.set(x, -h - H / 2, z); sc.add(pk);
    const cap = new T.Mesh(mot(jag(new T.CylinderGeometry(2.6, r * .32 + 1.5, H * .3, 12, 2), .15), .78), snowV); cap.position.set(x, -h - H * .15, z); sc.add(cap);
  }
  // the ridge: a few blocks of rock stepping down behind him
  for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.BoxGeometry(2.4 - i * .1, 1.2, 2.2), i % 2 ? snow : rock); b.position.set(-2.6 - i * 1.6, -.9 - i * 1.15, 3 + i * 1.9); b.rotation.y = .4; sc.add(b); }
  const flagP = new T.Mesh(new T.CylinderGeometry(.025, .03, 2.4, 8), pdMat('MeshStandardMaterial', { color: 0x9aa0a8, metalness: .6, roughness: .4 })); flagP.position.set(1.2, 1.2, -.6); sc.add(flagP);
  const fg = new T.PlaneGeometry(.8, .5, 8, 1); fg.translate(.4, 0, 0);
  const flag = new T.Mesh(fg, pdMat('MeshStandardMaterial', { color: 0xc23b2f, roughness: .8, side: T.DoubleSide })); flag.position.set(1.22, 2.15, -.6); sc.add(flag);
  for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.BoxGeometry(.5 - i * .07, .2, .45 - i * .06), rock); s.position.set(-1.8, .1 + i * .19, -1.4); s.rotation.y = i * .7; sc.add(s); }
  pdBlobs(sc, [[-1.8, -1.4, .9, .8, 1], [1.2, -.6, .35, .35, .8]], 0, .5);   // the cairn and the flag stand on the snow, not over it
  const leo = pdPerson(LOOK.leo, 1.76, sc), rg = pdRanger(sc);
  PD.peak = { sc, flag, fg, fp: fg.attributes.position.array.slice(), leo, rg, t: 0, mtn: [m1, m2], band, lg: { e: leo }, wT: 0 };
  return PD.peak;
}
function pdPeakStep(dt) {
  const P = PD.peak; if (!P) return; P.t += dt;
  if (!RM && !P.frz) { const a = P.fg.attributes.position, b = P.fp; for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.setZ(i, Math.sin(x * 6 - P.t * 7) * .07 * x); } a.needsUpdate = true; }
  pdGait(P.rg, dt); pdGait(P.lg, dt);
  // the wind, in gusts, until it drops
  if (P.wind && (P.wT -= dt) <= 0) { P.wT = 1.9; AU.noise(3.4, .03, 240, .5, 'lowpass'); }
  const C = P.climb; if (!C) return;
  if (C.beam && !RM) C.beam.rotation.y += dt * .9;
  if (C.fall > 0) { C.fall -= dt; for (const s of C.bits) { const v = s.userData.v; if (!v) continue; v[1] -= 9.8 * dt; s.position.x += v[0] * dt; s.position.y += v[1] * dt; s.position.z += v[2] * dt; s.rotation.x += dt * 4; } if (C.fall <= 0) for (const s of C.bits) s.position.y = -99; }
}
function pdPeakDrop() { const P = PD.peak; if (!P) return; P.sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); }); PD.peak = null; }
// the climb up the face towards Bangalore (Bangalore behind him as he climbs): base camp, the halfway hut and high camp, each a ledge cut
// into the slope, with the route's cairns glowing between them. Each ledge sits on the mountain's own faces (a ray in
// to its axis finds them), so nothing floats or sinks
const PD_CLIMB = { base: [-140, .1], hut: [-72, -.12], high: [-27, .16] };   // the height, and the angle off the face towards Bangalore
function pdPeakSurf(P, y, a) {
  const T = R3.T3, rc = P.rc || (P.rc = new T.Raycaster()); P.sc.updateMatrixWorld(true);
  rc.set(new T.Vector3(Math.sin(a) * 700, y, Math.cos(a) * 700), new T.Vector3(-Math.sin(a), 0, -Math.cos(a)));
  const h = rc.intersectObjects(P.mtn, false)[0]; return h ? 700 - h.distance : 3.4 + .76 * -y;
}
// a spot on a ledge (its own x along the slope, z out from it) in the world
function pdPeakAt(g, x, z, y) { const v = new R3.T3.Vector3(x, y || 0, z); g.updateMatrixWorld(true); return g.localToWorld(v); }
function pdPeakClimb(P) {
  if (P.climb) return P.climb;
  const T = R3.T3, sc = P.sc, C = P.climb = { cairns: [] }, bq = pdPeakBandAt(P, .5, .4), aB = Math.atan2(bq.x, bq.z);   // the face that looks at Bangalore
  const snow = pdMat('MeshStandardMaterial', { color: 0xe8edf4, roughness: .8, flatShading: true }), rock = pdMat('MeshStandardMaterial', { color: 0x5a5c66, roughness: .95, flatShading: true });
  const wood = pdMat('MeshStandardMaterial', { color: 0x5a4030, roughness: .85 }), tin = pdMat('MeshStandardMaterial', { color: 0x7a8088, roughness: .5, metalness: .4 });
  const lamp = new T.MeshBasicMaterial({ color: 0xffd28a, fog: false }), halo = new T.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  const box = (w, h, d, m, x, y, z, p) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  const cairn = (p, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); for (let i = 0; i < 3; i++) { const s = box(.42 - i * .1, .16, .36 - i * .08, rock, 0, .08 + i * .15, 0, g); s.rotation.y = i * .8; } const l = new T.Mesh(new T.SphereGeometry(.07, 10, 8), lamp); l.position.y = .56; g.add(l); const h = new T.Mesh(new T.SphereGeometry(.42, 12, 8), halo); h.position.y = .56; g.add(h); C.cairns.push(g); return g; };
  const tent = (p, x, z, col, ry) => { const m = pdMat('MeshStandardMaterial', { color: col, roughness: .8, flatShading: true }), t = new T.Mesh(new T.CylinderGeometry(0, 1.15, 1.3, 4, 1), m); t.rotation.y = Math.PI / 4 + (ry || 0); t.scale.set(1, 1, 1.5); t.position.set(x, .65, z); p.add(t); return t; };
  // a ledge: flat snow out from the slope, its back cut into the mountain
  const ledge = (key, w, d) => {
    const y = PD_CLIMB[key][0], a = aB + PD_CLIMB[key][1], r = pdPeakSurf(P, y, a), g = new T.Group(); g.position.set(Math.sin(a) * r, y, Math.cos(a) * r); g.rotation.y = a; sc.add(g);
    box(w, 4, d + 12, snow, 0, -2, (d - 12) / 2, g);
    for (let i = 0; i < 7; i++) { const b = box(.8 + (i % 3) * .4, .5, .7, i % 2 ? snow : rock, -w / 2 + (i + .5) * w / 7, .1, d - .25, g); b.rotation.y = i * .9; }   // a broken lip at the drop
    return g;
  };
  // base camp: two tents, a stove on a crate, and the cairns leading off along the ledge and up the slope
  const b = C.base = ledge('base', 20, 6);
  tent(b, -2.5, -1.4, 0xd2642a, .2); tent(b, 1.2, -1.8, 0x2f6fa8, -.15);
  box(.5, .35, .4, wood, 3.4, .18, -.6, b); box(.18, .16, .18, tin, 3.4, .43, -.6, b);
  for (const x of [-1, 2.5, 6]) cairn(b, x, 0, 4.9);
  // on up the face from the far end of the ledge, each on the snow where it is
  for (let i = 1; i <= 5; i++) { const y = PD_CLIMB.base[0] + i * 9, a = aB + PD_CLIMB.base[1] + .06 + i * .012, r = pdPeakSurf(P, y + .3, a); const g = cairn(sc, Math.sin(a) * (r + .1), y, Math.cos(a) * (r + .1)); g.scale.setScalar(1.6); }
  // the halfway hut: a little stone hut with a tin roof
  const h = C.hut = ledge('hut', 12, 5);
  box(3.2, 2.2, 2.6, rock, 2.6, 1.1, -1.2, h); const roof = box(3.6, .12, 3.1, tin, 2.6, 2.32, -1.2, h); roof.rotation.x = .12;
  box(.8, 1.5, .06, wood, 2.0, .75, .12, h); cairn(h, -3.6, 0, 3.6);
  // high camp: one tent, pinned down, and a last cairn
  const hc = C.high = ledge('high', 9, 4.5);
  tent(hc, 2.4, -1.1, 0x8a2f2f, .3); cairn(hc, -2.8, 0, 3.4);
  // his phone, for the map
  const ph = C.phone = new T.Group(), scr = new T.Mesh(new T.PlaneGeometry(.066, .138), new T.MeshBasicMaterial({ map: pdPeakMap(), fog: false }));
  box(.074, .152, .009, pdMat('MeshStandardMaterial', { color: 0x1a1c22, roughness: .4, metalness: .3 }), 0, 0, 0, ph); scr.position.z = .0047; ph.add(scr); ph.visible = false; sc.add(ph);
  // the diagram he draws in the air, and the snow that goes over the edge
  C.diag = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: pdPeakDiag(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); C.diag.visible = false; sc.add(C.diag);
  C.bits = []; for (let i = 0; i < 9; i++) { const s = box(.06 + (i % 3) * .03, .05, .07, snow, 0, -99, 0, sc); C.bits.push(s); }
  // the tower on the skyline: its beam turns (it sits on the band, so it's out at the band's distance)
  const tw = pdPeakBandAt(P, PD_PEAK.tu, PD_PEAK.tv), bp = C.beam = new T.Group(); bp.position.copy(tw); sc.add(bp);
  for (const s of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(90, 2.4), new T.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.position.x = s * 45; bp.add(m); }
  C.tower = tw;
  return C;
}
// where a point of the band's picture (u across, v up) is in the world
function pdPeakBandAt(P, u, v) {
  const T = R3.T3, g = P.band.geometry, uv = g.attributes.uv, pos = g.attributes.position; P.band.updateMatrixWorld(true);
  let bi = 0, bd = 9; for (let i = 0; i < uv.count; i++) { if (uv.getY(i) < .5) continue; const d = Math.abs(uv.getX(i) - u); if (d < bd) { bd = d; bi = i; } }
  const p = new T.Vector3().fromBufferAttribute(pos, bi).applyMatrix4(P.band.matrixWorld), L = Math.hypot(p.x, p.z);
  return new T.Vector3(p.x / L * PD_PEAK.R * .98, P.band.position.y - 130 + v * 260, p.z / L * PD_PEAK.R * .98);
}
// the phone's map: a blue dot in the middle of blue water, and no signal
function pdPeakMap() {
  return pdTex(256, 512, (g, w, h) => {
    g.fillStyle = '#9fd0f0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, h); g.stroke(); } for (let y = 40; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const cx = w / 2, cy = h * .55; g.fillStyle = 'rgba(40,120,240,.18)'; g.beginPath(); g.arc(cx, cy, 46, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill(); g.fillStyle = '#1f6fe0'; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();
    g.fillStyle = 'rgba(12,16,24,.92)'; g.fillRect(0, 0, w, 40); g.fillStyle = '#e8eef6'; g.font = '600 17px sans-serif'; g.textBaseline = 'middle'; g.fillText('No service', 14, 21);
    g.fillStyle = '#e8eef6'; g.fillText('5:52', w - 56, 21);
  });
}
// his diagram: rings, ticks and spokes in gold light
function pdPeakDiag() {
  return pdTex(512, 512, (g, w) => {
    const c = w / 2; g.clearRect(0, 0, w, w); g.strokeStyle = 'rgba(255,214,140,.95)'; g.lineWidth = 3; g.shadowColor = 'rgba(255,190,110,.9)'; g.shadowBlur = 14;
    for (const r of [238, 196, 120, 58]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r0 = i % 4 ? 214 : 200; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * 236, c + Math.sin(a) * 236); g.stroke(); }
    g.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 58, c + Math.sin(a) * 58); g.lineTo(c + Math.cos(a) * 196, c + Math.sin(a) * 196); g.stroke(); g.strokeRect(c + Math.cos(a) * 158 - 9, c + Math.sin(a) * 158 - 9, 18, 18); }
    g.fillStyle = 'rgba(255,230,180,.95)'; g.beginPath(); g.arc(c, c, 10, 0, 7); g.fill();
  });
}
// Leo's walk up from base camp: you steer and push on, and the cairns lead along the ledge. He keeps walking slowly
// on his own if you don't (reduced motion: a cut to the far end)
async function pdPeakWalk(P, run) {
  const C = P.climb, L = P.leo, b = C.base, x1 = 7;
  let x = -5.2, z = 2.4, t0 = performance.now(), last = t0, stepT = 0;
  const place = () => { const p = pdPeakAt(b, x, z), q = pdPeakAt(b, x + 1, z); L.o.position.copy(p); L.o.rotation.y = pdYaw(q.x - p.x, q.z - p.z); return [p, q]; };
  if (RM || SKIP.on) { x = x1; place(); return; }
  toast(IN.touch ? 'Push the stick to climb. The cairns lead on' : 'W to climb, A and D to steer. The cairns lead on', 4);
  P.walk = true;
  await until(() => {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
    const fw = Math.max(0, -IN.my), sp = .7 + fw * 1.0; x += sp * dt; z = clamp(z + IN.mx * dt * 1.3, 1.2, 3.6);
    const [p, q] = place(), dx = q.x - p.x, dz = q.z - p.z, L2 = Math.hypot(dx, dz);
    // low, behind him, the ledge and the cairns ahead
    const cb = pdPeakAt(b, x - 2.6, z - .5, .85), la = pdPeakAt(b, x + 4, z - .2, 1.3); pdShot([cb.x, cb.y, cb.z], [la.x, la.y, la.z]); void L2;
    if ((stepT -= dt * sp) <= 0) { stepT = .55; AU.sfx('step', .35); }
    return x >= x1 || SKIP.on || PD.run !== run || now - t0 > 30000;
  });
  P.walk = false;
}
// the snow at his heel going over the edge
function pdPeakCrumble(P, at) {
  const C = P.climb; C.bits.forEach((s, i) => { s.position.set(at.x + (i % 3 - 1) * .12, at.y + .02, at.z - .05 - (i / 3 | 0) * .05); s.userData.v = [(Math.random() - .5) * .4, .4 + Math.random() * .4, -.6 - Math.random() * .5]; });
  C.fall = 2.4; AU.noise(.6, .05, 900, .8, 'highpass');
}
async function pdSummit(run) {
  const fd = $('fade'), P = pdPeakBuild(), C = pdPeakClimb(P), L = P.leo, R = P.rg, tall = V.H > V.W;
  PD.sc = P.sc; PD.where = 'peak'; PD.lock = true; PD.shot = null; PD.cam.near = .05; PD.cam.far = 6000; PD.fovK = 1;
  L.arms.forEach(a => a.a.rotation.set(0, 0, .05)); R.e.o.visible = false; R.w = null; P.frz = false; P.wind = 0; C.phone.visible = false; C.diag.visible = false;
  const put = (g, x, z, fx, fz) => { const p = pdPeakAt(g, x, z), q = pdPeakAt(g, fx, fz); L.o.position.copy(p); L.o.rotation.set(0, pdYaw(q.x - p.x, q.z - p.z), 0); pdPrFace(P.lg, L.o.rotation.y, true); return p; };
  const eyeOf = p => [p.x, p.y + 1.62, p.z];
  await pdScene('e-summit', async () => {
    // 1. dawn at the foot of the range: he comes to on the snow at base camp, where the wind left him
    const s0 = put(C.base, -5.2, 2.4, -4.2, 2.4); L.o.rotation.x = 0; L.body.rotation.z = 0;
    const lie = k => { L.o.rotation.z = (1 - k) * 1.45; L.o.position.y = s0.y + (1 - k) * .14; };
    lie(0); const w0 = pdPeakAt(C.base, -1.2, 6.5, 5.5), w1 = pdPeakAt(C.base, -2.4, 5.2, 4.2);
    pdShot([w0.x, w0.y, w0.z], [s0.x, s0.y + .3, s0.z], [w1.x, w1.y, w1.z], [s0.x, s0.y + .4, s0.z], 6);
    fd.style.transition = 'opacity 2.4s'; fd.classList.remove('on'); AU.amb({}); P.wind = 1;
    caption('The Far Range', 'Base camp, dawn'); await wait(RM ? 1.4 : 3.6); fd.style.transition = ''; fd.style.background = '';
    // 2. behind him, low: he gets up, and climbs
    const c2 = pdPeakAt(C.base, -7.6, 3.3, .6); pdShot([c2.x, c2.y, c2.z], [s0.x, s0.y + .8, s0.z]);
    await pdTween(RM ? .05 : 1.3, k => lie(k)); lie(1);
    await pdPeakWalk(P, run); if (PD.run !== run) return;
    // 3. the halfway hut. He turns: over his shoulder, Bangalore across the water
    const hp = put(C.hut, -1.6, 2.6, -1.6, 9), tw = C.tower, tl = Math.hypot(tw.x - hp.x, tw.z - hp.z), ux = (tw.x - hp.x) / tl, uz = (tw.z - hp.z) / tl;
    L.o.rotation.y = pdYaw(ux, uz); pdPrFace(P.lg, L.o.rotation.y, true);
    const o3 = [hp.x - ux * 1.2 - uz * .45, hp.y + 1.78, hp.z - uz * 1.2 + ux * .45]; pdShot(o3, [hp.x + ux * 90, hp.y - 14, hp.z + uz * 90]);
    caption('The halfway hut', ''); await wait(RM ? 1.2 : 3);
    // 4. close on him: he frowns at it
    pdShot([hp.x + ux * 1.1 + uz * .35, hp.y + 1.6, hp.z + uz * 1.1 - ux * .35], eyeOf(hp));
    L.head.rotation.z = -.08; await say('leo', 'Since when is there a sea?');
    // 5. a long lens on the skyline: a red and white tower with its beam turning, and nothing where the hills should be
    PD.fovK = tall ? .1 : .085; const tb = pdPeakBandAt(P, PD_PEAK.tu, .49); pdShot([hp.x + ux * .6, hp.y + 1.62, hp.z + uz * .6], [tb.x, tb.y, tb.z]);
    await wait(RM ? 1 : 2.4); await say('leo', 'Where’s—'); await wait(RM ? .3 : .8); PD.fovK = 1;
    // 6. high camp: his phone. A blue dot in the middle of blue water
    const hc = put(C.high, 0, 2, 0, 9); L.arms[1].a.rotation.z = 1.25; L.head.rotation.z = -.35;
    const ppos = [hc.x + Math.cos(L.o.rotation.y) * .34, hc.y + 1.22, hc.z - Math.sin(L.o.rotation.y) * .34];   // in front of him (the model faces +x)
    C.phone.visible = true; C.phone.position.set(...ppos); C.phone.lookAt(hc.x, hc.y + 1.75, hc.z); C.phone.rotateX(-.25);
    const fx = Math.cos(L.o.rotation.y), fz = -Math.sin(L.o.rotation.y), ov = [hc.x - fx * .1 - fz * .34, hc.y + 1.86, hc.z - fz * .1 + fx * .34];   // over his right shoulder
    pdShot(ov, ppos, [ov[0] + (ppos[0] - ov[0]) * .62, ov[1] + (ppos[1] - ov[1]) * .62, ov[2] + (ppos[2] - ov[2]) * .62], ppos, 3);
    caption('High camp', ''); await wait(RM ? 1 : 2.2); await say('leo', 'That’s not right.');
    C.phone.visible = false; L.arms[1].a.rotation.z = .05; L.head.rotation.z = 0;
    // 7. the last steps: from behind him, the flag comes into view
    L.o.position.set(0, 0, 3.2); pdPrFace(P.lg, pdYaw(0, -1), true);
    pdShot([.5, .9, 6.6], [0, 1.6, -2], [.3, 1.4, 5.4], [.6, 2.2, -1], RM ? 0 : 4.5);
    if (!RM && !SKIP.on) await pdPrGo(P.lg, 0, -2.3, .85);
    L.o.position.set(0, 0, -2.3);
    AU.theme('end');   // the theme, from the view on the summit through the end card
    caption('The Far Range', 'The summit'); await wait(RM ? .8 : 1.6);
    // 8. in front of him, low, looking back at him: he looks out past us at whatever's down there. What he sees isn't shown
    if (tall) pdShot([.5, 1.35, -4.3], [0, 1.6, -2.3], [.4, 1.4, -3.9], [0, 1.62, -2.3], 6); else pdShot([.8, 1.3, -4.6], [0, 1.6, -2.3], [.6, 1.38, -4.1], [0, 1.62, -2.3], 6);
    await wait(RM ? 1.4 : 3.4); await say('leo', 'That isn’t there.');
    // 9. close on him; the wind drops to nothing. Then a click, right behind him
    pdShot([.55, 1.62, -3.4], [0, 1.6, -2.3], [.5, 1.62, -3.25], [0, 1.6, -2.3], 3); P.wind = 0;
    await wait(RM ? 1.2 : 2.6); AU.sfx('click', .7); await wait(RM ? .3 : .8);
    // 10. the reverse: a man in a pale mask, a step behind him. No footsteps, no snow on his coat; his hand on the sidearm
    R.e.o.visible = true; R.e.o.position.set(0, 0, -1.3); pdPrFace(R, pdYaw(0, -1), true); R.e.arms[0].a.rotation.z = -.12;
    L.o.rotation.y = pdYaw(0, 1); pdPrFace(P.lg, L.o.rotation.y, true);
    pdShot([1.05, 1.78, -3.3], [-.1, 1.66, -1.3], [.95, 1.76, -3.15], [-.1, 1.66, -1.3], 3);
    await say('ranger', 'It always has been.');
    pdShot([-.45, 1.66, -1.15], [0, 1.6, -2.3]); await say('leo', 'Who are you?');
    // no answer. He steps forward, and Leo steps back, his heel at the edge
    pdShot([1.9, 1.2, -2.0], [0, 1.2, -2.0]);
    await wait(RM ? .4 : 1.1);
    if (RM || SKIP.on) { R.e.o.position.z = -1.7; L.o.position.z = -3.35; } else { await Promise.all([pdPrGo(R, 0, -1.7, .7), pdTween(.7, k => { L.o.position.z = -2.3 - k * 1.05; })]); pdPrFace(R, pdYaw(0, -1)); }
    L.o.rotation.y = pdYaw(0, 1); pdPeakCrumble(P, new R3.T3.Vector3(0, 0, -3.65)); await wait(RM ? .4 : 1.2);
    // 12. close on the mask, and on him
    const rp = R.e.o.position, lp = L.o.position;
    const one = (q, sd, h) => pdShot([q.x + sd * .5, h, q.z + (q === lp ? 1.2 : -1.2)], [q.x, h, q.z], [q.x + sd * .45, h, q.z + (q === lp ? 1.05 : -1.05)], [q.x, h, q.z], 3);
    one(rp, -1, 1.72); await say('ranger', 'You flew home.');
    one(lp, 1, 1.6); await say('leo', 'I landed.');
    one(rp, -1, 1.72); await say('ranger', 'Not where you took off.');
    one(lp, 1, 1.6); await say('leo', 'There’s no sea in Bangalore.');
    one(rp, -1, 1.72); await say('ranger', 'Not in yours.');
    one(lp, 1, 1.6); await say('leo', 'Then where is mine?');
    // he looks up, past Leo, at the sky
    one(rp, -1, 1.72); R.e.head.rotation.z = .32; await wait(RM ? .4 : 1);
    await say('ranger', 'Close.'); await wait(RM ? .3 : .9); await say('ranger', 'Closer every day.'); R.e.head.rotation.z = 0;
    one(lp, 1, 1.6); await say('leo', 'Send me back.');
    // 13. two fingers up; a diagram opens in the air between them, and the flag stops mid-flap
    pdShot([2.2, 1.5, -2.4], [0, 1.45, -2.4]); R.e.arms[1].a.rotation.z = 1.3; await wait(RM ? .3 : .7);
    const D = C.diag; D.visible = true; D.position.set(0, 1.5, -2.45); D.rotation.set(0, Math.PI / 2, 0); P.frz = true; AU.voice(330, 1.6, 'sine', .03, 495);
    await pdTween(RM ? .05 : 1, k => { D.scale.setScalar(Math.max(.01, k)); D.rotation.z = (1 - k) * 2; });
    await say('ranger', 'Get some sleep, Leo.');
    // 14. it folds in on itself, and he's gone. The flag moves again; Leo, alone, with all of it ahead
    await pdTween(RM ? .05 : .6, k => { D.scale.set(Math.max(.01, 1 - k), 1 - k * .7, 1); D.rotation.z = k * 3; });
    D.visible = false; R.e.o.visible = false; R.e.arms[1].a.rotation.z = 0; R.e.arms[0].a.rotation.z = 0; P.frz = false; AU.sfx('whoosh', .4);
    pdShot([1.3, 1.45, -5.0], [0, 1.5, -3.2], [1.6, 1.6, -5.6], [0, 1.45, -3.2], 4);   // from the drop side, looking back at him: him alone, not the view
    await wait(RM ? 1.2 : 3.2);
    hideDlg();
  });
  // cut to black
  fd.style.transition = 'none'; fd.style.background = ''; fd.classList.add('on'); void fd.offsetWidth; fd.style.transition = '';
  PD.sc = null; PD.fovK = 1; P.wind = 0; pdPeakDrop();
  if (PD.run !== run) return;
  await wait(1.6);
  await pdEnding(run);
}
// the end card, then the scene after the credits
async function pdEnding(run) {
  const fd = $('fade');
  fd.classList.add('on'); PD.sc = null; pdSgShow(false); PD.sg.on = false; PD.cam.near = .05; PD.cam.far = 600; PD.where = 'ml';
  pdSaveSet({ ch: 4, cp: 0, done: true, ch5: true });
  const el = $('chap'); el.innerHTML = '<div><div class="n">Past Due</div><h2>The end</h2><div class="p">Thanks for playing</div><div class="tap">' + (IN.touch ? 'Tap' : 'Press Enter') + '</div></div>';
  el.classList.remove('hide'); G.scene = true; const t0 = performance.now();
  await until(() => (IN.adv && performance.now() - t0 > 800) || performance.now() - t0 > 9000);
  el.classList.add('hide'); G.scene = false;
  await pdPost(run); if (PD.run !== run) return;
  fd.classList.remove('on'); stampTo(showMenu);
}

/* ---------- after the credits ----------
   One short scene after the end card, with its own Skip, ending on a cut to black.
   1. Vox wakes on the quay of Deira Creek at night: Paid in Full's own Dubai, the same city as the first game, built
      from its own map (buildCity, as the prologue's shot is). Leo's real home, the realistic world, quiet and lit.
      He gets up, looks round, then up: the site's world (Ranger's, the patchwork round its one ordinary Bangalore,
      the water and the mountains round that) is huge in the sky, and coming closer. One line ("…Leo?"), then black.
   The holding cell (Wukong breaking out of the Registry's cell) is part of the ending (2. below).
   2. (in the ending) Wukong in a Registry holding cell. From the novel: the golden fillet cracks, his fiery golden eyes burn, the staff
      grows on its own and pushes at the walls, and the phoenix-feather cap, the golden chain mail and the
      cloud-stepping boots form on him as he grows from the chibi figure into his giant form. Shown by silhouette, light
      and sound: his shadow on the wall, white light through his fur, the restraints bending, the lights, the agents.
   Reduced motion: still beats, with no camera moves, no growth and no shaking. */
// where Vox wakes (Part 1's map units, 8 to a metre: the north quay of the creek), and where the other world hangs:
// low in the east, at the end of the creek where it runs out past the city to the sea, the lit banks either side
const PD_POST = { dur: 11, ts: 1, at: [2820, 1432], world: [6500, 2150, 1520], wr: 1700 };
// the scenes' own clock: the tests stretch it (ts) so a slow software renderer can take its screenshots mid-move
const pdPw = d => wait(d * PD_POST.ts), pdPt = (d, f) => pdTween(d * PD_POST.ts, f);
// a seeded random, so a drawn thing is the same every time
function pdPostRnd(s) { let x = s; return () => (x = (x * 16807) % 2147483647) / 2147483647; }
function pdPostDrop() {
  const P = PD.post; if (!P || !P.sc) return;
  P.sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (!m || (m.userData && m.userData.keep)) return; if (m.map) m.map.dispose(); m.dispose(); }); });
  P.sc = null;
}

// ---- 1. Dubai, and the world in its sky ----
// the site's world from far off: the patchwork of its lands round a hub, and on the side facing Dubai its one ordinary
// place, Bangalore, in its ring of water and the Far Range round that. Drawn on a canvas; lit by itself
function pdPostWorld(sc) {
  const T = R3.T3, rn = pdPostRnd(23), W = 1024, H = 512;
  const tx = pdTex(W, H, (g, w, h) => {
    const cols = ['#8a5a48', '#c89a3a', '#5a7a3a', '#6a5a8a', '#2f6a5a', '#a8783a', '#3a3a44', '#8a8a4a', '#7a3a4a', '#d8c08a'];
    g.fillStyle = '#2c4a3a'; g.fillRect(0, 0, w, h);
    // the lands: ten wedges round the hub (the town where they meet), each in its own colour, cut into fields
    const hx = w * .7, hy = h * .42;
    for (let k = 0; k < 10; k++) { g.fillStyle = cols[k]; g.beginPath(); g.moveTo(hx, hy); g.arc(hx, hy, w * .9, (k / 10) * Math.PI * 2, ((k + 1) / 10) * Math.PI * 2); g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(20,14,10,.35)'; g.lineWidth = 1; for (let y = 0; y < h; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x < w; x += 18) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.strokeStyle = 'rgba(240,225,190,.6)'; g.lineWidth = 2; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a) * w, hy + Math.sin(a) * w); g.stroke(); }
    g.fillStyle = '#efe4c8'; g.beginPath(); g.arc(hx, hy, 9, 0, Math.PI * 2); g.fill();
    // a river right across, and the glow of the jungle and the slag of the factory lands
    g.strokeStyle = '#3a6a9a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h * .55); for (let x = 0; x <= w; x += 32) g.lineTo(x, h * .55 + Math.sin(x * .02) * 12); g.stroke();
    // Bangalore: the one ordinary place, in its ring of shallow water, with the mountains round that
    const bx = w * .3, by = h * .63;
    for (let k = 0; k < 90; k++) { const a = k / 90 * Math.PI * 2, r = 1 + rn() * .15; g.fillStyle = rn() < .5 ? '#5e5a56' : '#7c7670'; g.beginPath(); g.moveTo(bx + Math.cos(a) * 62 * r, by + Math.sin(a) * 46 * r); g.lineTo(bx + Math.cos(a + .05) * 74 * r, by + Math.sin(a + .05) * 55 * r); g.lineTo(bx + Math.cos(a + .1) * 62 * r, by + Math.sin(a + .1) * 46 * r); g.fill(); }
    g.fillStyle = '#1c4f80'; g.beginPath(); g.ellipse(bx, by, 60, 44, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3f8a9a'; g.beginPath(); g.ellipse(bx, by, 44, 32, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b8ad92'; g.beginPath(); for (let k = 0; k <= 18; k++) { const a = k / 18 * Math.PI * 2, r = .8 + rn() * .25; g.lineTo(bx + Math.cos(a) * 34 * r, by + Math.sin(a) * 24 * r); } g.fill();
    g.fillStyle = '#6a7a58'; for (let k = 0; k < 90; k++) { const a = rn() * Math.PI * 2, r = Math.sqrt(rn()); g.fillRect(bx + Math.cos(a) * 26 * r, by + Math.sin(a) * 18 * r, 2, 2); }
    g.fillStyle = '#ece2c6'; for (let k = 0; k < 60; k++) { const a = rn() * Math.PI * 2, r = Math.sqrt(rn()); g.fillRect(bx + Math.cos(a) * 22 * r, by + Math.sin(a) * 15 * r, 2, 2); }
    // weather
    g.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 60; k++) g.fillRect(rn() * w, rn() * h, 30 + rn() * 90, 3 + rn() * 5);
    g.fillStyle = '#eef3f6'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16);
  });
  const R = PD_POST.wr, o = new T.Group();
  const ball = new T.Mesh(new T.SphereGeometry(R, 64, 40), pdMat('MeshBasicMaterial', { map: tx, fog: false, color: 0xc8ccd8 }));
  // a night side: the half turned away from the light is darker (a second, slightly bigger shell, see-through on one side)
  const shade = pdTex(256, 8, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(2,4,10,.85)'); gr.addColorStop(.42, 'rgba(2,4,10,.75)'); gr.addColorStop(.6, 'rgba(2,4,10,0)'); gr.addColorStop(1, 'rgba(2,4,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const night = new T.Mesh(new T.SphereGeometry(R * 1.004, 48, 32), pdMat('MeshBasicMaterial', { map: shade, transparent: true, depthWrite: false, fog: false }));
  ball.rotation.y = -1.88; night.rotation.y = 2.6;   // Bangalore turned towards Dubai (the texture's u .3 faces -x), the night side away to one edge
  const halo = pdTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, w * .3, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(150,190,255,.0)'); gr.addColorStop(.68, 'rgba(150,190,255,.0)'); gr.addColorStop(.71, 'rgba(170,205,255,.5)'); gr.addColorStop(.82, 'rgba(120,160,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const air = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); air.scale.setScalar(R * 2 * 1.43);
  o.add(ball, night, air); o.position.set(...PD_POST.world); sc.add(o);
  return { o, ball };
}
function pdPostDxbStep(dt) {
  const P = PD.post, D = P && P.dxb; if (!D) return; const k = RM ? 0 : 1;
  // the other world, turning a little and coming closer the whole time it's on screen
  D.t += dt * k; D.w.ball.rotation.y += dt * .004 * k;
  const c = Math.min(1, D.t / 40), [vx, vz] = PD_POST.at, [wx, wy, wz] = PD_POST.world;
  D.w.o.position.set(wx + (vx - wx) * c * .18, wy * (1 - c * .08), wz + (vz - wz) * c * .18);
}
function pdPostFrame() {
  const D = PD.post && PD.post.dxb, T = R3.T3, c = PD.cam; if (!D) return null; c.aspect = V.W / V.H; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const at = o => { o.updateMatrixWorld(true); const v = o.getWorldPosition(new T.Vector3()).project(c); return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; };
  return { vox: at(D.vox.head), world: at(D.w.o) };
}
async function pdPostVox(run) {
  const fd = $('fade'), tall = V.H > V.W, D0 = pdDubaiBuild(); if (!D0) return;
  const T = R3.T3, sc = D0.sc, [vx, vz] = PD_POST.at;
  // the quay's height under him, from the city's own ground (built round the camera, so put the camera there first)
  PD.where = 'post'; PD.cam.position.set(vx, 30, vz); pdDubaiStep(0);
  const ray = new T.Raycaster(new T.Vector3(vx, 400, vz), new T.Vector3(0, -1, 0)), ms = []; sc.updateMatrixWorld(true); ray.camera = PD.cam;
  sc.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.visible) ms.push(m); });
  const hit = ray.intersectObjects(ms, false).find(h => h.object.isMesh && h.face && h.face.normal.y > .5); const gy = hit ? hit.point.y : 0;
  // Vox, the game's own model of him, at Part 1's scale
  const was = R3.dynGroup, hold = new T.Group(); R3.dynGroup = hold; const e = R3.blocky({ look: LOOK.boss }); R3.dynGroup = was;
  const S = 1.5 / 1.8; e.o.scale.setScalar(S); sc.add(e.o);
  const D = { vox: e, w: pdPostWorld(sc), t: 0 }; PD.post.dxb = D; PD.post.id = 1; PD.post.beat = 'wake';
  const o = e.o, wp = x => { x.updateMatrixWorld(true); return pdWp(x); }, U = 8;   // U: a metre
  const P = (x, y, z) => [vx + x * U, gy + y * U, vz + z * U];
  // lying on his back along the quay, face up
  const lie = () => { o.position.set(vx, gy + .2 * U * S, vz); o.rotation.set(0, pdYaw(0, 1), Math.PI / 2); e.legs.forEach(l => l.rotation.set(0, 0, 0)); e.arms.forEach(a => a.a.rotation.set(0, 0, .15)); e.head.rotation.set(0, 0, 0); };
  lie(); PD.sc = sc; PD.where = 'post'; PD.lock = true; PD.shot = null; PD.post.near = .3; pdDubaiStep(0);
  await pdScene('p-vox', async () => {
    AU.amb({ city: .35, creek: .6 });
    const h0 = wp(e.head);
    pdShot([h0[0] - .3 * U, h0[1] + 1.05 * U, h0[2] - .95 * U], h0, [h0[0] - .25 * U, h0[1] + .9 * U, h0[2] - .8 * U], h0, 4);
    fd.style.transition = 'opacity 1.2s'; fd.classList.remove('on'); await pdPw(RM ? 1.4 : 2.4); fd.style.transition = '';
    // he stirs: a hand, his head
    await pdPt(1.4, k => { e.arms[1].a.rotation.z = .15 + Math.sin(k * Math.PI) * .5; e.head.rotation.x = Math.sin(k * Math.PI * 1.5) * .25; });
    if (RM) await pdPw(.8);
    // sitting up, then up on his feet, slowly, facing the water
    PD.post.beat = 'up';
    const face = pdYaw(1, 0), base = gy;
    o.position.set(vx, base - .35 * U * S, vz); o.rotation.set(0, face, 0); e.legs.forEach(l => l.rotation.set(0, 0, Math.PI / 2)); e.arms.forEach(a => a.a.rotation.set(0, 0, -.3));
    pdShot(P(-2.2, 1.0, -2.3), P(0, .5, 0), P(-2.4, 1.15, -2.1), P(0, .9, 0), 4);
    await pdPw(RM ? 1 : 1.2);
    await pdPt(2.4, k => { const s = k * k * (3 - 2 * k); o.position.y = base - .35 * U * S * (1 - s); e.legs.forEach((l, i) => { l.rotation.z = Math.PI / 2 * (1 - s) + (i ? -.2 : .2) * Math.sin(s * Math.PI); }); e.arms.forEach((a, i) => { a.a.rotation.z = -.3 + Math.sin(s * Math.PI) * (i ? .5 : -.5) * .6 + .36 * s; }); });
    o.position.y = base; e.legs.forEach(l => l.rotation.set(0, 0, 0)); e.arms.forEach(a => a.a.rotation.set(0, 0, .06));
    // the creek at night, the city lit on both banks: somewhere anyone who played the first game knows
    PD.post.beat = 'wide';
    pdShot(P(5, 1.4, 4.2), P(-3, 1.6, -2.5), P(5.6, 1.7, 4.8), P(-3, 1.9, -2.5), 5);
    if (RM) await pdPw(1.8);
    await pdPt(2.6, k => { e.head.rotation.y = Math.sin(k * Math.PI * 2) * .7; e.head.rotation.z = Math.sin(k * Math.PI) * .2; });
    e.head.rotation.set(0, 0, 0);
    // the light changes on the water. He looks up
    await pdPt(1.4, k => { e.head.rotation.z = .5 * k; });
    PD.post.beat = 'sky';
    AU.voice(48, 9 * PD_POST.ts, 'sine', .07, 36, 0, null, 3);
    const W0 = PD_POST.world, wt = () => D.w.o.position.toArray();
    // low behind him: his head at the bottom of the frame and the world filling the sky over the far bank
    const behind = tall ? P(-2.4, .95, -.5) : P(-2.5, .95, -.75), up = () => { const w = wt(); return [w[0], w[1] - PD_POST.wr * (tall ? .1 : .3), w[2] + (tall ? 0 : 260)]; };
    pdShot(behind, up(), tall ? P(-2.0, .9, -.45) : P(-2.1, .9, -.66), up(), RM ? 0 : 6);
    { const t1 = performance.now(); await until(() => SKIP.on || performance.now() - t1 > (RM ? 3 : 6) * 1000 * PD_POST.ts); }   // on the real clock: it's one held shot
    PD.post.beat = 'end'; PD.post.held = true;
    await say('vox', '…Leo?'); hideDlg();
  });
  // cut to black
  fd.style.transition = 'none'; fd.classList.add('on'); void fd.offsetWidth; fd.style.transition = '';
  PD.post.held = false; PD.post.done1 = true;
  PD.sc = null; PD.post.dxb = null; pdDubaiDrop();
  if (PD.run !== run) return;
  await pdPw(1.2);
}

// ---- 2. the Registry: Wukong grows ----
// his figure, from the site's chibi Wukong (its spheres, fillet and tail) with limbs added, so its parts can be scaled:
// g 0 the chibi, 1 longer limbs and a broader chest with the head smaller against it, 2 heroic, 2.5 to 3 times Leo
const PD_WKG = [
  { sc: .62, leg: .14, arm: .28, bx: 1, by: 1, bz: 1, hs: 1 },
  { sc: 1.05, leg: .62, arm: .6, bx: 1.3, by: 1.55, bz: 1.15, hs: .78 },
  { sc: 1.9, leg: 1.15, arm: 1.02, bx: 1.75, by: 2.1, bz: 1.35, hs: .6 }
];
function pdWkFig(mat) {
  const T = R3.T3, o = new T.Group(), F = { o, legs: [], arms: [], hands: [], feet: [] };
  const sph = (r, c, par, x, y, z) => { const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), mat(c)); m.position.set(x || 0, y || 0, z || 0); (par || o).add(m); return m; };
  F.body = sph(.26, 0xe4a18e);
  F.hg = new T.Group(); o.add(F.hg); F.head = sph(.34, 0xd3ad94, F.hg); sph(.26, 0xebcca5, F.hg, 0, -.05, .2).scale.set(1.05, .85, .55);
  [-1, 1].forEach(s => { const c = new T.Mesh(new T.CircleGeometry(.045, 12), mat(0xebb89f)); c.position.set(s * .175, -.08, .33); c.rotation.y = s * .25; F.hg.add(c); });
  F.eyes = [-1, 1].map(s => sph(.05, 0x16181d, F.hg, s * .1, .02, .35)); [-1, 1].forEach(s => sph(.016, 0xffffff, F.hg, s * .1 + .015, .035, .395));
  [-1, 1].forEach(s => sph(.1, 0xebcca5, F.hg, s * .34, .02, 0));
  F.fil = new T.Mesh(new T.TorusGeometry(.33, .03, 8, 32), mat(0xe6cf8e)); F.fil.rotation.x = Math.PI / 2; F.fil.position.y = .16; F.hg.add(F.fil);
  F.tail = new T.Mesh(new T.TorusGeometry(.2, .035, 8, 20, 4.4), mat(0xd3ad94)); o.add(F.tail);
  for (const s of [-1, 1]) {
    const lp = new T.Group(), l = new T.Mesh(new T.CylinderGeometry(.085, .075, 1, 10), mat(0xd3ad94)); lp.add(l); o.add(lp); F.legs.push({ p: lp, m: l, s });
    const ft = sph(.1, 0xd3ad94, lp); ft.scale.set(1, .7, 1.4); F.feet.push(ft);
    const ap = new T.Group(), a = new T.Mesh(new T.CylinderGeometry(.07, .06, 1, 10), mat(0xd3ad94)); ap.add(a); o.add(ap); F.arms.push({ p: ap, m: a, s });
    F.hands.push(sph(.08, 0xebcca5, ap));
  }
  return F;
}
// the gear Wukong takes on in his giant form, from the novel: the phoenix-feather cap, the golden chain mail and the
// cloud-stepping boots, on a pdWkFig figure F
function pdWkGear(F) {
  const T = R3.T3, R = {};
  const goldM = pdMat('MeshStandardMaterial', { color: 0xe8b930, roughness: .3, metalness: .75, emissive: 0x2a1a00 });
  const mailT = pdTex(128, 128, (g, w, h) => { g.fillStyle = '#b88a1c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) for (let x = (y / 10 % 2) * 6; x < w; x += 12) { g.fillStyle = '#f2cf5a'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI); g.fill(); g.strokeStyle = '#7a5a10'; g.lineWidth = 1; g.stroke(); } }, true);
  mailT.repeat.set(3, 2); const mailM = pdMat('MeshStandardMaterial', { map: mailT, roughness: .35, metalness: .7, emissive: 0x241600 });
  R.mail = new T.Mesh(new T.SphereGeometry(.275, 18, 12, 0, Math.PI * 2, .35, 2.3), mailM); F.body.add(R.mail);
  R.cap = new T.Group(); F.hg.add(R.cap); R.cap.position.y = .1;
  const dome = new T.Mesh(new T.SphereGeometry(.355, 18, 10, 0, Math.PI * 2, 0, 1.25), goldM); R.cap.add(dome);
  const band = new T.Mesh(new T.TorusGeometry(.33, .045, 8, 32), goldM); band.rotation.x = Math.PI / 2; band.position.y = .08; R.cap.add(band);
  const plumeM = pdMat('MeshStandardMaterial', { color: 0xc23a2a, roughness: .6, emissive: 0x2a0600 }), tipM = pdMat('MeshStandardMaterial', { color: 0xf2c84a, roughness: .4, emissive: 0x3a2400 });
  R.plumes = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .12, .3, .1); R.cap.add(g);
    const pts = [0, 1, 2, 3, 4, 5].map(k => new T.Vector3(s * k * .05, k * .16 - k * k * .012, -k * k * .028));
    const crv = new T.CatmullRomCurve3(pts); g.add(new T.Mesh(new T.TubeGeometry(crv, 20, .03, 6), plumeM));
    const tip = new T.Mesh(new T.SphereGeometry(.05, 8, 6), tipM); tip.position.copy(pts[5]); g.add(tip); return g; });
  R.boots = F.legs.map((L, i) => { const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(.24, .2, .34), pdMat('MeshStandardMaterial', { color: 0x1d1a20, roughness: .6 })); g.add(b);
    const tr = new T.Mesh(new T.BoxGeometry(.26, .05, .36), goldM); tr.position.y = .1; g.add(tr);
    [[-.06, .17], [.07, .19], [0, .24]].forEach(([x, z]) => { const c = new T.Mesh(new T.SphereGeometry(.06, 8, 6), pdMat('MeshStandardMaterial', { color: 0xf4f4f8, roughness: .9 })); c.position.set(x, -.06, z); g.add(c); });
    F.feet[i].add(g); g.scale.set(1 / 1, 1 / .7, 1 / 1.4); return g; });
  return R;
}
function pdWkFigPose(F, g) {
  const i = Math.min(1, Math.floor(g)), f = Math.min(1, g - i), A = PD_WKG[i], B = PD_WKG[i + 1], q = {}; for (const k in A) q[k] = A[k] + (B[k] - A[k]) * f;
  const ry = .26 * q.by, hip = q.leg, neck = hip + ry * 1.8, hc = neck + .34 * q.hs * .82;
  F.o.scale.setScalar(q.sc); F.body.scale.set(q.bx, q.by * 1.05, q.bz * .9); F.body.position.y = hip + ry * .9;
  F.hg.position.y = hc; F.hg.scale.setScalar(q.hs); F.tail.position.set(0, hip + ry * .5, -.26 * q.bz); F.tail.rotation.set(.3, Math.PI / 2, 0);
  F.legs.forEach(L => { L.p.position.set(L.s * .1 * q.bx, hip, 0); L.m.scale.set(1 + g * .2, q.leg, 1 + g * .2); L.m.position.y = -q.leg / 2; F.feet[L.s < 0 ? 0 : 1].position.set(0, -q.leg, .05); });
  F.arms.forEach(L => { L.p.position.set(L.s * .26 * q.bx * .95, neck - ry * .25, 0); L.m.scale.set(1 + g * .25, q.arm, 1 + g * .25); L.m.position.y = -q.arm / 2; F.hands[L.s < 0 ? 0 : 1].position.y = -q.arm; });
  F.q = q; F.h = (hc + .34 * q.hs) * q.sc;
}
function pdPostCell() {
  const T = R3.T3, sc = new T.Scene(), rn = pdPostRnd(19); sc.background = new T.Color(0x030405); sc.userData.tm = T.NoToneMapping; sc.userData.bloom = .3;
  const C = { sc, ag: [], seams: [], t: 0, flick: 0, g: 0 };
  const W = 3, Dp = 3, H = 5.8;
  C.hemi = new T.HemisphereLight(0xdfe8ff, 0x1a1c22, .55); sc.add(C.hemi);
  C.lamp = new T.PointLight(0xeef4ff, 1.5, 16, 1.4); C.lamp.position.set(0, H - .3, 0); sc.add(C.lamp);
  // the observation side: a cooler, dimmer light behind the agents
  const obs = new T.PointLight(0x9fb6d8, .7, 10, 1.5); obs.position.set(0, 3, 5.6); sc.add(obs);
  const panT = pdTex(256, 256, (g, w, h) => { g.fillStyle = '#c9ced6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8f96a0'; g.lineWidth = 3; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(0,0,0,${rn() * .04})`; g.fillRect(rn() * w, rn() * h, 3, 3); } }, true);
  const flT = pdTex(256, 256, (g, w, h) => { g.fillStyle = '#5d636c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#41464d'; g.lineWidth = 3; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, true);
  panT.repeat.set(2, 2); flT.repeat.set(2, 2);
  const wall = pdMat('MeshStandardMaterial', { map: panT, roughness: .7 }), floor = pdMat('MeshStandardMaterial', { map: flT, roughness: .6 }), dark = pdMat('MeshStandardMaterial', { color: 0x23262c, roughness: .8 }), steel = pdMat('MeshStandardMaterial', { color: 0x6d737c, roughness: .35, metalness: .8 });
  const box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); sc.add(b); return b; };
  box(2 * W + .4, .2, 2 * Dp + .2, floor, 0, -.1, 0); box(2 * W + .4, .2, 2 * Dp + .2, wall, 0, H + .1, 0);
  C.back = box(2 * W + .4, H, .2, wall, 0, H / 2, -Dp - .1); box(.2, H, 2 * Dp, wall, -W - .1, H / 2, 0); box(.2, H, 2 * Dp, wall, W + .1, H / 2, 0);
  // the observation room behind the glass
  box(2 * W + .4, .2, 4.4, dark, 0, -.1, Dp + 2.3); box(2 * W + .4, .2, 4.4, dark, 0, H + .1, Dp + 2.3); box(2 * W + .4, H, .2, dark, 0, H / 2, Dp + 4.6); box(.2, H, 4.4, dark, -W - .1, H / 2, Dp + 2.3); box(.2, H, 4.4, dark, W + .1, H / 2, Dp + 2.3);
  box(2 * W, .9, .7, steel, 0, .45, Dp + 1.1);   // the console under the window
  // the glass, in a steel frame, and the cracks the staff puts in it
  const gl = new T.Mesh(new T.PlaneGeometry(2 * W - .2, H - 1.2), pdMat('MeshStandardMaterial', { color: 0xbfd6f0, transparent: true, opacity: .14, roughness: .05, metalness: .2, depthWrite: false, side: T.DoubleSide })); gl.position.set(0, H / 2 + .3, Dp); sc.add(gl);
  box(2 * W, .3, .25, steel, 0, .75, Dp); box(2 * W, .3, .25, steel, 0, H - .15, Dp);
  const crk = (sd) => pdTex(256, 256, (g, w, h) => { const r = pdPostRnd(sd); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2; g.shadowColor = '#fff'; g.shadowBlur = 6; for (let k = 0; k < 12; k++) { let x = w / 2, y = h / 2, a = k / 12 * Math.PI * 2 + r() * .4; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 7; s++) { a += (r() - .5) * .7; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); } g.stroke(); } });
  const add = (map) => pdMat('MeshBasicMaterial', { map, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  C.gcrk = new T.Mesh(new T.PlaneGeometry(1.6, 1.6), add(crk(3))); C.gcrk.position.set(2.75, 1.45, Dp - .02); sc.add(C.gcrk);
  C.wcrk = new T.Mesh(new T.PlaneGeometry(1.8, 1.8), add(crk(5))); C.wcrk.position.set(2.75, 1.45, -Dp + .02); sc.add(C.wcrk);
  // the seams: white light along the panel joints, as everywhere in the Registry
  const seamM = pdMat('MeshBasicMaterial', { color: 0xf4f8ff, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false });
  for (const x of [-1.5, 0, 1.5]) { const s = box(.035, H - .4, .02, seamM, x, H / 2, -Dp + .01); C.seams.push(s); }
  for (const z of [-1.5, 0, 1.5]) for (const s of [-1, 1]) { const m = box(.02, H - .4, .035, seamM, s * (W - .01), H / 2, z); C.seams.push(m); }
  C.panel = box(1.4, .05, 1.4, pdMat('MeshBasicMaterial', { color: 0xf2f6ff }), 0, H - .03, 0);
  // the restraints: two chains from the back wall to his wrists, with cuffs
  C.anc = [[-1.3, 2.4, -Dp + .1], [1.3, 2.4, -Dp + .1]].map(p => { box(.3, .3, .2, steel, p[0], p[1], p[2] - .05); return p; });
  const chainM = pdMat('MeshStandardMaterial', { color: 0x3c4047, roughness: .4, metalness: .8 });
  C.chains = C.anc.map(() => [0, 1].map(() => { const m = new T.Mesh(new T.CylinderGeometry(.03, .03, 1, 6), chainM); sc.add(m); return m; }));
  C.cuffs = [0, 1].map(() => { const m = new T.Mesh(new T.TorusGeometry(.1, .035, 6, 16), steel); sc.add(m); return m; });
  C.bits = [];
  // the staff, held as evidence in two clamps on the right wall
  const red = pdMat('MeshStandardMaterial', { color: 0xC0271C, roughness: .5 }), gold = pdMat('MeshStandardMaterial', { color: 0xE8B930, roughness: .35, metalness: .6, emissive: 0x3a2500 });
  C.staff = new T.Group(); const rod = new T.Mesh(new T.CylinderGeometry(.05, .05, 1, 12), red); C.staff.add(rod); C.rod = rod;
  C.caps = [0, 1].map(() => { const c = new T.Mesh(new T.CylinderGeometry(.065, .065, .16, 12), gold); C.staff.add(c); return c; }); sc.add(C.staff);
  C.clamps = [-.9, .9].map(z => box(.18, .22, .14, steel, W - .12, 1.45, z));
  // Wukong, his shadow on the back wall (the same figure, flat and dark) and what forms on him
  const mats = {}; const mm = c => mats[c] || (mats[c] = pdMat('MeshStandardMaterial', { color: c, roughness: .8 }));
  const F = pdWkFig(mm); sc.add(F.o); C.F = F;
  const shM = pdMat('MeshBasicMaterial', { color: 0x000000, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const S = pdWkFig(() => shM); C.S = S; const sh = new T.Group(); sh.add(S.o); sh.position.set(0, 0, -Dp + .03); sh.scale.z = .01; sc.add(sh); C.sh = sh;
  // the fillet's cracks (white light), the pieces it breaks into, and the eyes' glow
  C.filC = new T.Mesh(new T.TorusGeometry(.335, .036, 8, 32), add(crk(9))); C.filC.rotation.x = Math.PI / 2; C.filC.position.y = .16; F.hg.add(C.filC);
  C.filP = [0, 1, 2].map(k => { const m = new T.Mesh(new T.TorusGeometry(.33, .03, 6, 12, 2), mm(0xe6cf8e)); m.rotation.set(Math.PI / 2, 0, k * 2.1); m.position.y = .16; m.visible = false; F.hg.add(m); return m; });
  const glowT = pdTex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(.3, 'rgba(255,200,60,.8)'); gr.addColorStop(1, 'rgba(255,140,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  C.eyeG = F.eyes.map(ey => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowT, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); s.position.copy(ey.position); s.position.z += .03; s.scale.setScalar(.01); F.hg.add(s); return s; });
  C.eyeM = pdMat('MeshBasicMaterial', { color: 0xffd23f }); C.eyeM0 = F.eyes[0].material;
  C.filG = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: 0xf4f8ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); C.filG.position.set(0, .17, .3); C.filG.scale.setScalar(.35); F.hg.add(C.filG);
  C.faceL = new T.PointLight(0xffc860, 0, 3.5, 1.6); C.faceL.position.set(0, .1, 1.1); F.hg.add(C.faceL);
  // white light through his fur: cracked shells over the body and limbs
  const furM = add(crk(13)); furM.map.repeat.set(2, 2); furM.map.wrapS = furM.map.wrapT = T.RepeatWrapping; C.furM = furM;
  const shell = (par, geo) => { const m = new T.Mesh(geo, furM); par.add(m); return m; };
  C.shells = [shell(F.body, new T.SphereGeometry(.268, 16, 12)), ...F.legs.map(L => shell(L.m, new T.CylinderGeometry(.091, .081, 1.01, 10))), ...F.arms.map(L => shell(L.m, new T.CylinderGeometry(.076, .066, 1.01, 10)))];
  // the gear, from the novel: the phoenix-feather cap, the golden chain mail, the cloud-stepping boots
  Object.assign(C, pdWkGear(F));
  // three agents behind the glass
  for (let k = 0; k < 3; k++) { const e = pdPerson(LOOK.agent, 1.84, sc); pdRegDress(e); const x = (k - 1) * 1.7, z = Dp + 1.8 + (k % 2) * .4; e.o.position.set(x, 0, z); e.o.rotation.y = pdYaw(-x * .15, -1); C.ag.push({ e, x, z }); }
  pdPostCellSet(C, 0); return C;
}
// the change, by stage: g (0 chibi, 1 mid, 2 giant), and how far the other things have gone
function pdPostCellSet(C, g) {
  const T = R3.T3, F = C.F; C.g = g; pdWkFigPose(F, g); pdWkFigPose(C.S, g);
  const sk = 1.45 + g * .2; C.sh.scale.set(sk, sk, .01); C.sh.position.x = .25 * sk;
  // the chains: slack and sagging, then taut, then gone
  const wr = F.hands.map(h => { h.updateWorldMatrix(true, false); return pdWp(h); });
  C.chains.forEach((ch, i) => { const a = C.anc[i], b = wr[i], br = C.snap, sag = Math.max(0, .5 - g * .5), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2];
    ch.forEach(m => { m.visible = !br; }); if (!br) { pdBeam(ch[0], a, mid); pdBeam(ch[1], mid, b); }
    const cf = C.cuffs[i]; cf.visible = !br; cf.position.set(...b); cf.rotation.set(Math.PI / 2, 0, 0); const sq = Math.max(0, g - .6); cf.scale.set(F.q.sc * (1 + sq * .5), F.q.sc * Math.max(.4, 1 - sq * .45), F.q.sc); });
}
function pdPostCellStep(dt) {
  const C = PD.post && PD.post.cell; if (!C) return; C.t += dt;
  // the lights: steady, or flickering while he changes (never with reduced motion)
  let I = 1.5; if (C.flick > 0 && !RM) { C.ft = (C.ft || 0) - dt; if (C.ft <= 0) { C.ft = .04 + Math.random() * .12; C.fv = Math.random() < C.flick * .5 ? .1 : .6 + Math.random() * .9; } I = 1.5 * C.fv; }
  C.lamp.intensity = I; C.panel.material.color.setScalar(Math.min(1, .25 + I / 1.6));
  C.bits.forEach(b => { if (b.done) return; b.v[1] -= 9.8 * dt; for (let a = 0; a < 3; a++) b.m.position.setComponent(a, b.m.position.getComponent(a) + b.v[a] * dt); if (b.m.position.y < .04) { b.m.position.y = .04; b.done = true; } b.m.rotation.x += dt * 4; });
  C.filP.forEach((m, k) => { if (!m.visible || RM) return; m.userData.t = (m.userData.t || 0) + dt; const t = m.userData.t; m.position.set(Math.cos(k * 2.1) * t * .4, .16 + t * .35 - t * t * .5, Math.sin(k * 2.1) * t * .4); m.rotation.z += dt * 2; if (t > 1.6) m.visible = false; });
}
// the staff's length (it lies along the right wall, z), centred between the clamps
function pdPostStaff(C, L) { C.rod.scale.y = L; C.caps[0].position.y = L / 2; C.caps[1].position.y = -L / 2; C.staff.position.set(2.8, 1.45, 0); C.staff.rotation.set(Math.PI / 2, 0, 0); }
async function pdPostWukong(run) {
  const fd = $('fade'), tall = V.H > V.W, C = pdPostCell(), F = C.F, sage = $('pdSage');
  PD.post.cell = C; PD.post.sc = C.sc; PD.post.id = 2; PD.post.stage = 'chibi';
  PD.sc = C.sc; PD.where = 'post'; PD.lock = true; PD.shot = null; PD.cam.near = .05; PD.cam.far = 80;
  F.o.position.set(0, 0, -.6); F.hg.rotation.x = .35; pdPostStaff(C, 1.3); pdPostCellSet(C, 0);
  const hw = () => { F.hg.updateWorldMatrix(true, false); return pdWp(F.hg); };
  const fur = v => { C.furM.opacity = v; }, eyes = v => { C.eyeG.forEach(s => { s.material.opacity = Math.min(1, v * 1.4); s.scale.setScalar(.05 + v * .5); }); F.eyes.forEach(e => { e.material = v > .15 ? C.eyeM : C.eyeM0; }); C.faceL.intensity = v * 2.2; };
  const gear = v => { C.mail.visible = C.cap.visible = v > 0; C.boots.forEach(b => { b.visible = v > 0; }); const s = Math.max(.001, v); C.mail.scale.setScalar(.9 + .14 * v); C.cap.scale.setScalar(s); C.boots.forEach(b => b.scale.set(s, s / .7, s / 1.4)); C.plumes.forEach(p => { p.scale.set(1, Math.max(.001, v * v), 1); }); };
  gear(0); fur(0); eyes(0);
  const thud = (v) => { AU.voice(48, .7, 'sine', .14 * v, 30); AU.noise(.25, .05 * v, 300, .8, 'lowpass'); };
  const crack = () => AU.noise(.12, .07, 2600, 3, 'bandpass');
  const groan = (d) => AU.voice(70, d, 'triangle', .035, 52, 0, null, .4);
  await pdScene('e-cell', async () => {
    AU.voice(62, 40, 'sine', .025, 62, 0, null, 2);
    // through the glass, past the agents: him, small, chained, his head down
    pdShot(tall ? [-1.0, 2.7, 7.3] : [-1.3, 2.55, 7.2], [0, .6, -.6], tall ? [-.85, 2.6, 7.0] : [-1.1, 2.5, 6.9], [0, .6, -.6], 4);
    fd.style.transition = 'opacity 1.2s'; fd.classList.remove('on'); caption('The Registry', 'A holding cell');
    await pdPw(RM ? 1.6 : 3.2); fd.style.transition = '';
    // close on his face: the head comes up, the fillet cracks, his eyes catch
    PD.post.stage = 'fillet'; let h = hw(); pdShot([h[0] + .25, h[1] + .05, h[2] + 1.3], h, [h[0] + .15, h[1] + .02, h[2] + 1.05], h, 3.4);
    await pdPt(1.2, k => { F.hg.rotation.x = .35 * (1 - k); }); F.hg.rotation.x = 0;
    for (let k = 1; k <= 3; k++) { crack(); C.filC.material.opacity = k / 3; C.filG.material.opacity = k / 3 * .8; await pdPw(RM ? .2 : .5); }
    AU.voice(880, .8, 'sine', .03, 1320); await pdPt(1.4, k => eyes(k * .45));
    if (RM) await pdPw(1);
    // the staff, on its own: it shakes in its clamps and grows, until it pushes at the back wall and the glass
    PD.post.stage = 'staff'; pdShot(tall ? [-.6, 2.4, 2.4] : [-.4, 2.2, 1.9], [2.6, 1.4, -.2], tall ? [-.5, 2.3, 2.2] : [-.3, 2.15, 1.7], [2.6, 1.4, 0], 4);
    if (!RM) await pdPt(.8, k => { C.staff.position.x = 2.8 + Math.sin(k * 60) * .015; });
    groan(2.6);
    await pdPt(2.4, k => { const L = 1.3 + (5.92 - 1.3) * k * k; pdPostStaff(C, L); C.clamps.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * Math.min(1, k * 1.5) * .5; }); if (k > .9) { C.gcrk.material.opacity = C.wcrk.material.opacity = (k - .9) * 10; } });
    pdPostStaff(C, 5.92); crack(); thud(.8); C.gcrk.material.opacity = C.wcrk.material.opacity = 1;
    C.ag.forEach(a => { a.e.o.position.z += .25; });
    await pdPw(RM ? 1.2 : 1);
    // wide: he grows. Limbs, chest, his head smaller against him; the shadow climbs the wall, the chains go taut
    PD.post.stage = 'mid';
    pdShot(tall ? [1.7, 2.6, 2.6] : [2.0, 2.5, 2.3], [0, 1.4, -1.2], tall ? [1.6, 2.7, 2.7] : [1.9, 2.6, 2.4], [0, 1.6, -1.2], 4.4);
    C.flick = .35; thud(1);
    if (RM) { pdPostCellSet(C, 1); fur(.35); eyes(.7); await pdPw(1.8); }
    else await pdPt(4.2, k => { pdPostCellSet(C, k); fur(.15 + k * .35); eyes(.45 + k * .25); if (Math.random() < .03) thud(.5); PD.shake = .25 * k; });
    pdPostCellSet(C, 1); PD.shake = 0;
    // the cuffs bend, and go
    h = pdWp(F.hands[1]); pdShot([h[0] + .9, h[1] + .4, h[2] + 1.4], h, [h[0] + .8, h[1] + .35, h[2] + 1.2], h, 2.4);
    await pdPt(1.2, k => { pdPostCellSet(C, 1 + k * .25); });
    C.snap = true; pdPostCellSet(C, 1.25); AU.noise(.4, .12, 1800, 1.5, 'bandpass'); thud(.7);
    for (const cf of C.cuffs) for (let k = 0; k < 3; k++) { const m = new R3.T3.Mesh(new R3.T3.BoxGeometry(.07, .05, .12), C.cuffs[0].material); m.position.copy(cf.position); C.sc.add(m); C.bits.push({ m, v: [(Math.random() - .5) * 2, 1 + Math.random(), (Math.random() - .5) * 2 + .6] }); }
    // the fillet goes; the cap, the chain mail and the boots form on him as he takes his giant form
    C.filC.visible = false; C.filG.visible = false; F.fil.visible = false; C.filP.forEach(m => { m.visible = true; m.userData.t = 0; }); crack();
    await pdPw(RM ? .6 : .9);
    PD.post.stage = 'giant';
    pdShot(tall ? [.6, 2.3, 7.5] : [.85, 2.2, 7.4], [0, 2.3, -.6], tall ? [.55, 2.4, 7.6] : [.8, 2.3, 7.5], [0, 2.8, -.6], 5);
    C.flick = .8; groan(4); AU.voice(220, 4.5, 'sine', .03, 440, 0, null, 1.5);
    if (RM) { pdPostCellSet(C, 2); gear(1); fur(.5); eyes(1); C.ag.forEach((a, i) => { a.e.o.position.z = a.z + .9 + i * .05; a.e.arms.forEach(r => r.a.rotation.z = .6); }); await pdPw(2); }
    else await pdPt(4.6, k => { const s = k * k * (3 - 2 * k); pdPostCellSet(C, 1.25 + .75 * s); gear(Math.min(1, Math.max(0, (k - .2) / .7))); fur(.5 + .3 * Math.sin(k * Math.PI)); eyes(.7 + .3 * k); C.ag.forEach((a, i) => { a.e.o.position.z = a.z + .25 + s * (.65 + i * .05); a.e.arms.forEach(r => r.a.rotation.z = s * .6); }); PD.shake = .35 * Math.sin(k * Math.PI); if (Math.random() < .04) thud(.6); });
    pdPostCellSet(C, 2); gear(1); eyes(1); PD.shake = 0;
    // the staff leaves the wall for his hand, and shortens to fit him
    const hd = pdWp(F.hands[1]), s0 = [2.8, 1.45, 0];
    await pdPt(1.2, k => { const L = 5.92 + (3.9 - 5.92) * k; pdPostStaff(C, L); C.staff.position.set(s0[0] + (hd[0] - s0[0]) * k, s0[1] + (hd[1] - s0[1]) * k, s0[2] + (hd[2] - s0[2]) * k); C.staff.rotation.set(Math.PI / 2 * (1 - k), 0, 0); });
    C.staff.position.set(hd[0], hd[1], hd[2] + .05); C.staff.rotation.set(0, 0, 0); thud(1); C.flick = 0; fur(.25);
    // last: he looks into the camera
    PD.post.stage = 'look'; F.hg.rotation.set(-.12, 0, 0);
    h = hw(); const lk = [h[0], h[1] - (tall ? .45 : .32), h[2]], fz = tall ? 3.4 : 2.4; pdShot([h[0] + .1, h[1] - .5, h[2] + fz], lk, [h[0] + .05, h[1] - .45, h[2] + fz * .84], lk, 4);
    await pdPw(RM ? .6 : 1);
    sage.classList.remove('hide'); AU.voice(110, 3, 'sine', .06, 55);
    await pdPw(RM ? 2.2 : 3.2);
  });
  fd.style.transition = 'none'; fd.classList.add('on'); void fd.offsetWidth; fd.style.transition = '';
  sage.classList.add('hide'); PD.post.done2 = true; PD.shake = 0;
  PD.sc = null; pdPostDrop(); PD.post.cell = null;
}
// the scene after the end card (or on its own with ?pd=1&ch=4&cp=20)
async function pdPost(run) {
  AU.theme(null); PD.post = { id: 0 };
  try { await pdPostVox(run); }
  finally { if (PD.post) pdPostDrop(); if (PD.dxb) pdDubaiDrop(); PD.sc = null; PD.where = 'room'; PD.shot = null; PD.shake = 0; PD.cam.near = .05; PD.cam.far = 600; const sg = $('pdSage'); if (sg) sg.classList.add('hide'); }
  if (PD.run !== run) return;
  await wait(.8);
}
// Leo's body turning partly see-through (his own colours kept), and back
function pdGhost(L, k) {
  L.o.traverse(o => { if (!o.isMesh || !o.material) return; if (!o.userData.m0) { o.userData.m0 = o.material; o.userData.m1 = o.material.clone(); o.userData.m1.transparent = true; o.userData.m1.depthWrite = false; }
    o.material = k > .01 ? o.userData.m1 : o.userData.m0; o.userData.m1.opacity = 1 - k; });
}
/* A measured walk (Ranger's). One stride clock, driven by the ground he actually covers, so his feet never slide or race; a weight
   shift and a small dip each step, his arms swinging against his legs. Turns, stops and his hands (raised, reaching,
   catching) ease in instead of snapping; a scene can cut him somewhere (a jump of over 2 m) and he's simply there.
   pdPrGo walks him to a spot at a steady, unhurried pace that eases in and out, and is the only thing that moves him
   while it runs. Reduced motion: he glides, steady, with no swing and no bob. */
function pdGait(P, dt) {
  const e = P.e, o = e.o; if (!o.visible || !dt) return;
  const w = P.w || (P.w = { ph: 0, k: 0, v: 0, sv: 0, goal: null, last: null, yaw: o.rotation.y, yawO: null, yawT: o.rotation.y, armO: [null, null], armT: [0, 0], armC: [0, 0], legO: [null, null], legT: [0, 0], by: e.body.position.y });
  const p = o.position, gnd = (x, z) => PD.where === 'ml' ? pdMlGround(x, z) : p.y;
  if (w.goal) {
    const [gx, gz, sp] = w.goal, dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
    w.v += ((d < .6 ? Math.max(.2, d / .6) : 1) * sp - w.v) * Math.min(1, dt * 2.5);
    if (d < .02 || (G.scene && SKIP.on)) { p.x = gx; p.z = gz; w.goal = null; w.v = 0; }
    else { const s = Math.min(d, w.v * dt); p.x += dx / d * s; p.z += dz / d * s; if (d > .15) w.yawT = pdYaw(dx, dz); }
    p.y = gnd(p.x, p.z);
  }
  // how far he went this frame: the stride and how much he's walking
  const m = w.last ? Math.hypot(p.x - w.last[0], p.z - w.last[1]) : 0, cut = m > 2;
  w.last = [p.x, p.z];
  if (cut) { w.sv = 0; w.yaw = w.yawT = o.rotation.y; }
  else { w.ph += m / .72 * Math.PI; w.sv += (m / dt - w.sv) * Math.min(1, dt * 6); }
  w.k += (Math.min(1, w.sv / .8) - w.k) * Math.min(1, dt * 5);
  const k = RM ? 0 : w.k, sw = Math.sin(w.ph);
  // his facing: a scene sets it, he turns to it over half a second (a cut snaps it)
  if (w.yawO !== null && o.rotation.y !== w.yawO) { w.yawT = o.rotation.y; if (w.snap) w.yaw = w.yawT; }
  w.snap = false;
  w.yaw += angDiff(w.yaw, w.yawT) * (RM ? 1 : Math.min(1, dt * 5)); o.rotation.y = w.yaw; w.yawO = o.rotation.y;
  // arms: what a scene asks for, eased, with the swing on top while his hands are down
  for (let i = 0; i < 2; i++) {
    const a = e.arms[i].a; if (w.armO[i] !== null && a.rotation.z !== w.armO[i]) w.armT[i] = a.rotation.z;
    w.armC[i] += (w.armT[i] - w.armC[i]) * (RM ? 1 : Math.min(1, dt * 7));
    a.rotation.z = w.armC[i] + (Math.abs(w.armT[i]) < .7 ? (i ? 1 : -1) * sw * .32 * k : 0); w.armO[i] = a.rotation.z;
    const l = e.legs[i]; if (w.legO[i] !== null && l.rotation.z !== w.legO[i]) w.legT[i] = l.rotation.z;
    l.rotation.z = w.legT[i] * (1 - k) + (i ? -1 : 1) * sw * .38 * k; w.legO[i] = l.rotation.z;
  }
  // weight: a dip at each footfall and a little sway from side to side
  e.body.position.y = w.by - Math.abs(Math.cos(w.ph)) * .025 * k / o.scale.y; e.body.rotation.x = sw * .035 * k;
}
// walk him to x, z (sp in m/s; he never runs); resolves when he's there
function pdPrGo(P, x, z, sp) { pdGait(P, 1e-4); (P.w || {}).goal = [x, z, sp || 1.05]; return until(() => !P.w || !P.w.goal || !P.e.o.visible); }
// turn him to face a yaw; snap = at once (a cut)
function pdPrFace(P, yaw, snap) { P.e.o.rotation.y = yaw; if (P.w) P.w.snap = !!snap; }
function pdSeeOk(a, b, skip) {
  const T = R3.T3, rc = PD.rc || (PD.rc = new T.Raycaster()); rc.camera = PD.cam;
  const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), len = d.length(); if (len < .1) return true;
  rc.set(A, d.normalize()); rc.near = .05; rc.far = len - .12;
  const sk = o => { for (let q = o; q; q = q.parent) { if (!q.visible) return true; if (skip && skip.includes(q)) return true; } return o.isSprite || o.isPoints || o.isLine || (o.material && o.material.transparent && o.material.opacity < .5); };
  return !rc.intersectObject(PD.sc, true).some(h => !sk(h.object));
}
// an over-the-shoulder shot from behind A, looking at B's face (A and B: { x, z, h: height, o: object }). Tries a few
// shoulders, distances and heights and keeps the first where nothing stands between the camera and B's face (or A's
// head), the camera isn't in the ground or inside anything, and B isn't cut off by the frame; else a side-on two-shot.
// Returns pdShot's arguments, with a slow push-in over d seconds.
function pdOts(A, B, d) {
  const gA = PD.where === 'ml' ? pdMlGround(A.x, A.z) : 0, gB = PD.where === 'ml' ? pdMlGround(B.x, B.z) : 0;
  let ux = B.x - A.x, uz = B.z - A.z; const L = Math.hypot(ux, uz) || 1; ux /= L; uz /= L; const nx = -uz, nz = ux;
  const head = [B.x, gB + B.h * .92, B.z], skip = [A.o, B.o].filter(Boolean), tall = V.H > V.W;
  for (const side of [1, -1]) for (const back of tall ? [1.3, 1.7, 1] : [1, 1.35, .75]) for (const up of [-.02, .15]) {
    const c = [A.x - ux * back + nx * side * (tall ? .3 : .42), gA + A.h * .95 + up, A.z - uz * back + nz * side * (tall ? .3 : .42)];
    if (PD.where === 'ml' && c[1] < pdMlGround(c[0], c[2]) + .4) continue;
    if (!pdSeeOk(c, head, skip) || !pdSeeOk(head, c, skip) || !pdSeeOk(c, [A.x, gA + A.h * .9, A.z], [B.o].filter(Boolean))) continue;
    const look = [B.x - nx * side * .15, gB + B.h * .85, B.z - nz * side * .15];
    return [c, look, [c[0] + ux * .18, c[1], c[2] + uz * .18], look, d || 4];
  }
  const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, r = Math.max(2.6, L * .9 + 1.2);
  for (const side of [1, -1]) { const c = [mx + nx * side * r, Math.max(gA, gB) + 1.55, mz + nz * side * r]; if (pdSeeOk(c, head, skip)) return [c, [mx, (gA + gB) / 2 + 1.3, mz], c, [mx, (gA + gB) / 2 + 1.3, mz], d || 4]; }
  return [[mx + nx * r, gA + 1.55, mz + nz * r], [mx, gA + 1.3, mz], null, null, 0];
}
// Leo's body in a cutscene (the decoy model), standing at x, z facing yaw; off hides it
function pdLeoBody(on, x, z, yaw) {
  const L = PD.ml.decoy; L.o.visible = !!on; if (!on) return L;
  pdGhost(L, 0); L.o.position.set(x, pdMlGround(x, z), z); L.o.rotation.set(0, yaw, 0);
  L.arms.forEach(a => a.a.rotation.set(0, 0, .1)); L.legs.forEach(l => l.rotation.set(0, 0, 0)); if (L.head) L.head.rotation.set(0, 0, 0); return L;
}
// Leo as a cutscene's A or B for pdOts, and his body standing where he is, facing (fx, fz)
function pdLA() { return { x: PD.x, z: PD.z, h: 1.76, o: PD.ml.decoy.o }; }
// a scene that happens in one place puts Leo on its mark: he stands there, still, for the whole scene (the frame check in
// pdMarkStep logs any drift for the tests), anything of the fight's that would stand in front of his legs (crates,
// barricades) is out of the shot, and afterwards he's back where he was, and they're back too
function pdLeoMark(id, x, z, fx, fz) {
  const S = PD.sg; if (!PD.markBack) PD.markBack = { x: PD.x, z: PD.z, yaw: PD.yaw, pitch: PD.pitch };
  PD.x = x; PD.z = z; PD.mark = { id, x, z }; (PD.markLog = PD.markLog || []).push({ id, x, z, bad: 0, n: 0 });
  PD.markHid = PD.markHid || [];
  if (S) { for (const c of S.crates || []) if (c.g.visible && Math.hypot(c.x - x, c.z - z) < 1.2) { c.g.visible = false; PD.markHid.push(c.g); }
    for (const b of S.obs || []) if (b.g.visible && pdSegD(x, z, b) < .9) { b.g.visible = false; PD.markHid.push(b.g); } }
  return pdLeoBody(true, x, z, pdYaw(fx - x, fz - z));
}
function pdLeoUnmark(back) {
  pdLeoBody(false); for (const g of PD.markHid || []) g.visible = true; PD.markHid = [];
  if (PD.markBack && back !== false) Object.assign(PD, PD.markBack); PD.markBack = null; PD.mark = null;
}
function pdMarkStep() {
  const m = PD.mark; if (!m || !PD.markLog) return; const r = PD.markLog[PD.markLog.length - 1], L = PD.ml && PD.ml.decoy; r.n++;
  if (Math.hypot(PD.x - m.x, PD.z - m.z) > .02 || (L && L.o.visible && Math.hypot(L.o.position.x - m.x, L.o.position.z - m.z) > .02)) r.bad++;
}
function pdLeoHere(fx, fz) { return pdLeoBody(true, PD.x, PD.z, pdYaw(fx - PD.x, fz - PD.z)); }
// a shot of one face: the camera at r from (x, y, z), starting from angle a0 (0 = +z) and going round both ways until
// nothing stands between it and the face, never under the ground; a slow push in over d seconds
function pdFaceShot(x, y, z, a0, r, up, d, skip) {
  for (let k = 0; k < 16; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3, c = [x + Math.sin(a) * r, y + (up || .1), z + Math.cos(a) * r];
    if (PD.where === 'ml' && c[1] < pdMlGround(c[0], c[2]) + .35) continue;
    if (!pdSeeOk(c, [x, y, z], skip) || !pdSeeOk([x, y, z], c, skip)) continue;
    const q = [c[0] + (x - c[0]) * .12, c[1], c[2] + (z - c[2]) * .12];
    return pdShot(c, [x, y, z], q, [x, y, z], d || 4);
  }
  pdShot([x + Math.sin(a0) * r, y + (up || .1), z + Math.cos(a0) * r], [x, y, z]);
}
