const { chromium } = require('playwright');
// Past Due's Scenes list: every cutscene, replayed from the title screen.
// Run with the game served locally, then: node tests/scenes.js [screenshot-dir] [phone|reduce]
// Unlocks every scene, replays each one (the first ones in each chapter are watched to the end, the rest are skipped
// with X once they're playing), then Watch all for three of them, and checks after each one that it came back to the
// Scenes list and that nothing saved changed: the save, the checkpoint, the settings, nothing but the list of scenes.
// SCENES=c4-arm,c5-grip runs just those.
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.', mode = process.argv[3] || '', phone = mode === 'phone';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 960, height: 540 }, hasTouch: phone, isMobile: phone, reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error' && !/vibrate|pointer lock|requestPointerLock/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a);
  const shot = n => p.screenshot({ path: out + '/scenes_' + (mode ? mode + '_' : '') + n + '.png' });
  async function until(fn, ms = 60000, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, arg)) return true; await p.waitForTimeout(200); } return false; }
  const state = () => ev(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== 'pif-pd-scenes') o[k] = localStorage.getItem(k); } return o; });
  // back on the title screen, with the Scenes list open (a function run in the page)
  const atList = () => PIF.G.mode === 'menu' && !PD.rp && !document.getElementById('panel').classList.contains('hide') && !!document.querySelector('#panelB h3') && document.querySelector('#panelB h3').textContent === 'Scenes';
  // a real click or tap; if the panel is still sliding in, wait for it and try again
  const press = async (sel) => {
    for (let i = 0; i < 4; i++) {
      try { if (phone) await p.tap(sel, { timeout: 6000 }); else await p.click(sel, { timeout: 6000 }); return; }
      catch (e) { if (i === 3) throw e; await p.waitForTimeout(800); await ev(s2 => { const el = document.querySelector(s2); if (el) el.scrollIntoView({ block: 'center' }); }, sel); }
    }
  };

  await p.goto(BASE + '/pastdue/index.html');
  const key = await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); return 'ok'; });
  await p.reload(); await until(() => typeof PD_SCN !== 'undefined' && PIF.G.mode === 'menu', 30000);
  const ids = await ev(() => PD_SCN.map(r => r[0]));
  // a save in the middle of Chapter 3, with settings changed, that a replay mustn't touch
  await ev(() => { store.set('pd', { ch: 2, cp: 1, started: true, done: false, ch1: true, ch2: true }); store.set('pd-diff', 'story'); });

  // 1. nothing seen: every row is Locked, with no titles, and there's no Watch all
  await press('[data-act="pdscenes"]'); await p.waitForTimeout(400);
  const none = await ev(() => ({ rows: document.querySelectorAll('#pdScl .chb').length, locked: [...document.querySelectorAll('#pdScl .chb')].filter(b => b.disabled && b.textContent === 'Locked').length, all: !!document.querySelector('[data-act="pdscall"]'), text: document.getElementById('pdScl').textContent }));
  if (none.rows !== ids.length || none.locked !== ids.length || none.all) errs.push('LOCKED ' + JSON.stringify(none).slice(0, 200));
  for (const t of await ev(() => PD_SCN.map(r => r[2]))) if (none.text.includes(t) && !/^Past Due$|^Prologue$/.test(t)) errs.push('SPOILER locked list shows ' + t);
  await shot('0locked');
  await ev(() => document.querySelector('#panel [data-act="close"]').click());

  // 2. half seen: only those have titles
  await ev(a => store.set('pd-scenes', a), ids.filter((_, i) => i % 2 === 0));
  await press('[data-act="pdscenes"]'); await p.waitForTimeout(400);
  const half = await ev(() => [...document.querySelectorAll('#pdScl .chb')].map(b => b.disabled ? 0 : 1).join(''));
  if (half !== ids.map((_, i) => i % 2 === 0 ? 1 : 0).join('')) errs.push('HALF ' + half);
  await shot('1half');
  // keyboard: the arrow keys move through the unlocked rows, Enter plays one (checked by its focus)
  if (!phone) { await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); const f = await ev(() => document.activeElement && document.activeElement.dataset.act); if (!/^pdsc:/.test(f || '')) errs.push('KEYS focus is ' + f); }
  const wide = await ev(() => document.documentElement.scrollWidth - window.innerWidth);
  if (wide > 0) errs.push('WIDTH the page scrolls sideways by ' + wide + 'px');
  await ev(() => document.querySelector('#panel [data-act="close"]').click());

  // 3. everything seen
  await ev(a => store.set('pd-scenes', a), ids);
  const before = await state(), seenBefore = await ev(() => JSON.stringify(store.get('pd-scenes', [])));
  await press('[data-act="pdscenes"]'); await p.waitForTimeout(400); await shot('2all');
  const only = (process.env.SCENES || '').split(',').filter(Boolean);
  const watch = new Set(['pro-title', 'c2-still', 'c4-between', 'c5-down']);
  const res = [];
  for (const id of only.length ? only : ids) {
    const t0 = Date.now();
    if (!(await ev(atList))) { await ev(() => { if (!document.querySelector('#panelB h3') || document.querySelector('#panelB h3').textContent !== 'Scenes') pdMenuAct('pdscenes'); }); }
    await ev(i => document.querySelector(`[data-act="pdsc:${i}"]`).scrollIntoView({ block: 'center' }), id);
    await press(`[data-act="pdsc:${id}"]`);
    const live = await until(i => PD.rp && PD.rp.id === i && PD.rp.live, 150000, id);
    if (!live) { errs.push('LIVE ' + id + ' never started ' + JSON.stringify(await ev(() => ({ rp: PD.rp, where: PD.where, ch: PIF.G.ch, cp: PIF.G.cp, obj: PIF.G.obj })))); await ev(() => showMenu()); res.push(id + ' x'); continue; }
    const tl = Date.now();
    // it's playing as a scene: letterboxed, the cover gone
    await p.waitForTimeout(watch.has(id) ? 400 : 1600);
    const look = await ev(() => ({ cine: document.body.classList.contains('cine') || !document.getElementById('chap').classList.contains('hide'), cov: !document.getElementById('pdRpCov').classList.contains('hide') }));
    if (look.cov) errs.push('COVER still up in ' + id);
    if (id === ids[1] || id === 'c3-deadend' || id === 'c5-run' || id === 'p-vox') await shot('3' + id);
    if (watch.has(id)) {
      // watched like a player: a line waiting for its "more" arrow gets a click or a tap, as in the game
      let ended = false;
      for (const te = Date.now(); Date.now() - te < 120000;) {
        const s = await ev(() => ({ end: !PD.rp || !PD.rp.live, more: !document.getElementById('dlg').classList.contains('hide') && !document.getElementById('dlgMore').classList.contains('hide') }));
        if (s.end) { ended = true; break; }
        if (s.more) { const vp = p.viewportSize(); if (phone) await p.touchscreen.tap(vp.width / 2, vp.height * .4); else await p.mouse.click(vp.width / 2, vp.height * .4); }
        await p.waitForTimeout(300);
      }
      if (!ended) errs.push('END ' + id + ' never ended');
    }
    else { if (phone) await p.tap('#skip').catch(() => p.keyboard.press('KeyX')); else await p.keyboard.press('KeyX'); }
    if (!(await until(atList, 60000))) { errs.push('BACK ' + id + ' didn\'t come back to the list'); await ev(() => showMenu()); }
    const now = await state();
    if (JSON.stringify(now) !== JSON.stringify(before)) errs.push('STATE ' + id + ' changed the save: ' + JSON.stringify(now).slice(0, 300));
    res.push(id + ' ' + ((tl - t0) / 1000).toFixed(0) + '+' + ((Date.now() - tl) / 1000).toFixed(0) + 's');
    console.log(res[res.length - 1]);
  }
  // 4. Watch all, from three seen scenes: they play in order and it comes back to the list
  if (!only.length) {
    await ev(() => store.set('pd-scenes', ['c2-knock', 'c1-welcome', 'c3-shelf']));
    await ev(() => pdMenuAct('pdscenes')); await p.waitForTimeout(300);
    await press('[data-act="pdscall"]');
    const order = [];
    for (let k = 0; k < 3; k++) {
      if (!(await until(o => PD.rp && PD.rp.live && !o.includes(PD.rp.id), 150000, order))) { errs.push('WATCHALL stuck after ' + order.join(',')); break; }
      order.push(await ev(() => PD.rp.id)); await p.waitForTimeout(800);
      if (phone) await p.tap('#skip').catch(() => p.keyboard.press('KeyX')); else await p.keyboard.press('KeyX');
    }
    if (order.join(',') !== 'c1-welcome,c2-knock,c3-shelf') errs.push('WATCHALL order ' + order.join(','));
    if (!(await until(atList, 60000))) errs.push('WATCHALL didn\'t come back to the list');
    console.log('watch all', order.join(' → '));
    await ev(s => store.set('pd-scenes', JSON.parse(s)), seenBefore);
    // and Quit to title from the pause menu in the middle of one goes back to the list too
    await ev(() => pdMenuAct('pdsc:c1-dinner'));
    await until(() => PD.rp && PD.rp.live, 150000);
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    const rs = await ev(() => { const r = document.querySelector('#pause [data-act="restart"]'); return r ? getComputedStyle(r).display : 'none'; });
    if (rs !== 'none') errs.push('PAUSE restart from checkpoint shows during a replay');
    await ev(() => document.querySelector('#pause [data-act="quit"]').click());
    if (!(await until(atList, 30000))) errs.push('QUIT didn\'t come back to the list');
    const now = await state(); if (JSON.stringify(now) !== JSON.stringify(before)) errs.push('STATE quit changed the save');
  }
  const seenAfter = await ev(() => JSON.stringify(store.get('pd-scenes', [])));
  if (seenAfter !== seenBefore) errs.push('SEEN the list of seen scenes changed');
  console.log('scenes', res.length, 'of', ids.length);
  console.log('ERRS', JSON.stringify(errs, null, 1));
  await b.close();
  process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
