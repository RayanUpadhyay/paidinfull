'use strict';
/* Paid in Full: actors (people, guards and their senses, pathfinding, cars, traffic and pursuit) */

const LOOK = {
  leo: { name: 'Leo', skin: '#c68a5c', hair: '#1b1410', top: '#2f8f8a', top2: '#256f6b', legs: '#2c3d5c', hood: true, col: '#3fe0d0' },
  kesar: { name: 'Kesar', skin: '#b57a52', hair: '#9a9a9a', top: '#ece8df', top2: '#d9d4c8', legs: '#4a4d55', vest: '#5b606b', bald: true, col: '#ffb347' },
  imran: { name: 'Imran', skin: '#a8714b', hair: '#141414', top: '#23262e', top2: '#1b1d24', legs: '#16181d', beard: true, col: '#ff5a5a' },
  noor: { name: 'Noor', skin: '#b98058', hair: '#2a1a14', top: '#3d6b4f', top2: '#335a43', legs: '#2d2d38', scarf: '#c9a227', col: '#9be15d' },
  frank: { name: 'Frank', skin: '#b07a54', hair: '#8a8a8a', top: '#6b5a45', top2: '#5a4b3a', legs: '#3b3f4a', beard: true, col: '#d9c7a7' },
  nani: { name: 'Nani', skin: '#a8714b', hair: '#d8d8d8', top: '#7a4b6a', top2: '#6a3d5a', legs: '#4a2e40', scarf: '#d9cbb8', col: '#e8b0d0' },
  police: { name: 'Police', skin: '#a6704a', hair: '#141414', top: '#4f5b3c', top2: '#434e33', legs: '#3a4230', cap: '#2f3a28', col: '#7ad7ff' },
  guard: { name: 'Guard', skin: '#9c6a46', hair: '#111', top: '#1f2430', top2: '#181c26', legs: '#14171d', cap: '#12151b', col: '#ff5a5a' },
  crew: { name: 'Crew', skin: '#a77450', hair: '#111', top: '#f2f0ea', top2: '#d9d6cf', legs: '#1d2a3c', cap: '#1d2a3c', col: '#ff5a5a' },
  man: { name: "Kesar's man", skin: '#a16d47', hair: '#141414', top: '#3a2f2a', top2: '#2e2521', legs: '#1c1c20', beard: true, col: '#ff5a5a' },
  shop: { name: 'Shopkeeper', skin: '#ad7650', hair: '#d8d8d8', top: '#e9e2cf', top2: '#d6cdb6', legs: '#e9e2cf', cap: '#f3f0e6', col: '#ffd36a' },
  doorman: { name: 'Doorman', skin: '#8e5d3d', hair: '#111', top: '#20283a', top2: '#2a3550', legs: '#161b26', cap: '#20283a', col: '#7aa2ff' },
  cafe: { name: 'Café owner', skin: '#c99772', hair: '#5a3a24', top: '#9b3d3d', top2: '#7f3131', legs: '#2c2c34', col: '#ff8a7a' },
  dad: { name: 'Dad', skin: '#b07a54', hair: '#8a8a8a', top: '#6b5a45', top2: '#5a4b3a', legs: '#3b3f4a', beard: true, col: '#d9c7a7' },
  n: { name: 'N', skin: '#b5835c', hair: '#141010', top: '#333', legs: '#222', col: '#c9b8ff' }
};

class Person {
  constructor(look, x, y, a = 0) { Object.assign(this, { look: LOOK[look] || look, key: look, x, y, a, vx: 0, vy: 0, r: 11, phase: 0, speed: 0, down: 0, goal: null, hidden: false }); }
}

function drawPerson(c, p) {
  const L = p.look; c.save(); c.translate(p.x, p.y); if (L.scale) c.scale(L.scale, L.scale);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(3, 4, 13, 10, 0, 0, TAU); c.fill();
  if (p.down) {
    c.rotate(p.da || 0);
    c.fillStyle = L.legs; rr(c, -20, -6, 15, 12, 4); c.fill();
    c.fillStyle = L.top; c.beginPath(); c.ellipse(0, 0, 9, 9, 0, 0, TAU); c.fill();
    c.fillStyle = L.top2 || L.top; c.beginPath(); c.ellipse(2, -12, 6, 3.5, .4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(4, 11, 6, 3.5, -.3, 0, TAU); c.fill();
    c.fillStyle = L.skin; c.beginPath(); c.arc(13, 0, 6, 0, TAU); c.fill();
    c.fillStyle = L.cap || L.hair; c.beginPath(); c.arc(14, 0, 6, -1.6, 1.6); c.fill();
    c.restore(); return;
  }
  c.rotate(p.a);
  const sw = Math.sin(p.phase) * Math.min(1, p.speed / 70);
  c.fillStyle = L.legs; c.beginPath(); c.ellipse(sw * 7, -4.4, 5.2, 3.3, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-sw * 7, 4.4, 5.2, 3.3, 0, 0, TAU); c.fill();
  c.fillStyle = L.top2 || L.top; c.beginPath(); c.ellipse(-sw * 6, -9.6, 4.6, 3.4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sw * 6, 9.6, 4.6, 3.4, 0, 0, TAU); c.fill();
  c.fillStyle = L.skin; c.beginPath(); c.arc(-sw * 6 + 4.5, -10, 2.4, 0, TAU); c.fill(); c.beginPath(); c.arc(sw * 6 + 4.5, 10, 2.4, 0, TAU); c.fill();
  c.fillStyle = L.top; c.beginPath(); c.ellipse(0, 0, 7.6, 11, 0, 0, TAU); c.fill();
  if (L.vest) { c.fillStyle = L.vest; c.beginPath(); c.ellipse(-1.2, 0, 6.2, 9.8, 0, 0, TAU); c.fill(); c.fillStyle = L.top; c.beginPath(); c.moveTo(5, -3); c.lineTo(1, 0); c.lineTo(5, 3); c.fill(); }
  if (L.hood) { c.fillStyle = L.top2; c.beginPath(); c.ellipse(-6.5, 0, 4, 6.8, 0, 0, TAU); c.fill(); }
  if (p.carry) { c.fillStyle = '#b08850'; c.fillRect(6, -6, 9, 12); c.strokeStyle = '#7a5a30'; c.lineWidth = 1; c.strokeRect(6, -6, 9, 12); }
  c.fillStyle = L.skin; c.beginPath(); c.arc(1.5, 0, 6.2, 0, TAU); c.fill();
  if (L.scarf) { c.fillStyle = L.scarf; c.beginPath(); c.arc(.5, 0, 7, 0, TAU); c.fill(); c.fillStyle = L.skin; c.beginPath(); c.ellipse(4.6, 0, 2.6, 4, 0, 0, TAU); c.fill(); }
  else if (L.cap) { c.fillStyle = L.cap; c.beginPath(); c.arc(.6, 0, 6.5, 0, TAU); c.fill(); c.fillRect(4, -4.5, 4.5, 9); }
  else if (L.bald) { c.fillStyle = L.hair; c.beginPath(); c.arc(0, 0, 6.3, Math.PI * .55, Math.PI * 1.45); c.lineTo(0, 0); c.fill(); }
  else { c.fillStyle = L.hair; c.beginPath(); c.arc(0, 0, 6.4, Math.PI * .38, Math.PI * 1.62); c.lineTo(1, 0); c.fill(); }
  if (L.beard) { c.fillStyle = L.hair; c.beginPath(); c.arc(4.2, 0, 3.4, -1.25, 1.25); c.fill(); }
  c.restore();
}

/* ---------- pathfinding (A* on the tile grid) ---------- */
const AS = { g: null, p: null, st: null, stamp: 1, heap: [] };
function walkT(L, x, y) { if (!L.inb(x, y) || SOLID[L.t[y * L.w + x]]) return false; const d = L.dmap.get(y * 4096 + x); return !(d && d.locked && d.open < .6); }
function findPath(L, sx, sy, gx, gy) {
  let a = Math.floor(sx / T), b = Math.floor(sy / T), tx = Math.floor(gx / T), ty = Math.floor(gy / T);
  if (!walkT(L, tx, ty)) { let best = null, bd = 1e9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (walkT(L, tx + i, ty + j)) { const d = i * i + j * j; if (d < bd) { bd = d; best = [tx + i, ty + j]; } } if (!best) return null; [tx, ty] = best; }
  if (!walkT(L, a, b)) { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walkT(L, a + i, b + j)) { a += i; b += j; break; } }
  const W = L.w, N = W * L.h;
  if (!AS.g || AS.g.length !== N) { AS.g = new Float32Array(N); AS.p = new Int32Array(N); AS.st = new Uint32Array(N); AS.cl = new Uint32Array(N); }
  const stamp = ++AS.stamp, g = AS.g, par = AS.p, st = AS.st, cl = AS.cl, s = b * W + a, goal = ty * W + tx;
  const heap = []; const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const pk = (k - 1) >> 1; if (heap[pk][0] <= heap[k][0]) break; [heap[pk], heap[k]] = [heap[k], heap[pk]]; k = pk; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (; ;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const h = i => { const x = i % W, y = (i / W) | 0, dx = Math.abs(x - tx), dy = Math.abs(y - ty); return Math.max(dx, dy) + .41 * Math.min(dx, dy); };
  g[s] = 0; st[s] = stamp; par[s] = -1; push(h(s), s); let n = 0, found = false;
  while (heap.length && n++ < 5000) {
    const [, i] = pop(); if (cl[i] === stamp) continue; cl[i] = stamp;
    if (i === goal) { found = true; break; }
    const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (!walkT(L, nx, ny)) continue;
      if (dx && dy && (!walkT(L, x + dx, y) || !walkT(L, x, y + dy))) continue;
      const j = ny * W + nx, ng = g[i] + (dx && dy ? 1.414 : 1);
      if (st[j] !== stamp || ng < g[j]) { st[j] = stamp; g[j] = ng; par[j] = i; push(ng + h(j), j); }
    }
  }
  if (!found) return null;
  const out = []; for (let i = goal; i !== -1 && i !== s; i = par[i]) out.push({ x: (i % W + .5) * T, y: (((i / W) | 0) + .5) * T });
  out.reverse(); out.push({ x: gx, y: gy });
  const sm = []; let cx = sx, cy = sy, k = 0;
  while (k < out.length) { let j = k; while (j + 1 < out.length && walkLine(L, cx, cy, out[j + 1].x, out[j + 1].y)) j++; sm.push(out[j]); cx = out[j].x; cy = out[j].y; k = j + 1; }
  return sm;
}
function walkLine(L, x0, y0, x1, y1) { const d = dist(x0, y0, x1, y1), n = Math.ceil(d / 10); for (let i = 1; i <= n; i++) { const t = i / n; if (circleHits(L, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 10)) return false; } return true; }

/* ---------- guards ---------- */
const GD = { R: 250, FOV: .62, near: 44, walk: 62, run: 168, shootR: 520 };
const FX = [];   // short-lived effects for the renderers: tracers ('tr'), muzzle flashes ('mz'), impacts ('hit')
// first person runs at real-world scale, so people move and stand at human sizes there
const FPK = () => (typeof R3 !== 'undefined' && R3.use() ? .34 : 1);
const PR = () => (typeof R3 !== 'undefined' && R3.use() ? 6 : 11);
function knockDown(g, how) {
  if (g.state === 'down') return;
  g.state = 'down'; g.da = g.a + (Math.random() < .5 ? 1.4 : -1.4); g.sus = 0; g.speed = 0; g.mark = 0; g.how = how;
  if (g.armed) G.pickups.push({ x: g.x + Math.cos(g.da) * 10, y: g.y + Math.sin(g.da) * 10, type: 'ammo', n: 6 + (Math.random() * 6 | 0) });
}
function guardFire(g, d, dt) {
  g.cd = (g.cd ?? .5 + Math.random() * .7) - dt;
  if (g.cd > 0 || d > GD.shootR || G.scene || G.won || G.failed) return;
  if (Math.abs(angDiff(g.a, Math.atan2(P.y - g.y, P.x - g.x))) > .4) return;
  if (!g.burst) g.burst = 2 + (Math.random() * 3 | 0);
  g.burst--; g.cd = g.burst > 0 ? .17 : 1.1 + Math.random() * 1.3;
  const fp = FPK() < 1, mx = g.x + Math.cos(g.a) * (fp ? 5 : 14), my = g.y + Math.sin(g.a) * (fp ? 5 : 14);
  const cover = losClear(G.level, g.x, g.y, P.x, P.y, true) ? 1 : .35;
  const p = clamp(.6 - d / (fp ? 700 : 900), .1, .6) * (P.sneak ? .7 : 1) * (P.speed > (fp ? 45 : 150) ? .7 : 1) * cover * (g.acc || 1);
  const hit = Math.random() < p;
  const tx = P.x + (hit ? 0 : (Math.random() - .5) * 34), ty = P.y + (hit ? 0 : (Math.random() - .5) * 34);
  FX.push({ t: 'tr', x0: mx, y0: my, z0: 11.4, x1: tx, y1: ty, z1: hit ? 10 : 4 + Math.random() * 12, l: .08, L: .08, col: '#ffcf8a' });
  FX.push({ t: 'mz', x: mx, y: my, z: 11.4, l: .06, L: .06 });
  AU.sfx('shotE', clamp(1 - d / 900, .25, 1));
  emitNoise(g.x, g.y, 420, false);
  if (hit && P.mode === 'car' && P.car) { P.car.hp -= 1.4; AU.sfx('hit'); shake(2); }
  else if (hit) hurtPlayer(8 + Math.random() * 6, g); else if (Math.random() < .35) AU.sfx('ric');
}
function makeGuard(def, i, look = 'guard') {
  const r = def.route.map(([x, y]) => ({ x: (x + .5) * T, y: (y + .5) * T }));
  const g = new Person(def.look || look, r[0].x, r[0].y, 0);
  Object.assign(g, { guard: true, hp: def.hp || 100, armed: def.armed !== false && !def.knife, knife: !!def.knife, route: r, ri: r.length > 1 ? 1 : 0, state: 'patrol', sus: 0, wait: 0, flash: def.light !== false, path: null, pi: 0, repath: 0, last: null, lost: 0, searchT: 0, lookT: 0, susT: 0, inv: null, heard: false, idx: i, lookAround: !!def.look, mark: 0, found: false, sees: false });
  if (r.length > 1) g.a = Math.atan2(r[1].y - r[0].y, r[1].x - r[0].x);
  g.baseA = g.a;
  return g;
}
function guardMove(g, tx, ty, spd, dt) {
  const L = G.level; spd *= FPK();
  if (dist(g.x, g.y, tx, ty) < 14) { g.speed = 0; return true; }
  g.repath -= dt;
  if (!g.path || g.repath <= 0 || dist(g.ptx, g.pty, tx, ty) > 48) { g.path = findPath(L, g.x, g.y, tx, ty); g.pi = 0; g.ptx = tx; g.pty = ty; g.repath = g.state === 'alert' ? .45 : 2.5; }
  let wx = tx, wy = ty;
  if (g.path) { while (g.pi < g.path.length - 1 && dist(g.x, g.y, g.path[g.pi].x, g.path[g.pi].y) < 14) g.pi++; if (g.pi < g.path.length) { wx = g.path[g.pi].x; wy = g.path[g.pi].y; } }
  const a = Math.atan2(wy - g.y, wx - g.x);
  g.a += clamp(angDiff(g.a, a), -7 * dt, 7 * dt);
  const ox = g.x, oy = g.y;
  moveCircle(L, g, Math.cos(a) * spd * dt, Math.sin(a) * spd * dt, g.r);
  const moved = dist(ox, oy, g.x, g.y);
  g.stuck = moved < spd * dt * .2 ? (g.stuck || 0) + dt : 0;
  if (g.stuck > .8) { g.path = null; g.stuck = 0; moveCircle(L, g, (Math.random() - .5) * 20, (Math.random() - .5) * 20, g.r); }
  g.speed = spd; g.phase += spd * dt * .09;
  for (const d of L.doors) if (!d.locked && d.open < 1 && dist(g.x, g.y, d.x, d.y) < 46) { if (d.open < .05) AU.sfx('door'); d.want = 1; }
  return false;
}
function guardAlert(g, why) {
  if (g.state === 'down') return;
  if (g.state !== 'alert') { g.state = 'alert'; g.mark = 1.5; AU.sfx('alert'); haptic(60); G.spotted = (G.spotted || 0) + 1; }
  g.sus = 1.2; g.lost = 0;
  if (why !== 'relay') for (const o of G.guards) if (o !== g && o.state !== 'down' && o.state !== 'alert' && dist(o.x, o.y, g.x, g.y) < 420) { o.last = g.last; guardAlert(o, 'relay'); }
}
function emitNoise(x, y, r, fromPlayer = true) {
  for (const g of G.guards) {
    if (g.state === 'down' || dist(g.x, g.y, x, y) > r) continue;
    if (g.state === 'alert') { if (fromPlayer) { g.last = { x, y }; g.lost = 0; } continue; }
    if (g.state !== 'suspect') AU.sfx('sus');
    g.state = 'suspect'; g.inv = { x, y }; g.heard = true; g.susT = 0; g.lookT = 0; g.sus = Math.max(g.sus, .4); g.mark = 1;
  }
}
function guardStep(g, dt) {
  if (g.state === 'down') return;
  if (g.passive) { g.speed = 0; g.sees = false; g.mark = 0; return; }
  if (g.delay > 0) { g.delay -= dt; g.speed = 0; return; }
  g.r = PR();
  const L = G.level; g.mark = Math.max(0, g.mark - dt);
  let sees = false; const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy);
  const R = GD.R * (g.state === 'alert' ? 1.35 : g.state === 'search' ? 1.15 : 1) * (L.alarm ? 1.12 : 1);
  if (!G.scene && P.mode === 'foot' && !G.won) {
    if (d < R) {
      const inFov = Math.abs(angDiff(g.a, Math.atan2(dy, dx))) < GD.FOV * (g.state === 'alert' ? 1.4 : 1) || d < GD.near * (P.sneak ? .55 : 1);
      if (inFov && losClear(L, g.x, g.y, P.x, P.y, P.sneak && d > 64)) sees = true;
    }
    if (sees) {
      const rate = (g.state === 'alert' ? 4 : 1.3) * P.vis * (1.2 - d / R * .8) * (P.sneak ? .55 : 1) * (P.speed > 170 ? 1.6 : 1) * (L.alarm ? 1.5 : 1);
      g.sus = Math.min(1.2, g.sus + rate * dt); g.last = { x: P.x, y: P.y };
    } else g.sus = Math.max(0, g.sus - (g.state === 'alert' ? .1 : .2) * dt);
  } else if (!G.scene && !G.won && P.mode === 'car' && g.state === 'alert' && g.armed) {
    // officers and gunmen on foot shoot at the car too
    if (d < 460 && losClear(L, g.x, g.y, P.x, P.y, false)) { sees = true; g.last = { x: P.x, y: P.y }; }
  }
  g.sees = sees; g.aim = false;
  if (!sees && g.state !== 'alert' && !G.scene) for (const o of G.guards) {
    if (o === g || o.state !== 'down' || o.found) continue;
    const od = dist(g.x, g.y, o.x, o.y);
    if (od < R * .85 && Math.abs(angDiff(g.a, Math.atan2(o.y - g.y, o.x - g.x))) < GD.FOV && losClear(L, g.x, g.y, o.x, o.y, false)) { o.found = true; L.alarm = true; g.state = 'suspect'; g.inv = { x: o.x, y: o.y }; g.heard = true; g.susT = 0; g.lookT = 0; g.mark = 1.2; AU.sfx('sus'); G.toast('They found someone you knocked out. Everyone is looking harder now.'); }
  }
  if (g.state !== 'alert' && g.sus >= 1) guardAlert(g);
  else if ((g.state === 'patrol' || g.state === 'return' || g.state === 'search') && g.sus > .3 && sees) { g.state = 'suspect'; g.inv = g.last; g.susT = 0; g.lookT = 0; g.heard = false; g.mark = 1; AU.sfx('sus'); }
  switch (g.state) {
    case 'patrol': {
      if (g.route.length < 2) { g.lookT += dt; g.speed = 0; g.a = g.baseA + Math.sin(g.lookT * .7) * 1.1; break; }
      if (g.wait > 0) { g.wait -= dt; g.speed = 0; g.a += Math.sin(G.time * 1.3 + g.idx) * dt * 1.2; break; }
      const tg = g.route[g.ri];
      if (guardMove(g, tg.x, tg.y, GD.walk, dt)) { g.ri = (g.ri + 1) % g.route.length; g.wait = g.lookAround ? 2.6 : 1 + (g.idx % 3) * .4; }
      break;
    }
    case 'suspect': {
      g.susT += dt;
      const tgt = g.inv || g.last;
      if (!tgt) { g.state = 'return'; break; }
      if (g.sus > .55 || g.heard) {
        if (guardMove(g, tgt.x, tgt.y, GD.walk * 1.25, dt)) { g.lookT += dt; g.a += dt * 2.2; }
      } else { g.speed = 0; g.a += clamp(angDiff(g.a, Math.atan2(tgt.y - g.y, tgt.x - g.x)), -4 * dt, 4 * dt); if (g.susT > 2.6) g.lookT += dt; }
      if (g.lookT > 2.8 || g.susT > 14) { g.state = 'return'; g.heard = false; g.inv = null; g.path = null; }
      break;
    }
    case 'alert': {
      const tgt = sees ? P : g.last;
      if (!tgt) { g.state = 'search'; g.searchT = 8; break; }
      const fp = FPK() < 1;
      if (sees && d < (fp ? 19 : 28) && !G.scene && !G.won && P.mode === 'foot') {
        g.speed = 0; g.a += clamp(angDiff(g.a, Math.atan2(dy, dx)), -8 * dt, 8 * dt);
        g.melee = (g.melee || 0) - dt; if (g.melee <= 0) { g.melee = g.knife ? .7 : .9; hurtPlayer(g.knife ? 20 : 13, g); AU.sfx(g.knife ? 'slash' : 'hit'); }
        break;
      }
      if (sees && g.armed && d < (fp ? 230 : 280)) { g.speed = 0; g.a += clamp(angDiff(g.a, Math.atan2(dy, dx)), -6 * dt, 6 * dt); g.lost = 0; }
      else {
        const arrived = guardMove(g, tgt.x, tgt.y, GD.run * (L.chaseK || 1) * (g.knife ? 1.25 : 1), dt);
        if (!sees) { g.lost += dt; if (arrived || g.lost > 5) { g.state = 'search'; g.searchT = 9; g.path = null; g.sp = null; } }
        else g.lost = 0;
      }
      g.aim = sees && g.armed;
      if (g.aim) guardFire(g, d, dt);
      break;
    }
    case 'search': {
      g.searchT -= dt;
      if (!g.sp || g.spT <= 0) { const base = g.last || g; for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, r = 60 + Math.random() * 180, x = base.x + Math.cos(a) * r, y = base.y + Math.sin(a) * r; if (!L.solidAt(x, y)) { g.sp = { x, y }; break; } } g.spT = 4; }
      g.spT -= dt;
      if (g.sp && guardMove(g, g.sp.x, g.sp.y, GD.walk * 1.4, dt)) { g.a += dt * 2.5; }
      if (g.searchT <= 0) { g.state = 'return'; g.sus = 0; g.path = null; }
      break;
    }
    case 'return': {
      const tg = g.route[g.ri] || g.route[0];
      if (guardMove(g, tg.x, tg.y, GD.walk, dt)) { g.state = 'patrol'; g.wait = 1; }
      break;
    }
  }
}
function guardLight(g) {
  if (g.state === 'down' || !g.flash) return;
  const col = g.state === 'alert' ? '#ff7a6a' : g.state === 'suspect' || g.state === 'search' ? '#ffd27a' : '#fff1cf';
  addLight(g.x + Math.cos(g.a) * 8, g.y + Math.sin(g.a) * 8, GD.R * (g.state === 'alert' ? 1.2 : 1), col, .6, g.a, GD.FOV);
}
function guardOverlay(c, g) {
  if (g.state === 'down') return;
  const [sx, sy] = [g.x, g.y - 26];
  if (g.state === 'alert') { c.fillStyle = '#ff4d4d'; c.font = '900 20px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText('!', sx, sy); return; }
  if (g.sus > .02 || g.state === 'suspect' || g.state === 'search') {
    const v = Math.min(1, g.sus);
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(sx, sy, 9, 0, TAU); c.stroke();
    c.strokeStyle = v > .6 ? '#ff7a4d' : '#ffd23f'; c.beginPath(); c.arc(sx, sy, 9, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(v, g.state === 'search' ? 1 : .05)); c.stroke();
    c.fillStyle = '#ffd23f'; c.font = '800 12px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', sx, sy + 1); c.textBaseline = 'alphabetic';
  }
}

/* ---------- cars ---------- */
const CARK = {
  sedan: { L: 44, W: 21, cols: ['#c9ccd2', '#1d1f24', '#8c1d24', '#2c4f7c', '#e8e4da', '#4a4f57', '#6b6f79'], maxV: 330, acc: 330 },
  taxi: { L: 44, W: 21, cols: ['#ece5d2'], maxV: 320, acc: 320 },
  suv: { L: 50, W: 24, cols: ['#f2f2f2', '#121316', '#3a3d44'], maxV: 360, acc: 360 },
  van: { L: 52, W: 24, cols: ['#dad7cf'], maxV: 300, acc: 290 },
  pickup: { L: 50, W: 23, cols: ['#8a3b2a', '#5b6b4a', '#c9c2b2'], maxV: 340, acc: 340 },
  police: { L: 48, W: 22, cols: ['#f4f4f4'], maxV: 380, acc: 380 }
};
let CID = 0;
class Car {
  constructor(kind, x, y, a, o = {}) {
    const s = CARK[kind];
    Object.assign(this, { kind, x, y, a, vx: 0, vy: 0, hp: 100, spec: s, L: s.L, W: s.W, col: s.cols[Math.floor(Math.random() * s.cols.length)], ai: null, id: ++CID, maxV: s.maxV, acc: s.acc, brk: 520, grip: 7.5, steer: 2.6, sandK: .7, parked: false, brakeT: 0, siren: false, stuck: 0, rev: 0, repath: 0 }, o);
  }
  get sp() { return Math.hypot(this.vx, this.vy); }
  fwd() { return this.vx * Math.cos(this.a) + this.vy * Math.sin(this.a); }
}
function carHits(c) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a), h = c.L / 2 - c.W / 2, r = c.W / 2 - 1;
  for (const s of [-1, 0, 1]) if (circleHits(G.level, c.x + fx * h * s, c.y + fy * h * s, r)) return true;
  return false;
}
function carDrive(c, thr, steer, hb, dt) {
  const L = G.level, fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx;
  let fv = c.vx * fx + c.vy * fy, lv = c.vx * rx + c.vy * ry;
  const sand = L.tileAt(c.x, c.y) === TL.SAND, top = c.maxV * (sand ? c.sandK : 1);
  if (thr > 0) fv += c.acc * thr * dt * (fv < 0 ? 2.2 : 1);
  else if (thr < 0) { if (fv > 15) fv -= c.brk * -thr * dt; else fv += c.acc * .55 * thr * dt; }
  if (hb) fv -= Math.sign(fv) * Math.min(Math.abs(fv), 240 * dt);
  fv -= fv * (sand ? 1.1 : .3) * dt;
  if (fv > top) fv = lerp(fv, top, Math.min(1, 3 * dt));
  if (fv < -top * .4) fv = -top * .4;
  lv *= Math.exp(-(hb ? 1.8 : c.grip * (sand ? .55 : 1)) * dt);
  c.brakeT = thr < 0 && fv > 10 ? .2 : Math.max(0, c.brakeT - dt);
  const sf = clamp(Math.abs(fv) / 110, 0, 1) * (1 - clamp((Math.abs(fv) - 280) / 600, 0, .4));
  const pa = c.a;
  c.a += steer * c.steer * sf * dt * (fv < 0 ? -1 : 1) * (hb ? 1.35 : 1);
  if (carHits(c)) c.a = pa;
  const nfx = Math.cos(c.a), nfy = Math.sin(c.a);
  c.vx = nfx * fv - nfy * lv; c.vy = nfy * fv + nfx * lv;
  carMove(c, dt);
  if ((Math.abs(lv) > 70 || (hb && Math.abs(fv) > 90)) && c.sp > 60) {
    for (const s of [-1, 1]) { const bx = c.x - nfx * c.L * .35 - nfy * s * c.W * .38, by = c.y - nfy * c.L * .35 + nfx * s * c.W * .38; if (c._sk) skid(c._sk[s > 0 ? 1 : 0][0], c._sk[s > 0 ? 1 : 0][1], bx, by, sand ? .12 : .35); }
    c._sk = [[c.x - nfx * c.L * .35 + nfy * c.W * .38, c.y - nfy * c.L * .35 - nfx * c.W * .38], [c.x - nfx * c.L * .35 - nfy * c.W * .38, c.y - nfy * c.L * .35 + nfx * c.W * .38]];
    if (sand || Math.random() < .3) puff(c.x - nfx * c.L * .45, c.y - nfy * c.L * .45, { vx: -nfx * 30 + (Math.random() - .5) * 40, vy: -nfy * 30 + (Math.random() - .5) * 40, s: 6, s2: 22, c: sand ? '#c9a878' : '#9a9aa2', a: sand ? .4 : .22, L: 1.1 });
  } else c._sk = null;
  if (sand && c.sp > 80 && Math.random() < .5) puff(c.x - nfx * c.L * .5, c.y - nfy * c.L * .5, { vx: -nfx * 20, vy: -nfy * 20, s: 5, s2: 20, c: '#c9a878', a: .3, L: 1.2 });
}
function carMove(c, dt) {
  const n = Math.ceil(c.sp * dt / 8) || 1; let imp = 0;
  for (let i = 0; i < n; i++) {
    const dx = c.vx * dt / n, dy = c.vy * dt / n;
    c.x += dx; if (carHits(c)) { c.x -= dx; imp = Math.max(imp, Math.abs(c.vx)); c.vx *= -.3; c.vy *= .85; }
    c.y += dy; if (carHits(c)) { c.y -= dy; imp = Math.max(imp, Math.abs(c.vy)); c.vy *= -.3; c.vx *= .85; }
  }
  if (imp > 90) carImpact(c, imp);
}
function carImpact(c, imp, x, y) {
  const k = c === P.car ? 1 : .5; c.hp -= (imp - 80) * .1 * k * (c.armor || 1);
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  const px = x ?? c.x + fx * c.L / 2, py = y ?? c.y + fy * c.L / 2;
  for (let i = 0; i < 8; i++) puff(px, py, { vx: (Math.random() - .5) * 260, vy: (Math.random() - .5) * 260, s: 3, s2: 1, c: '#ffcf6a', a: 1, add: true, L: .35, dr: 4 });
  if (c === P.car || dist(c.x, c.y, CAM.x, CAM.y) < 500) AU.sfx('crash', Math.min(1, imp / 320));
  if (c === P.car) { shake(Math.min(14, imp / 28)); haptic(35); }
}
function collideCars(list) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (Math.abs(a.x - b.x) > 70 || Math.abs(a.y - b.y) > 70) continue;
    let best = null;
    const pa = [-1, 1].map(s => [a.x + Math.cos(a.a) * s * (a.L / 2 - a.W / 2), a.y + Math.sin(a.a) * s * (a.L / 2 - a.W / 2)]);
    const pb = [-1, 1].map(s => [b.x + Math.cos(b.a) * s * (b.L / 2 - b.W / 2), b.y + Math.sin(b.a) * s * (b.L / 2 - b.W / 2)]);
    for (const p of pa) for (const q of pb) { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), m = a.W / 2 + b.W / 2; if (d < m && (!best || m - d > best.o)) best = { o: m - d, nx: d ? dx / d : 1, ny: d ? dy / d : 0, x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 }; }
    if (!best) continue;
    const ia = a.parked ? 0 : 1, ib = b.parked ? 0 : 1, s = ia + ib; if (!s) continue;
    const ax = a.x, ay = a.y, bx = b.x, by = b.y;
    a.x -= best.nx * best.o * ia / s; a.y -= best.ny * best.o * ia / s; b.x += best.nx * best.o * ib / s; b.y += best.ny * best.o * ib / s;
    if (ia && carHits(a)) { a.x = ax; a.y = ay; } if (ib && carHits(b)) { b.x = bx; b.y = by; }
    const vn = (b.vx - a.vx) * best.nx + (b.vy - a.vy) * best.ny;
    if (vn < 0) {
      const jj = -1.3 * vn / s; a.vx -= best.nx * jj * ia; a.vy -= best.ny * jj * ia; b.vx += best.nx * jj * ib; b.vy += best.ny * jj * ib;
      if (-vn > 70) { carImpact(a, -vn * (b.ram ? 1.6 : 1), best.x, best.y); carImpact(b, -vn, best.x, best.y); if (a.onHit) a.onHit(b, -vn); if (b.onHit) b.onHit(a, -vn); }
    }
  }
}
function drawCar(c, car) {
  const Lh = car.L / 2, Wh = car.W / 2, col = car.col;
  c.save(); c.translate(car.x, car.y); c.rotate(car.a);
  c.fillStyle = 'rgba(0,0,0,.38)'; rr(c, -Lh + 3, -Wh + 4, car.L, car.W, 7); c.fill();
  c.fillStyle = col; rr(c, -Lh, -Wh, car.L, car.W, 6); c.fill();
  c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, -Lh + 2, -Wh + 1, car.L - 4, 3, 2); c.fill();
  c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -Lh + 2, Wh - 4, car.L - 4, 3, 2); c.fill();
  const glass = '#17202d', roof = shade(col.startsWith('#') ? col : '#888888', .86);
  const k = car.kind;
  if (k === 'van') {
    c.fillStyle = glass; c.beginPath(); c.moveTo(Lh - 6, -Wh + 3); c.lineTo(Lh - 13, -Wh + 4); c.lineTo(Lh - 13, Wh - 4); c.lineTo(Lh - 6, Wh - 3); c.fill();
    c.fillStyle = shade('#dad7cf', .95); c.fillRect(-Lh + 2, -Wh + 2, car.L - 17, car.W - 4);
    c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1; for (let x = -Lh + 8; x < Lh - 16; x += 7) { c.beginPath(); c.moveTo(x, -Wh + 3); c.lineTo(x, Wh - 3); c.stroke(); }
    c.fillStyle = '#c0392b'; c.font = '700 6px sans-serif'; c.save(); c.rotate(Math.PI / 2); c.restore();
  } else if (k === 'pickup') {
    c.fillStyle = glass; c.beginPath(); c.moveTo(Lh - 10, -Wh + 3); c.lineTo(Lh - 17, -Wh + 4); c.lineTo(Lh - 17, Wh - 4); c.lineTo(Lh - 10, Wh - 3); c.fill();
    c.fillStyle = roof; c.fillRect(Lh - 26, -Wh + 3, 9, car.W - 6);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-Lh + 3, -Wh + 3, car.L - 32, car.W - 6);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; for (let x = -Lh + 7; x < Lh - 30; x += 5) { c.beginPath(); c.moveTo(x, -Wh + 4); c.lineTo(x, Wh - 4); c.stroke(); }
  } else {
    const long = k === 'suv' ? 1 : 0;
    c.fillStyle = glass; c.beginPath(); c.moveTo(Lh * .62, -Wh + 3); c.lineTo(Lh * .22, -Wh + 3.5); c.lineTo(Lh * .22, Wh - 3.5); c.lineTo(Lh * .62, Wh - 3); c.closePath(); c.fill();
    c.fillStyle = roof; rr(c, -Lh * (long ? .62 : .45), -Wh + 3.2, Lh * (long ? .84 : .67), car.W - 6.4, 3); c.fill();
    c.fillStyle = glass; c.beginPath(); c.moveTo(-Lh * (long ? .62 : .45), -Wh + 3.5); c.lineTo(-Lh * (long ? .8 : .72), -Wh + 4); c.lineTo(-Lh * (long ? .8 : .72), Wh - 4); c.lineTo(-Lh * (long ? .62 : .45), Wh - 3.5); c.closePath(); c.fill();
    if (k === 'taxi') { c.fillStyle = '#c63b35'; rr(c, -Lh * .45, -Wh + 3.2, Lh * .67, car.W - 6.4, 3); c.fill(); c.fillStyle = '#ffe9a8'; c.fillRect(-4, -3, 6, 6); }
    if (k === 'police') { c.fillStyle = '#1f6b46'; c.fillRect(-Lh + 4, -Wh, car.L - 8, 3); c.fillRect(-Lh + 4, Wh - 3, car.L - 8, 3); const on = car.siren && (G.time * 6 | 0) % 2; c.fillStyle = on ? '#ff3030' : '#5a1010'; c.fillRect(-4, -Wh + 4, 5, Wh - 4); c.fillStyle = !on && car.siren ? '#3070ff' : '#10205a'; c.fillRect(-4, 0, 5, Wh - 4); }
  }
  c.fillStyle = '#fff4d2'; c.fillRect(Lh - 3, -Wh + 2, 3, 4); c.fillRect(Lh - 3, Wh - 6, 3, 4);
  c.fillStyle = car.brakeT > 0 ? '#ff2a2a' : '#8c1a1a'; c.fillRect(-Lh, -Wh + 2, 2.5, 4.5); c.fillRect(-Lh, Wh - 6.5, 2.5, 4.5);
  if (car.hp < 45) { c.fillStyle = 'rgba(20,20,20,.35)'; c.beginPath(); c.arc(Lh * .4, -2, 6, 0, TAU); c.fill(); }
  c.restore();
  if (car.hp < 35 && Math.random() < .25) puff(car.x + Math.cos(car.a) * car.L * .35, car.y + Math.sin(car.a) * car.L * .35, { vx: (Math.random() - .5) * 10, vy: -12, s: 5, s2: 18, c: car.hp < 15 ? '#2a2a2a' : '#8a8a8a', a: .4, L: 1.4 });
}
function carLights(car) {
  if (car.parked && !car.siren) return;
  const fx = Math.cos(car.a), fy = Math.sin(car.a);
  addLight(car.x + fx * car.L * .45, car.y + fy * car.L * .45, 300, '#fff0cc', .55, car.a, .38);
  addLight(car.x - fx * car.L * .5, car.y - fy * car.L * .5, car.brakeT > 0 ? 80 : 50, '#ff2a2a', car.brakeT > 0 ? .55 : .3);
  if (car.siren) { const on = (G.time * 6 | 0) % 2; addLight(car.x, car.y, 180, on ? '#ff3030' : '#3a6bff', .7); }
}
function carGlow(c, car) {
  const fx = Math.cos(car.a), fy = Math.sin(car.a), rx = -fy, ry = fx;
  if (!car.parked || car.siren) {
    for (const s of [-1, 1]) { glow(c, car.x + fx * car.L / 2 + rx * s * car.W * .3, car.y + fy * car.L / 2 + ry * s * car.W * .3, 9, '#fff2cc', .9); glow(c, car.x - fx * car.L / 2 + rx * s * car.W * .3, car.y - fy * car.L / 2 + ry * s * car.W * .3, car.brakeT > 0 ? 11 : 7, '#ff2020', .9); }
  }
  if (car.siren) { const on = (G.time * 6 | 0) % 2; glow(c, car.x + rx * 4, car.y + ry * 4, 22, on ? '#ff3030' : '#4070ff', 1); }
  if (car.kind === 'taxi') glow(c, car.x, car.y, 8, '#ffe9a8', .6);
}

/* ---------- traffic (cars that follow the road graph and drive on the right) ---------- */
const DIRV = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
const TRAF = { want: 0, hornT: 0 };
function focusObj() { return P.mode === 'car' && P.car ? P.car : P; }
function laneOff(n, dir, lane) { const w = dir % 2 === 0 ? n.vw : n.hw; return (w >= 4 ? (lane ? 1.5 : .5) : .5) * T; }
function spawnTraffic() {
  const L = G.level, N = L.nodes, f = focusObj(), vb = viewBounds(80);
  for (let tries = 0; tries < 25; tries++) {
    const A = N[Math.floor(Math.random() * N.length)]; const dirs = [0, 1, 2, 3].filter(k => A.nb[k] != null); if (!dirs.length) continue;
    const dir = dirs[Math.floor(Math.random() * dirs.length)], B = N[A.nb[dir]], d = DIRV[dir];
    const w = dir % 2 === 0 ? A.vw : A.hw, lane = w >= 4 && Math.random() < .5 ? 1 : 0, off = laneOff(A, dir, lane);
    const len = dist(A.x, A.y, B.x, B.y), t = .15 + Math.random() * .7, x = A.x + d.x * len * t - d.y * off, y = A.y + d.y * len * t + d.x * off;
    const dd = dist(x, y, f.x, f.y); if (dd < 650 || dd > 1500) continue;
    if (x > vb.x0 && x < vb.x1 && y > vb.y0 && y < vb.y1) continue;
    if (G.cars.some(c => dist(c.x, c.y, x, y) < 90)) continue;
    const r = Math.random(), kind = r < .55 ? 'sedan' : r < .82 ? 'taxi' : r < .94 ? 'suv' : 'van';
    const c = new Car(kind, x, y, Math.atan2(d.y, d.x)); c.ai = { type: 'traffic', from: A.id, to: B.id, dir, lane }; c.vx = d.x * 120; c.vy = d.y * 120; c.grip = 10;
    G.cars.push(c); return;
  }
}
function trafficStep(dt) {
  if (!TRAF.want || !G.level.nodes) return;
  const f = focusObj();
  for (let i = G.cars.length - 1; i >= 0; i--) { const c = G.cars[i]; if (c.ai && c.ai.type === 'traffic' && dist(c.x, c.y, f.x, f.y) > 1700) G.cars.splice(i, 1); }
  const n = G.cars.filter(c => c.ai && c.ai.type === 'traffic').length;
  if (n < TRAF.want) spawnTraffic();
  TRAF.hornT -= dt;
}
function trafficAI(c, dt) {
  const N = G.level.nodes, ai = c.ai; let A = N[ai.from], B = N[ai.to]; const d = DIRV[ai.dir];
  const off = laneOff(A, ai.dir, ai.lane), len = dist(A.x, A.y, B.x, B.y), t = (c.x - A.x) * d.x + (c.y - A.y) * d.y;
  if (t > len - T * .35) {
    const back = (ai.dir + 2) % 4, opts = [0, 1, 2, 3].filter(k => B.nb[k] != null && k !== back);
    let nd = opts.length ? (opts.includes(ai.dir) && Math.random() < .55 ? ai.dir : opts[Math.floor(Math.random() * opts.length)]) : back;
    ai.lane = (nd % 2 === 0 ? B.vw : B.hw) >= 4 ? ai.lane : 0; ai.from = B.id; ai.to = B.nb[nd]; ai.dir = nd; return;
  }
  const look = 50 + Math.abs(c.fwd()) * .22;
  const tx = A.x + d.x * (t + look) - d.y * off, ty = A.y + d.y * (t + look) + d.x * off;
  const steer = clamp(angDiff(c.a, Math.atan2(ty - c.y, tx - c.x)) * 2.6, -1, 1);
  const wide = (ai.dir % 2 === 0 ? A.vw : A.hw) >= 4;
  let target = wide ? 230 : 150;
  if (len - t < 140) target = Math.min(target, 95);
  const fx = Math.cos(c.a), fy = Math.sin(c.a); let block = 1e9, byP = false;
  const others = G.cars; const f = focusObj();
  for (const o of others) { if (o === c) continue; const rx = o.x - c.x, ry = o.y - c.y; const fd = rx * fx + ry * fy; if (fd <= 0 || fd > 120) continue; if (Math.abs(-rx * fy + ry * fx) < 24) { if (fd < block) { block = fd; byP = o === P.car; } } }
  if (P.mode === 'foot') { const rx = P.x - c.x, ry = P.y - c.y, fd = rx * fx + ry * fy; if (fd > 0 && fd < 100 && Math.abs(-rx * fy + ry * fx) < 22 && fd < block) { block = fd; byP = true; } }
  if (block < 120) target = block < 54 ? 0 : (block - 54) * 2.2;
  if (c.wait > 3.5) target = Math.max(target, 70);
  if (Math.abs(c.fwd()) < 6 && target === 0) c.wait = (c.wait || 0) + dt; else if (c.sp > 25) c.wait = 0;
  if (byP && c.wait > 1.2 && TRAF.hornT <= 0 && dist(c.x, c.y, f.x, f.y) < 400) { AU.sfx('horn'); TRAF.hornT = 3; }
  const v = c.fwd(); carDrive(c, v < target - 8 ? 1 : v > target + 8 ? -1 : 0, steer, false, dt);
}

/* ---------- pursuit (police and Kesar's SUVs) ---------- */
function nearestNode(x, y) { let b = null, bd = 1e12; for (const n of G.level.nodes) { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; b = n; } } return b; }
function nodeRoute(from, to) {
  const N = G.level.nodes, prev = new Map([[from.id, -1]]), q = [from.id];
  while (q.length) { const i = q.shift(); if (i === to.id) break; for (const j of N[i].nb) if (j != null && !prev.has(j)) { prev.set(j, i); q.push(j); } }
  if (!prev.has(to.id)) return null; const out = []; for (let i = to.id; i !== -1; i = prev.get(i)) out.push(N[i]); return out.reverse();
}
function chaseAI(c, dt, tg) {
  const L = G.level, d = dist(c.x, c.y, tg.x, tg.y);
  let ax = tg.x + (tg.vx || 0) * .45, ay = tg.y + (tg.vy || 0) * .45;
  const los = d < 650 && losClear(L, c.x, c.y, tg.x, tg.y, false);
  if (!los && L.nodes) {
    c.repath -= dt;
    if (c.repath <= 0 || !c.nav) {
      c.repath = .6; const ns = nearestNode(c.x, c.y), nt = nearestNode(tg.x, tg.y), r = ns && nt ? nodeRoute(ns, nt) : null;
      if (r && r.length > 1) { let k = 0; if (dist(c.x, c.y, r[0].x, r[0].y) < 70 || Math.abs(angDiff(c.a, Math.atan2(r[0].y - c.y, r[0].x - c.x))) > 1.9) k = 1; c.nav = r[k]; }
      else c.nav = null;
    }
    if (c.nav) { ax = c.nav.x; ay = c.nav.y; if (dist(c.x, c.y, ax, ay) < 60) c.repath = 0; }
  } else c.nav = null;
  const want = Math.atan2(ay - c.y, ax - c.x), diff = angDiff(c.a, want);
  let steer = clamp(diff * 2.4, -1, 1), thr = 1;
  const look = 55 + c.sp * .28;
  for (const s of [-.5, .5]) if (L.solidAt(c.x + Math.cos(c.a + s) * look, c.y + Math.sin(c.a + s) * look)) steer -= Math.sign(s) * .9;
  if (L.solidAt(c.x + Math.cos(c.a) * look, c.y + Math.sin(c.a) * look)) { thr = .45; }
  if (Math.abs(diff) > 2.2 && d < 160) thr = .5;
  if (c.sp < 22 && !G.scene) c.stuck += dt; else c.stuck = 0;
  if (c.stuck > 1.1) { c.rev = .9; c.stuck = 0; }
  if (c.rev > 0) { c.rev -= dt; thr = -1; steer = -steer; }
  const base = CARK[c.kind].maxV * (c.boost || 1);
  c.maxV = base * (d > 700 ? 1.12 : d < 200 ? .96 : 1);
  carDrive(c, thr, clamp(steer, -1, 1), false, dt);
}
