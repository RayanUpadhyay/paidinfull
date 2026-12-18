'use strict';
/* Paid in Full: main (game state, player, chapter flow, the loop, rendering, HUD and menus) */

const G = {
  level: null, time: 0, scene: false, waits: [], guards: [], npcs: [], cars: [], items: [], pickups: [], throws: [],
  ch: -1, cp: 0, run: 0, failed: false, won: false, paused: false, mode: 'menu', debt: 180000, debtShown: 180000,
  obj: '', target: null, pursuit: null, posts: null, flags: {}, card: null, cardT: 0, allowExit: false, hold: null, prompt: null, spotted: 0,
  toast: (m, d) => toast(m, d)
};
const P = new Person('leo', 0, 0, 0);
Object.assign(P, { mode: 'foot', car: null, sneak: false, coins: 0, vis: 1, stepT: 0, pitch: 0, hp: 100, hurtT: 9, recoil: 0, gun: { has: false, mag: 0, cap: 12, res: 0, reload: 0, cd: 0 }, wpn: 'gun', swing: 0, knifeCD: 0 });
const EYE = 13.4;   // eye height in first person (1 m = 8 units)
// the guns Leo can carry: the pistol from the glovebox, and whatever the heavies and spotters drop
const GUNS = {
  pistol: { name: 'Pistol', cap: 12, cd: .2, dmg: 40, head: 120, pel: 1, spr: .012, rl: 1.35 },
  shotgun: { name: 'Shotgun', cap: 6, cd: .8, dmg: 24, head: 34, pel: 7, spr: .11, rl: 2, range: 360 },
  carbine: { name: 'Carbine', cap: 30, cd: .1, dmg: 32, head: 96, pel: 1, spr: .018, rl: 1.7 }
};
function gunSpec() { return GUNS[P.gun.kind] || GUNS.pistol; }
function setGun(kind, mag, res) { const S = GUNS[kind]; Object.assign(P.gun, { kind, cap: S.cap, mag, res, reload: 0, cd: 0 }); }
function giveGun(res) { if (G.part !== 2 && P.gun.harpoon) P.gun = { has: false, mag: 0, cap: 12, res: 0, reload: 0, cd: 0 }; P.wpn = 'gun'; P.gun.has = true; if (!P.gun.harpoon) setGun('pistol', GUNS.pistol.cap, res); else { P.gun.mag = P.gun.cap; P.gun.res = res; P.gun.reload = 0; } }
function pickGun(p) {
  if (P.gun.harpoon) return;
  const S = GUNS[p.kind];
  if (P.gun.kind === p.kind) { P.gun.res += p.n; toast('+' + p.n + ' ' + S.name.toLowerCase() + ' rounds', 1.6); return; }
  // swap: the gun in your hands goes on the floor, where you can come back for it
  const old = P.gun.kind || 'pistol', left = P.gun.mag + P.gun.res;
  if (left > 0) G.pickups.push({ x: P.x - Math.cos(P.a) * 14, y: P.y - Math.sin(P.a) * 14, type: 'gun', kind: old, n: left, lock: true });
  setGun(p.kind, Math.min(S.cap, p.n), Math.max(0, p.n - S.cap)); P.wpn = 'gun'; AU.sfx('swap');
  toast(S.name + (p.kind === 'shotgun' ? ' · close range, wide spread' : ' · fast, accurate') + '. Your ' + GUNS[old].name.toLowerCase() + ' is on the floor if you want it back.', 3.5);
}
function hurtPlayer(n, from) {
  if (G.failed || G.won || G.scene) return;
  P.hp -= n; P.hurtT = 0; AU.sfx('hurt'); haptic(30); shake(3);
  if (from) { const a = Math.atan2(from.y - P.y, from.x - P.x) - P.a; G.dmgDir = { a, t: 1 }; }
  const el = $('dmg'); el.style.opacity = Math.min(.9, .35 + (100 - P.hp) / 120);
  if (P.hp <= 0) { P.hp = 0; G.fail('downed'); }
}
const DEBT_AT = [180000, 180000, 180600, 181000, 183400, 183400, 189000, 189000, 198000, 198000];
let SAVE = Object.assign({ unlocked: 0, ch: 0, cp: 0, debt: 180000, started: false }, store.get('save', {}));
// v2 added the Dhow Wharf (4) and the Camp (7): move older saves' chapter numbers along
if ((SAVE.v || 1) < 2) { const MV = [0, 1, 2, 3, 5, 6, 8, 9]; SAVE.ch = MV[SAVE.ch] ?? SAVE.ch; SAVE.unlocked = MV[SAVE.unlocked] ?? SAVE.unlocked; if (SAVE.ch === 8 || SAVE.ch === 6) SAVE.cp = 0; SAVE.v = 2; }
// Part 2 keeps its own save, so starting it never touches Part 1's progress
let SAVE2 = Object.assign({ unlocked: 0, ch: 0, cp: 0, age: 19, started: false }, store.get('save2', {}));
function persist() { store.set('save', SAVE); store.set('save2', SAVE2); }
LOOK.n.name = 'Traveller';
const book = () => G.part === 2 ? { CH: CHAPTERS2, S: SAVE2, last: LAST_CH2 } : { CH: CHAPTERS, S: SAVE, last: LAST_CH };

/* ---------- chapter flow ---------- */
function abortWaits() { const ws = G.waits; G.waits = []; for (const w of ws) w.rej(FAILSYM); }
function checkWaits() {
  for (let i = G.waits.length - 1; i >= 0; i--) {
    const w = G.waits[i]; let ok = false;
    try { ok = w.fn(); } catch (e) { console.error(e); ok = true; }
    if (ok) { G.waits.splice(i, 1); w.res(); }
  }
}
function startChapter(i, cp = 0, part) {
  if (part) G.part = part; if (!G.part) G.part = 1;
  const pd = typeof PD !== 'undefined'; if (pd && G.part === 'pd') return pdStart(i, cp); if (pd) pdStop();
  if (G.part === 2) return startChapter2(i, cp);
  abortWaits(); const run = ++G.run; document.body.classList.remove('p2', 'memory'); G.memory = false; TAPE.k = 0;
  hideOverlays(); G.mode = 'play'; G.paused = false; G.failed = false; G.won = false; G.scene = false; G.flags = {}; G.ch = i; G.cp = cp; G.card = null; SKIP.on = false;
  document.body.classList.remove('cine', 'carded', 'menu', 'paused');
  G.free = !!CHAPTERS[i].free;
  G.debt = G.free ? (SAVE.debt ?? 180000) : cp === 0 ? DEBT_AT[i] : (SAVE.ch === i && SAVE.debt != null ? SAVE.debt : DEBT_AT[i]); G.debtShown = G.debt;
  if (!G.free) { SAVE.ch = i; SAVE.cp = cp; SAVE.debt = G.debt; SAVE.started = true; persist(); }
  AU.init();
  CHAPTERS[i].run(cp).then(() => { if (run === G.run) chapterDone(i); }).catch(e => { if (e !== FAILSYM) console.error(e); });
}
function startChapter2(i, cp) {
  abortWaits(); const run = ++G.run; TAPE.k = 0;
  hideOverlays(); G.mode = 'play'; G.paused = false; G.failed = false; G.won = false; G.scene = false; G.flags = {}; G.ch = i; G.cp = cp; G.card = null; SKIP.on = false; G.free = false; G.memory = false;
  document.body.classList.remove('cine', 'carded', 'menu', 'paused', 'memory'); document.body.classList.add('p2');
  P2.age = cp > 0 && SAVE2.ch === i && SAVE2.age ? SAVE2.age : AGE_AT[i];
  SAVE2.ch = i; SAVE2.cp = cp; SAVE2.started = true; persist();
  AU.init();
  CHAPTERS2[i].run(cp).then(() => { if (run === G.run) chapterDone(i); }).catch(e => { if (e !== FAILSYM) console.error(e); });
}
function chapterDone(i) {
  if (G.part === 2) {
    SAVE2.unlocked = Math.max(SAVE2.unlocked, Math.min(LAST_CH2, i + 1));
    if (i >= LAST_CH2) { SAVE2.ch = LAST_CH2; SAVE2.cp = 0; SAVE2.done = true; persist(); showCredits(); return; }
    SAVE2.ch = i + 1; SAVE2.cp = 0; SAVE2.age = AGE_AT[i + 1]; persist(); startChapter2(i + 1, 0); return;
  }
  SAVE.unlocked = Math.max(SAVE.unlocked, Math.min(LAST_CH, i + 1));
  if (i >= LAST_CH) { SAVE.ch = LAST_CH; SAVE.cp = 0; SAVE.done = true; persist(); showCredits(); return; }
  SAVE.ch = i + 1; SAVE.cp = 0; SAVE.debt = G.debt; persist();
  startChapter(i + 1, 0);
}
function checkpoint(n) {
  if (G.free) return;
  if (G.part === 'pd' && PD.rp) { G.cp = n; return; }   // a replayed scene saves nothing
  if (G.part === 'pd') { G.cp = n; pdSaveSet({ cp: n }); const el = $('saved'); el.classList.remove('out'); clearTimeout(checkpoint.t); checkpoint.t = setTimeout(() => el.classList.add('out'), 1800); return; }
  if (G.part === 2) { TAPE.k = 0; G.cp = n; SAVE2.ch = G.ch; SAVE2.cp = n; SAVE2.age = P2.age; persist(); }
  else { TAPE.k = 0; G.cp = n; SAVE.ch = G.ch; SAVE.cp = n; SAVE.debt = G.debt; persist(); }
  const el = $('saved'); el.classList.remove('out'); clearTimeout(checkpoint.t); checkpoint.t = setTimeout(() => el.classList.add('out'), 1800);
}
G.fail = function (reason) {
  if (G.failed || G.won || G.mode !== 'play') return;
  G.failed = true; abortWaits(); AU.siren(false); AU.sfx('fail'); haptic([60, 40, 90]); unlockPointer();
  G.scene = false; document.body.classList.remove('cine'); hideDlg(); $('phone').classList.add('hide');
  setTimeout(() => { if (G.failed) showFail(reason); }, 900);
};

/* ---------- level setup helpers (used by the chapters) ---------- */
function setLevel(L) {
  AU.siren(false);
  G.level = L; G.guards = []; G.npcs = []; G.cars = []; G.items = []; G.pickups = []; G.props = []; G.drops = []; G.shims = []; G.throws = []; G.posts = null; G.pursuit = null; G.hold = null; G.prompt = null;
  PT.length = 0; SKID.length = 0; TRAF.want = 0; G.target = null; setObj('');
  P.mode = 'foot'; P.car = null; P.sneak = false; IN.sneak = false; P.carry = false; P.coins = 0; P.goal = null; P.vx = P.vy = 0;
  L.mini = miniImage(L); LIGHTS = []; LIGHTS_PREV = []; $('pbar').classList.add('hide');
  P.hp = 100; P.hurtT = 9; P.pitch = 0; FX.length = 0;
  if (G.part !== 2) { P.look = LOOK.leo; P.key = 'leo'; }
  if (G.brawl) { G.brawl = false; BR.on = false; P.wpn = 'gun'; } $('brawl').classList.add('hide'); G.quest = null; G.carPrompt = null;
  LIFE.inside = null; LIFE.cityL = null; LIFE.peds = []; LIFE.cats = []; AU.amb({}); if (AU.rad) AU.radio(0); LIFE.record = false;
  buildHeights(L);
  return L;
}
function buildHeights(L) {
  L.hm = new Float32Array(L.w * L.h);
  for (const b of L.blds) { const x0 = Math.floor(b.x / T), y0 = Math.floor(b.y / T), x1 = Math.floor((b.x + b.w - 1) / T), y1 = Math.floor((b.y + b.h - 1) / T); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (L.inb(x, y)) L.hm[y * L.w + x] = Math.max(L.hm[y * L.w + x], b.roof === 'fence' ? 0 : b.z); }
  L.hmN = L.blds.length;
}
// how far a bullet gets before it hits a wall, a closed door, cover or the ground (z is up)
function rayWorld(L, ox, oy, oz, dx, dy, dz, max) {
  if (L.hmN !== L.blds.length) buildHeights(L);
  for (let t = 4; t < max; t += 3) {
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
    if (z <= 0) return t;
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (!L.inb(tx, ty)) return t;
    const tt = L.t[ty * L.w + tx];
    if ((tt === TL.BLD || LOWT[tt]) && z < (L.hm[ty * L.w + tx] || 60)) return t;
    const d = L.dmap.get(ty * 4096 + tx); if (d && d.open < .6 && z < 34) return t;
  }
  return max;
}
function fpOn() { return R3.use(); }
function shoot() {
  const gn = P.gun; if (!gn.has || gn.reload > 0 || gn.cd > 0) return;
  if (gn.mag <= 0) { AU.sfx('click'); gn.cd = .35; if (gn.res > 0) reload(); else toast('Out of ammo. Guards drop magazines when they go down.', 2.5); return; }
  const S = gn.harpoon ? null : gunSpec();
  gn.mag--; gn.cd = gn.harpoon ? .6 : S.cd; P.recoil = Math.min(.14, P.recoil + (S && S.pel > 1 ? .12 : .055));
  const fp = fpOn(), L = G.level, oz = fp ? EYE : 11, R = fp ? 6 : 12, H = fp ? 15.5 : 30;
  const pel = S ? S.pel : 1, tr = P2K.tremor();
  FX.push({ t: 'mz', x: P.x, y: P.y, z: oz, l: .05, L: .05, mine: true });
  AU.sfx('shot'); shake((fp ? 1.2 : 2.5) * (pel > 1 ? 2 : 1)); haptic(pel > 1 ? 34 : 18); if (G.free) lifePanic(P.x, P.y, 700);
  const hits = new Map(); let anyHead = false;
  for (let k = 0; k < pel; k++) {
    const spread = (S ? S.spr : .012) + (P.speed > 50 ? .028 : 0) + P.recoil * .25;
    const yaw = P.a + (Math.random() - .5) * (spread + tr * .05), pit = (fp ? P.pitch : 0) + (Math.random() - .5) * spread * (pel > 1 ? .5 : 1);
    const dx = Math.cos(yaw) * Math.cos(pit), dy = Math.sin(yaw) * Math.cos(pit), dz = Math.sin(pit);
    let tEnd = rayWorld(L, P.x, P.y, oz, dx, dy, dz, S && S.range ? S.range : 1000), hitG = null, head = false;
    for (const g of G.guards) {
      if (g.state === 'down') continue;
      const gr = R * (g.look && g.look.scale || 1), gh = H * (g.look && g.look.scale || 1);
      const fx = P.x - g.x, fy = P.y - g.y, a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - gr * gr, disc = b * b - 4 * a * c;
      if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / (2 * a); if (t <= 0 || t >= tEnd) continue;
      const z = oz + dz * t; if (z < 0 || z > gh) continue;
      tEnd = t; hitG = g; head = (fp ? z > 12.4 * (g.look && g.look.scale || 1) : Math.random() < .12);
    }
    const ex = P.x + dx * tEnd, ey = P.y + dy * tEnd, ez = oz + dz * tEnd;
    FX.push({ t: 'tr', x0: P.x + Math.cos(P.a) * 4 - Math.sin(P.a) * 1.6, y0: P.y + Math.sin(P.a) * 4 + Math.cos(P.a) * 1.6, z0: oz - 1.6, x1: ex, y1: ey, z1: ez, l: .06, L: .06, col: '#ffe9b0', mine: true });
    if (hitG) {
      // shotgun pellets lose punch with distance
      const fall = S && S.range ? clamp(1.25 - tEnd / S.range, .3, 1) : 1;
      const dmg = (head ? (S ? S.head : 120) : (S ? S.dmg : 40)) * (gn.harpoon ? 3.5 : 1) * fall;
      hits.set(hitG, (hits.get(hitG) || 0) + dmg); if (head) anyHead = true;
      for (let i = 0; i < (pel > 1 ? 2 : 5); i++) puff(ex, ey, { vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60, s: 3, s2: 9, c: '#5a1f1f', a: .6, L: .4 });
    } else if (tEnd < 1000 && (!S || !S.range || tEnd < S.range - 1)) { for (let i = 0; i < (pel > 1 ? 2 : 6); i++) puff(ex, ey, { vx: (Math.random() - .5) * 120, vy: (Math.random() - .5) * 120, s: 2, s2: 1, c: '#ffcf6a', a: 1, add: true, L: .25, dr: 5 }); puff(ex, ey, { s: 3, s2: 14, c: '#9a9590', a: .35, L: .6 }); FX.push({ t: 'hit', x: ex, y: ey, z: ez, l: .3, L: .3 }); }
  }
  if (hits.size) { AU.sfx('hitm'); G.hitT = anyHead ? .35 : .22; G.hitHead = anyHead; }
  for (const [g, dmg] of hits) {
    // a riot shield stops anything from the front: sparks and a clang
    if (g.shield && Math.abs(angDiff(g.a, Math.atan2(P.y - g.y, P.x - g.x))) < 1.15) {
      AU.sfx('clang'); for (let i = 0; i < 6; i++) puff(g.x + Math.cos(g.a) * 9, g.y + Math.sin(g.a) * 9, { vx: (Math.random() - .5) * 140, vy: (Math.random() - .5) * 140, s: 2, s2: 1, c: '#ffe08a', a: 1, add: true, L: .25, dr: 5 });
      g.last = { x: P.x, y: P.y }; guardAlert(g);
      if (!G.flags.toldShield) { G.flags.toldShield = true; toast('Bullets bounce off the shield. ' + hint('<kbd>F</kbd>', '<b>Whip</b>') + ' it out of his hands, or get round his side.', 5); }
      continue;
    }
    g.hp -= dmg;
    if (g.hp <= 0) { knockDown(g, 'shot'); G.downs = (G.downs || 0) + 1; }
    else { g.last = { x: P.x, y: P.y }; guardAlert(g); if (g.kind === 'heavy' && !G.flags.toldHeavy) { G.flags.toldHeavy = true; toast('Heavies take a lot of rounds. Aim for the head, or keep your distance.', 4); } }
  }
  // gunfire is loud: anyone near enough comes for you, anyone further off comes to look
  for (const g of G.guards) { if (g.state === 'down' || g.state === 'alert') continue; const d = dist(g.x, g.y, P.x, P.y); if (d > 760) continue; g.last = { x: P.x, y: P.y }; if (d < 520 && losClear(L, g.x, g.y, P.x, P.y, false)) guardAlert(g); else { g.state = 'suspect'; g.inv = { x: P.x, y: P.y }; g.heard = true; g.susT = 0; g.lookT = 0; g.sus = Math.max(g.sus, .6); g.mark = 1; } }
  if (!G.flags.toldShot) { G.flags.toldShot = true; toast('Gunfire brings everyone within earshot. Quiet takedowns don\'t.', 4); }
}
function reload() { const gn = P.gun; if (!gn.has || gn.reload > 0 || gn.mag >= gn.cap || gn.res <= 0) return; gn.reload = gn.harpoon ? 1.35 : gunSpec().rl; AU.sfx('reload'); }
// the knife: silent; from behind (or on someone who hasn't noticed you) it drops them at once
function knifeAttack() {
  if (P.knifeCD > 0) return; P.knifeCD = .45; P.swing = .3; AU.sfx('slash');
  const fp = fpOn(), range = fp ? 26 : 42;
  let best = null, bd = 1e9;
  for (const g of G.guards) { if (g.state === 'down') continue; const d = dist(P.x, P.y, g.x, g.y); if (d < range && d < bd && Math.abs(angDiff(P.a, Math.atan2(g.y - P.y, g.x - P.x))) < .85) { bd = d; best = g; } }
  if (!best) return;
  const behind = Math.abs(angDiff(best.a, Math.atan2(P.y - best.y, P.x - best.x))) > 1.6;
  for (let i = 0; i < 5; i++) puff(best.x, best.y, { vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60, s: 3, s2: 8, c: '#5a1f1f', a: .6, L: .4 });
  G.hitT = .22; G.hitHead = false; AU.sfx('hitm');
  if (behind || (best.state !== 'alert' && best.sus < .6)) { knockDown(best, 'quiet'); AU.sfx('knock'); emitNoise(best.x, best.y, 60); }
  else { best.hp -= 55; if (best.hp <= 0) knockDown(best, 'knife'); else { best.last = { x: P.x, y: P.y }; guardAlert(best); } emitNoise(best.x, best.y, 90); }
}
// the pistol whip: whatever gun Leo holds, swung at whoever is in front of him, about a step and a half away. Quiet, like a takedown.
// Most go down at once; heavies and shield men take two. Catching someone with his gun up knocks it out of his hand.
function pistolWhip() {
  if (P.whipCD > 0) return; P.whipCD = .55; P.whip = .32;
  const fp = fpOn(), range = fp ? 24 : 44;
  let best = null, bd = 1e9;
  for (const g of G.guards) { if (g.state === 'down' || g.passive) continue; const d = dist(P.x, P.y, g.x, g.y); if (d < range * (g.look && g.look.scale || 1) && d < bd && Math.abs(angDiff(P.a, Math.atan2(g.y - P.y, g.x - P.x))) < .8) { bd = d; best = g; } }
  if (!best) { AU.sfx('whoosh'); return; }
  AU.sfx('whip'); shake(fp ? 2 : 3); haptic(28); G.hitT = .22; G.hitHead = false;
  for (let i = 0; i < 4; i++) puff(best.x, best.y, { vx: (Math.random() - .5) * 50, vy: (Math.random() - .5) * 50, s: 3, s2: 10, c: '#a49c90', a: .4, L: .4 });
  const front = Math.abs(angDiff(best.a, Math.atan2(P.y - best.y, P.x - best.x))) < 1.15;
  emitNoise(best.x, best.y, 70);
  if (best.shield && front) {
    best.shield = false; best.stag = 1.1; AU.sfx('clang'); best.last = { x: P.x, y: P.y };
    if (!G.flags.toldShield2) { G.flags.toldShield2 = true; toast('The shield\'s gone. Again, before he gets his feet back.', 3.5); }
    return;
  }
  if (best.armed && (best.aim || best.tell > 0)) {
    best.armed = false; best.tell = 0; best.burst = 0;
    G.pickups.push({ x: best.x + Math.cos(P.a) * 16, y: best.y + Math.sin(P.a) * 16, type: 'ammo', n: 6 + (Math.random() * 6 | 0) });
    if (!G.flags.toldDisarm) { G.flags.toldDisarm = true; toast('Knocked the gun out of his hand.', 2.5); }
  }
  const KD = KINDS[best.kind], tough = (KD && KD.tough) || best.kind === 'shield';
  best.whips = (best.whips || 0) + 1;
  if (tough && best.whips < 2) { best.stag = 1.2; best.last = { x: P.x, y: P.y }; if (best.state !== 'alert') guardAlert(best); return; }
  knockDown(best, 'quiet'); G.downs = (G.downs || 0) + 1;
}
// chairs and crates that go over with a shove (E): whoever is standing where it lands goes down, or reels if he's big
function addShove(x, y, kind = 'crate', a = 0) {
  const pr = { x, y, a, kind, fall: 0, fell: false, dir: 0 };
  (G.props = G.props || []).push(pr);
  // solid while it stands: nobody walks through a crate or a chair
  if (kind !== 'glass' && G.level && G.level.obst) { pr.ob = { x, y, r: kind === 'chair' ? 9 : 17 }; G.level.obst.push(pr.ob); }
  pr.item = addItem({ x, y, r: fpOn() ? 26 : 40, label: kind === 'chair' ? 'Shove the chair over' : 'Shove the crates over', cond: () => !pr.fell && !pr.dir, use: () => { pr.dir = Math.atan2(y - P.y, x - P.x); pr.a = pr.dir; AU.sfx('topple'); } });
  return pr;
}
function propStep(dt) {
  for (const pr of G.props || []) {
    if (!pr.dir || pr.fell) continue;
    pr.fall = Math.min(1, pr.fall + dt * (RM ? 9 : 3.2));
    if (pr.fall < 1) continue;
    pr.fell = true; if (pr.ob && G.level && G.level.obst) G.level.obst = G.level.obst.filter(o => o !== pr.ob); shake(2); emitNoise(pr.x, pr.y, 160);
    const fp = fpOn(), lx = pr.x + Math.cos(pr.dir) * (fp ? 10 : 18), ly = pr.y + Math.sin(pr.dir) * (fp ? 10 : 18);
    for (let i = 0; i < 6; i++) puff(lx, ly, { vx: (Math.random() - .5) * 70, vy: (Math.random() - .5) * 70, s: 4, s2: 14, c: '#9a9085', a: .4, L: .6 });
    for (const g of G.guards) {
      if (g.state === 'down' || dist(g.x, g.y, lx, ly) > (fp ? 22 : 38)) continue;
      const KD = KINDS[g.kind];
      if (KD && KD.tough) { g.stag = 1.6; g.last = { x: P.x, y: P.y }; } else { knockDown(g, 'quiet'); G.downs = (G.downs || 0) + 1; }
    }
    G.items = G.items.filter(it => it !== pr.item);
  }
}
// a few shove-over props near where people stand guard: crates outside, chairs where people sit
function scatterProps(L, n, kind = 'crate') {
  let k = 0;
  for (const d of L.guards || []) {
    if (k >= n) break;
    const [gx, gy] = d.route[0];
    for (const [ox, oy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2]]) {
      const tx = gx + ox, ty = gy + oy;
      if (!L.inb(tx, ty) || L.solidT(tx, ty) || L.solidT(tx + 1, ty) || L.solidT(tx - 1, ty)) continue;
      const x = (tx + .5) * T, y = (ty + .5) * T;
      if ((G.props || []).some(p => dist(p.x, p.y, x, y) < T * 3)) continue;
      // off every patrol route, so no guard's beat runs through it
      if ((L.guards || []).some(g => g.route.some((q, j) => { const r2 = g.route[(j + 1) % g.route.length], ax = (q[0] + .5) * T, ay = (q[1] + .5) * T, bx = (r2[0] + .5) * T, by = (r2[1] + .5) * T, vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1, k = clamp(((x - ax) * vx + (y - ay) * vy) / l2, 0, 1); return dist(x, y, ax + vx * k, ay + vy * k) < T * 1.1; }))) continue;
      addShove(x, y, kind, Math.random() * TAU); k++; break;
    }
  }
}
function weaponStep(dt) {
  P.whipCD = Math.max(0, (P.whipCD || 0) - dt); P.whip = Math.max(0, (P.whip || 0) - dt);
  IN.fWhip = (G.part === 1 || G.free) && !G.brawl && P.mode === 'foot' && P.gun.has && P.wpn === 'gun';
  if (G.brawl) return; // fists are handled by the fight itself (roam.js)
  const gn = P.gun; gn.cd = Math.max(0, gn.cd - dt); P.recoil = Math.max(0, P.recoil - dt * .45); P.knifeCD = Math.max(0, P.knifeCD - dt); P.swing = Math.max(0, P.swing - dt);
  if (!G.scene && P.mode === 'foot' && gn.has && (IN.swap || IN.sel)) { const w = IN.sel === 1 ? 'gun' : IN.sel === 2 ? 'knife' : P.wpn === 'gun' ? 'knife' : 'gun'; if (w !== P.wpn) { P.wpn = w; gn.reload = 0; AU.sfx('swap'); } }
  if (gn.reload > 0) { gn.reload -= dt; if (gn.reload <= 0) { gn.reload = 0; const n = Math.min(gn.cap - gn.mag, gn.res); gn.mag += n; gn.res -= n; } }
  if (G.scene || G.failed || P.mode !== 'foot' || !gn.has) return;
  // a moment where Leo won't use it (Kesar in the office): the trigger does nothing, and a level says why
  if (G.holdFire && (IN.fire || IN.whip)) { if (G.holdFire.call) G.holdFire(); return; }
  if (P.wpn === 'knife') { if (IN.fire) knifeAttack(); return; }
  if (IN.reload) reload();
  if (IN.whip) { pistolWhip(); return; }
  if (IN.fire) shoot();
}
function placePlayer(x, y, a = 0) { Object.assign(P, { x, y, a, vx: 0, vy: 0, mode: 'foot', car: null, goal: null, speed: 0, pitch: 0 }); CAM.x = CAM.tx = x; CAM.y = CAM.ty = y; CAM.view = CAM.tview = 620; }
function addNPC(look, x, y, a = 0) { const p = new Person(look, x, y, a); p.npc = true; G.npcs.push(p); return p; }
function removeNPC(p) { G.npcs = G.npcs.filter(q => q !== p); }
function addCar(kind, x, y, a, o = {}) { const c = new Car(kind, x, y, a, o); if (o.col) c.col = o.col; G.cars.push(c); return c; }
function addItem(o) { G.items.push(o); return o; }
function spawnGuards(L, look) { G.guards = L.guards.map((d, i) => makeGuard(d, i, look)); }
function addParked(L) {
  for (const p of L.parked || []) addCar(p.kind, p.x, p.y, p.a, { parked: true });
}
function setupPosts(L) {
  G.posts = L.posts.map((p, k) => ({ ...p, cars: postCars(p), cool: 0, cops: postOfficers(p, k) }));
}
function postOfficers(p, k) {
  const tx = Math.floor(p.cx / T), ty = Math.floor(p.cy / T), a = [], ox = Math.round(-Math.sin(p.a)), oy = Math.round(Math.cos(p.a));
  for (let i = 0; i < 2; i++) { let x = tx + ox * (i ? 1 : -1), y = ty + oy * (i ? 1 : -1); if (G.level.solidT(x, y)) { x = tx; y = ty; } const g = makeGuard({ route: [[x, y], [x + Math.round(Math.cos(p.a)), y + Math.round(Math.sin(p.a))]], hp: 110, light: false, look: 'police' }, 300 + k * 2 + i, 'police'); g.lookAround = true; G.guards.push(g); a.push(g); }
  return a;
}
function deployOfficers(c, k) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a), out = [];
  for (const s2 of [-1, 1]) { const x = c.x - fy * s2 * (c.W / 2 + 12), y = c.y + fx * s2 * (c.W / 2 + 12); if (circleHits(G.level, x, y, 8)) continue; const g = makeGuard({ route: [[x / T - .5, y / T - .5], [x / T - .5, y / T - .5]], hp: 110, light: false, look: 'police' }, 400 + k * 2 + (s2 > 0 ? 1 : 0), 'police'); g.x = x; g.y = y; g.temp = true; g.last = { x: P.x, y: P.y }; G.guards.push(g); guardAlert(g, 'relay'); out.push(g); }
  return out;
}
function postCars(p) { return [addCar('police', p.cx, p.cy, p.a, { parked: true }), addCar('police', p.cx + Math.cos(p.a) * 56, p.cy + Math.sin(p.a) * 56, p.a, { parked: true })]; }
function setObj(text, target = null) {
  // a person as the target: the marker follows them (Imran at the gate used to leave it where he spawned)
  const live = target instanceof Person;
  G.obj = text; G.target = !target ? null : live ? { get x() { return target.x; }, get y() { return target.y; }, r: Math.max(target.r || 0, 30), who: target } : { x: target.x, y: target.y, r: target.r || 40 };
  if (text) { const el = $('obj'); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
}
function debtTo(n) { if (n > G.debt) { $('debt').classList.add('up'); setTimeout(() => $('debt').classList.remove('up'), 1600); AU.sfx('stamp'); } G.debt = n; SAVE.debt = n; persist(); }
function enterCar(c) {
  P.mode = 'car'; P.car = c; c.parked = false; c.ai = null; c.enter = false; P.x = c.x; P.y = c.y; P.goal = null;
  if (!G.scene) AU.sfx('door');
}
function exitCar() {
  const c = P.car; if (!c) return;
  const rx = -Math.sin(c.a), ry = Math.cos(c.a);
  for (const s of [-1, 1]) { const x = c.x + rx * s * (c.W / 2 + 16), y = c.y + ry * s * (c.W / 2 + 16); if (!circleHits(G.level, x, y, 11)) { P.x = x; P.y = y; break; } }
  P.mode = 'foot'; P.car = null; c.parked = true; c.enter = true; c.vx = c.vy = 0; AU.sfx('door');
}
function startPursuit(cars, o = {}) {
  for (const c of cars) { c.parked = false; c.ai = { type: 'chase' }; if (c.kind === 'police') c.siren = true; }
  G.pursuit = { cars, escT: 0, bustT: 0, o };
  AU.mood = 3; $('pbar').classList.remove('hide'); $('pbarL').textContent = o.label || 'LOSE THEM';
}
function endPursuit() {
  const pu = G.pursuit; if (!pu) return; G.pursuit = null; AU.siren(false);
  for (const c of pu.cars) { c.siren = false; const f = focusObj(); c.ai = { type: 'leave', x: c.x + (c.x - f.x) * 4, y: c.y + (c.y - f.y) * 4 }; }
  AU.mood = G.ch === 1 ? 1 : 2; $('pbar').classList.add('hide');
  if (G.ch === 1 || G.free) toast('You lost them.');
}
function pursuitStep(dt) {
  const pu = G.pursuit; if (!pu || G.scene) return;
  const tg = focusObj(); let dmin = 1e9, anyLos = false;
  for (const c of pu.cars) { const d = dist(c.x, c.y, tg.x, tg.y); dmin = Math.min(dmin, d); if (d < 700 && losClear(G.level, c.x, c.y, tg.x, tg.y, false)) anyLos = true; }
  const sand = G.level.tileAt(tg.x, tg.y) === TL.SAND;
  const away = pu.o.needSand ? sand && dmin > 560 : dmin > 820 || (dmin > 430 && !anyLos);
  pu.escT = away ? pu.escT + dt : Math.max(0, pu.escT - dt * .6);
  const need = pu.o.needSand ? 4 : 5;
  if (pu.o.bust !== false && P.car) {
    if (dmin < 115 && P.car.sp < 50) pu.bustT += dt; else pu.bustT = Math.max(0, pu.bustT - dt * .5);
    if (pu.bustT > 1.2) {
      pu.bustT = 0; const c = pu.cars.filter(q => !q.deployed).sort((a, b) => dist(a.x, a.y, tg.x, tg.y) - dist(b.x, b.y, tg.x, tg.y))[0];
      if (c) { c.deployed = true; c.ai = null; c.parked = true; deployOfficers(c, G.cars.indexOf(c)); pu.cars = pu.cars.filter(q => q !== c); toast('Officers out of the car. <b>Drive, or fight.</b>', 3); if (!pu.cars.length) { endPursuit(); return; } }
    }
  }
  const sirs = pu.cars.filter(c => c.siren); AU.siren(sirs.length > 0, sirs.length ? Math.min(...sirs.map(c => dist(c.x, c.y, tg.x, tg.y))) : 999);
  if (pu.o.police && P.car) pu.o.guns = true;
  // the cars in a chase shoot too: a glint from the window first, no more than two of them at a time
  // (before this round: every 0.9-1.8 s, half of them hitting, 2 off the car's health a hit)
  if (pu.o.guns && P.car) for (const c of pu.cars) {
    c.gunCD = (c.gunCD ?? 1.6 + Math.random()) - dt; c.slot = Math.max(0, (c.slot || 0) - dt); const d = dist(c.x, c.y, tg.x, tg.y);
    if (c.gunCD > 0 || d > 340 || !losClear(G.level, c.x, c.y, tg.x, tg.y, false)) { c.tell = 0; continue; }
    if (!(c.slot > 0)) { if (pu.cars.filter(o => o !== c && o.slot > 0).length >= 2) { c.gunCD = .5; continue; } c.slot = 1.4; }
    if (!(c.tell > 0)) c.tell = .45;
    c.tell -= dt; FX.push({ t: 'tell', x: c.x - Math.sin(c.a) * 10, y: c.y + Math.cos(c.a) * 10, z: 16, l: .05, L: .05 }); if (c.tell > 0) continue;
    c.gunCD = 1.6 + Math.random() * 1.1; const hit = Math.random() < .34 * fireK();
    FX.push({ t: 'tr', x0: c.x - Math.sin(c.a) * 10, y0: c.y + Math.cos(c.a) * 10, z0: 16, x1: tg.x + (hit ? 0 : (Math.random() - .5) * 40), y1: tg.y + (hit ? 0 : (Math.random() - .5) * 40), z1: 10, l: .08, L: .08, col: '#ffcf8a' });
    FX.push({ t: 'mz', x: c.x - Math.sin(c.a) * 10, y: c.y + Math.cos(c.a) * 10, z: 16, l: .06, L: .06 });
    AU.sfx('shotE', clamp(1 - d / 500, .3, 1)); if (hit) { P.car.hp -= pu.o.police ? .9 : 1.5; AU.sfx('hit'); shake(2); }
  }
  $('pbarF').style.width = (pu.escT / need * 100).toFixed(1) + '%';
  $('pbar').classList.toggle('warn', pu.bustT > .4);
  $('pbarS').textContent = pu.bustT > .4 ? 'They\'re boxing you in. Keep moving.' : pu.o.needSand && !sand ? 'Get onto the sand' : away ? 'Losing them…' : '';
  if (pu.escT >= need) endPursuit();
}
function postsStep(dt) {
  if (!G.posts || G.pursuit || G.won || !P.car || G.scene) return;
  for (const p of G.posts) {
    if (p.cool > 0) { p.cool -= dt; continue; }
    if (!p.cars.length) { if (dist(p.x, p.y, P.car.x, P.car.y) > 1000) p.cars = postCars(p); continue; }
    const d = dist(p.x, p.y, P.car.x, P.car.y);
    if (d < 230 && losClear(G.level, p.x, p.y, P.car.x, P.car.y, false)) {
      toast('A police post saw the van. <b>Lose them.</b>'); startPursuit(p.cars, { label: 'LOSE THE POLICE', police: true, guns: true }); for (const g of p.cops || []) if (g.state !== 'down') { g.last = { x: P.x, y: P.y }; guardAlert(g, 'relay'); } p.cars = []; p.cool = 25; break;
    }
  }
}

/* ---------- the player ---------- */
function personGoal(p, dt) {
  if (!p.goal) { p.speed = Math.max(0, p.speed - 300 * dt); return; }
  const d = dist(p.x, p.y, p.goal.x, p.goal.y);
  if (d < 5) { p.x = p.goal.x; p.y = p.goal.y; p.goal = null; p.speed = 0; return; }
  const a = Math.atan2(p.goal.y - p.y, p.goal.x - p.x), s = Math.min(p.goal.spd, d / dt);
  p.a += clamp(angDiff(p.a, a), -10 * dt, 10 * dt); p.x += Math.cos(a) * s * dt; p.y += Math.sin(a) * s * dt; p.speed = s; p.phase += s * dt * .09;
}
function playerFoot(dt) {
  const L = G.level;
  if (G.scene || G.failed || P.goal) { personGoal(P, dt); P.vx = P.vy = 0; P.vis = 1; return; }
  let mx = IN.mx, my = IN.my; const m = Math.hypot(mx, my), fp = fpOn();
  P.sneak = IN.sneak; P.r = fp ? 6 : 11;
  if (fp) {
    P.a += IN.lookX; P.pitch = clamp(P.pitch - IN.lookY, -1.25, 1.25);
    const f = -my, s2 = mx, ca = Math.cos(P.a), sa = Math.sin(P.a);
    mx = ca * f - sa * s2; my = sa * f + ca * s2;
  }
  const sprint = IN.sprint && !P.sneak && m > .1 && (!fp || -IN.my > .3) && P2K.canSprint();
  const spd = P2K.speed() * P2K.flood() * (P.sneak ? 80 : sprint ? 210 : 128 * (IN.point ? clamp(m * 1.3, .4, 1) : 1)) * (fp ? (P.sneak ? .3 : sprint ? .32 : .33) : 1);
  const n = m > .05 ? 1 / m : 0;
  const tvx = m > .12 ? mx * n * spd : 0, tvy = m > .12 ? my * n * spd : 0;
  const k = 1 - Math.exp(-14 * dt); P.vx = lerp(P.vx, tvx, k); P.vy = lerp(P.vy, tvy, k);
  moveCircle(L, P, P.vx * dt, P.vy * dt, P.r);
  P.speed = Math.hypot(P.vx, P.vy);
  if (P.speed > 12 && !fp) P.a += clamp(angDiff(P.a, Math.atan2(P.vy, P.vx)), -13 * dt, 13 * dt);
  P.phase += P.speed * dt * .085;
  P.stepT -= dt * P.speed / (fp ? 42 : 128);
  if (P.speed > (fp ? 10 : 30) && P.stepT <= 0) { P.stepT = .42; AU.foot(G.free ? surfaceAt(P.x, P.y) : 'stone', P.sneak ? .25 : sprint ? 1.6 : 1); if (!P.sneak && G.guards.length) emitNoise(P.x, P.y, sprint ? 175 : fp ? 46 : 62); }
  P.vis = clamp(lightAt(L, P.x, P.y), .12, 1.3) * (P.sneak ? .72 : 1);
}
function playerCar(dt) {
  const c = P.car;
  if (G.scene || G.failed || G.won) { carDrive(c, 0, 0, true, dt); P.x = c.x; P.y = c.y; return; }
  let thr = 0, steer = 0, hb = IN.brake;
  if (fpOn() && IN.point) { steer = clamp(IN.mx * 1.3, -1, 1); thr = IN.padThr ? IN.padThr : -IN.my; }
  else if (IN.point) {
    if (IN.mag > .18) {
      const want = Math.atan2(IN.my, IN.mx), diff = angDiff(c.a, want), v = c.fwd();
      if (Math.abs(diff) > 2.5 && v < 40) { thr = -IN.mag; steer = -clamp(angDiff(c.a + Math.PI, want) * 2, -1, 1); }
      else { thr = IN.mag * (Math.abs(diff) > 1.7 ? .45 : 1); steer = clamp(diff * 2.3, -1, 1); }
    }
  } else { thr = IN.thr; steer = IN.steer; }
  carDrive(c, thr, steer, hb, dt);
  P.x = c.x; P.y = c.y; P.speed = 0;
  AU.engine(true, c.sp);
}
function takedown(g) {
  knockDown(g, 'quiet');
  AU.sfx('knock'); emitNoise(g.x, g.y, 70); shake(5); haptic(40);
  for (let i = 0; i < 6; i++) puff(g.x, g.y, { vx: (Math.random() - .5) * 80, vy: (Math.random() - .5) * 80, s: 4, s2: 12, c: '#bbb', a: .35, L: .6 });
  if (!G.flags.toldDown) { G.flags.toldDown = true; toast("Out cold. If someone finds him, they'll all look harder."); }
}
function throwCoin() {
  if (P.coins <= 0) { toast('No coins left. Look for some on the ground.', 2.5); return; }
  P.coins--; const L = G.level; let tx = P.x, ty = P.y;
  for (let d = 10; d <= 200; d += 8) { const x = P.x + Math.cos(P.a) * d, y = P.y + Math.sin(P.a) * d; const tt = L.tileAt(x, y); if (tt === TL.BLD || L.solidAt(x, y) && L.dmap.get(Math.floor(y / T) * 4096 + Math.floor(x / T))) break; tx = x; ty = y; }
  G.throws.push({ x0: P.x, y0: P.y, x1: tx, y1: ty, t: 0 }); AU.sfx('whoosh');
}
function interactStep(dt) {
  G.prompt = null;
  if (G.brawl) { G.hold = null; return; }
  if (G.scene || G.failed || G.mode !== 'play') { G.hold = null; return; }
  if (P.mode === 'car') { if (G.carPrompt) G.prompt = G.carPrompt; else if (G.allowExit && P.car.sp < 40) G.prompt = { label: 'Get out', fn: exitCar }; }
  else {
    for (const g of G.guards) { if (g.state === 'down' || g.state === 'alert' || g.passive) continue; if (dist(P.x, P.y, g.x, g.y) < (fpOn() ? 24 : 40) && Math.abs(angDiff(g.a, Math.atan2(P.y - g.y, P.x - g.x))) > 1.6) { if (P2K.old()) { g._td = g._td || { label: 'Takedown', hold: .9, use: () => takedown(g) }; G.prompt = { label: 'Takedown', item: g._td, hot: true }; } else G.prompt = { label: 'Takedown', fn: () => takedown(g), hot: true }; break; } }
    if (!G.prompt && G.part === 2 && P2.who === 'leo') for (const g of G.guards) { if (!g.talk || g.passive || g.state === 'down' || g.state === 'alert' || dist(P.x, P.y, g.x, g.y) > 54) continue; g._tk = g._tk || { label: 'Talk him round', hold: 1.6, use: () => { g.passive = true; g.state = 'patrol'; g.sus = 0; g.mark = 0; bark('leo', ['You never saw me. Your sister\'s name is still clean.', 'Go and have your tea. I was never here.', 'I forged your father. Walk on.'][g.idx % 3], 3); AU.sfx('ui'); } }; G.prompt = { label: 'Talk him round', item: g._tk }; break; }
    if (!G.prompt) { let best = null, bd = 1e9; for (const it of G.items) { if (it.cond && !it.cond()) continue; const d = dist(P.x, P.y, it.x, it.y); if (d < it.r && d < bd) { bd = d; best = it; } } if (best) G.prompt = { label: best.label, item: best }; }
    if (!G.prompt) { for (const d of G.level.doors) if (dist(P.x, P.y, d.x, d.y) < (fpOn() ? 38 : 50)) { const f2 = G.part === 2 && p2DoorPrompt(d); if (f2) { G.prompt = f2; break; } G.prompt = d.locked ? { label: 'Locked', fn: () => { toast(d.key === 'card' ? 'Locked. The card is on the bridge.' : 'Locked.'); AU.sfx('ui'); } } : { label: d.want ? 'Close door' : 'Open door', fn: () => { d.want = d.want ? 0 : 1; AU.sfx('door'); emitNoise(d.x, d.y, 80); } }; break; } }
    if (!G.prompt) { for (const c of G.cars) if ((c.enter || (G.free && !c.siren && !(c.ai && c.ai.type === 'chase'))) && dist(P.x, P.y, c.x, c.y) < 56) { G.prompt = { label: c.enter ? 'Get in' : 'Take car', fn: () => { if (!c.enter) AU.sfx('door'); enterCar(c); } }; break; } }
  }
  const it = G.prompt && G.prompt.item;
  if (it && it.hold) {
    if (IN.actHeld) { if (!G.hold || G.hold.item !== it) G.hold = { item: it, t: 0 }; G.hold.t += dt; if (G.hold.t >= it.hold) { G.hold = null; Promise.resolve(it.use()).catch(() => { }); } }
    else G.hold = null;
  } else {
    G.hold = null;
    if (G.prompt && IN.act) { if (it) Promise.resolve(it.use()).catch(() => { }); else G.prompt.fn(); }
  }
}

/* ---------- update ---------- */
function update(dt) {
  G.time += dt; if (G.card) G.cardT += dt;
  if (IN.pause) { togglePause(true); return; }
  if ((K.KeyX || K.Backspace) && G.scene) SKIP.on = true;
  if (typeof PD !== 'undefined' && PD.on) { pdStep(dt); checkWaits(); return; }
  const L = G.level;
  if (L && !G.card) {
    for (const d of L.doors) d.open = d.want ? Math.min(1, d.open + dt * 3) : Math.max(0, d.open - dt * 3);
    if (P.mode === 'foot') { playerFoot(dt); AU.engine(false, 0); } else playerCar(dt);
    weaponStep(dt); propStep(dt); p2Step(dt); roamStep(dt); lifeStep(dt);
    if (G.drops) for (const d of G.drops) d.t += dt; if (G.shims && G.shims.length) G.shims = G.shims.filter(q => (q.t += dt) < q.L);
    P.hurtT += dt; if (P.hurtT > 4 && P.hp < 100) P.hp = Math.min(100, P.hp + 14 * dt);
    for (let i = FX.length - 1; i >= 0; i--) { FX[i].l -= dt; if (FX[i].l <= 0) FX.splice(i, 1); }
    if (IN.view && P.mode === 'car') { R3.chase = !R3.chase; toast(R3.chase ? 'Chase camera' : 'Driver\'s seat', 1.5); }
    for (const p of G.npcs) personGoal(p, dt);
    if (!G.scene) for (const g of G.guards) guardStep(g, dt);
    const f = focusObj();
    for (let i = G.cars.length - 1; i >= 0; i--) {
      const c = G.cars[i]; if (c === P.car) continue;
      if (c.parked) { c.vx *= Math.exp(-6 * dt); c.vy *= Math.exp(-6 * dt); if (c.sp > 2) carMove(c, dt); continue; }
      if (!c.ai) { carDrive(c, 0, 0, true, dt); continue; }
      const far = dist(c.x, c.y, f.x, f.y);
      if (c.ai.type === 'traffic') { if (far < 1250) trafficAI(c, dt); }
      else if (c.ai.type === 'race') { if (!G.scene && !G.failed) chaseAI(c, dt, c.ai); else carDrive(c, 0, 0, true, dt); }
      else if (c.ai.type === 'chase') { if (!G.scene && !G.failed) chaseAI(c, dt, f); else carDrive(c, 0, 0, true, dt); }
      else if (c.ai.type === 'leave') { chaseAI(c, dt, c.ai); if (far > 1300 || dist(c.x, c.y, c.ai.x, c.ai.y) < 120) G.cars.splice(i, 1); }
    }
    const near = G.cars.filter(c => Math.abs(c.x - f.x) < 1000 && Math.abs(c.y - f.y) < 1000);
    collideCars(near);
    trafficStep(dt); pursuitStep(dt); postsStep(dt);
    if (G.ch === 1 || G.free) G.guards = G.guards.filter(g => !(g.temp && dist(g.x, g.y, P.x, P.y) > 1600));
    if (G.part !== 2 && !G.brawl && P.mode === 'foot' && !G.scene && !G.failed && IN.throw && G.guards.length) throwCoin();
    for (let i = G.throws.length - 1; i >= 0; i--) { const t = G.throws[i]; t.t += dt / .55; if (t.t >= 1) { G.throws.splice(i, 1); emitNoise(t.x1, t.y1, 290, false); AU.sfx('coin'); puff(t.x1, t.y1, { s: 3, s2: 26, c: '#ffe6a0', a: .8, add: true, L: .4 }); } }
    for (let i = G.pickups.length - 1; i >= 0; i--) { const p = G.pickups[i]; const pd = dist(P.x, P.y, p.x, p.y); if (p.lock) { if (pd > 50) p.lock = false; continue; } if (P.mode === 'foot' && pd < (fpOn() ? 16 : 24)) { G.pickups.splice(i, 1); AU.sfx('pick'); if (p.type === 'gun') pickGun(p); else if (p.type === 'ammo') { P.gun.res += p.n; toast('+' + p.n + ' rounds', 1.6); } else { P.coins++; toast('Coin · press ' + hint('<kbd>Q</kbd>', '<b>Throw</b>') + ' to toss it', 2.5); } } }
    interactStep(dt);
    if (P.car && P.car.hp <= 0 && !G.failed) { for (let i = 0; i < 20; i++) puff(P.car.x, P.car.y, { vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 200, s: 6, s2: 30, c: i % 2 ? '#ff8a3a' : '#333', a: .7, add: i % 2 === 0, L: 1 }); G.fail('wrecked'); }
    camStep(dt);
  }
  ptStep(dt); tapeStep(dt);
  checkWaits();
}
function camStep(dt) {
  const f = focusObj();
  if (!CAM.lock) {
    let tx = f.x, ty = f.y;
    if (P.mode === 'car' && P.car) { tx += P.car.vx * .32; ty += P.car.vy * .32; CAM.tview = clamp(820 + P.car.sp * .8, 820, 1120); }
    else CAM.tview = 620;
    CAM.tx = tx; CAM.ty = ty;
  }
  const k = 1 - Math.exp(-CAM.speed * dt);
  CAM.x = lerp(CAM.x, CAM.tx, k); CAM.y = lerp(CAM.y, CAM.ty, k);
  CAM.view = lerp(CAM.view, CAM.tview, 1 - Math.exp(-2.2 * dt));
  V.S = viewScale(); CAM.D = CAM.view * 1.9;
  CAM.sx = (Math.random() - .5) * CAM.shake; CAM.sy = (Math.random() - .5) * CAM.shake; CAM.shake *= Math.exp(-9 * dt); if (CAM.shake < .1) CAM.shake = 0;
}

/* ---------- rendering ---------- */
let lastRender = performance.now();
function render() {
  const now = performance.now(), rdt = Math.min(.05, (now - lastRender) / 1000); lastRender = now;
  if (G.mode === 'menu' || G.mode === 'credits') { R3.show(false); if (!PDAPP) drawCard('title', now / 1000); return; }
  if (G.card) { R3.show(false); drawCard(G.card, G.cardT); return; }
  if (typeof PD !== 'undefined' && PD.on) { pdRender(); return; }
  const L = G.level;
  if (!L) { R3.show(false); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
  V.S = viewScale(); CAM.D = CAM.view * 1.9;
  // lights feed both the picture and the stealth meter (how visible Leo is), so they are collected for either renderer
  LIGHTS_PREV = LIGHTS; LIGHTS = [];
  L.inView(L.lgrid, viewBounds(420), l => LIGHTS.push(l));
  for (const g of G.guards) guardLight(g);
  const vb = viewBounds(320);
  const visCars = G.cars.filter(c => c.x > vb.x0 && c.x < vb.x1 && c.y > vb.y0 && c.y < vb.y1);
  for (const c of visCars) carLights(c);
  decoView(L, d => { if (d.t === 'fire') addLight(d.x, d.y, 260 + Math.sin(G.time * 13) * 20, '#ff9a40', .95); });
  for (const it of G.items) if (it.mark && (!it.cond || it.cond())) addLight(it.x, it.y, 70, '#ffd36a', .5);
  if (R3.use()) {
    try { R3.frame(rdt); R3.show(true); return; }
    catch (e) { console.error('3D renderer failed, switching to 2.5D', e); R3.fail(e); }
  }
  R3.show(false);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, cv.width, cv.height);

  worldTransform(ctx);
  drawGround(ctx, L);
  skidDraw(ctx, rdt);
  drawDecoLow(ctx, L);
  for (const d of L.doors) drawDoor(ctx, d);
  for (const pr of G.props || []) {
    // seen from above a prop goes over as a widening shape along the way it fell
    const k = pr.fall, w = pr.kind === 'chair' ? 8 : 14; ctx.save(); ctx.translate(pr.x + Math.cos(pr.dir || 0) * k * 12, pr.y + Math.sin(pr.dir || 0) * k * 12); ctx.rotate(pr.a);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-w + 3, -w + 3, w * 2 * (1 + k * .6), w * 2);
    ctx.fillStyle = pr.kind === 'chair' ? '#6b5440' : '#9a6a43'; ctx.fillRect(-w, -w, w * 2 * (1 + k * .6), w * 2); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(-w, -w, w * 2 * (1 + k * .6), w * 2); ctx.restore();
  }
  for (const p of G.pickups) { if (p.type === 'gun') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(G.time); ctx.fillStyle = '#2a2d33'; ctx.fillRect(-9, -2.5, 18, 5); ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 1; ctx.strokeRect(-9, -2.5, 18, 5); ctx.restore(); continue; } ctx.fillStyle = '#d9b24a'; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, TAU); ctx.fill(); }
  if (G.target) { const t = G.time; ctx.strokeStyle = 'rgba(255,200,80,.7)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(G.target.x, G.target.y, G.target.r * (.9 + .1 * Math.sin(t * 3)), 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  const people = [...G.guards.filter(g => g.state === 'down'), ...G.guards.filter(g => g.state !== 'down'), ...G.npcs];
  if (P.mode === 'foot') people.push(P);
  people.sort((a, b) => (a.down ? -1 : 0) - (b.down ? -1 : 0) || a.y - b.y);
  for (const p of people) { p.down = p.state === 'down' ? 1 : 0; if (p.x > vb.x0 && p.x < vb.x1 && p.y > vb.y0 && p.y < vb.y1) drawPerson(ctx, p); }
  for (const c of visCars) drawCar(ctx, c);
  p2Draw2D(ctx); lifeDraw2D(ctx);
  ptDraw(ctx, false);
  drawBuildings(ctx, L);
  drawDecoHigh(ctx, L);
  renderLights(L);
  worldTransform(ctx);
  drawWindows(ctx);
  ctx.globalCompositeOperation = 'lighter';
  drawDecoGlow(ctx, L);
  for (const c of visCars) carGlow(ctx, c);
  ptDraw(ctx, true);
  for (const it of G.items) if (it.mark && (!it.cond || it.cond())) { const s = 1 + .15 * Math.sin(G.time * 4); glow(ctx, it.x, it.y, 18 * s, '#ffd36a', .9); }
  if (G.target) glow(ctx, G.target.x, G.target.y, 26 + 6 * Math.sin(G.time * 3), '#ffb347', .7);
  for (const t of G.throws) { const x = lerp(t.x0, t.x1, t.t), y = lerp(t.y0, t.y1, t.t) - Math.sin(t.t * Math.PI) * 40; glow(ctx, x, y, 8, '#ffe6a0'); }
  for (const f of FX) { const k = f.l / f.L; if (f.t === 'tr') { ctx.strokeStyle = rgba(f.col, k); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1); ctx.stroke(); } else if (f.t === 'mz') glow(ctx, f.x, f.y, 18, '#ffd08a', k); else if (f.t === 'tell') glow(ctx, f.x, f.y, 9, '#fff4c0', 1); }
  ctx.globalCompositeOperation = 'source-over';
  // overlays in world space
  if (P.mode === 'foot') {
    ctx.strokeStyle = P.sneak ? 'rgba(160,140,255,.55)' : 'rgba(63,224,208,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, 17, 0, TAU); ctx.stroke();
    ctx.fillStyle = P.sneak ? 'rgba(160,140,255,.8)' : 'rgba(63,224,208,.8)'; ctx.beginPath(); ctx.moveTo(P.x + Math.cos(P.a) * 24, P.y + Math.sin(P.a) * 24); ctx.lineTo(P.x + Math.cos(P.a + .35) * 18, P.y + Math.sin(P.a + .35) * 18); ctx.lineTo(P.x + Math.cos(P.a - .35) * 18, P.y + Math.sin(P.a - .35) * 18); ctx.fill();
  }
  if (G.hold) { const it = G.hold.item, f = G.hold.t / it.hold; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(P.x, P.y - 32, 11, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#ffd36a'; ctx.beginPath(); ctx.arc(P.x, P.y - 32, 11, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke(); }
  if (!G.scene) for (const g of G.guards) if (g.x > vb.x0 && g.x < vb.x1 && g.y > vb.y0 && g.y < vb.y1) guardOverlay(ctx, g);
  if (G.prompt && G.prompt.hot) { const g = G.guards.find(q => dist(q.x, q.y, P.x, P.y) < 40 && q.state !== 'down'); if (g) { ctx.strokeStyle = 'rgba(255,90,90,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(g.x, g.y, 18, 0, TAU); ctx.stroke(); } }
  // screen space
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  ctx.drawImage(VIG, 0, 0, V.W, V.H);
  if (G.target && !G.scene) {
    const [sx, sy] = toScreen(G.target.x, G.target.y), m = 46;
    if (sx < m || sy < m || sx > V.W - m || sy > V.H - m) {
      const cx = V.W / 2, cy = V.H / 2, a = Math.atan2(sy - cy, sx - cx), r = Math.min((V.W / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (V.H / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
      const ax = cx + Math.cos(a) * r, ay = cy + Math.sin(a) * r;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill(); ctx.restore();
      const f = focusObj(), dm = Math.round(dist(f.x, f.y, G.target.x, G.target.y) / 10);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '600 12px Barlow, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(dm + ' m', ax - Math.cos(a) * 26, ay - Math.sin(a) * 26 + 4);
    }
  }
  if (P.mode === 'foot' && G.guards.some(g => g.state === 'alert')) { ctx.fillStyle = `rgba(255,40,40,${.08 + .05 * Math.sin(G.time * 8)})`; ctx.fillRect(0, 0, V.W, V.H); }
}
function drawDoor(c, d) {
  c.save(); c.translate(d.vert ? d.x : d.x - T / 2, d.vert ? d.y - T / 2 : d.y);
  const ang = d.open * Math.PI / 2 * (d.vert ? -1 : 1);
  c.rotate((d.vert ? Math.PI / 2 : 0) + ang);
  c.fillStyle = d.locked ? '#5a2f2a' : d.col; c.fillRect(0, -3, T, 6); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(T - 8, -1, 4, 2);
  c.restore();
}

/* ---------- HUD ---------- */
const HUDC = {};
function setText(id, v) { if (HUDC[id] !== v) { HUDC[id] = v; $(id).innerHTML = v; } }
function setCls(id, cls, on) { const k = id + '.' + cls; if (HUDC[k] !== on) { HUDC[k] = on; $(id).classList.toggle(cls, on); } }
function hudStep(dt) {
  if (typeof PD !== 'undefined' && PD.on && G.mode === 'play') return pdHud();
  if (PDAPP && !PD.on) return;
  G.debtShown = Math.abs(G.debtShown - G.debt) < 1 ? G.debt : lerp(G.debtShown, G.debt, Math.min(1, dt * 3.5));
  if (G.part === 2) { setText('debtL', P2.who === 'leo' ? 'Leo' : 'Traveller'); setText('debtV', P2.who === 'leo' ? 'Age ' + (G.memory ? 19 : Math.floor(P2.age)) + (P2K.old() && P2.stam < .3 ? ' <small>· winded</small>' : '') : 'Scanner ' + (P2.scanCD > 0 ? Math.ceil(P2.scanCD) + 's' : 'ready')); }
  else if (G.free) { setText('debtL', fmtTod() + ' · Cash'); setText('debtV', fmtAED(ROAM.cash)); }
  else { setText('debtL', 'Owed'); setText('debtV', fmtAED(G.debtShown)); }
  setText('obj', G.obj || '');
  const inPlay = G.mode === 'play' && G.level && !G.card;
  const pr = G.prompt;
  const key = IN.last === 'pad' ? '<kbd>A</kbd>' : IN.touch ? '' : '<kbd>E</kbd>';
  const holding = pr && pr.item && pr.item.hold;
  setText('prompt', pr ? (key + (holding ? (G.hold && pr.item.holdLabel ? pr.item.holdLabel : 'Hold · ' + pr.label) : pr.label)) : '');
  setCls('prompt', 'hide', !pr || !inPlay); setCls('prompt', 'hot', !!(pr && pr.hot));
  setText('bActL', pr ? (holding ? 'Hold' : pr.label.split(' ')[0]) : 'Action');
  setCls('bAct', 'lit', !!pr);
  const foot = P.mode === 'foot', stealth = foot && G.guards.length > 0;
  setCls('eye', 'hide', !stealth || !inPlay);
  if (stealth) { const v = clamp((P.vis - .12) / 1.05, 0, 1); $('eyeF').style.width = (v * 100).toFixed(0) + '%'; setText('eyeT', v < .3 ? 'Hidden' : v < .6 ? 'Dim' : 'Lit'); setCls('eye', 'lit', v >= .6); }
  setCls('coins', 'hide', !stealth || !inPlay || G.part === 2 || !!G.brawl); setCls('eye', 'hide', !stealth || !inPlay || !!G.brawl); setText('coinsV', String(P.coins));
  setCls('sneakChip', 'hide', !stealth || !inPlay || !P.sneak);
  const car = P.car;
  setCls('hp', 'hide', !(car && inPlay && (G.pursuit || car.hp < 100)));
  if (car) { $('hpF').style.width = clamp(car.hp, 0, 100).toFixed(0) + '%'; setCls('hp', 'low', car.hp < 35); }
  setCls('bThrow', 'hide', G.part === 2 ? !(foot && P2.buddy) : !stealth); setText('bThrowL', G.part === 2 ? 'Switch' : 'Throw'); setCls('bSneak', 'hide', !stealth); setCls('bBrake', 'hide', foot); setCls('bSneak', 'on2', P.sneak);
  setCls('bAct', 'hide', !foot && !pr);
  const fpv = inPlay && fpOn(), aiming = fpv && P.mode === 'foot' && !G.scene;
  setCls('xh', 'hide', !aiming); setCls('hpP', 'hide', !inPlay || P.mode !== 'foot');
  $('hpPF').style.width = P.hp.toFixed(0) + '%'; setCls('hpP', 'low', P.hp < 35);
  setCls('ammo', 'hide', !inPlay || !P.gun.has || P.mode !== 'foot');
  setText('ammoV', G.brawl ? 'Fists' : P.wpn === 'knife' ? 'Knife' : P.gun.reload > 0 ? 'Reloading' : P.gun.mag + ' <small>/ ' + P.gun.res + '</small>'); setText('ammoW', G.brawl ? 'Hold block · tap dodge' : P.wpn === 'knife' ? '1 · 2 to switch' : P.gun.harpoon ? 'Harpoon' : gunSpec().name);
  G.hitT = Math.max(0, (G.hitT || 0) - dt); setCls('xh', 'hit', G.hitT > 0); setCls('xh', 'head', G.hitT > 0 && !!G.hitHead);
  const dm = $('dmg'); const op = +dm.style.opacity || 0; if (op > 0) dm.style.opacity = Math.max(P.hp < 30 ? .35 : 0, op - dt * .8).toFixed(3);
  setCls('lockHint', 'hide', !(aiming && !IN.touch && !locked() && !G.paused && !G.failed));
  setCls('bFire', 'hide', !(inPlay && P.mode === 'foot' && P.gun.has)); setCls('bReload', 'hide', !(inPlay && ((P.mode === 'foot' && P.gun.has) || (P.mode === 'car' && G.free)))); setText('bReloadL', P.mode === 'car' ? 'Radio' : 'Reload'); setCls('bView', 'hide', !(inPlay && (P.mode === 'car' || (G.part === 2 && P2.who === 'trav')))); setText('bViewL', P.mode === 'foot' && G.part === 2 ? 'Scan' : 'View'); setCls('bSwap', 'hide', !(inPlay && P.mode === 'foot' && P.gun.has) || !!G.brawl); setText('bFireL', G.brawl ? 'Punch' : P.wpn === 'knife' ? 'Stab' : 'Fire');
  setCls('bWhip', 'hide', !(inPlay && IN.fWhip)); setCls('bBlock', 'hide', !(inPlay && G.brawl)); setCls('bDodge', 'hide', !(inPlay && G.brawl)); if (G.brawl) { setCls('bReload', 'hide', true); setCls('bThrow', 'hide', true); setCls('bSneak', 'hide', true); }
  setCls('lookpad', 'hide', !(fpv && P.mode === 'foot'));
  if (G.scene || G.card || !inPlay) unlockPointer();
  if (inPlay) drawMini();
}
const mctx = $('mini').getContext('2d');
function drawMini() {
  const L = G.level, c = mctx, S = 130, d = 2, f = focusObj();
  if ($('mini').width !== S * d) { $('mini').width = S * d; $('mini').height = S * d; }
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S, S);
  c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, TAU); c.clip();
  c.fillStyle = '#0b0d1a'; c.fillRect(0, 0, S, S);
  const ppt = L.kind === 'city' ? (P.mode === 'car' ? 1.6 : 2.4) : 3.2;
  const wx = x => S / 2 + (x - f.x) / T * ppt, wy = y => S / 2 + (y - f.y) / T * ppt;
  c.imageSmoothingEnabled = false; c.drawImage(L.mini, wx(0), wy(0), L.w * ppt, L.h * ppt); c.imageSmoothingEnabled = true;
  if (G.posts) for (const p of G.posts) if (p.cars.length) { c.fillStyle = 'rgba(80,140,255,.35)'; c.beginPath(); c.arc(wx(p.x), wy(p.y), 230 / T * ppt, 0, TAU); c.fill(); c.fillStyle = '#5a8cff'; c.beginPath(); c.arc(wx(p.x), wy(p.y), 3, 0, TAU); c.fill(); }
  for (const car of G.cars) if (car.ai && (car.ai.type === 'chase')) { c.fillStyle = car.siren && (G.time * 6 | 0) % 2 ? '#5a8cff' : '#ff4d4d'; c.beginPath(); c.arc(wx(car.x), wy(car.y), 3.2, 0, TAU); c.fill(); }
  for (const g of G.guards) { if (g.state === 'down') { c.fillStyle = '#777'; } else if (g.state === 'alert') c.fillStyle = '#ff4d4d'; else if (dist(g.x, g.y, f.x, f.y) < 520) c.fillStyle = g.state === 'patrol' || g.state === 'return' ? '#e0e0e0' : '#ffd23f'; else continue; c.beginPath(); c.arc(wx(g.x), wy(g.y), 2.6, 0, TAU); c.fill(); }
  for (const it of G.items) if (it.mark && (!it.cond || it.cond())) { c.fillStyle = '#ffd36a'; c.fillRect(wx(it.x) - 2, wy(it.y) - 2, 4, 4); }
  if (G.target) { let tx = wx(G.target.x), ty = wy(G.target.y); const dx = tx - S / 2, dy = ty - S / 2, r = Math.hypot(dx, dy); if (r > S / 2 - 8) { tx = S / 2 + dx / r * (S / 2 - 8); ty = S / 2 + dy / r * (S / 2 - 8); } c.fillStyle = '#ffb347'; c.beginPath(); c.arc(tx, ty, 4.5, 0, TAU); c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke(); }
  const a = P.mode === 'car' ? P.car.a : P.a;
  c.save(); c.translate(S / 2, S / 2); c.rotate(a); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -5); c.lineTo(-2, 0); c.lineTo(-5, 5); c.closePath(); c.fill(); c.restore();
  c.restore();
}

/* ---------- menus and overlays ---------- */
function hideOverlays() { for (const id of ['menu', 'pause', 'fail', 'panel', 'credits']) $(id).classList.add('hide'); }
// the web site is Part 1 only (its page has <meta name="pif-site" content="part1">): Part 2 is being rewritten,
// so its menu entry stays hidden there; ?part=2&ch=N still opens it for testing
const P2ON = CHAPTERS2.length > 0 && !document.querySelector('meta[name="pif-site"][content="part1"]');
// the new game in pastdue/ is its own app (<meta name="pif-app" content="pastdue">): the same engine, its own title screen
const PDAPP = typeof PD !== 'undefined' && !!document.querySelector('meta[name="pif-app"][content="pastdue"]');
function showMenu() {
  if (typeof PD !== 'undefined') pdStop();
  abortWaits(); AU.amb({}); if (AU.rad) AU.radio(0); G.run++; G.mode = 'menu'; G.level = null; G.card = null; G.scene = false; hideOverlays(); hideDlg();
  for (const id of ['phone', 'chap', 'skip']) $(id).classList.add('hide');
  document.body.classList.remove('cine', 'carded', 'paused'); document.body.classList.add('menu');
  $('menu').classList.remove('hide'); replayLogo($('menu'));
  if (PDAPP) { pdMenu(); G.part = 'pd'; AU.mood = 1; AU.engine(false, 0); AU.siren(false); return; }
  const cont = SAVE.started && !(SAVE.done && SAVE.ch === LAST_CH && SAVE.cp === 0);
  $('mCont').classList.toggle('hide', !cont);
  $('mContS').textContent = cont ? (SAVE.ch === 0 ? 'Prologue' : 'Chapter ' + SAVE.ch) + ' · ' + CHAPTERS[SAVE.ch].name + (SAVE.cp ? ' · checkpoint' : '') : '';
  // the Part 1 download has no Part 2, and a copy with no manifest can't be installed as an app
  document.querySelectorAll('.p2b').forEach(b => b.classList.toggle('hide', !P2ON));
  document.querySelectorAll('[data-act="install"]').forEach(b => b.classList.toggle('hide', !document.querySelector('link[rel="manifest"]')));
  if (P2ON && $('mPDS')) { const d = PD_SAVE(); $('mPDS').textContent = d.started && !d.done && d.cp ? 'Chapter 1 · checkpoint' : 'Chapter 1'; }
  if (P2ON) $('mP2S').textContent = SAVE2.started && !SAVE2.done && CHAPTERS2[SAVE2.ch] ? 'Chapter ' + (SAVE2.ch + 1) + ' · ' + CHAPTERS2[SAVE2.ch].name : 'New';
  G.part = 1; document.body.classList.remove('p2', 'memory'); G.memory = false;
  AU.mood = 1; AU.engine(false, 0); AU.siren(false);
}
function replayLogo(el) {
  el.classList.remove('play'); void el.offsetWidth; el.classList.add('play');
  if (!PDAPP) setTimeout(() => { if (!el.classList.contains('hide')) { AU.sfx('stamp'); shake(0); } }, 900);
  setTimeout(() => { if (!el.classList.contains('hide') && !IN.touch) focusFirst(); }, 60);
}
// a red PAID stamp thuds over the screen between the menu and a chapter
let stamping = false;
function stampTo(fn) {
  if (stamping) return; stamping = true;
  const el = $('stampT'); el.classList.remove('hide', 'out'); void el.offsetWidth;
  setTimeout(() => AU.sfx(PDAPP ? 'whoosh' : 'stamp'), 220);
  setTimeout(() => { try { fn(); } finally { el.classList.add('out'); setTimeout(() => { el.classList.add('hide'); stamping = false; }, 450); } }, 620);
}
/* keyboard and controller navigation for every menu, with a visible focus */
function navLayer() { for (const id of ['panel', 'pause', 'fail', 'credits', 'menu']) { const el = $(id); if (!el.classList.contains('hide')) return el; } return null; }
function navItems(layer) { return [...layer.querySelectorAll('button:not([disabled]),label.tog,input.rng')].filter(e => e.offsetParent !== null && !e.closest('.hide')); }
function focusFirst() { const l = navLayer(); if (!l) return; const it = navItems(l); if (it.length && !l.contains(document.activeElement)) it[0].focus({ preventScroll: true }); }
function navMove(d) {
  const l = navLayer(); if (!l) return false; const it = navItems(l); if (!it.length) return false;
  let i = it.indexOf(document.activeElement); i = i < 0 ? 0 : (i + d + it.length) % it.length;
  it[i].focus({ preventScroll: true }); if (it[i].closest('.scl')) it[i].scrollIntoView({ block: 'nearest' }); document.body.classList.add('kbnav'); AU.sfx('ui'); return true;
}
function navBack() { if (!$('panel').classList.contains('hide')) { $('panel').classList.add('hide'); focusFirst(); return true; } if (G.paused) { togglePause(false); return true; } return false; }
addEventListener('keydown', e => {
  if (G.mode === 'play' && !G.paused && !G.failed && $('panel').classList.contains('hide')) return;
  if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { if (document.activeElement && document.activeElement.classList.contains('rng')) return; if (navMove(e.code === 'ArrowDown' ? 1 : -1)) e.preventDefault(); }
  else if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.matches('label.tog')) { e.preventDefault(); document.activeElement.click(); }
  else if (e.code === 'Escape' && !$('panel').classList.contains('hide')) { e.preventDefault(); navBack(); }
});
function padMenus() {
  if (G.mode === 'play' && !G.paused && !G.failed && $('panel').classList.contains('hide')) return;
  if (IN.navY) navMove(IN.navY);
  if (IN.padA) { const a = document.activeElement; if (a && navLayer() && navLayer().contains(a)) { AU.sfx('press'); a.click(); } else focusFirst(); }
  if (IN.padB) navBack();
}
function togglePause(on) {
  if (G.mode !== 'play') return;
  G.paused = on ?? !G.paused;
  if (G.paused) unlockPointer();
  $('pause').classList.toggle('hide', !G.paused); document.body.classList.toggle('paused', G.paused);
  if (G.paused && !IN.touch) setTimeout(focusFirst, 30);
  if (G.paused) { AU.engine(false, 0); AU.siren(false); }
}
function showFail(reason) {
  const R = { pdstamped: G.ch === 4 ? ['Stamped', 'Two agents reached Leo while he was frozen. Stay behind the blocks, shoot the slates off the agents who are aiming, and roll when a Stamp is coming.'] : ['Stamped', 'The agent reached Leo. Keep more than a few steps ahead, so his slate never stays on you, and lead him close to Wukong.'], pddown: ['Down', 'Leo’s health ran out. Fight from behind the barricades, keep moving, and pick up the patch kits Vox throws you.'], pdko: ['Knocked out', 'Vance won the fist fight. When his arm goes back, block or dodge, then hit him while he’s open. Mashing light punches gets you caught.'], pdcaught: ['Stamped', 'A Registry agent reached Leo. Keep ahead of them, and in the server room swing Rack 07’s door when they’re close behind.'], caught: ['Caught', 'They had you. Stay out of the light, sneak when they are close, and break line of sight when they run.'], busted: ['Busted', 'The police boxed you in. Keep moving, cut through side streets and get out of their sight.'], wrecked: ['Wrecked', "The car couldn't take any more. Avoid head-on hits and let them crash into walls."], downed: ['Down', 'You took too many hits. Fight from cover, crouch to be a smaller target, and reload behind a wall.'], taken: ['Taken', 'Brine reached you. He walks, he never runs: keep a door with a clean name over it between you.'], drowned: ['Drowned', 'The water got too high. Keep moving and get everyone to the courtyard.'], pdgate: ['Stamped', 'The agents at the moon gate got three hits in. Wait for the raised slate, then hit while it’s open: those hits count double.'], pdheard: ['Heard', 'An agent heard Leo. In the dark, move slowly or crouch near them; running makes noise, and noise brings them over.'], pdseen: ['Seen', 'A Registry agent saw Leo. Stay low in a hiding place while their light passes, and move only when no light is on you. Go where they have already looked.'] }[reason] || ['Failed', ''];
  $('failT').textContent = R[0]; $('failS').textContent = R[1]; $('fail').classList.remove('hide'); AU.mood = 1; if (!IN.touch) setTimeout(focusFirst, 30);
}
function panel(html) { $('panelB').innerHTML = html; $('panel').classList.remove('hide'); if (!IN.touch) setTimeout(focusFirst, 30); }
function settingsHTML() {
  const row = (k, l) => `<label class="tog" tabindex="0"><span>${l}</span><input type="checkbox" data-set="${k}" ${SET[k] ? 'checked' : ''}><i></i></label>`;
  const q = R3.ok ? R3.quality() : null, seg = ['auto', 'low', 'medium', 'high'].map(k => `<button class="seg ${R3.pref === k ? 'on' : ''}" data-gfx="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('');
  const gfx = R3.ok ? `${row('r3d', '3D world')}<div class="tog"><span>Graphics</span><span class="segs">${seg}</span></div><p class="note">Now: ${q.name}, ${Math.round(R3.gov.fps)} fps. Auto lowers the detail when frames slow down and raises it again when there is room.</p>`
    : `<p class="note">3D isn't available on this device${R3.err ? ' (' + String(R3.err.message || R3.err).slice(0, 60) + ')' : ''}, so the game uses the 2.5D view.</p>`;
  return `<h3>Settings</h3><label class="tog"><span>Look speed</span><input class="rng" type="range" min=".4" max="2.2" step=".1" value="${SET.sens}" data-sens></label>${row('invert', 'Invert look')}${row('snd', 'Sound')}${row('mus', 'Music')}${row('shake', 'Screen shake')}${gfx}${row('hq', 'Sharper 2.5D view')}<button class="pbtn ghost" data-act="reset">Reset progress</button><button class="pbtn" data-act="close">Done</button>`;
}
function controlsHTML() {
  return `<h3>Controls</h3><div class="ctl"><div><h4>Keyboard</h4><p><kbd>WASD</kbd> move / drive · <kbd>Shift</kbd> run<br><kbd>C</kbd> sneak · <kbd>E</kbd> act, hold to use<br><kbd>Q</kbd> throw a coin · <kbd>Space</kbd> handbrake<br>Click fire · <kbd>F</kbd> pistol whip (quiet) · <kbd>R</kbd> reload<br><kbd>Enter</kbd> next line · <kbd>X</kbd> skip scene · <kbd>Esc</kbd> pause${P2ON ? '<br>Part 2: <kbd>Tab</kbd> switch Leo and Traveller · <kbd>V</kbd> scan' : ''}</p></div><div><h4>Touch</h4><p>Drag on the left half to move or steer. Push all the way to run.<br><b>Action</b>, <b>Sneak</b>, <b>Throw</b> and <b>Brake</b> on the right. With a gun, <b>Fire</b>, and <b>Whip</b> to hit whoever's in front of you. Tap to read on.</p></div><div><h4>Controller</h4><p>Left stick move · <b>A</b> act · <b>B</b> sneak · <b>X</b> throw<br><b>RT</b> fire · <b>R3</b> whip · <b>RB</b> run · <b>LB</b>/<b>LT</b> brake · <b>Start</b> pause</p></div></div><button class="pbtn" data-act="close">Done</button>`;
}
function part2HTML() {
  let h = `<h3>Part 2 · ${P2TITLE}</h3><p class="p2s">Prime's Bangalore, on the other side of the tear. Forty years of Leo's life, and one night with Traveller.</p>`;
  if (SAVE2.started && !SAVE2.done) h += `<button class="pbtn" data-act="p2cont">Continue · Chapter ${SAVE2.ch + 1}</button>`;
  h += `<button class="pbtn${SAVE2.started && !SAVE2.done ? ' ghost' : ''}" data-act="p2new">${SAVE2.started ? 'Start Part 2 again' : 'Start Part 2'}</button><div class="chl">`;
  CHAPTERS2.forEach((c, i) => { const ok = i <= SAVE2.unlocked; h += `<button class="chb" ${ok ? '' : 'disabled'} data-ch2="${i}"><span>Chapter ${i + 1}</span><b>${ok ? c.name : 'Locked'}</b><small>${ok ? c.place : ''}</small></button>`; });
  return h + '</div><button class="pbtn ghost" data-act="close">Back</button>';
}
function chaptersHTML() {
  let h = '<h3>Chapters</h3><div class="chl">';
  CHAPTERS.forEach((c, i) => { if (c.free) return; const ok = i <= SAVE.unlocked; h += `<button class="chb" ${ok ? '' : 'disabled'} data-ch="${i}"><span>${i ? 'Chapter ' + i : 'Prologue'}</span><b>${ok ? c.name : 'Locked'}</b><small>${ok ? c.place : ''}</small></button>`; });
  return h + '</div><button class="pbtn" data-act="close">Back</button>';
}
// where Paid in Full sits in the seasons on rayanupadhyay.com (no spoilers past what the game itself says)
function storyHTML() {
  return '<h3>The story so far</h3><div class="sty">'
    + '<p>Paid in Full happens in the world of rayanupadhyay.com, where a new season starts every month. You don\'t need to have played them.</p>'
    + '<p><b>Season 2 · High Water.</b> A wave came through the tear over the sea and drowned Bangalore. Leo was in his flat when it hit. A raider captain\'s crew pulled him out of the water and put him to work on their ship\'s pumps, until the Traveller freed him. Frank, his father, had given the Traveller Leo\'s harpoon, for when he wanted it back.</p>'
    + '<p><b>Season 3 · The Syndicate.</b> When the water drained, the Marigold Syndicate owned half the city: they had sold pumps, boats and protection to the rooftop camps, and their marigold stamp went on every shutter. Frank had signed for pumps. The Traveller stayed to fight the Syndicate. Leo went to Dubai to pay.</p>'
    + '<p><b>Rayan\'s character</b>, the blocky figure built from Rayan\'s photo, sat out the flood on a shelf. It has no name. This month it has a corner in Karama.</p>'
    + '</div><button class="pbtn" data-act="close">Back</button>';
}
function installHTML() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/.test(navigator.userAgent);
  const apk = 'https://rayanupadhyay.com/downloads/paid-in-full-1.0.apk';
  let h = '<h3>Install</h3>';
  if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) h += '<p>You are already playing the installed app.</p>';
  else if (ios) h += '<p>On iPhone or iPad:</p><ol class="steps"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (the square with an arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><p>It opens full screen from your home screen and works offline.</p>';
  else {
    if (droid) h += `<p>Get the Android app:</p><a class="pbtn" href="${apk}" download>Download for Android</a><p class="dim">Open the file and allow your browser to install apps if it asks.</p>`;
    if (window.__bip) h += '<p>Or install it straight from this page.</p><button class="pbtn ghost" data-act="bip">Install from the browser</button>';
    else if (!droid) h += '<p>On Windows, Mac or Chromebook, use the install icon in Chrome or Edge\'s address bar. On Android, there is an app: <a href="' + apk + '">download it here</a>.</p>';
  }
  return h + '<button class="pbtn ghost" data-act="close">Close</button>';
}
function showCredits(after) {
  $('credits').classList.toggle('p2c', G.part === 2);
  // Part 1's credits run for a few seconds, then the scene after them (a teaser for the sequel); "After the credits" replays it
  clearTimeout(showCredits.t); if (G.part === 1 && !after) { const r = G.run; showCredits.t = setTimeout(() => { if (G.mode === 'credits' && G.run === r) postCredits(); }, 7000); }
  G.mode = 'credits'; G.level = null; hideOverlays(); document.body.classList.remove('cine', 'carded'); document.body.classList.add('menu');
  $('credits').classList.remove('hide'); replayLogo($('credits')); AU.mood = 1; AU.engine(false, 0); AU.sfx('stamp');
}
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.sens != null) { SET.sens = +e.target.value; store.set('sens', SET.sens); } });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-ch],[data-ch2],[data-set],[data-gfx]'); if (!t) return;
  AU.init(); AU.sfx('ui');
  if (t.dataset.gfx) { R3.setPref(t.dataset.gfx); if (PDAPP) pdMenuAct('settings'); else panel(settingsHTML()); return; }
  if (t.dataset.set) { SET[t.dataset.set] = t.checked; store.set(t.dataset.set, t.checked); AU.apply(); if (t.dataset.set === 'hq') resize(); return; }
  if (t.dataset.ch) { const i = +t.dataset.ch; $('panel').classList.add('hide'); stampTo(() => startChapter(i, 0, 1)); return; }
  if (t.dataset.ch2) { const i = +t.dataset.ch2; $('panel').classList.add('hide'); stampTo(() => startChapter(i, 0, 2)); return; }
  if (PDAPP && pdMenuAct(t.dataset.act)) return;
  switch (t.dataset.act) {
    case 'new': if (SAVE.started && !confirm('Start a new game? Your checkpoint will be replaced.')) return; SAVE = Object.assign(SAVE, { ch: 0, cp: 0, debt: 180000, started: true, v: 2 }); persist(); stampTo(() => startChapter(0, 0, 1)); break;
    case 'cont': stampTo(() => startChapter(SAVE.ch, SAVE.cp, 1)); break;
    case 'free': stampTo(() => startChapter(CHAPTERS.length - 1, 0, 1)); break;
    case 'part2': panel(part2HTML()); break;
    case 'pd': { const d = PD_SAVE(); stampTo(() => startChapter(0, d.started && !d.done ? d.cp || 0 : 0, 'pd')); break; }
    case 'p2cont': $('panel').classList.add('hide'); stampTo(() => startChapter(SAVE2.ch, SAVE2.cp, 2)); break;
    case 'p2new': if (SAVE2.started && !confirm('Start Part 2 again? Your Part 2 checkpoint will be replaced.')) return; SAVE2 = Object.assign(SAVE2, { ch: 0, cp: 0, age: 19, started: true, done: false }); persist(); $('panel').classList.add('hide'); stampTo(() => startChapter(0, 0, 2)); break;
    case 'chapters': clearTimeout(showCredits.t); panel(chaptersHTML()); break;
    case 'scenes': panel(scenesHTML()); break;
    case 'settings': panel(settingsHTML()); break;
    case 'controls': panel(controlsHTML()); break;
    case 'install': panel(installHTML()); break;
    case 'story': panel(storyHTML()); break;
    case 'bip': if (window.__bip) { window.__bip.prompt(); window.__bip = null; } $('panel').classList.add('hide'); break;
    case 'close': $('panel').classList.add('hide'); break;
    case 'reset': if (confirm('Erase all progress?')) { SAVE = { unlocked: 0, ch: 0, cp: 0, debt: 180000, started: false, v: 2 }; SAVE2 = { unlocked: 0, ch: 0, cp: 0, age: 19, started: false }; persist(); $('panel').classList.add('hide'); showMenu(); } break;
    case 'resume': togglePause(false); break;
    case 'restart': togglePause(false); startChapter(G.ch, G.cp); break;
    case 'retry': startChapter(G.ch, G.cp); break;
    case 'quit': togglePause(false); stampTo(showMenu); break;
    case 'menu': clearTimeout(showCredits.t); stampTo(showMenu); break;
    case 'after': clearTimeout(showCredits.t); postCredits(); break;
  }
});
$('skip').addEventListener('click', e => { e.stopPropagation(); SKIP.on = true; });
document.addEventListener('mousedown', e => {
  if (e.button === 0 && G.mode === 'play' && !G.paused && !G.scene && !G.card && fpOn() && !locked() && !IN.touch && !e.target.closest('button,.panel,#phone,#chap,#fail,#pause,#panel')) lockPointer();
});
document.addEventListener('pointerlockchange', () => { if (!locked() && G.mode === 'play' && !G.paused && !G.scene && !G.card && fpOn() && !IN.touch && !G.failed) togglePause(true); });
document.addEventListener('pointerdown', e => {
  AU.init();
  if (e.target.closest('.mbtn,.pbtn,.chb,.seg')) AU.sfx('press');
  document.body.classList.remove('kbnav');
  if ((G.scene || G.card) && !e.target.closest('button,#touch,.panel')) advTap();
});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__bip = e; });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play' && !G.paused) togglePause(true); });

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (dt > .05) dt = .05; if (dt <= 0) return;
  pollInput(dt);
  padMenus();
  if (G.mode === 'play' && !G.paused) update(dt * (G.slow || 1)); // G.slow: slow motion inside a scene
  else if (G.mode === 'play' && G.paused && IN.pause) togglePause(false);
  hudStep(dt);
  render();
}
function boot() {
  resize(); setupTouch();
  if (IN.touch) document.body.classList.add('touch');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
  const q = new URLSearchParams(location.search);
  if (q.has('pd') && typeof PD !== 'undefined') startChapter(clamp(+q.get('ch') || 0, 0, 4), +q.get('cp') || 0, 'pd');
  else if (q.has('ch')) { const p2 = q.get('part') === '2' && CHAPTERS2.length > 0; startChapter(clamp(+q.get('ch') || 0, 0, (p2 ? CHAPTERS2 : CHAPTERS).length - 1), +q.get('cp') || 0, p2 ? 2 : 1); }
  else showMenu();
  requestAnimationFrame(frame);
}
window.PIF = { G, P, P2, SAVE: () => SAVE, SAVE2: () => SAVE2, startChapter, CAM, IN, K, SKIP, R3, FX, giveGun, setGun, GUNS };
boot();
