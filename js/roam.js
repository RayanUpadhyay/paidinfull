'use strict';
/* Paid in Full: free roam. Fist fights (with the ones you're meant to lose), side quests with cash,
   and postcards: small things around Dubai that point back to rayanupadhyay.com. */

/* ---------- people ---------- */
Object.assign(LOOK, {
  sami: { name: 'Sami', skin: '#b07a54', hair: '#141414', top: '#7a2a2a', top2: '#5a1f1f', legs: '#20242c', cap: '#1d1d22', col: '#ffb36a' },
  faisal: { name: 'Faisal', skin: '#b98a62', hair: '#1a1410', top: '#e9e2cf', top2: '#d6cdb6', legs: '#3a3a40', col: '#ff8a7a' },
  hammer: { name: 'Hammer', skin: '#8e5d3d', hair: '#111', top: '#2a2a30', top2: '#1f1f24', legs: '#16181d', bald: true, beard: true, col: '#ff8a7a' },
  accountant: { name: 'The Accountant', skin: '#a8714b', hair: '#3a3a3a', top: '#f2f0ea', top2: '#dcd8cf', legs: '#1d2a3c', vest: '#1d2a3c', col: '#ff5a5a' },
  yusuf: { name: 'Yusuf', skin: '#9c6a46', hair: '#d8d8d8', top: '#e9e2cf', top2: '#d6cdb6', legs: '#e9e2cf', cap: '#f3f0e6', beard: true, col: '#9be15d' },
  ramesh: { name: 'Ramesh', skin: '#a8714b', hair: '#2a2018', top: '#e8d27a', top2: '#c9b25a', legs: '#2c2c34', col: '#ffd36a' },
  tariq: { name: 'Tariq', skin: '#b5835c', hair: '#1a1210', top: '#3d6b4f', top2: '#335a43', legs: '#2d2d38', col: '#7ad7ff' },
  thug: { name: 'Collector', skin: '#a16d47', hair: '#141414', top: '#3a2f2a', top2: '#2e2521', legs: '#1c1c20', col: '#ff5a5a' },
  daoud: { name: 'Daoud', skin: '#9a7050', hair: '#2a2a2a', top: '#5a4a3a', top2: '#4a3d30', legs: '#2a2a2a', beard: true, col: '#ff5a5a' },
  fan: { name: 'Crowd', skin: '#a8714b', hair: '#141414', top: '#4a4f57', top2: '#3a3f47', legs: '#22252c', col: '#aaa' }
});

/* ---------- money and progress (saved apart from the story, as pif-roam) ---------- */
const ROAM = Object.assign({ cash: 0, q: {}, cards: {}, intro: false }, store.get('roam', {}));
function roamSave() { store.set('roam', ROAM); }
function roamCash(n, why) { ROAM.cash += n; roamSave(); AU.sfx('cash'); toast(`<b>+ AED ${n.toLocaleString('en-US')}</b>${why ? ' · ' + why : ''}`, 3.5); }
const qState = id => ROAM.q[id] || 0, qSet = (id, n) => { ROAM.q[id] = n; roamSave(); };
const DONE = -1;

/* ---------- fist fights ----------
   Punch: fire (a jab, a jab, then a hook). Block: hold. Dodge: tap.
   Opponents wind up before they swing: block a normal punch (or block just before it lands to parry it and
   stagger them), and dodge the heavy ones, which come with a red warning. Hitting someone mid wind-up
   knocks them out of it. A fight meant to be lost keeps its opponent standing and ends on his terms. */
const BR = { on: false, foes: [], res: null, ci: 0, ciT: 0, cd: 0, st: 1, winded: 0, dodgeT: 0, dodgeCD: 0, dash: null, blockAt: -9, wasBlock: false, wasFire: false, t: 0, bounds: null, lose: null };
const reach = () => FPK() < 1 ? 21 : 32;
function brawlFoe(look, x, y, o = {}) {
  const f = addNPC(look, x, y, 0); f.r = PR();
  f.br = Object.assign({ hp: 100, max: 100, dmg: 11, heavy: 0, spd: 1, wind: .55, guard: .25, think: 1, state: 'approach', t: 0, cd: 1 + Math.random(), hitT: 0, guardT: 0, chain: 0 }, o);
  f.br.max = f.br.hp; return f;
}
function brawl(foes, o = {}) {
  Object.assign(BR, { on: true, foes, res: null, ci: 0, ciT: 0, cd: 0, st: 1, winded: 0, dodgeT: 0, dodgeCD: 0, dash: null, blockAt: -9, t: 0, bounds: o.bounds || null, lose: o.lose || null, finisher: false });
  BR.prevW = P.wpn; P.wpn = 'fists'; P.hp = 100; P.hurtT = 9; G.brawl = true;
  $('brawl').classList.remove('hide'); AU.mood = 3;
  if (!ROAM.toldFists) { ROAM.toldFists = true; roamSave(); toast(hint('<kbd>Click</kbd> punch · hold <kbd>Right click</kbd> or <kbd>Q</kbd> block · <kbd>Space</kbd> dodge. Dodge the red ones.', '<b>Punch</b>, hold <b>Block</b>, tap <b>Dodge</b>. Dodge the red ones.'), 8); }
  return until(() => BR.res).then(() => { const r = BR.res; brawlEnd(); return r; });
}
function brawlEnd() {
  BR.on = false; G.brawl = false; P.wpn = BR.prevW || 'gun'; $('brawl').classList.add('hide'); AU.mood = 1;
  for (const f of BR.foes) if (f.br) f.br.state = f.br.state === 'down' ? 'down' : 'idle';
}
function brawlHurtPlayer(n, from) {
  P.hp -= n; P.hurtT = 0; AU.sfx('hurt'); haptic(40); shake(6);
  if (from) G.dmgDir = { a: Math.atan2(from.y - P.y, from.x - P.x) - P.a, t: 1 };
  $('dmg').style.opacity = Math.min(.9, .35 + (100 - P.hp) / 110);
  if (P.hp <= 0) { P.hp = 1; BR.res = 'lost'; }
}
function foeTakeHit(f, dmg, heavy) {
  const b = f.br, front = Math.abs(angDiff(f.a, Math.atan2(P.y - f.y, P.x - f.x))) < 1.1;
  if (b.state === 'down') return;
  if (b.state === 'wind') { dmg *= 1.5; b.state = 'stagger'; b.t = .5; toast('<b>Counter.</b>', 1); }
  else if (b.guardT > 0 && front && !heavy) { dmg *= .2; AU.sfx('click'); puff(f.x, f.y, { s: 2, s2: 8, c: '#ddd', a: .4, L: .3 }); }
  else if (Math.random() < b.guard * .5 && front && b.state !== 'stagger') b.guardT = .7;
  b.hp -= dmg; b.hitT = .22; AU.sfx('hitm'); G.hitT = .2; G.hitHead = heavy; shake(heavy ? 3 : 1.6); haptic(heavy ? 25 : 12);
  for (let i = 0; i < 4; i++) puff(f.x, f.y, { vx: (Math.random() - .5) * 50, vy: (Math.random() - .5) * 50, s: 2, s2: 7, c: '#5a1f1f', a: .5, L: .35 });
  if (BR.lose) b.hp = Math.max(b.hp, b.max * .35);
  if (b.hp <= 0) { b.state = 'down'; f.state = 'down'; f.down = 1; f.da = Math.random() * 6; AU.sfx('knock'); shake(5); if (BR.foes.every(q => q.br.state === 'down')) setTimeout(() => { BR.res = 'won'; }, 900); }
}
function brawlStep(dt) {
  if (!BR.on || G.scene || G.failed || G.paused) return;
  BR.t += dt; const L = G.level;
  // the player
  BR.cd -= dt; BR.ciT -= dt; BR.dodgeT -= dt; BR.dodgeCD -= dt; BR.winded -= dt;
  BR.st = Math.min(1, BR.st + dt * (IN.block ? .12 : .4));
  const blocking = IN.block && BR.winded <= 0; if (blocking && !BR.wasBlock) BR.blockAt = BR.t; BR.wasBlock = blocking; P.blocking = blocking;
  const fire = IN.fire && !BR.wasFire; BR.wasFire = IN.fire;
  if (fire && !blocking && BR.cd <= 0 && BR.winded <= 0) {
    if (BR.ciT <= 0) BR.ci = 0;
    const heavy = BR.ci === 2, dmg = heavy ? 16 : 7.5; BR.cd = heavy ? .55 : .3; BR.ciT = .8; P.punch = .22; P.punchSide = BR.ci % 2; BR.ci = (BR.ci + 1) % 3;
    BR.st -= heavy ? .18 : .1; if (BR.st <= 0) { BR.st = 0; BR.winded = 1; toast('Winded. Back off and breathe.', 1.6); }
    AU.sfx('whoosh', .6);
    let best = null, bd = 1e9; for (const f of BR.foes) { if (f.br.state === 'down') continue; const d = dist(P.x, P.y, f.x, f.y), ad = Math.abs(angDiff(P.a, Math.atan2(f.y - P.y, f.x - P.x))); if (d < reach() + 5 && ad < .75 && d < bd) { bd = d; best = f; } }
    if (best) foeTakeHit(best, dmg, heavy);
  }
  P.punch = Math.max(0, (P.punch || 0) - dt);
  if (IN.dodge && BR.dodgeCD <= 0) {
    BR.dodgeT = .38; BR.dodgeCD = .75; AU.sfx('whoosh');
    const mx = IN.mx, my = IN.my, side = Math.abs(mx) > .3 ? Math.sign(mx) : 0, back = side ? 0 : 1;
    const a = P.a + (side ? side * Math.PI / 2 : Math.PI), sp = (FPK() < 1 ? 110 : 260);
    BR.dash = { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: .2 }; void back;
  }
  if (BR.dash) { moveCircle(L, P, BR.dash.vx * dt, BR.dash.vy * dt, P.r || 6); BR.dash.t -= dt; if (BR.dash.t <= 0) BR.dash = null; }
  // a gentle aim assist towards the nearest opponent, so pads and phones can fight too
  const near = BR.foes.filter(f => f.br.state !== 'down').sort((a, b) => dist(P.x, P.y, a.x, a.y) - dist(P.x, P.y, b.x, b.y))[0];
  if (near && (IN.touch || IN.last === 'pad')) { const want = Math.atan2(near.y - P.y, near.x - P.x), d = angDiff(P.a, want); if (Math.abs(d) < .9) P.a += d * Math.min(1, dt * 4); }
  if (BR.bounds) { const B = BR.bounds, d = dist(P.x, P.y, B.x, B.y); if (d > B.r) { P.x = B.x + (P.x - B.x) / d * B.r; P.y = B.y + (P.y - B.y) / d * B.r; } }
  // a fight you're meant to lose ends on his terms
  if (BR.lose && !BR.finisher && (BR.t > BR.lose.after || P.hp < 35)) { BR.finisher = true; const f = BR.foes.find(q => q.br.state !== 'down'); if (f) { f.br.state = 'wind'; f.br.t = 1; f.br.heavyNow = true; f.br.fin = true; } }
  // the opponents
  let warn = '';
  BR.foes.forEach((f, i) => {
    const b = f.br; if (b.state === 'down') return;
    const d = dist(f.x, f.y, P.x, P.y), want = Math.atan2(P.y - f.y, P.x - f.x), R = reach();
    f.a += clamp(angDiff(f.a, want), -9 * dt, 9 * dt); b.t -= dt; b.cd -= dt; b.hitT -= dt; b.guardT -= dt; f.r = PR();
    const spd = 100 * FPK() * b.spd;
    const step = (dx, dy) => { moveCircle(L, f, dx, dy, f.r); f.speed = Math.hypot(dx, dy) / dt; f.phase += f.speed * dt * .09; };
    f.speed = 0;
    if (b.state === 'stagger') { if (b.t <= 0) { b.state = 'idle'; b.cd = .6; } return; }
    if (b.state === 'wind') {
      warn = b.heavyNow ? 'dge' : (warn || 'blk');
      if (b.t <= 0) {
        b.state = 'recover'; b.t = .45; f.punch = .25;
        if (d < R + 4) {
          if (b.fin) { brawlHurtPlayer(999, f); return; }
          const facing = Math.abs(angDiff(P.a, Math.atan2(f.y - P.y, f.x - P.x))) < 1.2;
          if (BR.dodgeT > 0) { AU.sfx('whoosh', .5); }
          else if (b.heavyNow) brawlHurtPlayer(b.dmg * 2.2, f);
          else if (P.blocking && facing) {
            if (BR.t - BR.blockAt < .22) { b.state = 'stagger'; b.t = 1.1; AU.sfx('stamp', .6); shake(2); toast('<b>Parried.</b> Hit him now.', 1.2); }
            else { brawlHurtPlayer(b.dmg * .15, f); BR.st -= .25; AU.sfx('click'); if (BR.st <= 0) { BR.st = 0; BR.winded = 1.2; toast('Guard broken.', 1.4); } }
          } else brawlHurtPlayer(b.dmg, f);
        } else AU.sfx('whoosh', .4);
        b.heavyNow = false; b.chain--; if (b.chain > 0 && !b.fin) { b.state = 'wind'; b.t = b.wind * .7; }
      }
      return;
    }
    if (b.state === 'recover') { if (b.t <= 0) { b.state = 'idle'; b.cd = (.7 + Math.random() * .9) / b.think; } return; }
    // approach and circle
    if (d > R + 2) { const k = Math.min(1, (d - R) / 20); step(Math.cos(want) * spd * dt * k, Math.sin(want) * spd * dt * k); }
    else if (d < R - 6) step(-Math.cos(want) * spd * .5 * dt, -Math.sin(want) * spd * .5 * dt);
    else { const s = (i % 2 ? 1 : -1) * .35; step(Math.cos(want + Math.PI / 2) * spd * s * dt, Math.sin(want + Math.PI / 2) * spd * s * dt); }
    // others wait their turn: only the two nearest swing
    const turn = BR.foes.filter(q => q.br.state !== 'down').sort((a, c) => dist(P.x, P.y, a.x, a.y) - dist(P.x, P.y, c.x, c.y)).indexOf(f) < 2;
    if (b.cd <= 0 && d < R + 8 && turn) { b.state = 'wind'; b.heavyNow = Math.random() < b.heavy; b.t = b.heavyNow ? b.wind * 1.5 : b.wind; b.chain = b.heavyNow ? 1 : 1 + (Math.random() < .35 ? 1 : 0); AU.sfx(b.heavyNow ? 'alert' : 'sus', .5); }
  });
  BR.foes.forEach(f => { f.punch = Math.max(0, (f.punch || 0) - dt); f.wind = f.br.state === 'wind'; f.guardUp = f.br.guardT > 0; });
  // the HUD: the nearest opponent's name and health, and what to do about his next punch
  if (near) { const b = near.br; setText('brawlN', `${near.look.name}<small>${b.title || ''}</small>`); $('brawlF').style.width = (Math.max(0, b.hp) / b.max * 100).toFixed(1) + '%'; }
  const bt = $('brawlT'); bt.className = warn; bt.textContent = warn === 'dge' ? 'DODGE' : warn === 'blk' ? 'BLOCK' : BR.winded > 0 ? 'WINDED' : '';
}

/* ---------- painted scenes ---------- */
Object.assign(CARDS, {
  ring(c, w, h, t) {
    sky(c, w, h, [[0, '#05040c'], [.62, '#1a1022'], [.63, '#2a1c14'], [1, '#120c08']]); stars(c, w, h, 140, t, .6);
    c.fillStyle = '#3a2a1a'; c.beginPath(); c.ellipse(w * .5, h * .8, w * .42, h * .12, 0, 0, TAU); c.fill();
    for (let i = 0; i < 5; i++) { const x = w * (.14 + i * .18), y = h * .66; c.fillStyle = '#0a0a0e'; c.fillRect(x - w * .05, y - h * .04, w * .1, h * .05); const g = c.createRadialGradient(x, y, 0, x + (w * .5 - x) * .5, h * .78, w * .28); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    const fg = c.createRadialGradient(w * .5, h * .7, 0, w * .5, h * .7, h * .3); fg.addColorStop(0, `rgba(255,150,60,${.5 + .1 * Math.sin(t * 9)})`); fg.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = fg; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) sil(c, w * (.06 + i * .068), h * (.96 + hash(i, 3) * .03), h * (.3 + hash(i, 5) * .08), '#06050a', { flip: i > 6 });
    sil(c, w * .42, h * .82, h * .36, '#0c0a0e'); sil(c, w * .58, h * .82, h * .4, '#0c0a0e', { flip: true });
  },
  down(c, w, h, t) {
    c.save(); c.translate(w / 2, h / 2); c.rotate(-.35 + Math.sin(t * .6) * .01); c.translate(-w / 2, -h / 2);
    sky(c, w, h, [[0, '#0a0c14'], [.55, '#1a1622'], [.56, '#2a2a2e'], [1, '#141418']]);
    for (let i = 0; i < 9; i++) { const x = w * (.05 + i * .12), y = h * .4, r = h * (.06 + hash(i, 2) * .05); const g = c.createRadialGradient(x, y, 0, x, y, r * 2.5); g.addColorStop(0, 'rgba(255,200,130,.5)'); g.addColorStop(1, 'rgba(255,200,130,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.fillStyle = 'rgba(120,120,130,.35)'; c.fillRect(0, h * .56, w, 3);
    c.restore();
    c.fillStyle = `rgba(0,0,0,${.35 + .25 * Math.sin(t * 1.3) ** 2})`; c.fillRect(0, 0, w, h);
  }
});

/* ---------- the quests ---------- */
// where things are, worked out from the city once it's built
function roamPlaces(L) {
  const W = (x, y) => walkNear(L, x, y), sand = (x, y) => ({ x: (x + .5) * T, y: (y + .5) * T });
  return {
    sami: W(86, 44), ring: sand(25, 95),
    yusuf: W(66, 34), ledger: W(104, 28),
    ramesh: W(57, 46), fares: [W(20, 30), W(112, 60), W(44, 76)],
    tariq: W(31, 52), meet: W(42, 64), garage: W(60, 72),
    cards: [W(12, 20), W(40, 14), W(68, 30), W(96, 20), W(122, 48), W(52, 64), W(14, 70), W(100, 66)]
  };
}
// postcards: each one points back at something on rayanupadhyay.com
const CARDS_ROAM = [
  ['A Mandarin poster', 'LEARN CHINESE BY ITS 214 RADICALS · mandalink.org. Someone has drawn the radical for "water" in the corner: 水.'],
  ['A farmers\' newsletter', 'AgriBridge: nearby markets, government schemes and credit, for farmers, in their own language.'],
  ['A record shop flyer', 'Pinned to the listening post: AftërLyfe. A handwritten card says 10/10.'],
  ['A laptop left open', 'Someone left their laptop on the table with a tab still open: a bedroom you can walk around in, with a door to a city. rayanupadhyay.com'],
  ['A conference poster', 'A research poster on a noticeboard: the Dependency Preservation Score.'],
  ['A journal on a bench', 'Journal of High School Science, 10(4), 2026: "Emotion-associated representations in the feed forward gates of a language model". Upadhyay and Balasubramanian.'],
  ['A pool timetable', 'A swimming club timetable, laminated. Lane 4 is circled: "early squad".'],
  ['A newspaper from home', 'A Bangalore paper, weeks old. Front page: PEDAL BOATS BACK ON THE CITY LAKE.']
];
// two of them are indoors now: the record shop's listening post and a café laptop (life.js)
const CARD_INDOORS = [2, 3];
function takeCard(i) {
  if (ROAM.cards[i]) return;
  ROAM.cards[i] = true; roamSave(); AU.sfx('pick');
  const [t2, body] = CARDS_ROAM[i]; caption(t2, 'Postcard ' + Object.keys(ROAM.cards).length + ' of ' + CARDS_ROAM.length); toast(body, 7);
  roamCash(250, 'postcard');
  if (Object.keys(ROAM.cards).length === CARDS_ROAM.length) setTimeout(() => roamCash(2000, 'every postcard in Dubai'), 3500);
}
function roamCardsSetup(PL) {
  PL.cards.forEach((p, i) => {
    if (ROAM.cards[i] || CARD_INDOORS.includes(i)) return;
    const it = addItem({ x: p.x, y: p.y, r: 34, label: 'Pick up the postcard', cond: () => !ROAM.cards[i], use: () => takeCard(i) });
    it.glint = true;
  });
}

// each quest: who gives it, where they stand, and the script; a step number is saved so a quest picks up where it was
const QUESTS = {
  ring: { name: 'The ring in the dunes', giver: 'sami', run: questRing },
  ledger: { name: 'The abra ledger', giver: 'yusuf', run: questLedger },
  fares: { name: 'Night fares', giver: 'ramesh', run: questFares },
  debts: { name: 'Old debts', giver: 'tariq', run: questDebts }
};
let PLACES = null;
function roamIdleObj() { const n = Object.values(ROAM.q).filter(v => v === DONE).length; setObj(`Free roam · Dubai${n < 4 ? ' · ❗ marks someone with work' : ''}`); }
function roamGivers() {
  for (const [id, q] of Object.entries(QUESTS)) {
    const p = PLACES[q.giver], who = addNPC(q.giver, p.x, p.y, Math.random() * 6); who.giver = id;
    addItem({ x: p.x, y: p.y, r: 46, mark: true, label: `Talk to ${LOOK[q.giver].name}`, cond: () => !G.quest && !LIFE.enc && !LIFE.inside && qState(id) !== DONE && roamAvailable(id), use: () => roamStart(id) });
  }
}
function roamAvailable(id) {
  // the rematch with the Accountant waits until you've done some other work
  if (id === 'ring' && qState('ring') === 4) return !!ROAM.sparred || Object.entries(ROAM.q).some(([k, v]) => k !== 'ring' && v === DONE);
  return true;
}
async function roamStart(id) {
  if (G.quest) return;
  G.quest = id; ROAM.active = id; roamSave();
  try { await QUESTS[id].run(); }
  // a failed attempt keeps the quest active, so retrying free roam picks it up at its saved step
  finally { if (G.quest === id) { G.quest = null; if (G.failed) return; ROAM.active = null; roamSave(); if (G.mode === 'play') roamIdleObj(); } }
}
function questGuards(at, n, o = {}) {
  const tx = Math.floor(at.x / T), ty = Math.floor(at.y / T), out = [];
  for (let i = 0; i < n; i++) {
    const a = walkNear(G.level, tx + Math.round(Math.cos(i * 2.1) * 3), ty + Math.round(Math.sin(i * 2.1) * 3)), b = walkNear(G.level, tx + Math.round(Math.cos(i * 2.1 + 1.4) * 4), ty + Math.round(Math.sin(i * 2.1 + 1.4) * 4));
    const g = makeGuard({ route: [[a.tx, a.ty], [b.tx, b.ty]], light: true, knife: o.knife && i % 2 === 1 }, 900 + i, o.look || 'thug'); g.quest = true; G.guards.push(g); out.push(g);
  }
  return out;
}
const dropGuards = () => { G.guards = G.guards.filter(g => !g.quest); };
const clearNPCs = list => list.forEach(removeNPC);

// 1. The ring in the dunes: three fights, the third one you lose; the rematch later
async function questRing() {
  const R = PLACES.ring, crowd = [];
  let s = qState('ring');
  if (s === 0) {
    await scene(async () => {
      const sm = G.npcs.find(n => n.giver === 'ring'); faceTo(sm, P); faceTo(P, sm);
      await say('sami', 'You walk like someone who\'s been hit before.');
      await say('leo', 'Once or twice.');
      await say('sami', 'There\'s a ring past the last streetlight. Cash for every man you put down.');
      await say('leo', 'And if he puts me down?');
      await say('sami', 'Then you\'ve learned something for free.');
    });
    s = 1; qSet('ring', 1);
  }
  setObj('Drive out to the ring in the dunes', R);
  await until(() => G.level === LIFE.cityL && (dist(P.x, P.y, R.x, R.y) < 160 && P.mode === 'foot' || (P.car && dist(P.car.x, P.car.y, R.x, R.y) < 200 && P.car.sp < 30)));
  if (P.car) exitCar();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const f = addNPC('fan', R.x + Math.cos(a) * 120, R.y + Math.sin(a) * 120, a + Math.PI); crowd.push(f); }
  const ringB = { x: R.x, y: R.y, r: FPK() < 1 ? 95 : 105 };
  // headlights round the ring: real lights the renderer's nearest-lamp pool picks up
  const lamps = [0, 1, 2, 3].map(i => G.level.light(R.x + Math.cos(i * 1.57 + .4) * 140, R.y + Math.sin(i * 1.57 + .4) * 140, 260, '#fff0d0', .9));
  try {
    if (s <= 3) await card('ring', async () => { caption('The ring', 'Past the last streetlight'); await wait(.6); await say(null, 'A circle of headlights. A fire. Forty people who came to watch someone else get hurt.'); });
    const FIGHTS = [
      ['faisal', { hp: 70, dmg: 9, wind: .65, guard: .15, title: 'First fight · AED 800' }, 800],
      ['hammer', { hp: 120, dmg: 13, heavy: .35, wind: .7, spd: .85, guard: .3, title: 'Second fight · AED 1,500' }, 1500],
      ['accountant', { hp: 150, dmg: 12, heavy: .2, wind: .45, spd: 1.15, guard: .5, think: 1.4, title: s >= 4 ? 'The rematch · AED 5,000' : 'The champion' }, 5000]
    ];
    for (let k = s >= 4 ? 2 : Math.max(0, s - 1); k < 3; k++) {
      const [look, o, pay] = FIGHTS[k], rematch = k === 2 && s >= 4;
      placePlayer(R.x - 50, R.y, 0);
      const foe = brawlFoe(look, R.x + 50, R.y, o); foe.a = Math.PI;
      if (k === 2) await scene(async () => {
        await camTo(foe.x, foe.y, 260, .6);
        if (!rematch) { await say('sami', 'That\'s the Accountant. He doesn\'t lose.'); await say('leo', 'Everyone loses.'); await say('sami', 'Not to people he\'s already added up.'); }
        else { await say('accountant', 'You came back.'); await say('leo', 'I\'ve been doing sums.'); }
      });
      setObj(o.title);
      const res = await brawl([foe], { bounds: ringB, lose: k === 2 && !rematch ? { after: 30 } : null });
      if (res === 'won') {
        removeNPC(foe); roamCash(pay, LOOK[look].name + ' is down');
        if (k < 2) { qSet('ring', k + 2); s = k + 2; continue; }
        qSet('ring', DONE);
        await scene(async () => { await say('sami', 'Nobody\'s done that.'); await say('leo', 'Somebody had to be first.'); await say('accountant', 'Next year.'); });
        return;
      }
      removeNPC(foe);
      if (k === 2 && !rematch) {
        // the loss is the point: he reads you, and you wake up in the sand
        await card('down', async () => { caption('Later', 'The fire is out'); await wait(.8); await say('sami', 'He was counting your punches before you threw them.'); await say('leo', 'I noticed.'); await say('sami', 'Go and do something else for a while. Come back when you\'re a different sum.'); });
        P.hp = 100; qSet('ring', 4); toast('The Accountant will give you a rematch once you\'ve done some other work, or sparred at the boxing club.', 6);
        return;
      }
      await card('down', async () => { caption('Down', 'The crowd goes back to its drinks'); await wait(.6); await say('sami', 'Get up. Talk to me when you want another go.'); });
      P.hp = 100; return;
    }
  } finally { clearNPCs(crowd); for (const l of lamps) { const i = G.level.lights.indexOf(l); if (i >= 0) G.level.lights.splice(i, 1); for (const a of G.level.lgrid.values()) { const j = a.indexOf(l); if (j >= 0) a.splice(j, 1); } } }
}

// 2. The abra ledger: a boatman's book of who owes him, taken by collectors to a yard in Deira
async function questLedger() {
  let s = qState('ledger');
  if (s === 0) {
    await scene(async () => {
      const y = G.npcs.find(n => n.giver === 'ledger'); faceTo(y, P); faceTo(P, y);
      await say('yusuf', 'Forty years on this creek. Everyone who ever owed me is in that book.');
      await say('leo', 'And someone took it.');
      await say('yusuf', 'Kesar\'s men. They want to know who owes me, so they can owe them instead.');
      await say('leo', 'Where is it?');
      await say('yusuf', 'A yard behind the gold market. They sit on it like eggs.');
    });
    qSet('ledger', 1); s = 1;
  }
  const at = PLACES.ledger;
  if (s === 1) {
    setObj('Get the ledger back from the yard in Deira', at);
    const gs = questGuards(at, 4, { knife: true });
    const book = addItem({ x: at.x, y: at.y, r: 40, mark: true, hold: 1.2, label: 'Take the ledger', cond: () => !G.flags.ledger, use: () => { G.flags.ledger = true; AU.sfx('pick'); } });
    try { await until(() => G.flags.ledger); }
    finally { G.items = G.items.filter(i => i !== book); }
    qSet('ledger', 2); s = 2; void gs;
    toast('You have the ledger. Get it back to Yusuf.', 3);
  }
  setObj('Take the ledger back to Yusuf at the creek', PLACES.yusuf);
  await until(() => nearC(PLACES.yusuf, 60));
  dropGuards();
  await scene(async () => { await say('yusuf', 'It\'s wet.'); await say('leo', 'It\'s all there.'); await say('yusuf', 'Then so am I. For a few more years.'); });
  roamCash(1200, 'the abra ledger'); qSet('ledger', DONE);
}

// 3. Night fares: finish a sick driver's shift, three fares against the clock
async function questFares() {
  if (qState('fares') === 0) {
    await scene(async () => {
      const r = G.npcs.find(n => n.giver === 'fares'); faceTo(r, P); faceTo(P, r);
      await say('ramesh', 'Can you drive?');
      await say('leo', 'Better than I walk.');
      await say('ramesh', 'Three fares left on my shift and I can\'t see straight. Keep the tips.');
    });
    qSet('fares', 1);
  }
  const p0 = PLACES.ramesh, taxi = addCar('taxi', p0.x + 40, p0.y, 0, { parked: true, enter: true });
  let tips = 0;
  try {
    setObj('Get in Ramesh\'s taxi', taxi);
    await until(() => P.car === taxi);
    for (let i = 0; i < 3; i++) {
      const to = PLACES.fares[i], limit = Math.round(dist(taxi.x, taxi.y, to.x, to.y) / 190 + 14), t0 = G.time;
      toast(`Fare ${i + 1} of 3 · ${limit} seconds`, 3);
      await until(() => { const left = Math.ceil(limit - (G.time - t0)); G.obj = `Fare ${i + 1} of 3 · ${left > 0 ? left + ' s' : 'late'}`; G.target = { x: to.x, y: to.y, r: 70 }; return P.car === taxi && dist(taxi.x, taxi.y, to.x, to.y) < 80 && taxi.sp < 60; });
      const left = limit - (G.time - t0), tip = left > 0 ? Math.round(left * 15 / 10) * 10 : 0; tips += tip; AU.sfx('cash');
      toast(left > 0 ? `On time. Tip: <b>AED ${tip}</b>` : 'Late. No tip.', 2.5);
      if (taxi.hp < 40) toast('The fare looked at the dents and said nothing.', 3);
    }
    roamCash(900 + tips, 'Ramesh\'s shift'); qSet('fares', DONE);
    setObj('');
    await phone('ramesh', [['them', 'The car came back in one piece?'], ['me', 'Mostly.'], ['them', 'Mostly is a good night.']]);
  } finally { if (P.car !== taxi) G.cars = G.cars.filter(c => c !== taxi); }
}

// 4. Old debts: carry an envelope, get jumped (a fight you lose), then go and get it back
async function questDebts() {
  let s = qState('debts');
  if (s === 0) {
    await scene(async () => {
      const t = G.npcs.find(n => n.giver === 'debts'); faceTo(t, P); faceTo(P, t);
      await say('tariq', 'I need someone to carry this to a man by the old cinema. Three thousand.');
      await say('leo', 'Why not carry it yourself?');
      await say('tariq', 'Because he knows my face. He doesn\'t know yours.');
    });
    qSet('debts', 1); s = 1;
  }
  if (s === 1) {
    setObj('Take the envelope to the man by the old cinema', PLACES.meet);
    await until(() => nearC(PLACES.meet, 70) && P.mode === 'foot');
    const m = PLACES.meet, foes = [0, 1, 2].map(i => brawlFoe('thug', m.x + Math.cos(i * 2.1) * 60, m.y + Math.sin(i * 2.1) * 60, { hp: 80, dmg: 10, wind: .6, guard: .2, title: 'Three of them' }));
    await scene(async () => { await say('thug', 'Envelope.'); await say('leo', 'It\'s not for you.'); await say('thug', 'Everything is for us.'); });
    await brawl(foes, { lose: { after: 22 } });
    clearNPCs(foes);
    await card('down', async () => { caption('Later', 'The pavement'); await wait(.8); await say(null, 'Leo came round on the pavement. The envelope was gone, and so was the man by the cinema.'); });
    P.hp = 100;
    await phone('tariq', [['them', 'They took it?'], ['me', 'Three of them.'], ['them', 'They do it to everyone the first time. It\'s how they say hello.'], ['them', 'They keep a garage south of here.']]);
    qSet('debts', 2); s = 2;
  }
  if (s === 2) {
    const door = LIFE.doors.find(d => d.id === 'garage');
    setObj('Find the collectors\' garage. The shutter is up.', door || PLACES.garage);
    await until(() => G.level.name === 'The collectors\' garage');
    const m = G.level.marks.daoud, boss = brawlFoe('daoud', m.x, m.y, { hp: 130, dmg: 14, heavy: .3, wind: .6, guard: .35, title: 'He keeps the envelopes' });
    await scene(async () => { await camTo(boss.x, boss.y, 200, .5); await say('daoud', 'You came back for three thousand?'); await say('leo', 'I came back because you knew I would.'); });
    const res = await brawl([boss], { bounds: { x: m.x, y: m.y + 30, r: 90 } });
    removeNPC(boss);
    if (res !== 'won') { P.hp = 100; toast('Daoud is still standing. Talk to Tariq when you want to try again.', 4); return; }
    qSet('debts', 3); s = 3;
    toast('The envelope, and a few others. You leave the others.', 4);
  }
  setObj('Take the envelope back to Tariq', PLACES.tariq);
  await until(() => nearC(PLACES.tariq, 60));
  await scene(async () => { await say('tariq', 'You went back.'); await say('leo', 'I don\'t like being said hello to.'); await say('tariq', 'Keep five hundred. Don\'t tell me which.'); });
  roamCash(1500, 'old debts'); qSet('debts', DONE);
}

/* ---------- free roam itself ---------- */
async function roamRun() {
  const L = G.level; PLACES = roamPlaces(L); G.quest = null;
  roamGivers(); roamCardsSetup(PLACES);
  roamIdleObj();
  if (!ROAM.intro) { ROAM.intro = true; roamSave(); setTimeout(() => G.free && toast('Eight postcards are hidden around Dubai. They glint when you\'re close.', 6), 9000); }
  if (ROAM.active && QUESTS[ROAM.active] && qState(ROAM.active) !== DONE) roamStart(ROAM.active).catch(() => { });
}
// a glint over postcards you're near, so they can be found without a marker
function roamStep(dt) {
  brawlStep(dt);
  if (!G.free || !G.level) return;
  G.glintT = (G.glintT || 0) - dt; if (G.glintT > 0) return; G.glintT = .35;
  for (const it of G.items) if (it.glint && (!it.cond || it.cond()) && dist(P.x, P.y, it.x, it.y) < 420) puff(it.x + (Math.random() - .5) * 6, it.y + (Math.random() - .5) * 6, { s: 2, s2: 9, c: '#fff4c0', a: .9, add: true, L: .5, vy: -6 });
}
