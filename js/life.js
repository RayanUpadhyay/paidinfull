'use strict';
/* Paid in Full: Dubai, lived in (free roam only). A clock with sunrise, hot white afternoons and lit-up
   evenings, the odd sandstorm and the call to prayer; people on the pavements and cats in the alleys;
   doors into a few places; stalls, abras, the metro and a tower going up; sound by district and a car
   radio; and small things that happen to you on the way somewhere. The story chapters never run any of it. */

const LIFE = { cityL: null, inside: null, peds: [], cats: [], tod: 20.5, storm: 0, stormOn: 0, stormT: 0, prayed: -1, enc: null, encT: 90, radio: 0, bills: [], doors: [], crane: null, saveT: 0, ambT: 0, hornT: 4, gullT: 6, panicT: 0 };
const inCity = () => G.free && G.level && G.level === LIFE.cityL;
const nearC = (o, r) => G.level === LIFE.cityL && nearP(o, r);

/* ---------- the people on the pavements ---------- */
Object.assign(LOOK, {
  pKandura: { name: 'Passer-by', skin: '#a8714b', hair: '#141414', top: '#f2f0ea', top2: '#e6e3dc', legs: '#f2f0ea', cap: '#f3f0e6', beard: true, col: '#ccc' },
  pAbaya: { name: 'Passer-by', skin: '#b5835c', hair: '#121216', top: '#16161a', top2: '#121216', legs: '#16161a', scarf: '#16161a', col: '#ccc' },
  pWorker: { name: 'Worker', skin: '#8e5d3d', hair: '#141414', top: '#e8762c', top2: '#d06420', legs: '#2c3a4a', cap: '#f0c020', col: '#ccc' },
  pOffice: { name: 'Passer-by', skin: '#c08458', hair: '#2a1a14', top: '#9fb8d8', top2: '#8aa3c3', legs: '#2a2e36', col: '#ccc' },
  pTourist: { name: 'Tourist', skin: '#e0b090', hair: '#8a6a3a', top: '#d94f6a', top2: '#c4435c', legs: '#d8c8a8', cap: '#e8e0c8', col: '#ccc' },
  pRider: { name: 'Delivery rider', skin: '#a8714b', hair: '#141414', top: '#e8452c', top2: '#c83a24', legs: '#22252c', cap: '#e8452c', col: '#ccc' },
  pStudent: { name: 'Passer-by', skin: '#b98058', hair: '#1a1210', top: '#3f7a5a', top2: '#356a4c', legs: '#2a3040', col: '#ccc' },
  pElder: { name: 'Passer-by', skin: '#a07a5a', hair: '#dcdcdc', top: '#e9e2cf', top2: '#d6cdb6', legs: '#8a7a62', beard: true, col: '#ccc' },
  pKid: { name: 'Kid', skin: '#b98058', hair: '#1a1210', top: '#ffd36a', top2: '#e8bf50', legs: '#3a4a6a', col: '#ccc', scale: .62 }
});
const PED_MIX = ['pKandura', 'pAbaya', 'pWorker', 'pOffice', 'pOffice', 'pTourist', 'pRider', 'pStudent', 'pElder', 'pKandura', 'pAbaya'];
const paveT = (L, x, y) => { const t = L.get(x, y); return t === TL.WALK || t === TL.GRASS; };
function pedCap() { const q = R3.use() ? R3.quality().lvl : 1; return [7, 14, 22][q] ?? 12; }
function pedSpawn(L, near, opts = {}) {
  for (let k = 0; k < 8; k++) {
    const a = Math.random() * TAU, r = opts.r ?? (14 + Math.random() * 18), tx = Math.floor(near.x / T + Math.cos(a) * r), ty = Math.floor(near.y / T + Math.sin(a) * r);
    if (!paveT(L, tx, ty)) continue;
    const look = opts.look || PED_MIX[(Math.random() * PED_MIX.length) | 0], p = addNPC(look, (tx + .5) * T, (ty + .5) * T, 0);
    Object.assign(p, { ped: true, r: PR(), tx, ty, dir: (Math.random() * 4) | 0, wait: Math.random() * 2, fast: look === 'pRider' ? 1.9 : 1, chat: 0, flee: 0, carry: look === 'pRider' });
    LIFE.peds.push(p); return p;
  }
  return null;
}
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function pedStep(p, dt, L) {
  if (p.state === 'down') { p.getUp -= dt; if (p.getUp <= 0) { p.state = null; p.down = 0; p.flee = 4; } return; }
  p.r = PR();
  const cx = (p.tx + .5) * T, cy = (p.ty + .5) * T, d = dist(p.x, p.y, cx, cy);
  if (p.chat > 0) { p.chat -= dt; p.speed = 0; if (p.mate) p.a = Math.atan2(p.mate.y - p.y, p.mate.x - p.x); return; }
  if (p.wait > 0 && !p.flee) { p.wait -= dt; p.speed = 0; return; }
  p.flee = Math.max(0, p.flee - dt);
  if (d < 3) {
    // at a tile centre: choose the next pavement tile, mostly straight on; when fleeing, away from the trouble
    const opts = [0, 1, 2, 3].filter(i => paveT(L, p.tx + DIRS[i][0], p.ty + DIRS[i][1]));
    let nd;
    if (p.flee && p.from) nd = opts.sort((i, j) => dist((p.tx + DIRS[j][0]) * T, (p.ty + DIRS[j][1]) * T, p.from.x, p.from.y) - dist((p.tx + DIRS[i][0]) * T, (p.ty + DIRS[i][1]) * T, p.from.x, p.from.y))[0];
    else { const fw = opts.filter(i => i !== (p.dir + 2) % 4); nd = fw.includes(p.dir) && Math.random() < .75 ? p.dir : (fw.length ? fw[(Math.random() * fw.length) | 0] : opts[0]); if (!p.flee && Math.random() < .04) p.wait = 2 + Math.random() * 4; }
    if (nd == null) { p.wait = 1; return; }
    p.dir = nd; p.tx += DIRS[nd][0]; p.ty += DIRS[nd][1];
  }
  const tx2 = (p.tx + .5) * T, ty2 = (p.ty + .5) * T, a = Math.atan2(ty2 - p.y, tx2 - p.x), spd = 96 * FPK() * p.fast * (p.flee ? 2.4 : 1);
  const s = Math.min(spd * dt, dist(p.x, p.y, tx2, ty2)); p.x += Math.cos(a) * s; p.y += Math.sin(a) * s; p.a += clamp(angDiff(p.a, a), -8 * dt, 8 * dt); p.speed = s / dt; p.phase += s * .09;
}
function lifePanic(x, y, r) { for (const p of LIFE.peds) if (p.state !== 'down' && dist(p.x, p.y, x, y) < r) { p.flee = 5 + Math.random() * 2; p.from = { x, y }; p.chat = 0; p.wait = 0; } for (const c of LIFE.cats) if (dist(c.x, c.y, x, y) < r) c.flee = 3; }
function pedsStep(dt) {
  const L = G.level, f = focusObj();
  // spawn round the player, never more than the cap; people out of range leave
  LIFE.peds = LIFE.peds.filter(p => { if (dist(p.x, p.y, f.x, f.y) > 1900 && p.ped) { removeNPC(p); return false; } return true; });
  if (LIFE.peds.length < pedCap() && Math.random() < .5) {
    const night = LIFE.tod > 19 || LIFE.tod < 1.5, creek = f.y > 30 * T && f.y < 46 * T && f.x > 54 * T;
    if (night && creek && Math.random() < .35) {
      // a family out by the creek at night
      const a = pedSpawn(L, f, { look: Math.random() < .5 ? 'pKandura' : 'pAbaya', r: 10 + Math.random() * 10 });
      if (a) { a.wait = 30 + Math.random() * 40; for (const lk of ['pAbaya', 'pKid', 'pKid']) { const k = pedSpawn(L, a, { look: lk, r: 1 }); if (k) { k.wait = a.wait; k.a = Math.random() * 6; } } }
    } else pedSpawn(L, f);
  }
  for (const p of LIFE.peds) pedStep(p, dt, L);
  // two people meeting stop to talk now and then
  if (Math.random() < .02) { const a = LIFE.peds[(Math.random() * LIFE.peds.length) | 0]; if (a && !a.chat && !a.flee) { const b = LIFE.peds.find(q => q !== a && !q.chat && !q.flee && dist(q.x, q.y, a.x, a.y) < 40); if (b) { a.chat = b.chat = 4 + Math.random() * 5; a.mate = b; b.mate = a; } } }
  // a fast car scatters them; a car that hits one knocks them down
  const c = P.car;
  if (c && c.sp > 150) { LIFE.panicT -= dt; if (LIFE.panicT <= 0) { LIFE.panicT = .3; lifePanic(c.x, c.y, 110); } }
  if (c && c.sp > 70) for (const p of LIFE.peds) if (p.state !== 'down' && dist(p.x, p.y, c.x, c.y) < c.L * .45 + 6) { p.state = 'down'; p.down = 1; p.da = Math.random() * 6; p.getUp = 6; AU.sfx('hit'); shake(3); c.sp *= .8; lifePanic(p.x, p.y, 160); }
}

/* ---------- stray cats ---------- */
function catsStep(dt) {
  const L = G.level, f = focusObj(), cap = R3.use() ? [2, 4, 6][R3.quality().lvl] : 4;
  LIFE.cats = LIFE.cats.filter(c => dist(c.x, c.y, f.x, f.y) < 1500);
  if (LIFE.cats.length < cap && Math.random() < .05) {
    // alleys: pavement with a wall on one side and no road on any side
    for (let k = 0; k < 10; k++) {
      const tx = Math.floor(f.x / T + (Math.random() - .5) * 40), ty = Math.floor(f.y / T + (Math.random() - .5) * 40);
      if (!paveT(L, tx, ty) || dist((tx + .5) * T, (ty + .5) * T, f.x, f.y) < 300) continue;
      const nb = DIRS.map(([dx, dy]) => L.get(tx + dx, ty + dy)); if (!nb.includes(TL.BLD) || nb.includes(TL.ROAD)) continue;
      LIFE.cats.push({ x: (tx + .5) * T, y: (ty + .5) * T, a: Math.random() * 6, t: 0, flee: 0, sit: 0, col: ['#d9893a', '#2a2a2e', '#8a8478', '#e8e0d0'][(Math.random() * 4) | 0], ph: 0 }); break;
    }
  }
  for (const c of LIFE.cats) {
    const d = dist(c.x, c.y, P.x, P.y);
    if (d < 60 && !c.flee) { c.flee = 2; AU.voice(700, .2, 'triangle', .02, 520); }
    if (c.flee > 0) { c.flee -= dt; const a = Math.atan2(c.y - P.y, c.x - P.x); c.a = a; moveCircle(L, c, Math.cos(a) * 200 * FPK() * dt, Math.sin(a) * 200 * FPK() * dt, 3); c.ph += dt * 18; c.sit = 0; continue; }
    c.t -= dt; if (c.t <= 0) { c.t = 2 + Math.random() * 5; c.sit = Math.random() < .5 ? 1 : 0; c.a += (Math.random() - .5) * 2; }
    if (!c.sit) { moveCircle(L, c, Math.cos(c.a) * 40 * FPK() * dt, Math.sin(c.a) * 40 * FPK() * dt, 3); c.ph += dt * 6; }
  }
}

/* ---------- the clock, the weather, the call to prayer ---------- */
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function dayK(h = LIFE.tod) { return smooth(5.2, 7, h) * (1 - smooth(17.6, 19.2, h)); }
function warmK(h = LIFE.tod) { return Math.max(1 - Math.abs(h - 6.2) / 1.2, 1 - Math.abs(h - 18.3) / 1.2, 0); }
function hazeK(h = LIFE.tod) { return smooth(11, 13.5, h) * (1 - smooth(15.5, 17.5, h)); }
const PRAYERS = [5.2, 12.4, 15.8, 18.5, 19.9];
function clockStep(dt) {
  LIFE.tod = (LIFE.tod + dt / 60) % 24;
  // sandstorms: rare, a minute or two, orange light and short sight
  LIFE.stormT -= dt;
  if (LIFE.stormT <= 0) { if (LIFE.stormOn) { LIFE.stormOn = 0; LIFE.stormT = 600 + Math.random() * 600; } else if (dayK() > .5 && Math.random() < .5) { LIFE.stormOn = 1; LIFE.stormT = 60 + Math.random() * 60; toast('A sandstorm is coming in off the desert.', 4); } else LIFE.stormT = 300; }
  LIFE.storm += clamp((LIFE.stormOn ? 1 : 0) - LIFE.storm, -dt / 12, dt / 12);
  if (LIFE.storm > .3 && inCity() && Math.random() < .6) { const f = focusObj(); puff(f.x + (Math.random() - .5) * 300, f.y + (Math.random() - .5) * 300, { vx: 90 + Math.random() * 60, vy: 20, s: 8, s2: 30, c: '#c8945a', a: .25 * LIFE.storm, L: 1.4 }); }
  const k = PRAYERS.findIndex(p => Math.abs(LIFE.tod - p) < .02);
  if (k >= 0 && LIFE.prayed !== k && inCity()) { LIFE.prayed = k; let dm = 1e9; for (const b of G.level.blds) if (b.roof === 'dome') dm = Math.min(dm, dist(P.x, P.y, b.x + b.w / 2, b.y + b.h / 2)); AU.adhan(clamp(.08 - dm / 40000, .025, .08)); caption('The call to prayer', 'from the mosques across the city'); }
  LIFE.saveT -= dt; if (LIFE.saveT <= 0) { LIFE.saveT = 10; ROAM.tod = LIFE.tod; roamSave(); }
}
const mixC = (a, b, t) => { const A = rgb01(a), B = rgb01(b); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; };
const hex3 = c => '#' + c.map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
// colours for the hour: night, day, the warm edges of the day, the afternoon haze and a storm
function skyAt() {
  const d = dayK(), w = warmK(), hz = hazeK() * d, s = LIFE.storm;
  const step = (n, dy, wm, hzC, st) => { let c = mixC(n, dy, d); c = mixC(hex3(c), wm, w * .7); c = mixC(hex3(c), hzC, hz * .6); return hex3(mixC(hex3(c), st, s * .85)); };
  return {
    d, w, s,
    top: step('#02040C', '#3f7fc4', '#2c3c70', '#a8c0d8', '#a8682c'),
    fog: step('#15141f', '#c9d3dc', '#e8a070', '#ece8de', '#b8743a'),
    glow: step('#5a3418', '#000000', '#ff7a30', '#000000', '#6a3010'),
    hs: step('#6070A0', '#e2eaf2', '#ffc8a0', '#f2f0ea', '#e0a060'),
    sun: step('#B8C8FF', '#fff4e0', '#ffb070', '#ffffff', '#ffb060'),
    amb2d: step('#3d4477', '#ffffff', '#ffc8a0', '#fffaf0', '#d0904a')
  };
}

/* ---------- doors and the places behind them ---------- */
function doorNear(L, tx, ty) {
  for (let r = 0; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
    const x = tx + i, y = ty + j; if (L.get(x, y) !== TL.WALK) continue;
    for (const [dx, dy] of DIRS) { if (L.get(x + dx, y + dy) !== TL.BLD) continue; const b = L.blds.find(q => (x + dx) * T >= q.x && (x + dx) * T < q.x + q.w && (y + dy) * T >= q.y && (y + dy) * T < q.y + q.h); if (!b || ['wall', 'fence', 'dome', 'ridge', 'ctower', 'terminal', 'frame', 'stall'].includes(b.roof)) continue; return { x: (x + .5) * T, y: (y + .5) * T, a: Math.atan2(dy, dx), wx: (x + .5 + dx * .5) * T, wy: (y + .5 + dy * .5) * T, vert: dx !== 0 }; }
  }
  return null;
}
// a small room: walls, a ceiling, the way out at the bottom, furniture and lights
function room(w, h, o) {
  const L = new Level(w, h, { fill: TL.FLOOR, outT: TL.BLD, ambient: o.amb || '#5a4636', amb: .45, kind: 'shop', name: o.name, under: TL.FLOOR, seed: 71, floorCol: o.floor || '#8a6a4a' });
  L.ceil = 36; const W = (a, b, c, d) => L.wall(a, b, c, d, 36, o.wall || '#d8cbb4');
  W(0, 0, w - 1, 0); W(0, h - 1, w - 1, h - 1); W(0, 1, 0, h - 2); W(w - 1, 1, w - 1, h - 2);
  L.mark('in', w / 2 - .5, h - 2.2); L.mark('exit', w / 2 - .5, h - 1.6);
  for (let x = 2; x < w - 1; x += 4) for (let y = 2; y < h - 1; y += 4) L.light((x + .5) * T, (y + .5) * T, 170, o.lamp || '#ffd9a0', .55);
  return L;
}
const furn = (L, x0, y0, x1, y1, z, col, roof) => L.bld(x0, y0, x1, y1, z, { col, roof, tile: TL.CRATE });
// tiles are five metres, so these rooms are small on purpose
const INTERIORS = {
  records() {
    const L = room(8, 7, { name: 'Bin Ali Records', floor: '#6a4a36', wall: '#3a4a5a', lamp: '#ffcf8a' });
    furn(L, 1, 1, 6, 1, 26, '#3a2a1e', 'wall');
    furn(L, 2, 3, 3, 3, 13, '#5a3b26', 'desk'); furn(L, 6, 3, 6, 4, 15, '#3a2a20', 'desk');
    L.mark('deck', 5.4, 3.6); L.mark('post', 1.6, 4.2); return L;
  },
  cafe() {
    const L = room(8, 7, { name: 'Qahwa Corner', floor: '#a88a6a', wall: '#e8dcc4', lamp: '#ffe2b0' });
    furn(L, 1, 1, 6, 1, 16, '#6a4a2e', 'desk'); furn(L, 1, 3, 2, 3, 13, '#5a3b26', 'desk'); furn(L, 5, 3, 6, 3, 13, '#5a3b26', 'desk');
    L.mark('counter', 3.5, 2.2); L.mark('laptop', 1.5, 4.1); return L;
  },
  club() {
    const L = room(9, 8, { name: 'Al Ras Boxing Club', floor: '#5a5a5e', wall: '#8a3a2a', lamp: '#f0f4ff' });
    for (const [x, y] of [[2, 1], [6, 1], [2, 5], [6, 5]]) furn(L, x, y, x, y, 14, '#c0392b', 'wall');
    L.rect(3, 2, 5, 4, TL.CARPET); L.mark('bag', 7.5, 2); L.mark('ring', 4, 3); L.mark('karim', 5, 3); L.mark('coach', 7.4, 5);
    return L;
  },
  home() {
    const L = room(7, 6, { name: 'The flat', floor: '#8c7e6a', wall: '#d9d0bf', lamp: '#ffd9a0' });
    furn(L, 1, 1, 2, 1, 12, '#e9e4da', 'bed'); furn(L, 4, 1, 5, 1, 14, '#5a3b26', 'desk'); furn(L, 4, 3, 5, 3, 9, '#4a5a6a', 'sofa');
    L.mark('bed', 1.5, 2.2); L.mark('desk', 4.5, 2.2); L.mark('board', 1.5, 3.6); return L;
  },
  garage() {
    const L = room(9, 7, { name: 'The collectors\' garage', floor: '#5e5e60', wall: '#6a6a6e', lamp: '#e8eef8' });
    furn(L, 1, 1, 3, 1, 14, '#4a4a4e', 'desk'); furn(L, 7, 1, 7, 2, 18, '#5a5a5e', 'crate');
    L.mark('daoud', 4.5, 2.6); return L;
  }
};
const DOORDEFS = [
  { id: 'records', name: 'Bin Ali Records', ar: 'تسجيلات', at: [62, 29] },
  { id: 'cafe', name: 'Qahwa Corner', ar: 'قهوة', at: [36, 46] },
  { id: 'club', name: 'Al Ras Boxing Club', ar: 'نادي الملاكمة', at: [74, 24] },
  { id: 'home', name: 'Home', ar: 'البيت', at: [90, 42] },
  { id: 'garage', name: 'Garage', ar: 'كراج', at: [60, 72], cond: () => qState('debts') === 2, shut: 'Shuttered. Nobody here you need yet.' }
];
function doorsSetup(L) {
  LIFE.doors = [];
  for (const d of DOORDEFS) {
    const p = doorNear(L, d.at[0], d.at[1]); if (!p) continue; const door = Object.assign({}, d, p); LIFE.doors.push(door);
    L.deco({ t: 'sign', x: p.wx, y: p.wy, text: `${d.name.toUpperCase()} · ${d.ar}`, col: d.id === 'garage' ? '#ff8a6a' : '#ffd36a', size: 6, z: 26.8, mount: 'wall', face: [-Math.cos(p.a), -Math.sin(p.a)] });   // over the door
    addItem({ x: p.x, y: p.y, r: 36, label: d.id === 'home' ? 'Go in' : `Go into ${d.name}`, door: true, use: () => doorUse(door) });
  }
}
function doorUse(d) {
  if (G.pursuit) { toast('Locked. Lose the police first.', 2.5); AU.sfx('buzz'); return; }
  if (d.cond && !d.cond()) { toast(d.shut || 'Locked.', 2.5); AU.sfx('ui'); return; }
  enterRoom(d);
}
function enterRoom(d) {
  if (LIFE.inside) return;
  // keep the whole city as it is, and put it back exactly on the way out
  LIFE.inside = { d, L: G.level, cars: G.cars, guards: G.guards, npcs: G.npcs, items: G.items, pickups: G.pickups, posts: G.posts, traf: TRAF.want, target: G.target, obj: G.obj, peds: LIFE.peds, cats: LIFE.cats };
  AU.sfx('door'); $('fade').classList.add('on');
  setTimeout(() => {
    const IL = INTERIORS[d.id](); G.level = IL; G.cars = []; G.guards = []; G.npcs = []; G.items = []; G.pickups = []; G.posts = null; TRAF.want = 0; LIFE.peds = []; LIFE.cats = [];
    PT.length = 0; FX.length = 0; LIGHTS = []; LIGHTS_PREV = []; IL.mini = miniImage(IL); buildHeights(IL);
    placePlayer(IL.marks.in.x, IL.marks.in.y, -Math.PI / 2); G.target = null;
    addItem({ x: IL.marks.exit.x, y: IL.marks.exit.y, r: 34, label: 'Go back outside', use: leaveRoom });
    ROOMS[d.id] && ROOMS[d.id](IL);
    caption(d.name, d.ar); setTimeout(() => $('fade').classList.remove('on'), 250);
  }, 450);
}
function leaveRoom() {
  const S = LIFE.inside; if (!S) return;
  AU.sfx('door'); $('fade').classList.add('on'); if (AU.rad && LIFE.record) { AU.radio(0); LIFE.record = false; }
  setTimeout(() => {
    G.level = S.L; G.cars = S.cars; G.guards = S.guards; G.npcs = S.npcs; G.items = S.items; G.pickups = S.pickups; G.posts = S.posts; TRAF.want = S.traf; LIFE.peds = S.peds; LIFE.cats = S.cats;
    PT.length = 0; FX.length = 0; LIGHTS = []; LIGHTS_PREV = []; buildHeights(S.L);
    placePlayer(S.d.x - Math.cos(S.d.a) * 8, S.d.y - Math.sin(S.d.a) * 8, S.d.a + Math.PI); G.target = S.target; G.obj = S.obj;
    LIFE.inside = null; setTimeout(() => $('fade').classList.remove('on'), 300);
  }, 450);
}
// what each place has in it
const ROOMS = {
  records(L) {
    addNPC('pElder', L.marks.deck.x + 40, L.marks.deck.y - 30, Math.PI);
    addItem({ x: L.marks.deck.x, y: L.marks.deck.y, r: 40, label: 'Put a record on', use: () => { LIFE.record = !LIFE.record; AU.radio(LIFE.record ? 3 : 0); toast(LIFE.record ? 'The needle drops. Something slow.' : 'The record stops.', 2.5); } });
    roomCard(L, 2, L.marks.post);
  },
  cafe(L) {
    addNPC('pOffice', L.marks.counter.x, L.marks.counter.y - 40, Math.PI / 2);
    addItem({ x: L.marks.counter.x, y: L.marks.counter.y, r: 44, label: 'Karak tea · AED 3', use: () => buy(3, 30, 'Karak, sweet and too hot. You feel better.') });
    roomCard(L, 3, L.marks.laptop);
  },
  club(L) {
    addNPC('sami', L.marks.coach.x, L.marks.coach.y, Math.PI);
    addItem({ x: L.marks.bag.x, y: L.marks.bag.y, r: 40, label: 'Work the heavy bag', use: bagDrill });
    const k = addNPC('faisal', L.marks.karim.x, L.marks.karim.y, Math.PI); k.look = Object.assign({}, LOOK.faisal, { name: 'Karim' });
    addItem({ x: L.marks.karim.x - 30, y: L.marks.karim.y, r: 44, label: 'Spar with Karim', cond: () => !G.brawl, use: () => spar(k) });
  },
  home(L) {
    addItem({ x: L.marks.bed.x, y: L.marks.bed.y, r: 44, label: 'Sleep for eight hours', hold: 1, cond: () => !LIFE.asleep, use: () => { LIFE.asleep = true; $('fade').classList.add('on'); setTimeout(() => { LIFE.asleep = false; LIFE.tod = (LIFE.tod + 8) % 24; P.hp = 100; ROAM.tod = LIFE.tod; roamSave(); $('fade').classList.remove('on'); caption('Eight hours later', fmtTod()); }, 700); } });
    addItem({ x: L.marks.desk.x, y: L.marks.desk.y, r: 40, label: 'Save here', use: () => { ROAM.spawn = 'home'; ROAM.tod = LIFE.tod; roamSave(); AU.sfx('ok'); toast('Saved. Free roam starts here from now on.', 3); } });
    addItem({ x: L.marks.board.x, y: L.marks.board.y, r: 40, label: 'Look at the board', use: () => { const done = Object.values(ROAM.q).filter(v => v === DONE).length; toast(`<b>${fmtAED(ROAM.cash)}</b> · postcards ${Object.keys(ROAM.cards).length} of ${CARDS_ROAM.length} · jobs done ${done} of ${Object.keys(QUESTS).length}${ROAM.sparred ? ' · sparred at the club' : ''}`, 6); } });
  },
  garage(L) { /* the Daoud fight in Old Debts happens here (roam.js) */ void L; }
};
function roomCard(L, i, at) {
  if (ROAM.cards[i]) return;
  addItem({ x: at.x, y: at.y, r: 38, label: 'Pick up the postcard', cond: () => !ROAM.cards[i], use: () => takeCard(i) });
}
function buy(price, heal, msg) {
  if (ROAM.cash < price) { toast(`Not enough cash. It's AED ${price}.`, 2.5); AU.sfx('buzz'); return; }
  ROAM.cash -= price; roamSave(); P.hp = Math.min(100, P.hp + heal); AU.sfx('cash'); toast(msg, 3);
}
const fmtTod = () => { const h = Math.floor(LIFE.tod), m = Math.floor((LIFE.tod - h) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
async function bagDrill() {
  if (G.brawl) return;
  toast(hint('Hit the bag: <kbd>Click</kbd> as fast as you can for ten seconds.', 'Hit the bag: tap <b>Punch</b> fast for ten seconds.'), 3);
  BR.prevW = P.wpn; P.wpn = 'fists'; G.brawl = true; BR.on = false; let n = 0, was = false; const t0 = G.time;
  await until(() => { if (IN.fire && !was) { n++; P.punch = .2; P.punchSide = n % 2; AU.sfx('hitm'); shake(1); } was = IN.fire; P.punch = Math.max(0, (P.punch || 0) - .016); G.obj = `Heavy bag · ${n} · ${Math.max(0, Math.ceil(10 - (G.time - t0)))} s`; return G.time - t0 >= 10; });
  G.brawl = false; P.wpn = BR.prevW || 'gun'; G.obj = LIFE.inside ? LIFE.inside.obj : G.obj;
  ROAM.bag = Math.max(ROAM.bag || 0, n); roamSave(); toast(`${n} punches. ${n >= 30 ? 'Sami nods once.' : 'Sami looks at his phone.'}`, 3);
}
async function spar(k) {
  const L = G.level, at = L.marks.ring; placePlayer(at.x - 40, at.y, 0); k.x = at.x + 40; k.y = at.y;
  removeNPC(k); const foe = brawlFoe('faisal', at.x + 40, at.y, { hp: 90, dmg: 6, wind: .7, guard: .35, heavy: .15, title: 'Sparring · nobody gets paid' }); foe.look = Object.assign({}, LOOK.faisal, { name: 'Karim' });
  const res = await brawl([foe], { bounds: { x: at.x, y: at.y, r: 70 } });
  removeNPC(foe); const kk = addNPC('faisal', L.marks.karim.x, L.marks.karim.y, Math.PI); kk.look = foe.look; P.hp = 100;
  if (res === 'won') { if (!ROAM.sparred) { ROAM.sparred = true; roamSave(); } await scene(async () => { await say('sami', 'Better. You stopped telling him where you were going.'); if (qState('ring') === 4) await say('sami', 'The Accountant will see you. Out in the dunes, same as before.'); }); }
  else toast('Karim helps you up. Again whenever you like.', 3);
}

/* ---------- stalls, abras and the metro ---------- */
const STALLS = [
  { name: 'SHAWARMA · شاورما', at: [58, 42], price: 12, heal: 45, line: 'Shawarma, extra garlic. Your hands stop shaking.', keeper: 'pKandura' },
  { name: 'KARAK · كرك', at: [70, 33], price: 3, heal: 25, line: 'Karak in a paper cup.', keeper: 'pElder' },
  { name: 'FRESH JUICE · عصير', at: [42, 20], price: 8, heal: 30, line: 'Mango and something green.', keeper: 'pStudent' },
  { name: 'PHONE REPAIR · تصليح', at: [96, 34], price: 40, heal: 0, line: 'He fixes the crack across your screen without looking up.', keeper: 'pOffice', phone: true },
  { name: 'SHAWARMA · شاورما', at: [110, 58], price: 12, heal: 45, line: 'Shawarma, wrapped in foil, eaten standing up.', keeper: 'pWorker' },
  { name: 'KARAK · كرك', at: [24, 60], price: 3, heal: 25, line: 'Karak. The man pours it from a height.', keeper: 'pKandura' }
];
function pavementBy(L, tx, ty) { for (let r = 0; r < 8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = tx + i, y = ty + j; if (L.get(x, y) !== TL.WALK) continue; const rd = DIRS.find(([dx, dy]) => L.get(x + dx, y + dy) === TL.ROAD); if (rd) return { tx: x, ty: y, rd }; } return null; }
function stallsSetup(L) {
  for (const s of STALLS) {
    const p = pavementBy(L, s.at[0], s.at[1]); if (!p) continue;
    const back = [-p.rd[0], -p.rd[1]], kx = p.tx + back[0], ky = p.ty + back[1];
    L.bld(p.tx, p.ty, p.tx, p.ty, 22, { col: ['#c0392b', '#2a7a5a', '#d68a1a', '#2a5aa8'][STALLS.indexOf(s) % 4], roof: 'stall', tile: TL.CRATE });
    L.deco({ t: 'sign', x: (p.tx + .5) * T, y: (p.ty + .5) * T, text: s.name, col: '#ffe9a8', size: 6, z: 30 });
    s.pos = { x: (p.tx + .5 + p.rd[0] * .5) * T, y: (p.ty + .5 + p.rd[1] * .5) * T }; s.keeperAt = paveT(L, kx, ky) ? { x: (kx + .5) * T, y: (ky + .5) * T } : null;
    addItem({ x: s.pos.x, y: s.pos.y, r: 44, label: `${s.name.split(' · ')[0][0] + s.name.split(' · ')[0].slice(1).toLowerCase()} · AED ${s.price}`, use: () => { if (s.phone && ROAM.phoneFixed) { toast('"It\'s fixed already. Go."', 2); return; } buy(s.price, s.heal, s.line); if (s.phone) { ROAM.phoneFixed = true; roamSave(); } } });
  }
}
function stallKeepers() { for (const s of STALLS) if (s.keeperAt) { const k = addNPC(s.keeper, s.keeperAt.x, s.keeperAt.y, Math.atan2(s.pos.y - s.keeperAt.y, s.pos.x - s.keeperAt.x)); k.keeper = true; } }
const ABRAS = [[72, 34, 72, 41], [94, 34, 94, 41], [124, 34, 124, 41]]; // away from Yusuf, who stands on the bank at 66
function transitSetup(L) {
  ABRAS.forEach(([x1, y1, x2, y2], i) => {
    const a = walkNear(L, x1, y1), b = walkNear(L, x2, y2);
    L.deco({ t: 'boat', x: (x1 + .5) * T, y: 37.6 * T, a: 0, L: 46, W: 16, lit: true, col: '#8a5d3b', deck: '#6e4a2f', roofc: '#c94f3a' });
    L.deco({ t: 'sign', x: a.x, y: a.y, text: 'ABRA · عبرة', col: '#9fe8ff', size: 6, z: 24 });
    for (const [from, to] of [[a, b], [b, a]]) addItem({ x: from.x, y: from.y, r: 40, label: 'Take the abra across · AED 1', use: () => ride('creek', to, 1, 'The abra', 'Across the creek', () => AU.putt()) });
    void i;
  });
  const st = [walkNear(L, 47, 22), walkNear(L, 47, 52)];
  for (const s of st) L.deco({ t: 'sign', x: s.x, y: s.y, text: 'METRO · مترو', col: '#ff8a8a', size: 6, z: 24 });
  addItem({ x: st[0].x, y: st[0].y, r: 44, label: 'Ride the metro one stop · AED 4', use: () => ride('metro', st[1], 4, 'The metro', 'One stop south') });
  addItem({ x: st[1].x, y: st[1].y, r: 44, label: 'Ride the metro one stop · AED 4', use: () => ride('metro', st[0], 4, 'The metro', 'One stop north') });
}
async function ride(cardName, to, price, title, sub, sfx) {
  if (ROAM.cash < price) { toast(`It's AED ${price}. You don't have it.`, 2.5); AU.sfx('buzz'); return; }
  if (G.quest && G.brawl) return;
  ROAM.cash -= price; roamSave(); AU.sfx('cash'); if (sfx) sfx();
  await card(cardName, async () => { caption(title, sub); await wait(2.2); });
  placePlayer(to.x, to.y, P.a);
}

// inside a metro carriage: the skyline sliding past the windows
CARDS.metro = function (c, w, h, t) {
  sky(c, w, h, [[0, '#0a0e1a'], [1, '#1a1c28']]);
  const off = (t * w * .35) % w;
  for (let k = 0; k < 2; k++) { c.save(); c.translate(-off + k * w, 0); c.drawImage(skyline(w, h, 333, h * .62, .12, .4, '#141822', ['#ffd790', '#bfe4ff'], 0), 0, 0); c.restore(); }
  c.fillStyle = '#d8dde3'; c.fillRect(0, 0, w, h * .18); c.fillRect(0, h * .66, w, h * .34);
  for (let i = 0; i < 5; i++) { c.fillStyle = '#c4cad2'; c.fillRect(w * (.1 + i * .2) - w * .012, h * .18, w * .024, h * .48); }
  c.fillStyle = '#3a6ab0'; c.fillRect(0, h * .78, w, h * .06);
  for (let i = 0; i < 6; i++) { c.fillStyle = '#8a929e'; c.fillRect(w * (.08 + i * .16), h * .12, 3, h * .1); c.beginPath(); c.arc(w * (.08 + i * .16) + 1.5, h * .23, 7, 0, TAU); c.strokeStyle = '#8a929e'; c.lineWidth = 3; c.stroke(); }
  sil(c, w * .3, h * .98, h * .5, '#20242c'); sil(c, w * .72, h * .98, h * .46, '#20242c', { flip: true });
};

/* ---------- the tower going up, billboards and street names ---------- */
function constructionSetup(L) {
  const cand = L.blds.filter(b => ['flat', 'glass'].includes(b.roof) && b.w >= 3 * T && b.h >= 3 * T && b.x > 100 * T && b.x < 140 * T && b.y > 44 * T && b.y < 70 * T);
  const b = cand[0]; if (!b) return;
  b.roof = 'frame'; b.z = 380; b.win = 0;
  LIFE.crane = { x: b.x + b.w + 30, y: b.y + b.h / 2, h: 520, jib: 260, a: 0 };
  L.obst.push({ x: LIFE.crane.x, y: LIFE.crane.y, r: 10 });
  L.deco({ t: 'sign', x: b.x + b.w / 2, y: b.y + b.h + 6, text: 'SITE · NO ENTRY · موقع بناء', col: '#ffb347', size: 7, z: 22 });
  LIFE.site = { x: b.x + b.w / 2, y: b.y + b.h + 30 };
}
const STREETS = [['AL WASL RD', 'شارع الوصل'], ['AL FAHIDI ST', 'شارع الفهيدي'], ['BANIYAS RD', 'شارع بني ياس'], ['AL RIGGA ST', 'شارع الرقة'], ['AL MAKTOUM RD', 'شارع المكتوم'], ['AL MUSALLA RD', 'شارع المصلى'], ['AL SAFA ST', 'شارع الصفا'], ['KUWAIT ST', 'شارع الكويت'], ['AL SATWA RD', 'شارع السطوة'], ['AL KHALEEJ RD', 'شارع الخليج']];
function signsSetup(L) {
  if (!L.nodes) return;
  L.nodes.forEach((n, i) => {
    if (i % 3) return;
    const v = STREETS[n.vi % STREETS.length], h2 = STREETS[(n.hi + 5) % STREETS.length];
    const cx = n.x + (n.vw / 2 + .7) * T, cy = n.y + (n.hw / 2 + .7) * T;
    if (L.get(Math.floor(cx / T), Math.floor(cy / T)) !== TL.WALK) return;
    L.deco({ t: 'sign', x: cx, y: cy, text: `${v[0]}  ${v[1]}`, col: '#7fc8ff', size: 5, z: 22, mount: 'blade', along: 'v' });
    L.deco({ t: 'sign', x: n.x - (n.vw / 2 + .7) * T, y: n.y - (n.hw / 2 + .7) * T, text: `${h2[0]}  ${h2[1]}`, col: '#7fc8ff', size: 5, z: 22, mount: 'blade', along: 'h' });
  });
}
const ADS = [
  ['KARAK HOUSE', 'Tea like home. Since 1994.', '#d68a1a', '#2a1a0a'],
  ['GULF DRIVE 101', 'The night-drive station', '#ff4f8b', '#140a1a'],
  ['DUNE SAFARI', 'Sunset tours, back by dinner', '#ffb347', '#3a1a0a'],
  ['MANDALINK', 'Learn Chinese by its 214 radicals · mandalink.org', '#e8322f', '#fff4e0'],
  ['AL RAS METRO', 'Two stops, four dirhams', '#3fe0d0', '#0a1a1a'],
  ['CREEK ABRA', 'AED 1. Same as always.', '#9fe8ff', '#0a1420']
];
function billboardsSetup(L) {
  const cand = L.blds.filter(b => b.z > 140 && b.z < 700 && b.win && !['frame', 'spire', 'ctower', 'terminal'].includes(b.roof));
  const picked = []; for (const b of cand) { if (picked.length >= 8) break; if (picked.every(q => dist(q.x, q.y, b.x, b.y) > 900)) picked.push(b); }
  LIFE.bills = picked.map((b, i) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: b.z, w: Math.min(b.w, 90), a: (i % 4) * Math.PI / 2, k: i }));
}

/* ---------- small things that happen on the way ---------- */
const ENCOUNTERS = {
  breakdown: { when: () => P.mode === 'car', run: encBreakdown },
  pickpocket: { when: () => P.mode === 'foot' && ROAM.cash >= 20, run: encPickpocket },
  race: { when: () => P.mode === 'car' && P.car && P.car.sp < 15 && G.level.tileAt(P.car.x, P.car.y) === TL.ROAD, run: encRace },
  directions: { when: () => P.mode === 'foot', run: encDirections }
};
function encStep(dt) {
  if (LIFE.enc || G.quest || G.brawl || G.pursuit || !inCity() || G.scene) return;
  LIFE.encT -= dt; if (LIFE.encT > 0) return;
  const ok = Object.entries(ENCOUNTERS).filter(([, e]) => e.when());
  if (!ok.length) { LIFE.encT = 5; return; }
  const [id, e] = ok[(Math.random() * ok.length) | 0];
  LIFE.enc = id; LIFE.encT = 110 + Math.random() * 90;
  Promise.resolve(e.run()).catch(() => { }).finally(() => { LIFE.enc = null; G.carPrompt = null; if (G.free && !G.quest && !G.failed) roamIdleObj(); });
}
function aheadOnRoad(dist0) { const L = G.level, c = P.car || P, a = c.a; for (let d = dist0; d < dist0 + 600; d += 40) for (const s of [0, .3, -.3]) { const x = c.x + Math.cos(a + s) * d, y = c.y + Math.sin(a + s) * d; if (L.tileAt(x, y) === TL.ROAD) return { x, y }; } return null; }
async function encBreakdown() {
  const at = aheadOnRoad(500); if (!at) return;
  const car = addCar('sedan', at.x, at.y, P.car.a, { parked: true }), drv = addNPC('pOffice', at.x + 28, at.y + 18, 0); car.hazard = true;
  setObj('Someone has broken down ahead', at);
  const t0 = G.time; let helped = false;
  addItem({ x: drv.x, y: drv.y, r: 46, label: 'Help with the jump start', hold: 1.6, cond: () => !helped, use: () => { helped = true; AU.sfx('ok'); } });
  try {
    await until(() => helped || G.time - t0 > 90 || (P.car && dist(P.car.x, P.car.y, at.x, at.y) > 2200));
    if (helped) { await scene(async () => { faceTo(drv, P); await say('pOffice', 'Third time this month.'); await say('leo', 'Get a new battery.'); await say('pOffice', 'Get a new life, more like.'); }); roamCash(100, 'a jump start'); car.hazard = false; car.parked = false; car.ai = { type: 'leave', x: car.x + Math.cos(car.a) * 3000, y: car.y + Math.sin(car.a) * 3000 }; }
  } finally { removeNPC(drv); G.items = G.items.filter(i => i.x !== drv.x); }
}
async function encPickpocket() {
  const f = P, a = P.a + Math.PI * .7, th = addNPC('pStudent', f.x + Math.cos(a) * 60, f.y + Math.sin(a) * 60, 0);
  th.goal = { x: P.x, y: P.y, spd: 140 * FPK() }; await until(() => !th.goal || dist(th.x, th.y, P.x, P.y) < 12);
  const took = Math.min(60, ROAM.cash); ROAM.cash -= took; roamSave(); AU.sfx('hit'); toast(`Someone bumps into you. <b>AED ${took} gone.</b> Catch him.`, 3);
  const t0 = G.time; let caught = false; const away0 = Math.atan2(th.y - P.y, th.x - P.x) || P.a; th.x += Math.cos(away0) * 40; th.y += Math.sin(away0) * 40;
  try {
    await until(() => {
      const away = Math.atan2(th.y - P.y, th.x - P.x), sp = 180 * FPK() * (G.time - t0 > 3 ? .82 : 1);
      moveCircle(G.level, th, Math.cos(away) * sp * .016, Math.sin(away) * sp * .016, PR()); th.a = away; th.speed = sp; th.phase += sp * .0015;
      G.obj = 'Catch the pickpocket'; G.target = { x: th.x, y: th.y, r: 30 };
      if (G.time - t0 > 1.2 && dist(th.x, th.y, P.x, P.y) < 16) caught = true;
      return caught || G.time - t0 > 25 || dist(th.x, th.y, P.x, P.y) > 900;
    });
    G.target = null;
    if (caught) { th.state = 'down'; th.down = 1; th.da = 1; AU.sfx('knock'); shake(4); ROAM.cash += took; roamSave(); roamCash(40, 'and a little extra for your trouble'); }
    else toast('He\'s gone, into the crowd.', 2.5);
  } finally { setTimeout(() => removeNPC(th), 4000); }
}
async function encRace() {
  const c = P.car, side = -Math.sin(c.a), sideY = Math.cos(c.a), rv = addCar('sedan', c.x + side * 26, c.y + sideY * 26, c.a, { col: '#e8e030' }); rv.parked = true;
  let go = false; G.carPrompt = { label: 'Race him', fn: () => { go = true; } };
  toast(hint('A yellow car pulls up next to you and revs. <kbd>E</kbd> to race.', 'A yellow car pulls up next to you and revs. <b>Race him</b>?'), 4); AU.sfx('horn');
  const t0 = G.time;
  try {
    await until(() => go || G.time - t0 > 8 || !P.car || P.car.sp > 60);
    G.carPrompt = null; if (!go) { rv.parked = false; rv.ai = { type: 'leave', x: rv.x + Math.cos(rv.a) * 3000, y: rv.y + Math.sin(rv.a) * 3000 }; return; }
    const fin = aheadOnRoad(1400) || aheadOnRoad(900); if (!fin) return;
    caption('3 · 2 · 1', ''); await playWait(1.5); AU.sfx('alert');
    rv.parked = false; rv.ai = { type: 'race', x: fin.x, y: fin.y }; rv.boost = 1.04;
    let won = null;
    await until(() => { G.obj = 'Race to the finish'; G.target = { x: fin.x, y: fin.y, r: 80 }; if (P.car && dist(P.car.x, P.car.y, fin.x, fin.y) < 90) won = true; else if (dist(rv.x, rv.y, fin.x, fin.y) < 90) won = false; return won !== null || G.time - t0 > 90; });
    G.target = null; rv.ai = { type: 'leave', x: rv.x + 3000, y: rv.y };
    if (won) roamCash(300, 'won the race'); else toast(won === false ? 'He got there first and didn\'t look back.' : 'The race fizzles out.', 3);
  } finally { G.carPrompt = null; }
}
async function encDirections() {
  const p = addNPC('pTourist', P.x + Math.cos(P.a) * 40, P.y + Math.sin(P.a) * 40, P.a + Math.PI);
  const to = walkNear(G.level, Math.floor(P.x / T) + (Math.random() < .5 ? 12 : -12), Math.floor(P.y / T) + (Math.random() < .5 ? 9 : -9));
  await scene(async () => { faceTo(P, p); await say('pTourist', 'Sorry. The gold souk, is it this way?'); await say('leo', 'Follow me. It\'s easier than explaining.'); });
  const fol = makeGuard({ route: [[Math.floor(p.x / T), Math.floor(p.y / T)], [Math.floor(p.x / T), Math.floor(p.y / T)]], light: false }, 960, 'pTourist'); fol.guard = false; fol.state = 'buddy'; fol.x = p.x; fol.y = p.y; removeNPC(p); G.npcs.push(fol);
  const t0 = G.time;
  try {
    await until(() => { if (dist(fol.x, fol.y, P.x, P.y) > 30) guardMove(fol, P.x, P.y, 130, .016); G.obj = 'Show the tourist the way'; G.target = { x: to.x, y: to.y, r: 50 }; return (nearP(to, 60) && dist(fol.x, fol.y, to.x, to.y) < 140) || G.time - t0 > 120; });
    G.target = null; if (nearP(to, 60)) roamCash(50, 'a tip, pressed into your hand');
  } finally { removeNPC(fol); }
}

/* ---------- sound by district ---------- */
function ambStep(dt) {
  if (!inCity()) { AU.amb({}); return; }
  const f = focusObj(), tx = f.x / T, ty = f.y / T;
  const desert = smooth(80, 88, ty), creek = (tx > 54 && ty > 31 && ty < 44 ? 1 : 0) + (tx < 8 ? 1 : 0), souk = tx > 56 && ty < 31 ? 1 : 0, city = Math.max(0, 1 - desert - creek * .5);
  AU.amb({ city: city * (LIFE.tod > 1 && LIFE.tod < 5 ? .4 : 1), creek: Math.min(1, creek), souk: souk * (LIFE.tod > 9 && LIFE.tod < 23 ? 1 : .2), desert, storm: LIFE.storm });
  LIFE.hornT -= dt; if (LIFE.hornT <= 0) { LIFE.hornT = 4 + Math.random() * 9; if (city > .5 && Math.random() < .7) AU.hornFar(.4 + Math.random() * .5); }
  LIFE.gullT -= dt; if (LIFE.gullT <= 0) { LIFE.gullT = 5 + Math.random() * 10; if (creek) { AU.gull(); if (Math.random() < .4) AU.putt(); } }
}
function surfaceAt(x, y) { const L = G.level; if (L.kind === 'pump' || (L.kind === 'shop' && L.name.includes('garage'))) return 'metal'; if (L.kind === 'shop') return 'wood'; const t = L.tileAt(x, y); return t === TL.SAND || t === TL.DIRT ? 'sand' : t === TL.DECK || t === TL.RAIL ? 'metal' : 'stone'; }

/* ---------- the car radio ---------- */
function radioStep() {
  if (P.mode === 'car' && IN.reload) { LIFE.radio = (LIFE.radio + 1) % AU.STATIONS.length; AU.radio(LIFE.radio); toast(LIFE.radio ? `<b>${AU.STATIONS[LIFE.radio]}</b>` : 'Radio off', 2); }
  const want = P.mode === 'car' ? LIFE.radio : (LIFE.record ? 3 : 0);
  if (AU.rad && AU.rad.st !== want) AU.radio(want);
}

/* ---------- running it all ---------- */
function lifeRun() {
  const L = G.level; LIFE.cityL = L; LIFE.inside = null; LIFE.peds = []; LIFE.cats = []; LIFE.enc = null; LIFE.encT = 90; LIFE.tod = ROAM.tod ?? 20.5; LIFE.prayed = -1;
  LIFE.stormT = 400 + Math.random() * 400; LIFE.storm = 0; LIFE.stormOn = 0;
  constructionSetup(L); stallsSetup(L); transitSetup(L); signsSetup(L); billboardsSetup(L); doorsSetup(L);
  buildHeights(L); L.mini = miniImage(L); stallKeepers();
  if (ROAM.spawn === 'home') { const h = LIFE.doors.find(d => d.id === 'home'); if (h) placePlayer(h.x - Math.cos(h.a) * 10, h.y - Math.sin(h.a) * 10, h.a + Math.PI); }
  if (LIFE.site) for (let i = 0; i < 3; i++) { const w = pedSpawn(L, LIFE.site, { look: 'pWorker', r: 1 + i }); if (w) { w.wait = 1e9; w.a = Math.random() * 6; } }
}
function lifeStep(dt) {
  if (!G.free || !G.level || G.mode !== 'play') return;
  clockStep(dt); radioStep(); ambStep(dt);
  if (!inCity()) return;
  if (!G.scene) { pedsStep(dt); catsStep(dt); encStep(dt); }
  if (LIFE.crane) LIFE.crane.a += dt * .05;
}
function lifeDraw2D(c) {
  if (!G.free) return;
  for (const k of LIFE.cats) { c.fillStyle = k.col; c.beginPath(); c.ellipse(k.x, k.y, 6, 3.5, k.a, 0, TAU); c.fill(); }
  if (inCity()) { const s = skyAt(); G.level.ambient = s.amb2d; G.level.amb = .3 + s.d * .7; }
}
// the 3D side: the light of the hour, cats, the crane, billboards and lit doors
function lifeFrame(R, dt) {
  if (!G.free || !G.level) return;
  const THREE = R.T3;
  if (inCity()) {
    const s = skyAt(), u = R.sky.material.uniforms;
    u.top.value.set(s.top); u.bot.value.set(s.fog); u.glow.value.set(s.glow);
    R.scene.fog.color.set(s.fog); if (R.scene.background && R.scene.background.isColor) R.scene.background.set(s.fog);
    const farK = [.55, .8, 1][R.quality().lvl];
    R.scene.fog.far = lerp(R.pal.far * farK, 380, s.s); R.scene.fog.near = lerp(600, 40, s.s);
    R.hemi.color.set(s.hs); R.hemi.intensity = lerp(.9, 1.7, s.d) * (1 - s.s * .3);
    R.moon.color.set(s.sun); R.moon.intensity = lerp(.75, 2.4, s.d) * (1 - s.s * .6);
    R.stars.material.opacity = .8 * (1 - s.d) * (1 - s.s);
    R.nightK = 1 - s.d * .9;
    for (const m of R.mats.fac) m.emissiveIntensity = .95 * (1 - s.d * .93);
    for (const p of R.dayPts || []) p.material.uniforms.uA.value = 1 - s.d * .92;
    const lm = lerp(2.2, .45, s.d); if (Math.abs((R.lmK ?? 2.2) - lm) > .03) { R.lmK = lm; for (const m of R.chunks.values()) m.material.lightMapIntensity = lm; }
    R.rnd.toneMappingExposure = lerp(1.2, .95, s.d);
    // cats
    for (const k of LIFE.cats) R.sync(k, () => {
      const g = new THREE.Group(), m = R.std(k.col, { roughness: .9 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), m); body.scale.set(2.4, 1.2, 1.1); body.position.y = 2.2; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.9, 10, 8), m); head.position.set(2.4, 3.2, 0); g.add(head);
      for (const z of [-.4, .4]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(.35, .7, 4), m); ear.position.set(2.5, 4.1, z); g.add(ear); }
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(.18, .12, 2.6, 6), m); tail.position.set(-2.6, 3, 0); tail.rotation.z = .9; g.add(tail);
      const legs = []; for (const [x, z] of [[1.4, -.6], [1.4, .6], [-1.4, -.6], [-1.4, .6]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.22, .2, 1.8, 5), m); l.position.set(x, .9, z); g.add(l); legs.push(l); }
      R.dynGroup.add(g); return { o: g, legs, tail };
    }, e => { e.o.position.set(k.x, 0, k.y); e.o.rotation.y = -k.a; e.o.scale.setScalar(k.sit ? .95 : 1); e.legs.forEach((l, i) => { l.rotation.z = k.sit ? 0 : Math.sin(k.ph + i * Math.PI / 2) * .5; }); e.tail.rotation.x = Math.sin(G.time * 2 + k.x) * .3; });
    // the tower crane over the building site
    const cr = LIFE.crane;
    if (cr) R.sync('crane', () => {
      const g = new THREE.Group(), y = cr.h, m = R.std('#e8b830', { metalness: .4, roughness: .5 }), dk = R.std('#3a3d44');
      const mast = new THREE.Mesh(new THREE.BoxGeometry(10, y, 10).translate(0, y / 2, 0), m); g.add(mast);
      const top = new THREE.Group(); top.position.y = y; g.add(top);
      const jib = new THREE.Mesh(new THREE.BoxGeometry(cr.jib, 6, 6).translate(cr.jib / 2 - 40, 0, 0), m); top.add(jib);
      const cw = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 14), dk); cw.position.set(-50, -4, 0); top.add(cw);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(12, 10, 12), dk); cab.position.set(6, -8, 0); top.add(cab);
      const hook = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 160, 4).translate(0, -80, 0), dk); hook.position.set(cr.jib * .6, 0, 0); top.add(hook);
      g.traverse(o => { o.castShadow = true; }); R.dynGroup.add(g); return { o: g, top };
    }, e => { e.o.position.set(cr.x, 0, cr.y); e.top.rotation.y = cr.a; });
    // billboards: each one cycles its ads
    if (!R.adTex) R.adTex = ADS.map(([t, sub, c1, c2]) => R.ctex(R.canvas(512, 200, g => { g.fillStyle = c2; g.fillRect(0, 0, 512, 200); g.fillStyle = c1; g.fillRect(0, 0, 14, 200); g.font = '800 60px Barlow, sans-serif'; g.fillStyle = c1; g.fillText(t, 36, 92); g.font = '500 26px Barlow, sans-serif'; g.fillStyle = c2 === '#fff4e0' ? '#3a2a20' : '#f3efe6'; g.fillText(sub, 38, 146); }), false));
    for (const b of LIFE.bills) R.sync('bill' + b.k, () => {
      const g = new THREE.Group(), pm = new THREE.MeshBasicMaterial({ map: R.adTex[0] });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.w * .39), pm); panel.position.y = b.z + 22 + b.w * .2; g.add(panel);
      const back = new THREE.Mesh(new THREE.BoxGeometry(b.w + 4, b.w * .39 + 4, 2), R.std('#2a2d33')); back.position.set(0, panel.position.y, -1.4); g.add(back);
      for (const sx of [-.3, .3]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(2, 24, 2).translate(0, b.z + 12, -2), R.std('#2a2d33')); leg.position.x = sx * b.w; g.add(leg); }
      g.position.set(b.x, 0, b.y); g.rotation.y = b.a; R.dynGroup.add(g); return { o: g, pm };
    }, e => { const i = (Math.floor(G.time / 7) + b.k) % ADS.length; if (e.pm.map !== R.adTex[i]) e.pm.map = R.adTex[i]; });
    // lit doors
    for (const d of LIFE.doors) R.sync('door' + d.id, () => {
      // a lit doorway set into the wall, with a frame round it
      const g = new THREE.Group(), lit = new THREE.Mesh(new THREE.PlaneGeometry(10, 18), new THREE.MeshBasicMaterial({ color: d.id === 'garage' ? '#7a7a80' : '#ffd9a0', side: THREE.DoubleSide }));
      lit.position.y = 9; g.add(lit); const fm = R.std('#2a2420');
      for (const [w, h2, x, y] of [[1.4, 20, -5.7, 10], [1.4, 20, 5.7, 10], [12.8, 1.4, 0, 19.3]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h2, 1.2), fm); b.position.set(x, y, .3); g.add(b); }
      g.position.set(d.wx - Math.cos(d.a) * .6, 0, d.wy - Math.sin(d.a) * .6); g.rotation.y = Math.PI / 2 - d.a; R.dynGroup.add(g); return { o: g };
    }, () => { });
  }
  // a car that's broken down flashes its hazards
  for (const c of G.cars) if (c.hazard && (G.time * 2.4 | 0) % 2) R.sync('hz' + G.cars.indexOf(c), () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffa020' })); R.dynGroup.add(m); return { o: m }; }, e => { e.o.position.set(c.x - Math.cos(c.a) * c.L * .5, 7, c.y - Math.sin(c.a) * c.L * .5); });
  void dt;
}
