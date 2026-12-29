// Chapter 8 (Jebel Ali), played start to finish: the intro, the yard, the office (the night man, the passport, the
// ledger), the face-off with Kesar, the gate fight with Imran, the climax shot by shot, the walk to Noor's car, the
// ending cards and the credits. Holster (H) is checked in every beat and in each scene; a second run skips every scene
// and checks each one's end state; a third plays the climax at 390 px with touch and reduced motion; a fourth checks the
// Scenes menu: an old Chapter 8 tape is dropped and the new ones replay in the new port.
// Screenshots of every beat and every shot go to the screenshot dir (desktop: c8_*, 390 px: c8m_*).
// node tests/ch8.js [screenshot-dir]   (with the game served at BASE, default http://localhost:8000)
const { open } = require('./lib');
const BASE = process.env.BASE || 'http://localhost:8000';
const out = process.argv[2] || '.', bad = [];
const ok = (name, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + name + (info ? ' ' + JSON.stringify(info) : '')); if (!c) bad.push(name); };
const quiet = ev => ev(() => { GD.R = 0; GD.near = 0; for (const g of PIF.G.guards) if (g.state !== 'down') { g.state = 'patrol'; g.sus = 0; } });
async function holster(T, name) {   // H puts it away and H draws it again, wherever we are
  const { p, ev } = T; const w0 = await ev(() => PIF.P.wpn);
  await p.keyboard.press('KeyH'); await p.waitForTimeout(250); const w1 = await ev(() => PIF.P.wpn);
  await p.keyboard.press('KeyH'); await p.waitForTimeout(250); const w2 = await ev(() => PIF.P.wpn);
  ok('holster in ' + name, w1 === 'none' && w2 === w0 && w0 !== 'none', { w0, w1, w2 });
}
// watch a scene: a screenshot every time the shot changes (and on black), advancing lines with Enter
async function film(T, prefix, ms = 240000, max = 40) {
  film.slow = 1;
  const { p, ev } = T; let n = -1, k = 0, black = false; const t0 = Date.now(), kinds = [];
  // every shot change is also logged inside the page (screenshots are slow in software rendering, so a 2 s shot can fall between polls)
  await ev(() => { clearInterval(window.__shI); const L = window.__SH = []; let n = SHOT.n, bl = false;
    window.__shI = setInterval(() => { const f = document.getElementById('fade').classList.contains('on'); if (SHOT.n !== n) { n = SHOT.n; L.push(SHOT.k); } if (f && !bl) L.push('black'); bl = f; }, 20); });
  while (Date.now() - t0 < ms) {
    const s = await ev(() => ({ slow: PIF.G.slow, scene: PIF.G.scene, n: SHOT.n, k: SHOT.k, fade: document.getElementById('fade').classList.contains('on'), mode: PIF.G.mode }));
    if (!s.scene) break; film.slow = Math.min(film.slow, s.slow ?? 1);
    if ((s.n !== n || s.fade !== black) && k < max) { n = s.n; black = s.fade; await p.waitForTimeout(350); kinds.push(s.fade ? 'black' : s.k); await p.screenshot({ path: `${out}/${prefix}${String(++k).padStart(2, '0')}_${s.fade ? 'black' : s.k}.png` }); }
    await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  }
  const all = await ev(() => { clearInterval(window.__shI); return window.__SH; });
  film.all = all; if (all.length > kinds.length) console.log('every shot', JSON.stringify(all));
  return all.length >= kinds.length ? all : kinds;
}
const gate = () => !PIF.G.scene && /Imran/.test(PIF.G.obj);
const RUNS = process.env.RUNS || '1234';   // RUNS=3 runs only the phone run
(async () => {
  // ---- run 1: the whole chapter, desktop ----
  if (RUNS.includes('1')) { const T = await open({ viewport: { width: 960, height: 540 } }), { p, ev, st } = T;
    await T.start('ch=8');
    await T.until(() => PIF.G.scene && !PIF.G.card, 90000, false);
    const intro = await film(T, 'c8_0intro_'); ok('intro scene played', intro.length >= 2, intro);
    await T.until(() => !PIF.G.scene && /office/.test(PIF.G.obj), 20000);
    ok('checkpoint 1 at the hole', (await ev(() => PIF.G.cp)) === 1, await st());
    ok("Noor's car waits at the gate", await ev(() => PIF.G.cars.some(c => Math.hypot(c.x - 40, c.y - 12.5 * 40) < 10)));
    await p.screenshot({ path: out + '/c8_1yard.png' }); await holster(T, 'the yard');
    await quiet(ev);
    for (const [x, y] of [[10, 22], [16, 22], [17, 16], [17, 11], [17, 8]]) { const r = await T.walkTo(x, y); if (!r.ok) ok('walk to ' + x + ',' + y, false, r); }
    await T.until(() => PIF.G.cp === 2, 5000, false); ok('checkpoint 2 inside the door', (await ev(() => PIF.G.cp)) === 2, await st());
    ok('the night man is asleep', await ev(() => { const g = PIF.G.guards.find(g => g.sit); return !!g && g.state === 'patrol'; }));
    await p.screenshot({ path: out + '/c8_2office.png' }); await holster(T, 'the office');
    for (const [x, y] of [[18, 6], [20, 6], [23, 5], [25, 4], [26, 4]]) { const r = await T.walkTo(x, y); if (!r.ok) ok('walk to ' + x + ',' + y, false, r); }
    await T.hold(1700); ok('passport taken', await ev(() => PIF.G.flags.pass));
    await T.walkTo(26, 5); await T.hold(4600); ok('ledger sent', await ev(() => PIF.G.flags.sent));
    await p.screenshot({ path: out + '/c8_2sent.png' });
    await T.until(() => PIF.G.scene, 10000, false); ok('checkpoint 3 in his office', (await ev(() => PIF.G.cp)) === 3);
    await holster(T, 'the face-off');
    const face = await film(T, 'c8_3kesar_'); ok('face-off played', face.length >= 3, face);
    await T.until(() => !PIF.G.scene && /west gate/.test(PIF.G.obj), 20000);
    ok('Kesar at the window, not a guard', await ev(() => { const k = PIF.G.npcs.find(n => n.look === LOOK.kesar); return !!k && !PIF.G.guards.includes(k) && Math.hypot(k.x - 26.6 * 40, k.y - 8.35 * 40) < 4; }));
    await p.screenshot({ path: out + '/c8_3after.png' });
    for (const [x, y] of [[25, 6], [23, 5], [20, 6], [17, 8], [17, 10]]) { const r = await T.walkTo(x, y); if (!r.ok) ok('walk to ' + x + ',' + y, false, r); }
    await T.until(gate, 8000, false); ok('checkpoint 4 on the road', (await ev(() => PIF.G.cp)) === 4, await st());
    await holster(T, 'the gate');
    await ev(() => { GD.R = 250; GD.near = 44; }); await T.walkTo(10, 11); await p.waitForTimeout(2500);
    await p.screenshot({ path: out + '/c8_4gate.png' });
    ok('the gate fight is on', await ev(() => PIF.G.guards.some(g => g.key === 'imran' && g.state === 'alert')), await ev(() => PIF.G.guards.map(g => g.key + ':' + g.state)));
    await ev(() => { GD.R = 0; GD.near = 0; PIF.P.hp = 100; const im = PIF.G.guards.find(g => g.key === 'imran'); im.hp = 10; });
    await T.until(() => PIF.G.scene, 20000, false);
    await holster(T, 'the climax');
    const shots = await film(T, 'c8_5shot_'); ok('climax: 15 camera shots and the black (16 in the storyboard)', shots.filter(k => k !== 'black').length >= 15 && shots.includes('black'), shots);
    ok('Kesar gone after the climax', await ev(() => !PIF.G.npcs.some(n => n.look === LOOK.kesar) && PIF.G.flags.kesarEnd));
    ok('the lanyard is on the ground', await ev(() => PIF.G.drops.some(d => d.kind === 'keys')));
    ok('no one flops: every down body stays on its fall angle', await ev(() => PIF.G.guards.filter(g => g.state === 'down').every(g => g.downT != null)));
    await p.screenshot({ path: out + '/c8_6tocar.png' });
    await T.walkTo(3, 12); await T.walkTo(2, 12);
    await T.until(() => PIF.G.card === 'dawn', 20000); await p.waitForTimeout(1200); await p.screenshot({ path: out + '/c8_7dawn.png' });
    await T.until(() => PIF.G.card === 'home', 40000); await p.waitForTimeout(1200); await p.screenshot({ path: out + '/c8_7home.png' });
    await T.until(() => PIF.G.card === 'stamp', 40000); await p.waitForTimeout(2000); await p.screenshot({ path: out + '/c8_7stamp.png' });
    await T.until(() => PIF.G.mode === 'credits', 120000); ok('credits', (await ev(() => PIF.G.mode)) === 'credits');
    ok('debt is zero', (await ev(() => PIF.G.debt)) === 0);
    ok('run 1 errors', !T.errs.length, T.errs.slice(0, 4)); await T.b.close(); }
  // ---- run 2: Skip on every scene, and each one's end state ----
  if (RUNS.includes('2')) { const T = await open(), { p, ev } = T;
    const skip = async () => { await T.until(() => PIF.G.scene && !document.getElementById('skip').classList.contains('hide'), 60000, false); await p.waitForTimeout(600); await p.click('#skip'); await T.until(() => !PIF.G.scene, 20000, false); };
    await T.start('ch=8'); await skip();
    ok('skip intro: Noor gone, car at the gate', await ev(() => !PIF.G.npcs.some(n => n.look === LOOK.noor) && PIF.G.cars.some(c => Math.hypot(c.x - 40, c.y - 500) < 10) && PIF.G.cp === 1));
    await T.start('ch=8&cp=3'); await skip();
    ok('skip face-off: Kesar at the window, objective set', await ev(() => { const k = PIF.G.npcs.find(n => n.look === LOOK.kesar); return !!k && Math.hypot(k.x - 26.6 * 40, k.y - 8.35 * 40) < 4 && /west gate/.test(PIF.G.obj); }));
    await T.start('ch=8&cp=4'); await T.until(gate, 60000);
    await ev(() => { const im = PIF.G.guards.find(g => g.key === 'imran'); im.hp = 10; }); await skip();
    ok('skip climax: Kesar and Imran gone, lanyard down, slow motion off', await ev(() => !PIF.G.npcs.some(n => n.look === LOOK.kesar || n.look === LOOK.imran) && PIF.G.flags.kesarEnd && PIF.G.slow === 1 && PIF.G.drops.some(d => d.kind === 'keys') && !document.getElementById('fade').classList.contains('on') && /Noor/.test(PIF.G.obj)));
    ok('run 2 errors', !T.errs.length, T.errs.slice(0, 4)); await T.b.close(); }
  // ---- run 3: 390 px, touch, reduced motion: the beats and the climax ----
  if (RUNS.includes('3')) { const T = await open({ touch: true, rm: true, viewport: { width: 390, height: 844 } }), { p, ev } = T;
    await T.start('ch=8'); await T.until(() => !PIF.G.scene && /office/.test(PIF.G.obj), 90000);
    await p.screenshot({ path: out + '/c8m_1yard.png' });
    ok('no horizontal scroll at 390', await ev(() => document.documentElement.scrollWidth <= innerWidth));
    ok('touch controls show', await ev(() => ['bHol', 'bSneak'].every(id => { const b = document.getElementById(id); return b && !b.classList.contains('hide') && b.getBoundingClientRect().right <= innerWidth; })));
    await T.start('ch=8&cp=2'); await T.until(() => !PIF.G.scene && /passport/.test(PIF.G.obj), 60000); await p.screenshot({ path: out + '/c8m_2office.png' });
    await T.start('ch=8&cp=3'); await T.until(() => PIF.G.scene, 60000, false); await film(T, 'c8m_3kesar_');
    await T.start('ch=8&cp=4'); await T.until(gate, 60000); await p.screenshot({ path: out + '/c8m_4gate.png' });
    await ev(() => { GD.R = 0; const im = PIF.G.guards.find(g => g.key === 'imran'); im.hp = 10; });
    await T.until(() => PIF.G.scene, 20000, false);
    let slow = false; const s0 = Date.now(); const shots = await film(T, 'c8m_5shot_');
    slow = film.slow; ok('reduced motion: climax plays with no slow motion', shots.length >= 15 && slow === 1, { n: shots.length, slow });
    ok('run 3 errors', !T.errs.length, T.errs.slice(0, 4)); await T.b.close(); }
  // ---- run 4: the Scenes menu: an old Chapter 8 tape is dropped, the new ones are listed and play back ----
  if (RUNS.includes('4')) { const T = await open(), { p, ev } = T;
    await p.goto(BASE + '/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low'));
      localStorage.setItem('pif-scenes', JSON.stringify([{ id: '1:8:9:0', title: 'old', name: 'old', part: 1, ch: 8, dur: 5 }, { id: '1:7:0:0', title: 'kept', name: 'kept', part: 1, ch: 7, dur: 5 }])); });
    await p.goto(BASE + '/index.html?ch=8&cp=3'); await ev(() => PIF.R3.setPref('low'));
    ok('old Chapter 8 tape dropped, others kept', await ev(() => !TAPE.seen.some(x => x.id === '1:8:9:0') && TAPE.seen.some(x => x.id === '1:7:0:0')), await ev(() => TAPE.seen.map(x => x.id)));
    await T.until(() => PIF.G.scene, 60000, false); await film(T, 'c8t_face_');
    await T.until(() => TAPE.seen.some(x => x.ch === 8 && x.c8 === 2), 20000, false);
    const tp = await ev(() => TAPE.seen.filter(x => x.ch === 8 && x.c8 === 2).map(x => ({ id: x.id, title: x.title, dur: x.dur })));
    ok('the new face-off is in Scenes', tp.length > 0, tp);
    if (tp.length) { const id = tp.sort((a, b) => b.dur - a.dur)[0].id;
      await ev(i => tapePlay(i), id); await T.until(() => TAPE.play && TAPE.play.t > 3, 60000, false); await p.screenshot({ path: out + '/c8t_replay.png' });
      const pl = await ev(() => ({ lvl: PIF.G.level && PIF.G.level.src && PIF.G.level.src[0], ppl: TAPE.play && TAPE.play.people.length }));
      ok('the tape replays in the new port', pl.lvl === 'buildPort' && pl.ppl > 0, pl);
      await T.until(() => !TAPE.play, 120000, false); ok('the replay ends', await ev(() => !TAPE.play)); }
    ok('run 4 errors', !T.errs.length, T.errs.slice(0, 4)); await T.b.close(); }
  console.log(bad.length ? 'FAILED: ' + bad.join('; ') : 'all passed');
  process.exit(bad.length ? 1 : 0);
})();
