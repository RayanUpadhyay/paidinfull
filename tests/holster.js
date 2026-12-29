// Holstering: Leo can put the gun away at any point and draw it again, in every chapter that gives him one, on a
// keyboard (H) and on touch (the Holster button), in a cutscene too, and he walks past Kesar with it holstered.
// node tests/holster.js   (with the game served at BASE, default http://localhost:8000)
const { open, BASE } = require('./lib');
const res = []; const check = (name, ok, info) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(info)); };
const W = () => ({ wpn: PIF.P.wpn, has: PIF.P.gun.has, mag: PIF.P.gun.mag, vm: !!(PIF.R3.vmGun && PIF.R3.vmGun.visible && PIF.R3.vmGun.parent && PIF.R3.vmGun.parent.visible), scene: PIF.G.scene });
const playing = () => { if (PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card && PIF.P.gun.has && PIF.P.mode === 'car') exitCar(); return PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card && !!PIF.G.obj && PIF.P.gun.has && PIF.P.mode === 'foot'; };
(async () => {
  const only = process.env.ONLY;
  // every chapter with a gun, by key: holster, nothing fires, draw again
  if (only !== 'pd') for (const [ch, cp] of [[1, 2], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0]]) {
    const T = await open(), { p, ev } = T;
    try {
      await T.start('ch=' + ch + '&cp=' + cp); await T.until(playing, 150000);
      await ev(() => { PIF.P.wpn = 'gun'; }); await p.waitForTimeout(300);
      await p.keyboard.press('KeyH'); await p.waitForTimeout(400); const a = await ev(W);
      await ev(() => { PIF.IN.fire = false; }); await p.mouse.down(); await p.waitForTimeout(250); await p.mouse.up(); await p.waitForTimeout(300); const b = await ev(W);
      await p.keyboard.press('KeyH'); await p.waitForTimeout(400); const c = await ev(W);
      check('chapter ' + ch + ' holster', a.wpn === 'none' && !a.vm && b.mag === a.mag && c.wpn === 'gun', { a, b, c });
    } catch (e) { check('chapter ' + ch + ' holster', false, { err: e.message.slice(0, 200) }); }
    if (T.errs.length) check('chapter ' + ch + ' errors', false, T.errs.slice(0, 3));
    await T.b.close();
  }
  // in a cutscene: H still puts it away (Chapter 8 opens on one)
  { const T = await open(), { p, ev } = T;
    await T.start('ch=8'); await T.until(() => PIF.G.scene && PIF.P.gun.has, 90000, false);
    await ev(() => { PIF.P.wpn = 'gun'; }); await p.keyboard.press('KeyH'); await p.waitForTimeout(400); const a = await ev(W);
    check('holster during a scene', a.scene && a.wpn === 'none', a); await T.b.close(); }
  // touch, at 390 px: the Holster button shows, puts it away, and reads Draw
  { const T = await open({ touch: true, viewport: { width: 390, height: 844 } }), { p, ev } = T;
    await T.start('ch=8&cp=4'); await T.until(playing, 120000);
    await ev(() => { PIF.P.wpn = 'gun'; }); await p.waitForTimeout(400);
    const box = await ev(() => { const b = document.getElementById('bHol'); if (!b || b.classList.contains('hide')) return null; const r = b.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2, r.right <= innerWidth] : null; });
    let a = null; if (box) { await p.touchscreen.tap(box[0], box[1]); await p.waitForTimeout(400); a = await ev(() => Object.assign({ label: document.getElementById('bHolL').textContent }, { wpn: PIF.P.wpn })); }
    check('touch Holster button', !!box && box[2] && a && a.wpn === 'none' && a.label === 'Draw', { box, a });
    await p.screenshot({ path: (process.env.OUT || '.') + '/holster_touch.png' }); await T.b.close(); }
  // the standoff: holstered, Leo walks past Kesar and Kesar is spared
  { const T = await open(), { p, ev } = T;
    await T.start('ch=8&cp=4'); await T.until(playing, 120000);
    await ev(() => { PIF.P.wpn = 'gun'; }); await p.keyboard.press('KeyH'); await p.waitForTimeout(300);
    await ev(() => { const k = PIF.G.npcs.find(n => n.look === LOOK.kesar); PIF.P.x = k.x + 20; PIF.P.y = k.y + 10; }); const r = { ok: true }; await T.until(() => PIF.G.flags.kesar === 'spared' || PIF.G.cp >= 5, 60000);
    check('walk past Kesar holstered', (await ev(() => PIF.G.flags.kesar)) === 'spared', { walk: r.ok, wpn: await ev(() => PIF.P.wpn), st: await T.st() }); await T.b.close(); }
  // Past Due's siege (chapter 5): H puts Wukong's rifle away (no shots, no rifle in view), the trigger draws it again
  // without firing, and on touch the Holster button does the same
  for (const touch of [false, true]) {
    const T = await open(touch ? { touch: true, viewport: { width: 390, height: 844 } } : {}), { p, ev } = T, name = 'Past Due siege holster' + (touch ? ', touch' : '');
    try {
      await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
      await p.goto(BASE + '/pastdue/index.html?pd=1&ch=4');
      await T.until(() => typeof PD !== 'undefined' && PD.ch === 4 && PD.free && PD.sg && PD.sg.on && PD.sg.mode === 'gun' && !PIF.G.scene, 300000);
      const S = () => ev(() => { const S = PD.sg, A = S.g[S.have[S.gun]]; return { hol: !!S.hol, mag: A.mag, vm: S.vm.G.rifle.visible, am: document.getElementById('sgAmV').textContent }; });
      const tap = async (k) => { const r = await ev(k => { const b = document.querySelector('#sgTb [data-sg="' + k + '"]'); if (!b) return null; const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, q.width > 0 && q.right <= innerWidth && q.bottom <= innerHeight]; }, k); if (r) await p.touchscreen.tap(r[0], r[1]); return r; };
      let box = null; if (touch) { await ev(() => { PIF.IN.touch = true; document.body.classList.add('touch'); }); await p.waitForTimeout(500); } // the waits above press Enter, which switches the game to keys
      // on a phone every siege button is on top (the look pad, #touch, once covered all of them) and can be pressed
      if (touch) { const cov = await ev(() => [...document.querySelectorAll('#sgTb button, .sgp')].filter(b => b.getBoundingClientRect().width > 0).map(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return b.contains(e) ? '' : (b.dataset.sg || 'pw' + b.dataset.pw) + ' under ' + (e.id || e.className); }).filter(Boolean)); check('Past Due siege buttons on top, touch', !cov.length, cov); }
      if (touch) box = await tap('hol'); else await p.keyboard.press('KeyH');
      await p.waitForTimeout(400); const a = await S();
      if (touch) { await ev(() => { const b = document.querySelector('#sgTb [data-sg="fire"]'), o = { pointerId: 7, pointerType: 'touch', bubbles: true, cancelable: true }; b.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => b.dispatchEvent(new PointerEvent('pointerup', o)), 160); }); await p.waitForTimeout(250); } // a finger's press lasts a few frames; Playwright's tap is down and up in one
      else { await p.keyboard.down('KeyF'); await p.waitForTimeout(200); await p.keyboard.up('KeyF'); }
      await p.waitForTimeout(400); const b = await S();
      check(name, a.hol && !a.vm && /Holstered/.test(a.am) && !b.hol && b.mag === a.mag && (!touch || (box && box[2])), { a, b, box });
      if (touch) await p.screenshot({ path: (process.env.OUT || '.') + '/holster_pd_touch.png' });
    } catch (e) { check(name, false, { err: e.message.slice(0, 200) }); }
    if (T.errs.length) check(name + ' errors', false, T.errs.slice(0, 3));
    await T.b.close();
  }
  const bad = res.filter(x => !x).length; console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
