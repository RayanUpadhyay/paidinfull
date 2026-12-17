const { chromium } = require('playwright');
// Past Due's two scenes after the credits: Vox in the broken Dubai, and Wukong in the Registry's cell.
// Run with the game served locally, then: node tests/postcredits.js [screenshot-dir] [phone|reduce]
// Plays both to the end (a screenshot at each beat of the pull-back and each stage of Wukong's change), checks that Vox,
// Dubai and Prime are all in frame at the end of the pull-back, then plays them again and skips each one.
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
  await until(() => !document.getElementById('dlg').classList.contains('hide') && /Leo/.test(document.getElementById('dlgT').textContent), 60000);
  await p.waitForTimeout(600); await shot('1leo');
  const seen = new Set();
  for (const bt of ['street', 'city', 'island', 'prime']) {
    await until(b => PD.post && (PD.post.beat === b || PD.post.held), 90000, true, bt);
    if (await ev(b => PD.post.beat === b, bt)) { await shot('1' + bt); seen.add(bt); }
  }
  await until(() => PD.post && PD.post.held, 60000);
  const fr = await ev(() => pdPostFrame());
  console.log('end of the pull-back', JSON.stringify(fr));
  await shot('1end');
  const inF = v => v && Math.abs(v[0]) < 1 && Math.abs(v[1]) < 1 && v[2] < 1;
  for (const k of ['vox', 'isl', 'spire', 'prime', 'primeWaist']) if (!inF(fr[k])) errs.push('FRAME ' + k + ' is out of frame at the end of the pull-back ' + JSON.stringify(fr[k]));
  for (const bt of ['street', 'city', 'island', 'prime']) if (!seen.has(bt)) errs.push('BEAT no screenshot of ' + bt);
  await until(() => PD.post && PD.post.done1, 60000);
  // a cut to black
  if (!(await ev(() => document.getElementById('fade').classList.contains('on')))) errs.push('BLACK scene 1 doesn\'t end on black');
  await until(() => PD.post && PD.post.id === 2 && PD.where === 'post', 60000);
  await p.waitForTimeout(mode === 'reduce' ? 700 : 2400); await shot('2cell');
  const st = new Set();
  for (const sg of ['fillet', 'staff', 'mid', 'giant', 'look']) {
    if (sg === 'fillet') { await until(() => PD.post.cell && PD.post.cell.filC.material.opacity > .6 || PD.post.done2, 90000); }
    await until(s => PD.post && (PD.post.stage === s || PD.post.done2), 90000, false, sg);
    if (sg === 'staff') { await p.waitForTimeout(mode === 'reduce' ? 400 : 6000); }
    if (sg === 'mid') { await p.waitForTimeout(mode === 'reduce' ? 600 : 6500); }
    if (sg === 'giant') { await p.waitForTimeout(mode === 'reduce' ? 900 : 9000); }
    if (sg === 'look') { await until(() => !document.getElementById('pdSage').classList.contains('hide') || PD.post.done2, 30000); await p.waitForTimeout(700); }
    if (await ev(s => PD.post.stage === s && !PD.post.done2, sg)) { await shot('2' + sg); st.add(sg); }
    if (sg === 'look') { const h = await ev(() => PD.post.cell ? +(PD.post.cell.F.h).toFixed(2) : 0); console.log('giant height', h, 'm, Leo x', (h / 1.76).toFixed(2)); if (h / 1.76 < 2.5 || h / 1.76 > 3.05) errs.push('GIANT height ' + h); }
  }
  // early shots for the chibi stage come from the first part of the scene; check the first stage was the chibi
  for (const sg of ['fillet', 'staff', 'mid', 'giant', 'look']) if (!st.has(sg)) errs.push('STAGE no screenshot of ' + sg);
  await until(() => PD.post && PD.post.done2, 60000);
  if (!(await ev(() => document.getElementById('fade').classList.contains('on')))) errs.push('BLACK scene 2 doesn\'t end on black');
  await until(() => PIF.G.mode === 'menu', 60000);
  console.log('played through in', ((Date.now() - t0) / 1000).toFixed(0), 's');
  // 2. skipped: each scene has its own Skip (at the game's own speed)
  slow = false; await start();
  await until(() => PD.post && PD.post.id === 1 && PD.where === 'post' && !document.getElementById('skip').classList.contains('hide'), 120000);
  await p.waitForTimeout(1200); const s1 = Date.now(); await skip();
  await until(() => PD.post && PD.post.done1, 20000, true); console.log('scene 1 skipped in', Date.now() - s1, 'ms');
  await until(() => PD.post && PD.post.id === 2 && PD.where === 'post' && !document.getElementById('skip').classList.contains('hide'), 30000);
  if (await ev(() => PD.post.done2)) errs.push('SKIP the first skip skipped the second scene too');
  await p.waitForTimeout(1200); const s2 = Date.now(); await skip();
  await until(() => PD.post && PD.post.done2, 20000, true); console.log('scene 2 skipped in', Date.now() - s2, 'ms');
  await until(() => PIF.G.mode === 'menu', 30000);
  console.log('hscroll', await ev(() => document.documentElement.scrollWidth > innerWidth));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
  process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
