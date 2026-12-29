const { chromium } = require('playwright');
// Run with the game served locally, e.g. python3 -m http.server 8000, then: node tests/part1.js [screenshot-dir]
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error' && !/vibrate/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a);
  const st = () => ev(() => ({ r3: document.body.classList.contains('r3'), fp: PIF.R3.use(), gun: PIF.P.gun.has, ch: PIF.G.ch, cp: PIF.G.cp, obj: PIF.G.obj, scene: PIF.G.scene, failed: PIF.G.failed, card: PIF.G.card, mode: PIF.G.mode, pm: PIF.P.mode }));
  async function until(fn, ms = 30000, adv = true, a) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, a)) return true; if (adv) { await p.keyboard.press('Enter'); } await p.waitForTimeout(120); } console.log('TIMEOUT', fn.toString(), JSON.stringify(await st())); return false; }
  async function hold(ms) { const o0 = await ev(() => PIF.G.obj + '|' + JSON.stringify(PIF.G.flags)); await p.keyboard.down('KeyE'); const t0 = Date.now(); while (Date.now() - t0 < ms * 6) { await p.waitForTimeout(250); if (await ev(() => PIF.G.obj + '|' + JSON.stringify(PIF.G.flags)) !== o0) break; } await p.keyboard.up('KeyE'); }
  await p.goto(BASE + '/index.html'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); }); await p.goto(BASE + '/index.html?ch=0');
  await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); PIF.R3.setPref('low'); GD.R = 0; GD.near = 0; });
  // prologue
  await until(() => PIF.G.ch === 1 && PIF.G.obj === 'Get in the van', 60000);
  console.log('ch1 start', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/q_ch1.png' });
  await ev(() => { const v = PIF.G.cars.find(c => c.kind === 'van' && c.enter); PIF.P.x = v.x + 40; PIF.P.y = v.y; });
  await p.waitForTimeout(200); await p.keyboard.press('KeyE');
  await until(() => PIF.P.mode === 'car', 5000, false);
  const ND = await ev(() => PIF.G.level.drops.length); if (ND !== 2) errs.push('DROPS expected 2 deliveries, got ' + ND);
  for (let i = 0; i < ND; i++) {
    await until(() => /Deliver/.test(PIF.G.obj), 8000);
    await ev(i => { const L = PIF.G.level, d = L.drops[i], c = PIF.P.car; c.x = d.x; c.y = d.y; c.vx = c.vy = 0; PIF.G.pursuit = null; }, i);
    await p.waitForTimeout(300);
    await until(() => !PIF.G.scene && (PIF.G.cp >= 3 + 0), 20000);
    console.log('drop', i, JSON.stringify(await st()));
  }
  await until(() => /drive away/.test(PIF.G.obj), 20000);
  console.log('ambush', JSON.stringify(await st()), await ev(() => PIF.G.guards.map(g => g.kind || 'guard').join(',')));
  await p.waitForTimeout(1500); await p.screenshot({ path: out + '/q_ambush.png' });
  await ev(() => { for (const g of PIF.G.guards) knockDown(g, 'shot'); });
  await until(() => PIF.G.ch === 2 && PIF.G.obj === 'Get aboard the Serenade', 240000);
  console.log('ch2 start', JSON.stringify(await st()));
  await ev(() => { GD.R = 0; GD.near = 0; const m = PIF.G.level.marks.gang; PIF.P.x = m.x; PIF.P.y = m.y; });
  await until(() => /key card/.test(PIF.G.obj), 5000, false);
  await ev(() => { const m = PIF.G.level.marks.card; PIF.P.x = m.x; PIF.P.y = m.y + 4; });
  await p.waitForTimeout(200); await hold(1300);
  console.log('card', JSON.stringify(await st()));
  await ev(() => { const m = PIF.G.level.marks.phone; PIF.P.x = m.x; PIF.P.y = m.y + 4; });
  await p.waitForTimeout(200); await hold(1900);
  await until(() => /Get off/.test(PIF.G.obj), 5000, false);
  await ev(() => { const m = PIF.G.level.marks.exit; PIF.P.x = m.x + 10; PIF.P.y = m.y; });
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/q_ch2end.png' });
  await until(() => PIF.G.ch === 3 && /abra/.test(PIF.G.obj), 240000);
  console.log('ch3 start', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/q_ch3.png' });
  await ev(() => { GD.R = 0; GD.near = 0; for (const g of PIF.G.guards) g.state = 'patrol'; const m = PIF.G.level.marks.cp; PIF.P.x = m.x; PIF.P.y = m.y; });
  await p.waitForTimeout(400);
  await ev(() => { const m = PIF.G.level.marks.dock; PIF.P.x = m.x; PIF.P.y = m.y + 10; });
  await until(() => PIF.G.card === 'creek', 6000, false);
  await p.waitForTimeout(1500); await p.screenshot({ path: out + '/q_creek.png' });
  await until(() => PIF.G.ch === 4 && /cargo yard/.test(PIF.G.obj), 240000);
  console.log('wharf start', JSON.stringify(await st()), await ev(() => PIF.G.guards.map(g => g.kind || 'guard').join(',')));
  await ev(() => { PIF.G.level.alarm = false; for (const g of PIF.G.guards) { g.state = 'patrol'; g.sus = 0; } });
  await p.waitForTimeout(2500); await p.screenshot({ path: out + '/q_wharf.png' });
  await ev(() => { PIF.P.x = 25 * 40; PIF.P.y = 19 * 40; });
  await until(() => PIF.G.cp >= 2, 5000, false);
  await ev(() => { PIF.P.x = 25.5 * 40; PIF.P.y = 24.5 * 40; });
  await until(() => /Imran is at the gate/.test(PIF.G.obj), 15000);
  await ev(() => { GD.R = 250; GD.near = 44; });
  await p.waitForTimeout(3000); await p.screenshot({ path: out + '/q_imran.png' });
  console.log('imran fight', JSON.stringify(await st()), await ev(() => PIF.P.hp));
  await ev(() => { GD.R = 0; GD.near = 0; const im = PIF.G.guards.find(g => g.key === 'imran'); im.hp = 10; });
  await until(() => PIF.G.ch === 5 && /pharmacy/.test(PIF.G.obj), 240000);
  console.log('karama start', JSON.stringify(await st()));
  await p.waitForTimeout(1200); await p.screenshot({ path: out + '/q_karama.png' });
  await ev(() => { GD.R = 0; GD.near = 0; const it = PIF.G.items.find(i => /medicine/.test(i.label)); PIF.P.x = it.x; PIF.P.y = it.y + 4; });
  await p.waitForTimeout(300); await hold(1900);
  // the way back is the back stairs: two of Kesar's men are at the front door (Noor texts; Enter moves the phone on)
  await until(() => /back stairs/.test(PIF.G.obj) && !PIF.G.scene, 20000);
  await p.waitForTimeout(600); await p.screenshot({ path: out + '/q_backstairs.png' });
  await ev(() => { const t = PIF.G.target; PIF.P.x = t.x; PIF.P.y = t.y; });
  await until(() => PIF.G.card === 'flat', 8000, false); await p.waitForTimeout(1500); await p.screenshot({ path: out + '/q_flat.png' });
  await until(() => PIF.G.ch === 6 && /south/.test(PIF.G.obj), 240000);
  console.log('ch4 start', JSON.stringify(await st()));
  await p.waitForTimeout(1500); await p.screenshot({ path: out + '/q_ch4.png' });
  await ev(() => { const c = PIF.P.car; c.x = 44 * 40; c.y = 88 * 40; c.vx = c.vy = 0; });
  await until(() => /Lose them/.test(PIF.G.obj), 6000, false);
  await ev(() => { const c = PIF.P.car; c.x = 100 * 40; c.y = 120 * 40; for (const s of PIF.G.pursuit.cars) { s.x = 44 * 40; s.y = 60 * 40; } });
  await until(() => /camp/.test(PIF.G.obj), 12000, false);
  await p.screenshot({ path: out + '/q_desert.png' });
  await ev(() => { const c = PIF.P.car, m = PIF.G.level.marks.camp; c.x = m.x + 60; c.y = m.y; c.vx = c.vy = 0; });
  await until(() => PIF.G.card === 'camp', 6000, false);
  await p.waitForTimeout(1500); await p.screenshot({ path: out + '/q_camp.png' });
  await until(() => PIF.G.ch === 7 && /Hold the camp/.test(PIF.G.obj), 240000);
  console.log('camp start', JSON.stringify(await st()));
  await ev(() => { GD.R = 250; GD.near = 44; });
  await p.waitForTimeout(4000); await p.screenshot({ path: out + '/q_raid.png' });
  console.log('raid', await ev(() => PIF.P.hp + ' ' + PIF.G.guards.filter(g => g.state === 'alert').length));
  await ev(() => { GD.R = 0; GD.near = 0; });
  // each wave by name: wait until that wave's men are out (the gap between waves is three seconds of game time and a
  // line from Hamid, which at a headless frame rate can take far longer in real time), then put them down
  for (const [w, name] of ['the first car', 'the second car', 'the last of them'].entries()) {
    await until(n => PIF.G.obj.includes(n) && !PIF.G.scene && PIF.G.guards.some(g => g.state !== 'down'), 120000, true, name);
    await ev(() => { for (const g of PIF.G.guards) knockDown(g, 'shot'); PIF.P.hp = 100; });
    console.log('wave', w, JSON.stringify(await st()), await ev(() => PIF.P.gun.kind));
  }
  await until(() => /truck/.test(PIF.G.obj) && !PIF.G.scene, 120000);
  await ev(() => { enterCar(PIF.G.cars.find(c => c.kind === 'pickup')); });
  await until(() => /Drive out/.test(PIF.G.obj), 5000, false);
  await ev(() => { const c = PIF.P.car; c.x += 900; });
  await until(() => PIF.G.ch === 8 && /office/.test(PIF.G.obj), 240000);
  console.log('ch5 start', JSON.stringify(await st()));
  await ev(() => { GD.R = 0; GD.near = 0; PIF.P.x = 30 * 40; PIF.P.y = 7 * 40; });
  await until(() => /passport/.test(PIF.G.obj), 5000, false);
  await ev(() => { const m = PIF.G.level.marks.passport; PIF.P.x = m.x; PIF.P.y = m.y + 6; });
  await p.waitForTimeout(200); await hold(1700);
  await ev(() => { const m = PIF.G.level.marks.laptop; PIF.P.x = m.x; PIF.P.y = m.y + 6; });
  await p.waitForTimeout(200); await hold(4600);
  await p.screenshot({ path: out + '/q_ch5office.png' });
  await until(() => /Kesar is between/.test(PIF.G.obj), 30000);
  await p.screenshot({ path: out + '/q_kesar.png' });
  // Leo can't shoot him: the trigger does nothing and Kesar is never a target
  { const r = await ev(async () => { PIF.P.wpn = 'gun'; const g = PIF.P.gun || {}, m0 = g.mag; const t0 = performance.now(); while (performance.now() - t0 < 600) { PIF.IN.fire = true; await new Promise(r => requestAnimationFrame(r)); } return { hold: !!PIF.G.holdFire, shot: (PIF.P.gun || {}).mag !== m0, guard: PIF.G.guards.some(g => g.look === LOOK.kesar) }; });
    console.log('kesar hold fire', JSON.stringify(r)); if (!r.hold || r.shot || r.guard) errs.push('KESAR could be shot ' + JSON.stringify(r)); }
  await ev(() => { PIF.P.wpn = 'knife'; const k = PIF.G.npcs.find(n => n.look === LOOK.kesar); PIF.P.x = k.x + 20; PIF.P.y = k.y + 10; });
  await until(() => /Imran is at the west gate/.test(PIF.G.obj), 30000);
  console.log('kesar', JSON.stringify(await ev(() => PIF.G.flags)));
  await ev(() => { PIF.P.wpn = 'gun'; const im = PIF.G.guards.find(g => g.key === 'imran'); PIF.P.x = im.x + 260; PIF.P.y = im.y; GD.R = 250; GD.near = 44; });
  await p.waitForTimeout(3000); await p.screenshot({ path: out + '/q_imran2.png' });
  await ev(() => { GD.R = 0; GD.near = 0; PIF.P.hp = 100; const im = PIF.G.guards.find(g => g.key === 'imran'); im.hp = 10; });
  // Imran goes back to the office for Kesar: slow motion, then a cut to black, then Leo at the gate
  await until(() => PIF.G.slow < 1, 60000);
  await p.screenshot({ path: out + '/q_kesarend.png' });
  await until(() => /Get to Noor/.test(PIF.G.obj), 120000);
  console.log('kesar end', JSON.stringify({ end: await ev(() => PIF.G.flags.kesarEnd), slow: await ev(() => PIF.G.slow) }));
  console.log('escape', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/q_ch5esc.png' });
  await ev(() => { GD.R = 0; const m = PIF.G.level.marks.car; PIF.P.x = m.x + 10; PIF.P.y = m.y; });
  await until(() => PIF.G.card === 'dawn', 12000);
  await p.waitForTimeout(1500); await p.screenshot({ path: out + '/q_dawn.png' });
  const tEnd = Date.now();
  await until(() => PIF.G.card === 'home', 40000); await p.waitForTimeout(1500); await p.screenshot({ path: out + '/q_home.png' });
  await until(() => PIF.G.cardK, 30000); await p.waitForTimeout(600); await p.screenshot({ path: out + '/q_passport.png' });
  await until(() => PIF.G.card === 'stamp', 30000); await p.waitForTimeout(2200); await p.screenshot({ path: out + '/q_stamp.png' });
  await until(() => PIF.G.mode === 'credits', 120000);
  { const s = (Date.now() - tEnd) / 1000; console.log('ending took', s.toFixed(1), 's'); }
  await p.waitForTimeout(800); await p.screenshot({ path: out + '/q_credits.png' });
  console.log('end', JSON.stringify(await st()), JSON.stringify(await ev(() => PIF.SAVE())));
  // the Past Due teaser starts on its own after the credits: watch a little, skip it with X, and it comes back to the credits
  await until(() => PIF.G.mode === 'play' && PIF.G.post, 20000, false);
  await until(() => PIF.G.npcs.some(n => n.hidden) && PIF.G.drops.length > 0, 120000, false); await p.screenshot({ path: out + '/q_after.png' });
  const gone = await ev(() => PIF.G.npcs.filter(n => n.hidden).length);
  for (let i = 0; i < 40 && await ev(() => PIF.G.post); i++) { await p.keyboard.press('KeyX'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); }
  await until(() => PIF.G.mode === 'credits' && !PIF.G.post, 30000);
  console.log('after the credits', JSON.stringify({ gone, mode: await ev(() => PIF.G.mode), lights: await ev(() => PIF.R3.nightK) }));
  console.log(errs.slice(0, 12).join('\n') || 'no errors');
  await b.close();
})();
