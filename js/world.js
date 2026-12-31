'use strict';
/* Paid in Full: world (tiles, levels, ground painting, buildings, decor, the city and the three stealth maps) */

const TL = { VOID: 0, ROAD: 1, WALK: 2, BLD: 3, WATER: 4, SAND: 5, GRASS: 6, DECK: 7, FLOOR: 8, MARKET: 9, CRATE: 10, LOT: 11, RAIL: 12, DIRT: 13, CARPET: 14, FENCE: 15 };
const SOLID = new Uint8Array(32), LOWT = new Uint8Array(32);
[TL.BLD, TL.WATER, TL.CRATE, TL.RAIL, TL.FENCE].forEach(t => SOLID[t] = 1);
[TL.CRATE, TL.RAIL].forEach(t => LOWT[t] = 1);
const CH = 16;

class Level {
  constructor(w, h, o = {}) {
    Object.assign(this, {
      w, h, t: new Uint8Array(w * h).fill(o.fill ?? TL.WALK), blds: [], lights: [], marks: {}, doors: [], dmap: new Map(), obst: [],
      ambient: o.ambient || '#3b4278', amb: o.amb ?? .28, kind: o.kind || '', name: o.name || '', outT: o.outT ?? TL.WALK,
      under: o.under ?? TL.WALK, seed: o.seed || 1, chunks: new Map(), lgrid: new Map(), dgrid: new Map(), big: [],
      roadsV: [], roadsH: [], rv: null, rh: null, nodes: null, walkCol: o.walkCol || '#8e8a82', floorCol: o.floorCol || '#b9b1a3'
    });
  }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { if (this.inb(x, y)) return this.t[y * this.w + x]; const cx = x < 0 ? 0 : x >= this.w ? this.w - 1 : x, cy = y < 0 ? 0 : y >= this.h ? this.h - 1 : y; return this.t[cy * this.w + cx] === TL.WATER ? TL.WATER : this.outT; }
  set(x, y, v) { if (this.inb(x, y)) this.t[y * this.w + x] = v; }
  rect(x0, y0, x1, y1, v) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, v); }
  bld(x0, y0, x1, y1, z, o = {}) {
    const tile = o.tile ?? TL.BLD;
    if (!o.noTile) this.rect(x0, y0, x1, y1, tile);
    const col = o.col || '#6a6f7c';
    const b = Object.assign({ x: x0 * T, y: y0 * T, w: (x1 - x0 + 1) * T, h: (y1 - y0 + 1) * T, z, col, roof: 'flat', win: 0, id: this.blds.length, trim: null, lit: .35 }, o);
    b.cN = shade(col, .5); b.cS = shade(col, .6); b.cE = shade(col, .74); b.cW = shade(col, .68); b.cR = o.roofCol || shade(col, .9);
    b.wc1 = o.wc1 || (hash(b.id, 3, this.seed) < .6 ? '#ffd9a0' : '#bfe4ff'); b.wc2 = o.wc2 || '#ffe8c4';
    this.blds.push(b); return b;
  }
  wall(x0, y0, x1, y1, z = 44, col = '#e6e1d6', o = {}) { return this.bld(x0, y0, x1, y1, z, Object.assign({ col, roof: 'wall' }, o)); }
  light(x, y, r, col, a = .8) { const l = { x, y, r, col, a }; this.lights.push(l); const k = ((x / 640) | 0) + ',' + ((y / 640) | 0); if (!this.lgrid.has(k)) this.lgrid.set(k, []); this.lgrid.get(k).push(l); return l; }
  deco(d) { if (d.big) { this.big.push(d); return d; } const k = ((d.x / 640) | 0) + ',' + ((d.y / 640) | 0); if (!this.dgrid.has(k)) this.dgrid.set(k, []); this.dgrid.get(k).push(d); return d; }
  mark(n, tx, ty) { this.marks[n] = { x: (tx + .5) * T, y: (ty + .5) * T }; return this.marks[n]; }
  door(tx, ty, o = {}) { this.set(tx, ty, o.floor ?? TL.FLOOR); const d = Object.assign({ tx, ty, x: (tx + .5) * T, y: (ty + .5) * T, open: 0, want: 0, locked: false, vert: false, col: '#7a5236' }, o); this.doors.push(d); this.dmap.set(ty * 4096 + tx, d); return d; }
  solidT(tx, ty) { if (!this.inb(tx, ty)) return true; if (SOLID[this.t[ty * this.w + tx]]) return true; const d = this.dmap.get(ty * 4096 + tx); return !!(d && d.open < .6); }
  solidAt(x, y) { return this.solidT(Math.floor(x / T), Math.floor(y / T)); }
  tileAt(x, y) { return this.get(Math.floor(x / T), Math.floor(y / T)); }
  near(grid, x, y, fn) { const cx = (x / 640) | 0, cy = (y / 640) | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = grid.get((cx + i) + ',' + (cy + j)); if (a) for (const o of a) fn(o); } }
  inView(grid, vb, fn) {
    const x0 = Math.floor(vb.x0 / 640), x1 = Math.floor(vb.x1 / 640), y0 = Math.floor(vb.y0 / 640), y1 = Math.floor(vb.y1 / 640);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const a = grid.get(cx + ',' + cy); if (a) for (const o of a) fn(o); }
  }
  // merge runs of a tile type into low pseudo-3D boxes (rails)
  runs(tile, z, o) {
    const used = new Uint8Array(this.w * this.h), mk = (b, vert) => this.bld(b[0], b[1], b[2], b[3], z, Object.assign({ tile, noTile: true, vert }, o));
    for (let y = 0; y < this.h; y++) { let x = 0; while (x < this.w) { if (this.get(x, y) !== tile) { x++; continue; } let e = x; while (e + 1 < this.w && this.get(e + 1, y) === tile) e++; if (e > x) { mk([x, y, e, y], false); for (let i = x; i <= e; i++) used[y * this.w + i] = 1; } x = e + 1; } }
    for (let x = 0; x < this.w; x++) { let y = 0; while (y < this.h) { if (this.get(x, y) !== tile || used[y * this.w + x]) { y++; continue; } let e = y; while (e + 1 < this.h && this.get(x, e + 1) === tile && !used[(e + 1) * this.w + x]) e++; const vert = e > y || this.get(x - 1, y) === TL.WATER || this.get(x + 1, y) === TL.WATER; mk([x, y, x, e], vert); y = e + 1; } }
  }
}

/* ---------- collision and sight ---------- */
function circleHits(L, x, y, r) {
  const x0 = Math.floor((x - r) / T), x1 = Math.floor((x + r) / T), y0 = Math.floor((y - r) / T), y1 = Math.floor((y + r) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!L.solidT(tx, ty)) continue;
    const cx = clamp(x, tx * T, tx * T + T), cy = clamp(y, ty * T, ty * T + T);
    if ((cx - x) * (cx - x) + (cy - y) * (cy - y) < r * r) return true;
  }
  for (const o of L.obst) if ((o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < (o.r + r) * (o.r + r)) return true;
  return false;
}
function moveCircle(L, o, dx, dy, r) {
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6) || 1; let hx = false, hy = false;
  for (let i = 0; i < n; i++) {
    if (!hx) { o.x += dx / n; if (circleHits(L, o.x, o.y, r)) { o.x -= dx / n; hx = true; } }
    if (!hy) { o.y += dy / n; if (circleHits(L, o.x, o.y, r)) { o.y -= dy / n; hy = true; } }
  }
  return hx || hy;
}
function losClear(L, x0, y0, x1, y1, low) {
  const d = dist(x0, y0, x1, y1), n = Math.ceil(d / 12);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, tx = Math.floor(x / T), ty = Math.floor(y / T), tt = L.get(tx, ty);
    if (tt === TL.BLD) return false;
    if (low && LOWT[tt]) return false;
    const dd = L.dmap.get(ty * 4096 + tx); if (dd && dd.open < .6) return false;
  }
  return true;
}

/* ---------- ground painting (cached 16x16-tile chunks) ---------- */
function speck(g, x, y, c1, c2, n, tx, ty, s = 3) {
  for (let i = 0; i < n; i++) { const h = hash(tx, ty, i * 7 + 1), h2 = hash(ty, tx, i * 13 + 5); g.fillStyle = h > .5 ? c1 : c2; g.fillRect(x + h * T, y + h2 * T, s * (.5 + h2), s * (.5 + h)); }
}
// realism: floors darken where they meet a wall (dirt collects there and less light reaches it), a soft band along each
// side that touches a building, and a deeper one in inside corners. Painted once with the ground, so it costs nothing.
function wallAO(g, L, tx, ty, x, y, k = 1) {
  const W = (i, j) => L.get(tx + i, ty + j) === TL.BLD, d = 9, a = .34 * k;
  const band = (x0, y0, x1, y1, w, h) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, h); };
  if (W(0, -1)) band(x, y, x, y + d, T, d);
  if (W(0, 1)) band(x, y + T, x, y + T - d, T, d);
  if (W(-1, 0)) band(x, y, x + d, y, d, T);
  if (W(1, 0)) band(x + T, y, x + T - d, y, d, T);
  for (const [i, j, cx, cy] of [[-1, -1, x, y], [1, -1, x + T, y], [-1, 1, x, y + T], [1, 1, x + T, y + T]]) if (W(i, j) || (W(i, 0) && W(0, j))) {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, d * 1.6); gr.addColorStop(0, `rgba(0,0,0,${a * .8})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.max(x, cx - d * 1.6), Math.max(y, cy - d * 1.6), d * 1.6, d * 1.6);
  }
}
function paintTile(g, L, tx, ty, x, y, t) {
  const t0 = t === TL.CRATE || t === TL.RAIL || t === TL.FENCE ? L.under : t;
  paintTile0(g, L, tx, ty, x, y, t);
  if (t0 !== TL.BLD && t0 !== TL.WATER && t0 !== TL.VOID) wallAO(g, L, tx, ty, x, y, t0 === TL.FLOOR || t0 === TL.CARPET ? 1.25 : 1);
}
function paintTile0(g, L, tx, ty, x, y, t) {
  if (t === TL.CRATE || t === TL.RAIL || t === TL.FENCE) t = L.under;
  const h = hash(tx, ty, L.seed), h2 = hash(ty + 31, tx, 7);
  switch (t) {
    case TL.ROAD: {
      g.fillStyle = '#34363e'; g.fillRect(x, y, T, T); speck(g, x, y, '#2c2e35', '#3f424b', 7, tx, ty);
      // patches of newer asphalt and the odd crack
      if (h > .86) { g.fillStyle = 'rgba(20,21,26,.45)'; g.fillRect(x + h2 * 14, y + h * 10, 14 + h2 * 12, 10 + h * 8); g.strokeStyle = 'rgba(80,82,90,.35)'; g.lineWidth = .8; g.strokeRect(x + h2 * 14, y + h * 10, 14 + h2 * 12, 10 + h * 8); }
      // a manhole cover now and then, and drain grates along the kerb
      if (hash(tx, ty, 41) > .965) { const mx = x + 10 + h * 20, my = y + 10 + h2 * 20; g.fillStyle = '#26272c'; g.beginPath(); g.arc(mx, my, 5.2, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(120,122,130,.35)'; g.lineWidth = .7; g.beginPath(); g.arc(mx, my, 4.6, 0, Math.PI * 2); g.stroke(); for (let i = -3; i <= 3; i += 1.5) { g.beginPath(); g.moveTo(mx - 3.6, my + i); g.lineTo(mx + 3.6, my + i); g.stroke(); } }
      for (const [i, j, gx, gy, gw, gh] of [[0, -1, x + 14, y + 1.5, 9, 3], [0, 1, x + 14, y + T - 4.5, 9, 3], [-1, 0, x + 1.5, y + 14, 3, 9], [1, 0, x + T - 4.5, y + 14, 3, 9]]) if (L.get(tx + i, ty + j) === TL.WALK && hash(tx, ty, 43 + i * 3 + j) > .8) { g.fillStyle = '#18191d'; g.fillRect(gx, gy, gw, gh); g.fillStyle = 'rgba(110,112,120,.4)'; for (let k = 1; k < (gw > gh ? gw : gh); k += 1.5) gw > gh ? g.fillRect(gx + k, gy, .5, gh) : g.fillRect(gx, gy + k, gw, .5); }
      if (h2 < .12) { g.strokeStyle = 'rgba(15,15,18,.5)'; g.lineWidth = .9; g.beginPath(); let cx2 = x + h * T, cy2 = y; g.moveTo(cx2, cy2); for (let n = 0; n < 5; n++) { cx2 += (hash(tx, n, ty) - .5) * 14; cy2 += 8; g.lineTo(cx2, cy2); } g.stroke(); }
      break;
    }
    case TL.LOT: {
      g.fillStyle = shade('#3e4048', .95 + hash(tx >> 2, ty >> 2, 8) * .1); g.fillRect(x, y, T, T); speck(g, x, y, '#36383f', '#474a52', 6, tx, ty);
      // oil and rust stains, hairline cracks, and the odd scrap of faded yellow paint
      if (h > .74) { const gr = g.createRadialGradient(x + h2 * T, y + h * T * .7, 0, x + h2 * T, y + h * T * .7, 5 + h * 9); gr.addColorStop(0, h2 > .5 ? 'rgba(10,10,14,.4)' : 'rgba(90,50,24,.26)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, T, T); }
      if (h2 < .16) { g.strokeStyle = 'rgba(14,14,18,.45)'; g.lineWidth = .7; g.beginPath(); let cx2 = x + h * T, cy2 = y; g.moveTo(cx2, cy2); for (let n = 0; n < 5; n++) { cx2 = Math.min(x + T, Math.max(x, cx2 + (hash(tx, n, ty) - .5) * 12)); cy2 += T / 5; g.lineTo(cx2, cy2); } g.stroke(); }
      if (hash(tx, ty, 17) > .93) { g.fillStyle = 'rgba(200,170,60,.18)'; g.fillRect(x + h * 20, y + 4 + h2 * 28, 12 + h2 * 10, 2.4); }
      break;
    }
    case TL.WALK: {
      // paving slabs, a quarter of a tile each, every one a slightly different shade, with joints, wear and the odd stain
      g.fillStyle = shade(L.walkCol, .96 + h * .06); g.fillRect(x, y, T, T);
      { const b = hash(tx >> 2, ty >> 2, 5) * .6 + hash(tx >> 1, ty >> 1, 6) * .4; g.fillStyle = b > .5 ? `rgba(60,48,36,${(b - .5) * .22})` : `rgba(255,255,255,${(.5 - b) * .07})`; g.fillRect(x, y, T, T); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const r = hash(tx * 4 + i, ty * 4 + j, 3); g.fillStyle = r > .5 ? `rgba(255,255,255,${(r - .5) * .12})` : `rgba(0,0,0,${(.5 - r) * .14})`; g.fillRect(x + i * 10, y + j * 10, 10, 10); }
      g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = .6; g.beginPath(); for (let i = 0; i <= 4; i++) { g.moveTo(x + i * 10, y); g.lineTo(x + i * 10, y + T); g.moveTo(x, y + i * 10); g.lineTo(x + T, y + i * 10); } g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(x + i * 10 + 1, y); g.lineTo(x + i * 10 + 1, y + T); } g.stroke();
      if (h2 > .82) { const gr = g.createRadialGradient(x + h * T, y + h2 * 30, 0, x + h * T, y + h2 * 30, 6 + h * 6); gr.addColorStop(0, 'rgba(30,24,18,.22)'); gr.addColorStop(1, 'rgba(30,24,18,0)'); g.fillStyle = gr; g.fillRect(x, y, T, T); }
      if (h > .7) { g.fillStyle = 'rgba(20,20,20,.25)'; for (let n = 0; n < 3; n++) g.fillRect(x + hash(tx, ty, n + 9) * 36, y + hash(ty, tx, n + 4) * 36, 1.6, 1.6); }
      g.fillStyle = '#c9c3b6';
      if (L.get(tx, ty - 1) === TL.ROAD) g.fillRect(x, y, T, 3);
      if (L.get(tx, ty + 1) === TL.ROAD) g.fillRect(x, y + T - 3, T, 3);
      if (L.get(tx - 1, ty) === TL.ROAD) g.fillRect(x, y, 3, T);
      if (L.get(tx + 1, ty) === TL.ROAD) g.fillRect(x + T - 3, y, 3, T);
      break;
    }
    case TL.BLD: g.fillStyle = '#1c1e25'; g.fillRect(x, y, T, T); break;
    case TL.WATER: {
      g.fillStyle = '#123a50'; g.fillRect(x, y, T, T);
      g.strokeStyle = 'rgba(140,210,240,.09)'; g.lineWidth = 1.5; g.beginPath();
      for (let i = 0; i < 2; i++) { const yy = y + 10 + i * 18 + h * 6, xx = x + h2 * 20; g.moveTo(xx, yy); g.quadraticCurveTo(xx + 8, yy - 3, xx + 16, yy); }
      g.stroke();
      g.fillStyle = 'rgba(200,240,255,.18)';
      if (L.get(tx, ty - 1) !== TL.WATER) g.fillRect(x, y, T, 3);
      if (L.get(tx, ty + 1) !== TL.WATER) g.fillRect(x, y + T - 3, T, 3);
      if (L.get(tx - 1, ty) !== TL.WATER) g.fillRect(x, y, 3, T);
      if (L.get(tx + 1, ty) !== TL.WATER) g.fillRect(x + T - 3, y, 3, T);
      break;
    }
    case TL.SAND: {
      g.fillStyle = shade('#cfa86e', .98 + h * .04); g.fillRect(x, y, T, T);
      g.strokeStyle = 'rgba(110,70,30,.16)'; g.lineWidth = 1.5; g.beginPath();
      for (let i = 0; i < 3; i++) { const yy = y + 6 + i * 13 + h * 5; g.moveTo(x, yy); g.quadraticCurveTo(x + T / 2, yy - 5 + h2 * 10, x + T, yy); }
      g.stroke(); break;
    }
    case TL.GRASS: g.fillStyle = '#365f35'; g.fillRect(x, y, T, T); speck(g, x, y, '#2c5229', '#447a42', 10, tx, ty, 4); break;
    case TL.DIRT: g.fillStyle = '#6f5c47'; g.fillRect(x, y, T, T); speck(g, x, y, '#5d4b39', '#827059', 8, tx, ty); break;
    case TL.DECK: {
      // planks: each its own shade and grain, butt joints staggered row by row, soft gaps and a few nail heads
      g.fillStyle = '#8e623e'; g.fillRect(x, y, T, T);
      for (let i = 0; i < 5; i++) {
        const py = y + i * 8, j0 = ((hash(ty * 5 + i, 3, 77) * 40) | 0) - (tx * T) % 40, cuts = [j0, j0 + 40, j0 + 80].map(c => x + ((c % 40) + 40) % 40);
        let px = x; for (const c of cuts.sort((a, b) => a - b).concat([x + T])) { if (c <= px) continue; const r = hash(tx * 7 + ((c - x) | 0), ty * 5 + i, 19); g.fillStyle = shade('#9a6a43', .86 + r * .2); g.fillRect(px, py + .6, c - px, 7); g.fillStyle = 'rgba(60,32,12,.12)'; g.fillRect(px, py + 2.5 + r * 3, c - px, .7); px = c; }
        for (const c of cuts) if (c > x && c < x + T) { g.fillStyle = 'rgba(40,20,8,.25)'; g.fillRect(c, py + .6, .7, 7); g.fillStyle = 'rgba(30,26,22,.5)'; g.fillRect(c - 2, py + 2, .9, .9); g.fillRect(c + 1.2, py + 5, .9, .9); }
      }
      g.fillStyle = 'rgba(40,20,8,.18)'; for (let i = 0; i < 5; i++) g.fillRect(x, y + i * 8, T, .7);
      if (h > .8) { const gr = g.createRadialGradient(x + h2 * T, y + h * T, 0, x + h2 * T, y + h * T, 8 + h2 * 6); gr.addColorStop(0, 'rgba(30,22,14,.25)'); gr.addColorStop(1, 'rgba(30,22,14,0)'); g.fillStyle = gr; g.fillRect(x, y, T, T); }
      break;
    }
    case TL.FLOOR: {
      // a 5 m tile holds sixteen real floor tiles, each a touch different, with thin grout and a soft scuff path
      g.fillStyle = L.floorCol; g.fillRect(x, y, T, T);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const r = hash(tx * 4 + i, ty * 4 + j, 23); g.fillStyle = r > .5 ? `rgba(255,255,255,${(r - .5) * .07})` : `rgba(0,0,0,${(.5 - r) * .09})`; g.fillRect(x + i * 10, y + j * 10, 10, 10); }
      g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = .5; g.beginPath(); for (let i = 0; i <= 4; i++) { g.moveTo(x + i * 10, y); g.lineTo(x + i * 10, y + T); g.moveTo(x, y + i * 10); g.lineTo(x + T, y + i * 10); } g.stroke();
      if (h2 > .7) { const gr = g.createRadialGradient(x + h * T, y + h2 * T, 0, x + h * T, y + h2 * T, 12); gr.addColorStop(0, 'rgba(0,0,0,.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, T, T); }
      break;
    }
    case TL.CARPET: g.fillStyle = '#5c2630'; g.fillRect(x, y, T, T); g.strokeStyle = 'rgba(230,190,120,.25)'; g.strokeRect(x + 4.5, y + 4.5, T - 9, T - 9); break;
    case TL.MARKET: {
      g.fillStyle = shade('#8c7458', .92 + h * .12); g.fillRect(x, y, T, T);
      for (let j = 0; j < 4; j++) { const off = (j & 1) * 5; for (let i = 0; i < 5; i++) { const r = hash(tx * 5 + i, ty * 4 + j, 11); g.fillStyle = r > .5 ? `rgba(255,236,200,${(r - .5) * .16})` : `rgba(30,18,8,${(.5 - r) * .2})`; g.fillRect(x + i * 10 + off - 5, y + j * 10, 10, 10); } }
      g.strokeStyle = 'rgba(40,25,10,.16)'; g.lineWidth = .8;
      for (let j = 0; j < 4; j++) { const off = (j & 1) * 5; for (let i = 0; i < 4; i++) g.strokeRect(x + i * 10 + off - 5 + .5, y + j * 10 + .5, 10, 10); }
      if (h2 > .78) { g.fillStyle = 'rgba(20,12,6,.16)'; g.beginPath(); g.ellipse(x + h * T, y + h2 * T, 5 + h * 5, 3 + h2 * 3, h * 3, 0, Math.PI * 2); g.fill(); }
      break;
    }
    default: g.fillStyle = '#222'; g.fillRect(x, y, T, T);
  }
}
function paintMarks(g, L, tx0, ty0) {
  if (!L.rv) return;
  for (let ty = ty0; ty < ty0 + CH; ty++) for (let tx = tx0; tx < tx0 + CH; tx++) {
    if (!L.inb(tx, ty) || L.get(tx, ty) !== TL.ROAD) continue;
    const x = (tx - tx0) * T, y = (ty - ty0) * T, vi = L.rv[ty * L.w + tx], hi = L.rh[ty * L.w + tx];
    if (vi >= 0 && hi < 0) {
      const r = L.roadsV[vi], k = tx - r.x;
      if (r.w === 2 && k === 0) { g.fillStyle = 'rgba(235,235,225,.75)'; g.fillRect(x + T - 1.5, y + 6, 3, 18); }
      if (r.w === 4) {
        if (k === 1) { g.fillStyle = '#e2b443'; g.fillRect(x + T - 4, y, 2.5, T); g.fillRect(x + T + 1.5, y, 2.5, T); }
        if (k === 0 || k === 2) { g.fillStyle = 'rgba(235,235,225,.6)'; g.fillRect(x + T - 1.5, y + 4, 3, 20); }
      }
      if (L.rh[(ty - 1) * L.w + tx] >= 0 || L.rh[(ty + 1) * L.w + tx] >= 0) { g.fillStyle = 'rgba(240,240,232,.6)'; for (let i = 0; i < 5; i++) g.fillRect(x + 2 + i * 8, y + 6, 4, 28); }
    } else if (hi >= 0 && vi < 0) {
      const r = L.roadsH[hi], k = ty - r.y;
      if (r.w === 2 && k === 0) { g.fillStyle = 'rgba(235,235,225,.75)'; g.fillRect(x + 6, y + T - 1.5, 18, 3); }
      if (L.rv[ty * L.w + tx - 1] >= 0 || L.rv[ty * L.w + tx + 1] >= 0) { g.fillStyle = 'rgba(240,240,232,.6)'; for (let i = 0; i < 5; i++) g.fillRect(x + 6, y + 2 + i * 8, 28, 4); }
    }
  }
}
function chunk(L, cx, cy) {
  const key = cx + ',' + cy; let c = L.chunks.get(key);
  if (c) { c.used = performance.now(); return c; }
  c = document.createElement('canvas'); c.width = c.height = CH * T; const g = c.getContext('2d');
  const tx0 = cx * CH, ty0 = cy * CH;
  for (let ty = ty0; ty < ty0 + CH; ty++) for (let tx = tx0; tx < tx0 + CH; tx++) paintTile(g, L, tx, ty, (tx - tx0) * T, (ty - ty0) * T, L.get(tx, ty));
  paintMarks(g, L, tx0, ty0);
  c.used = performance.now(); L.chunks.set(key, c);
  if (L.chunks.size > 36) { let old = null, ok = null; for (const [k, v] of L.chunks) if (!old || v.used < old.used) { old = v; ok = k; } L.chunks.delete(ok); }
  return c;
}
function drawGround(c, L) {
  const vb = viewBounds(10), N = CH * T;
  for (let cy = Math.floor(vb.y0 / N); cy <= Math.floor(vb.y1 / N); cy++) for (let cx = Math.floor(vb.x0 / N); cx <= Math.floor(vb.x1 / N); cx++) c.drawImage(chunk(L, cx, cy), cx * N, cy * N, N + .5, N + .5);
}

/* ---------- buildings (pseudo-3D: roofs pushed away from the camera) ---------- */
let VIS_BLDS = [];
function quad(c, ax, ay, bx, by, cx2, cy2, dx, dy) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(cx2, cy2); c.lineTo(dx, dy); c.closePath(); c.fill(); }
function drawBuildings(c, L) {
  const vb = viewBounds(40), cx = CAM.x, cy = CAM.y, list = [];
  for (const b of L.blds) {
    const k = CAM.D / (CAM.D - Math.min(b.z, CAM.D * .7)), m = 0;
    const X0 = Math.min(b.x, cx + (b.x - cx) * k), X1 = Math.max(b.x + b.w, cx + (b.x + b.w - cx) * k);
    const Y0 = Math.min(b.y, cy + (b.y - cy) * k), Y1 = Math.max(b.y + b.h, cy + (b.y + b.h - cy) * k);
    if (X1 < vb.x0 - m || X0 > vb.x1 + m || Y1 < vb.y0 - m || Y0 > vb.y1 + m) continue;
    const nx = clamp(cx, b.x, b.x + b.w), ny = clamp(cy, b.y, b.y + b.h);
    b._d = (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy) - b.z * .01; list.push(b);
  }
  list.sort((a, b) => b._d - a._d || a.z - b.z);
  VIS_BLDS = list;
  for (const b of list) drawBld(c, b);
}
function drawBld(c, b) {
  const z = Math.min(b.z, CAM.D * .7), k = CAM.D / (CAM.D - z), cx = CAM.x, cy = CAM.y;
  const x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
  const X0 = cx + (x0 - cx) * k, X1 = cx + (x1 - cx) * k, Y0 = cy + (y0 - cy) * k, Y1 = cy + (y1 - cy) * k;
  if (b.roof === 'fence' || b.roof === 'rail') {
    const horiz = b.vert == null ? b.w >= b.h : !b.vert;
    const ax = horiz ? x0 : (x0 + x1) / 2, ay = horiz ? (y0 + y1) / 2 : y0, bx2 = horiz ? x1 : ax, by2 = horiz ? ay : y1;
    const A = [cx + (ax - cx) * k, cy + (ay - cy) * k], B = [cx + (bx2 - cx) * k, cy + (by2 - cy) * k];
    const len = Math.max(b.w, b.h), fence = b.roof === 'fence', n = Math.round(len / (fence ? 9 : 20));
    c.strokeStyle = fence ? 'rgba(190,205,220,.3)' : b.cE; c.lineWidth = fence ? 1 : 2.5; c.beginPath();
    for (let i = 0; i <= n; i++) { const t = i / n; const gx = lerp(ax, bx2, t), gy = lerp(ay, by2, t); c.moveTo(gx, gy); c.lineTo(lerp(A[0], B[0], t), lerp(A[1], B[1], t)); }
    c.stroke();
    c.strokeStyle = fence ? 'rgba(215,225,235,.75)' : b.col; c.lineWidth = fence ? 2 : 4.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); c.lineCap = 'butt';
    return;
  }
  if (cy < y0) { c.fillStyle = b.cN; quad(c, x0, y0, x1, y0, X1, Y0, X0, Y0); }
  if (cy > y1) { c.fillStyle = b.cS; quad(c, x0, y1, x1, y1, X1, Y1, X0, Y1); }
  if (cx < x0) { c.fillStyle = b.cW; quad(c, x0, y0, x0, y1, X0, Y1, X0, Y0); }
  if (cx > x1) { c.fillStyle = b.cE; quad(c, x1, y0, x1, y1, X1, Y1, X1, Y0); }
  c.fillStyle = b.cR; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  roofDetail(c, b, X0, Y0, X1, Y1, k);
}
function roofDetail(c, b, X0, Y0, X1, Y1, k) {
  const w = X1 - X0, h = Y1 - Y0, id = b.id;
  switch (b.roof) {
    case 'flat': {
      c.strokeStyle = b.cE; c.lineWidth = 3 * k; c.strokeRect(X0 + 2 * k, Y0 + 2 * k, w - 4 * k, h - 4 * k);
      const n = 1 + (hash(id, 1) * 3 | 0);
      for (let i = 0; i < n; i++) {
        const u = .15 + hash(id, i, 2) * .6, v = .15 + hash(id, i, 3) * .6;
        if (hash(id, i, 4) < .5) { c.fillStyle = '#8b9097'; c.fillRect(X0 + u * w, Y0 + v * h, 10 * k, 8 * k); c.fillStyle = '#5d6168'; c.fillRect(X0 + u * w + 2 * k, Y0 + v * h + 2 * k, 6 * k, 4 * k); }
        else { c.fillStyle = '#dcdcd6'; c.beginPath(); c.arc(X0 + u * w, Y0 + v * h, 5 * k, 0, TAU); c.fill(); }
      }
      break;
    }
    case 'glass': case 'spire': {
      c.fillStyle = shade(b.col, .7); c.fillRect(X0 + 5 * k, Y0 + 5 * k, w - 10 * k, h - 10 * k);
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(X0 + 5 * k, Y1 - 5 * k); c.lineTo(X1 - 5 * k, Y0 + 5 * k); c.stroke();
      if (hash(id, 9) < .25 && w > 120) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2 * k; const mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2, r = Math.min(w, h) * .28; c.beginPath(); c.arc(mx, my, r, 0, TAU); c.stroke(); c.font = `bold ${r}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillText('H', mx, my); }
      if (b.roof === 'spire') {
        const mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2, [tx, ty] = proj(b.x + b.w / 2, b.y + b.h / 2, Math.min(b.z + 260, CAM.D * .86));
        c.fillStyle = '#9fb3c9'; c.beginPath(); c.moveTo(mx - 14 * k, my); c.lineTo(tx, ty); c.lineTo(mx + 14 * k, my); c.closePath(); c.fill();
        c.fillStyle = '#6b7e94'; c.beginPath(); c.moveTo(mx, my - 14 * k); c.lineTo(tx, ty); c.lineTo(mx, my + 14 * k); c.closePath(); c.fill();
      }
      break;
    }
    case 'ware': {
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1.5 * k; c.beginPath();
      if (w > h) for (let x = X0 + 6 * k; x < X1; x += 7 * k) { c.moveTo(x, Y0); c.lineTo(x, Y1); }
      else for (let y = Y0 + 6 * k; y < Y1; y += 7 * k) { c.moveTo(X0, y); c.lineTo(X1, y); }
      c.stroke(); break;
    }
    case 'container': {
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.4 * k; c.beginPath();
      if (w > h) for (let x = X0 + 4 * k; x < X1; x += 5 * k) { c.moveTo(x, Y0 + 2 * k); c.lineTo(x, Y1 - 2 * k); }
      else for (let y = Y0 + 4 * k; y < Y1; y += 5 * k) { c.moveTo(X0 + 2 * k, y); c.lineTo(X1 - 2 * k, y); }
      c.stroke(); c.strokeStyle = 'rgba(255,255,255,.12)'; c.strokeRect(X0 + 1, Y0 + 1, w - 2, h - 2);
      if (b.split) { c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2 * k; c.beginPath(); if (w > h) { c.moveTo(X0 + w / 2, Y0); c.lineTo(X0 + w / 2, Y1); } else { c.moveTo(X0, Y0 + h / 2); c.lineTo(X1, Y0 + h / 2); } c.stroke(); }
      break;
    }
    case 'crate': {
      c.strokeStyle = 'rgba(50,25,10,.6)'; c.lineWidth = 2 * k; c.strokeRect(X0 + 2 * k, Y0 + 2 * k, w - 4 * k, h - 4 * k);
      c.beginPath(); c.moveTo(X0 + 3 * k, Y0 + 3 * k); c.lineTo(X1 - 3 * k, Y1 - 3 * k); c.moveTo(X1 - 3 * k, Y0 + 3 * k); c.lineTo(X0 + 3 * k, Y1 - 3 * k); c.stroke(); break;
    }
    case 'souk': {
      c.strokeStyle = 'rgba(60,35,15,.35)'; c.lineWidth = 2 * k; c.strokeRect(X0 + 3 * k, Y0 + 3 * k, w - 6 * k, h - 6 * k);
      if (hash(id, 5) < .5) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(X0 + w * .2, Y0 + h * .3, w * .25, h * .25); }
      if (hash(id, 6) < .6) { c.fillStyle = '#7d8c95'; c.fillRect(X0 + w * .6, Y0 + h * .2, 9 * k, 9 * k); }
      break;
    }
    case 'stall': {
      const n = Math.max(3, Math.round(w / (8 * k)));
      for (let i = 0; i < n; i++) { c.fillStyle = i & 1 ? '#f1e9da' : b.col; c.fillRect(X0 + i * w / n, Y0, w / n + .5, h); }
      break;
    }
    case 'terminal': {
      c.fillStyle = 'rgba(160,200,230,.35)';
      for (let x = X0 + 14 * k; x < X1 - 10 * k; x += 30 * k) c.fillRect(x, Y0 + 8 * k, 10 * k, h - 16 * k);
      break;
    }
    case 'cabin': {
      c.fillStyle = '#26364d'; c.fillRect(X0 + 6 * k, Y0 + 6 * k, w - 12 * k, h - 12 * k);
      c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(X0 + 6 * k, Y0 + 6 * k, w - 12 * k, 4 * k); break;
    }
    case 'bed': c.fillStyle = '#f3efe7'; c.fillRect(X0 + 2, Y0 + 2, w - 4, h - 4); c.fillStyle = '#c9d6e6'; c.fillRect(X0 + 4, Y0 + 4, w * .3, h - 8); break;
    case 'desk': c.fillStyle = '#6e4a2f'; c.fillRect(X0 + 2, Y0 + 2, w - 4, h - 4); break;
    case 'sofa': c.fillStyle = shade(b.col, 1.1); c.fillRect(X0 + 4, Y0 + 4, w - 8, h - 8); break;
    case 'tent': { c.fillStyle = shade(b.col, .75); c.beginPath(); c.moveTo(X0, Y0); c.lineTo((X0 + X1) / 2, (Y0 + Y1) / 2); c.lineTo(X0, Y1); c.closePath(); c.fill(); break; }
  }
}
function drawWindows(c) {
  const cx = CAM.x, cy = CAM.y;
  c.lineCap = 'butt';
  for (const b of VIS_BLDS) {
    if (b.win) {
      const z = Math.min(b.z, CAM.D * .7), step = 15;
      const walls = [];
      if (cy < b.y) walls.push([b.x, b.y, b.x + b.w, b.y]);
      if (cy > b.y + b.h) walls.push([b.x, b.y + b.h, b.x + b.w, b.y + b.h]);
      if (cx < b.x) walls.push([b.x, b.y, b.x, b.y + b.h]);
      if (cx > b.x + b.w) walls.push([b.x + b.w, b.y, b.x + b.w, b.y + b.h]);
      for (let pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass ? b.wc2 : b.wc1; c.globalAlpha = pass ? .55 : .8;
        c.setLineDash(pass ? [3, 17] : [4, 9]); c.lineDashOffset = hash(b.id, pass, 4) * 20;
        c.lineWidth = 2.4;
        c.beginPath();
        for (const [ax, ay, bx, by] of walls) for (let zf = 9 + pass * 5; zf < z - 6; zf += step * (pass ? 2 : 1)) {
          if (hash(b.id, zf | 0, pass) > b.lit + .45) continue;
          const kk = CAM.D / (CAM.D - zf);
          c.moveTo(cx + (ax - cx) * kk, cy + (ay - cy) * kk); c.lineTo(cx + (bx - cx) * kk, cy + (by - cy) * kk);
        }
        c.stroke();
      }
      c.setLineDash([]); c.globalAlpha = 1;
    }
    if (b.trim) {
      const z = Math.min(b.z, CAM.D * .7), k = CAM.D / (CAM.D - z);
      const X0 = cx + (b.x - cx) * k, X1 = cx + (b.x + b.w - cx) * k, Y0 = cy + (b.y - cy) * k, Y1 = cy + (b.y + b.h - cy) * k;
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba(b.trim, .25); c.lineWidth = 9; c.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
      c.strokeStyle = rgba(b.trim, .95); c.lineWidth = 2.2; c.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
      c.globalCompositeOperation = 'source-over';
    }
    if (b.roof === 'spire') { const [tx, ty] = proj(b.x + b.w / 2, b.y + b.h / 2, Math.min(b.z + 260, CAM.D * .86)); if ((G.time * 1.2 % 1) < .55) glow(c, tx, ty, 26, '#ff3b3b'); }
    if (b.beacon && (G.time + b.id) % 1.6 < .8) { const [tx, ty] = proj(b.x + b.w / 2, b.y + b.h / 2, Math.min(b.z, CAM.D * .7)); glow(c, tx, ty, 16, '#ff4040', .9); }
  }
}

/* ---------- decor ---------- */
function decoView(L, fn) { const vb = viewBounds(160); L.inView(L.dgrid, vb, d => fn(d)); for (const d of L.big) fn(d); }
function drawDecoLow(c, L) { decoView(L, d => decoLowOne(c, d)); }
function decoLowOne(c, d) {
  {
    switch (d.t) {
      case 'palm': case 'tree': c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(d.x + 6, d.y + 6, 16 * d.s, 12 * d.s, 0, 0, TAU); c.fill(); break;
      case 'park': { c.strokeStyle = 'rgba(240,240,230,.5)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= d.n; i++) { if (d.v) { c.moveTo(d.x + i * 26, d.y); c.lineTo(d.x + i * 26, d.y + 46); } else { c.moveTo(d.x, d.y + i * 26); c.lineTo(d.x + 46, d.y + i * 26); } } c.stroke(); break; }
      case 'fountain': { c.fillStyle = '#b9b2a4'; c.beginPath(); c.arc(d.x, d.y, d.r + 6, 0, TAU); c.fill(); c.fillStyle = '#1d5a78'; c.beginPath(); c.arc(d.x, d.y, d.r, 0, TAU); c.fill(); c.fillStyle = '#c9c2b4'; c.beginPath(); c.arc(d.x, d.y, 8, 0, TAU); c.fill(); break; }
      case 'plane': drawPlane(c, d); break;
      case 'boat': drawBoat(c, d); break;
      case 'dune': { c.fillStyle = 'rgba(120,80,40,.18)'; c.beginPath(); c.ellipse(d.x, d.y, d.rx, d.ry, d.a, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,230,190,.12)'; c.beginPath(); c.ellipse(d.x - d.rx * .2, d.y - d.ry * .3, d.rx * .7, d.ry * .5, d.a, 0, TAU); c.fill(); break; }
      case 'rock': c.fillStyle = '#6b5a47'; c.beginPath(); c.ellipse(d.x, d.y, d.r, d.r * .7, d.a, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.ellipse(d.x - 3, d.y - 3, d.r * .5, d.r * .35, d.a, 0, TAU); c.fill(); break;
      case 'fire': { c.fillStyle = '#3a2a1e'; c.beginPath(); c.arc(d.x, d.y, 13, 0, TAU); c.fill(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.fillStyle = '#5a4535'; c.beginPath(); c.arc(d.x + Math.cos(a) * 13, d.y + Math.sin(a) * 13, 4, 0, TAU); c.fill(); } break; }
      case 'rug': c.fillStyle = d.col; c.fillRect(d.x, d.y, d.w, d.h); c.strokeStyle = 'rgba(255,220,150,.35)'; c.lineWidth = 2; c.strokeRect(d.x + 4, d.y + 4, d.w - 8, d.h - 8); break;
      case 'safe': c.fillStyle = '#3c4048'; c.fillRect(d.x - 12, d.y - 12, 24, 24); c.fillStyle = '#9aa0a8'; c.beginPath(); c.arc(d.x, d.y, 5, 0, TAU); c.fill(); break;
      case 'bags': for (let i = 0; i < 4; i++) { c.fillStyle = ['#c0392b', '#e1a12b', '#8e5a2b', '#d35400'][i]; c.beginPath(); c.arc(d.x + (i % 2) * 14 - 7, d.y + (i >> 1) * 14 - 7, 7, 0, TAU); c.fill(); } break;
      case 'puddle': c.fillStyle = 'rgba(30,20,30,.35)'; c.beginPath(); c.ellipse(d.x, d.y, d.rx, d.ry, d.a, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,140,120,.12)'; c.beginPath(); c.ellipse(d.x - d.rx * .2, d.y - d.ry * .2, d.rx * .5, d.ry * .4, d.a, 0, TAU); c.fill(); break;
      case 'mat': c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(d.x, d.y, d.w, d.h); break;
    }
  }
}
function drawDecoHigh(c, L) {
  decoView(L, d => {
    switch (d.t) {
      case 'palm': {
        const [px, py] = proj(d.x, d.y, 48 * d.s);
        c.strokeStyle = '#6b5236'; c.lineWidth = 4 * d.s; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(px, py); c.stroke();
        c.fillStyle = '#2f5a2c';
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + d.r; c.beginPath(); c.ellipse(px + Math.cos(a) * 13 * d.s, py + Math.sin(a) * 13 * d.s, 14 * d.s, 4.5 * d.s, a, 0, TAU); c.fill(); }
        c.fillStyle = '#3f7538'; c.beginPath(); c.arc(px, py, 5 * d.s, 0, TAU); c.fill(); break;
      }
      case 'tree': { const [px, py] = proj(d.x, d.y, 36 * d.s); c.fillStyle = '#2d4f2b'; c.beginPath(); c.arc(px, py, 18 * d.s, 0, TAU); c.fill(); c.fillStyle = '#3a6537'; c.beginPath(); c.arc(px - 4, py - 4, 11 * d.s, 0, TAU); c.fill(); break; }
      case 'lamp': {
        const [px, py] = proj(d.x, d.y, 36); const hx = px + Math.cos(d.a) * 9, hy = py + Math.sin(d.a) * 9;
        c.strokeStyle = '#4a4d55'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(px, py); c.lineTo(hx, hy); c.stroke();
        d._hx = hx; d._hy = hy; break;
      }
      case 'flood': { const [px, py] = proj(d.x, d.y, 120); c.strokeStyle = '#555a63'; c.lineWidth = 4; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(px, py); c.stroke(); c.fillStyle = '#2a2d33'; c.fillRect(px - 12, py - 6, 24, 12); d._hx = px; d._hy = py; break; }
      case 'crane': drawCrane(c, d); break;
      case 'string': {
        c.strokeStyle = 'rgba(30,25,20,.7)'; c.lineWidth = 1; c.beginPath(); d._p = [];
        for (let i = 0; i < d.pts.length; i++) { const [x, y] = d.pts[i]; const [px, py] = proj(x, y, d.z || 40); if (i) c.lineTo(px, py); else c.moveTo(px, py); d._p.push([px, py]); }
        c.stroke(); break;
      }
      case 'awning': {
        const k = CAM.D / (CAM.D - 30); const X0 = CAM.x + (d.x - CAM.x) * k, Y0 = CAM.y + (d.y - CAM.y) * k, w = d.w * k, h = d.h * k;
        const n = Math.max(2, Math.round(Math.max(w, h) / 9));
        for (let i = 0; i < n; i++) { c.fillStyle = i & 1 ? '#efe6d4' : d.col; if (w > h) c.fillRect(X0 + i * w / n, Y0, w / n + .4, h); else c.fillRect(X0, Y0 + i * h / n, w, h / n + .4); }
        break;
      }
      case 'statue': { const k = d.small ? .55 : 1; c.fillStyle = '#5a4a48'; c.fillRect(d.x - 13 * k, d.y - 13 * k, 26 * k, 26 * k); const [px, py] = proj(d.x, d.y, 60 * k); c.strokeStyle = '#3a1418'; c.lineWidth = 7 * k; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(px, py); c.stroke(); c.fillStyle = '#3a1418'; c.beginPath(); c.arc(px, py, 6 * k, 0, TAU); c.fill(); break; }
      case 'sign': break;
      case 'board': { const [px, py] = proj(d.x, d.y, 22); c.strokeStyle = '#3a3d44'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(px, py); c.stroke(); c.fillStyle = '#f2efe6'; c.fillRect(px - 9, py - 7, 18, 13); c.fillStyle = '#0F6CBD'; c.fillRect(px - 9, py - 7, 18, 3); break; }
    }
  });
}
function drawDecoGlow(c, L) {
  const t = G.time;
  decoView(L, d => {
    switch (d.t) {
      case 'lamp': if (d._hx != null) glow(c, d._hx, d._hy, 12, d.col || '#ffb35c', .9); break;
      case 'flood': if (d._hx != null) glow(c, d._hx, d._hy, 30, '#eaf2ff', 1); break;
      case 'string': if (d._p) for (let i = 0; i < d._p.length; i++) { const [x, y] = d._p[i]; const col = d.cols[i % d.cols.length]; glow(c, x, y, 7, col, .75 + .25 * Math.sin(t * 3 + i)); } break;
      case 'plane': { const a = d.a, cs = Math.cos(a), sn = Math.sin(a), s = d.s; if ((t + d.x) % 1.2 < .15) { glow(c, d.x + cs * 0 - sn * 62 * s, d.y + sn * 0 + cs * 62 * s, 10, '#ff4040'); glow(c, d.x + sn * 62 * s, d.y - cs * 62 * s, 10, '#40ff70'); } break; }
      case 'crane': { const [px, py] = proj(d.x + d.w / 2, d.y, 170); if ((t + d.x * .01) % 1.5 < .7) glow(c, px, py, 14, '#ff4040'); break; }
      case 'boat': if (d.lit) { const cs = Math.cos(d.a), sn = Math.sin(d.a); glow(c, d.x + cs * d.L * .3, d.y + sn * d.L * .3, 14, '#ffe2a8', .8); } break;
      case 'fire': for (let i = 0; i < 3; i++) glow(c, d.x + Math.sin(t * 7 + i) * 3, d.y + Math.cos(t * 5 + i * 2) * 3, 14 + Math.sin(t * 11 + i) * 4, i ? '#ff7a1a' : '#ffd36a', .9); break;
      case 'tear': { const [px, py] = proj(d.x, d.y, 110); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(220,200,255,${.6 + .3 * Math.sin(t * 4)})`; c.lineWidth = 8; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(px, py); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.restore(); glow(c, d.x, d.y, 60, '#b8a8ff', .7); break; }
      case 'fountain': for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * .3; glow(c, d.x + Math.cos(a) * d.r * .7, d.y + Math.sin(a) * d.r * .7, 7, '#9fe8ff', .7); } break;
      case 'sign': {
        const [px, py] = proj(d.x, d.y, d.z || 34); c.save(); c.font = `700 ${d.size || 14}px "Barlow", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const flick = d.flick && Math.sin(t * 23 + d.x) > .85 ? .3 : 1;
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35 * flick; c.fillStyle = d.col; c.lineWidth = 6; c.strokeStyle = d.col; c.strokeText(d.text, px, py);
        c.globalAlpha = flick; c.fillStyle = '#fff'; c.fillText(d.text, px, py); c.globalAlpha = .9 * flick; c.fillStyle = d.col; c.fillText(d.text, px + .5, py + .5);
        c.restore(); break;
      }
    }
  });
}
function drawPlane(c, d) {
  c.save(); c.translate(d.x, d.y); c.rotate(d.a); c.scale(d.s, d.s);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.save(); c.translate(10, 10); planeShape(c); c.restore();
  c.fillStyle = '#e8eaee'; planeShape(c);
  c.fillStyle = '#b8344a'; c.fillRect(-78, -3, 16, 6); c.fillStyle = '#2b3a55'; c.fillRect(50, -4, 10, 8);
  c.restore();
}
function planeShape(c) {
  c.beginPath(); c.ellipse(0, 0, 80, 8, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(12, -6); c.lineTo(-18, -66); c.lineTo(-30, -66); c.lineTo(-10, -6); c.lineTo(-10, 6); c.lineTo(-30, 66); c.lineTo(-18, 66); c.lineTo(12, 6); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-58, -4); c.lineTo(-74, -24); c.lineTo(-80, -24); c.lineTo(-72, -3); c.lineTo(-72, 3); c.lineTo(-80, 24); c.lineTo(-74, 24); c.lineTo(-58, 4); c.closePath(); c.fill();
}
function drawBoat(c, d) {
  c.save(); c.translate(d.x, d.y); c.rotate(d.a); const L = d.L, W = d.W || L * .32;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(4, 5, L / 2, W / 2, 0, 0, TAU); c.fill();
  c.fillStyle = d.col || '#e9e6df'; c.beginPath(); c.moveTo(L / 2, 0); c.quadraticCurveTo(L * .2, -W / 2, -L / 2, -W / 2.2); c.lineTo(-L / 2, W / 2.2); c.quadraticCurveTo(L * .2, W / 2, L / 2, 0); c.fill();
  c.fillStyle = d.deck || '#8a5d3b'; c.fillRect(-L * .4, -W * .3, L * .6, W * .6);
  if (d.roofc) { c.fillStyle = d.roofc; c.fillRect(-L * .25, -W * .32, L * .35, W * .64); }
  c.restore();
}
function drawCrane(c, d) {
  const legs = [[d.x, d.y - 14], [d.x + d.w, d.y - 14], [d.x, d.y + 14], [d.x + d.w, d.y + 14]];
  c.strokeStyle = '#c98b2a'; c.lineWidth = 5;
  for (const [x, y] of legs) { const [px, py] = proj(x, y, 150); c.beginPath(); c.moveTo(x, y); c.lineTo(px, py); c.stroke(); }
  const a = proj(d.x - 40, d.y, 160), b = proj(d.x + d.w + 160, d.y, 160);
  c.strokeStyle = '#d99a33'; c.lineWidth = 9; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  c.strokeStyle = '#8a5f1f'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 12; i++) { const t = i / 12; const p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; c.moveTo(p[0], p[1] - 4); c.lineTo(p[0] + 6, p[1] + 4); } c.stroke();
  const tr = proj(d.x + d.w * .5 + Math.sin(G.time * .2 + d.x) * 60, d.y, 160);
  c.fillStyle = '#3a3d44'; c.fillRect(tr[0] - 10, tr[1] - 10, 20, 20);
}

/* ---------- the city ---------- */
const PAL = {
  downtown: ['#3d5a80', '#46607a', '#2f4858', '#55687d', '#3b4a6b', '#4d5f73'],
  marina: ['#d8cfc0', '#c2b8a8', '#9fb3c8', '#e0dcd2', '#b9c4cf'],
  deira: ['#c9b48f', '#b89f7a', '#d4c3a1', '#a88c6a', '#c7a27c', '#bfa98a'],
  mid: ['#a8a29a', '#8f8a84', '#b5aa98', '#7d8691', '#9c9285'],
  industrial: ['#6f7b85', '#8a7f6e', '#5e6670', '#7a7468'],
  trims: ['#3fe0d0', '#ff4f8b', '#7aa2ff', '#ffb347', '#b37bff']
};
function splitLots(x0, y0, x1, y1, min, R, out) {
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  if ((w <= min * 2 && h <= min * 2) || (w < min * 2 + 1 && h < min * 2 + 1)) { out.push([x0, y0, x1, y1]); return; }
  const cutX = w >= h ? w >= min * 2 + 1 : !(h >= min * 2 + 1);
  if (cutX) { const s = x0 + min + Math.floor(R() * (w - min * 2)); splitLots(x0, y0, s - 1, y1, min, R, out); splitLots(s + 1, y0, x1, y1, min, R, out); }
  else { const s = y0 + min + Math.floor(R() * (h - min * 2)); splitLots(x0, y0, x1, s - 1, min, R, out); splitLots(x0, s + 1, x1, y1, min, R, out); }
}
function buildCity() {
  const MW = 150, MH = 150, L = new Level(MW, MH, { fill: TL.WALK, ambient: '#3d4477', amb: .3, kind: 'city', name: 'Dubai', outT: TL.SAND, seed: 11 });
  const R = rand(2027), pick = a => a[Math.floor(R() * a.length)];
  L.rect(0, 0, 3, MH - 1, TL.WATER); L.rect(4, 0, 4, 83, TL.SAND); L.rect(4, 84, MW - 1, MH - 1, TL.SAND); L.rect(58, 36, MW - 1, 39, TL.WATER);
  L.outT = TL.SAND;
  const VR = [[5, 2, 4, 83], [17, 2, 4, 83], [29, 2, 4, 83], [42, 4, 0, 146], [56, 2, 4, 83], [68, 2, 4, 83], [80, 2, 4, 45], [91, 2, 4, 71], [103, 2, 4, 71], [115, 2, 4, 71], [127, 2, 4, 71], [139, 2, 4, 71]];
  const HR = [[4, 2, 5, 140], [16, 2, 5, 140], [28, 2, 5, 140], [44, 2, 5, 140], [58, 2, 5, 69], [58, 2, 91, 140], [70, 2, 5, 69], [70, 2, 91, 140], [82, 2, 5, 92]];
  L.rv = new Int16Array(MW * MH).fill(-1); L.rh = new Int16Array(MW * MH).fill(-1);
  L.roadsV = VR.map(([x, w, y0, y1]) => ({ x, w, y0, y1 })); L.roadsH = HR.map(([y, w, x0, x1]) => ({ y, w, x0, x1 }));
  L.roadsV.forEach((r, i) => { for (let y = r.y0; y <= r.y1; y++) for (let x = r.x; x < r.x + r.w; x++) { L.set(x, y, TL.ROAD); L.rv[y * MW + x] = i; } });
  L.roadsH.forEach((r, i) => { for (let x = r.x0; x <= r.x1; x++) for (let y = r.y; y < r.y + r.w; y++) { L.set(x, y, TL.ROAD); L.rh[y * MW + x] = i; } });
  // the airport: a terminal and gates on the north apron, a control tower, and a runway that runs on past the city
  L.rect(70, 46, 90, 81, TL.LOT); L.rect(70, 46, 90, 47, TL.WALK);
  L.parked = L.parked || [];
  L.bld(70, 48, 74, 57, 72, { col: '#b9b3a6', roof: 'flat', win: 1, lit: .25 });
  L.deco({ t: 'sign', x: 72 * T, y: 47.7 * T, text: 'P  مواقف', col: '#7ad7ff', size: 14, z: 40 });
  L.bld(76, 48, 90, 53, 120, { col: '#8fa3b8', roofCol: '#6d7686', roof: 'terminal', win: 1, wc1: '#d8f0ff', lit: .65, trim: '#7aa2ff' });
  L.deco({ t: 'sign', x: 83 * T, y: 47.6 * T, text: 'DEPARTURES  المغادرة', col: '#7ad7ff', size: 15, z: 60 });
  const plane = (x, y, a, s) => { L.deco({ t: 'plane', x, y, a, s, big: true }); for (let k = -2; k <= 2; k++) L.obst.push({ x: x + Math.cos(a) * k * 60, y: y + Math.sin(a) * k * 60, r: 20 }); };
  for (const gx of [79, 87]) { const px = gx * T, ny = 53 * T + 34; plane(px, ny + 205, -Math.PI / 2, 2.2); L.deco({ t: 'jet', x: px - 34, y0: 54 * T, y1: ny + 70, big: true }); }
  plane(78.5 * T, 69 * T, 0, 2.2);
  L.bld(71, 66, 72, 67, 640, { col: '#c9ccd3', roof: 'ctower', win: 1, lit: .5 });
  L.deco({ t: 'runway', x0: 70 * T, x1: 90.6 * T, y: 76.5 * T, w: 2.4 * T, big: true });
  L.rect(93, 72, MW - 1, 81, TL.LOT); L.bld(MW - 1, 72, MW - 1, 81, 34, { col: '#9aa3ad', roof: 'fence', tile: TL.FENCE, vert: true });
  L.deco({ t: 'runway', x0: 93 * T, x1: MW * T + 9000, y: 76.5 * T, w: 2.4 * T, big: true });
  for (let x = 96; x < MW - 2; x += 9) { L.deco({ t: 'flood', x: x * T, y: 72.5 * T }); L.light(x * T, 73.5 * T, 320, '#dfe9ff', .5); }
  L.deco({ t: 'flyer', x: MW * T + 8000, x1: 70 * T, y: 76.5 * T, h: 1100, big: true });
  for (const [x, y] of [[75, 55.5], [83, 55.5], [90, 55.5], [75, 71.5], [88, 71.5]]) { L.deco({ t: 'flood', x: x * T, y: y * T }); L.light(x * T, (y + 1) * T, 380, '#dfe9ff', .6); }
  for (let x = 70; x <= 90; x += 3) L.light(x * T + 20, 46.6 * T, 120, '#ffd9a0', .55);
  for (let x = 76; x <= 90; x += 3) L.deco({ t: 'palm', x: x * T + 10, y: 46.25 * T, s: 1, r: x });
  L.parked.push({ x: 88.6 * T, y: 46.8 * T, a: Math.PI, kind: 'taxi' }, { x: 90.1 * T, y: 46.8 * T, a: Math.PI, kind: 'taxi' });
  // the spire block
  const spire = [46, 30, 55, 43];
  const blocks = [], xs = L.roadsV.filter(r => r.y0 <= 30).map(r => [r.x, r.w]).sort((a, b) => a[0] - b[0]), ys = [[4, 2], [16, 2], [28, 2], [44, 2], [58, 2], [70, 2], [82, 2]];
  const xb = []; for (let i = 0; i < xs.length - 1; i++) xb.push([xs[i][0] + xs[i][1], xs[i + 1][0] - 1]); xb.push([xs[xs.length - 1][0] + xs[xs.length - 1][1], MW - 1]);
  const yb = [[0, 3]]; for (let i = 0; i < ys.length - 1; i++) yb.push([ys[i][0] + ys[i][1], ys[i + 1][0] - 1]);
  for (const [x0, x1] of xb) for (const [y0, y1] of yb) {
    if ((x0 >= 70 && x1 <= 90 && y0 >= 46 && y1 <= 81) || (x0 >= 93 && y0 >= 72)) continue;
    if (x0 >= 58 && y0 <= 35 && y1 >= 40) { blocks.push([x0, y0, x1, 35]); blocks.push([x0, 40, x1, y1]); continue; }
    blocks.push([x0, y0, x1, y1]);
  }
  for (const [x0, y0, x1, y1] of blocks) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (x0 === spire[0] && y0 === spire[1]) {
      L.bld(49, 33, 52, 38, 3000, { col: '#7a8ea8', roof: 'spire', win: 1, wc1: '#cfe8ff', lit: .6, trim: '#9fd8ff', beacon: true });
      L.deco({ t: 'fountain', x: 50.5 * T + 20, y: 41 * T, r: 34 });
      L.light(50.5 * T + 20, 41 * T, 180, '#7fdcff', .7);
      for (const [px, py] of [[47, 31], [54, 31], [47, 42], [54, 42]]) L.deco({ t: 'palm', x: px * T + 20, y: py * T + 20, s: 1.1, r: R() * 6 });
      L.deco({ t: 'sign', x: 50.5 * T + 20, y: 39.4 * T, text: 'THE SPIRE  البرج', col: '#9fd8ff', size: 15, z: 46 });
      continue;
    }
    let zone = cx < 17 ? 'marina' : (cx >= 93 && cy >= 40) ? 'downtown' : (cx >= 93 && cx < 128) ? 'mid' : (cx >= 56 && cy < 44) ? 'deira' : (cx >= 29 && cx < 56 && cy < 58) ? 'downtown' : cy >= 70 ? 'industrial' : 'mid';
    const ix0 = x0 + 1, iy0 = y0 + 1, ix1 = x1 - 1, iy1 = y1 - 1;
    if (ix1 < ix0 || iy1 < iy0) continue;
    if (y0 === 0) { // the strip north of the first road
      let x = ix0; while (x <= x1) { const w = 2 + Math.floor(R() * 4), e = Math.min(x1, x + w); L.bld(x, 0, e, 2, 40 + R() * 80, { col: pick(PAL.mid), win: 1 }); x = e + 2; }
      continue;
    }
    if (zone === 'mid' && R() < .16) {
      L.rect(ix0, iy0, ix1, iy1, TL.GRASS);
      for (let i = 0; i < 6; i++) L.deco({ t: R() < .5 ? 'palm' : 'tree', x: (ix0 + .5 + R() * (ix1 - ix0)) * T, y: (iy0 + .5 + R() * (iy1 - iy0)) * T, s: .9 + R() * .4, r: R() * 6 });
      L.rect(ix0, Math.floor(cy), ix1, Math.floor(cy), TL.WALK);
      continue;
    }
    if ((zone === 'mid' && R() < .14) || (zone === 'deira' && R() < .12)) {
      L.rect(ix0, iy0, ix1, iy1, TL.WALK);
      const w = Math.min(4, ix1 - ix0 - 1), h = Math.min(4, iy1 - iy0 - 1), mx = Math.floor((ix0 + ix1 - w) / 2), my = Math.floor((iy0 + iy1 - h) / 2);
      L.bld(mx, my, mx + w, my + h, 70, { col: '#ece4d2', roof: 'dome', win: 0 });
      for (const [qx, qy] of [[mx - .5, my - .5], [mx + w + 1.5, my - .5]]) { L.deco({ t: 'minaret', x: qx * T, y: qy * T, h: 260, big: true }); L.obst.push({ x: qx * T, y: qy * T, r: 10 }); L.light(qx * T, qy * T, 160, '#a8ffcf', .5); }
      L.light((mx + w / 2 + .5) * T, (my + h + 1.5) * T, 220, '#f5ecd2', .6);
      for (let i = 0; i < 4; i++) L.deco({ t: 'palm', x: (ix0 + .5 + (i % 2) * (ix1 - ix0)) * T, y: (iy0 + .5 + (i >> 1) * (iy1 - iy0)) * T, s: 1, r: i });
      continue;
    }
    if (zone === 'industrial' && R() < .35) {
      L.rect(ix0, iy0, ix1, iy1, TL.LOT);
      for (let i = 0; i < 4; i++) { const px = (ix0 + 1 + R() * (ix1 - ix0 - 1)) * T, py = (iy0 + 1 + R() * (iy1 - iy0 - 1)) * T; L.parked = L.parked || []; L.parked.push({ x: px, y: py, a: R() < .5 ? 0 : Math.PI / 2, kind: R() < .5 ? 'van' : 'pickup' }); }
      continue;
    }
    const min = zone === 'deira' ? 2 : zone === 'downtown' ? 3 : zone === 'marina' ? 3 : 2;
    const lots = []; splitLots(ix0, iy0, ix1, iy1, min, R, lots);
    const szr = (x1 === 41 || x0 === 46) && y1 < 82;
    for (const [a, b, c, d] of lots) {
      let z, o = {};
      if (szr || zone === 'downtown') { z = szr ? 900 + R() * 1500 : 500 + R() * 1300; o = { col: pick(PAL.downtown), roof: R() < .85 ? 'glass' : 'flat', win: 1, lit: .45, trim: R() < .4 ? pick(PAL.trims) : null, beacon: z > 800 }; }
      else if (zone === 'marina') { z = 450 + R() * 1000; o = { col: pick(PAL.marina), roof: R() < .5 ? 'glass' : 'flat', win: 1, lit: .5, trim: R() < .2 ? pick(PAL.trims) : null, beacon: z > 800 }; }
      else if (zone === 'deira') { z = 32 + R() * 60; o = { col: pick(PAL.deira), roof: 'flat', win: z > 50 ? 1 : 0, lit: .5, wc1: '#ffcf7a' }; }
      else if (zone === 'industrial') { z = 36 + R() * 30; o = { col: pick(PAL.industrial), roof: 'ware' }; }
      else { z = 90 + R() * 260; o = { col: pick(PAL.mid), roof: 'flat', win: 1, lit: .4 }; }
      L.bld(a, b, c, d, z, o);
      if (zone === 'deira' && R() < .4) L.deco({ t: 'barjeel', x: (a + .5 + R() * (c - a)) * T, y: (b + .5 + R() * (d - b)) * T, z, big: true });
      if (zone === 'deira' && R() < .55) {
        const cols = ['#ff4f8b', '#3fe0d0', '#ffd23f', '#7aa2ff', '#9dff6a'];
        const col = pick(cols); const sx = (a + c + 1) / 2 * T, sy = (d + 1) * T + 6;
        if (L.get(a, d + 1) === TL.WALK) { L.light(sx, sy + 14, 110, col, .55); if (R() < .6) L.deco({ t: 'sign', x: sx, y: sy, text: pick(['GOLD  ذهب', 'SPICES  بهارات', 'EXCHANGE  صرافة', 'TAILOR  خياط', 'MOBILES', 'KARAK  كرك', 'PERFUME  عطور', 'CARGO  شحن']), col, size: 12, z: 26, flick: R() < .2 }); }
      }
    }
  }
  // street lamps
  const lampAt = (tx, ty, a, col = '#ffb35c') => { if (L.get(tx, ty) !== TL.WALK) return; const x = (tx + .5) * T - Math.cos(a) * 12, y = (ty + .5) * T - Math.sin(a) * 12; L.deco({ t: 'lamp', x, y, a, col }); L.light(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 170, col, .72); };
  for (const r of L.roadsV) for (let y = r.y0 + 1; y <= r.y1; y += 4) { if (r.w === 4) { if (y < 84) { lampAt(r.x - 1, y, 0, '#dfe8ff'); lampAt(r.x + 4, y, Math.PI, '#dfe8ff'); } else L.light((r.x + 2) * T, y * T, 150, '#dfe8ff', .5); continue; } lampAt(r.x - 1, y, 0); lampAt(r.x + r.w, y + 2, Math.PI); }
  for (const r of L.roadsH) for (let x = r.x0 + 2; x <= r.x1; x += 4) { lampAt(x, r.y - 1, Math.PI / 2); lampAt(x + 2, r.y + r.w, -Math.PI / 2); }
  const palmAt = (tx, ty) => { if (L.get(tx, ty) === TL.WALK) L.deco({ t: 'palm', x: (tx + .5) * T, y: (ty + .5) * T, s: 1 + R() * .2, r: R() * 6 }); };
  for (const r of L.roadsH) if ([16, 28, 44].includes(r.y)) for (let x = r.x0 + 4; x <= r.x1; x += 4) { palmAt(x, r.y - 1); palmAt(x - 2, r.y + r.w); }
  for (let y = 3; y < 82; y += 4) { palmAt(41, y); palmAt(46, y); }
  const piers = []; for (let y = 2 * T; y < 82 * T; y += 160) { if (L.rh[Math.floor(y / T) * MW + 44] >= 0 || L.rh[Math.floor((y + 20) / T) * MW + 44] >= 0 || L.rh[Math.floor((y - 20) / T) * MW + 44] >= 0) continue; piers.push(y); L.obst.push({ x: 44 * T, y, r: 6 }); }
  L.deco({ t: 'metro', x: 44 * T, y0: 2 * T, y1: 82 * T, h: 110, piers, stations: [22 * T, 52 * T], big: true });
  // desert
  const ridge = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y += 3) for (let x = x0; x <= x1; x += 3) { const ex = Math.min(x1, x + 2), ey = Math.min(y1, y + 2); L.bld(x, y, ex, ey, 90 + R() * 260, { col: pick(['#8a6a48', '#9a7652', '#7a5c40']), roof: 'ridge' }); } };
  ridge(4, MH - 4, MW - 1, MH - 1); ridge(MW - 4, 84, MW - 1, MH - 5);
  for (let i = 0; i < 420; i++) { const x = (5 + R() * (MW - 12)) * T, y = (85 + R() * (MH - 92)) * T; if (Math.abs(x - 44 * T) < 90) continue; L.deco({ t: R() < .8 ? 'dune' : 'rock', x, y, rx: 60 + R() * 120, ry: 20 + R() * 40, r: 8 + R() * 10, a: R() * .6 - .3 }); }
  for (let x = 6; x < MW; x += 14) for (let y = 86; y < MH; y += 12) L.light(x * T, y * T, 760, '#5b6aa6', .26);
  for (const [x, y] of [[70, 110], [110, 100], [30, 125], [95, 132]]) { L.deco({ t: 'fire', x: x * T, y: y * T }); L.bld(x - 3, y - 2, x - 2, y - 1, 30, { col: '#c8a878', roof: 'tent', tile: TL.CRATE }); }
  for (let y = 0; y < MH; y += 14) L.light(1 * T, y * T, 500, '#3b5a8f', .35);
  // the camp
  L.bld(22, 90, 23, 91, 30, { col: '#c8a878', roof: 'tent', tile: TL.CRATE });
  L.deco({ t: 'fire', x: 25.5 * T, y: 91 * T }); L.mark('camp', 25, 92); L.mark('fire', 25, 91);
  // marina water traffic
  for (let i = 0; i < 6; i++) L.deco({ t: 'boat', x: 1.6 * T, y: (8 + i * 13) * T, a: Math.PI / 2, L: 70 + R() * 50, W: 22, lit: true, col: '#f2efe8' });
  for (let i = 0; i < 4; i++) L.deco({ t: 'boat', x: (62 + i * 9) * T, y: 37.8 * T, a: R() < .5 ? 0 : Math.PI, L: 46, W: 16, lit: true, col: '#8a5d3b', deck: '#6e4a2f', roofc: '#c94f3a' });
  // police posts and drop points
  L.posts = [{ x: 30 * T, y: 24 * T, cx: 31.5 * T, cy: 23.4 * T, a: -Math.PI / 2 }, { x: 62 * T, y: 45 * T, cx: 61.4 * T, cy: 46.5 * T, a: 0 }, { x: 69 * T, y: 22 * T, cx: 70.5 * T, cy: 22.6 * T, a: -Math.PI / 2 }, { x: 44 * T, y: 64 * T, cx: 41.5 * T, cy: 63.4 * T, a: Math.PI / 2 }];
  L.drops = [
    { x: 62.5 * T, y: 17 * T, px: 62.5 * T, py: 18.6 * T, who: 'shop', name: 'Deira' },
    { x: 18 * T, y: 52 * T, px: 16.4 * T, py: 52 * T, who: 'cafe', name: 'Marina' }
  ];
  buildGraph(L);
  return L;
}
function buildGraph(L) {
  const nodes = [], key = new Map();
  L.roadsV.forEach((v, vi) => L.roadsH.forEach((h, hi) => {
    if (h.y >= v.y0 && h.y + h.w - 1 <= v.y1 && v.x >= h.x0 && v.x + v.w - 1 <= h.x1) {
      const n = { id: nodes.length, vi, hi, x: (v.x + v.w / 2) * T, y: (h.y + h.w / 2) * T, vw: v.w, hw: h.w, nb: [null, null, null, null] };
      nodes.push(n); key.set(vi + ':' + hi, n);
    }
  }));
  L.roadsV.forEach((v, vi) => { const a = nodes.filter(n => n.vi === vi).sort((p, q) => p.y - q.y); for (let i = 0; i < a.length - 1; i++) { a[i].nb[2] = a[i + 1].id; a[i + 1].nb[0] = a[i].id; } });
  L.roadsH.forEach((h, hi) => { const a = nodes.filter(n => n.hi === hi).sort((p, q) => p.x - q.x); for (let i = 0; i < a.length - 1; i++) { a[i].nb[1] = a[i + 1].id; a[i + 1].nb[3] = a[i].id; } });
  L.nodes = nodes;
}

/* ---------- Chapter 2: the marina and the yacht ---------- */
function buildMarina() {
  const L = new Level(48, 32, { fill: TL.WATER, outT: TL.WATER, ambient: '#353d75', amb: .24, kind: 'marina', name: 'Dubai Marina', under: TL.DECK, seed: 5, floorCol: '#d8d0c0' });
  const R = rand(51);
  L.rect(0, 0, 47, 6, TL.WALK);
  let x = 0; while (x < 48) { const w = 4 + Math.floor(R() * 4), e = Math.min(47, x + w - 1); L.bld(x, 0, e, 1, 220 + R() * 180, { col: PAL.marina[Math.floor(R() * 5)], roof: 'glass', win: 1, lit: .55, trim: R() < .4 ? PAL.trims[Math.floor(R() * 5)] : null, beacon: true }); x = e + 2; }
  for (let i = 1; i < 48; i += 6) L.deco({ t: 'palm', x: i * T + 20, y: 2.6 * T, s: 1, r: R() * 6 });
  for (let i = 3; i < 48; i += 6) { L.deco({ t: 'lamp', x: i * T + 20, y: 6.3 * T, a: -Math.PI / 2, col: '#ffd59a' }); L.light(i * T + 20, 5.6 * T, 170, '#ffc77a', .7); }
  L.rect(0, 7, 47, 7, TL.RAIL); L.rect(8, 7, 10, 7, TL.DECK); L.rect(8, 8, 10, 28, TL.DECK);
  for (let y = 9; y <= 27; y += 4) L.light(9.5 * T, y * T, 120, '#ffcf8a', .55);
  // the hull
  const span = y => y === 10 || y === 24 ? [17, 39] : y === 11 || y === 23 ? [15, 41] : [14, 43];
  for (let y = 10; y <= 24; y++) { const [a, b] = span(y); L.rect(a, y, b, y, TL.DECK); }
  for (const [y, e] of [[13, 44], [14, 45], [15, 46], [16, 46], [17, 46], [18, 46], [19, 46], [20, 45], [21, 44]]) L.rect(44, y, e, y, TL.DECK);
  const rails = [];
  for (let y = 9; y <= 25; y++) for (let x2 = 13; x2 <= 47; x2++) if (L.get(x2, y) === TL.DECK && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => L.get(x2 + dx, y + dy) === TL.WATER)) rails.push([x2, y]);
  rails.forEach(([a, b]) => L.set(a, b, TL.RAIL));
  L.rect(11, 16, 13, 17, TL.DECK); L.set(14, 16, TL.DECK); L.set(14, 17, TL.DECK);
  L.runs(TL.RAIL, 16, { col: '#e9e6e0', roof: 'rail' });
  // cabin
  L.rect(21, 15, 37, 19, TL.FLOOR);
  const W = (a, b, c, d) => L.wall(a, b, c, d, 50, '#f2f0ea', { roof: 'cabin' });
  W(20, 14, 28, 14); W(30, 14, 38, 14); W(20, 20, 28, 20); W(30, 20, 38, 20); W(20, 15, 20, 19); W(38, 15, 38, 16); W(38, 18, 38, 19);
  W(25, 15, 25, 16); W(25, 18, 25, 19); W(33, 15, 33, 16); W(33, 18, 33, 19);
  L.door(29, 14, { col: '#d9d4c8' }); L.door(29, 20, { col: '#d9d4c8' }); L.door(38, 17, { vert: true, col: '#d9d4c8' });
  L.door(25, 17, { vert: true, locked: true, key: 'card', col: '#7a5236' }); L.door(33, 17, { vert: true, col: '#d9d4c8' });
  L.deco({ t: 'rug', x: 26 * T + 4, y: 15 * T + 4, w: 7 * T - 8, h: 5 * T - 8, col: '#304a6b' });
  L.bld(21, 15, 22, 16, 14, { col: '#e8e2d6', roof: 'bed', tile: TL.CRATE });
  L.bld(27, 18, 28, 18, 14, { col: '#3b5a7a', roof: 'sofa', tile: TL.CRATE });
  L.bld(31, 16, 31, 16, 14, { col: '#3b5a7a', roof: 'sofa', tile: TL.CRATE });
  L.bld(35, 15, 37, 15, 16, { col: '#3a3f48', roof: 'desk', tile: TL.CRATE });
  L.light(23 * T, 17.5 * T, 120, '#ffd9a0', .55); L.light(29.5 * T, 17.5 * T, 190, '#ffe6bf', .75); L.light(36 * T, 17.5 * T, 130, '#8fc8ff', .6);
  // deck furniture
  for (const [a, b] of [[18, 11], [18, 23], [21, 11], [21, 23]]) L.bld(a, b, a + 1, b, 10, { col: '#ece6da', roof: 'sofa', tile: TL.CRATE });
  L.bld(41, 13, 41, 13, 24, { col: '#9a6a43', roof: 'crate', tile: TL.CRATE }); L.bld(41, 21, 41, 21, 24, { col: '#9a6a43', roof: 'crate', tile: TL.CRATE });
  L.bld(16, 18, 16, 18, 24, { col: '#9a6a43', roof: 'crate', tile: TL.CRATE });
  for (const [lx2, ly] of [[17, 10.6], [24, 10.6], [31, 10.6], [38, 10.6], [17, 24.4], [24, 24.4], [31, 24.4], [38, 24.4], [44, 17]]) L.light(lx2 * T, ly * T, 150, '#ffd08a', .62);
  const pts = []; for (let i = 15; i <= 42; i += 1.5) pts.push([i * T, 10.2 * T]);
  L.deco({ t: 'string', pts, cols: ['#ffe2a8', '#ffcf7a'], z: 44 });
  const pts2 = []; for (let i = 15; i <= 42; i += 1.5) pts2.push([i * T, 24.8 * T]);
  L.deco({ t: 'string', pts: pts2, cols: ['#ffe2a8', '#ffcf7a'], z: 44 });
  L.deco({ t: 'sign', x: 30 * T, y: 25.6 * T, text: 'SERENADE', col: '#e9dcc2', size: 9, z: 6, mount: 'paint', face: [0, 1] });
  // other boats
  for (let i = 0; i < 4; i++) L.deco({ t: 'boat', x: (4 + i * 1.2) * T, y: (12 + i * 5) * T, a: Math.PI / 2, L: 90, W: 28, lit: true });
  L.deco({ t: 'boat', x: 30 * T, y: 29 * T, a: 0, L: 200, W: 54, lit: true, roofc: '#26364d' });
  L.mark('start', 1, 4); L.mark('exit', 1, 3); L.mark('gang', 12, 16); L.mark('card', 36, 16); L.mark('phone', 22, 17); L.mark('noor', 15, 20); L.mark('noorOut', 2, 5);
  L.guards = [
    { route: [[4, 5], [14, 5]], look: true },
    { route: [[9, 12], [9, 21]] },
    { route: [[17, 12], [17, 22]] },
    { route: [[19, 12], [41, 12], [41, 22], [19, 22]] },
    { route: [[27, 17], [31, 17]], light: false },
    { route: [[43, 15], [43, 19]] }
  ];
  return L;
}

/* ---------- Chapter 3: the souk ---------- */
function buildSouk() {
  const L = new Level(56, 34, { fill: TL.MARKET, outT: TL.BLD, ambient: '#5e4f7c', amb: .32, kind: 'souk', name: 'Deira', under: TL.MARKET, seed: 9, walkCol: '#9a8f80' });
  const R = rand(77), pick = a => a[Math.floor(R() * a.length)];
  L.rect(0, 0, 55, 2, TL.WATER); L.rect(0, 3, 55, 3, TL.RAIL); L.rect(0, 4, 55, 5, TL.WALK);
  L.rect(47, 0, 51, 3, TL.DECK);
  L.runs(TL.RAIL, 16, { col: '#9a8468', roof: 'rail' });
  L.rect(0, 31, 55, 33, TL.BLD); for (let x = 0; x < 56; x += 7) L.bld(x, 31, Math.min(55, x + 6), 33, 60 + R() * 40, { col: pick(PAL.deira), roof: 'souk', noTile: true });
  const cols = [[2, 8], [11, 17], [20, 27], [30, 36], [39, 45], [48, 53]], rows = [[6, 11], [14, 19], [22, 27]];
  const souk = ['#b9895a', '#a6774d', '#c49a6c', '#9b6e47', '#b07f55'];
  for (const [x0, x1] of cols) for (const [y0, y1] of rows) {
    const lots = []; splitLots(x0, y0, x1, y1, 2, R, lots);
    for (const [a, b, c, d] of lots) {
      L.bld(a, b, c, d, 44 + R() * 40, { col: pick(souk), roof: 'souk', win: 0 });
      if (R() < .55) { const ac = pick(['#c0392b', '#1f7a8c', '#d68910', '#7d3c98', '#2e86c1']); if (L.get(a, d + 1) === TL.MARKET) L.deco({ t: 'awning', x: a * T, y: (d + 1) * T, w: (c - a + 1) * T, h: 14, col: ac }); else if (L.get(a, b - 1) === TL.MARKET) L.deco({ t: 'awning', x: a * T, y: b * T - 14, w: (c - a + 1) * T, h: 14, col: ac }); }
      if (R() < .5) { const lc2 = pick(['#ffb35c', '#ff7a5c', '#ffd36a', '#ff5fa2']); if (L.get(a, d + 1) === TL.MARKET) L.light((a + c + 1) / 2 * T, (d + 1.6) * T, 90, lc2, .55); }
    }
  }
  // stalls in the alleys (always leave a walkable lane)
  const alleyRows = [[12, 13], [20, 21], [28, 30]], alleyCols = [[9, 10], [18, 19], [28, 29], [37, 38], [46, 47]];
  for (const [r0] of alleyRows) for (let x = 3; x < 53; x++) if (R() < .1 && L.get(x, r0) === TL.MARKET && !alleyCols.some(([c0, c1]) => x >= c0 - 1 && x <= c1 + 1)) L.bld(x, r0, x, r0, 26, { col: pick(['#c0392b', '#1f7a8c', '#d68910', '#2e86c1']), roof: 'stall', tile: TL.CRATE });
  for (const [c0] of alleyCols) for (let y = 7; y < 28; y++) if (R() < .1 && L.get(c0, y) === TL.MARKET && !alleyRows.some(([r0, r1]) => y >= r0 - 1 && y <= r1 + 1)) L.bld(c0, y, c0, y, 26, { col: pick(['#c0392b', '#1f7a8c', '#d68910', '#2e86c1']), roof: 'stall', tile: TL.CRATE });
  for (let i = 0; i < 14; i++) { const x = 3 + Math.floor(R() * 50), y = pick([12, 13, 20, 21, 28, 29]); if (L.get(x, y) === TL.MARKET) L.deco({ t: 'bags', x: x * T + 20, y: y * T + 20 }); }
  // string lights and their glow
  const bulbs = ['#ffd36a', '#ff7aa8', '#7fe8ff', '#ffb35c'];
  for (const [r0, r1] of alleyRows) { const pts = []; for (let x = 1; x < 55; x += 1.25) pts.push([x * T, (r0 + (r1 - r0 + 1) / 2) * T + Math.sin(x) * 6]); L.deco({ t: 'string', pts, cols: bulbs, z: 62 }); for (let x = 2; x < 55; x += 5) L.light(x * T, (r0 + 1) * T, 120, x % 10 < 5 ? '#ffc070' : '#ff8fb5', .5); }
  for (const [c0, c1] of alleyCols) { const pts = []; for (let y = 4; y < 31; y += 1.25) pts.push([(c0 + (c1 - c0 + 1) / 2) * T + Math.sin(y) * 6, y * T]); L.deco({ t: 'string', pts, cols: bulbs, z: 62 }); for (let y = 8; y < 30; y += 6) L.light((c0 + 1) * T, y * T, 110, '#ffc070', .45); }
  for (let x = 2; x < 55; x += 6) L.light(x * T, 4.8 * T, 140, '#ffd59a', .55);
  L.deco({ t: 'boat', x: 45 * T, y: 1.3 * T, a: 0, L: 120, W: 40, lit: true, col: '#8a5d3b', deck: '#6e4a2f', roofc: '#b4432f' });
  L.light(49 * T, 1.5 * T, 160, '#ffe2a8', .7);
  L.deco({ t: 'sign', x: 49.5 * T, y: 3.6 * T, text: 'ABRA', col: '#ffd36a', size: 14, z: 30 });
  L.deco({ t: 'sign', x: 5 * T, y: 30.4 * T, text: 'SPICE SOUK', col: '#ff7a5c', size: 14, z: 40 });
  L.mark('start', 5, 29); L.mark('imran', 2, 29); L.mark('dock', 49, 2); L.mark('cp', 29, 20); L.mark('noor', 49, 1);
  L.guards = [
    { route: [[2, 12], [26, 12]] }, { route: [[18, 5], [18, 27]] }, { route: [[30, 20], [52, 20]] },
    { route: [[37, 5], [37, 27]] }, { route: [[30, 4], [53, 4]] }, { route: [[46, 13], [46, 27]] }, { route: [[11, 20], [27, 21]] }
  ];
  return L;
}

/* ---------- the dhow wharf at Al Ras: cargo stacks between the creek and the street ---------- */
function buildWharf() {
  const L = new Level(52, 36, { fill: TL.LOT, outT: TL.BLD, ambient: '#3f4a78', amb: .26, kind: 'port', name: 'Dhow Wharf', under: TL.LOT, seed: 21, floorCol: '#b9ad98' });
  const R = rand(4242), pick = a => a[Math.floor(R() * a.length)];
  L.rect(0, 0, 51, 4, TL.WATER); L.rect(0, 5, 51, 5, TL.RAIL); L.rect(0, 6, 51, 7, TL.DECK);
  L.rect(3, 5, 5, 5, TL.DECK);
  L.runs(TL.RAIL, 14, { col: '#7a6a55', roof: 'rail' });
  // the fence and gate onto the street
  L.rect(0, 29, 51, 29, TL.FENCE); L.rect(24, 29, 27, 29, TL.WALK);
  L.runs(TL.FENCE, 30, { col: '#8e959e', roof: 'fence' });
  L.rect(0, 30, 51, 31, TL.WALK); L.rect(0, 32, 51, 35, TL.ROAD);
  // cargo: tall stacks of containers and low pallets of sacks, tyres and crates to hide behind
  const cc = ['#8a3b2a', '#2e5f8a', '#b8862b', '#3a7a55', '#6e3f8a', '#a39a88'], wood = ['#8a6a43', '#7a5a38', '#9a7a4e', '#6e5a40'];
  const cols = [[3, 6], [9, 12], [15, 18], [21, 24], [27, 30], [33, 36], [39, 42], [45, 48]], rows = [[10, 12], [15, 17], [20, 22], [25, 26]];
  for (const [y0, y1] of rows) for (const [x0, x1] of cols) {
    if (y0 === 25 && x0 >= 21 && x0 <= 27) continue;   // leave the yard by the gate open
    if (R() < .16) continue;
    if (R() < .45) L.bld(x0, y0, x1, y1, 52 * (R() < .4 ? 2 : 1), { col: pick(cc), roof: 'container', split: true, tile: TL.BLD });
    else { const lots = []; splitLots(x0, y0, x1, y1, 1, R, lots); for (const [a, b, c, d] of lots) if (R() < .8) L.bld(a, b, c, d, 18 + R() * 14, { col: pick(wood), roof: 'crate', tile: TL.CRATE }); }
  }
  for (const [x, y] of [[8, 8], [20, 8], [31, 8], [43, 8], [14, 19], [38, 24], [26, 23], [22, 27], [30, 27], [10, 27], [44, 27]]) L.bld(x, y, x, y, 22, { col: pick(wood), roof: 'crate', tile: TL.CRATE });
  // dhows along the quay, lights, signs
  [[9, '#8a5d3b', '#b4432f'], [20, '#7a4f33', '#2f6a8a'], [32, '#8e6440', '#c9a227'], [44, '#6e4a2f', '#8a3b2a']].forEach(([x, col, roofc]) => L.deco({ t: 'boat', x: x * T, y: 2.2 * T, a: 0, L: 300, W: 70, lit: true, col, deck: '#5e3f28', roofc }));
  L.deco({ t: 'boat', x: 4 * T, y: 4 * T, a: 0, L: 90, W: 32, col: '#6e5a40', deck: '#5a4630', roofc: '#2f6a8a' });
  for (let x = 3; x < 51; x += 6) L.light(x * T, 6.6 * T, 140, '#ffcf8a', .55);
  for (const [x, y] of [[13.5, 14], [37.5, 14], [25.5, 19.5], [8, 24], [43, 24]]) { L.deco({ t: 'flood', x: x * T, y: y * T }); L.light(x * T, y * T, 260, '#e6eeff', .7); L.obst.push({ x: x * T, y: y * T, r: 8 }); }
  for (let x = 2; x < 51; x += 8) L.light(x * T, 31 * T, 120, '#ffb35c', .5);
  L.deco({ t: 'sign', x: 25.5 * T, y: 29.6 * T, text: 'AL RAS WHARF  ميناء', col: '#ffd36a', size: 13, z: 40 });
  L.deco({ t: 'sign', x: 9 * T, y: 5.6 * T, text: 'NO 4 BERTH', col: '#9fe0ff', size: 11, z: 28 });
  L.mark('start', 4, 6); L.mark('mid', 25, 18); L.mark('gate', 25.5, 28); L.mark('exit', 25.5, 32); L.mark('imran', 25.5, 30); L.mark('edge', 25.5, 7);
  L.guards = [
    { route: [[8, 13], [8, 24]] }, { route: [[14, 7], [40, 7]] }, { route: [[19, 9], [19, 27]], kind: 'runner' }, { route: [[44, 13], [44, 23]], kind: 'runner' },
    { route: [[31, 13], [31, 23]] }, { route: [[49, 7]], kind: 'spotter', a: Math.PI * .85 }, { route: [[2, 18], [13, 18]], knife: true }, { route: [[36, 19], [48, 19]] },
    { route: [[25, 24], [25, 9]], kind: 'spotter' }
  ];
  return L;
}

/* ---------- Chapter 5: Jebel Ali port ---------- */
// Jebel Ali at 05:20: one readable way through. The hole in the west fence, the quay lane under the cranes, the amber
// lane up the middle to the office's front door. Kesar Freight's office has three rooms: a low vestibule, the dispatch
// hall with its pillars, and Kesar's office through the amber door, with a window (a low sill) looking south over the
// yard to the west gate, where Noor waits with the car
function buildPort() {
  const L = new Level(44, 30, { fill: TL.LOT, outT: TL.DIRT, ambient: '#465184', amb: .24, kind: 'port', name: 'Jebel Ali', under: TL.LOT, seed: 3, floorCol: '#c4bdb0' });
  const R = rand(808), pick = a => a[Math.floor(R() * a.length)];
  // the fence and its two ways in: the hole at 2, 22 and the gate at 2, 12-13; the road outside it, and the water
  L.rect(0, 0, 1, 25, TL.DIRT); L.rect(0, 0, 43, 0, TL.DIRT);
  L.rect(2, 1, 2, 24, TL.FENCE); L.rect(2, 1, 43, 1, TL.FENCE);
  L.rect(0, 26, 43, 29, TL.WATER); L.rect(0, 25, 43, 25, TL.RAIL);
  L.set(2, 22, TL.DIRT);
  L.set(2, 12, TL.DIRT); L.set(2, 13, TL.DIRT);
  L.runs(TL.FENCE, 34, { col: '#9aa3ad', roof: 'fence' });
  L.runs(TL.RAIL, 14, { col: '#8a8f98', roof: 'rail' });
  // the office
  L.rect(15, 3, 27, 8, TL.FLOOR); L.rect(25, 3, 27, 8, TL.CARPET);
  const W = (a, b, c, d, h) => L.wall(a, b, c, d, h || 54, '#d9d3c4', { roof: h ? 'wall' : 'owall', col: '#cfc8b8' });
  W(14, 2, 28, 2); W(14, 3, 14, 9); W(28, 3, 28, 9); W(14, 9, 16, 9); W(18, 9, 24, 9);
  W(25, 9, 27, 9, 8);                                                // Kesar's window: a low sill you see over
  W(19, 3, 19, 4, 17); W(19, 7, 19, 8, 17);                          // the vestibule's low partition, the archway at 19, 5-6
  W(24, 3, 24, 4); W(24, 6, 24, 8);                                  // the hall | Kesar's office, his door at 24, 5
  L.door(17, 9, { col: '#5a5f68' }); L.door(24, 5, { vert: true, floor: TL.CARPET });
  // the vestibule: a counter, and the night man's desk against the north wall
  L.bld(17, 3, 18, 3, 14, { col: '#6b5a4a', roof: 'counter', tile: TL.CRATE });
  L.bld(15, 3, 16, 3, 15, { col: '#4a4038', roof: 'desk', tile: TL.CRATE });     // the night man's desk: he's dozed off at it
  // the hall: two pillars and a desk of screens against the north wall
  L.bld(21, 4, 21, 4, 54, { col: '#bdb6a6', roof: 'pillar', tile: TL.BLD });
  L.bld(21, 7, 21, 7, 54, { col: '#bdb6a6', roof: 'pillar', tile: TL.BLD });
  L.bld(22, 3, 23, 3, 16, { col: '#3a3f48', roof: 'desk', tile: TL.CRATE });
  // Kesar's office: his desk (the passport), the side table (the laptop), the sofa
  L.bld(26, 3, 27, 3, 16, { col: '#5a3b26', roof: 'desk', tile: TL.CRATE });
  L.bld(27, 5, 27, 6, 16, { col: '#4a3020', roof: 'desk', tile: TL.CRATE });
  L.bld(25, 8, 25, 8, 14, { col: '#7d8a99', roof: 'sofa', tile: TL.CRATE });
  L.deco({ t: 'rug', x: 25.2 * T, y: 4.2 * T, w: 2.6 * T, h: 3 * T, col: '#5a1f2a' });
  L.light(17 * T, 6 * T, 90, '#f4efe2', .5);                         // the vestibule
  L.light(22 * T, 5.5 * T, 170, '#e8eeff', .75);                    // the hall
  L.light(26.5 * T, 4.4 * T, 120, '#ffd59a', .7);                   // Kesar's desk lamp
  L.light(26.5 * T, 8.4 * T, 110, '#dfe6ff', .5);                   // the window side
  L.light(26.5 * T, 3.9 * T, 34, '#ffcf6a', .6);                    // gold on the passport
  L.light(19.5 * T, 6 * T, 46, '#ffb347', .5); L.light(24 * T, 5.5 * T, 46, '#ffb347', .55);   // amber: the archway, his door
  L.deco({ t: 'sign', x: 21.5 * T, y: 10 * T, text: 'KESAR FREIGHT', col: '#ffb347', size: 14, z: 38, mount: 'wall', face: [0, 1] });   // on the office's front
  L.deco({ t: 'sign', x: 24 * T, y: 4.5 * T, text: 'K. KESAR', col: '#ffb347', size: 5, z: 20, mount: 'wall', face: [-1, 0], style: 'plaque' });   // a plaque beside his door
  // the yard: two rows of containers with the amber lane (16-18) clear up the middle, the west road (10-11) clear
  // from the gate to the office, the lane along the fence (3-4) and the quay lane (21-24)
  const cc = ['#b23a2e', '#2e6fb2', '#d18a2b', '#3a8a5a', '#7a3fa0', '#c9c3b5', '#1f5f7a', '#a33f6b'];
  for (const [y0, y1] of [[13, 14], [17, 18]]) for (const [x0, x1] of [[5, 9], [10, 14], [20, 24], [26, 30], [32, 36], [38, 41]])
    L.bld(x0, y0, x1, y1, (R() < .45 ? 2 : 1) * 52, { col: pick(cc), roof: 'container', split: true, tile: TL.BLD });
  for (const [x0, y0, x1, y1] of [[30, 3, 34, 4], [30, 6, 34, 7], [36, 3, 40, 4], [5, 3, 9, 4], [5, 6, 9, 7]]) L.bld(x0, y0, x1, y1, 52 * (R() < .5 ? 2 : 1), { col: pick(cc), roof: 'container', tile: TL.BLD });
  // crates: cover along the quay lane and the middle row
  for (const [x, y] of [[9, 21], [14, 21], [23, 21], [29, 21], [35, 21], [18, 16], [26, 16]]) L.bld(x, y, x, y, 22, { col: '#9a6a43', roof: 'crate', tile: TL.CRATE });
  // the landmarks: two floodlights, two cranes on the quay and the ship
  for (const [x, y] of [[8, 11.6], [37, 19.6]]) { L.deco({ t: 'flood', x: x * T, y: y * T }); L.light(x * T, y * T, 280, '#e6eeff', .85); L.obst.push({ x: x * T, y: y * T, r: 8 }); }
  for (const [x, w] of [[8, 200], [27, 200]]) { L.deco({ t: 'crane', x: x * T, y: 24.6 * T, w, big: true }); L.obst.push({ x: x * T, y: 24.6 * T - 14, r: 7 }, { x: x * T + w, y: 24.6 * T - 14, r: 7 }); }
  L.deco({ t: 'boat', x: 22 * T, y: 28.2 * T, a: 0, L: 1100, W: 110, col: '#283244', deck: '#3a2f2a', lit: true, big: true });
  // the way: amber work lights from the hole along the quay, up the middle lane to the front door
  for (const [x, y] of [[5, 23], [10, 23], [15, 23], [17, 19.5], [17, 15.8], [17, 12], [17, 10]]) L.light(x * T, y * T, 95, '#ffb347', .55);
  for (let x = 4; x < 43; x += 6) L.light(x * T, 24.4 * T, 110, '#ffcf8a', .45);
  L.light(3.5 * T, 12.5 * T, 120, '#ffcf8a', .5);                   // the gate
  L.mark('noor', 0, 21); L.mark('hole', 2, 22); L.mark('start', 3, 22); L.mark('car', 0, 12); L.mark('gate', 3, 12);
  L.mark('door', 17, 9); L.mark('inside', 17, 8); L.mark('passport', 26, 4); L.mark('laptop', 26, 5); L.mark('window', 26, 8);
  L.mark('road', 12, 10); L.mark('night', 15, 4);
  // the night shift: one on the quay, one with a torch across the middle lane; the night man in the vestibule is the chapter's
  L.guards = [{ route: [[5, 23], [40, 23]] }, { route: [[5, 15], [37, 15]] }];
  return L;
}

/* ---------- minimap image ---------- */
function miniImage(L) {
  const c = document.createElement('canvas'); c.width = L.w; c.height = L.h; const g = c.getContext('2d'), im = g.createImageData(L.w, L.h);
  const col = { [TL.ROAD]: [92, 96, 110], [TL.WALK]: [58, 60, 70], [TL.BLD]: [26, 28, 36], [TL.WATER]: [24, 70, 104], [TL.SAND]: [120, 100, 66], [TL.GRASS]: [40, 80, 44], [TL.DECK]: [120, 84, 54], [TL.FLOOR]: [110, 106, 98], [TL.MARKET]: [100, 84, 64], [TL.CRATE]: [70, 54, 40], [TL.LOT]: [66, 68, 76], [TL.RAIL]: [90, 90, 96], [TL.DIRT]: [80, 66, 52], [TL.CARPET]: [90, 40, 50], [TL.FENCE]: [120, 126, 134] };
  for (let i = 0; i < L.w * L.h; i++) { const k = col[L.t[i]] || [20, 20, 20]; im.data[i * 4] = k[0]; im.data[i * 4 + 1] = k[1]; im.data[i * 4 + 2] = k[2]; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
