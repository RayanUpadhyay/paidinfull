const { chromium } = require('playwright');
// Past Due, Chapters 1 to 3, played through. Run with the game served locally, e.g. python3 -m http.server 8000, then:
// node tests/pastdue.js [screenshot-dir] [phone|reduce]
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.', mode = process.argv[3] || '';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = mode === 'phone';
  const p = await b.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 960, height: 540 }, hasTouch: phone, isMobile: phone, reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error' && !/vibrate|pointer lock|requestPointerLock/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a);
  const st = () => ev(() => ({ ch: PD.ch, where: PD.where, free: PD.free, task: PD.task, obj: PIF.G.obj, scene: PIF.G.scene, hr: +PD.hr.toFixed(2), x: +PD.x.toFixed(2), z: +PD.z.toFixed(2), hid: PD.hid, ph: PD.room && PD.room.reg.ph, T: PD.room && +(PD.room.reg.T || 0).toFixed(1) }));
  async function until(fn, ms = 30000, adv = true, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, arg)) return true; if (adv) await advance(); await p.waitForTimeout(250); } throw new Error('timeout: ' + fn.toString().slice(0, 90) + ' ' + JSON.stringify(await st())); }
  const shot = n => p.screenshot({ path: out + '/pd_' + (mode ? mode + '_' : '') + n + '.png' });
  // wait for a line of dialogue; read on only past a line that has finished showing, so the one we want can't be skipped
  async function line(re) { const t0 = Date.now(); let k = 0; while (Date.now() - t0 < 150000) { const r = await ev(r => { const on = !document.getElementById('dlg').classList.contains('hide'); return { hit: on && new RegExp(r).test(document.getElementById('dlgT').textContent), done: on && !document.getElementById('dlgMore').classList.contains('hide'), other: !on && PIF.G.scene }; }, re); if (r.hit) return; if ((r.done && ++k % 4 === 0) || (r.other && ++k % 12 === 0)) await advance(); await p.waitForTimeout(100); } throw new Error('line timeout ' + re + ' ' + JSON.stringify(await st())); }
  // on a phone, read on by tapping the screen (a key press would switch the game to keyboard controls)
  const advance = () => phone ? p.touchscreen.tap(195, 300).catch(() => {}) : p.keyboard.press('Enter');
  // on a phone, tap the Use button where it is, as a finger would (its pulse when lit can upset Playwright's own checks)
  const use = async () => { if (phone) { const r = await ev(() => { const b = document.getElementById('bAct').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await p.touchscreen.tap(r[0], r[1]); } else await p.keyboard.press('KeyE'); };
  await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
  await p.goto(BASE + '/pastdue/index.html?pd=1');
  // Chapter 1: the taxi (a cutscene), then the room and dinner
  await until(() => PD.where === 'taxi', 60000); await p.waitForTimeout(2600); await shot('1taxi');
  await until(() => !!document.querySelector('.bub.them'), 60000, false); await p.waitForTimeout(1500); await shot('1phone');
  await line('First time'); await p.waitForTimeout(1200); await shot('1cab');
  if (phone) await p.tap('#skip'); else await p.keyboard.press('KeyX');
  await line('Welcome to Rayan'); await p.waitForTimeout(900); await shot('2welcome');
  console.log('arrive', JSON.stringify(await ev(() => ({ food: PD.room.food.g.visible, door: +PD.room.door.rotation.y.toFixed(2), free: PD.free }))));
  await line('I could get used to this'); await p.waitForTimeout(1500); await shot('3chill');
  await line('So are you Rayan'); await p.waitForTimeout(1500); await shot('4ruf');
  await line('I.m Vox, Rayan.s assistant'); console.log('vox', await ev(() => document.getElementById('dlgN') ? document.getElementById('dlgN').textContent : ''));
  await line('Saffron Table!'); await p.waitForTimeout(900); await shot('5delivery');
  await line('I don.t eat'); await p.waitForTimeout(1500); await shot('6dinner');
  await line('Just for a minute'); await p.waitForTimeout(600); await shot('7doze');
  console.log('clock', await ev(() => pdTime()));
  // Chapter 2: the door, the speakers, the seal
  await until(() => PD.ch === 1 && PD.free && PD.task === 'door', 90000); await p.waitForTimeout(600); await shot('8morning');
  console.log('ch2', JSON.stringify(await st()), await ev(() => localStorage.getItem('pif-pd')));
  await ev(() => { PD.x = -.15; PD.z = 3.8; PD.yaw = Math.PI; }); await p.waitForTimeout(200); await use();
  await until(() => PD.task === 'speakers', 4000, false);
  await ev(() => { PD.x = 3; PD.z = -3.2; PD.yaw = 0; }); await p.waitForTimeout(200); await use();
  await until(() => PD.task !== 'speakers', 4000, false); console.log('lofi off', await ev(() => !PD.lofi));
  await until(() => PD.room.reg.seal.visible, 15000, false); await p.waitForTimeout(1200); await shot('9seal');
  await until(() => PD.free && PD.task === 'hide', 40000);
  // first try: the plan where the lamp is searched (PD.regVar: which place gets only a passing look); stay by it and get seen
  await ev(() => { PD.regVar = 1; PD.x = PD_SPOT[0].x; PD.z = PD_SPOT[0].z; PD.yaw = -Math.PI / 2; IN.sneak = true; });
  await until(() => PD.room.reg.ph === 'search' && PD.room.reg.T > 4, 90000, false); await shot('10search');
  await until(() => !document.getElementById('fail').classList.contains('hide'), 90000, false); await p.waitForTimeout(400); await shot('11seen');
  console.log('seen', JSON.stringify(await st()), await ev(() => document.getElementById('failT').textContent));
  await ev(() => { PD.regVar = 0; });
  await p.click('#fail [data-act="retry"]');
  await until(() => PD.free && PD.task === 'hide' && PD.room.reg.ph === 'wait', 30000, false);
  // second try (the plan where the lamp only gets a passing look): a route that works, played by moving Leo along it at a walking pace
  await ev(() => {
    const R = { start: 2, moves: [[23.2, [[3.8, 2.0], [0, 2.0], [-3.6, 2.2]], 0], [30, [[-2.5, 2.6], [0, 1], [.25, -2.7], [.1, -4.5]], 1]] };
    const sp = PD_SPOT[R.start]; PD.x = sp.x; PD.z = sp.z; PD.yaw = Math.PI / 2; IN.sneak = true; let mi = 0, path = null, lastT = 0;
    const tick = () => {
      const Rg = PD.room.reg, dt = Math.max(0, (Rg.T || 0) - lastT); lastT = Rg.T || 0; // game time, whatever the frame rate
      if (!PD.on || PIF.G.failed || Rg.done) return;
      if (Rg.ph === 'search') {
        if (!path && mi < R.moves.length && Rg.T >= R.moves[mi][0]) { const m = R.moves[mi]; path = m[1].concat([[PD_SPOT[m[2]].x, PD_SPOT[m[2]].z]]); IN.sneak = false; }
        if (path) { const [tx, tz] = path[0], dx = tx - PD.x, dz = tz - PD.z, d = Math.hypot(dx, dz), s = 2.2 * dt; if (d <= s) { PD.x = tx; PD.z = tz; path.shift(); if (!path.length) { path = null; mi++; IN.sneak = true; } } else { PD.x += dx / d * s; PD.z += dz / d * s; PD.yaw = Math.atan2(-dx, -dz); } }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await until(() => PD.room.reg.T > 25 || PIF.G.failed, 200000, false); await shot('12moving');
  await until(() => PD.room.reg.T > 35 || PIF.G.failed, 120000, false); await shot('13hidden');
  await until(() => PD.room.reg.turn || PIF.G.failed, 120000, false);
  console.log('end of search', JSON.stringify(await st()), 'failed', await ev(() => PIF.G.failed));
  await p.waitForTimeout(1500); await shot('14turn');
  // Chapter 3 follows straight on: the red book, the bookshelf, the chase
  await line('red book'); await p.waitForTimeout(2200); await shot('16shelf');
  await until(() => PD.ch === 2 && PD.free && PD.chase && PD.chase.on, 90000); await p.waitForTimeout(500); await shot('17passage');
  // first try: stand still, and an agent reaches him
  await until(() => !document.getElementById('fail').classList.contains('hide'), 60000, false); await p.waitForTimeout(400); await shot('18caught');
  console.log('caught', await ev(() => document.getElementById('failT').textContent), JSON.stringify(await st()));
  await p.click('#fail [data-act="retry"]');
  await until(() => PD.ch === 2 && PD.free && PD.chase && PD.chase.on, 60000, false);
  // second try: along the passage, round the console, swing the rack's door when an agent is close behind, back to the fork and left
  const leg = pts => ev(pts => new Promise(res => {
    let last = PD.chase.T;
    const tick = () => {
      if (!PD.on || PIF.G.failed || !PD.free) return res('stopped');
      const dt = PD.chase.T - last; last = PD.chase.T;
      const [tx, tz] = pts[0], dx = tx - PD.x, dz = tz - PD.z, d = Math.hypot(dx, dz), s = 2.2 * dt;
      PD.yaw = Math.atan2(-dx, -dz);
      if (d <= s) { PD.x = tx; PD.z = tz; pts.shift(); if (!pts.length) return res('ok'); } else { PD.x += dx / d * s; PD.z += dz / d * s; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), pts);
  console.log('to the server room', await leg([[9.6, .3], [10.2, .2], [12.0, .3]]));
  await p.waitForTimeout(600); await shot('19server');
  console.log('round the console', await leg([[12.0, -.38], [14.08, -.38], [14.08, .9]]));
  await until(() => PIF.G.failed || PD.chase.ag.some(a => a.on && a.x > 13.5 && a.z < -.1), 60000, false);
  console.log('rack prompt', await ev(() => { const r = pdPrompt(); return r && r.label; }));
  await use(); await p.waitForTimeout(700); await shot('20rack');
  console.log('after the door', JSON.stringify(await ev(() => ({ rack: PD.room.rackTo, stun: PD.chase.ag.map(a => +a.stun.toFixed(1)), failed: PIF.G.failed }))));
  console.log('back to the fork', await leg([[14.08, 1.02], [12.0, 1.02], [11.9, .3], [10.2, .2]]));
  await p.waitForTimeout(300); await shot('21vance');
  console.log('the courtyard', await leg([[10.2, -1.9], [10.6, -4.0]]));
  await line('balance is zero'); await p.waitForTimeout(600); await shot('22cornered');
  await line('moon gate goes to'); await p.waitForTimeout(600); await shot('23gate');
  await until(() => !document.getElementById('cap').classList.contains('hide') && /Mandalink world/.test(document.getElementById('cap').textContent), 60000); await shot('24through');
  await until(() => PIF.G.mode === 'menu', 90000); await p.waitForTimeout(1200); await shot('25menu');
  console.log('save', await ev(() => localStorage.getItem('pif-pd')), 'menu', await ev(() => document.getElementById('mNewS').textContent));
  console.log('hscroll', await ev(() => document.documentElement.scrollWidth > innerWidth));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
