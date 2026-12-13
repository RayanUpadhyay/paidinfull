const { chromium } = require('playwright');
// Past Due, Chapters 1 to 5, played through. Run with the game served locally, e.g. python3 -m http.server 8000, then:
// node tests/pastdue.js [screenshot-dir] [phone|reduce] [5]
// A third argument of 5 starts at Chapter 5 instead of playing Chapters 1 to 4 first.
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.', mode = process.argv[3] || '', from5 = process.argv[4] === '5';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = mode === 'phone';
  const p = await b.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 960, height: 540 }, hasTouch: phone, isMobile: phone, reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error' && !/vibrate|pointer lock|requestPointerLock/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a);
  const st = () => ev(() => ({ ch: PD.ch, where: PD.where, free: PD.free, task: PD.task, obj: PIF.G.obj, scene: PIF.G.scene, hr: +PD.hr.toFixed(2), x: +PD.x.toFixed(2), z: +PD.z.toFixed(2), hid: PD.hid, ph: PD.room && PD.room.reg.ph, T: PD.room && +(PD.room.reg.T || 0).toFixed(1) }));
  async function until(fn, ms = 30000, adv = true, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, arg)) return true; if (adv) await advance(); await p.waitForTimeout(250); } throw new Error('timeout: ' + fn.toString().slice(0, 90) + ' ' + JSON.stringify(await st())); }
  const RM_WAIT = mode === 'reduce' ? 300 : 1800;
  const shot = n => p.screenshot({ path: out + '/pd_' + (mode ? mode + '_' : '') + n + '.png' });
  // wait for a line of dialogue; read on only past a line that has finished showing, so the one we want can't be skipped
  async function line(re) { const t0 = Date.now(); let k = 0; while (Date.now() - t0 < 150000) { const r = await ev(r => { const on = !document.getElementById('dlg').classList.contains('hide'); return { hit: on && new RegExp(r).test(document.getElementById('dlgT').textContent), done: on && !document.getElementById('dlgMore').classList.contains('hide'), other: !on && PIF.G.scene }; }, re); if (r.hit) return; if ((r.done && ++k % 4 === 0) || (r.other && ++k % 12 === 0)) await advance(); await p.waitForTimeout(100); } throw new Error('line timeout ' + re + ' ' + JSON.stringify(await st())); }
  // on a phone, read on by tapping the screen (a key press would switch the game to keyboard controls)
  const advance = () => phone ? p.touchscreen.tap(195, 300).catch(() => {}) : p.keyboard.press('Enter');
  // on a phone, tap the Use button where it is, as a finger would (its pulse when lit can upset Playwright's own checks)
  const use = async () => { if (phone) { const r = await ev(() => { const b = document.getElementById('bAct').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await p.touchscreen.tap(r[0], r[1]); } else await p.keyboard.press('KeyE'); };
  await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
  await p.goto(BASE + '/pastdue/index.html' + (from5 ? '?pd=1&ch=4' : '?pd=1'));
  // Chapter 5's combat solver. It runs in the page every frame and plays through the game's own inputs (the stick, the
  // touch buttons' flags in PD.sg.tin), the way a player would: it moves, aims, fires, reloads, swaps, uses Wukong's
  // powers and fights Vance with its fists. `idle` makes it stand still and do nothing, to be Downed on purpose.
  const botStart = () => ev(() => {
    if (window.__bot) return;
    const B = window.__bot = { mode: 'play', path: [], log: [], pt: 0, mv: [0, 0], lastPw: 0, stuck: 0, best: 1e9, bt: 0 };
    const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const aimAt = (x, y, z) => { const dx = x - PD.x, dz = z - PD.z, ey = PD.eye + (PD.gy || 0); PD.yaw = Math.atan2(-dx, -dz); PD.pitch = Math.atan2(y - ey, Math.hypot(dx, dz)); };
    const stick = (wx, wz, sp) => {
      if (wx == null) { STK.id = null; STK.x = STK.y = 0; return; }
      const d = Math.hypot(wx, wz) || 1, fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw), rx = Math.cos(PD.yaw), rz = -Math.sin(PD.yaw);
      const f = (wx * fx + wz * fz) / d, r = (wx * rx + wz * rz) / d, m = sp || .9;
      STK.id = 77; STK.x = r * m; STK.y = -f * m;
    };
    const wp = (o) => { const v = new R3.T3.Vector3(); o.getWorldPosition(v); return v; };
    const clear = (p) => { const S = PD.sg, o = [PD.x, PD.eye + (PD.gy || 0), PD.z], d = [p.x - o[0], p.y - o[1], p.z - o[2]], L = Math.hypot(...d); return { o, d: d.map(v => v / L), L }; };
    // what to shoot at: the boss's next part (one the shot would really reach), or the nearest agent
    const target = () => {
      const S = PD.sg, V = S.boss;
      if (V && !V.dead && !V.out && S.vb) {
        const Bv = S.vb, c = [];
        if (V.ph < 3) { for (const P of Bv.plates) if (P.l === 1) c.push([P.mo, { plate: P }]); }
        else {
          for (const P of Bv.plates) if (P.l === 2) c.push([P.mi, { plate: P }]);
          for (const j of Bv.joints) if (j.hp > 0) c.push([j.m, { joint: j }]);
          if (Bv.slate.hp > 0) c.push([Bv.slate.m, { slate: 1 }]);
        }
        for (const [m, k] of c) { const p = wp(m), r = clear(p), h = pdVanceRay(r); if (h && ((k.plate && h.plate === k.plate) || (k.joint && h.joint === k.joint) || (k.slate && h.slate))) return { p, boss: 1 }; }
        if (V.ph < 3) return { p: wp(Bv.head), boss: 1, any: 1 };
      }
      let best = null;
      for (const a of pdSgLive()) { if (a.st === 'down' || a.st === 'fall') continue; const d = Math.hypot(a.x - PD.x, a.z - PD.z) - (a.far ? 6 : 0); if (!best || d < best.d) best = { a, d }; }
      if (!best) return null;
      const a = best.a, s = a.e.o.scale.y * M8_S;
      return { p: new R3.T3.Vector3(a.x, (a.gy || 0) + 1.62 * s, a.z), a, d: best.d };
    };
    const M8_S = typeof M8 === 'number' ? M8 : 1;
    // the route for each checkpoint
    const P = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
    const ROUTE = {
      1: [P(30, 30), P(30, 24), P(30, 16), P(30, 11.5), P(30, 9.4), P(30, 7.5), P(30, 6.1), P(30, 4.3), [0, 0], P(-30, 4.3), P(-30, 6.1), P(-30, 7.5), P(-30, 9.4), P(-30, 11.5), P(-30, 16), P(-30, 21), P(-30, 27), P(-30, 32.9), P(-24, 33), P(-18.8, 33.1), [PD_STAFF.ax, PD_STAFF.az]],
      2: [P(-18.8, 38), P(-18.8, 46), P(-18.8, 52.4)]
    };
    const tick = () => {
      requestAnimationFrame(tick);
      const S = PD.sg; if (!S || !PD.on) return;
      const t = S.tin, now = performance.now() / 1000;
      if (!S.on || !PD.free || PD.lock || PIF.G.failed || PIF.G.scene || B.mode === 'off') { t.fire = false; t.block = false; stick(); return; }
      if (B.mode === 'idle') { t.fire = false; const a = pdSgLive()[0]; if (a) { aimAt(a.x, 1.5, a.z); const d = Math.hypot(a.x - PD.x, a.z - PD.z); if (d > 2.5) stick(a.x - PD.x, a.z - PD.z, .6); else stick(); } else stick(); return; }
      const cp = PIF.G.cp;
      // the fist fight
      if (S.mode === 'fist' && S.fist) {
        const F = S.fist, dx = F.vx - PD.x, dz = F.vz - PD.z, d = Math.hypot(dx, dz);
        PD.yaw = Math.atan2(-dx, -dz); PD.pitch = 0;
        t.block = F.st === 'tele' || F.st === 'combo';
        if (d > 1.45 && !t.block) stick(dx, dz, .8); else stick();
        if (now - B.pt > .5 && !t.block && d < 1.9) {
          if (F.st === 'open' || F.groggy || F.st === 'block') t.heavy = true; else if (F.st === 'circle') t.punch = true;
          B.pt = now;
        }
        return;
      }
      if (S.mode !== 'gun') { stick(); return; }
      // guns: the rifle while it has rounds, then the others
      const g = S.have[S.gun], am = S.g[g];
      const want = S.g.rifle.mag + S.g.rifle.res > 0 ? 'rifle' : S.g.shotgun.mag + S.g.shotgun.res > 0 ? 'shotgun' : 'pistol';
      if (g !== want && S.swapT <= 0 && now - (B.sw || 0) > .5) { t.swap = true; B.sw = now; }
      if (am.mag === 0 && am.res > 0 && S.rl <= 0) t.reload = true;
      const tg = target();
      // powers: the freeze on a crowd, the eyes when they're ready, the decoy and clones when there's a fight on
      if (now - B.lastPw > 1.2) {
        const live = pdSgLive(), near = live.filter(a => Math.hypot(a.x - PD.x, a.z - PD.z) < 10).length, rd = i => i < S.pwN && S.pw[i].cd <= 0;
        let k = -1;
        if (rd(1) && pdSgGapNear()) k = 1;
        else if (rd(0) && (near >= 2 || (S.boss && !S.boss.dead && S.boss.ph < 3))) k = 0;
        else if (rd(4) && live.length >= 3) k = 4;
        else if (rd(3) && live.length >= 2) k = 3;
        else if (rd(2) && S.q.length) k = 2;
        if (k >= 0) { t.pw[k] = 1; B.lastPw = now; B.log.push('pw' + k); }
      }
      // moving: along the route, or out of a Stamp wave's way
      const R = ROUTE[cp]; let mv = null;
      if (R) {
        while (B.ri == null || B.rcp !== cp) { B.rcp = cp; B.ri = 0; let bd = 1e9; R.forEach((w, i) => { const d = Math.hypot(w[0] - PD.x, w[1] - PD.z); if (d < bd) { bd = d; B.ri = i; } }); }
        const w = R[B.ri], d = Math.hypot(w[0] - PD.x, w[1] - PD.z);
        if (d < .6 && B.ri < R.length - 1) { B.ri++; B.best = 1e9; }
        else if (d > .4 && !(cp === 2 && B.ri === R.length - 1 && d < 1.2)) mv = [w[0] - PD.x, w[1] - PD.z];
        if (mv) { if (d < B.best - .05) { B.best = d; B.bt = now; } else if (now - B.bt > 4 && pdSgGapNear() && S.pw[1].cd <= 0) { t.pw[1] = 1; B.bt = now; } }
      }
      // a patch kit or ammo on the ground nearby, when it's needed: go and get it
      if (!mv) { const ammoLow = S.g.rifle.res + S.g.rifle.mag < 30; for (const o of S.pk) { if (!o.on || !o.land) continue; if (o.k === 'kit' ? S.hp > S.hpMax * .8 : !ammoLow) continue; const dx = o.m.position.x - PD.x, dz = o.m.position.z - PD.z; if (Math.hypot(dx, dz) < 7) { mv = [dx, dz]; break; } } }
      const V = S.boss; if (V && V.wave && !V.out) { const r = Math.hypot(PD.x - V.x, PD.z - V.z); if (r - V.wave.r > 0 && r - V.wave.r < 1 && S.rollCd <= 0) t.roll = true; }
      // aim and fire; while walking, only at agents who are close, otherwise look where it goes
      if (tg && (!mv || tg.boss || tg.d < 14)) {
        aimAt(tg.p.x, tg.p.y, tg.p.z);
        const auto = PD_GUN[S.have[S.gun]].auto;
        t.fire = auto ? true : !t.fire;
      } else { t.fire = false; if (mv && !PD.hop) { PD.yaw = Math.atan2(-mv[0], -mv[1]); PD.pitch = 0; } }
      if (mv) stick(mv[0], mv[1]); else stick();
    };
    requestAnimationFrame(tick);
  });
  const bot = (mode) => ev(m => { window.__bot.mode = m; }, mode);
  if (!from5) {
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
  // Chapter 4 follows straight on: Mandalink world. Walking here goes through the game's own movement (the keys on a
  // desktop, the stick on a phone), so the hops between stones and islands are played, not skipped
  const walk = (pts, ms = 120000) => ev(([pts, phone, ms]) => new Promise(res => {
    const t0 = performance.now(); let best = 1e9, bestT = t0;
    const go = on => { if (phone) { STK.id = on ? 77 : null; STK.x = 0; STK.y = on ? -.9 : 0; } else K.KeyW = on; };
    const tick = () => {
      if (!PD.on || PIF.G.failed || !PD.free) { go(false); return res('stopped'); }
      const [tx, tz] = pts[0], dx = tx - PD.x, dz = tz - PD.z, d = Math.hypot(dx, dz);
      if (d < .35) { pts.shift(); best = 1e9; bestT = performance.now(); if (!pts.length) { go(false); return res('ok'); } return requestAnimationFrame(tick); }
      if (d < best - .05) { best = d; bestT = performance.now(); }
      if (performance.now() - bestT > 8000 || performance.now() - t0 > ms) { go(false); return res('stuck at ' + PD.x.toFixed(2) + ',' + PD.z.toFixed(2) + ' heading for ' + tx.toFixed(2) + ',' + tz.toFixed(2)); }
      if (!PD.hop) PD.yaw = Math.atan2(-dx, -dz); go(true); requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), [pts, phone, ms]);
  const polar = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
  await line('You collect radicals'); await p.waitForTimeout(800); await shot('26land');
  await until(() => PD.ch === 3 && PD.free && PD.task === 'portal', 60000);
  console.log('to the portal', await walk([[0, 2.9]])); console.log('portal prompt', await ev(() => { const r = pdPrompt(); return r && r.label; })); await use();
  await p.waitForTimeout(700); await shot('27sealed');
  console.log('to the door', await walk([[-1.2, 1.2], [-1.6, -.6]])); console.log('door prompt', await ev(() => { const r = pdPrompt(); return r && r.label; })); await use();
  await line('Did you come to play'); await p.waitForTimeout(900); await shot('28wukong');
  console.log('wukong label', await ev(() => document.getElementById('dlgN').textContent));
  await until(() => PD.free && /Catch/.test(PIF.G.obj), 60000);
  console.log('tag', await walk([polar(30, 4.3), polar(30, 6.1), polar(30, 7.5), polar(30, 9.4)])); await p.waitForTimeout(300);
  await line('You.re fast'); await p.waitForTimeout(600); await shot('29tag');
  await line('most boring'); await p.waitForTimeout(900); await shot('30seams');
  await until(() => PD.free && /Bring the agent/.test(PIF.G.obj), 90000);
  // first try: go and stand by the agent, and he Stamps Leo and reaches him
  console.log('to the agent', await walk([polar(-30, 4.3), polar(-30, 6.1), polar(-30, 7.5), polar(-30, 9.2)]));
  await until(() => !document.getElementById('fail').classList.contains('hide'), 60000, false); await p.waitForTimeout(400); await shot('31stamped');
  console.log('stamped', await ev(() => document.getElementById('failT').textContent), JSON.stringify(await st()));
  await p.click('#fail [data-act="retry"]');
  await until(() => PD.free && /Bring the agent/.test(PIF.G.obj), 60000, false);
  // second try: get his attention from the stones, then lead him back past Wukong
  console.log('lure', await walk([polar(-30, 4.3), polar(-30, 6.1), polar(-30, 7.5)]));
  await until(() => PD.ml.ag[0].chase, 30000, false);
  console.log('back to wukong', await walk([polar(-30, 4.0), [1.0, -.6], [-1.2, .6], [-2.0, 2.2]]));
  await line('Freeze'); await p.waitForTimeout(900); await shot('32freeze');
  await line('Staff, grow'); await p.waitForTimeout(RM_WAIT); await shot('33staff');
  await line('fiery golden eyes'); await p.waitForTimeout(1500); await shot('34eyes');
  await line('That.s where the seams'); await p.waitForTimeout(1500); await shot('35marks');
  await until(() => PD.free && PD.task === 'build', 60000);
  console.log('to the first mark', await walk([polar(30, 4.3), polar(30, 6.1), polar(30, 7.5), polar(30, 10), polar(30, 14), polar(30, 32.6)]));
  console.log('mark 1', await ev(() => { const r = pdPrompt(); return r && r.label; })); await use(); await p.waitForTimeout(1500); await shot('36barricade');
  console.log('to the second', await walk([polar(20, 33), polar(10, 33), polar(0, 32.9)])); await use(); await p.waitForTimeout(400);
  console.log('to the third', await walk([polar(-10, 33), polar(-20, 33), polar(-30, 32.9)])); await use(); await p.waitForTimeout(400);
  console.log('barricades', await ev(() => PD.ml.bar.length), 'task', await ev(() => PD.task));
  console.log('to the staff', await walk([polar(-24, 33), polar(-18.8, 33.1)]));
  console.log('staff prompt', await ev(() => { const r = pdPrompt(); return r && r.label; })); await use();
  await line('look down'); await p.waitForTimeout(600); await shot('37bridge');
  await until(() => PD.free && PD.task === 'lookout', 60000);
  console.log('across the staff', await walk([polar(-18.8, 38), polar(-18.8, 46), polar(-18.8, 52.4)]));
  console.log('on the far island', JSON.stringify(await st()), 'gy', await ev(() => PD.gy.toFixed(2)));
  await use();
  await line('That.s me'); await p.waitForTimeout(700); await shot('38decoy');
  await line('Here they come'); await p.waitForTimeout(700); await shot('39seams');
  }
  // Chapter 5 follows straight on: The Siege. The solver above plays it through the game's own inputs
  await botStart();
  const failOn = () => ev(() => !document.getElementById('fail').classList.contains('hide'));
  const retry = async () => { if (phone) { const r = await ev(() => { const b = document.querySelector('#fail [data-act="retry"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await p.touchscreen.tap(r[0], r[1]); } else await p.click('#fail [data-act="retry"]'); };
  const fails = [];
  // play until cond holds: read on through scenes, and retry any checkpoint that's lost
  async function play(cond, ms, arg) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (await ev(cond, arg)) return;
      const s = await ev(() => ({ sc: !!PIF.G.scene, dlg: !document.getElementById('dlg').classList.contains('hide'), fail: !document.getElementById('fail').classList.contains('hide') }));
      if (s.fail) {
        const f = await ev(() => [document.getElementById('failT').textContent, PIF.G.cp, PD.sg && PD.sg.hp]); fails.push(f); console.log('  lost a checkpoint', JSON.stringify(f));
        await shot('5fail' + fails.length); await p.waitForTimeout(400); await retry(); await p.waitForTimeout(800);
        if (fails.length > 12) throw new Error('too many fails');
      } else if (s.sc || s.dlg) await advance();
      await p.waitForTimeout(300);
    }
    throw new Error('play timeout ' + cond.toString().slice(0, 80) + ' ' + JSON.stringify(await st()) + ' ' + JSON.stringify(await ev(() => ({ cp: PIF.G.cp, obj: PIF.G.obj, live: pdSgLive().length, q: PD.sg.q.length, hp: PD.sg.hp, boss: PD.sg.boss && PD.sg.boss.ph }))));
  }
  const fight = () => ev(() => ({ cp: PIF.G.cp, obj: PIF.G.obj, hp: Math.round(PD.sg.hp), kits: PD.sg.kits, live: pdSgLive().length, night: +PD.sg.night.toFixed(2), x: +PD.x.toFixed(1), z: +PD.z.toFixed(1), pw: window.__bot.log.slice(-6).join(' ') }));
  await play(() => PD.ch === 4 && PD.free && PD.sg && PD.sg.on, 300000);
  await p.waitForTimeout(1500); await shot('41road');
  console.log('ch5 start', JSON.stringify(await fight()), 'guns', await ev(() => PD.sg.have.join(',')));
  // first try: walk out from behind the barricades to the agents and do nothing, and Leo is Downed
  await bot('idle');
  await until(() => !document.getElementById('fail').classList.contains('hide'), 240000, false);
  await p.waitForTimeout(400); await shot('42down');
  console.log('first try', await ev(() => document.getElementById('failT').textContent), JSON.stringify(await fight()));
  await bot('play'); await retry();
  await play(() => PD.free && PD.sg.on && PIF.G.cp === 0 && pdSgLive().length > 0, 120000);
  await p.waitForTimeout(2500); await shot('43barricades');
  await play(() => PIF.G.cp >= 1 && PD.free && PD.sg.on, 600000);
  console.log('barricades held', JSON.stringify(await fight())); await p.waitForTimeout(3000); await shot('44islands');
  await play(() => PIF.G.cp >= 2 && PD.free && PD.sg.on, 600000);
  console.log('back across the islands', JSON.stringify(await fight())); await p.waitForTimeout(2000); await shot('45lookout');
  await play(() => PIF.G.cp >= 3 && PD.free && PD.sg.on, 600000);
  console.log('the lookout', JSON.stringify(await fight())); await p.waitForTimeout(3000); await shot('46hub');
  await play(() => PIF.G.cp >= 4 && PD.free && PD.sg.on, 600000);
  console.log('the last stand', JSON.stringify(await fight())); await p.waitForTimeout(2500); await shot('47vance');
  await play(() => PIF.G.cp >= 5 && PD.free && PD.sg.on, 600000);
  console.log('phase 1 and 2', JSON.stringify(await fight())); await p.waitForTimeout(2500); await shot('48alone');
  await play(() => PIF.G.cp >= 6 && PD.free && PD.sg.on, 600000);
  console.log('the frame', JSON.stringify(await fight())); await p.waitForTimeout(2500); await shot('49fists');
  await play(() => PIF.G.cp >= 7, 600000);
  console.log('the fist fight', JSON.stringify(await ev(() => ({ cp: PIF.G.cp, kd: PD.sg.fist && PD.sg.fist.kd, hp: Math.round(PD.sg.hp) }))));
  await bot('off');
  await line('Time to go back'); await p.waitForTimeout(500); await shot('50wukong');
  await line('File escalated'); await p.waitForTimeout(500); await shot('51shard');
  await line('That.s Rayan.s room'); await p.waitForTimeout(500); await shot('52portal');
  await line('leave the lamp on'); await p.waitForTimeout(500); await shot('53goodbye');
  await line('going for a wander'); await p.waitForTimeout(500); await shot('54wander');
  await line('You.re the error'); await p.waitForTimeout(500); await shot('55prime');
  await line('back for the monkey'); await p.waitForTimeout(500); await shot('56universe');
  console.log('fails in Chapter 5', fails.length + 1, JSON.stringify(fails));
  await until(() => PIF.G.mode === 'menu', 120000); await p.waitForTimeout(1200); await shot('40menu');
  console.log('save', await ev(() => localStorage.getItem('pif-pd')), 'menu', await ev(() => document.getElementById('mNewS').textContent));
  if (await ev(() => document.getElementById('mNewS').textContent) !== 'All chapters played') errs.push('MENU the menu doesn\'t say All chapters played');
  console.log('hscroll', await ev(() => document.documentElement.scrollWidth > innerWidth));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
