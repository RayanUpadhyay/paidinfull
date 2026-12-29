'use strict';
/* Paid in Full: the cutscene director and the scene replays.
   Shots: in a scene the 3D camera is placed by a shot (a wide establishing view, a close-up, over the shoulder,
   a two-shot, a tracking shot, a low angle) and cuts between them. say() calls the director, which cuts to the
   speaker, reverses over the listener's shoulder when the speaker changes, and widens out every few lines.
   camTo() is a wide shot and walkTo() cuts on movement to a tracking shot. With reduced motion the camera never
   moves inside a shot; it only cuts.
   Replays: every scene you see is recorded (the camera, the people and cars round it, and what was said) into
   IndexedDB, and the title screen's Scenes list plays it back in the place it happened. */

const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const SHOT = { k: 'wide', a: null, b: null, t: 0, n: 0, spk: null, prev: null, lines: 0, side: 1, sm: null };

function shot(k, a, b) { if (SHOT.k === k && SHOT.a === a && SHOT.b === b) return; SHOT.k = k; SHOT.a = a; SHOT.b = b; SHOT.t = 0; SHOT.n++; SHOT.sm = null; SHOT.flip = SHOT.narrow = false; SHOT.side = -SHOT.side; }
// a shot from a fixed point (x, z on the map, y up), looking at someone: for the cameras set above a room's walls
function shotAt(a, x, z, y, fov = 40, at = null) { CAM.lock = true; SHOT.fix = [x, y, z, fov, at]; SHOT.k = ''; shot('fix', a); }
function cineReset() { SHOT.force = null; SHOT.hold = false; SHOT.lock = false; SHOT.fix = null; SHOT.k = 'wide'; SHOT.a = SHOT.b = SHOT.spk = SHOT.prev = null; SHOT.lines = 0; SHOT.t = 0; }
// who's who: a LOOK key ('leo', 'kesar') to the person standing in the scene
function cineActor(key) {
  if (!key || !G.level) return null;
  if (P.mode === 'foot' && (P.key === key || P.look === LOOK[key])) return P;
  for (const p of G.npcs) if (p.key === key || p.look === LOOK[key]) return p;
  for (const p of G.guards) if (p.key === key || p.look === LOOK[key]) return p;
  return null;
}
// called by say(): pick the shot for this line
function cineLine(who) {
  if (!G.scene || G.card || !CAM.lock) return;
  const a = cineActor(who);
  if (!a) { if (!who && !SHOT.hold) shot('wide'); return; }   // SHOT.hold: narration keeps the scene's own shot
  // a scene can pin a speaker to one angle: looking up at one man, down on the other
  if (SHOT.lock) return;   // a storyboarded scene sets every shot itself
  const fk = SHOT.force && SHOT.force[who];
  if (fk) { const o = cineActor(fk[1]); shot(fk[0], a, o && o !== a ? o : null); if (a !== SHOT.spk) SHOT.prev = SHOT.spk; SHOT.spk = a; SHOT.lines++; return; }
  let b = SHOT.prev && SHOT.prev !== a && dist(a.x, a.y, SHOT.prev.x, SHOT.prev.y) < 260 ? SHOT.prev : null;
  if (!b) { let bd = 200; for (const q of [P, ...G.npcs, ...G.guards]) { if (q === a || q.state === 'down' || (q === P && P.mode !== 'foot')) continue; const d = dist(a.x, a.y, q.x, q.y); if (d < bd) { bd = d; b = q; } } }
  SHOT.lines++;
  if (b && dist(a.x, a.y, b.x, b.y) > 56) b = null; // too far apart to share a frame: close-ups only
  if (SHOT.lines % 7 === 0 && b) shot('two', a, b);
  else if (a !== SHOT.spk && b) shot('ots', a, b);
  else if (a === SHOT.spk) shot(SHOT.k === 'close' && b ? 'ots' : 'close', a, b);
  else shot('close', a, b);
  if (a !== SHOT.spk) SHOT.prev = SHOT.spk; SHOT.spk = a;
}
function cineWalk(p, x, y) { if (SHOT.lock || !G.scene || G.card || !CAM.lock || dist(p.x, p.y, x, y) < 60) return; if (RM) { shot('wide'); CAM.x = CAM.tx = x; CAM.y = CAM.ty = y; } else shot('track', p); }

// the camera for the current shot; returns false to let the renderer use its wide orbit
function cineCam(cam, dt) {
  const k = SHOT.k, a = SHOT.a, b = SHOT.b; SHOT.t += dt;
  if (k === 'wide' || !a || (a !== P && ![...G.npcs, ...G.guards].includes(a)) || (b && b !== P && ![...G.npcs, ...G.guards].includes(b))) { SHOT.k = 'wide'; return false; }
  const hs = (p) => (p.look && p.look.scale || 1) * M8 * 1.72, fa = b ? Math.atan2(b.y - a.y, b.x - a.x) : a.a, fx = Math.cos(fa), fy = Math.sin(fa), rx = -fy, ry = fx, s = SHOT.narrow ? 0 : SHOT.side;
  const drift = RM ? 0 : Math.min(1, SHOT.t / 6), H = hs(a);
  let px, py, pz, lx, ly, lz, fov;
  if (k === 'close') { const d = 30 - drift * 6; px = a.x + fx * d + rx * s * 9; pz = a.y + fy * d + ry * s * 9; py = H - .2; lx = a.x; ly = H - 3.2; lz = a.y; fov = 38; }
  else if (k === 'high') { const d = 26 - drift * 3; px = a.x + fx * d + rx * s * 5; pz = a.y + fy * d + ry * s * 5; py = H + 17; lx = a.x; ly = H - 5; lz = a.y; fov = 44; }
  else if (k === 'low') { const sit = a.sit ? 1 : 0, dab = b ? dist(a.x, a.y, b.x, b.y) : 1e9, d = Math.min(sit ? 31 : 36, dab * .62); px = a.x + fx * d + rx * s * 5; pz = a.y + fy * d + ry * s * 5; /* never past the one he's talking to */ py = sit ? 6 : 3; lx = a.x; ly = H - sit * 3.4; lz = a.y; fov = 46; }
  else if (k === 'ots' && b) {
    const dx = a.x - b.x, dy = a.y - b.y, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, sx = -uy * s, sy = ux * s, d = 22 + drift * 2;
    px = b.x - ux * d + sx * 10; pz = b.y - uy * d + sy * 10; py = hs(b) + 2.2; lx = a.x - sx * 2; ly = H - 3.6; lz = a.y - sy * 2; fov = 38;
  } else if (k === 'two' && b) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, dl = Math.hypot(dx, dy) || 1, nx = -dy / dl * s, ny = dx / dl * s, d = Math.max(64, dl * 1.5) + drift * 8;
    px = mx + nx * d; pz = my + ny * d; py = H + 3; lx = mx; ly = H - 5; lz = my; fov = 42;
  } else if (k === 'fix' && SHOT.fix) { const at = SHOT.fix[4]; [px, py, pz, fov] = SHOT.fix; lx = at ? at[0] : a.x; ly = at ? at[1] : H - 3; lz = at ? at[2] : a.y;
  } else if (k === 'track') {
    const sp = a.speed || 0, mv = Math.hypot(a.vx || 0, a.vy || 0) > 4 || (a.goal != null), ox = a.x + rx * s * 72 - fx * 18, oz = a.y + ry * s * 72 - fy * 18;
    if (!SHOT.sm) SHOT.sm = [ox, oz]; const kk = 1 - Math.exp(-dt * 3); SHOT.sm[0] = lerp(SHOT.sm[0], ox, kk); SHOT.sm[1] = lerp(SHOT.sm[1], oz, kk);
    px = SHOT.sm[0]; pz = SHOT.sm[1]; py = 20; lx = a.x + fx * (mv || sp ? 14 : 0); ly = H - 3; lz = a.y + fy * (mv || sp ? 14 : 0); fov = 44;
  } else { SHOT.k = 'wide'; return false; }
  // never inside a building: pull the camera towards the subject until it's in the open
  const L = G.level, inB = (x, z) => L && L.tileAt && (L.tileAt(x, z) === TL.BLD || (L.solidAt && L.solidAt(x, z)));
  if (k !== 'fix' && SHOT.t < .25 && !SHOT.flip && inB(px, pz)) { SHOT.flip = true; SHOT.side = -SHOT.side; return cineCam(cam, 0); }
  if (k !== 'fix' && SHOT.t < .25 && SHOT.flip && !SHOT.narrow && inB(px, pz)) { if (k === 'two') { SHOT.k = 'ots'; SHOT.flip = false; return cineCam(cam, 0); } SHOT.narrow = true; return cineCam(cam, 0); }
  // keep a clear line to the subject: walk out from what we're looking at towards the planned spot, and stop before the first wall
  if (k !== 'fix' && L && L.tileAt) { const dx = px - lx, dz = pz - lz, n = Math.max(2, Math.ceil(Math.hypot(dx, dz) / 2)); let k = 1, open = !inB(lx, lz); for (let i = 1; i <= n; i++) { if (inB(lx + dx * i / n, lz + dz * i / n)) { if (!open) continue; k = Math.max(.12, (i - 1.5) / n); break; } open = true; } /* someone sitting at a desk starts inside it: only a wall after open floor counts */ if (k < .6 && SHOT.t < .25 && !SHOT.flip) { SHOT.flip = true; SHOT.side = -SHOT.side; return cineCam(cam, 0); } px = lx + dx * k; pz = lz + dz * k; }
  // a palm or a post between the camera and the face: take the shot from the other side (once, as it starts)
  if (k !== 'fix' && SHOT.t < .25 && !SHOT.flip && L && cineBlocked(L, px, pz, lx, lz)) { SHOT.flip = true; SHOT.side = -SHOT.side; return cineCam(cam, 0); }
  cam.fov = fov; cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz);
  return true;
}
function cineBlocked(L, x0, z0, x1, z1) {
  if (!L.dgrid) return false;
  const c0 = Math.floor(Math.min(x0, x1) / 640), c1 = Math.floor(Math.max(x0, x1) / 640), r0 = Math.floor(Math.min(z0, z1) / 640), r1 = Math.floor(Math.max(z0, z1) / 640);
  const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
  for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) for (const d of L.dgrid.get(c + ',' + r) || []) {
    if (d.t !== 'palm' && d.t !== 'tree' && d.t !== 'lamp' && d.t !== 'board') continue;
    const u = Math.max(.08, Math.min(.92, ((d.x - x0) * dx + (d.y - z0) * dz) / l2));
    if (Math.hypot(x0 + dx * u - d.x, z0 + dz * u - d.y) < (d.t === 'tree' ? 12 : 6)) return true;
  }
  return false;
}
// a beat of silence before something lands: the box goes, the camera holds
async function beat(s = 1.2) { hideDlg(); tapeEv('hide'); await wait(s); }

/* ---------- recording and replay ---------- */
const TAPE = { rec: null, play: null, k: 0, db: null, ft: 0, seen: (() => { try { return JSON.parse(localStorage.getItem('pif-scenes') || '[]').filter(x => x.part !== 2 && !(x.part === 1 && x.ch === 8 && x.c8 !== 2)); } catch (e) { return []; } })() };   // Part 2's old scenes went with it, and so did the old Chapter 8's (the new one's are marked c8: 2)
function tapeDB() {
  if (TAPE.db) return TAPE.db;
  return TAPE.db = new Promise((res, rej) => { try { const r = indexedDB.open('pif-scenes', 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
}
async function tapePut(id, v) { try { v = JSON.parse(JSON.stringify(v)); const db = await tapeDB(); await new Promise((res, rej) => { const tx = db.transaction('t', 'readwrite'); tx.objectStore('t').put(v, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); return true; } catch (e) { console.warn('scene not saved', e); return false; } }
async function tapeGet(id) { try { const db = await tapeDB(); return await new Promise((res, rej) => { const r = db.transaction('t').objectStore('t').get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); } catch (e) { return null; } }
const LOOKKEY = new Map(); function lookKey(p) { if (typeof p.key === 'string' && LOOK[p.key]) return p.key; if (LOOKKEY.has(p.look)) return LOOKKEY.get(p.look); for (const k in LOOK) if (LOOK[k] === p.look) { LOOKKEY.set(p.look, k); return k; } return 'n'; }
function chName() { const c = CHAPTERS && CHAPTERS[G.ch]; return c ? c.name : 'Scene'; }

function tapeStart(kind) {
  if (TAPE.play || TAPE.rec || G.free || G.post) return;
  const L = G.level, k = TAPE.k++;
  TAPE.rec = { id: `${G.part || 1}:${G.ch}:${G.cp}:${k}`, title: '', ch: G.ch, part: G.part || 1, name: chName(), t0: G.time, f: [], ev: [],
    lvl: L && L.src ? { src: L.src, name: L.name, kind: L.kind, ambient: L.ambient, amb: L.amb } : null };
  if (kind) tapeEv('card', kind);
  if (AU.TH.want) tapeEv('theme', AU.TH.want === 'beat' ? 2 : 1);   // a scene that starts with the theme already playing replays with it
  tapeEv('bed', AU.cue != null ? AU.cue : AU.bedFor(AU.mood) || '');   // and with the music it had (older tapes: the explore bed)
}
function tapeEv(...e) { const r = TAPE.rec; if (r) r.ev.push([+(G.time - r.t0).toFixed(2), ...e]); if (r && e[0] === 'cap' && !r.title) r.title = e[1] + (e[2] ? ' · ' + e[2] : ''); if (r && e[0] === 'say' && !r.first) r.first = e[2]; }
function tapeFrame(cam) {
  const r = TAPE.rec; if (!r || G.card) return;
  const t = G.time - r.t0; if (r.f.length && t - r.f[r.f.length - 1][0] < 1 / 12) return;
  const q = cam.quaternion, p = cam.position, cx = p.x, cz = p.z, R = v => Math.round(v * 10) / 10;
  const ppl = [], cars = [];
  const near = o => Math.abs(o.x - cx) < 1100 && Math.abs(o.y - cz) < 1100;
  for (const o of [...G.npcs, ...G.guards, ...(P.mode === 'foot' ? [P] : [])]) if (near(o) && !o.hidden) ppl.push([lookKey(o), R(o.x), R(o.y), R(o.a), R(o.phase || 0), R(o.speed || 0), o.state === 'down' ? R(o.da || 0) : null, o.carry ? 1 : 0, o.aim ? 1 : 0]);
  for (const c of G.cars) if (near(c)) cars.push([c.kind, c.col, R(c.x), R(c.y), R(c.a), c.siren ? 1 : 0, c.brakeT > 0 ? 1 : 0]);
  r.f.push([R(t), R(p.x), R(p.y), R(p.z), +q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4), R(cam.fov), ppl, cars]);
}
function tapeEnd() {
  const r = TAPE.rec; TAPE.rec = null; if (!r) return;
  r.dur = +(G.time - r.t0).toFixed(2); if (r.dur < 1.5 || (!r.f.length && !r.ev.some(e => e[1] === 'card'))) return;
  if (!r.title) r.title = r.first ? '“' + (r.first.length > 46 ? r.first.slice(0, 44) + '…' : r.first) + '”' : 'Scene';
  r.cut = !!SKIP.on;
  (r.cut ? tapeGet(r.id) : Promise.resolve(null)).then(o => o && !o.cut ? false : tapePut(r.id, r)).then(ok => { if (!ok) return; const s = TAPE.seen.filter(x => x.id !== r.id); s.push({ id: r.id, title: r.title, name: r.name, part: r.part, ch: r.ch, dur: r.dur, c8: r.ch === 8 ? 2 : undefined }); s.sort((a, b) => a.part - b.part || a.ch - b.ch || (a.id > b.id ? 1 : -1)); TAPE.seen = s; try { localStorage.setItem('pif-scenes', JSON.stringify(s)); } catch (e) { /* the list stays in memory */ } });
}

// the Scenes list on the title screen
function scenesHTML() {
  let h = '<h3>Scenes</h3>';
  if (!TAPE.seen.length) return h + '<p>Scenes you have watched can be played again here.</p><button class="pbtn" data-act="close">Back</button>';
  h += '<div class="chl scl">'; let last = '';
  for (const s of TAPE.seen) { if (s.name !== last) { h += `<div class="sch">${s.name}</div>`; last = s.name; } h += `<button class="chb" data-scene="${s.id}"><b>${s.title.replace(/</g, '&lt;')}</b><small>${Math.round(s.dur)} s</small></button>`; }
  return h + '</div><button class="pbtn" data-act="close">Back</button>';
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-scene]'); if (b) { $('panel').classList.add('hide'); tapePlay(b.dataset.scene); } });

async function tapePlay(id) {
  const r = await tapeGet(id); if (!r) { toast('That scene could not be loaded.'); return; }
  const builders = {}; for (const n of ['buildCity', 'buildMarina', 'buildSouk', 'buildWharf', 'buildPort', 'buildRed', 'buildBlockIn', 'buildRegistry', 'buildPump']) if (typeof window[n] === 'function') builders[n] = window[n];
  abortWaits(); G.run++; hideOverlays(); document.body.classList.remove('menu'); $('menu').classList.add('hide');
  G.mode = 'play'; G.paused = false; G.failed = false; G.free = false; G.part = r.part; G.ch = r.ch;
  if (r.lvl && builders[r.lvl.src[0]]) { const L = setLevel(builders[r.lvl.src[0]](r.lvl.src[1])); Object.assign(L, { name: r.lvl.name, kind: r.lvl.kind, ambient: r.lvl.ambient, amb: r.lvl.amb }); }
  else G.level = null;
  AU.init(); AU.theme(null); AU.mood = 1; AU.cue = null; TRAF.want = 0;
  TAPE.play = { r, t: 0, ei: 0, people: [], cars: [] };
  G.scene = true; SKIP.on = false; CAM.lock = true; document.body.classList.add('cine'); $('skip').classList.remove('hide');
  P.x = -1e5; P.y = -1e5; P.mode = 'foot';
}
// run from update(): moves everyone to where they were and plays back what was said
function tapeStep(dt) {
  const T0 = TAPE.play; if (!T0) return;
  const r = T0.r; T0.t += dt; G.scene = true; CAM.lock = true;
  if (SKIP.on || T0.t > r.dur + .6) { tapeStop(); return; }
  while (T0.ei < r.ev.length && r.ev[T0.ei][0] <= T0.t) {
    const [, k, a, b] = r.ev[T0.ei++];
    if (k === 'say') tapeSay(a, b); else if (k === 'hide') hideDlg(); else if (k === 'cap') caption(a, b);
    else if (k === 'card') { G.card = a; G.cardT = 0; G.cardK = 0; document.body.classList.add('carded'); } else if (k === 'cardk') { G.cardK = 1; G.cardKT = G.cardT; } else if (k === 'uncard') { G.card = null; document.body.classList.remove('carded'); }
    else if (k === 'ph') tapePhone(a, b); else if (k === 'phx') $('phone').classList.add('hide');
    else if (k === 'theme') AU.theme(a === 2 ? 'beat' : a ? 'end' : null);
    else if (k === 'bed') AU.cue = a;
  }
  const F = r.f; if (!F.length) return;
  let i = 0; while (i < F.length - 1 && F[i + 1][0] <= T0.t) i++;
  const f0 = F[i], f1 = F[Math.min(F.length - 1, i + 1)], u = f1[0] > f0[0] ? clamp((T0.t - f0[0]) / (f1[0] - f0[0]), 0, 1) : 0;
  T0.cam = { f0, f1, u };
  const ppl = f0[9], P1 = f1[9];
  while (T0.people.length < ppl.length) T0.people.push(new Person('n', 0, 0, 0));
  G.npcs = ppl.map((d, j) => { const p = T0.people[j], e = P1[j] && P1[j][0] === d[0] ? P1[j] : d; if (p.key !== d[0]) { p.key = d[0]; p.look = LOOK[d[0]] || LOOK.n; } p.x = lerp(d[1], e[1], u); p.y = lerp(d[2], e[2], u); p.a = d[3] + angDiff(d[3], e[3]) * u; p.phase = lerp(d[4], e[4], u); p.speed = d[5]; p.state = d[6] != null ? 'down' : 'idle'; p.da = d[6] || 0; p.carry = !!d[7]; p.aim = !!d[8]; p.npc = true; p.goal = null; return p; });
  G.guards = [];
  const cs = f0[10];
  while (T0.cars.length < cs.length) T0.cars.push(null);
  G.cars = cs.map((d, j) => { let c = T0.cars[j]; if (!c || c.kind !== d[0]) c = T0.cars[j] = new Car(d[0], d[2], d[3], d[4], {}); const e = f1[10][j] && f1[10][j][0] === d[0] ? f1[10][j] : d; c.col = d[1]; c.x = lerp(d[2], e[2], u); c.y = lerp(d[3], e[3], u); c.a = d[4] + angDiff(d[4], e[4]) * u; c.siren = !!d[5]; c.brakeT = d[6] ? 1 : 0; c.parked = true; c.ai = null; c.vx = c.vy = 0; return c; });
}
function tapeCamSet(cam) {
  const c = TAPE.play && TAPE.play.cam; if (!c) return false;
  const { f0, f1, u } = c, cut = f1[0] - f0[0] > .3 || Math.hypot(f1[1] - f0[1], f1[3] - f0[3]) > 60, v = cut ? 0 : u;
  cam.position.set(lerp(f0[1], f1[1], v), lerp(f0[2], f1[2], v), lerp(f0[3], f1[3], v));
  const T3 = R3.T3, qa = new T3.Quaternion(f0[4], f0[5], f0[6], f0[7]); if (v) qa.slerp(new T3.Quaternion(f1[4], f1[5], f1[6], f1[7]), v);
  cam.quaternion.copy(qa); cam.fov = lerp(f0[8], f1[8], v); return true;
}
function tapeSay(who, text) {
  const box = $('dlg'), L = who ? LOOK[who] : null;
  box.classList.remove('hide'); box.classList.toggle('narr', !who);
  if (who && L) { $('dlgN').textContent = L.name; box.style.setProperty('--c', L.col); drawPortrait($('por'), who); DLG_KEY = who; }
  $('dlgT').textContent = text; $('dlgMore').classList.add('hide');
}
function tapePhone(who, msgs) {
  const L = LOOK[who] || { name: who, col: '#ccc' };
  $('phWho').textContent = L.name; $('phAv').style.background = L.col; $('phAv').textContent = L.name[0];
  const box = $('phMsgs'); box.innerHTML = ''; for (const m of msgs) { const d = document.createElement('div'); d.className = 'bub ' + (m[0] === 'me' ? 'me' : m[0] === 'sys' ? 'sys' : 'them'); d.textContent = m[1]; box.appendChild(d); }
  $('phone').classList.remove('hide'); $('phHint').classList.add('hide');
}
function tapeStop() {
  TAPE.play = null; G.scene = false; SKIP.on = false; G.card = null; CAM.lock = false; hideDlg(); $('phone').classList.add('hide'); $('cap').classList.add('out');
  document.body.classList.remove('cine', 'carded'); $('skip').classList.add('hide');
  showMenu(); panel(scenesHTML());
}
// each level remembers how it was built, so a replay can build it again
for (const n of ['buildCity', 'buildMarina', 'buildSouk', 'buildWharf', 'buildPort', 'buildRed', 'buildBlockIn', 'buildRegistry', 'buildPump']) {
  const f = window[n]; if (typeof f !== 'function') continue;
  window[n] = function (o) { const L = f(o); try { L.src = [n, o ? JSON.parse(JSON.stringify(o)) : undefined]; } catch (e) { L.src = [n]; } return L; };
}
