const { chromium } = require('playwright');
// Paid in Full's teaser after the credits: everyone notices something, reacts, and goes mid-reaction.
// Run with the game served locally, then: node tests/teaser.js [screenshot-dir] [reduce|phone]
// Checks that each person reacts before they go, that each leaves the thing they held, that it ends on Leo's
// undelivered text to Noor, how long it takes, and that X skips it.
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.', mode = process.argv[3] || '', phone = mode === 'phone';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 960, height: 540 }, hasTouch: phone, isMobile: phone, reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/vibrate/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a);
  const shot = n => p.screenshot({ path: out + '/tz_' + (mode ? mode + '_' : '') + n + '.png' });
  const start = async () => {
    await p.goto(BASE + '/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
    await p.goto(BASE + '/index.html');
    await p.waitForFunction(() => typeof postCredits === 'function' && window.PIF && PIF.G);
    // a sampler: when each person first reacts, and when they go
    await ev(() => {
      window.__tz = { log: [], seen: new Map() };
      const tick = () => {
        requestAnimationFrame(tick);
        // headless rendering of the city is slow (a few frames a second), so run game time faster while it plays
        if (PIF.G.post && !PIF.G.card) PIF.G.slow = 6;
        for (const n of PIF.G.npcs || []) {
          let r = __tz.seen.get(n); if (!r) { r = { who: n.look.name, rx: null, rxAt: 0, goneAt: 0 }; __tz.seen.set(n, r); __tz.log.push(r); }
          if (n.rx && !r.rx) { r.rx = n.rx; r.rxAt = performance.now(); }
          if (n.hidden && !r.goneAt) r.goneAt = performance.now();
        }
      };
      requestAnimationFrame(tick);
    });
    await ev(() => { postCredits(); });
  };
  // 1. played through
  await start(); const t0 = Date.now(); const shots = new Set();
  while (Date.now() - t0 < 240000) {
    const s = await ev(() => ({ post: PIF.G.post, card: PIF.G.card, rx: (PIF.G.npcs || []).filter(n => n.rx && !n.hidden).map(n => n.look.name + ':' + n.rx), dlg: !document.getElementById('dlg').classList.contains('hide') || !document.getElementById('phHint').classList.contains('hide') && !document.getElementById('phone').classList.contains('hide') }));
    for (const r of s.rx) if (!shots.has(r)) { shots.add(r); await shot('rx_' + r.replace(/[^a-z:]/gi, '').replace(':', '_')); }
    if (s.card === 'alone' && !shots.has('alone')) { await p.waitForTimeout(2500); shots.add('alone'); await shot('alone'); }
    if (s.dlg) await p.keyboard.press('Enter');
    if (!s.post) break;
    await p.waitForTimeout(150);
  }
  const took = (Date.now() - t0) / 1000;
  if (await ev(() => PIF.G.post)) errs.push('STUCK still playing after 240 s: ' + JSON.stringify(await ev(() => ({ card: PIF.G.card, scene: PIF.G.scene, phone: !!document.querySelector('#phone:not(.hide)'), tease: !$('pdtease').classList.contains('hide') }))));
  const log = await ev(() => __tz.log.map(r => ({ who: r.who, rx: r.rx, gone: !!r.goneAt, order: r.rxAt && r.goneAt ? r.goneAt - r.rxAt : null })));
  const drops = await ev(() => (PIF.G.drops || []).map(d => d.kind));
  console.log('teaser took', took.toFixed(0), 's'); console.log(JSON.stringify(log)); console.log('drops', JSON.stringify(drops));
  if (log.length < 7) errs.push('PEOPLE expected 7, saw ' + log.length);
  for (const r of log) { if (!r.gone) errs.push('GONE ' + r.who + ' never went'); if (!r.rx) errs.push('REACT ' + r.who + ' went without reacting'); else if (r.order != null && r.order < 0) errs.push('ORDER ' + r.who + ' went before reacting'); }
  for (const k of ['keys', 'phone', 'cup', 'glasses', 'book']) if (!drops.includes(k)) errs.push('DROP no ' + k + ' left behind');
  if (!shots.has('alone')) errs.push('TEXT never reached Leo and the undelivered text');
  // 2. X skips it
  await start();
  await p.waitForFunction(() => PIF.G.post && (PIF.G.npcs || []).length > 0, null, { timeout: 60000 });
  await p.waitForTimeout(1500); const s0 = Date.now();
  for (let i = 0; i < 90 && await ev(() => PIF.G.post); i++) { if (phone) { const sk = await p.$('#skip:not(.hide)'); if (sk) await sk.tap().catch(() => {}); else await p.touchscreen.tap(195, 420); await p.waitForTimeout(700); continue; }
    await p.keyboard.down('KeyX'); await p.waitForTimeout(700); await p.keyboard.up('KeyX'); await p.keyboard.down('Enter'); await p.waitForTimeout(700); await p.keyboard.up('Enter'); }
  if (await ev(() => PIF.G.post)) errs.push('SKIP X did not end it'); else console.log('skipped in', Date.now() - s0, 'ms');
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
