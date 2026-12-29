'use strict';
/* Paid in Full: story (scene tools, painted cutscene cards, the five chapters) */

const SKIP = { on: false };
const FAILSYM = Symbol('fail');
function until(fn) { return new Promise((res, rej) => G.waits.push({ fn, res, rej })); }
function wait(s) { const t = G.time + s; return until(() => G.time >= t || (G.scene && SKIP.on)); }
function playWait(s) { const t = G.time + s; return until(() => G.time >= t); }

/* ---------- portraits ---------- */
function drawPortrait(cnv, key) {
  const L = LOOK[key] || LOOK.n, g = cnv.getContext('2d'), s = cnv.width;
  g.clearRect(0, 0, s, s);
  const bg = g.createLinearGradient(0, 0, 0, s); bg.addColorStop(0, shade(L.col.length === 7 ? L.col : '#888888', .45)); bg.addColorStop(1, '#0d0f1c');
  g.fillStyle = bg; g.fillRect(0, 0, s, s);
  const cx = s / 2, k = s / 96;
  if (L.blocky) { const q = 6.5 * k, S = SKINC.s, d = (sx, sy, w, h, dx, dy) => g.drawImage(S, sx, sy, w, h, dx, dy, w * q, h * q); g.imageSmoothingEnabled = false;
    d(20, 20, 8, 12, cx - 4 * q, 72 * k); d(20, 36, 8, 12, cx - 4 * q, 72 * k); d(44, 20, 4, 12, cx - 8 * q, 72 * k); d(44, 36, 4, 12, cx - 8 * q, 72 * k); d(36, 52, 4, 12, cx + 4 * q, 72 * k); d(52, 52, 4, 12, cx + 4 * q, 72 * k);
    drawFace8(g, cx - 4 * q, 20 * k, q); g.imageSmoothingEnabled = true; return; }
  g.fillStyle = L.top; g.beginPath(); g.ellipse(cx, s + 8 * k, 40 * k, 34 * k, 0, 0, TAU); g.fill();
  if (L.vest) { g.fillStyle = L.vest; g.beginPath(); g.moveTo(cx - 30 * k, s); g.lineTo(cx - 10 * k, 74 * k); g.lineTo(cx - 4 * k, s); g.fill(); g.beginPath(); g.moveTo(cx + 30 * k, s); g.lineTo(cx + 10 * k, 74 * k); g.lineTo(cx + 4 * k, s); g.fill(); }
  if (L.hood) { g.fillStyle = L.top2; g.beginPath(); g.ellipse(cx, 76 * k, 30 * k, 12 * k, 0, Math.PI, TAU); g.fill(); }
  // a shape and nothing more (the sequel's prologue)
  if (L.sil) { g.fillStyle = '#050507'; g.beginPath(); g.ellipse(cx, s + 8 * k, 40 * k, 34 * k, 0, 0, TAU); g.fill(); g.fillRect(cx - 7 * k, 60 * k, 14 * k, 16 * k); g.beginPath(); g.ellipse(cx, 47 * k, 20 * k, 24 * k, 0, 0, TAU); g.fill(); return; }
  // a masked figure (the sequel's): the hood and the mask, never a face
  if (L.mask) { g.fillStyle = L.top2; g.beginPath(); g.ellipse(cx, 48 * k, 27 * k, 32 * k, 0, 0, TAU); g.fill(); g.fillRect(cx - 27 * k, 48 * k, 54 * k, 30 * k);
    g.fillStyle = L.mask; g.beginPath(); g.ellipse(cx, 49 * k, 17 * k, 22 * k, 0, 0, TAU); g.fill();
    g.fillStyle = '#16181e'; g.fillRect(cx - 11 * k, 43 * k, 8 * k, 2.4 * k); g.fillRect(cx + 3 * k, 43 * k, 8 * k, 2.4 * k);
    g.strokeStyle = '#b58a3c'; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(cx - 15 * k, 58 * k); g.lineTo(cx + 15 * k, 38 * k); g.stroke(); return; }
  g.fillStyle = shade(L.skin, .9); g.fillRect(cx - 7 * k, 62 * k, 14 * k, 14 * k);
  if (L.scarf) { g.fillStyle = L.scarf; g.beginPath(); g.ellipse(cx, 46 * k, 27 * k, 31 * k, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(cx - 24 * k, 60 * k); g.lineTo(cx + 24 * k, 60 * k); g.lineTo(cx + 30 * k, 84 * k); g.lineTo(cx - 30 * k, 84 * k); g.fill(); }
  g.fillStyle = L.skin; g.beginPath(); g.ellipse(cx, 46 * k, 19 * k, 23 * k, 0, 0, TAU); g.fill();
  if (!L.scarf) {
    g.fillStyle = L.cap || L.hair;
    if (L.cap) { g.beginPath(); g.ellipse(cx, 30 * k, 21 * k, 11 * k, 0, Math.PI, TAU); g.fill(); g.fillRect(cx - 21 * k, 28 * k, 42 * k, 5 * k); g.fillRect(cx - 4 * k, 31 * k, 28 * k, 4 * k); }
    else if (L.bald) { g.beginPath(); g.ellipse(cx - 18 * k, 44 * k, 4 * k, 10 * k, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(cx + 18 * k, 44 * k, 4 * k, 10 * k, 0, 0, TAU); g.fill(); }
    else { g.beginPath(); g.ellipse(cx, 30 * k, 21 * k, 13 * k, 0, Math.PI * .95, TAU * 1.02); g.fill(); g.beginPath(); g.ellipse(cx - 12 * k, 30 * k, 12 * k, 8 * k, -.4, 0, TAU); g.fill(); }
  }
  g.fillStyle = '#1a1410'; g.beginPath(); g.arc(cx - 7 * k, 46 * k, 2.2 * k, 0, TAU); g.arc(cx + 7 * k, 46 * k, 2.2 * k, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(30,20,15,.6)'; g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(cx - 10 * k, 41 * k); g.lineTo(cx - 4 * k, 40.5 * k); g.moveTo(cx + 4 * k, 40.5 * k); g.lineTo(cx + 10 * k, 41 * k); g.stroke();
  g.beginPath(); g.moveTo(cx - 5 * k, 58 * k); g.quadraticCurveTo(cx, 59.5 * k, cx + 5 * k, 58 * k); g.stroke();
  if (L.beard) { g.fillStyle = L.hair; g.globalAlpha = .85; g.beginPath(); g.ellipse(cx, 60 * k, 15 * k, 9 * k, 0, 0, Math.PI); g.fill(); g.globalAlpha = 1; }
  if (key === 'kesar') { g.fillStyle = '#d4a63a'; g.fillRect(cx + 20 * k, 88 * k, 8 * k, 5 * k); }
}

/* ---------- dialogue, captions, toasts ---------- */
let DLG_KEY = null;
async function say(who, text, o = {}) {
  if (SKIP.on) return;
  cineLine(who); tapeEv('say', who, text);
  if (o.beat) await beat(o.beat);
  const box = $('dlg'), L = who ? LOOK[who] : null;
  box.classList.remove('hide'); box.classList.toggle('narr', !who);
  if (who) { $('dlgN').textContent = L.name; box.style.setProperty('--c', L.col); if (DLG_KEY !== who) { drawPortrait($('por'), who); DLG_KEY = who; } }
  const el = $('dlgT'); el.textContent = ''; $('dlgMore').classList.add('hide');
  let shown = 0, done = false; const t0 = performance.now(); let skipT = 0;
  if (o.sfx) AU.sfx(o.sfx);
  await until(() => {
    if (SKIP.on) return true;
    if (!done) {
      const n = Math.min(text.length, ((performance.now() - t0) / 1000 * 52) | 0);
      if (n !== shown) { shown = n; el.textContent = text.slice(0, n); if (n % 3 === 0) AU.sfx('type'); }
      if (shown >= text.length) { done = true; skipT = performance.now(); $('dlgMore').classList.remove('hide'); }
      if (IN.adv) { shown = text.length; el.textContent = text; done = true; skipT = performance.now(); $('dlgMore').classList.remove('hide'); return false; }
      return false;
    }
    if (o.auto && performance.now() - skipT > o.auto * 1000) return true;
    return IN.adv;
  });
  AU.sfx('ui');
}
function hideDlg() { $('dlg').classList.add('hide'); }
function caption(a, b = '') { tapeEv('cap', a, b); const el = $('cap'); el.innerHTML = `<b>${a}</b>${b ? '<span>' + b + '</span>' : ''}`; el.classList.remove('hide'); el.classList.remove('out'); clearTimeout(caption.t); caption.t = setTimeout(() => el.classList.add('out'), 4200); }
function bark(who, text, dur = 4) { const el = $('bark'), L = LOOK[who]; el.innerHTML = (L ? `<b style="color:${L.col}">${L.name}</b> ` : '') + text; el.classList.remove('out'); clearTimeout(bark.t); bark.t = setTimeout(() => el.classList.add('out'), dur * 1000); }
function toast(msg, dur = 4.5) { const el = $('toast'); el.innerHTML = msg; el.classList.remove('out'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('out'), dur * 1000); }
function hint(k, t) { return IN.touch ? t : k; }

async function scene(fn) {
  G.scene = true; SKIP.on = false; document.body.classList.add('cine'); $('skip').classList.remove('hide');
  cineReset(); tapeStart();
  try { await fn(); }
  finally {
    tapeEnd();
    G.slow = 1; G.scene = false; SKIP.on = false; document.body.classList.remove('cine'); $('skip').classList.add('hide'); hideDlg(); CAM.lock = false;
    for (const p of [P, ...G.npcs]) if (p.goal) { p.x = p.goal.x; p.y = p.goal.y; p.goal = null; }
  }
}
async function camTo(x, y, view = null, dur = 1) {
  CAM.lock = true; CAM.tx = x; CAM.ty = y; if (view) CAM.tview = view; shot('wide');
  if (!dur || SKIP.on || RM) { if (RM && dur && !SKIP.on) { CAM.x = x; CAM.y = y; if (view) CAM.view = view; await wait(Math.min(dur, .6)); return; } CAM.x = x; CAM.y = y; if (view) CAM.view = view; return; }
  CAM.speed = 3 / Math.max(.3, dur); await wait(dur); CAM.speed = 4;
}
async function walkTo(p, x, y, spd = 92) { cineWalk(p, x, y); p.goal = { x, y, spd }; await until(() => !p.goal || SKIP.on); if (SKIP.on || p.goal) { p.x = x; p.y = y; p.goal = null; } }
async function walkPath(p, pts, spd = 92) { for (const [x, y] of pts) await walkTo(p, x * T, y * T, spd); }
function faceTo(p, q) { p.a = Math.atan2(q.y - p.y, q.x - p.x); }

// a card's second beat (Leo walking off at dawn, the passport held out at arrivals): recorded, so replays show it too
function cardKey() { G.cardK = 1; G.cardKT = G.cardT; tapeEv('cardk'); }
async function card(kind, fn) {
  $('fade').classList.add('on'); await playWait(.5);
  G.card = kind; G.cardT = 0; G.cardK = 0; document.body.classList.add('cine', 'carded');
  $('fade').classList.remove('on');
  G.scene = true; SKIP.on = false; $('skip').classList.remove('hide'); tapeStart(kind);
  try { await wait(.6); await fn(); await wait(.4); }
  finally {
    tapeEnd(); G.scene = false; SKIP.on = false; $('skip').classList.add('hide'); hideDlg();
    $('fade').classList.add('on'); await new Promise(r => setTimeout(r, 450));
    G.card = null; document.body.classList.remove('cine', 'carded'); $('cap').classList.add('out'); $('fade').classList.remove('on');
  }
}
async function chapterCard(n, name, place) {
  const el = $('chap');
  el.innerHTML = `<div><div class="n">${n ? 'Chapter ' + n : 'Prologue'}</div><h2>${name}</h2><div class="p">${place}</div>${G.part === 'pd' ? '' : `<div class="o">Owed <b>${fmtAED(G.debt)}</b></div>`}<div class="tap">${IN.touch ? 'Tap' : 'Press Enter'} to continue</div></div>`;
  el.classList.remove('hide'); AU.sting(); AU.sfx('whoosh');
  const t0 = performance.now(), was = G.scene; G.scene = true;
  try { await until(() => (IN.adv && performance.now() - t0 > 500) || performance.now() - t0 > 4200); }
  finally { G.scene = was; el.classList.add('hide'); }
}
async function phone(who, msgs) {
  const L = LOOK[who] || { name: who, col: '#ccc' };
  $('phWho').textContent = L.name; $('phAv').style.background = L.col; $('phAv').textContent = L.name[0];
  const box = $('phMsgs'); box.innerHTML = ''; $('phone').classList.remove('hide'); $('phHint').classList.add('hide');
  tapeEv('ph', who, msgs);
  const was = G.scene, skWas = !$('skip').classList.contains('hide'); G.scene = true; $('skip').classList.remove('hide');
  try {
  const add = m => {
    const d = document.createElement('div');
    if (m[0] === 'pic') { d.className = 'bub them pic'; const c = document.createElement('canvas'); c.width = 440; c.height = 300; PICS[m[1]](c.getContext('2d'), c.width, c.height); d.appendChild(c); if (m[2]) { const s2 = document.createElement('small'); s2.textContent = m[2]; d.appendChild(s2); } }
    else { d.className = 'bub ' + (m[0] === 'me' ? 'me' : m[0] === 'sys' ? 'sys' : 'them'); d.textContent = m[1]; }
    box.appendChild(d); AU.sfx(m[0] === 'me' ? 'ui' : 'msg');
  };
  AU.sfx('buzz');
  for (const m of msgs) {
    if (SKIP.on) { add(m); continue; }
    if (m[0] === 'them') { const t = document.createElement('div'); t.className = 'bub them typing'; t.innerHTML = '<i></i><i></i><i></i>'; box.appendChild(t); await wait(.75); t.remove(); }
    else await wait(.45);
    add(m); await wait(m[0] === 'pic' ? 2.2 : Math.min(1.6, .5 + m[1].length * .02));
  }
  $('phHint').classList.remove('hide');
  if (!SKIP.on) await until(() => IN.adv || SKIP.on);
  } finally { tapeEv('phx'); if (!skWas) $('skip').classList.add('hide'); G.scene = was; if (!was) SKIP.on = false; $('phone').classList.add('hide'); AU.sfx('ui'); }
}

// photos that turn up on a phone, drawn rather than stored
const PICS = {
  // Leo's delivery van, parked under a street light at night, taken from across the road: grainy, a little crooked
  van(g, w, h) {
    g.fillStyle = '#0d0f16'; g.fillRect(0, 0, w, h);
    const sky = g.createLinearGradient(0, 0, 0, h * .55); sky.addColorStop(0, '#11131c'); sky.addColorStop(1, '#2a2622'); g.fillStyle = sky; g.fillRect(0, 0, w, h * .55);
    g.fillStyle = '#1b1a1d'; g.fillRect(0, h * .2, w * .3, h * .45); g.fillRect(w * .74, h * .12, w * .26, h * .52);
    g.fillStyle = 'rgba(255,190,110,.55)'; for (const [x, y] of [[20, 80], [60, 80], [20, 120], [340, 60], [380, 60], [380, 100]]) g.fillRect(x, y, 18, 12);
    const lamp = g.createRadialGradient(w * .55, h * .22, 4, w * .55, h * .5, h * .7); lamp.addColorStop(0, 'rgba(255,200,120,.75)'); lamp.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = lamp; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a3836'; g.fillRect(0, h * .64, w, h * .36); g.fillStyle = '#4a4744'; g.fillRect(0, h * .6, w, h * .05);
    // the van, side on: body, cab, windows, wheels
    g.fillStyle = '#d8d4ca'; g.fillRect(w * .2, h * .36, w * .46, h * .27); g.fillRect(w * .62, h * .43, w * .14, h * .2);
    g.fillStyle = '#26303c'; g.fillRect(w * .645, h * .45, w * .08, h * .07);
    g.fillStyle = '#bdb8ae'; g.fillRect(w * .2, h * .52, w * .56, h * .02);
    g.fillStyle = '#111'; for (const x of [.29, .66]) { g.beginPath(); g.arc(w * x, h * .64, h * .065, 0, TAU); g.fill(); }
    g.fillStyle = '#ff6a4a'; g.fillRect(w * .2, h * .4, 5, 10);
    // grain and the timestamp
    const im = g.getImageData(0, 0, w, h); for (let i = 0; i < im.data.length; i += 4) { const n = (Math.random() - .5) * 26; im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n; } g.putImageData(im, 0, 0);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '600 15px monospace'; g.fillText('01:12', w - 62, h - 14);
  }
};

async function voiceNote(lines) { await phone('dad', [...lines.map(l => ['me', l]), ['sys', 'Voice note to Dad · not sent']]); }
function walkNear(L, tx, ty) { for (let r = 0; r < 8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const t = L.get(tx + i, ty + j); if (t === TL.WALK || t === TL.GRASS) return { x: (tx + i + .5) * T, y: (ty + j + .5) * T, tx: tx + i, ty: ty + j }; } return { x: (tx + .5) * T, y: (ty + .5) * T, tx, ty }; }

/* ---------- painted cards ---------- */
const CCACHE = {};
function sky(c, w, h, stops) { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(0, 0, w, h); }
function stars(c, w, h, n, t, maxY = 1) { for (let i = 0; i < n; i++) { const x = hash(i, 1) * w, y = hash(i, 2) * h * maxY, s = hash(i, 3) * 1.6 + .3, tw = .5 + .5 * Math.sin(t * (1 + hash(i, 4) * 3) + i); c.globalAlpha = .3 + .7 * tw; c.fillStyle = '#fff'; c.fillRect(x, y, s, s); } c.globalAlpha = 1; }
function skyline(w, h, seed, base, minH, maxH, col, winCols, spire) {
  const key = [w, h, seed].join(':'); if (CCACHE[key]) return CCACHE[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const R = rand(seed);
  let x = -10; c.bl = [];
  while (x < w + 10) {
    const bw = (18 + R() * 50) * (w / 900), bh = (minH + R() * (maxH - minH)) * h;
    g.fillStyle = col; g.fillRect(x, base - bh, bw, bh + 2); c.bl.push([x, base - bh, bw, bh]);
    if (R() < .3) { g.fillRect(x + bw * .4, base - bh - bh * .12, bw * .2, bh * .12); }
    if (winCols) for (let yy = base - bh + 6; yy < base - 4; yy += 6 * (h / 600)) for (let xx = x + 3; xx < x + bw - 3; xx += 5 * (w / 900)) if (R() < .22) { g.fillStyle = winCols[Math.floor(R() * winCols.length)]; g.globalAlpha = .5 + R() * .5; g.fillRect(xx, yy, 1.6 * (w / 900), 2.2 * (h / 600)); g.globalAlpha = 1; g.fillStyle = col; }
    x += bw + R() * 6;
  }
  if (spire) {
    const sx = w * spire, top = base - h * .5;
    g.fillStyle = col; g.beginPath(); g.moveTo(sx - 26 * w / 900, base); g.lineTo(sx - 12 * w / 900, base - h * .22); g.lineTo(sx - 5 * w / 900, base - h * .36); g.lineTo(sx, top); g.lineTo(sx + 5 * w / 900, base - h * .36); g.lineTo(sx + 12 * w / 900, base - h * .22); g.lineTo(sx + 26 * w / 900, base); g.fill();
    if (winCols) for (let yy = top + 30; yy < base - 4; yy += 5) if (R() < .5) { g.fillStyle = winCols[0]; g.globalAlpha = .6; g.fillRect(sx - 1, yy, 2, 2); g.globalAlpha = 1; }
  }
  return CCACHE[key] = c;
}
function sil(c, x, y, s, col, o = {}) {
  c.save(); if (o.flip) { c.translate(x * 2, 0); c.scale(-1, 1); }
  c.fillStyle = col;
  if (o.sit) {
    c.beginPath(); c.arc(x + s * .02, y - s * .66, s * .1, 0, TAU); c.fill();
    if (o.scarf) { c.beginPath(); c.arc(x + s * .02, y - s * .64, s * .125, 0, TAU); c.fill(); }
    c.beginPath(); c.moveTo(x - s * .13, y - s * .52); c.quadraticCurveTo(x, y - s * .58, x + s * .13, y - s * .52); c.lineTo(x + s * .1, y - s * .12); c.lineTo(x - s * .15, y - s * .1); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x - s * .15, y - s * .16); c.lineTo(x + s * .26, y - s * .3); c.lineTo(x + s * .32, y - s * .24); c.lineTo(x + s * .33, y); c.lineTo(x + s * .24, y); c.lineTo(x + s * .22, y - s * .16); c.lineTo(x - s * .15, y); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x + s * .08, y - s * .46); c.lineTo(x + s * .26, y - s * .3); c.lineTo(x + s * .22, y - s * .26); c.lineTo(x + s * .04, y - s * .38); c.fill();
    c.restore(); return;
  }
  c.beginPath(); c.arc(x, y - s * .9, s * .1, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(x - s * .15, y - s * .78); c.lineTo(x + s * .15, y - s * .78); c.lineTo(x + s * .12, y - s * .38); c.lineTo(x + s * .1, y); c.lineTo(x + s * .02, y); c.lineTo(x, y - s * .34); c.lineTo(x - s * .02, y); c.lineTo(x - s * .1, y); c.lineTo(x - s * .12, y - s * .38); c.closePath(); c.fill();
  if (o.scarf) { c.beginPath(); c.arc(x, y - s * .88, s * .13, 0, TAU); c.fill(); }
  if (o.bag) { c.fillRect(x + s * .12, y - s * .3, s * .18, s * .22); }
  c.restore();
}
function reflect(c, img, horizon, w, h, t, alpha) {
  const rh = h - horizon;
  for (let y = 0; y < rh; y += 3) {
    const sy = horizon - y - 3; if (sy < 0) break;
    c.globalAlpha = alpha * (1 - y / rh);
    c.drawImage(img, 0, sy, w, 3, Math.sin(t * 1.6 + y * .13) * (2 + y * .03), horizon + y, w, 3);
  }
  c.globalAlpha = 1;
}
function windowFrame(c, w, h, inner) {
  const cx = w / 2, cy = h * .46, rw = Math.min(w * .26, h * .3), rh = rw * 1.45;
  sky(c, w, h, [[0, '#1b1d26'], [1, '#0c0d12']]);
  c.save(); c.beginPath(); c.ellipse(cx, cy, rw, rh, 0, 0, TAU); c.clip(); inner(cx - rw, cy - rh, rw * 2, rh * 2); c.restore();
  c.lineWidth = rw * .14; c.strokeStyle = '#2b2e38'; c.beginPath(); c.ellipse(cx, cy, rw + rw * .07, rh + rw * .07, 0, 0, TAU); c.stroke();
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.ellipse(cx, cy, rw - 2, rh - 2, 0, 0, TAU); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.035)'; c.beginPath(); c.ellipse(cx - rw * .3, cy - rh * .4, rw * .25, rh * .35, -.5, 0, TAU); c.fill();
}
const CARDS = {
  title(c, w, h, t) {
    // a calm, slow drift over the skyline: three depth layers, haze, twinkling windows and a plane now and then
    sky(c, w, h, [[0, '#05060e'], [.45, '#141034'], [.66, '#36204c'], [.74, '#7a3550'], [.79, '#c75a46'], [.8, '#0a0914'], [1, '#04040a']]);
    const hz = h * .8, dx = Math.sin(t * .021) * w * .018, zoom = 1.035 + Math.sin(t * .017) * .012;
    stars(c, w, h, 160, t, .55);
    const moonX = w * .84 + dx * .2, moonY = h * .2; const mg = c.createRadialGradient(moonX, moonY, 0, moonX, moonY, h * .2); mg.addColorStop(0, 'rgba(230,236,255,.35)'); mg.addColorStop(.12, 'rgba(230,236,255,.12)'); mg.addColorStop(1, 'rgba(230,236,255,0)'); c.fillStyle = mg; c.fillRect(0, 0, w, h); c.fillStyle = '#eef2ff'; c.beginPath(); c.arc(moonX, moonY, h * .022, 0, TAU); c.fill();
    c.save(); c.translate(w / 2, hz); c.scale(zoom, zoom); c.translate(-w / 2, -hz);
    const far = skyline(w, h, 11, hz, .05, .15, '#2a1d47', null, 0), mid = skyline(w, h, 13, hz, .06, .2, '#191433', ['#ffcf7a', '#9fd8ff'], 0), near = skyline(w, h, 12, hz, .04, .24, '#0b0a18', ['#ffcf7a', '#9fd8ff', '#ff9fc7'], .7);
    c.drawImage(far, dx * .25, 0); c.globalAlpha = .9; c.drawImage(mid, dx * .55, 0); c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const yy = hz - h * (.05 + i * .06), xx = ((t * (6 + i * 3) + i * w * .4) % (w * 1.6)) - w * .3; const hg = c.createRadialGradient(xx, yy, 0, xx, yy, w * .35); hg.addColorStop(0, `rgba(${i ? 120 : 200},${i ? 90 : 110},${i ? 150 : 120},.09)`); hg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = hg; c.fillRect(0, yy - h * .2, w, h * .4); }
    c.drawImage(near, dx, 0);
    if (near.bl) for (let i = 0; i < 70; i++) { const b = near.bl[Math.floor(hash(i, 21) * near.bl.length)]; if (!b || b[3] < h * .06) continue; const x = b[0] + 3 + hash(i, 22) * (b[2] - 6) + dx, y = b[1] + 6 + hash(i, 23) * (b[3] - 10); const on = .5 + .5 * Math.sin(t * (.15 + hash(i, 24) * .5) + i * 7); if (on < .35) continue; c.globalAlpha = (on - .35) * 1.4; c.fillStyle = hash(i, 25) < .7 ? '#ffd790' : '#bfe4ff'; c.fillRect(x, y, Math.max(1.5, w / 600), Math.max(2, h / 300)); }
    c.globalAlpha = 1;
    reflect(c, near, hz, w, h, t, .32);
    const sx = w * .7 + dx, top = hz - h * .5;
    if ((t % 1.4) < .7) { const g = c.createRadialGradient(sx, top, 0, sx, top, 14); g.addColorStop(0, 'rgba(255,60,60,1)'); g.addColorStop(1, 'rgba(255,60,60,0)'); c.fillStyle = g; c.fillRect(sx - 14, top - 14, 28, 28); }
    c.restore();
    const hgl = c.createLinearGradient(0, hz - h * .1, 0, hz + h * .02); hgl.addColorStop(0, 'rgba(255,120,90,0)'); hgl.addColorStop(1, 'rgba(255,140,100,.16)'); c.fillStyle = hgl; c.fillRect(0, hz - h * .1, w, h * .12);
    // a plane crossing about every forty seconds, lights blinking
    const pk = (t % 42) / 30; if (pk < 1) {
      const px = lerp(-w * .1, w * 1.1, pk), py = h * (.24 - pk * .05), sc = Math.max(.6, w / 1400);
      c.save(); c.translate(px, py); c.scale(sc, sc); c.fillStyle = 'rgba(8,8,16,.9)'; c.fillRect(-18, -1.5, 36, 3); c.beginPath(); c.moveTo(-2, 0); c.lineTo(-9, -9); c.lineTo(-5, -9); c.lineTo(5, 0); c.lineTo(-5, 9); c.lineTo(-9, 9); c.closePath(); c.fill(); c.fillRect(-18, -6, 3, 6); c.restore();
      const bl = (t * 1.3 % 1) < .14; const dot = (x, y, col, r) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
      if (bl) { dot(px - 2 * sc, py - 9 * sc, 'rgba(255,60,60,1)', 6); dot(px - 2 * sc, py + 9 * sc, 'rgba(60,255,120,1)', 6); }
      if ((t * .8 % 1) < .06) dot(px + 18 * sc, py, 'rgba(255,255,255,1)', 9);
    }
  },
  bangalore(c, w, h, t) {
    sky(c, w, h, [[0, '#5f78a8'], [.45, '#c99aa0'], [.68, '#f2c79a'], [.7, '#6f7a80'], [1, '#3d474c']]);
    const sun = c.createRadialGradient(w * .62, h * .66, 0, w * .62, h * .66, h * .35); sun.addColorStop(0, 'rgba(255,230,180,.95)'); sun.addColorStop(.1, 'rgba(255,210,150,.6)'); sun.addColorStop(1, 'rgba(255,200,150,0)'); c.fillStyle = sun; c.fillRect(0, 0, w, h);
    const hz = h * .7, far = skyline(w, h, 21, hz, .06, .26, '#6d6f8a', null, 0);
    c.drawImage(far, 0, 0);
    c.fillStyle = 'rgba(70,60,50,.28)'; c.fillRect(0, hz - h * .07, w, h * .07);
    reflect(c, far, hz, w, h, t, .3);
    for (let i = 0; i < 14; i++) { const x = (hash(i, 9) * w + t * 6 * (hash(i, 8) + .2)) % (w + 40) - 20, y = hz + 10 + hash(i, 7) * (h - hz - 20); c.fillStyle = 'rgba(40,35,30,.55)'; c.fillRect(x, y + Math.sin(t + i) * 1.5, 6 + hash(i, 6) * 18, 3); }
    c.fillStyle = '#23262b'; c.beginPath(); c.moveTo(0, h * .78); c.lineTo(w * .55, h * .82); c.lineTo(w * .55, h); c.lineTo(0, h); c.fill();
    c.fillStyle = '#2f6fb2'; c.beginPath(); c.moveTo(w * .05, h * .8); c.lineTo(w * .14, h * .7); c.lineTo(w * .24, h * .81); c.fill();
    c.fillStyle = '#2a5f99'; c.beginPath(); c.moveTo(w * .2, h * .81); c.lineTo(w * .3, h * .73); c.lineTo(w * .38, h * .815); c.fill();
    c.fillStyle = '#3a3d44'; c.fillRect(w * .42, h * .7, w * .07, h * .12);
    sil(c, w * .44, h * .825, h * .2, '#15171b', { sit: true });
    sil(c, w * .5, h * .83, h * .22, '#111316');
    for (let i = 0; i < 5; i++) { const bx = (w * .2 + t * 25 + i * 40) % w, by = h * .25 + Math.sin(t + i) * 10 + i * 8; c.strokeStyle = 'rgba(30,30,40,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx - 5, by - 3); c.lineTo(bx, by); c.lineTo(bx + 5, by - 3); c.stroke(); }
  },
  plane(c, w, h, t) {
    windowFrame(c, w, h, (x, y, ww, hh) => {
      sky(c, w, h, [[0, '#04060f'], [.6, '#0d1838'], [1, '#162447']]);
      stars(c, w, h, 90, t, .7);
      c.fillStyle = '#e8eef8'; c.beginPath(); c.arc(x + ww * .75, y + hh * .2, ww * .06, 0, TAU); c.fill();
      for (let i = 0; i < 6; i++) { const cx2 = ((hash(i, 2) * 1.5 - t * .03 * (1 + i * .2)) % 1.5 + 1.5) % 1.5, cy = .55 + hash(i, 3) * .35; c.fillStyle = 'rgba(140,160,200,.12)'; c.beginPath(); c.ellipse(x + cx2 * ww, y + cy * hh, ww * .3, hh * .05, 0, 0, TAU); c.fill(); }
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,220,150,.7)'; c.fillRect(x + ((hash(i, 5) - t * .01) % 1 + 1) % 1 * ww, y + hh * (.85 + hash(i, 6) * .1), 2, 2); }
      c.fillStyle = '#3a404d'; c.beginPath(); c.moveTo(x + ww * .25, y + hh); c.lineTo(x + ww * 1.1, y + hh * .72); c.lineTo(x + ww * 1.1, y + hh * .8); c.lineTo(x + ww * .45, y + hh); c.fill();
      if ((t % 1.3) < .12) { const g = c.createRadialGradient(x + ww * 1.02, y + hh * .75, 0, x + ww * 1.02, y + hh * .75, 18); g.addColorStop(0, 'rgba(255,60,60,1)'); g.addColorStop(1, 'rgba(255,60,60,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    });
  },
  creek(c, w, h, t) {
    sky(c, w, h, [[0, '#070a18'], [.45, '#1a1638'], [.5, '#0c0a16'], [1, '#05060c']]);
    stars(c, w, h, 60, t, .4);
    const hz = h * .5, near = skyline(w, h, 31, hz, .03, .14, '#0f0c1c', ['#ffcf7a', '#ff9fc7', '#7fe8ff', '#ffd36a'], 0);
    c.drawImage(near, 0, 0);
    for (let i = 0; i < 40; i++) { const x = hash(i, 4) * w, col = ['#ffcf7a', '#ff7aa8', '#7fe8ff', '#ffb35c'][i % 4]; c.fillStyle = col; for (let y = hz + 4; y < h; y += 6) { c.globalAlpha = .55 * (1 - (y - hz) / (h - hz)) * (.6 + .4 * Math.sin(t * 3 + y * .2 + i)); c.fillRect(x + Math.sin(t * 2 + y * .12 + i) * 4, y, 3 + hash(i, 5) * 4, 2); } }
    c.globalAlpha = 1;
    const bx = w * .5, by = h * .78 + Math.sin(t * 1.3) * 3;
    c.fillStyle = '#6a4a30'; c.beginPath(); c.moveTo(bx - w * .2, by); c.quadraticCurveTo(bx, by + h * .06, bx + w * .22, by - h * .01); c.lineTo(bx + w * .2, by - h * .03); c.lineTo(bx - w * .19, by - h * .03); c.fill();
    c.fillStyle = '#4a3020'; c.fillRect(bx - w * .19, by - h * .035, w * .39, h * .012);
    c.fillStyle = '#9c3b2a'; c.beginPath(); c.moveTo(bx - w * .15, by - h * .15); c.lineTo(bx + w * .13, by - h * .15); c.lineTo(bx + w * .15, by - h * .13); c.lineTo(bx - w * .17, by - h * .13); c.fill();
    c.fillStyle = '#2a1d14'; c.fillRect(bx - w * .13, by - h * .13, 3, h * .1); c.fillRect(bx + w * .11, by - h * .13, 3, h * .1);
    sil(c, bx - w * .06, by - h * .03, h * .17, '#1d1622', { sit: true });
    sil(c, bx + w * .05, by - h * .03, h * .17, '#1d1622', { sit: true, scarf: true, flip: true });
    const lg = c.createRadialGradient(bx + w * .12, by - h * .1, 0, bx + w * .12, by - h * .1, 60); lg.addColorStop(0, 'rgba(255,220,160,.9)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = lg; c.fillRect(bx, by - h * .2, w * .25, h * .2);
  },
  camp(c, w, h, t) {
    sky(c, w, h, [[0, '#03040b'], [.6, '#0e1230'], [1, '#1a1730']]);
    c.save(); c.translate(w * .5, h * .3); c.rotate(-.5); const mw = c.createLinearGradient(0, -h * .12, 0, h * .12); mw.addColorStop(0, 'rgba(160,170,255,0)'); mw.addColorStop(.5, 'rgba(180,180,255,.12)'); mw.addColorStop(1, 'rgba(160,170,255,0)'); c.fillStyle = mw; c.fillRect(-w, -h * .12, w * 2, h * .24); c.restore();
    stars(c, w, h, 260, t, .75);
    const layers = [['#231d3a', .62, .04], ['#191429', .7, .05], ['#0f0c19', .8, .06]];
    layers.forEach(([col, y0, a], i) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 10) c.lineTo(x, h * y0 + Math.sin(x * .004 + i * 2) * h * a + Math.sin(x * .011 + i) * h * a * .4); c.lineTo(w, h); c.fill(); });
    const fx = w * .5, fy = h * .86, fl = 1 + Math.sin(t * 13) * .08 + Math.sin(t * 7) * .06;
    const fg = c.createRadialGradient(fx, fy, 0, fx, fy, h * .45 * fl); fg.addColorStop(0, 'rgba(255,170,80,.55)'); fg.addColorStop(.3, 'rgba(255,120,40,.18)'); fg.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = fg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#100c12'; c.beginPath(); c.moveTo(w * .1, fy + 10); c.lineTo(w * .14, fy - h * .06); c.lineTo(w * .23, fy - h * .07); c.lineTo(w * .26, fy - h * .03); c.lineTo(w * .32, fy - h * .03); c.lineTo(w * .33, fy + 10); c.fill();
    const fh = h * .07;
    c.fillStyle = '#2a1a12'; c.fillRect(fx - fh * .7, fy - 3, fh * 1.4, 6);
    for (let i = 0; i < 4; i++) { c.fillStyle = ['rgba(255,90,30,.85)', 'rgba(255,140,40,.9)', 'rgba(255,190,80,.95)', 'rgba(255,240,170,1)'][i]; const ww = fh * (.55 - i * .1); c.beginPath(); c.moveTo(fx - ww, fy); c.quadraticCurveTo(fx + Math.sin(t * 9 + i) * fh * .2, fy - fh * (1.25 - i * .22) * fl, fx + ww, fy); c.fill(); }
    for (let i = 0; i < 6; i++) { const k = (t * .6 + i / 6) % 1; c.fillStyle = `rgba(255,180,90,${1 - k})`; c.fillRect(fx + Math.sin(i * 7 + t) * fh * .5 * k, fy - fh - k * h * .2, 2, 2); }
    sil(c, fx - w * .1, fy + 4, h * .3, '#0c0a0f', { sit: true });
    sil(c, fx + w * .1, fy + 4, h * .3, '#0c0a0f', { sit: true, scarf: true, flip: true });
    c.fillStyle = 'rgba(160,220,255,.95)'; c.fillRect(fx - w * .1 + h * .07, fy - h * .14, 4, 7);
  },
  dawn(c, w, h, t) {
    const S = Math.min(w, h * 1.6), ox = (w - S) / 2, X = f => ox + S * f, sh = Math.min(h, S * .75);
    sky(c, w, h, [[0, '#2b3a66'], [.45, '#c97a6a'], [.62, '#f6b26b'], [.63, '#4a4c55'], [1, '#2a2c33']]);
    const sg = c.createRadialGradient(X(.3), h * .6, 0, X(.3), h * .6, h * .3); sg.addColorStop(0, 'rgba(255,240,200,1)'); sg.addColorStop(.15, 'rgba(255,200,130,.7)'); sg.addColorStop(1, 'rgba(255,180,120,0)'); c.fillStyle = sg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3a3c45'; c.fillRect(0, h * .63, w, h * .04);
    // a plane on the runway, then rolling, then up into the light (still under reduced motion: it's already up)
    const pk = RM ? 1 : Math.min(1, Math.max(0, (t - 1.5) / 16)), pe = pk * pk, px = X(.62 + pe * .7), py = h * (.6 - Math.max(0, pe - .35) * .5), ps = S * (1 - pk * .35);
    c.save(); c.translate(px, py); c.rotate(-Math.max(0, pe - .35) * .5); c.fillStyle = '#20222a';
    const ph = ps * .075;   // its heights go with its length, so a phone's tall screen doesn't stretch it
    c.beginPath(); c.moveTo(-ps * .25, 0); c.lineTo(ps * .2, 0); c.lineTo(ps * .25, -ph * .3); c.lineTo(-ps * .2, -ph * .3); c.fill();
    c.beginPath(); c.moveTo(ps * .15, -ph * .3); c.lineTo(ps * .2, -ph * 1.5); c.lineTo(ps * .24, -ph * 1.5); c.lineTo(ps * .23, -ph * .3); c.fill(); c.restore();
    c.fillStyle = '#121318'; for (let i = 0; i <= 6; i++) c.fillRect(X(i / 6) - 6, 0, 12, h * .72); c.fillRect(0, h * .7, w, h * .3); c.fillRect(0, 0, w, h * .06);
    const rg = c.createLinearGradient(0, h * .72, 0, h); rg.addColorStop(0, 'rgba(246,178,107,.25)'); rg.addColorStop(1, 'rgba(246,178,107,0)'); c.fillStyle = rg; c.fillRect(0, h * .72, w, h * .28);
    // Leo, with his bag, and Noor. Once she's said it he walks off to the gate and she stays at the glass
    const lk = G.cardK ? Math.min(1, (t - (G.cardKT || t)) / (RM ? .01 : 3.2)) : 0;
    sil(c, X(.44 + lk * .4), h * .92, sh * .4 * (1 - lk * .25), '#08080b', { bag: true });
    sil(c, X(.55), h * .92, sh * .37, '#08080b', { scarf: true });
  },
  flat(c, w, h, t) {
    sky(c, w, h, [[0, '#3a2418'], [.7, '#5a3420'], [1, '#2a1810']]);
    const wx = w * .62, wy = h * .14, ww = w * .3, wh = h * .42;
    c.fillStyle = '#0a0c18'; c.fillRect(wx, wy, ww, wh);
    const sk = skyline(Math.round(ww), Math.round(wh), 41, wh, .2, .8, '#141628', ['#ffcf7a', '#9fd8ff'], 0); c.drawImage(sk, wx, wy);
    c.strokeStyle = '#2a1a10'; c.lineWidth = 8; c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
    const lg = c.createRadialGradient(w * .3, h * .35, 0, w * .3, h * .35, h * .7); lg.addColorStop(0, 'rgba(255,190,110,.55)'); lg.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = lg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d8a050'; c.beginPath(); c.moveTo(w * .27, h * .2); c.lineTo(w * .33, h * .2); c.lineTo(w * .35, h * .28); c.lineTo(w * .25, h * .28); c.fill();
    c.fillStyle = '#2a1a12'; c.fillRect(w * .12, h * .78, w * .5, h * .04); c.fillRect(w * .15, h * .82, w * .02, h * .18); c.fillRect(w * .57, h * .82, w * .02, h * .18);
    for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,220,170,.75)'; c.fillRect(w * (.26 + i * .07), h * .745, w * .014, h * .035); c.fillStyle = 'rgba(190,90,30,.9)'; c.fillRect(w * (.26 + i * .07), h * .76, w * .014, h * .02); }
    const steam = (x) => { c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 20; k++) { const yy = h * .74 - k * 4; const xx = x + Math.sin(t * 2 + k * .4) * 4; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); };
    steam(w * .267); steam(w * .337);
    sil(c, w * .2, h * .9, h * .42, '#1a100c', { sit: true, scarf: true });
    sil(c, w * .52, h * .9, h * .42, '#1a100c', { sit: true, scarf: true, flip: true });
    sil(c, w * .76, h * .98, h * .6, '#120a08');
  },
  home(c, w, h, t) {
    const S = Math.min(w, h * 1.6), ox = (w - S) / 2, X = f => ox + S * f, sh = Math.min(h, S * .75);
    sky(c, w, h, [[0, '#101624'], [.6, '#1c2438'], [1, '#2a2a30']]);
    for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(160,190,230,.08)'; c.fillRect(X(i / 6) - 6, 0, 12, h * .8); }
    for (let i = 0; i < 160; i++) { const x = (hash(i, 3) * w + t * 30 * (hash(i, 4) + .5)) % w, y = (hash(i, 5) * h + t * 240 * (hash(i, 6) + .6)) % (h * .8); c.strokeStyle = 'rgba(190,210,240,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y + 12); c.stroke(); }
    c.fillStyle = '#0c0e14'; c.fillRect(0, h * .8, w, h * .2);
    c.fillStyle = '#ffcf6a'; c.font = `700 ${Math.round(Math.min(h * .035, S * .05))}px Barlow, sans-serif`; c.textAlign = 'center'; c.fillText('ARRIVALS', w * .5, h * .22);
    const lg = c.createRadialGradient(w * .5, h * .1, 0, w * .5, h * .1, h * .8); lg.addColorStop(0, 'rgba(255,220,170,.35)'); lg.addColorStop(1, 'rgba(255,220,170,0)'); c.fillStyle = lg; c.fillRect(0, 0, w, h);
    // Frank waits by the rail; Leo comes through from the left with his bag and stops an arm's length off
    const e = RM ? 1 : Math.min(1, t / 2.6), ek = 1 - Math.pow(1 - e, 3);
    c.fillStyle = '#14161d'; c.fillRect(X(.12), h * .74, S * .76, h * .012);
    sil(c, X(.62), h * .93, sh * .5, '#06070a');
    sil(c, X(.18 + ek * .3), h * .93, sh * .48, '#06070a', { bag: true });
    // the passport, held out between them once Frank asks
    if (G.cardK) { const px = X(.55), py = h * .93 - sh * .3, s2 = sh * .035; c.fillStyle = '#123a5c'; c.fillRect(px - s2 * .7, py - s2, s2 * 1.4, s2 * 2); c.fillStyle = '#d4b26a'; c.fillRect(px - s2 * .25, py - s2 * .35, s2 * .5, s2 * .5); }
  },
  // the last image: Leo's desk at night, his passport open under the lamp, and the Dubai stamp thinning to nothing
  stamp(c, w, h, t) {
    sky(c, w, h, [[0, '#07080d'], [1, '#121319']]);
    const S = Math.min(w, h * 1.6), ox = (w - S) / 2, zk = RM ? 1 : 1 + Math.min(1, t / 9) * .06;
    c.save(); c.translate(w * .42, h * .62); c.scale(zk, zk); c.translate(-w * .42, -h * .62);
    const wx = ox + S * .62, wy = h * .06, ww = S * .3, wh = h * .34;
    c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); sky(c, w, h, [[0, '#0a1024'], [1, '#1c1a30']]); stars(c, w, h, 30, t, .25);
    c.drawImage(skyline(Math.round(ww), Math.round(wh), 23, wh * .9, wh * .1, wh * .5, '#0b0c14', ['rgba(255,205,140,.6)', 'rgba(190,210,255,.4)']), wx, wy); c.restore();
    c.strokeStyle = '#1e2029'; c.lineWidth = Math.max(5, w * .008); c.strokeRect(wx, wy, ww, wh);
    c.fillStyle = '#2a1e16'; c.fillRect(0, h * .5, w, h * .5);
    const lg = c.createRadialGradient(w * .42, h * .66, 0, w * .42, h * .66, h * .55); lg.addColorStop(0, 'rgba(255,214,150,.5)'); lg.addColorStop(1, 'rgba(255,190,120,0)'); c.fillStyle = lg; c.fillRect(0, h * .3, w, h * .7);
    // the open passport: photo page on the left, stamps on the right
    const pw = Math.min(S * .72, h * .9), ph2 = pw * .36, px = w * .46 - pw / 2, py = h * .56;
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(px + 6, py + 8, pw, ph2);
    c.fillStyle = '#e9e0cc'; c.fillRect(px, py, pw / 2 - 1, ph2); c.fillStyle = '#efe7d4'; c.fillRect(px + pw / 2 + 1, py, pw / 2 - 1, ph2);
    c.fillStyle = 'rgba(120,100,70,.35)'; c.fillRect(px + pw / 2 - 1, py, 2, ph2);
    c.fillStyle = '#b8b0a0'; c.fillRect(px + pw * .05, py + ph2 * .14, pw * .13, ph2 * .56); sil(c, px + pw * .115, py + ph2 * .7, ph2 * .5, '#6a6258');
    c.fillStyle = 'rgba(90,80,70,.55)'; for (let i = 0; i < 5; i++) c.fillRect(px + pw * .22, py + ph2 * (.18 + i * .12), pw * (.2 - (i % 2) * .06), 2);
    const stampAt = (x, y, r, col, a, txt, rot) => { c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, r * .78, 0, TAU); c.stroke(); c.font = `700 ${Math.round(r * .34)}px Barlow, sans-serif`; c.textAlign = 'center'; c.fillText(txt, 0, r * .12); c.restore(); };
    stampAt(px + pw * .66, py + ph2 * .36, ph2 * .2, '#2b4f8a', .8, 'BLR', -.2);
    // Dubai's stamp holds for a few seconds, flickers once, and thins away; reduced motion fades it plainly
    const k = RM ? Math.min(1, Math.max(0, (t - 1.2) / 1.6)) : Math.min(1, Math.max(0, (t - 2.4) / 2.6)), fl = !RM && t > 2 && t < 2.4 ? .35 : 1;
    stampAt(px + pw * .84, py + ph2 * .62, ph2 * .22, '#7a2a6a', .85 * (1 - k) * fl, 'DXB', .25);
    sil(c, ox + S * .93, h * 1.04, Math.min(h, S * .75) * .5, '#06060a');
    c.restore();
  },
  // after the credits: Leo at his window in Bangalore, late, the city's lights below, his phone lit in his hand
  alone(c, w, h, t) {
    sky(c, w, h, [[0, '#07080d'], [1, '#101219']]);
    const wx = w * .18, wy = h * .1, ww = w * .64, wh = h * .62;
    c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
    sky(c, w, h, [[0, '#0a1024'], [.5, '#1a1c38'], [.72, '#3a2a40'], [1, '#0c0c14']]);
    stars(c, w, h, 60, t, .3);
    c.drawImage(skyline(Math.round(ww), Math.round(wh), 19, wh * .86, wh * .1, wh * .42, '#0b0c14', ['rgba(255,205,140,.7)', 'rgba(190,210,255,.5)']), wx, wy);
    c.restore();
    c.strokeStyle = '#1e2029'; c.lineWidth = Math.max(6, w * .01); c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
    c.fillStyle = '#08090d'; c.fillRect(0, wy + wh, w, h); c.fillStyle = '#14151b'; c.fillRect(wx - w * .02, wy + wh, ww + w * .04, h * .025);
    sil(c, w * .5, h * 1.02, h * .62, '#030306');
    const pg = c.createRadialGradient(w * .535, h * .6, 0, w * .535, h * .6, h * .16); pg.addColorStop(0, 'rgba(170,200,255,.38)'); pg.addColorStop(1, 'rgba(170,200,255,0)'); c.fillStyle = pg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#b9ccff'; c.fillRect(w * .528, h * .585, w * .014, h * .03);
  }
};
function drawCard(kind, t) {
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  CARDS[kind](ctx, V.W, V.H, t);
  ctx.drawImage(VIG, 0, 0, V.W, V.H);
}

/* ---------- chapter helpers ---------- */
function M(x, y) { return { x: x * T, y: y * T }; }
function nearP(o, r) { const f = focusObj(); return dist(f.x, f.y, o.x, o.y) < r; }
function side(fn) { fn().catch(() => {}); }
function spawnKind(def, look, alert) { const g = makeGuard(def, 100 + G.guards.length, look); if (alert) { g.last = { x: P.x, y: P.y }; guardAlert(g, 'relay'); } G.guards.push(g); return g; }
function tileNear(L, x, y) { const w = walkNear(L, Math.round(x / T), Math.round(y / T)); return [w.tx, w.ty]; }
const allDown = gs => gs.every(g => g.state === 'down');
function inRect(x0, y0, x1, y1) { return P.x > x0 * T && P.x < (x1 + 1) * T && P.y > y0 * T && P.y < (y1 + 1) * T; }

async function prologue() {
  AU.mood = 1;
  await card('bangalore', async () => {
    caption('Bangalore', 'The night before the flight');
    await wait(1.2);
    await say('frank', 'The loan was never small. I knew that when I signed.');
    await say('leo', 'How much?');
    await say('frank', 'Enough that they want it paid in dirhams.');
    await say('frank', "There's a man in Dubai. Kesar. He says you can work it off.");
    await say('leo', "And if I don't go?");
    await say('frank', '…');
    await beat(1.2);
    await say('frank', "Take a jacket. It's cold on planes.");
  });
  await card('plane', async () => {
    caption('Somewhere over the Arabian Sea', '23:05');
    await wait(1.5);
    await say('leo', 'It looks calm from up here.');
  });
}

async function ch1(cp) {
  const L = setLevel(buildCity()); TRAF.want = 16; AU.mood = 1;
  addParked(L); refHear(walkNear(L, 70, 46), 'My uncle checks prices on AgriBridge now.');
  const van = addCar('van', 73 * T, 46.8 * T, Math.PI, { parked: true, enter: true });
  const suv = addCar('suv', 79 * T, 46.6 * T, Math.PI, { parked: true, col: '#f2f2f2' });
  setupPosts(L);
  G.allowExit = true;
  if (cp <= 0) {
    AU.mood = 0;   // the airport road: just the city, until the van
    await chapterCard(1, 'Arrivals', 'Dubai International · 23:40');
    placePlayer(86 * T, 47 * T, Math.PI);
    const kes = addNPC('kesar', 80.6 * T, 47.1 * T, 0), imr = addNPC('imran', 78.9 * T, 47.7 * T, 0);
    await scene(async () => {
      await camTo(82 * T, 47 * T, 380, 0);
      caption('Dubai', 'One month to pay');
      await walkTo(P, 82 * T, 47.1 * T, 80); faceTo(P, kes); faceTo(kes, P);
      await say('kesar', "Leo. You have your father's walk.");
      await say('kesar', 'Passport.');
      AU.sfx('pick');
      await say('leo', "I'll need that back.");
      await say('kesar', 'When the book says zero.');
      await say('kesar', "Imran will show you the van. Two parcels tonight. Don't open them. Don't speed.");
      await say('kesar', "There's something in the glovebox. Don't use it.");
      await say('leo', "Then why is it there?");
      await say('kesar', "So you don't have to call me.");
      kes.goal = { x: 79 * T, y: 46.2 * T, spd: 80 }; imr.goal = { x: 80 * T, y: 46.4 * T, spd: 80 };
      await camTo(80 * T, 47 * T, 480, 1.4);
    });
    removeNPC(kes); removeNPC(imr);
    suv.parked = false; suv.ai = { type: 'leave', x: 56 * T, y: 44.5 * T };
    checkpoint(1); AU.mood = 1;
  } else { suv.x = -9999; }
  if (cp <= 1) {
    if (cp === 1) placePlayer(82 * T, 47.1 * T, Math.PI);
    setObj('Get in the van', van);
    toast(hint('<kbd>WASD</kbd> walk · <kbd>Shift</kbd> run · <kbd>E</kbd> get in', 'Drag on the left to walk. Tap <b>Action</b> by the van.'), 7);
    await until(() => P.car === van);
    giveGun(24); toast('The glovebox: a pistol and two spare magazines.', 4);
    checkpoint(2);
  }
  if (G.cp >= 2) giveGun(24);
  const start = Math.max(0, G.cp - 2);
  const ND = L.drops.length;
  for (let i = start; i < ND; i++) {
    if (P.car !== van) {
      const prev = i === 0 ? { x: 73 * T, y: 46.8 * T, a: Math.PI } : { x: L.drops[i - 1].x, y: L.drops[i - 1].y, a: L.drops[i - 1].a || 0 };
      van.x = prev.x; van.y = prev.y; van.a = prev.a; enterCar(van);
    }
    const d = L.drops[i];
    setObj(`Deliver parcel ${i + 1} of ${ND} · ${d.name}`, { x: d.x, y: d.y, r: 70 });
    if (i === 0) { toast(hint('<kbd>W</kbd><kbd>S</kbd> drive · <kbd>A</kbd><kbd>D</kbd> steer · <kbd>Space</kbd> handbrake · <kbd>V</kbd> camera', 'Stick up and down for speed, left and right to steer. <b>View</b> swaps the camera.'), 7); setTimeout(() => G.ch === 1 && bark('leo', "Police posts are blue on the map. These parcels aren't the kind they wave through.", 6), 8000); }
    await until(() => !G.pursuit && P.car && dist(P.car.x, P.car.y, d.x, d.y) < 85 && P.car.sp < 45);
    const rec = addNPC(d.who, d.px, d.py, 0);
    await scene(async () => {
      await camTo(d.x, d.y, 420, .8);
      await walkTo(rec, lerp(d.px, d.x, .55), lerp(d.py, d.y, .55), 70); P.carry = true;
      if (d.who === 'shop') { await say('shop', "You're new."); await say('leo', 'First night.'); await say('shop', "Tell Kesar it's the last one."); await say('leo', "He said you'd say that."); }
      if (d.who === 'cafe') { await say('cafe', 'Is it the same every week?'); await say('leo', "It's my first week."); await say('cafe', "It's the same every week."); }
    });
    P.carry = false; removeNPC(rec); AU.sfx('cash'); debtTo(G.debt - 500); toast('Parcel delivered · <b>−AED 500</b>');
    d.a = P.car.a;
    checkpoint(3 + i);
    // a dark SUV pulls out from the kerb behind the first drop and heads the way Leo is going
    if (i === 0) { const tail = addCar('suv', d.x - Math.cos(d.a) * 160, d.y - Math.sin(d.a) * 160, d.a, { col: '#2a2b31' }); const nx = L.drops[1]; tail.ai = { type: 'leave', x: nx.x, y: nx.y }; setTimeout(() => G.ch === 1 && bark('leo', 'That car was outside the airport.', 5), 2500); }
  }
  // the third drop was watched: someone else wants what's in the parcels
  if (start >= ND) { const d = L.drops[ND - 1]; van.x = d.x; van.y = d.y; van.a = d.a || 0; enterCar(van); }
  {
    const d = L.drops[ND - 1], ax = van.x + Math.cos(van.a) * 150, ay = van.y + Math.sin(van.a) * 150;
    const amb = addCar('suv', ax, ay, van.a + Math.PI, { parked: true, col: '#2a2b31' });
    await scene(async () => {
      await camTo(lerp(van.x, ax, .5), lerp(van.y, ay, .5), 520, .7);
      await say('cafe', "That car's been outside since before you parked.");
      await say('leo', 'Whose is it?');
      await say('cafe', 'Not his. Go.');
    });
    const men = [[1, -1, 'runner'], [1, 1, null], [.6, 0, 'heavy'], [1.4, 0, null]].map(([f, sd, kind]) => {
      const x = lerp(van.x, ax, f) - Math.sin(van.a) * sd * 46, y = lerp(van.y, ay, f) + Math.cos(van.a) * sd * 46;
      const g = spawnKind({ route: [tileNear(L, x, y)], kind }, 'man', true); g.temp = true; g.delay = .4 + Math.random() * .6; return g;
    });
    AU.score('cue-hunt');   // a fight with strangers over the parcels: urgent
    setObj('They want the van. Take them down or drive away');
    toast("These aren't Kesar's men. Fight from cover, or put your foot down.", 5);
    await until(() => allDown(men) || (P.car === van && dist(van.x, van.y, d.x, d.y) > 700));
    void amb;
  }
  G.won = true; setObj('');
  AU.score('');   // then quiet: Kesar's text, and the first message home
  await phone('kesar', [['them', 'The men at the café think my parcels are theirs.'], ['me', 'You could have told me.'], ['them', 'Now you know what you carry.'], ['them', 'Two parcels. AED 1,000 off your father\'s book.'], ['them', 'Interest this week: AED 2,100.'], ['me', "That's more than I made."], ['them', 'Then work faster. Marina tomorrow night.']]);
  debtTo(180600); await playWait(1.4);
  AU.hint();   // the first quiet hint of the theme: the first message home
  await voiceNote(["Dad. I landed. It's hot even at night.", "He took my passport. I didn't say that part on the phone.", "Don't worry. Worry a bit."]);
}

async function ch2(cp) {
  const L = setLevel(buildMarina()); L.fireK = .7; AU.mood = 2; refAt(L, walkNear(L, Math.round(L.marks.noor.x / T) - 3, Math.round(L.marks.noor.y / T) + 2), 'dps');
  spawnGuards(L, 'crew'); P.coins = 3; giveGun(24);
  const noor = addNPC('noor', L.marks.noor.x, L.marks.noor.y, Math.PI);
  [[6, 4], [24, 12.4], [35, 22.4]].forEach(([x, y]) => G.pickups.push({ x: x * T, y: y * T }));
  const owner = L.doors.find(d => d.key === 'card');
  let talked = false;
  addItem({ x: noor.x, y: noor.y, r: 52, label: 'Talk', cond: () => !talked, use: async () => {
    talked = true;
    await scene(async () => {
      faceTo(noor, P); faceTo(P, noor);
      await say('noor', "You're not crew.");
      await say('leo', 'Neither are you, I think.');
      await say('noor', 'I clean. Kesar finds me shifts.');
      await say('noor', 'The captain keeps the cabin card on the bridge. The one in the salon turns every few seconds. I count them.');
      await say('leo', 'Why tell me?');
      await say('noor', 'Because you walk like someone who owes him.');
    });
  } });
  const hasCard = () => G.flags.card;
  addItem({ x: L.marks.card.x, y: L.marks.card.y - 10, r: 46, label: 'Take the key card', hold: .8, mark: true, cond: () => !hasCard(), use: () => { G.flags.card = true; owner.locked = false; AU.sfx('pick'); toast('Cabin key card'); setObj("Take the phone from the owner's cabin", L.marks.phone); } });
  addItem({ x: L.marks.phone.x, y: L.marks.phone.y, r: 46, label: 'Take the phone', hold: 1.4, mark: true, cond: () => hasCard() && !G.flags.phone, use: () => { G.flags.phone = true; AU.sfx('pick'); } });
  // if anyone raises the alarm, the crew radio the marina and more come up the gangway
  side(async () => {
    await until(() => G.spotted > 0 && !G.scene);
    await wait(9); if (G.won) return;
    toast('The crew radioed the marina. More are coming up the gangway.', 4.5); AU.sfx('alert');
    const g0 = L.marks.gang;
    [['heavy', 0], ['runner', 30], [null, -30]].forEach(([kind, o]) => { const g = spawnKind({ route: [tileNear(L, g0.x + o, g0.y)], kind }, 'crew', false); g.last = { x: P.x, y: P.y }; g.state = 'search'; g.searchT = 25; g.sus = .5; });
  });
  if (cp <= 0) {
    await chapterCard(2, 'The Serenade', 'Dubai Marina · 02:10');
    placePlayer(L.marks.start.x, L.marks.start.y, 0);
    await phone('kesar', [['them', "A yacht called the Serenade. The owner's phone is in his cabin."], ['them', 'He stopped paying. He thinks a boat is a country.'], ['me', 'And if someone sees me?'], ['them', "Then you're a burglar. Not my employee."]]);
    checkpoint(1);
  }
  if (G.cp <= 1) {
    if (cp === 1) placePlayer(L.marks.start.x, L.marks.start.y, 0);
    setObj('Get aboard the Serenade', L.marks.gang);
    toast(hint('Mouse to look · <kbd>WASD</kbd> move · <kbd>C</kbd> crouch · click to fire · <kbd>R</kbd> reload', 'Left side moves, right side looks. <b>Crouch</b> to stay quiet, <b>Fire</b> to shoot.'), 8);
    setTimeout(() => G.ch === 2 && toast(hint('Quiet way: crouch up behind a guard and press <kbd>E</kbd>. Loud way: shoot, and everyone hears it. <kbd>Q</kbd> throws a coin.', 'Quiet way: crouch up behind a guard and tap <b>Action</b>. Loud way: <b>Fire</b>, and everyone hears it.'), 9), 9000);
    await until(() => nearP(L.marks.gang, 46));
    checkpoint(2);
  }
  if (G.cp <= 2) {
    if (cp === 2) placePlayer(L.marks.gang.x, L.marks.gang.y, 0);
    setObj('Find the cabin key card on the bridge', L.marks.card);
    await until(() => G.flags.phone);
    checkpoint(3);
  }
  if (cp === 3) { G.flags.card = G.flags.phone = true; owner.locked = false; placePlayer(L.marks.phone.x, L.marks.phone.y, 0); }
  setObj('Get off the boat', L.marks.exit);
  // the owner's tender comes back while Leo is still aboard: two of its crew walk the gangway deck
  if (!G.spotted) {
    AU.sfx('alert'); toast("A tender's lights on the water. The owner is back early, and his crew are coming up the gangway.", 5);
    const g0 = L.marks.gang; for (const o of [0, 40]) { const g = spawnKind({ route: [tileNear(L, g0.x + o, g0.y), tileNear(L, g0.x + o, g0.y - 120)] }, 'crew', false); g.temp = true; }
  } else toast('You have the phone. Get back to the promenade.');
  await until(() => nearP(L.marks.exit, 60));
  G.won = true; setObj('');
  noor.x = L.marks.noorOut.x + 120; noor.y = L.marks.noorOut.y; AU.score('');   // the ledger: no music, just the marina
  await scene(async () => {
    await camTo(P.x + 40, P.y, 360, .6);
    await walkTo(noor, P.x + 46, P.y + 6, 90); faceTo(noor, P); faceTo(P, noor);
    await say('noor', 'You looked at it.');
    await say('leo', "It's a ledger. My dad's name is in it.");
    await say('noor', 'Mine too. Scroll down.');
    await say('leo', 'Everyone in here pays more every week than they owe.');
    await say('noor', "That's the point. A debt you can finish is just a loan.");
  });
  toast('You copied the ledger to your phone.');
  await phone('kesar', [['them', "Spice souk. Four o'clock. Imran will take the phone."], ['sys', 'Job −AED 5,000 · Interest +AED 5,400']]);
  debtTo(181000); await playWait(1.4);
  AU.hint();   // and the second: his father's name in the ledger
  await voiceNote(["Your name's in a book here, Dad. Page forty.", 'In pencil. They could rub it out whenever they liked.', "They don't like."]);
}

async function ch3(cp) {
  const L = setLevel(buildSouk()); L.fireK = .75; AU.mood = 0; giveGun(30); scatterProps(L, 3, 'crate'); refAt(L, walkNear(L, Math.round(L.marks.start.x / T) + 3, Math.round(L.marks.start.y / T) - 2), 'mandalink');
  let imran = null;
  if (cp <= 0) {
    await chapterCard(3, 'Deira', 'Spice Souk · 03:55');
    placePlayer(L.marks.start.x, L.marks.start.y, 0);
    imran = addNPC('imran', L.marks.imran.x, L.marks.imran.y, Math.PI);
    await scene(async () => {
      await camTo(3.5 * T, 29 * T, 340, 0);
      faceTo(P, imran);
      await say('imran', 'Kesar says thank you.');
      await wait(.6);
      await say('imran', "It's been unlocked.");
      await say('leo', 'It came that way.');
      await say('imran', "Then you won't mind coming to see him.");
      spawnGuards(L, 'man'); G.guards.forEach((g, i) => { if (i % 2) { g.armed = false; g.knife = true; } });
      AU.sfx('alert'); await camTo(12 * T, 18 * T, 760, 1.2); await wait(.8);
    });
    await phone('noor', [['them', 'Abra dock. North side. I have a boat.'], ['them', "Don't bring friends."]]);
    removeNPC(imran);
    checkpoint(1);
  }
  if (!G.guards.length) { spawnGuards(L, 'man'); G.guards.forEach((g, i) => { if (i % 2) { g.armed = false; g.knife = true; } }); }
  AU.mood = 3;
  if (G.cp <= 1) {
    if (cp === 1) placePlayer(L.marks.start.x, L.marks.start.y, 0);
    const im = makeGuard({ route: [[2, 29], [2, 29]], hp: 220 }, 99, 'imran'); im.flash = true; im.delay = 1.6; im.last = { x: P.x, y: P.y }; G.guards.push(im); guardAlert(im);
    setObj('Get to the abra dock', L.marks.dock);
    toast(hint('<kbd>Shift</kbd> sprint. Break their line of sight, or fight it out from cover.', 'Push the stick all the way to sprint. Break their line of sight, or fight from cover.'), 6);
    await until(() => P.x > 27 * T && P.y < 22 * T);
    checkpoint(2);
  }
  if (cp === 2) { placePlayer(L.marks.cp.x, L.marks.cp.y, -Math.PI / 2); L.alarm = true; }
  setObj('Get to the abra dock', L.marks.dock);
  await until(() => nearP(L.marks.dock, 50));
  G.won = true; setObj('');
  AU.score('');   // after the chase, on the creek: quiet
  await card('creek', async () => {
    caption('Dubai Creek', '04:20');
    await wait(1);
    await say('noor', 'Where do you go when the man with your passport wants to see you?');
    await say('leo', "Somewhere he isn't.");
    await say('noor', "He's everywhere in this city.");
    await say('leo', 'Then we leave the city.');
    await say('noor', 'My cousin has a camp past the last petrol station. And a truck.');
    await say('noor', "But first my grandmother. If Kesar's men can't find you, they'll go and find her.");
  });
  await phone('kesar', [['them', 'Four stallholders sent me their bills for tonight.'], ['them', "They're on your father's page now."], ['sys', 'Damages +AED 2,400']]);
  debtTo(183400); await playWait(1.2);
}

// Chapter 4: the abra puts in at the dhow wharf, and Imran is already there
async function chWharf(cp) {
  // the score, by beat: the creek on the way in (no music), the cargo yard hunted on foot (dread), Imran at the gate
  // (his cue), and after him only the creek again
  const L = setLevel(buildWharf()); AU.mood = 0; AU.score(cp <= 0 ? '' : 'cue-dread'); giveGun(30); P.coins = 3; refAt(L, walkNear(L, Math.round(L.marks.start.x / T) - 2, Math.round(L.marks.start.y / T) + 3), 'paper');
  spawnGuards(L, 'man');
  [[7, 9], [26, 14], [42, 18], [15, 27]].forEach(([x, y]) => G.pickups.push({ x: x * T, y: y * T }));
  G.pickups.push({ x: 33.5 * T, y: 9 * T, type: 'gun', kind: 'shotgun', n: 12 });
  const noor = addNPC('noor', L.marks.start.x + 20, L.marks.start.y - 6, 0);
  if (cp <= 0) {
    await chapterCard(4, 'Dhow Wharf', 'Al Ras · 04:35');
    placePlayer(L.marks.start.x, L.marks.start.y, 0);
    await scene(async () => {
      await camTo(L.marks.start.x + 120, L.marks.start.y, 460, 0);
      faceTo(noor, P); faceTo(P, noor);
      await say('noor', "That boat behind us isn't a water taxi.");
      await say('leo', 'How do you know?');
      await say('noor', "Water taxis don't turn their lights off.");
      await say('noor', "Karama's past the street at the end of the wharf. I'll find us a taxi.");
      await say('leo', "And if they're already here?");
      await say('noor', 'Then be quicker than them.');
      noor.goal = { x: 25.5 * T, y: 33 * T, spd: 120 };
      await camTo(25 * T, 18 * T, 900, 1.4); await wait(.6);
    });
    noor.x = -999;
    checkpoint(1); AU.score('cue-dread');
  } else noor.x = -999;
  if (G.cp <= 1) {
    if (cp === 1) placePlayer(L.marks.start.x, L.marks.start.y, 0);
    setObj('Get through the cargo yard', L.marks.mid);
    toast(hint("Runners close in fast: <kbd>F</kbd> whips whoever's in front of you, quietly. The red line is a rifle: move when you see it.", "Runners close in fast: <b>Whip</b> hits whoever's in front of you, quietly. The red line is a rifle: move when you see it."), 6);
    scatterProps(L, 4, 'crate');
    await until(() => P.y > 18 * T);
    checkpoint(2);
  }
  if (cp === 2) placePlayer(L.marks.mid.x, L.marks.mid.y, Math.PI / 2);
  // Imran holds the gate with a heavy
  const im = spawnKind({ route: [[25, 30]], kind: 'runner', look: 'imran', hp: 340 }, 'imran', false);
  const hv = spawnKind({ route: [[23, 30]], kind: 'heavy' }, 'man', false);
  setObj('Get to the street', L.marks.exit);
  await until(() => P.y > 23.5 * T || im.state === 'alert');
  AU.score('cue-imran');
  if (im.state !== 'down') {
    await scene(async () => {
      await camTo(lerp(P.x, im.x, .5), lerp(P.y, im.y, .5), 520, .6); faceTo(im, P);
      await say('imran', 'He sent me to bring you in. Not to hurt you.');
      await say('imran', "I'll be honest with him about which one I did.");
    });
    im.last = hv.last = { x: P.x, y: P.y }; guardAlert(im); guardAlert(hv);
  }
  setObj('Imran is at the gate', im);
  await until(() => im.state === 'down' || im.hp < 80);
  for (const g of G.guards) g.passive = true;
  if (im.state !== 'down') knockDown(im, 'shot');
  G.won = true; setObj(''); AU.score('');   // Imran on the ground: no music, the creek
  const getaway = addCar('suv', 40 * T, 33.5 * T, Math.PI, { parked: true, col: '#f2f2f2' });
  await scene(async () => {
    await camTo(im.x, im.y, 420, .6);
    await say('imran', 'You shoot like your father drives.');
    await say('leo', "You've met him?");
    await say('imran', "I've collected from him. Twice. He apologised both times.");
    await say(null, 'A white SUV braked in the street. Imran got up slowly, and got in without looking back.');
    im.x = -9999; getaway.parked = false; getaway.ai = { type: 'leave', x: -40 * T, y: 33.5 * T };
    await wait(.8);
  });
}

// Chapter 4: hiding at Noor's family flat, a walk for Nani's medicine, and what Leo hasn't said to his father
async function chKarama(cp) {
  const L = setLevel(buildCity()); TRAF.want = 8; AU.mood = 1; AU.score(''); giveGun(30); P.coins = 2;   // Nani's flat: quiet
  const home = walkNear(L, 31, 50), pharm = walkNear(L, 23, 60);
  L.deco({ t: 'sign', x: pharm.x, y: pharm.y - 26, text: '+ PHARMACY  صيدلية', col: '#5aff8a', size: 15, z: 34 }); L.light(pharm.x, pharm.y, 180, '#5aff8a', .7);
  L.deco({ t: 'sign', x: home.x + 28, y: home.y, text: 'KARAMA  كرامة', col: '#ffcf7a', size: 12, z: 40 });
  const stall = teaStall(L, walkNear(L, 26, 54)); refAt(L, walkNear(L, 21, 61), 'medcon');
  const routes = [[[28, 46], [28, 57]], [[19, 57], [28, 57]], [[19, 60], [27, 60]], [[31, 56], [41, 56]], [[17, 47], [17, 56]], [[30, 43], [40, 43]]];
  const spawnMen = () => { G.guards = routes.map((r, i) => { const pts = r.map(([x, y]) => { const w = walkNear(L, x, y); return [w.tx, w.ty]; }); const g = makeGuard(i === 2 ? { route: pts, kind: 'torch', look: 'man' } : i === 4 ? { route: pts, kind: 'runner' } : { route: pts, light: true, knife: i % 2 === 1 }, i, 'man'); return g; }); };
  if (cp <= 0) {
    await chapterCard(5, 'Karama', "Noor's family · 04:50");
    await card('flat', async () => {
      caption('Karama', '04:50');
      await wait(1);
      await say('noor', 'Nani, this is Leo. He stays an hour.');
      await say('nani', 'An hour. Then he eats.');
      await say('nani', "You're the boy from the souk. All of Karama heard the shots.");
      await say('leo', "I'm sorry.");
      await say('nani', "Don't be sorry. Be quiet.");
      await say('nani', "My husband borrowed from Kesar's father. For this flat. Forty years ago.");
      await say('nani', "I've paid for it four times. They still call it his.");
      await say('noor', 'Her pills ran out yesterday. The pharmacy at the corner is open all night.');
      await say('leo', "I'll go.");
    });
    await backRoom(stall);
    checkpoint(1);
  }
  spawnMen(); AU.score('cue-dread');   // Kesar's men in the streets, some with knives
  // the favour: the two of Kesar's men nearest the tea stall sit down for a long tea
  if (G.flags.tea) {
    const near = G.guards.filter(g => g.kind !== 'torch').sort((a, b) => dist(a.x, a.y, stall.x, stall.y) - dist(b.x, b.y, stall.x, stall.y)).slice(0, 2);
    for (const g of near) g.passive = true;
    side(async () => { await wait(3); toast("Two of Kesar's men are sitting down to a long tea.", 4); await wait(70); for (const g of near) if (g.state !== 'down') g.passive = false; });
  }
  addItem({ x: pharm.x, y: pharm.y, r: 46, label: "Buy Nani's medicine", hold: 1.5, mark: true, cond: () => !G.flags.med, use: () => { G.flags.med = true; AU.sfx('cash'); toast('Two strips of tablets · <b>AED 38</b>'); } });
  if (G.cp <= 1) {
    placePlayer(home.x, home.y, Math.PI);
    setObj('Get to the all-night pharmacy', pharm);
    toast(hint("Kesar's men walk these streets now. Some carry knives. Stay quiet, or don't.", "Kesar's men walk these streets now. Some carry knives."), 6);
    await until(() => G.flags.med);
    checkpoint(2);
  }
  if (cp === 2) { G.flags.med = true; placePlayer(pharm.x, pharm.y, 0); }
  // the way back isn't the way he came: two of Kesar's men are already at Noor's front door
  const back = walkNear(L, 34, 52);
  if (!G.flags.back) {
    G.flags.back = true;
    for (const o of [[-30, 0], [30, 8]]) { const g = spawnKind({ route: [tileNear(L, home.x + o[0], home.y + o[1])], kind: o[0] > 0 ? 'heavy' : null }, 'man', false); g.temp = true; }
    await phone('noor', [['them', 'Two of them at our door. Just standing.'], ['them', 'Back stairs. By the bins.']]);
  }
  setObj("Get to the back stairs of Noor's building", back);
  await until(() => nearP(back, 40));
  G.won = true; setObj(''); AU.score('');
  await card('flat', async () => {
    caption('Karama', '05:20');
    AU.theme('beat');   // one of two story beats that get the theme: it stops on the knock
    await wait(1);
    await say('nani', 'You walk like a boy who misses his father.');
    await say('leo', "He called me yesterday. I didn't pick up.");
    await say('nani', 'Why?');
    await say('leo', "If I pick up, he says sorry. Then I have to say it's fine.");
    await say('nani', 'Is it fine?');
    await say('leo', 'No.');
    await say('nani', 'Then call him and say that. A son is allowed.');
    await beat(1.2); AU.theme(null); AU.sfx('knock'); await wait(.5); AU.sfx('knock');
    await say('noor', 'They found us.');
    await say('nani', 'Go. Both of you. Old women are boring to men like that.');
    await say('noor', "Back stairs. My cousin's truck is down by the creek.");
  });
  await phone('kesar', [['them', "Interest doesn't stop because you ran."], ['sys', 'Interest +AED 5,600']]);
  debtTo(189000); await playWait(1.2);
}

// the tea stall in Karama: tea, carrom, and a back door that stays shut
function teaStall(L, at) {
  L.deco({ t: 'sign', x: at.x - 30, y: at.y - 20, text: 'TEA · CARROM  شاي', col: '#ffcf7a', size: 9, z: 30 }); L.light(at.x, at.y, 150, '#ffb35c', .6);
  return at;
}
// The back room behind the tea stall, the first time Leo meets the man who runs that corner. He's already sitting when Leo is
// brought in, and he doesn't get up: one hard light over the table, half his face in it, his men behind Leo. Long silences,
// short lines, nothing he says is a threat out loud. He knows the flight, the van and Nani's stairs. One crack: when Leo's hands
// shake he has water brought. Nothing explains him; the arc pays off in a single text at the end of Part 1 (STORY.md).
function backRoomLevel() {
  const L = room(7, 6, { name: 'Back room', floor: '#2a231f', wall: '#2b2622', lamp: '#fff0d6', amb: '#0b0909' });
  L.kind = 'back'; L.ambient = '#0b0909'; L.amb = .07; L.lights.length = 0; L.lgrid.clear();
  furn(L, 3, 2, 3, 2, 9, '#2a1f18', 'desk');
  L.light(3.5 * T, 2.3 * T, 105, '#fff0d6', .8);
  // the one hard light: over the table and a little to his right, so it takes half his face
  L.hard = { x: 3.15 * T, y: 2.05 * T, tx: 3.5 * T, ty: 2.25 * T, col: '#fff0d6' };
  L.mark('vox', 3.5, 2.1); L.mark('seat', 3.5, 2.9); L.mark('stand', 3.5, 3.55);
  return L;
}
async function backRoom(at) {
  // on the street: two big men in the way, one holding the stall's back door
  const home = { x: P.x, y: P.y };
  placePlayer(at.x, at.y + 4, 0);
  const f1 = freeSpot(at.x + 26, at.y - 8), f2 = freeSpot(at.x + 30, at.y + 22);   // the stall's back wall is right there
  const m1 = addNPC('heavyset', f1.x, f1.y, 0), m2 = addNPC('heavyset', f2.x, f2.y, 0);
  await scene(async () => {
    await camTo(at.x + 14, at.y + 6, 300, 0);
    faceTo(m1, P); faceTo(m2, P); faceTo(P, m1);
    await say(null, 'Two men stepped out from behind the tea stall. Sunglasses, at five in the morning.');
    await beat(1.2);
    await say(null, 'Neither of them said anything. One held the back door open.');
  });
  removeNPC(m1); removeNPC(m2);
  // the room: keep the street exactly as it is and put it back afterwards
  const S = { L: G.level, cars: G.cars, guards: G.guards, npcs: G.npcs, items: G.items, pickups: G.pickups, props: G.props, posts: G.posts, traf: TRAF.want, peds: LIFE.peds, cats: LIFE.cats };
  const swap = async fn => { AU.sfx('door'); $('fade').classList.add('on'); await wait(.45); fn(); PT.length = 0; FX.length = 0; LIGHTS = []; LIGHTS_PREV = []; await wait(.25); $('fade').classList.remove('on'); };
  try {
    await swap(() => {
      const R = backRoomLevel(); G.level = R; G.cars = []; G.guards = []; G.npcs = []; G.items = []; G.pickups = []; G.props = []; G.posts = null; TRAF.want = 0; LIFE.peds = []; LIFE.cats = [];
      R.mini = miniImage(R); buildHeights(R);
      placePlayer(R.marks.stand.x, R.marks.stand.y + 30, -Math.PI / 2);
      AU.room(true);
    });
    const R = G.level, mk = R.marks;
    const vox = addNPC('bossDark', mk.vox.x, mk.vox.y, Math.PI / 2); vox.sit = true;
    addShove(mk.vox.x, mk.vox.y - 1, 'chair', Math.PI / 2).fixed = true; addShove(mk.seat.x, mk.seat.y + 1, 'chair', -Math.PI / 2).fixed = true;
    G.items = [];
    const g1 = addNPC('heavyset', mk.stand.x - 22, mk.stand.y + 34, -Math.PI / 2), g2 = addNPC('heavyset', mk.stand.x + 22, mk.stand.y + 34, -Math.PI / 2);
    const V = async (text, o) => { AU.roomVoice(true); try { await say('bossDark', text, o); } finally { AU.roomVoice(false); } };
    await scene(async () => {
      SHOT.force = { bossDark: ['low', 'leo'], leo: ['high', 'bossDark'] };
      await camTo(mk.vox.x, mk.vox.y + 30, 200, 0);
      await walkTo(P, mk.stand.x, mk.stand.y, 50); P.a = -Math.PI / 2;
      walkTo(g1, mk.stand.x - 26, mk.stand.y + 16, 50); await walkTo(g2, mk.stand.x + 26, mk.stand.y + 16, 50);
      faceTo(g1, vox); faceTo(g2, vox);
      await beat(2.2);
      await V('Sit.');
      await beat(1.8);
      await V("That wasn't a question.");
      P.x = mk.seat.x; P.y = mk.seat.y; P.sit = true; AU.sfx('step', 1.4);
      await beat(1.4);
      await V('The late flight from Bangalore. Twenty to twelve.');
      await say('leo', 'Who are you?');
      await beat(2);
      await say(null, 'He slid a phone across the table.');
      AU.sfx('press');
      await phone('Unknown number', [['pic', 'van', '']]);
      await V("Kesar's van. You drive it carefully.");
      await beat(1);
      await V("Nani's flat. Third floor.");
      await beat(1.2);
      await V('Her stairs are bad.');
      await say(null, "Leo's hands had started to shake. He put them flat on the table. It didn't help.");
      await beat(1.6);
      await V('Water.');
      await walkTo(g1, mk.seat.x - 16, mk.seat.y + 2, 40); faceTo(g1, P); AU.sfx('pick'); addShove(mk.seat.x - 5, mk.seat.y - 9, 'glass', 0).fixed = true; G.items = [];
      await walkTo(g1, mk.stand.x - 26, mk.stand.y + 16, 40); faceTo(g1, vox);
      await beat(1.4);
      await say('leo', 'What do you want?');
      await V("Kesar's men drink tea on my corner.");
      await V("Tonight they'll take their time.");
      await say('leo', 'Why?');
      await beat(1.8);
      await V("You'll owe me.");
      await say('leo', 'For what?');
      await V('For tonight.');
      await beat(1.4);
      await V("Go. She's waiting for her pills.");
    });
    G.flags.tea = true;
  } finally {
    SHOT.force = null; P.sit = false; AU.roomVoice(false); AU.room(false);
    await swap(() => {
      G.level = S.L; G.cars = S.cars; G.guards = S.guards; G.npcs = S.npcs; G.items = S.items; G.pickups = S.pickups; G.props = S.props; G.posts = S.posts; TRAF.want = S.traf; LIFE.peds = S.peds; LIFE.cats = S.cats;
      buildHeights(S.L); placePlayer(home.x, home.y, Math.PI);
    });
  }
}
const BOSS_LINES = ['Business is slow. I like it slow.', "You came back. Most people send someone.", 'Tea is free. Advice costs a coin. Nobody has paid yet.', "No name. Names end up in ledgers.", "Safest corner in Karama. Also the smallest.", 'Two hundred and nine phones went off at once. The uncles still talk about it.'];

async function chDesert(cp) {
  const L = setLevel(buildCity()); L.fireK = .65; TRAF.want = 10; AU.mood = 3; giveGun(30);
  addParked(L);
  const pick = addCar('pickup', 62 * T, 44.5 * T, Math.PI, { col: '#8a3b2a', sandK: .86, armor: .75 });
  G.allowExit = false;
  if (cp <= 0) await chapterCard(6, 'Desert Road', 'Al Ras · 05:40');
  if (G.cp <= 1) {
    enterCar(pick);
    const suvs = [[76, 44.5, Math.PI], [69, 33, Math.PI / 2], [82, 45, Math.PI]].map(([x, y, a]) => addCar('suv', x * T, y * T, a, { col: '#111216', ram: true, sandK: .5, boost: .96 }));
    if (cp <= 0) {
      await scene(async () => {
        await camTo(70 * T, 42 * T, 900, 0);
        await wait(.6);
        await say('noor', 'Three of them. White plates.');
        await say('noor', "Drive. Don't stop for anything.");
        await camTo(62 * T, 44.5 * T, 820, .8);
      });
      checkpoint(1);
    }
    startPursuit(suvs, { kind: 'suv', label: 'LOSE THEM IN THE DUNES', needSand: true, bust: false, guns: true });
    setObj('Head south to the desert', { x: 44 * T, y: 88 * T, r: 110 });
    toast('Get to the highway and go south. Their SUVs are heavy in sand.', 6);
    await until(() => P.car && P.car.y > 86 * T);
    checkpoint(2);
  }
  if (cp === 2) {
    pick.x = 44 * T; pick.y = 87 * T; pick.a = Math.PI / 2; enterCar(pick);
    const suvs = [[43, 76, Math.PI / 2], [45, 73, Math.PI / 2], [44, 70, Math.PI / 2]].map(([x, y, a]) => addCar('suv', x * T, y * T, a, { col: '#111216', ram: true, sandK: .5, boost: .96 }));
    startPursuit(suvs, { kind: 'suv', label: 'LOSE THEM IN THE DUNES', needSand: true, bust: false, guns: true });
  }
  setObj('Lose them in the dunes');
  await until(() => !G.pursuit);
  bark('noor', "They won't follow us into the sand. They'll wait for us to come out.", 5);
  AU.score('');   // lost them: the dawn, and the call with his father, with no music
  setObj("Find Noor's cousin's camp", L.marks.camp);
  await until(() => P.car && dist(P.car.x, P.car.y, L.marks.camp.x, L.marks.camp.y) < 120 && P.car.sp < 60);
  G.won = true; setObj('');
  await card('camp', async () => {
    caption('The desert', '06:10');
    await wait(1);
    await say('frank', 'Leo? You picked up.');
    await say('leo', 'You called eleven times.');
    await say('frank', 'Twelve. One went to a man in Mysuru. He was very nice about it.');
    await say('leo', "Dad. It's not fine. What you signed.");
    await say('frank', 'I know.');
    await beat(1.4); await say('leo', "I'd have signed it too.");
    await say('frank', '…');
    await say('frank', 'The man I signed with called. He sold the loan on. All of it.');
    await say('leo', "Then who's holding the book?");
    await say('frank', '…The man you work for, I suppose.');
    await say('leo', 'Not for long.');
    await say('noor', "He keeps the master copy on a laptop. Port office, Jebel Ali. I've taken him lunch there.");
    await say('leo', "Then I'm taking him lunch.");
  });
}

// Chapter 7: two nights hiding at Hamid's camp, until the headlights slow down
async function chCamp(cp) {
  const L = setLevel(buildCity()); L.fireK = .65; TRAF.want = 0; AU.mood = cp <= 0 ? 0 : 3; giveGun(30); P.coins = 2;
  const camp = L.marks.camp, fire = L.marks.fire;
  const pick = addCar('pickup', camp.x + 110, camp.y + 30, 0, { col: '#8a3b2a', sandK: .86, armor: .75, parked: true, enter: true });
  const noor = addNPC('noor', fire.x - 30, fire.y + 10, 0), hamid = addNPC('hamid', fire.x + 30, fire.y + 10, Math.PI);
  G.allowExit = true;
  if (cp <= 0) {
    await chapterCard(7, 'The Camp', 'The desert · the second night, 01:40');
    await card('camp', async () => {
      caption('The desert', 'The second night · 01:40');
      await wait(1);
      await say('hamid', 'Two nights out here and you still look up at every headlight.');
      await say('leo', 'Only the ones that slow down.');
      await say('hamid', "Nobody slows down out here. There's nothing to slow down for.");
      await say('noor', "Sleep, Leo. I'll watch.");
      await say('leo', 'You said that last night.');
      await say('noor', 'I watched last night.');
      await beat(1.6);
      await say('hamid', '…Those are slowing down.');
    });
    checkpoint(1); AU.mood = 3;
  }
  placePlayer(fire.x, fire.y + 40, -Math.PI / 2); faceTo(noor, P); faceTo(hamid, P);
  const at = (dx, dy) => tileNear(L, camp.x + dx * T, camp.y + dy * T);
  const WAVES = [
    [[at(14, -9), 'runner'], [at(12, -11), 'runner'], [at(16, -6), null], [at(-12, -10), null]],
    [[at(18, 2), 'heavy'], [at(-16, -4), null], [at(15, 6), null], [at(-22, -14), 'spotter']],
    [[at(-14, 8), 'shield'], [at(-12, 10), 'runner'], [at(16, -10), 'heavy'], [at(-18, 4), null], [at(20, -4), null]]
  ];
  const start = Math.max(0, G.cp - 1);
  for (let w = start; w < WAVES.length; w++) {
    if (w === 1) {
      await scene(async () => { faceTo(hamid, P); await say('hamid', "My father's. It kicks."); });
      pickGun({ kind: 'shotgun', n: 14 });
    }
    setObj(`Hold the camp · ${['the first car', 'the second car', 'the last of them'][w]}`);
    if (w === 0) toast('Keep them away from the fire. Use the dunes and the truck for cover.', 5);
    const gs = WAVES[w].map(([pt, kind]) => { const g = spawnKind({ route: [pt], kind }, 'man', false); g.delay = .6 + Math.random(); g.last = { x: P.x, y: P.y }; guardAlert(g, 'relay'); return g; });
    await until(() => allDown(gs));
    for (let i = 0; i < 3; i++) G.pickups.push({ x: P.x + (Math.random() - .5) * 80, y: P.y + (Math.random() - .5) * 80, type: 'ammo', n: 8 });
    checkpoint(2 + w);
    if (w < WAVES.length - 1) { bark(w ? 'noor' : 'hamid', w ? 'More lights. Last ones, I think.' : 'Another car. Get down.', 3.5); await wait(3); }
  }
  setObj('Get in the truck', pick);
  await scene(async () => { faceTo(noor, P); await say('noor', "They'll send more. We don't wait for them."); await say('hamid', "Go. I'll tell them I sold you the truck."); });
  await until(() => P.car === pick);
  setObj('Drive out before more come');
  await until(() => P.car && dist(P.car.x, P.car.y, camp.x, camp.y) > 700);
  G.won = true; setObj('');
  await phone('kesar', [['them', 'Every man you leave in the sand goes on the book.'], ['sys', 'Costs +AED 9,000'], ['me', 'Keep counting. Count it out loud this time.']]);
  debtTo(198000); await playWait(1.2);
}

// Chapter 8: Jebel Ali at 05:20, the end of the debt. Four beats, a checkpoint before each: the yard (patrols, cover),
// the office (the night man, the passport, the ledger), Kesar (a face-off the ledger decides), the gate (Imran). Then the
// climax as a storyboard (portClimax), and the ending cards. Leo's gun is never drawn or holstered for him.
async function chPort(cp) {
  const L = setLevel(buildPort()); L.fireK = .7; AU.mood = 2;
  spawnGuards(L, 'guard'); P.coins = 3; giveGun(36);
  [[11, 22], [19, 12]].forEach(([x, y]) => G.pickups.push({ x: x * T, y: y * T }));
  const mk = L.marks, car = addCar('sedan', 1 * T, 20.4 * T, -Math.PI / 2, { parked: true, col: '#7d2f3a' });
  const objOffice = () => { const t = !G.flags.pass ? mk.passport : mk.laptop; setObj(G.flags.pass && G.flags.sent ? '' : !G.flags.pass && !G.flags.sent ? 'Take your passport and send the ledger' : !G.flags.pass ? 'Take your passport from the desk' : "Send the ledger from Kesar's laptop", t); };
  addItem({ x: mk.passport.x, y: mk.passport.y, r: 40, label: 'Take your passport', hold: 1.2, mark: true, cond: () => !G.flags.pass, use: () => { G.flags.pass = true; AU.sfx('pick'); toast('Your passport'); objOffice(); } });
  addItem({ x: mk.laptop.x, y: mk.laptop.y, r: 40, label: 'Send the ledger', holdLabel: 'Sending to 209 numbers…', hold: 4, mark: true, cond: () => !G.flags.sent, use: () => { G.flags.sent = true; AU.sfx('ok'); toast('Sent. 209 phones, all at once.', 3); objOffice(); } });
  // the night man has dozed off at his desk, facing the wall: walk past him quietly. A noise wakes him (he stands up)
  const nm = spawnKind({ route: [[15, 4]], a: -Math.PI / 2, light: false }, 'guard', false); nm.sit = true;
  side(async () => { await until(() => { if (nm.state === 'patrol') nm.a = nm.baseA; return nm.state !== 'patrol'; }); nm.sit = false; });
  // where Noor's car waits: the west gate, engine off until the end
  const carAt = () => { car.x = 1 * T; car.y = 12.5 * T; car.a = 0; car.vx = car.vy = 0; };   // nose to the gate: at the end its headlights light the gateway
  if (cp <= 0) {
    await chapterCard(8, 'Paid in Full', 'Jebel Ali Port · 05:20');
    placePlayer(2.6 * T, 22.5 * T, Math.PI);   // in the hole in the fence, Noor just outside it
    const noor = addNPC('noor', 1.3 * T, 22.5 * T, 0);
    await scene(async () => {
      await camTo(mk.hole.x, mk.hole.y, 300, 0); faceTo(noor, P); faceTo(P, noor);
      await say('noor', "I'll be at the west gate.");
      await say('noor', 'Be quick.');
      await say('leo', 'I will.');
      await walkTo(noor, 1.6 * T, 20.6 * T, 60); noor.hidden = true; removeNPC(noor);   // round the car's far side and in
      car.parked = false; AU.sfx('door');
      shot('track', P); await camTo(9 * T, 17 * T, 900, 1.2);
      const t0 = G.time; await until(() => { const k = Math.min(1, (G.time - t0) / 4), e = k * k * (3 - 2 * k), r = Math.max(0, (k - .7) / .3); car.y = (20.4 - 7.9 * e) * T; car.a = -Math.PI / 2 * (1 - r * r * (3 - 2 * r)); return k >= 1 || SKIP.on; });
      await wait(.6);
    });
    for (const n of G.npcs.filter(n => n.look === LOOK.noor)) removeNPC(n);
    carAt(); car.parked = true; P.a = 0;
    checkpoint(1);
  } else { carAt(); car.parked = true; }
  // beat 1: the yard, past the quay patrol and the torch on the middle lane
  if (G.cp <= 1) {
    if (cp === 1) placePlayer(mk.start.x, mk.start.y, 0);
    setObj('Get into the Kesar Freight office', mk.door);
    toast(hint('Along the quay, then up the amber lane. Stay in the containers\' shadows; <kbd>C</kbd> crouches.', 'Along the quay, then up the amber lane. Stay in the containers\' shadows; <b>Crouch</b> to stay quiet.'), 6);
    await until(() => inRect(15, 3, 18, 8));
    checkpoint(2);
  }
  // beat 2: the office. Both, in either order
  if (G.cp <= 2) {
    if (cp === 2) placePlayer(mk.inside.x, mk.inside.y, -Math.PI / 2);
    objOffice();
    if (nm.state === 'patrol') toast("The night man's asleep at his desk. Walk past him quietly.", 4);
    await until(() => G.flags.pass && G.flags.sent);
    checkpoint(3);
  }
  if (cp >= 3) G.flags.pass = G.flags.sent = true;
  if (nm.state !== 'down') { nm.passive = true; nm.sit = nm.state === 'patrol'; }
  // beat 3: Kesar comes in from the hall, and the ledger has already decided it
  let kes;
  if (cp <= 3) {
    if (cp === 3) placePlayer(26.3 * T, 6.4 * T, Math.PI);
    for (const d of L.doors) d.want = 1;
    kes = addNPC('kesar', 17.5 * T, 6.5 * T, 0); const man = addNPC('man', 16.6 * T, 7.2 * T, 0);
    await scene(async () => {
      SHOT.lock = true; CAM.lock = true; shot('track', kes);
      side(() => walkPath(man, [[19.5, 5.5], [22.4, 5.5], [23.3, 5.5]], 78));
      await walkPath(kes, [[19.5, 5.5], [22.4, 5.5], [24.2, 5.5], [25.1, 5.7]], 78); faceTo(kes, P); faceTo(P, kes); faceTo(man, kes);
      shot('close', kes, P); await say('kesar', P.wpn === 'gun' ? "You won't." : 'No gun?');
      shot('ots', kes, P); await say('kesar', 'I came here at nineteen. They kept my passport eleven years.');
      await say('kesar', 'I paid every dirham.');
      shot('ots', P, kes); await say('leo', "You don't have to do it to anyone else.");
      shot('close', kes, P); await say('kesar', 'Nobody has to. Everyone does.');
      hideDlg(); tapeEv('hide');
      shot('close', man, kes); AU.sfx('buzz'); man.rx = 'phone'; man.rxK = 1; await wait(.7); AU.sfx('buzz'); await wait(.6); AU.sfx('buzz', .35); await wait(.5);
      shot('close', P, kes); await say('leo', 'I sent the book to everyone in it.');
      shot('close', man, kes); await wait(RM ? 1.4 : 2); man.rx = null; faceTo(man, kes); await wait(RM ? 1 : 1.6);
      side(() => walkPath(man, [[22.4, 5.5], [19.5, 5.5], [17.5, 6.5], [17.5, 10.5]], 70));   // out, and the door left open
      shot('close', kes, man); await wait(1.6); faceTo(kes, { x: 24 * T, y: 5.5 * T }); await beat(1.2);
      await say('kesar', '…Go on, then.');
      shot('track', kes); await walkTo(kes, 26.6 * T, 8.35 * T, 50); kes.a = Math.PI / 2; await wait(.8);
    });
    SHOT.lock = false;
    kes.x = 26.6 * T; kes.y = 8.35 * T; kes.a = Math.PI / 2;
    // his man keeps walking, out of the door and off to the east road, and goes when he's out of sight
    side(async () => { await walkPath(man, [[17.5, 10.5], [30, 10.5], [42, 10.6]], 70); removeNPC(man); });
    if (SKIP.on || dist(man.x, man.y, 17.5 * T, 10.5 * T) > 4 * T) { man.x = 17.5 * T; man.y = 10.5 * T; }
    setObj("Get to Noor's car at the west gate", mk.car);
    await until(() => P.y > 9.8 * T);
    checkpoint(4);
  } else { kes = addNPC('kesar', 26.6 * T, 8.35 * T, Math.PI / 2); for (const d of L.doors) d.want = 1; }
  // beat 4: the gate. The alarm's up, and Imran and two men are in the open gate
  if (cp >= 4) placePlayer(mk.road.x, mk.road.y, Math.PI);
  L.alarm = true; AU.mood = 3; AU.score('cue-imran'); AU.sfx('alert');   // Imran again, with his cue
  for (const g of G.guards) if (g !== nm && g.state !== 'down') { g.last = { x: mk.door.x, y: mk.door.y + 40 }; g.state = 'search'; g.searchT = 12; g.sus = .5; }
  const im = spawnKind({ route: [[3, 12]], kind: 'runner', look: 'imran', hp: 340 }, 'imran', false);
  const m1 = spawnKind({ route: [[3, 10]] }, 'guard', false), m2 = spawnKind({ route: [[4, 14]] }, 'guard', false);
  side(async () => { await until(() => dist(P.x, P.y, im.x, im.y) < 330 || im.state === 'alert'); for (const g of [im, m1, m2]) if (g.state !== 'down') { g.last = { x: P.x, y: P.y }; guardAlert(g, 'relay'); } });
  setObj('Imran is at the west gate', im);
  toast('The alarm is up. Imran is in the gate.', 4);
  await until(() => im.state === 'down' || im.hp < 80);
  for (const g of G.guards) g.passive = true;
  AU.mood = 0; AU.score('');
  await portClimax(L, im, [m1, m2], kes, car);
  // Noor flashes her headlights from the gate
  side(async () => { for (let i = 0; i < 2; i++) { car.parked = true; await wait(.25); car.parked = false; await wait(.25); } });
  setObj("Get to Noor's car at the west gate", mk.car);
  await until(() => nearP(mk.car, 90));
  G.won = true; setObj('');
  await phone('Unknown number', [['them', 'Huh. You actually did it.']]);
  // the end, under a minute: Noor stays, Frank has the jacket, the passport is the answer, and in the night the Dubai stamp goes
  await card('dawn', async () => {
    AU.theme('end');   // the theme, from the dawn at Dubai International through to the credits
    caption('Dubai International', '07:05');
    await wait(RM ? 1 : 2.6);
    await say('noor', "My phone hasn't stopped.");
    await say('leo', 'Come with me.');
    await say('noor', 'Somebody has to explain the columns.');
    await say('noor', 'Go home, Leo.');
    hideDlg(); tapeEv('hide'); cardKey(); await wait(RM ? 1.2 : 3);
  });
  debtTo(0);
  await card('home', async () => {
    caption('Bangalore', 'Arrivals · 21:40');
    await wait(RM ? 1 : 2.8);
    await say('frank', "You're thinner.");
    await say('frank', "It's cold on planes.");
    await say('leo', 'I noticed.');
    await say('frank', 'How much is left?');
    cardKey(); AU.sfx('pick'); await beat(1.4);
    await say('frank', '…They gave it back.');
    await say('leo', 'When the book said zero.');
  });
  await card('stamp', async () => { caption('Bangalore', '04:30'); await wait(RM ? 4 : 8.5); });
}

// the climax, shot by shot (docs/ch8-plan.md, section 6). Every shot is set here, nothing by the director; everyone is on
// a mark set while the screen is black. Interior shots are taken from outside the office: over its walls, or through
// Kesar's window. Kesar's end is never shown: a cut to black and one shot from far off. Reduced motion: plain cuts, no
// slow motion. Skip: everything below jumps to the end state in the finally
async function portClimax(L, img, men, kes, car) {
  const fade = $('fade'), cut = on => { fade.style.transition = 'none'; fade.classList.toggle('on', on); void fade.offsetWidth; fade.style.transition = ''; };
  // a shot: hold it for at least len seconds, with its line (if any) inside that time
  const sh = async (len, line) => { const t0 = G.time; if (line) await say(line[0], line[1]); hideDlg(); await until(() => G.time - t0 >= len || SKIP.on); };
  let im = null, lan = null; const stood = [];
  L.light(4.3 * T, 12.2 * T, 230, '#ffe2b0', .75);   // Noor's headlights on the gate: they stay on until Leo gets in
  try {
    await scene(async () => {
      SHOT.lock = true; SHOT.hold = true; CAM.lock = true;
      fade.classList.add('on'); await wait(.45);
      // the marks, set in the dark: Imran on one knee in the gateway, Leo over him, his men either side, his phone by his hand
      // Noor's headlights come on through the gate: the light the gate scene is lit by
      car.parked = false;
      if (P.mode === 'foot') { P.x = 3.1 * T; P.y = 12.5 * T; }
      im = addNPC('imran', 4.7 * T, 11.8 * T, 0); G.guards = G.guards.filter(g => g !== img);
      faceTo(im, P); faceTo(P, im); im.rx = 'kneel'; im.rxK = 1;
      const spots = [[4.2, 10.2, 4.4, 9.2], [4.4, 14.4, 4.4, 15.5]];
      men.forEach((g, i) => { if (g.state === 'down') return; const s = spots[i]; G.guards = G.guards.filter(q => q !== g); const n = addNPC('man', s[0] * T, s[1] * T, 0); n.back = [s[2] * T, s[3] * T]; faceTo(n, im); stood.push(n); });
      const ph = { x: im.x + 7, y: im.y + 6, kind: 'phone', t: 1, h: 0, a: .4 }; G.drops.push(ph);
      // 1. low on Imran: "Twice."
      shot('low', im, P); cut(false);
      await sh(2.5, ['imran', 'Twice.']);
      // 2. his phone, buzzing on the ground by his hand
      shotAt(im, im.x + 27, im.y + 23, 4, 38, [ph.x, 2.5, ph.y]);   // low, behind the phone, Imran above it
      AU.sfx('buzz'); await wait(.7); AU.sfx('buzz'); await sh(1.3);
      // 3. his face, reading
      G.drops = G.drops.filter(d => d !== ph); im.rx = 'phone'; shot('close', im, P); await sh(3);
      // 4-7. over Leo's shoulder, the reverse, the two close-ups
      shot('ots', im, P); await sh(2.5, ['imran', '…Page twelve.']);
      shot('ots', P, im); await sh(3, ['leo', "Everyone's in it. You too."]);
      shot('close', im, P); await sh(2.5, ['imran', 'He never said.']);
      shot('close', P, im); await sh(2, ['leo', "He wouldn't."]);
      // 8. high and wide over the gate: he picks up his gun and walks to the office; his men step back. The held note
      AU.held(true);
      shotAt(im, 6 * T, 16 * T, 150, 44);
      im.rx = 'reach'; im.rxK = 1; await wait(RM ? .3 : .6); im.rx = null;
      for (const n of stood) side(() => walkTo(n, n.back[0], n.back[1], 30));
      side(() => walkPath(im, [[6.5, 10.6], [13, 10.6], [17.5, 10.6]], 66));
      await sh(RM ? 2 : 3.4);
      // 9. the office, through Kesar's window: he's watching the yard, his back to the door. Imran is on his way in
      shotAt(kes, 26.6 * T, 11.2 * T, 34, 38); im.goal = null; im.x = 22.6 * T; im.y = 5.5 * T; im.a = 0; await sh(3);
      // 10. from the office's far corner, over the walls: Imran in the doorway. Slow motion from here
      shotAt(im, 28.4 * T, 2.4 * T, 92, 40); if (!RM) G.slow = .45;
      await walkTo(im, 25.2 * T, 6 * T, 52); faceTo(im, kes); await sh(RM ? 1 : .6);
      // 11. low on Kesar through the window; he half turns his head
      shotAt(kes, 26.9 * T, 10.15 * T, 12.5, 30);
      { const a0 = kes.a, a1 = Math.atan2(im.y - kes.y, im.x - kes.x); let d = a1 - a0; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const t0 = G.time;
        if (RM) kes.a = a0 + d / 2; else side(() => until(() => { const k = Math.min(1, (G.time - t0) / .8); kes.a = a0 + d / 2 * k * k * (3 - 2 * k); return k >= 1 || SKIP.on; })); }
      await sh(2.5, ['imran', 'Page twelve.']);
      // 12. close on Imran, through the window
      shotAt(im, 25.6 * T, 10.4 * T, 22, 20); await sh(2);
      // 13. low on Kesar
      shotAt(kes, 26.9 * T, 10.15 * T, 12.5, 30); await sh(2.5, ['kesar', '…Everyone does.']);
      // 14. black, one shot from far away, and silence
      hideDlg(); tapeEv('hide'); cut(true); G.slow = 1; AU.farShot();
      await wait(2.4); AU.held(false);
      removeNPC(kes); removeNPC(im); im = null;
      lan = addNPC('man', 3.6 * T, 16.6 * T, -Math.PI / 2);
      if (P.mode === 'foot') { P.x = 3.1 * T; P.y = 12.5 * T; P.a = -.3; }
      await wait(2);
      // 15. wide from the quay side of the gate: one of Kesar's men takes off his lanyard, drops it, and walks out
      shotAt(lan, 3.6 * T, 19.6 * T, 56, 46); cut(false); AU.gull(); AU.theme('beat');   // the debt's end: the theme, softly, on into the ending
      side(async () => {
        await walkPath(lan, [[3.7, 13.6]], 55); AU.sfx('stamp', .25);
        G.drops.push({ x: lan.x + 4, y: lan.y + 3, kind: 'keys', t: 0, h: 9, a: 1.1 });
        await wait(.5); await walkPath(lan, [[3.6, 13.4], [2.4, 13.4], [1.2, 14.2], [.7, 20], [.7, 24.5]], 55);
      });
      await sh(4);
      // 16. close on Leo
      shot('close', P, null); AU.mood = 1;
      await sh(3, ['leo', 'I sent it to everyone.']);
    });
  } finally {
    cut(false); G.slow = 1; AU.held(false); SHOT.force = null; SHOT.hold = false; SHOT.lock = false; AU.mood = 1;
    for (const n of G.npcs.filter(n => n.look === LOOK.imran || n.look === LOOK.kesar)) removeNPC(n);
    G.guards = G.guards.filter(g => g !== img);
    for (const n of stood) { n.goal = null; n.x = n.back[0]; n.y = n.back[1]; }
    if (P.mode === 'foot' && SKIP.on) { P.x = 3.1 * T; P.y = 12.5 * T; }
    car.parked = false;
    if (lan) { if (!G.drops.some(d => d.kind === 'keys')) G.drops.push({ x: 3.6 * T, y: 13.5 * T, kind: 'keys', t: 1, h: 0, a: 1.1 }); side(async () => { await until(() => !lan.goal); if (lan.x > 1.5 * T) await walkPath(lan, [[2.4, 13.4], [1.2, 14.2], [.7, 20], [.7, 24.5]], 55); removeNPC(lan); }); }
  }
  G.flags.kesarEnd = true;
}

/* ---------- after the credits: a teaser for the sequel ----------
   Dubai at night. One by one the people of the story who are still in Dubai go: a flicker, a thin shimmer, then
   an empty spot and whatever they were holding. The same tone and the same lights going out as the sequel's prologue,
   where the whole city is erased. Leo is in Bangalore and doesn't know. Not Vox (he's in Bangalore in the sequel, and
   only wakes in the erased Dubai after its credits), not Frank (he met Leo at arrivals), not Kesar (he's dead).
   Reduced motion: plain cuts. X skips it. */
async function pcGo(p, kind, o = {}) {
  const a = Math.random() * TAU, d = { x: p.x + Math.cos(a) * 5, y: p.y + Math.sin(a) * 5, kind, t: 0, h: o.h ?? 8, a: Math.random() * TAU };
  if (RM || SKIP.on) {
    const f = $('fade'); f.style.transition = 'none'; f.classList.add('on'); await playWait(.35);
    p.hidden = true; p.goal = null; d.t = 1; if (kind) G.drops.push(d); f.classList.remove('on'); void f.offsetWidth; f.style.transition = '';
    if (!SKIP.on) AU.voice(400, .9, 'sine', .025, 60); await wait(o.after ?? 1.4); return;
  }
  AU.voice(400, 1.8, 'sine', .03, 60);
  G.shims.push({ x: p.x, y: p.y, t: 0, L: 1.6 });
  // they go mid-reaction: whatever they were doing (a step, a run, an arm out) carries on while they thin
  const t0 = G.time;
  while (G.time - t0 < 1.1 && !SKIP.on) { const k = (G.time - t0) / 1.1; p.hidden = Math.random() < k * .75; p.van = k * k; await playWait(.05); }
  p.hidden = true; p.goal = null; if (kind) G.drops.push(d);
  await wait(o.after ?? 1.6);
}
// the moment before: something they notice. A streetlight flickering (one soft dip with reduced motion), a low sound,
// or the lights going down and staying down
async function pcCue(kind, k = .6) {
  if (SKIP.on) return;
  if (kind === 'sound') { AU.voice(90, 1.2, 'sine', .03, 70); await wait(RM ? .5 : 1); return; }
  if (kind === 'dim') { const n0 = R3.nightK ?? 1; if (RM) { R3.nightK = k; await wait(.6); return; } const t0 = G.time; while (G.time - t0 < .9 && !SKIP.on) { R3.nightK = n0 + (k - n0) * (G.time - t0) / .9; await playWait(.05); } R3.nightK = k; return; }
  if (RM) { R3.nightK = .7; await wait(.4); R3.nightK = 1; await wait(.4); return; }
  for (const v of [.45, 1, .3, .85, .55, 1]) { R3.nightK = v; await playWait(.09 + Math.random() * .08); }
}
// a reaction, eased in (set at once with reduced motion), and optionally a few steps somewhere
async function pcReact(p, rx, o = {}) {
  p.rx = rx; p.rxK = RM ? 1 : 0; if (o.to) p.goal = { x: o.to.x, y: o.to.y, spd: o.spd || 40 };
  if (!RM) { const t0 = G.time; while (G.time - t0 < .35 && !SKIP.on) { p.rxK = (G.time - t0) / .35; await playWait(.04); } }
  p.rxK = 1; if (o.hold) await wait(RM ? Math.min(o.hold, .6) : o.hold);
}
// turn someone to face the most open direction, so a close shot from in front of them has room for the camera
function pcOpen(p) {
  const L = G.level; let best = p.a, bs = -1;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; let n = 0; for (let d = 1; d <= 5; d++) if (!L.solidAt(p.x + Math.cos(a) * d * T * .6, p.y + Math.sin(a) * d * T * .6)) n++; else break; if (n > bs) { bs = n; best = a; } }
  p.a = best; return p;
}
async function postCredits() {
  abortWaits(); const run = ++G.run; TAPE.k = 0;
  hideOverlays(); G.mode = 'play'; G.paused = false; G.failed = false; G.won = false; G.flags = {}; G.free = false; G.part = 1; G.card = null; SKIP.on = false; G.post = true;
  document.body.classList.remove('cine', 'carded', 'menu', 'paused');
  const L = setLevel(buildCity()); TRAF.want = 3; AU.init(); AU.theme(null); AU.mood = 0; AU.amb({ city: .4 });
  P.mode = 'foot'; P.x = -1e5; P.y = -1e5; P.car = null;   // Leo isn't in Dubai
  const at = (tx, ty) => walkNear(L, tx, ty), fd = $('fade');
  const pcEnd = () => { G.post = false; try { R3.nightK = 1; } catch (e) { /* no 3D */ } const t = $('pdtease'); if (t) t.classList.add('hide'); };
  try {
    fd.classList.add('on');
    await scene(async () => {
      // Kesar's men, on the corner in Karama where they used to wait for Leo
      const c1 = at(31, 43), m1 = addNPC('man', c1.x, c1.y, Math.PI), m2 = addNPC('man', c1.x + 22, c1.y + 6, Math.PI);
      faceTo(m1, m2); faceTo(m2, m1);
      await camTo(c1.x + 10, c1.y, 150, 0); shot('ots', m2, m1);
      await playWait(.4); fd.style.transition = 'opacity 1.4s'; fd.classList.remove('on');
      caption('Dubai', 'Karama · 03:10'); await wait(RM ? 1.6 : 3);
      // the streetlight over them flickers; one looks up at it and is gone mid-look
      await pcCue('flicker');
      await pcReact(m1, 'up', { hold: .7 });
      await pcGo(m1, 'keys', { after: .5 });
      // the other hears the keys hit the ground, steps back, and reaches for where his friend was
      faceTo(m2, { x: m1.x, y: m1.y }); shot('close', m2); await pcReact(m2, 'back', { to: { x: m2.x + Math.cos(m2.a) * -14, y: m2.y + Math.sin(m2.a) * -14 }, spd: 20, hold: .5 });
      await pcReact(m2, 'reach', { hold: .3 });
      bark('man', 'Bilal?', 2);
      await pcGo(m2, 'phone'); fd.style.transition = '';
      // the tea stall, still open: the lights dim and stay dim; he looks up, and the cup goes before he does
      const s0 = at(26, 54), sh = pcOpen(addNPC('shop', s0.x, s0.y + 10, -Math.PI / 2));
      await camTo(s0.x, s0.y, 140, 0); shot('close', sh); await wait(RM ? 1 : 1.8);
      await pcCue('dim', .7);
      await pcReact(sh, 'up', { hold: .6 });
      { const dc = { x: sh.x + 6, y: sh.y + 4, kind: 'cup', t: RM ? 1 : 0, h: 9, a: Math.random() * TAU }; G.drops.push(dc); AU.sfx('pick'); }
      await pcReact(sh, 'stoop', { hold: .3 });
      await pcGo(sh, null);
      // Imran at the creek sees it coming: the lights across the water go out a row at a time. He backs off, then runs
      const i0 = at(62, 35), im = addNPC('imran', i0.x, i0.y, Math.PI / 2);
      await camTo(i0.x, i0.y, 160, 0); shot('close', im); await wait(RM ? 1 : 1.6);
      await pcCue('dim', .5); await pcCue('sound');
      await pcReact(im, 'back', { to: { x: im.x, y: im.y - 20 }, spd: 25, hold: .5 });
      im.rx = null; im.goal = { x: im.x - 6 * T, y: im.y - 2 * T, spd: 150 }; await wait(RM ? .3 : .6);
      await pcGo(im, 'phone');
      // Hamid, at his fire in the desert, puts it out with sand so it can't be seen, and doesn't finish
      const fire = L.marks.fire, hm = addNPC('hamid', fire.x + 30, fire.y + 10, Math.PI); hm.sit = true; faceTo(hm, fire);
      await camTo(fire.x, fire.y, 150, 0); shot('low', hm); await wait(RM ? 1 : 1.6);
      await pcCue('sound');
      hm.sit = false; await pcReact(hm, 'stoop', { to: { x: fire.x + 18, y: fire.y + 6 }, spd: 30, hold: .6 });
      await pcGo(hm, 'cup', { h: 4 });
      // Nani, on her chair outside the building, knows before anyone: she calls her granddaughter away from the street
      const h0 = at(31, 50), na = pcOpen(addNPC('nani', h0.x, h0.y + 8, -Math.PI / 2)); na.sit = true;
      await camTo(h0.x, h0.y, 130, 0); shot('close', na); await wait(RM ? 1 : 1.4);
      await pcCue('dim', .35);
      await pcReact(na, 'call', { hold: .4 });
      bark('nani', 'Noor! Stay where you are!', 2.6);
      await pcGo(na, 'glasses', { h: 5, after: .8 });
      // Noor, coming home with the ledger pages: the shout, the empty chair, and she runs
      const n0 = at(29, 47), no = addNPC('noor', n0.x - 40, n0.y, 0); no.goal = { x: n0.x + 30, y: n0.y, spd: 30 };
      await camTo(n0.x, n0.y, 140, 0); shot('track', no); await wait(RM ? .8 : 1.4);
      no.goal = null; faceTo(no, { x: h0.x, y: h0.y }); await wait(RM ? .4 : .8);
      await pcReact(no, 'back', { hold: .3 });
      no.rx = 'cover'; no.rxK = 1; no.goal = { x: no.x - 5 * T, y: no.y, spd: 150 }; await wait(RM ? .3 : .5);
      await pcGo(no, 'book');
      await wait(RM ? 1 : 2.2);
      // then the city's lights go out, the way they do at the start of the sequel
      await camTo(no.x, no.y, 260, 2.5); shot('wide');   // back off down Noor's street
      AU.amb({}); AU.voice(400, 3, 'sine', .04, 60);
      if (RM) { R3.nightK = 0; await wait(1.4); }
      else { const t0 = G.time, n0 = R3.nightK ?? 1; while (G.time - t0 < 3 && !SKIP.on) { R3.nightK = Math.max(0, n0 * (1 - (G.time - t0) / 2.6)); await playWait(.05); } R3.nightK = 0; await wait(1.4); }
      fd.style.transition = 'none'; fd.classList.add('on');
    });
    if (run !== G.run) return;
    // Bangalore: Leo, alone, and a text that doesn't go through
    await card('alone', async () => {
      caption('Bangalore', '23:52');
      await wait(1.6);
      await phone('noor', [['me', 'Home. Dad made enough rice for six.'], ['me', 'Did the columns make sense yet?'], ['sys', 'Not delivered']]);
      await wait(1.2);
      await say(null, 'He read it twice, then put the phone face down. The network, probably.');
      await wait(1.6);
    });
    if (run !== G.run) return;
    // black, then the title
    G.level = null; fd.style.transition = 'none'; fd.classList.add('on'); AU.amb({});
    await playWait(RM ? .8 : 1.8);
    $('pdtease').classList.remove('hide'); AU.voice(220, 2.4, 'sine', .03, 110);
    const t0 = performance.now(); K.KeyX = K.Escape = K.Enter = false;
    await until(() => performance.now() - t0 > 5200 || K.KeyX || K.Escape || K.Enter || pcTap.on);
  } finally { pcEnd(); fd.style.transition = ''; fd.classList.remove('on'); pcTap.on = false; }
  if (run === G.run) showCredits(true);
}
// a tap or click on the title card ends it (X, Esc and Enter do too)
const pcTap = { on: false };
// the title card is only on Part 1's page; the sequel's page loads this file too
document.addEventListener('pointerdown', () => { const t = $('pdtease'); if (t && !t.classList.contains('hide')) pcTap.on = true; });

async function freeRoam() {
  const L = setLevel(buildCity()); TRAF.want = 18; AU.mood = 1;
  addParked(L); setupPosts(L); G.allowExit = true; G.free = true; giveGun(60); P.coins = 3;
  placePlayer(84 * T, 47 * T, Math.PI / 2);
  { const at = walkNear(L, 31, 53), b = addNPC('boss', at.x, at.y, 0); let n = 0; L.deco({ t: 'sign', x: at.x - 30, y: at.y - 20, text: 'TEA · CARROM  شاي', col: '#ffcf7a', size: 9, z: 30 }); L.light(at.x, at.y, 150, '#ffb35c', .6);
    addItem({ x: at.x, y: at.y, r: 50, label: 'Talk', use: () => { faceTo(b, P); bark('boss', BOSS_LINES[n++ % BOSS_LINES.length], 4.5); AU.sfx('ui'); } }); }
  toast(hint('Free roam. Walk anywhere, press <kbd>E</kbd> by any car to take it, <kbd>Esc</kbd> to quit.', 'Free roam. Walk anywhere, tap <b>Action</b> by any car to take it.'), 7);
  lifeRun(); roamRun();
  await until(() => false);
}

const CHAPTERS = [
  { name: 'The Ledger', place: 'Bangalore', run: prologue },
  { name: 'Arrivals', place: 'Dubai International', run: ch1 },
  { name: 'The Serenade', place: 'Dubai Marina', run: ch2 },
  { name: 'Deira', place: 'Spice Souk', run: ch3 },
  { name: 'Dhow Wharf', place: 'Al Ras', run: chWharf },
  { name: 'Karama', place: "Noor's family", run: chKarama },
  { name: 'Desert Road', place: 'Al Ras to the dunes', run: chDesert },
  { name: 'The Camp', place: 'The desert, the second night', run: chCamp },
  { name: 'Paid in Full', place: 'Jebel Ali Port', run: chPort },
  { name: 'Free roam', place: 'Dubai', run: freeRoam, free: true }
];
const LAST_CH = CHAPTERS.length - 2;

// Small references to Rayan's real projects: one prop or line each, no effect on the plot.
const REFS = {
  mandalink: 'A poster: <b>Learn Chinese with Mandalink</b> · mandalink.org',
  paper: 'The science page: <b>Emotion-associated representations in the feed forward gates of a language model</b>. Rayan Upadhyay and Sankar Balasubramanian, Journal of High School Science.',
  dps: 'A whiteboard: <b>Dependency Preservation Score</b>, circled twice.',
  medcon: 'A flyer: <b>MedCon 2026</b>. India’s first student-led medical conference.'
};
function refWrap(g, text, x, y, w, lh, max = 9) {
  const words = text.split(' '); let line = '', n = 0;
  for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w && line) { g.fillText(line, x, y + n * lh); line = wd; if (++n >= max) return n; } else line = t; }
  if (line) g.fillText(line, x, y + n * lh); return n + 1;
}
function refDraw(g, k, W, H) {
  const F = (wt, px, fam = 'Barlow, Arial, sans-serif') => { g.font = `${wt} ${px}px ${fam}`; };
  g.textBaseline = 'top'; g.textAlign = 'left';
  if (k === 'mandalink') {
    g.fillStyle = '#f7f9fc'; g.fillRect(0, 0, W, H); g.fillStyle = '#0F6CBD'; g.fillRect(0, 0, W, 70);
    F(800, 34); g.fillStyle = '#fff'; g.fillText('Mandalink', 26, 18);
    F(400, 190, '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", serif'); g.fillStyle = '#0F6CBD'; g.textAlign = 'center'; g.fillText('学', W * .73, 96);
    g.textAlign = 'left'; F(800, 50); g.fillStyle = '#1b2430'; refWrap(g, 'Learn Chinese with Mandalink', 26, 100, 270, 56);
    F(700, 38); g.fillStyle = '#0F6CBD'; g.fillText('mandalink.org', 26, H - 62);
  } else if (k === 'paper') {
    g.fillStyle = '#ece6d8'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d1b18';
    F(800, 30, 'Georgia, serif'); g.textAlign = 'center'; g.fillText('THE MORNING PAPER · SCIENCE', W / 2, 14); g.fillRect(20, 54, W - 40, 3); g.textAlign = 'left';
    F(700, 31, 'Georgia, serif'); const n = refWrap(g, 'Emotion-associated representations in the feed forward gates of a language model', 22, 70, W - 44, 36, 4);
    F(400, 22, 'Georgia, serif'); g.fillStyle = '#3a352e'; const y2 = 80 + n * 36; refWrap(g, 'Rayan Upadhyay and Sankar Balasubramanian', 22, y2, W - 44, 26, 2);
    F(400, 20, 'Georgia, serif'); g.fillText('Journal of High School Science', 22, y2 + 58);
    g.fillStyle = 'rgba(40,36,30,.28)'; for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) g.fillRect(22 + c * 240, y2 + 96 + r * 16, 222 - (r === 3 ? 80 : 0), 6);
  } else if (k === 'dps') {
    g.fillStyle = '#f4f6f7'; g.fillRect(0, 0, W, H); g.strokeStyle = '#9aa3ab'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    g.fillStyle = '#1f4fa8'; F(700, 38, '"Comic Sans MS", "Segoe Print", cursive'); g.textAlign = 'center'; refWrap(g, 'Dependency Preservation Score', W / 2, 60, W - 80, 46, 2);
    g.strokeStyle = '#c8322b'; g.lineWidth = 4; for (const r of [0, 9]) { g.beginPath(); g.ellipse(W / 2, 106, 220 + r, 68 + r * .6, -.03, 0, TAU); g.stroke(); }
    g.strokeStyle = '#1f4fa8'; g.lineWidth = 3; for (const [x, y] of [[90, 260], [256, 230], [420, 270]]) { g.strokeRect(x - 44, y - 22, 88, 44); }
    g.beginPath(); g.moveTo(134, 260); g.lineTo(212, 236); g.moveTo(300, 236); g.lineTo(376, 266); g.stroke();
  } else if (k === 'medcon') {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0d3b4f'); gr.addColorStop(1, '#127a74'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(W - 150, 40, 40, 120); g.fillRect(W - 190, 80, 120, 40);
    g.fillStyle = '#fff'; F(800, 70); g.fillText('MedCon 2026', 28, 60);
    F(500, 28); g.fillStyle = '#cdeeea'; refWrap(g, 'India’s first student-led medical conference', 30, 160, W - 70, 34, 3);
  }
}
function refAt(L, at, k) {
  L.deco({ t: 'board', x: at.x, y: at.y, k });
  addItem({ x: at.x, y: at.y, r: 40, label: 'Read', use: () => { toast(REFS[k], 6); AU.sfx('ui'); } });
}
// an overheard line, once, when Leo walks past
function refHear(at, text) {
  let done = false;
  addItem({ x: at.x, y: at.y, r: 1, label: '', cond: () => { if (!done && !G.scene && P.mode !== 'car' && dist(P.x, P.y, at.x, at.y) < 70) { done = true; bark('x', '<i>A man on his phone:</i> ' + text, 5); } return false; } });
}
