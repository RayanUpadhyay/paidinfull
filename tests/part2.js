const { chromium } = require('playwright');
// Run with the game served locally, e.g. python3 -m http.server 8000, then: node tests/part2.js [screenshot-dir]
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.', from = +(process.argv[3] || 0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error' && !/vibrate/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a);
  const st = () => ev(() => ({ part: PIF.G.part, ch: PIF.G.ch, cp: PIF.G.cp, obj: PIF.G.obj, scene: PIF.G.scene, failed: PIF.G.failed, card: PIF.G.card, mode: PIF.G.mode, who: P2.who, age: P2.age, lvl: PIF.G.level && PIF.G.level.name }));
  async function until(fn, ms = 30000, adv = true, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, arg)) return true; if (adv) { await p.keyboard.press('Enter'); } await p.waitForTimeout(120); } console.log('TIMEOUT', fn.toString(), JSON.stringify(await st()), errs.slice(-3)); return false; }
  async function hold(ms) { const o0 = await ev(() => PIF.G.obj + '|' + JSON.stringify(PIF.G.flags)); await p.keyboard.down('KeyE'); const t0 = Date.now(); while (Date.now() - t0 < ms * 6) { await p.waitForTimeout(250); if (await ev(() => PIF.G.obj + '|' + JSON.stringify(PIF.G.flags)) !== o0) break; } await p.keyboard.up('KeyE'); }
  const tp = (x, y) => ev(([x, y]) => { PIF.P.x = x; PIF.P.y = y; }, [x, y]);
  const tpm = (m, dx = 0, dy = 0) => ev(([m, dx, dy]) => { const q = PIF.G.level.marks[m]; PIF.P.x = q.x + dx; PIF.P.y = q.y + dy; }, [m, dx, dy]);
  await p.goto(BASE + '/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
  await p.goto(BASE + '/index.html?part=2&ch=' + from);
  await ev(() => { PIF.R3.setPref('low'); GD.R = 0; GD.near = 0; });
  const shot = n => p.screenshot({ path: out + '/r_' + n + '.png' });
  if (from <= 0) {
    await until(() => /Look around/.test(PIF.G.obj), 120000); console.log('c1', JSON.stringify(await st())); await shot('c1');
    await tpm('stairs'); await until(() => /Go back/.test(PIF.G.obj), 20000, false);
    await tpm('leoBed'); await until(() => /next door/.test(PIF.G.obj), 60000); console.log('c1b', JSON.stringify(await st())); await shot('c1b');
    await tpm('divya'); await until(() => /pump/.test(PIF.G.obj), 30000);
    await tpm('pump'); await until(() => PIF.G.ch === 1, 60000);
  }
  if (from <= 1) {
    await until(() => /Registry/.test(PIF.G.obj), 120000); console.log('c2', JSON.stringify(await st())); await shot('c2');
    await ev(() => { const v = PIF.G.cars.find(c => c.enter); PIF.P.x = v.x + 30; PIF.P.y = v.y; }); await p.waitForTimeout(300); await p.keyboard.press('KeyE');
    await until(() => PIF.P.mode === 'car', 5000, false);
    await ev(() => { const m = PIF.G.level.marks.registry, c = PIF.P.car; c.x = m.x; c.y = m.y; c.vx = c.vy = 0; });
    await until(() => /Iyers/.test(PIF.G.obj), 60000, false); await ev(() => { GD.R = 0; }); console.log('reg', JSON.stringify(await st())); await shot('c2reg');
    await tpm('f1', 0, 30); await p.waitForTimeout(200); await hold(2400);
    await until(() => /front door/.test(PIF.G.obj), 5000, false); await tpm('exit');
    await until(() => /camp office/.test(PIF.G.obj), 120000); await ev(() => { GD.R = 0; }); console.log('camp', JSON.stringify(await st())); await shot('c2camp');
    await ev(() => { const a = PIF.G.npcs.find(n => n.key === 'ashaKid'); PIF.P.x = a.x; PIF.P.y = a.y + 20; }); await p.waitForTimeout(200); await p.keyboard.press('KeyE');
    await until(() => /hole in the fence/.test(PIF.G.obj), 30000);
    await tpm('start'); await ev(() => { const f = P2.followers[0]; f.x = PIF.P.x + 20; f.y = PIF.P.y; });
    await until(() => PIF.G.ch === 2, 60000);
  }
  if (from <= 2) {
    await until(() => /Forge three/.test(PIF.G.obj), 120000); await ev(() => { GD.R = 0; }); console.log('c3', JSON.stringify(await st())); await shot('c3');
    for (const k of ['f1', 'f2', 'f3']) { await tpm(k, 0, 30); await p.waitForTimeout(200); await hold(2600); }
    console.log('forged', JSON.stringify(await st()));
    await until(() => /front door/.test(PIF.G.obj), 5000, false); await tpm('exit');
    await until(() => /chai stall/.test(PIF.G.obj), 120000); console.log('memory', JSON.stringify(await st())); await p.waitForTimeout(800); await shot('c3mem');
    await ev(() => { const m = PIF.G.level.marks.chai, c = PIF.P.car; c.x = m.x; c.y = m.y; c.vx = c.vy = 0; });
    await until(() => PIF.G.ch === 3, 60000);
  }
  if (from <= 3) {
    await until(() => /Noor/.test(PIF.G.obj), 120000); console.log('c4mem', JSON.stringify(await st())); await p.waitForTimeout(800); await shot('c4noor');
    await ev(() => { const t = PIF.G.target; PIF.P.x = t.x; PIF.P.y = t.y; });
    await until(() => /forged lock/.test(PIF.G.obj), 120000); await ev(() => { GD.R = 0; }); console.log('pump', JSON.stringify(await st())); await shot('c4pump');
    await ev(() => { const d = PIF.G.level.doors.find(d => d.forged); PIF.P.x = d.x - 24; PIF.P.y = d.y; }); await p.waitForTimeout(200); await hold(2800);
    await until(() => /channel/.test(PIF.G.obj), 5000, false); console.log('door', JSON.stringify(await st()));
    await tpm('ropeA'); await ev(() => { const b = P2.buddy; b.x = PIF.P.x - 20; b.y = PIF.P.y; });
    await until(() => /Switch to Traveller/.test(PIF.G.obj), 5000, false);
    await p.keyboard.press('Tab'); await until(() => P2.who === 'trav', 3000, false); console.log('switched', JSON.stringify(await st())); await shot('c4trav');
    await tpm('ropeA'); await p.waitForTimeout(200); await p.keyboard.press('KeyE');
    await until(() => /walkway/.test(PIF.G.obj), 8000, false);
    await until(() => !PIF.P.goal, 8000, false);
    await tpm('sluice'); await p.waitForTimeout(200); await hold(1500);
    await until(() => /book room/.test(PIF.G.obj), 5000, false); console.log('bridge', JSON.stringify(await st()));
    await tpm('shutter'); await p.waitForTimeout(200); await p.keyboard.press('KeyE');
    await until(() => /Brine's book/.test(PIF.G.obj), 5000, false);
    await tpm('book', -20, 0); await p.waitForTimeout(200); await hold(1400);
    await until(() => PIF.G.ch === 4, 90000);
  }
  await until(() => /tear/.test(PIF.G.obj), 120000); console.log('c5', JSON.stringify(await st())); await shot('c5');
  for (const n of ['asha', 'tomas', 'reddy']) { await ev(n => { const g = PIF.G.npcs.find(q => q.fam === n); PIF.P.x = g.x; PIF.P.y = g.y + 12; if (P2.brine) { P2.brine.x = 40 * 40; P2.brine.y = 24 * 40; } }, n); await p.waitForTimeout(250); await p.keyboard.press('KeyE'); await p.waitForTimeout(250); }
  console.log('fol', await ev(() => P2.followers.length), JSON.stringify(await st())); await shot('c5flood');
  await ev(() => { const m = PIF.G.level.marks.tear; PIF.P.x = m.x + 20; PIF.P.y = m.y; P2.followers.forEach((f, i) => { f.x = m.x + i * 10; f.y = m.y + 10; }); });
  await until(() => PIF.G.card === 'stairwell', 20000, false); await p.waitForTimeout(1200); await shot('c5stair');
  await until(() => PIF.G.card === 'rooftop', 60000); await p.waitForTimeout(1500); await shot('c5roof');
  await until(() => PIF.G.mode === 'credits', 60000); await p.waitForTimeout(1500); await shot('credits');
  console.log('done', JSON.stringify(await st()), JSON.stringify(await ev(() => PIF.SAVE2())));
  console.log('ERRS', errs.slice(0, 10));
  await b.close();
})();
