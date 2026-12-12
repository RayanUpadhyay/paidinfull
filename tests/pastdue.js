const { chromium } = require('playwright');
// Past Due, Chapter 1, played through. Run with the game served locally, e.g. python3 -m http.server 8000, then:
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
  const st = () => ev(() => ({ where: PD.where, free: PD.free, obj: PIF.G.obj, scene: PIF.G.scene, hr: +PD.hr.toFixed(2), x: +PD.x.toFixed(2), z: +PD.z.toFixed(2), sit: PD.sit }));
  async function until(fn, ms = 30000, adv = true, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, arg)) return true; if (adv) await p.keyboard.press('Enter'); await p.waitForTimeout(250); } throw new Error('timeout: ' + fn.toString().slice(0, 90) + ' ' + JSON.stringify(await st())); }
  const shot = n => p.screenshot({ path: out + '/pd_' + (mode ? mode + '_' : '') + n + '.png' });
  await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
  await p.goto(BASE + '/pastdue/index.html?pd=1');
  await until(() => PD.where === 'taxi', 60000); await p.waitForTimeout(2600); await shot('1taxi');
  await until(() => !!document.querySelector('.bub.them'), 60000, false); await p.waitForTimeout(1500); await shot('1phone');
  await until(() => /First time/.test(document.getElementById('dlgT').textContent), 90000, true); await p.waitForTimeout(1500); await shot('1cab');
  await p.keyboard.press('KeyX');
  await until(() => PD.where === 'lobby' && PD.free, 90000); await p.waitForTimeout(800); await shot('2lobby');
  console.log('lobby', JSON.stringify(await st()));
  // walk to the lift and call it, step in, press 7
  await ev(() => { PD.x = 0; PD.z = -3.4; PD.yaw = 0; PD.pitch = 0; }); await p.waitForTimeout(300); await shot('3lift');
  await p.keyboard.press('KeyE'); await until(() => PD.lobby.open > .95, 8000, false);
  await ev(() => { PD.x = 0; PD.z = -5.8; PD.yaw = Math.PI; }); await p.waitForTimeout(200); await p.keyboard.press('KeyE');
  await until(() => !document.getElementById('panel').classList.contains('hide'), 4000, false); await shot('4panel');
  await p.click('[data-pdf="4"]'); await p.waitForTimeout(300); await p.click('[data-pdf="7"]');
  await until(() => PD.where === 'room' && PD.free, 30000); await p.waitForTimeout(600); await shot('5hall');
  // up to the yellow door: Rayan's character knocks and opens it
  await ev(() => { PD.x = 0; PD.z = 7; PD.yaw = 0; });
  await until(() => PIF.G.scene, 5000, false); await p.waitForTimeout(500); await shot('6knock');
  await until(() => PD.free && PD.clockOn, 40000); console.log('room', JSON.stringify(await st()));
  await ev(() => { PD.x = 0; PD.z = 3.4; PD.yaw = 0; PD.pitch = 0; }); await p.waitForTimeout(1500); await shot('7room');
  // what the site lets you click: the lights, lo-fi, a record, the build corner, a challenge, a drawer, the papers, a section
  const R = await ev(() => ({ door: !!PD.room.door, arm: !!PD.room.arm, vinyl: !!PD.room.vinyl, sky: !!PD.room.sky, clock: !!PD.room.clockHand, beam: !!PD.room.beam, dust: !!PD.room.dust, stars: !!PD.room.starM && !!PD.room.starP, bulb: !!PD.room.bulb, toggle: !!PD.room.toggle, rsun: !!PD.room.lights.rsun, lamp: !!PD.room.lights.lamp, pend: !!PD.room.lights.pend, build: PD.room.build.ims.length + '/' + PD.room.build.list, marks: PD.room.marks.length, drw: PD.room.drw.filter(d => d.g).length }));
  console.log('found', JSON.stringify(R));
  await ev(() => { pdAct({ k: 'speakers' }); pdAct({ k: 'crate' }); pdAct({ k: 'rufchal' }); }); await p.waitForTimeout(400);
  await ev(() => { const B = PD.room.build, S = B.n * B.c; for (let k = 0; k < 3; k++) pdBuild(B.g.localToWorld(new (R3.T3.Vector3)(-S / 2 + 3.5 * B.c, .02, -S / 2 + 3.5 * B.c))); });
  await p.waitForTimeout(2200); const nb = await ev(() => PD.room.build.list); console.log('blocks', nb);
  await ev(() => { PD.x = -3.2; PD.z = 2.6; PD.yaw = Math.PI * .75; PD.pitch = -.5; }); await p.waitForTimeout(600); await shot('8build');
  await ev(() => { pdAct({ k: 'drw:0' }); PD.x = -2.4; PD.z = -2.6; PD.yaw = 0; PD.pitch = -.7; }); await p.waitForTimeout(900); await shot('9drawer');
  await ev(() => pdAct({ k: 'drwi:0:1' })); await p.waitForTimeout(300); const card = await ev(() => document.getElementById('panelB').textContent); console.log('card', card.slice(0, 80)); await shot('10card');
  await ev(() => document.querySelector('#panelB [data-act="close"]').click());
  await ev(() => pdAct({ k: 'paper2board' })); await p.waitForTimeout(200); await ev(() => document.querySelector('#panelB [data-act="close"]').click());
  await ev(() => pdAct({ k: 'sec:about' })); await p.waitForTimeout(200); console.log('about', (await ev(() => document.getElementById('panelB').textContent)).slice(0, 60)); await ev(() => document.querySelector('#panelB [data-act="close"]').click());
  // the crosshair over the turntable names it
  await ev(() => { PD.x = 2.95; PD.z = -2.9; PD.yaw = 0; PD.pitch = -.75; }); await p.waitForTimeout(500); console.log('tip', await ev(() => document.getElementById('pdTip').textContent));
  await ev(() => pdAct({ k: 'switch' })); await ev(() => { PD.hr = 21.5; PD.x = 0; PD.z = 3.4; PD.yaw = 0; PD.pitch = .25; }); await p.waitForTimeout(1500); await shot('11night');
  await ev(() => { PD.pitch = 1.25; }); await p.waitForTimeout(800); await shot('11stars'); console.log('stars', await ev(() => [PD.room.starM && PD.room.starM.opacity, PD.room.starP && PD.room.starP.opacity, PD.room.door.matrixAutoUpdate]));
  await ev(() => pdAct({ k: 'switch' }));
  await ev(() => { PD.x = 3.6; PD.z = 2.9; PD.yaw = -Math.PI / 2; PD.pitch = 0; }); await p.waitForTimeout(800); await shot('12window');
  // past midnight: it yawns, Leo sits on the beanbag and dozes off
  await ev(() => { PD.hr = 23.99; }); await until(() => /beanbag/.test(PIF.G.obj), 15000, false); console.log('late', JSON.stringify(await st()));
  await ev(() => { PD.x = -.9; PD.z = -2.6; PD.yaw = 0; }); await p.waitForTimeout(300); await p.keyboard.press('KeyE');
  await until(() => PIF.G.scene, 4000, false); await p.waitForTimeout(800); await shot('13doze');
  await until(() => PIF.G.mode === 'menu', 60000); await p.waitForTimeout(1200); await shot('14menu');
  console.log('save', await ev(() => localStorage.getItem('pif-pd')));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
