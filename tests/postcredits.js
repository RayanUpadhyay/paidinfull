const { chromium } = require('playwright');
// Past Due's scene after the credits: Vox wakes in Paid in Full's Dubai and sees the other world in the sky. (The Registry cell is part of the ending now:
// tests/ending.js.) Run with the game served locally, then: node tests/postcredits.js [screenshot-dir] [phone|reduce]
// Plays it to the end (a screenshot at each beat), checks that Vox and the other world are both in frame at the end,
// then plays it again and skips it.
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.', mode = process.argv[3] || '', phone = mode === 'phone';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 960, height: 540 }, hasTouch: phone, isMobile: phone, reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error' && !/vibrate|pointer lock|requestPointerLock/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a);
  const shot = n => p.screenshot({ path: out + '/post_' + (mode ? mode + '_' : '') + n + '.png' });
  const advance = () => phone ? p.touchscreen.tap(195, 300).catch(() => {}) : p.keyboard.press('Enter');
  async function until(fn, ms = 60000, adv = false, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, arg)) return true; if (adv) await advance(); await p.waitForTimeout(150); } throw new Error('timeout: ' + fn.toString().slice(0, 90) + ' ' + JSON.stringify(await ev(() => ({ post: PD.post && { id: PD.post.id, beat: PD.post.beat, stage: PD.post.stage }, where: PD.where, scene: PIF.G.scene, mode: PIF.G.mode })))); }
  const start = async () => {
    await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
    await p.goto(BASE + '/pastdue/index.html?pd=1&ch=4&cp=20');
    // the software renderer draws a frame or two a second: stretch the scenes' clock so the screenshots land mid-move
    if (slow) await ev(() => { PD_POST.ts = 3; });
  };
  let slow = mode !== 'reduce';
  const skip = async () => { if (phone) await p.tap('#skip'); else await p.keyboard.press('KeyX'); };
  const t0 = Date.now();
  // 1. played to the end
  await start();
  await until(() => PD.post && PD.post.id === 1 && PD.where === 'post', 120000);
  await p.waitForTimeout(mode === 'reduce' ? 900 : 2200); await shot('1wake');
  const seen = new Set();
  for (const bt of ['up', 'wide', 'sky', 'end']) {
    await until(b => PD.post && (PD.post.beat === b || PD.post.held), 90000, false, bt);   // (nothing to advance before the last shot)
    if (await ev(b => PD.post.beat === b, bt)) { await shot('1' + bt); seen.add(bt); }
  }
  await until(() => PD.post && PD.post.held, 60000);
  const fr = await ev(() => pdPostFrame());
  console.log('the last shot', JSON.stringify(fr));
  await shot('1end');
  // the one line, over the last shot
  await until(() => !document.getElementById('dlg').classList.contains('hide') && /Leo/.test(document.getElementById('dlgT').textContent), 60000);
  await p.waitForTimeout(600); await shot('1leo');
  const inF = v => v && Math.abs(v[0]) < 1 && Math.abs(v[1]) < 1 && v[2] <= 1;   // (z rounds to 1 for the world, thousands of units off)
  for (const k of ['vox', 'world']) if (!inF(fr[k])) errs.push('FRAME ' + k + ' is out of frame in the last shot ' + JSON.stringify(fr[k]));
  for (const bt of ['up', 'wide', 'sky', 'end']) if (!seen.has(bt)) errs.push('BEAT no screenshot of ' + bt);
  await until(() => PD.post && PD.post.done1, 60000, true);
  // a cut to black
  if (!(await ev(() => document.getElementById('fade').classList.contains('on')))) errs.push('BLACK scene 1 doesn\'t end on black');
  await until(() => PIF.G.mode === 'menu', 60000);
  console.log('played through in', ((Date.now() - t0) / 1000).toFixed(0), 's');
  // 2. skipped: each scene has its own Skip (at the game's own speed)
  slow = false; await start();
  await until(() => PD.post && PD.post.id === 1 && PD.where === 'post' && !document.getElementById('skip').classList.contains('hide'), 120000);
  await p.waitForTimeout(1200); const s1 = Date.now(); await skip();
  await until(() => PD.post && PD.post.done1, 20000, true); console.log('scene 1 skipped in', Date.now() - s1, 'ms');
  await until(() => PIF.G.mode === 'menu', 30000);
  console.log('hscroll', await ev(() => document.documentElement.scrollWidth > innerWidth));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
  process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
