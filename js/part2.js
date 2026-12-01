'use strict';
/* Paid in Full, Part 2: Borrowed Time.
   Season 8: Prime collects Leo and takes him through the tear. On Prime's side of it time runs differently:
   for Traveller a year passes before Season 13, for Leo forty. This file holds Part 2's places, its people,
   its mechanics (Leo's age, switching between Leo and Traveller, Traveller's tools, Brine and the flood)
   and its chapters. It runs on the same engine as Part 1 and never changes Part 1. */

/* ---------- the people ---------- */
Object.assign(LOOK, {
  leoMid: { name: 'Leo', skin: '#c08458', hair: '#1b1410', top: '#4a5a4a', top2: '#3d4a3d', legs: '#2c3340', beard: true, col: '#3fe0d0' },
  leoOld: { name: 'Leo', skin: '#b98257', hair: '#c9c6c0', top: '#6a5a4a', top2: '#5a4b3c', legs: '#3a3a40', beard: true, col: '#3fe0d0' },
  trav: { name: 'Traveller', skin: '#b5835c', hair: '#141010', top: '#2f4d78', top2: '#253f63', legs: '#20242c', hood: true, col: '#9fd8ff' },
  ashaKid: { name: 'Asha', skin: '#a8714b', hair: '#1a1210', top: '#8a3b3b', top2: '#7a3232', legs: '#3a2e2a', col: '#ff9f7a', scale: .62 },
  asha: { name: 'Asha', skin: '#a8714b', hair: '#1a1210', top: '#2f6a6a', top2: '#275858', legs: '#2a2e36', col: '#ff9f7a' },
  tomas: { name: 'Tomas', skin: '#b98a62', hair: '#2a2018', top: '#3a4a5a', top2: '#334252', legs: '#2e3a48', cap: '#5a2a22', beard: true, col: '#ffd36a' },
  brine: { name: 'Brine', skin: '#9c7a5a', hair: '#e0ddd6', top: '#1c2a33', top2: '#16222a', legs: '#121a20', vest: '#0f1a22', cap: '#0d1419', beard: true, col: '#7fb8d8', scale: 1.22 },
  prime: { name: 'Prime', skin: '#b5835c', hair: '#0a0a0a', top: '#1a0a0e', top2: '#2a0a10', legs: '#0e0608', vest: '#5a0a12', col: '#ff4a4a' },
  divya: { name: 'Divya', skin: '#b98058', hair: '#1a1210', top: '#c9a227', top2: '#a8861f', legs: '#3a2e40', col: '#ffd36a' },
  divyaOld: { name: 'Divya', skin: '#a07a5a', hair: '#efefef', top: '#8a7a3a', top2: '#7a6a30', legs: '#3a2e40', col: '#ffd36a', scale: .9 },
  rosa: { name: 'Rosa', skin: '#b07a54', hair: '#3a2a20', top: '#a8503a', top2: '#8f4330', legs: '#3b3f4a', col: '#ffb36a' },
  collector: { name: 'Collector', skin: '#9a7050', hair: '#111', top: '#1a1a1e', top2: '#2a0e12', legs: '#141418', cap: '#7a1418', col: '#ff5a5a' },
  reddy: { name: 'Mr. Reddy', skin: '#9c6a46', hair: '#888', top: '#e9e2cf', top2: '#d6cdb6', legs: '#3a3a3a', col: '#ffd36a' }
});

/* ---------- state and mechanics ---------- */
const P2 = { age: 19, who: 'leo', stam: 1, scanT: 0, scanCD: 0, buddy: null, guns: {}, brine: null, traps: [], followers: [], saved: 0, forgeCost: 0 };
const AGE_AT = [19, 25, 45, 58, 58];
function p2Reset() {
  Object.assign(P2, { who: 'leo', stam: 1, scanT: 0, scanCD: 0, buddy: null, brine: null, traps: [], followers: [], saved: 0, forgeCost: 0 });
  P2.guns = { leo: { has: true, mag: 8, cap: 8, res: 24, reload: 0, cd: 0 }, trav: { has: true, mag: 1, cap: 1, res: 14, reload: 0, cd: 0, harpoon: true } };
}
function leoLook() { return P2.age < 30 ? 'leo' : P2.age < 48 ? 'leoMid' : 'leoOld'; }
function p2SetAge(a, flash) {
  const up = a > P2.age; P2.age = Math.round(a * 10) / 10;
  if (P2.who === 'leo') { P.look = LOOK[leoLook()]; P.key = leoLook(); }
  if (flash && up) { const el = $('debt'); el.classList.add('up'); setTimeout(() => el.classList.remove('up'), 1600); AU.sfx('stamp'); const d = $('dmg'); d.style.background = 'radial-gradient(ellipse at center,rgba(200,200,210,0) 40%,rgba(200,200,210,.55) 100%)'; d.style.opacity = .8; setTimeout(() => { d.style.background = ''; }, 900); }
  if (G.part === 2) { SAVE2.age = P2.age; persist(); }
}
const P2K = {
  old: () => G.part === 2 && P2.who === 'leo' && P2.age >= 50,
  // old Leo walks slower and tires; Traveller is quick
  speed: () => G.part !== 2 ? 1 : P2.who === 'trav' ? 1.12 : P2.age >= 50 ? .8 : P2.age >= 40 ? .92 : 1,
  canSprint: () => G.part !== 2 || P2.who === 'trav' || P2.age < 50 || P2.stam > .08,
  // a hand tremor that grows with age: it sways the aim
  tremor: () => G.part === 2 && P2.who === 'leo' ? clamp((P2.age - 47) / 12, 0, 1) : 0,
  flood: () => G.level && G.level.flood ? clamp(1 - G.level.flood.h / 26, .45, 1) : 1
};
function p2Spawn(who, x, y, a) {
  // the controlled one is P; the other follows as a partner
  P2.who = who; P.look = LOOK[who === 'leo' ? leoLook() : 'trav']; P.key = who === 'leo' ? leoLook() : 'trav';
  P.gun = P2.guns[who]; P.wpn = 'gun'; placePlayer(x, y, a);
}
function p2Buddy(x, y) {
  const other = P2.who === 'leo' ? 'trav' : 'leo';
  const b = makeGuard({ route: [[x / T - .5, y / T - .5], [x / T - .5, y / T - .5]], light: false }, 500, other === 'leo' ? leoLook() : 'trav');
  b.guard = false; b.buddy = true; b.who = other; b.x = x; b.y = y; b.hp2 = 100; b.state = 'buddy';
  G.npcs.push(b); P2.buddy = b; return b;
}
function p2Switch() {
  const b = P2.buddy; if (!b || G.scene || P.mode !== 'foot' || G.failed) return;
  [P.x, b.x] = [b.x, P.x]; [P.y, b.y] = [b.y, P.y]; [P.a, b.a] = [b.a, P.a]; [P.hp, b.hp2] = [b.hp2, P.hp];
  P2.who = b.who; b.who = P2.who === 'leo' ? 'trav' : 'leo';
  P.look = LOOK[P2.who === 'leo' ? leoLook() : 'trav']; b.look = LOOK[b.who === 'leo' ? leoLook() : 'trav'];
  P.gun = P2.guns[P2.who]; P.wpn = 'gun'; b.path = null;
  CAM.x = CAM.tx = P.x; CAM.y = CAM.ty = P.y; AU.sfx('swap'); toast(P2.who === 'leo' ? 'Leo · slow, quiet, knows every street' : 'Traveller · fast, loud, scanner and harpoon', 2.2);
  if (R3.dyn) { R3.dyn.delete(b); }
}
function p2BuddyStep(dt) {
  const b = P2.buddy; if (!b || G.scene) return;
  if (b.stay) { b.speed = 0; return; }
  const d = dist(b.x, b.y, P.x, P.y);
  if (d > 34) { if (b.repath > .6) b.repath = .6; guardMove(b, P.x, P.y, d > 160 ? 220 : 140, dt); } else b.speed = 0;
  // the partner fights too: a shot at whoever is hunting you
  b.fireT = (b.fireT || 0) - dt;
  if (b.fireT <= 0) {
    b.fireT = b.who === 'trav' ? 1.6 : 1.2;
    let tg = null, td = 320;
    for (const g of G.guards) { if (g.state !== 'alert' || g.passive) continue; const gd = dist(b.x, b.y, g.x, g.y); if (gd < td && losClear(G.level, b.x, b.y, g.x, g.y, false)) { tg = g; td = gd; } }
    if (tg) {
      b.a = Math.atan2(tg.y - b.y, tg.x - b.x); const hit = Math.random() < (b.who === 'trav' ? .55 : .4);
      FX.push({ t: 'tr', x0: b.x, y0: b.y, z0: 11.4, x1: tg.x, y1: tg.y, z1: hit ? 10 : 4, l: .08, L: .08, col: b.who === 'trav' ? '#bfe8ff' : '#ffe9b0' });
      AU.sfx('shotE', .6); if (hit) { tg.hp -= b.who === 'trav' ? 150 : 45; if (tg.hp <= 0) knockDown(tg, 'shot'); }
    }
  }
}
function p2Scan() {
  if (P2.who !== 'trav' || P2.scanCD > 0 || G.scene) return;
  P2.scanT = 6; P2.scanCD = 9; AU.sfx('msg'); toast('Scanner · guards, traps and clean doors show for six seconds', 2.5);
}
function p2TrapsStep(dt) {
  for (const t of P2.traps) {
    if (!t.armed) continue;
    const seenBy = (P2.who === 'leo' && dist(P.x, P.y, t.x, t.y) < 220) || P2.scanT > 0; t.seen = seenBy;
    const hit = dist(P.x, P.y, t.x, t.y) < 10 || (P2.buddy && dist(P2.buddy.x, P2.buddy.y, t.x, t.y) < 10 && !(P2.who === 'trav' && t.seen));
    if (hit) {
      t.armed = false; AU.sfx('alert'); shake(4); toast('A tripwire. <b>They heard that.</b>', 2.5);
      if (dist(P.x, P.y, t.x, t.y) < 30) hurtPlayer(15);
      for (const g of G.guards) if (g.state !== 'down' && !g.passive && dist(g.x, g.y, t.x, t.y) < 700) { g.last = { x: t.x, y: t.y }; guardAlert(g, 'relay'); }
    }
  }
}
// Brine walks, he never runs. A door with a clean name over it stops him.
function p2BrineStep(dt) {
  const br = P2.brine; if (!br || G.scene || G.failed || G.won) return;
  const d = dist(br.x, br.y, P.x, P.y);
  if (d < 20) { G.fail('taken'); return; }
  br.knockT = (br.knockT || 0) - dt;
  let blocked = false;
  for (const dr of G.level.doors) if (dr.clean && dist(br.x, br.y, dr.x, dr.y) < 46 && dist(P.x, P.y, dr.x, dr.y) < d) { blocked = true; break; }
  if (blocked) { br.speed = 0; if (br.knockT <= 0) { br.knockT = 3; AU.sfx('knock'); bark('brine', '…', 1.2); } }
  else { if (br.repath > .8) br.repath = .8; guardMove(br, P.x, P.y, br.spd || 60, dt); }
  if (Math.random() < .4) puff(br.x + (Math.random() - .5) * 8, br.y + (Math.random() - .5) * 8, { vy: 6, s: 2, s2: 5, c: '#7fb8d8', a: .5, L: .8 });
}
function p2FollowersStep(dt) {
  P2.followers.forEach((f, i) => {
    if (f.safe) { f.speed = 0; return; }
    const lead = i ? P2.followers[i - 1] : P, d = dist(f.x, f.y, lead.x, lead.y);
    if (d > 26) { if (f.repath > .7) f.repath = .7; guardMove(f, lead.x, lead.y, 150, dt); } else f.speed = 0;
  });
}
function p2Step(dt) {
  if (G.part !== 2) return;
  const sprinting = IN.sprint && P.speed > 40;
  if (P2K.old()) P2.stam = clamp(P2.stam + (sprinting ? -.34 : .14) * dt, 0, 1); else P2.stam = 1;
  P2.scanT = Math.max(0, P2.scanT - dt); P2.scanCD = Math.max(0, P2.scanCD - dt);
  if ((IN.throw || IN.sw) && P2.buddy) p2Switch();
  if (IN.view && P.mode === 'foot') p2Scan();
  p2BuddyStep(dt); p2TrapsStep(dt); p2BrineStep(dt); p2FollowersStep(dt);
  const L = G.level;
  if (L && L.flood && !G.scene && !G.won) {
    L.flood.h = Math.min(L.flood.max, L.flood.h + L.flood.rate * dt);
    if (L.flood.h > 20) { P.hurtT = 0; P.hp -= 5 * dt; if (P.hp <= 0) G.fail('drowned'); }
    if (Math.random() < .3) puff(P.x + (Math.random() - .5) * 30, P.y + (Math.random() - .5) * 30, { s: 2, s2: 6, c: '#5a8aa8', a: .25, L: .6 });
  }
}
// Leo's forged doors: only Leo can put a clean name over a door, and in the later years it costs him
function p2DoorPrompt(d) {
  if (!d.forged) return null;
  if (P2.who !== 'leo') return { label: 'A forged lock · only Leo', fn: () => toast('Leo can open this. Switch with ' + hint('<kbd>Tab</kbd>', '<b>Switch</b>') + '.', 2.5) };
  if (!d._item) d._item = { x: d.x, y: d.y, r: 50, label: 'Forge a clean name', hold: P2.age >= 50 ? 2.6 : 2, use: () => { d.forged = false; d.locked = false; d.clean = true; d.want = 1; AU.sfx('stamp'); toast('A clean name over the door.', 2); if (P2.forgeCost) p2SetAge(P2.age + P2.forgeCost, true); } };
  return { label: d._item.label, item: d._item };
}

/* ---------- the places ---------- */
// Prime's Bangalore: the same streets under a red sky, Prime's statues at the crossings, collectors on patrol.
// With memory on it's Leo's own Bangalore, in daylight, the way he remembers it.
function buildRed(o = {}) {
  const W = 72, H = 72, mem = !!o.memory;
  const L = new Level(W, H, { fill: TL.WALK, ambient: mem ? '#efdcbc' : '#5c2c36', amb: mem ? .95 : .3, kind: mem ? 'memory' : 'red', name: mem ? 'Bangalore' : "Prime's Bangalore", outT: TL.BLD, seed: mem ? 61 : 23, walkCol: mem ? '#a49a8a' : '#7e7670' });
  const R = rand(mem ? 61 : 53), pick = a => a[Math.floor(R() * a.length)];
  const VX = [4, 16, 28, 40, 52, 64];
  L.rv = new Int16Array(W * H).fill(-1); L.rh = new Int16Array(W * H).fill(-1);
  L.roadsV = VX.map(x => ({ x, w: 2, y0: 4, y1: 65 })); L.roadsH = VX.map(y => ({ y, w: 2, x0: 4, x1: 65 }));
  L.roadsV.forEach((r, i) => { for (let y = r.y0; y <= r.y1; y++) for (let x = r.x; x < r.x + 2; x++) { L.set(x, y, TL.ROAD); L.rv[y * W + x] = i; } });
  L.roadsH.forEach((r, i) => { for (let x = r.x0; x <= r.x1; x++) for (let y = r.y; y < r.y + 2; y++) { L.set(x, y, TL.ROAD); L.rh[y * W + x] = i; } });
  // a ring of buildings closes the district in, so its edge is never an invisible wall
  for (let x = 0; x < W; x += 4) { L.bld(x, 0, Math.min(W - 1, x + 3), 2, 90 + R() * 200, { col: pick(['#8a5a4a', '#7a6a5a', '#9a7a62']), win: 1 }); L.bld(x, H - 3, Math.min(W - 1, x + 3), H - 1, 90 + R() * 200, { col: pick(['#8a5a4a', '#7a6a5a', '#9a7a62']), win: 1 }); }
  for (let y = 3; y < H - 3; y += 4) { L.bld(0, y, 2, Math.min(H - 4, y + 3), 90 + R() * 200, { col: '#7a6a5a', win: 1 }); L.bld(W - 3, y, W - 1, Math.min(H - 4, y + 3), 90 + R() * 200, { col: '#8a5a4a', win: 1 }); }
  const special = {};
  const place = (bx, by, fn) => { special[bx + ',' + by] = fn; };
  // Block 9, where Leo lives; the Registry; Tomas's garage; the market square; the pumphouse
  place(1, 1, (x0, y0, x1, y1) => { L.bld(x0 + 1, y0 + 1, x1 - 1, y1 - 2, 120, { col: '#7a5a4a', win: 1, lit: .55, roof: 'flat' }); L.mark('block', (x0 + x1) / 2, y1); L.deco({ t: 'sign', x: ((x0 + x1) / 2 + .5) * T, y: (y1 - 1) * T + 3, text: mem ? 'GREEN VIEW APTS' : 'BLOCK 9', col: '#ffcf7a', size: 8, z: 34 }); });
  place(3, 1, (x0, y0, x1, y1) => { L.bld(x0 + 1, y0 + 1, x1 - 1, y1 - 2, 90, { col: '#8a8478', roofCol: '#6a665e', win: 1, lit: .3 }); L.mark('registry', (x0 + x1) / 2, y1); L.deco({ t: 'sign', x: ((x0 + x1) / 2 + .5) * T, y: (y1 - 1) * T + 3, text: 'REGISTRY', col: '#ff8a8a', size: 9, z: 36 }); });
  place(1, 3, (x0, y0, x1, y1) => { L.bld(x0 + 1, y0 + 2, x1 - 1, y1 - 1, 44, { col: '#5e6670', roof: 'ware' }); L.mark('garage', (x0 + x1) / 2, y0); L.deco({ t: 'sign', x: ((x0 + x1) / 2 + .5) * T, y: (y0 + 2) * T - 3, text: "TOMAS · REPAIRS", col: '#ffd36a', size: 8, z: 30 }); });
  place(2, 2, (x0, y0, x1, y1) => {
    L.mark('market', (x0 + x1) / 2, (y0 + y1) / 2 + 2); L.mark('chai', (x0 + x1) / 2 + 2, (y0 + y1) / 2);
    L.bld(Math.round((x0 + x1) / 2) + 2, Math.round((y0 + y1) / 2) - 1, Math.round((x0 + x1) / 2) + 2, Math.round((y0 + y1) / 2) - 1, 24, { col: '#c0392b', roof: 'stall', tile: TL.CRATE });
    for (let i = 0; i < 6; i++) L.deco({ t: 'tree', x: (x0 + 1 + R() * (x1 - x0 - 1)) * T, y: (y0 + 1 + R() * (y1 - y0 - 1)) * T, s: 1.2, r: R() * 6 });
    if (!mem) { L.deco({ t: 'statue', x: ((x0 + x1) / 2 + .5) * T, y: ((y0 + y1) / 2 - 2) * T, big: true }); L.obst.push({ x: ((x0 + x1) / 2 + .5) * T, y: ((y0 + y1) / 2 - 2) * T, r: 22 }); }
    L.light(((x0 + x1) / 2 + .5) * T, ((y0 + y1) / 2) * T, 260, mem ? '#ffe2b0' : '#ff8a6a', mem ? .15 : .7);
  });
  place(4, 4, (x0, y0, x1, y1) => { L.bld(x0 + 1, y0 + 1, x1 - 1, y1 - 1, 70, { col: '#4a5a62', roof: 'ware' }); L.mark('pump', (x0 + x1) / 2, y0 - .5); L.deco({ t: 'sign', x: ((x0 + x1) / 2 + .5) * T, y: (y0 + 1) * T + 3, text: 'PUMPHOUSE 3', col: '#7fd8ff', size: 8, z: 34 }); });
  for (let by = 0; by < 5; by++) for (let bx = 0; bx < 5; bx++) {
    const x0 = VX[bx] + 2, x1 = VX[bx + 1] - 1, y0 = VX[by] + 2, y1 = VX[by + 1] - 1;
    if (special[bx + ',' + by]) { special[bx + ',' + by](x0, y0, x1, y1); continue; }
    if (R() < .12) { L.rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, TL.GRASS); for (let i = 0; i < 7; i++) L.deco({ t: 'tree', x: (x0 + 1.5 + R() * (x1 - x0 - 2)) * T, y: (y0 + 1.5 + R() * (y1 - y0 - 2)) * T, s: 1 + R() * .4, r: R() * 6 }); continue; }
    const lots = []; splitLots(x0 + 1, y0 + 1, x1 - 1, y1 - 1, 2, R, lots);
    for (const [a, b, c, d] of lots) L.bld(a, b, c, d, 50 + R() * 170, { col: pick(mem ? ['#d9c9a8', '#c9a87a', '#e0d4bc', '#b9a58a'] : ['#8a5a4a', '#7a6a5a', '#9a7a62', '#6a5048', '#8a7a6a']), win: 1, lit: mem ? .25 : .45, roof: 'flat' });
  }
  // rain trees down the pavements, lamps, statues of Prime at some crossings, puddles
  for (const r of L.roadsV) for (let y = r.y0 + 2; y <= r.y1; y += 5) { if (L.get(r.x - 1, y) === TL.WALK) L.deco({ t: 'tree', x: (r.x - .5) * T, y: (y + .5) * T, s: 1.3, r: y }); if (L.get(r.x + 2, y + 2) === TL.WALK) L.deco({ t: 'tree', x: (r.x + 2.5) * T, y: (y + 2.5) * T, s: 1.3, r: y + 1 }); }
  const lampAt = (tx, ty, a) => { if (L.get(tx, ty) !== TL.WALK) return; const x = (tx + .5) * T - Math.cos(a) * 12, y = (ty + .5) * T - Math.sin(a) * 12, col = mem ? '#ffe9c0' : '#ff9a6a'; L.deco({ t: 'lamp', x, y, a, col }); L.light(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 170, col, mem ? .25 : .7); };
  for (const r of L.roadsH) for (let x = r.x0 + 2; x <= r.x1; x += 4) { lampAt(x, r.y - 1, Math.PI / 2); lampAt(x + 2, r.y + 2, -Math.PI / 2); }
  if (!mem) for (const x of [16, 40, 64]) for (const y of [16, 40]) { L.deco({ t: 'statue', x: (x - .2) * T, y: (y - .2) * T, big: true, small: true }); L.obst.push({ x: (x - .2) * T, y: (y - .2) * T, r: 10 }); }
  for (let i = 0; i < 40; i++) L.deco({ t: 'puddle', x: (4 + R() * 62) * T, y: (4 + R() * 62) * T, rx: 20 + R() * 50, ry: 10 + R() * 22, a: R() });
  buildGraph(L);
  return L;
}
// Block 9 from the inside: a corridor of flats, the stairwell, the pump room, and the courtyard at the end
function buildBlockIn(o = {}) {
  const L = new Level(44, 28, { fill: TL.FLOOR, outT: TL.BLD, ambient: o.flood ? '#2a3448' : '#3a3040', amb: .3, kind: 'block', name: 'Block 9', under: TL.FLOOR, seed: 31, floorCol: '#8c7e6a' }); L.ceil = 46;
  const W = (a, b, c, d) => L.wall(a, b, c, d, 46, '#9a8a78');
  W(0, 0, 43, 0); W(0, 27, 43, 27); W(0, 1, 0, 26); W(43, 1, 43, 26);
  // north flats (doors onto the corridor at row 11) and south rooms (doors at row 15)
  const nx = [[1, 8], [10, 17], [19, 26], [28, 35], [37, 42]];
  for (let i = 0; i < 4; i++) W(nx[i][1] + 1, 1, nx[i][1] + 1, 10);
  for (let i = 0; i < 4; i++) W(nx[i][1] + 1, 16, nx[i][1] + 1, 26);
  for (const [a, b] of nx) { const dx = Math.round((a + b) / 2); W(a, 11, dx - 1, 11); W(dx + 1, 11, b + (b < 42 ? 1 : 0), 11); W(a, 15, dx - 1, 15); W(dx + 1, 15, b + (b < 42 ? 1 : 0), 15); L.door(dx, 11, { col: '#6a4a32' }); L.door(dx, 15, { col: '#6a4a32' }); }
  L.rect(1, 12, 42, 14, TL.FLOOR);
  for (let x = 3; x < 43; x += 6) L.light(x * T, 13.5 * T, 150, '#ffcf8a', .5);
  // furniture in the flats
  for (const [a, b] of nx) { L.bld(a, 1, a + 1, 2, 12, { col: '#e9e4da', roof: 'bed', tile: TL.CRATE }); L.bld(b - 1, 7, b, 8, 14, { col: '#5a3b26', roof: 'desk', tile: TL.CRATE }); L.light(((a + b) / 2 + .5) * T, 5 * T, 140, '#ffd9a0', .45); }
  // the pump room (south, fourth room) with its pump, and the stairwell (south, last room)
  L.bld(30, 20, 33, 22, 30, { col: '#4a5a62', roof: 'ware', tile: TL.CRATE });
  L.light(31.5 * T, 23 * T, 160, '#7fd8ff', .5);
  L.deco({ t: 'sign', x: 31.5 * T, y: 15.6 * T, text: 'PUMP', col: '#7fd8ff', size: 11, z: 30 });
  L.deco({ t: 'sign', x: 39.5 * T, y: 15.6 * T, text: 'STAIRS', col: '#ffcf7a', size: 11, z: 30 });
  // the courtyard: in the last chapter, the tear opens here
  L.deco({ t: 'sign', x: 4.5 * T, y: 15.6 * T, text: 'COURTYARD', col: '#cfd6e8', size: 11, z: 30 });
  if (o.tear) { L.deco({ t: 'tear', x: 4.5 * T, y: 22 * T, big: true }); L.light(4.5 * T, 22 * T, 320, '#d8c8ff', .9); }
  L.mark('leoBed', 22, 5); L.mark('leoDoor', 22, 12); L.mark('divya', 31, 5); L.mark('divyaDoor', 31, 12); L.mark('pump', 31, 18); L.mark('stairs', 40, 20); L.mark('tear', 4, 21); L.mark('start', 22, 6);
  L.mark('f1', 13, 5); L.mark('f2', 40, 5); L.mark('f3', 13, 21); L.mark('f4', 22, 21); L.mark('cor', 22, 13);
  return L;
}
// the Registry: archive shelves, offices with forged-name desks, collectors on the night shift
function buildRegistry() {
  const L = new Level(50, 32, { fill: TL.FLOOR, outT: TL.BLD, ambient: '#3a3444', amb: .26, kind: 'registry', name: 'The Registry', under: TL.FLOOR, seed: 41, floorCol: '#a89c88' }); L.ceil = 54;
  const W = (a, b, c, d) => L.wall(a, b, c, d, 54, '#b8ae9a');
  W(0, 0, 49, 0); W(0, 31, 23, 31); W(27, 31, 49, 31); W(0, 1, 0, 30); W(49, 1, 49, 30);
  L.door(25, 31, { col: '#4a3a2a' }); L.rect(24, 31, 26, 31, TL.FLOOR); L.set(24, 31, TL.BLD); L.set(26, 31, TL.BLD);
  // the archive: rows of tall shelves you can hide between
  for (let y = 4; y <= 20; y += 4) for (const [a, b] of [[4, 12], [15, 23], [27, 35]]) L.bld(a, y, b, y, 40, { col: '#5a4a3a', roof: 'wall', tile: TL.BLD });
  // offices along the east wall, each with a desk where names are forged
  W(38, 1, 38, 6); W(38, 8, 38, 14); W(38, 16, 38, 22); W(39, 9, 48, 9); W(39, 16, 48, 16); L.door(38, 7, { vert: true, col: '#4a3a2a' }); L.door(38, 15, { vert: true, col: '#4a3a2a' });
  L.rect(39, 1, 48, 8, TL.CARPET);
  for (const [x, y] of [[44, 4], [44, 12], [44, 19]]) L.bld(x, y, x + 1, y, 16, { col: '#5a3b26', roof: 'desk', tile: TL.CRATE });
  for (const [x, y] of [[44, 5.5], [44, 13.5], [44, 20.5]]) L.light(x * T, y * T, 150, '#ffd9a0', .55);
  for (let x = 6; x < 36; x += 8) for (let y = 2; y < 26; y += 8) L.light(x * T, y * T, 160, '#e8eef8', .45);
  L.light(25 * T, 29 * T, 180, '#ffcf8a', .6);
  L.mark('start', 25, 29); L.mark('exit', 25, 30); L.mark('f1', 44, 5); L.mark('f2', 44, 13); L.mark('f3', 44, 20);
  L.guards = [{ route: [[2, 26], [36, 26]] }, { route: [[13, 2], [13, 22]] }, { route: [[25, 3], [25, 22]] }, { route: [[36, 2], [36, 24]] }, { route: [[42, 11], [47, 11]], light: false, talk: true }, { route: [[2, 2], [2, 24]] }];
  return L;
}
// Pumphouse 3: Brine's book is kept past a flooded channel. It takes both of them.
function buildPump() {
  const L = new Level(54, 34, { fill: TL.FLOOR, outT: TL.BLD, ambient: '#24303e', amb: .22, kind: 'pump', name: 'Pumphouse 3', under: TL.FLOOR, seed: 47, floorCol: '#7a7e84' }); L.ceil = 60;
  const W = (a, b, c, d) => L.wall(a, b, c, d, 60, '#6a7078');
  W(0, 0, 53, 0); W(0, 33, 53, 33); W(0, 1, 0, 32); W(53, 1, 53, 32);
  // the west hall, then a wall with a forged lock
  W(19, 1, 19, 15); W(19, 17, 19, 32); L.door(19, 16, { vert: true, locked: true, forged: true, col: '#3a5a4a' });
  for (const [x, y] of [[6, 6], [12, 9], [6, 24], [12, 22], [16, 12]]) L.bld(x, y, x + 1, y + 1, 20, { col: '#9a6a43', roof: 'crate', tile: TL.CRATE });
  // the channel: Leo can't cross it until the walkway comes down
  L.rect(21, 1, 26, 32, TL.WATER);
  // the east hall, and a steel shutter in front of the book room
  W(40, 1, 40, 15); W(40, 17, 40, 32); L.door(40, 16, { vert: true, locked: true, key: 'shutter', col: '#5a5f68' });
  for (const [x, y] of [[30, 6], [34, 24], [31, 18]]) L.bld(x, y, x + 1, y + 1, 30, { col: '#4a5a62', roof: 'ware', tile: TL.CRATE });
  L.bld(46, 14, 47, 18, 18, { col: '#5a3b26', roof: 'desk', tile: TL.CRATE });
  for (const [x, y] of [[8, 16], [30, 10], [30, 24], [46, 10], [46, 22]]) L.light(x * T, y * T, 180, '#9fd8ff', .5);
  for (let y = 3; y < 33; y += 6) L.light(23.5 * T, y * T, 140, '#7fb8d8', .5);
  L.mark('start', 3, 16); L.mark('ropeA', 18, 8); L.mark('ropeB', 28, 8); L.mark('sluice', 28, 12); L.mark('shutter', 38, 16); L.mark('book', 45, 16); L.mark('door', 18, 16);
  L.traps = [[10, 16], [14, 13], [15, 20]].map(([x, y]) => ({ x: (x + .5) * T, y: (y + .5) * T }));
  L.guards = [{ route: [[30, 3], [37, 3], [37, 30], [30, 30]] }, { route: [[33, 14], [33, 20]], talk: true }, { route: [[43, 4], [51, 4]] }, { route: [[43, 28], [51, 28]] }];
  return L;
}

/* ---------- painted scenes for Part 2 ---------- */
Object.assign(CARDS, {
  collected(c, w, h, t) {
    sky(c, w, h, [[0, '#1a0206'], [.5, '#4a0a14'], [.75, '#8a2a20'], [.76, '#120408'], [1, '#06020a']]);
    const hz = h * .76, up = skyline(w, h, 71, h * .34, .1, .3, '#2a0a10', ['#ff6a5a'], 0);
    c.save(); c.translate(0, h * .34); c.scale(1, -1); c.drawImage(up, 0, -h * .34); c.restore();
    const near = skyline(w, h, 72, hz, .05, .22, '#0a0408', ['#ffcf7a', '#ff9a8a'], 0); c.drawImage(near, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,190,220,${.4 + .2 * Math.sin(t * 3)})`; c.lineWidth = 6; c.beginPath();
    for (let i = 0; i <= 16; i++) { const x = w * (.05 + i / 16 * .9), y = h * (.42 + Math.sin(i * 1.7) * .02) + (hash(i, 9) - .5) * h * .03; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; c.stroke(); c.restore();
    for (let i = 0; i < 7; i++) { const k = (t * .08 + i / 7) % 1; sil(c, w * (.3 + i * .07), lerp(h * .95, h * .45, k), h * .14 * (1 - k * .4), `rgba(10,4,8,${1 - k})`); }
    sil(c, w * .18, h * .97, h * .34, '#05020a');
  },
  chai(c, w, h, t) {
    sky(c, w, h, [[0, '#f6d7a0'], [.6, '#f0c088'], [1, '#c9905a']]);
    const sun = c.createRadialGradient(w * .8, h * .2, 0, w * .8, h * .2, h * .5); sun.addColorStop(0, 'rgba(255,250,220,.9)'); sun.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = sun; c.fillRect(0, 0, w, h);
    c.drawImage(skyline(w, h, 81, h * .7, .1, .3, '#c9a07a', null, 0), 0, 0);
    c.fillStyle = '#6a4a30'; c.fillRect(w * .3, h * .55, w * .4, h * .08); c.fillStyle = '#c0392b'; for (let i = 0; i < 8; i++) { c.fillStyle = i & 1 ? '#f1e9da' : '#c0392b'; c.fillRect(w * .28 + i * w * .055, h * .4, w * .055, h * .06); }
    c.fillStyle = '#5a3a24'; c.fillRect(w * .3, h * .63, w * .02, h * .3); c.fillRect(w * .68, h * .63, w * .02, h * .3);
    for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,240,210,.9)'; c.fillRect(w * (.4 + i * .06), h * .51, w * .015, h * .04); }
    sil(c, w * .5, h * .9, h * .4, '#3a2416');
    sil(c, w * .82, h * .97, h * .45, '#2a1a10', { flip: true });
    c.fillStyle = 'rgba(160,20,30,.9)'; c.fillRect(w * .08, h * .82, w * .14, h * .07); c.fillStyle = '#20242c'; c.fillRect(w * .1, h * .78, w * .08, h * .04);
  },
  arrive(c, w, h, t) {
    CARDS.collected(c, w, h, t * .5);
    const x = w * .55, y = h * .7, k = .5 + .5 * Math.sin(t * 4); const g = c.createRadialGradient(x, y - h * .15, 0, x, y - h * .15, h * .4); g.addColorStop(0, `rgba(220,210,255,${.5 + k * .3})`); g.addColorStop(1, 'rgba(200,180,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,255,255,${.6 + k * .4})`; c.fillRect(x - 2, y - h * .45, 4, h * .45); c.restore();
    sil(c, x + w * .04, y + h * .2, h * .32, '#0a0610');
  },
  stairwell(c, w, h, t) {
    sky(c, w, h, [[0, '#101826'], [1, '#05080e']]);
    c.fillStyle = '#1a2230'; for (let i = 0; i < 8; i++) c.fillRect(w * .1 + i * w * .06, h * (.3 + i * .07), w * .5, h * .02);
    const dx = w * .58; c.fillStyle = '#2a1a10'; c.fillRect(dx, h * .2, w * .18, h * .75); const lg = c.createLinearGradient(dx, 0, dx + w * .18, 0); lg.addColorStop(0, 'rgba(220,210,255,.0)'); lg.addColorStop(1, 'rgba(220,210,255,.25)'); c.fillStyle = lg; c.fillRect(dx, h * .2, w * .18, h * .75);
    const wl = h * (.86 - Math.min(.3, t * .02)); c.fillStyle = 'rgba(40,90,120,.75)'; c.fillRect(0, wl, w, h - wl);
    c.strokeStyle = 'rgba(160,220,255,.35)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= w; x += 12) c.lineTo(x, wl + Math.sin(x * .05 + t * 2) * 3); c.stroke();
    sil(c, dx - w * .02, h * .95, h * .42, '#06070a');
  },
  rooftop(c, w, h, t) {
    sky(c, w, h, [[0, '#2a3a66'], [.5, '#c98a7a'], [.66, '#f2b880'], [.67, '#3a3c48'], [1, '#22242c']]);
    c.drawImage(skyline(w, h, 91, h * .67, .05, .2, '#4a4458', ['#ffd790'], 0), 0, 0);
    c.fillStyle = '#18191f'; c.fillRect(0, h * .8, w, h * .2);
    sil(c, w * .4, h * .9, h * .36, '#08080b', { sit: true });
    sil(c, w * .55, h * .9, h * .36, '#08080b', { sit: true, flip: true });
    c.strokeStyle = '#08080b'; c.lineWidth = 4; c.beginPath(); c.moveTo(w * .62, h * .78); c.lineTo(w * .78, h * .62); c.stroke();
    c.fillStyle = 'rgba(160,220,255,.95)'; c.fillRect(w * .46, h * .7, 5, 8);
  }
});

/* ---------- chapters ---------- */
async function knock(n, where) { AU.sfx('knock'); shake(n * 1.5); const el = $('cap'); el.innerHTML = `<b>Knock.</b><span>${where}</span>`; el.classList.remove('hide', 'out'); clearTimeout(caption.t); caption.t = setTimeout(() => el.classList.add('out'), 2600); await playWait(1.4); }
function p2Level(L) { const r = setLevel(L); p2Reset(); P2.traps = (L.traps || []).map(t => ({ ...t, armed: true })); P.coins = 0; return r; }
function p2Guards(L) { G.guards = (L.guards || []).map((d, i) => { const g = makeGuard(d, i, 'collector'); g.talk = !!d.talk; return g; }); }

async function p2c1(cp) {
  p2SetAge(19);
  if (cp <= 0) {
    await card('collected', async () => {
      caption('Bangalore', 'The night the sky came down');
      await wait(1);
      await say(null, 'The red city pressed down until the two skylines touched.');
      await say(null, 'A man with a familiar face walked through the market, choosing.');
      await say('prime', 'That one.');
      await say('leo', 'You look like my friend.');
      await say('prime', 'Somewhere, I am.');
    });
  }
  const L = p2Level(buildBlockIn()); AU.mood = 1;
  p2Spawn('leo', L.marks.start.x, L.marks.start.y, Math.PI / 2);
  if (cp <= 0) {
    await chapterCard(1, 'Collected', "Prime's Bangalore · Block 9 · 23:10");
    await voiceNote(["Dad. I don't know where this is. The sky's the wrong colour.", 'They gave me a room and a number. Nine.', "Someone's crying next door. I'm not going to knock."]);
    checkpoint(1);
  }
  if (G.cp <= 1) {
    setObj('Look around the building', L.marks.stairs);
    toast(hint('Mouse to look · <kbd>WASD</kbd> to walk · <kbd>E</kbd> for doors', 'Left side to walk, right side to look.'), 6);
    await until(() => nearP(L.marks.stairs, 60));
    await knock(1, 'Out in the street');
    setObj('Go back to your room', L.marks.leoBed);
    await until(() => nearP(L.marks.leoBed, 50));
    await knock(2, 'Somewhere in the building');
    const br = addNPC('brine', L.marks.divyaDoor.x - 60, L.marks.divyaDoor.y + 40, 0);
    await scene(async () => {
      for (const d of L.doors) if (dist(d.x, d.y, L.marks.leoDoor.x, L.marks.leoDoor.y) < 10) d.want = 1;
      await camTo(L.marks.divyaDoor.x - 30, L.marks.divyaDoor.y + 20, 300, .8);
      await walkTo(br, L.marks.divyaDoor.x, L.marks.divyaDoor.y + 22, 30); br.a = -Math.PI / 2;
      await knock(3, 'At the door next to his');
      await say(null, 'Three knocks. The third was on the door next to his.');
      await say(null, 'Leo shut his door and sat with his back against it until it was light.');
    });
    removeNPC(br);
    checkpoint(2);
  }
  // morning: the young woman next door is ninety, and soaked through
  const dv = addNPC('divyaOld', L.marks.divya.x, L.marks.divya.y, Math.PI / 2);
  for (const d of L.doors) if (dist(d.x, d.y, L.marks.divyaDoor.x, L.marks.divyaDoor.y) < 10) d.want = 1;
  caption('Morning', 'Block 9');
  setObj("Look in on the woman next door", L.marks.divya);
  await until(() => nearP(L.marks.divya, 60));
  await scene(async () => {
    faceTo(dv, P); faceTo(P, dv);
    await say('divya', 'What year is it?');
    await say('leo', "I don't know what year it is here.");
    await say('divya', 'I was twenty-six last night.');
    await say('divya', "There's a pump running downstairs. There's never been a pump.");
  });
  setObj('Find the pump', L.marks.pump);
  await until(() => nearP(L.marks.pump, 50));
  G.won = true; setObj('');
  await scene(async () => {
    await camTo(L.marks.pump.x, L.marks.pump.y + 40, 260, .8);
    await say(null, 'A ledger page was nailed to the pump, wet through. One name at the top of it.');
    await say(null, 'LEO. The one who got off the ship.');
    await say('leo', 'I know these pumps.');
  });
}

async function p2c2(cp) {
  p2SetAge(cp >= 3 ? 36 : 25);
  if (G.cp <= 1) {
    const L = p2Level(buildRed()); TRAF.want = 8; AU.mood = 1;
    p2Spawn('leo', L.marks.garage.x, L.marks.garage.y - 20, Math.PI / 2);
    const tom = addNPC('tomas', L.marks.garage.x + 40, L.marks.garage.y - 10, Math.PI);
    if (cp <= 0) {
      await chapterCard(2, 'The Fixer', 'Six years later · Leo, 25');
      await scene(async () => {
        await camTo(tom.x, tom.y, 320, 0); faceTo(tom, P); faceTo(P, tom);
        await say('tomas', "You're the one who makes people disappear.");
        await say('leo', "I make them ordinary. It's different.");
        await say('tomas', 'Not to the collectors.');
        await say('tomas', 'I have a van that starts on the third try.');
        await say('leo', "That's two more tries than I usually get.");
      });
      checkpoint(1);
    }
    const van = addCar('van', L.marks.garage.x, L.marks.garage.y + 30, 0, { parked: true, enter: true, col: '#6a7a8a' });
    setObj('Take the van to the Registry', L.marks.registry);
    toast(hint('<kbd>E</kbd> to get in. <kbd>WASD</kbd> to drive.', 'Tap <b>Action</b> to get in.'), 5);
    await until(() => P.car === van && dist(P.car.x, P.car.y, L.marks.registry.x, L.marks.registry.y) < 90 && P.car.sp < 50);
    removeNPC(tom); checkpoint(2);
  }
  if (G.cp <= 2) {
    const L = p2Level(buildRegistry()); AU.mood = 2; p2Guards(L);
    p2Spawn('leo', L.marks.start.x, L.marks.start.y, -Math.PI / 2);
    addItem({ x: L.marks.f1.x, y: L.marks.f1.y, r: 46, label: 'Forge clean papers for the Iyers', hold: 2.2, mark: true, cond: () => !G.flags.f1, use: () => { G.flags.f1 = true; AU.sfx('stamp'); toast('Three clean names. The Iyers will sleep tonight.'); } });
    setObj('Get to the records office and forge the Iyers clean', L.marks.f1);
    toast(hint('Stay out of the torch beams. <kbd>C</kbd> to crouch.', 'Stay out of the torch beams. <b>Crouch</b> to stay low.'), 6);
    await until(() => G.flags.f1);
    setObj('Get out the front door', L.marks.exit);
    await until(() => nearP(L.marks.exit, 40));
    await card('chai', async () => {
      caption('The years go by', 'Leo, 25 to 36');
      await wait(.6);
      await say(null, 'Fifteen jobs. Fifteen families with clean names over their doors.');
      await say(null, 'The knocks kept circling his block. Never his door.');
      await say(null, 'Then Tomas heard about a camp on the edge of the city where they kept the children of people who had run out of years.');
    });
    p2SetAge(36); checkpoint(3);
  }
  // the camp: get Asha out
  const L = p2Level(buildPort()); L.name = 'The Camp'; L.ambient = '#4a2a36'; L.kind = 'port'; AU.mood = 2;
  G.guards = L.guards.map((d, i) => makeGuard(d, i, 'collector'));
  p2Spawn('leo', L.marks.start.x, L.marks.start.y, 0);
  const asha = addNPC('ashaKid', L.marks.passport.x, L.marks.passport.y, Math.PI);
  let following = false;
  addItem({ x: asha.x, y: asha.y, r: 50, label: 'Talk to her', cond: () => !following, use: async () => {
    await scene(async () => {
      faceTo(asha, P); faceTo(P, asha);
      await say('ashaKid', 'Are you a collector?');
      await say('leo', "I'm the opposite.");
      await say('ashaKid', "There isn't an opposite.");
      await say('leo', 'There is tonight.');
    });
    following = true; P2.followers = [asha]; asha.repath = 0;
    G.npcs = G.npcs.filter(n => n !== asha); const g2 = makeGuard({ route: [[asha.x / T - .5, asha.y / T - .5], [asha.x / T - .5, asha.y / T - .5]], light: false }, 600, 'ashaKid'); g2.guard = false; g2.x = asha.x; g2.y = asha.y; g2.state = 'buddy'; G.npcs.push(g2); P2.followers = [g2];
  } });
  setObj('Find the girl in the camp office', L.marks.door);
  await until(() => following);
  const out = { x: L.marks.start.x, y: L.marks.start.y };
  setObj("Get her out through the hole in the fence. Tomas is waiting.", out);
  await until(() => nearP(out, 50) && P2.followers[0] && dist(P2.followers[0].x, P2.followers[0].y, out.x, out.y) < 90);
  G.won = true; setObj('');
  await card('chai', async () => {
    caption("Tomas's garage", 'Later that night');
    await wait(.6);
    await say('ashaKid', "What's your number?");
    await say('leo', "I don't have one any more.");
    await say('ashaKid', 'Can I not have one too?');
    await say('leo', 'Yes.');
  });
  p2SetAge(40);
}

async function p2c3(cp) {
  p2SetAge(cp >= 2 ? Math.max(45, SAVE2.age || 45) : 45);
  if (G.cp <= 1) {
    const L = p2Level(buildBlockIn()); AU.mood = 1;
    p2Spawn('leo', L.marks.leoBed.x, L.marks.leoBed.y + 30, -Math.PI / 2);
    const asha = addNPC('asha', L.marks.leoBed.x + 40, L.marks.leoBed.y + 20, Math.PI);
    if (cp <= 0) {
      await chapterCard(3, 'The Cost', 'Leo, 45 · Asha, 19');
      await scene(async () => {
        await camTo(L.marks.leoBed.x + 20, L.marks.leoBed.y + 20, 280, 0); faceTo(asha, P); faceTo(P, asha);
        await say('asha', 'You came back grey again.');
        await say('leo', "It's only hair.");
        await say('asha', "It's years. Every name you clean, the book takes it out of you.");
        await say('leo', "I've had more years than most of them will get.");
        await say('asha', "That's not how counting works.");
      });
      checkpoint(1);
    }
  }
  if (G.cp <= 2) {
    const L = p2Level(buildRegistry()); AU.mood = 2; p2Guards(L);
    p2Spawn('leo', L.marks.start.x, L.marks.start.y, -Math.PI / 2);
    P2.forgeCost = 0;
    let n = 0;
    for (const [k, who] of [['f1', 'the Reddys'], ['f2', 'the Kumars'], ['f3', 'a man called Joseph']]) addItem({ x: L.marks[k].x, y: L.marks[k].y, r: 46, label: 'Forge ' + who + ' clean', hold: 2.4, mark: true, cond: () => !G.flags[k], use: () => { G.flags[k] = true; n++; p2SetAge(P2.age + 1.5, true); bark('leo', ['…', 'There. Gone.', 'My hands are worse.'][n - 1], 2.5); } });
    setObj('Forge three families clean (each one costs you)', L.marks.f2);
    toast("Every name costs Leo time. The age at the top left is his.", 5);
    await until(() => G.flags.f1 && G.flags.f2 && G.flags.f3);
    setObj('Get out the front door', L.marks.exit);
    await until(() => nearP(L.marks.exit, 40));
    checkpoint(3);
  }
  if (G.cp <= 3) {
    await card('chai', async () => {
      caption('Block 9', 'Leo, 49');
      await wait(.6);
      await say('asha', 'Stop. Please.');
      await say('leo', "When the book's empty.");
      await say('asha', 'The book is never empty. You taught me that.');
      await say('leo', "Then when I'm empty.");
      await say('asha', "That's not funny.");
      await say('leo', "It wasn't meant to be.");
    });
    checkpoint(4);
  }
  // a memory: the Comet with the radio on, and chai with Rosa
  const L = p2Level(buildRed({ memory: true })); TRAF.want = 10; AU.mood = 1; G.memory = true; document.body.classList.add('memory');
  const leoAge = P2.age; P2.age = 19; p2Spawn('leo', L.marks.garage.x, L.marks.garage.y - 20, 0); P2.age = leoAge;
  const comet = addCar('sedan', L.marks.garage.x, L.marks.garage.y - 20, 0, { col: '#b3262e' }); enterCar(comet);
  caption('Bangalore, before', 'The Comet, the radio on');
  toast('A memory. Drive to Rosa\'s stall.', 4);
  setObj("Drive to Rosa's chai stall", L.marks.chai);
  await until(() => P.car && dist(P.car.x, P.car.y, L.marks.chai.x, L.marks.chai.y) < 110 && P.car.sp < 60);
  G.won = true; setObj('');
  await card('chai', async () => {
    caption("Rosa's stall", 'Before');
    await wait(.6);
    await say('rosa', "You're late.");
    await say('leo', 'The Comet stalled at Silk Board.');
    await say('rosa', 'The Comet stalls when you are nervous.');
    await say('leo', "Cars don't get nervous.");
    await say('rosa', 'Drink your chai.');
  });
  G.memory = false; document.body.classList.remove('memory');
  p2SetAge(50);
}

async function p2c4(cp) {
  p2SetAge(58);
  if (G.cp <= 1) {
    if (cp <= 0) {
      await chapterCard(4, 'Two Clocks', 'Leo, 58 · Traveller, a year older');
      await card('arrive', async () => {
        caption("Prime's Bangalore", 'The market square');
        await wait(1);
        await say('trav', 'Leo?');
        await say('leo', "You haven't changed.");
        await say('trav', "It's been a year.");
        await say('leo', 'Not on this side.');
        await say('trav', 'How long?');
        await say('leo', 'Forty years. Near enough. I stopped counting at thirty-nine.');
        await say('trav', 'I came for everyone.');
        await say('leo', "Then you'll need someone who knows the streets.");
      });
      checkpoint(1);
    }
    // a memory Leo tells on the way: Dubai, with Noor
    const L = p2Level(buildCity()); L.kind = 'memory'; L.ambient = '#e6d2b4'; L.amb = .95; G.memory = true; document.body.classList.add('memory'); AU.mood = 1;
    const a = walkNear(L, 64, 35), b = walkNear(L, 84, 35);
    const leoAge = P2.age; P2.age = 19; p2Spawn('leo', a.x, a.y, 0); P2.age = leoAge;
    const noor = makeGuard({ route: [[a.tx - 1, a.ty], [a.tx - 1, a.ty]], light: false }, 650, 'noor'); noor.guard = false; noor.state = 'buddy'; G.npcs.push(noor); P2.followers = [noor];
    caption('Dubai, before', 'With Noor');
    setObj('Walk with Noor along the creek', b);
    let said = 0;
    await until(() => {
      const k = dist(P.x, P.y, a.x, a.y) / Math.max(1, dist(a.x, a.y, b.x, b.y));
      if (said === 0 && k > .2) { said = 1; bark('noor', 'You keep looking back.', 3); }
      if (said === 1 && k > .45) { said = 2; bark('leo', 'Habit.', 2.5); }
      if (said === 2 && k > .7) { said = 3; bark('noor', "Look forward. It's cheaper.", 3); }
      return nearP(b, 70);
    });
    P2.followers = [];
    G.memory = false; document.body.classList.remove('memory');
    checkpoint(2);
  }
  // Pumphouse 3: it takes both of them
  const L = p2Level(buildPump()); AU.mood = 2; p2Guards(L);
  p2Spawn('leo', L.marks.start.x, L.marks.start.y, 0); p2Buddy(L.marks.start.x - 20, L.marks.start.y + 24);
  const door = L.doors.find(d => d.forged), shutter = L.doors.find(d => d.key === 'shutter');
  addItem({ x: L.marks.ropeA.x, y: L.marks.ropeA.y, r: 40, label: 'Rope across the channel', mark: true, cond: () => P2.who === 'trav' && !G.flags.roped, use: async () => { G.flags.roped = true; AU.sfx('whoosh'); P.goal = { x: L.marks.ropeB.x, y: L.marks.ropeB.y, spd: 300 }; await until(() => !P.goal); } });
  addItem({ x: L.marks.sluice.x, y: L.marks.sluice.y, r: 44, label: 'Lower the walkway', hold: 1.2, mark: true, cond: () => G.flags.roped && !G.flags.bridge, use: () => { G.flags.bridge = true; for (let x = 21; x <= 26; x++) for (let y = 15; y <= 17; y++) G.level.set(x, y, TL.DECK); G.level.chunks.clear(); if (R3.clearChunks && R3.L === G.level) R3.clearChunks(); AU.sfx('door'); toast('The walkway is down. Leo can cross.', 3); } });
  addItem({ x: L.marks.shutter.x, y: L.marks.shutter.y, r: 46, label: 'Harpoon the shutter and pull', mark: true, cond: () => !G.flags.shutter && P2.who === 'trav', use: () => { G.flags.shutter = true; shutter.locked = false; shutter.want = 1; AU.sfx('crash', .6); shake(5); toast('The shutter comes away.', 2.5); } });
  addItem({ x: L.marks.book.x, y: L.marks.book.y, r: 50, label: "Open Brine's book", hold: 1, mark: true, cond: () => G.flags.shutter && !G.flags.book, use: () => { G.flags.book = true; } });
  setObj('Leo: open the forged lock', L.marks.door);
  toast(hint('<kbd>Tab</kbd> switches between Leo and Traveller. The other follows you.', '<b>Switch</b> swaps between Leo and Traveller. The other follows you.'), 7);
  await until(() => door.clean);
  setObj('Leo can see the tripwires. Get both of you to the channel.', L.marks.ropeA);
  await until(() => nearP(L.marks.ropeA, 70));
  setObj('Switch to Traveller and rope across the channel', L.marks.ropeA);
  await until(() => G.flags.roped);
  setObj('Lower the walkway for Leo', L.marks.sluice);
  await until(() => G.flags.bridge);
  setObj('Get to the book room. Traveller can pull the shutter.', L.marks.shutter);
  await until(() => G.flags.shutter);
  setObj("Find Brine's book", L.marks.book);
  await until(() => G.flags.book);
  G.won = true; setObj('');
  const br = addNPC('brine', L.marks.shutter.x - 30, L.marks.shutter.y, 0);
  await scene(async () => {
    await camTo(L.marks.book.x - 40, L.marks.book.y, 300, .8);
    await say(null, 'Every name in the block. Every year it was owed. On the first page, one name in older ink.');
    await say('trav', "We can tear it out.");
    await say('leo', "It doesn't tear. I've tried for forty years.");
    await walkTo(br, L.marks.shutter.x + 30, L.marks.shutter.y, 26); faceTo(br, P);
    await say('brine', 'It was written.');
    await knock(1, 'Out in the street');
  });
}

async function p2c5(cp) {
  p2SetAge(58);
  const L = p2Level(buildBlockIn({ flood: true, tear: true })); AU.mood = 3;
  if (cp <= 0) await chapterCard(5, 'The Last Night', 'Block 9 · 02:00');
  p2Spawn('leo', L.marks.cor.x + 200, L.marks.cor.y, Math.PI);
  // the doors Leo forged over the years: Brine can't cross a clean name
  for (const d of L.doors) if (d.ty === 11 && d.tx !== 31) d.clean = true;
  const trav = addNPC('trav', L.marks.tear.x + 30, L.marks.tear.y, 0);
  const fam = [['asha', 'f1'], ['tomas', 'f3'], ['reddy', 'f2']].map(([k, m]) => { const g = makeGuard({ route: [[L.marks[m].x / T - .5, L.marks[m].y / T - .5], [L.marks[m].x / T - .5, L.marks[m].y / T - .5]], light: false }, 700, k); g.guard = false; g.state = 'buddy'; g.fam = k; G.npcs.push(g); return g; });
  if (cp <= 0) {
    await scene(async () => {
      await camTo(trav.x, trav.y, 300, 0);
      await say('trav', 'I can hold it open. Not for long.');
      await say('leo', 'Long enough.');
      await knock(2, 'In the building');
    });
  }
  L.flood = { h: 0, rate: .13, max: 30 };
  for (const g of fam) addItem({ x: g.x, y: g.y, r: 50, label: 'Come with me', cond: () => !P2.followers.includes(g), use: () => { P2.followers.push(g); AU.sfx('ui'); } });
  for (const it of G.items) { const g = fam.find(f => Math.abs(f.x - it.x) < 1 && Math.abs(f.y - it.y) < 1); if (g) Object.defineProperty(it, 'x', { get: () => g.x }), Object.defineProperty(it, 'y', { get: () => g.y }); }
  P2.brine = makeGuard({ route: [[40, 20], [40, 20]], light: false }, 800, 'brine'); P2.brine.guard = false; P2.brine.state = 'buddy'; P2.brine.spd = 70; G.npcs.push(P2.brine);
  setObj('Get Asha, Tomas and Mr. Reddy to the tear in the courtyard', L.marks.tear);
  toast('The water is rising. Brine walks, he never runs. He cannot cross a door with a clean name over it.', 7);
  await until(() => { const at = fam.filter(g => dist(g.x, g.y, L.marks.tear.x, L.marks.tear.y) < 80).length; G.obj = `Get your family to the tear · ${at} of 3`; return at === 3; });
  G.won = true; setObj(''); P2.brine = null;
  await card('stairwell', async () => {
    caption('The stairwell door', '02:31');
    await wait(1);
    await say('trav', 'Leo. Come on.');
    await say('leo', 'Someone has to hold the door.');
    await say('trav', "Then I'll hold it.");
    await say('leo', "Go. You've always been the one who gets people out.");
    await say('asha', 'Leo.');
    await say('leo', 'Take the harpoon. It was mine first.');
    AU.sfx('knock'); await wait(.8); AU.sfx('knock'); await wait(.8); AU.sfx('knock'); await wait(1.4);
    await say(null, 'The water reached the top of the door. It did not open.');
  });
  await card('rooftop', async () => {
    caption("Traveller's Bangalore", 'Morning');
    await wait(1.2);
    await say(null, 'Asha had kept his phone dry in a bag, the way he taught her.');
    await phone('leo', [['them', "You didn't owe me a rescue. You came anyway. That's the whole thing."], ['sys', 'Voice note from Leo']]);
    await wait(1);
  });
}

const CHAPTERS2 = [
  { name: 'Collected', place: 'Leo, 19', run: p2c1 },
  { name: 'The Fixer', place: 'Leo, 25 to 40', run: p2c2 },
  { name: 'The Cost', place: 'Leo, 45 to 50', run: p2c3 },
  { name: 'Two Clocks', place: 'Leo, 58', run: p2c4 },
  { name: 'The Last Night', place: 'Leo, 58', run: p2c5 }
];
const LAST_CH2 = CHAPTERS2.length - 1;
const P2TITLE = 'Borrowed Time';

/* ---------- Part 2 in the 3D view: the flood, tripwires, the tear, scanned guards ---------- */
function p2Frame(R, dt) {
  const THREE = R.T3, L = G.level; if (!L) return;
  if (R.tears) for (const t of R.tears) { const k = .75 + .25 * Math.sin(G.time * 4); t.m.material.opacity = .75 + .25 * k; t.h2.scale.x = 1 + .15 * Math.sin(G.time * 2.3); t.m.lookAt(R.cam.position.x, t.ty, R.cam.position.z); t.h2.lookAt(R.cam.position.x, t.ty, R.cam.position.z); }
  if (L.flood) R.sync('p2flood', () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w * T, L.h * T).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1e4a66', roughness: .15, metalness: .3, transparent: true, opacity: .72 })); R.dynGroup.add(m); return { o: m }; }, e => { e.o.position.set(L.w * T / 2, Math.max(.3, L.flood.h * .5) + Math.sin(G.time * 1.3) * .2, L.h * T / 2); });
  if (G.part !== 2) return;
  for (const t of P2.traps) {
    if (!t.armed) continue;
    R.sync(t, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, 34), new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .9 })); R.dynGroup.add(m); return { o: m }; }, e => { e.o.visible = !!t.seen; e.o.position.set(t.x, 2, t.y); });
  }
  if (P2.scanT > 0) for (const g of G.guards) if (g.state !== 'down') R.sync('scan:' + g.idx, () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(3), new THREE.MeshBasicMaterial({ color: '#7fd8ff', depthTest: false, transparent: true, opacity: .9 })); m.renderOrder = 5; R.dynGroup.add(m); return { o: m }; }, e => { e.o.position.set(g.x, 24 + Math.sin(G.time * 4) * 1.5, g.y); e.o.rotation.y += dt * 3; });
  for (const d of L.doors) if (d.clean) R.sync('clean:' + d.tx + ',' + d.ty, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), new THREE.MeshBasicMaterial({ color: '#ffe9a8', side: THREE.DoubleSide })); R.dynGroup.add(m); return { o: m }; }, e => { e.o.position.set(d.x, 36, d.y); e.o.rotation.y = d.vert ? Math.PI / 2 : 0; });
}
// the same in the 2.5D view
function p2Draw2D(c) {
  const L = G.level; if (!L) return;
  if (L.flood && L.flood.h > .5) { c.fillStyle = `rgba(30,74,102,${Math.min(.55, .15 + L.flood.h / 50)})`; c.fillRect(0, 0, L.w * T, L.h * T); }
  if (G.part !== 2) return;
  c.strokeStyle = '#ff3030'; c.lineWidth = 2;
  for (const t of P2.traps) if (t.armed && t.seen) { c.beginPath(); c.moveTo(t.x - 17, t.y); c.lineTo(t.x + 17, t.y); c.stroke(); }
  if (P2.scanT > 0) for (const g of G.guards) if (g.state !== 'down') glow(c, g.x, g.y, 22, '#7fd8ff', .8);
}
