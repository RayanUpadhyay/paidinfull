const { chromium } = require('playwright');
// Past Due, Chapters 1 to 5, played through. Run with the game served locally, e.g. python3 -m http.server 8000, then:
// node tests/pastdue.js [screenshot-dir] [phone|reduce] [5]
// A third argument of 5 starts at Chapter 5 instead of playing Chapters 1 to 4 first; 2 starts at Chapter 2.
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.', mode = process.argv[3] || ''; let from5 = process.argv[4] === '5', from2 = process.argv[4] === '2', from1 = process.argv[4] === '1', fromV = process.argv[4] === 'v', fromW = process.argv[4] === 'w';   // v: Chapter 5 from Vance (checkpoint 4)
  if (fromV || fromW) from5 = true;   // w: from Vance too, at the short test health   // 1: Chapter 1 from the room (after the way home)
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
  await p.goto(BASE + '/pastdue/index.html' + (fromV || fromW ? '?pd=1&ch=4&cp=4' : from5 ? '?pd=1&ch=4' : from2 ? '?pd=1&ch=1' : from1 ? '?pd=1&ch=0&cp=5' : '?pd=1'));
  // every scene that puts Leo on a mark: a still of it, once a mark has held for a moment
  const marks = new Set(); let markRun = true;
  (async () => { while (markRun) { try { const m = await ev(() => PD.mark && PD.mark.id); if (m && !marks.has(m)) { marks.add(m); await p.waitForTimeout(900); await shot('mark_' + m.replace(/ /g, '_')); } } catch (e) { /* page busy */ } await p.waitForTimeout(250); } })();
  // Chapter 5's combat solver. It runs in the page every frame and plays through the game's own inputs (the stick, the
  // touch buttons' flags in PD.sg.tin), the way a player would: it moves, aims, fires, reloads, uses Wukong's powers,
  // and against Vance it stays down behind cover and comes up to shoot when he does (getting down again before his red
  // line fills). `idle` makes it stand still and do nothing, to be Downed on purpose.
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
      // Vance: his anchors while he's shielded, otherwise him whenever a shot would reach him
      if (V && !V.dead && !V.out && S.vf) {
        if (V.shield && S.vf.anc) { let ba = null, bd = 1e9; for (const a of S.vf.anc) { if (!a.on) continue; const p = new R3.T3.Vector3(a.x, 1.25, a.z), d = Math.hypot(a.x - PD.x, a.z - PD.z); if (d < bd && pdVgRay(clear(p))) { bd = d; ba = p; } } if (ba) return { p: ba, boss: 1, d: 0 }; }
        else { const p = new R3.T3.Vector3(V.x, pdMlGround(V.x, V.z) + (V.alt || 0) + 1.2, V.z); if (!(V.st === 'seam' && V.t > .35) && pdVgRay(clear(p))) return { p, boss: 1, d: 0 }; }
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
      if (S.mode !== 'gun') { stick(); return; }
      // the one gun: reload when it's empty, and note it if it ever runs dry in a wave
      const am = S.g.rifle;
      if (am.mag === 0 && am.res > 0 && S.rl <= 0) t.reload = true;
      if (am.mag + am.res === 0 && !S.prShoot) B.dry = (B.dry || 0) + 1;
      const tg = target();
      // powers: the freeze on a crowd, the eyes when they're ready, the decoy and clones when there's a fight on
      if (now - B.lastPw > 1.2) {
        const live = pdSgLive(), near = live.filter(a => Math.hypot(a.x - PD.x, a.z - PD.z) < 10).length, rd = i => i < S.pwN && S.pw[i].cd <= 0;
        let k = -1;
        if (rd(1) && pdSgGapNear()) k = 1;
        else if (rd(0) && near >= 2) k = 0;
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
      // against Vance: read what he's about to do and get out of it (window.__bot.vf keeps a count of what it saw)
      const V = S.boss, VF = S.vf;
      if (V && VF && !V.dead && !V.out && PD.free) {
        const c = B.vfc = B.vfc || {}, see = k => { if (B.vfk !== k) { B.vfk = k; c[k] = (c[k] || 0) + 1; } };
        const dodge = () => { if (!S.mv && S.rollCd <= 0) t.roll = 1; };
        const [cx, cz] = VF.c || [0, 0], ph = VF.ph, low = S.hp < S.hpMax * .45;
        let go = null;
        if (ph === 1 || ph === 4) {
          const rim = ph === 4 ? 2.3 : 3.6;
          if (V.st === 'aim' || V.st === 'fire') {
            // sideways to his line; round the other way near the edge
            see('burst'); const dx = PD.x - V.x, dz = PD.z - V.z, L = Math.hypot(dx, dz) || 1; B.sd = B.sd || 1;
            let px = -dz / L * B.sd, pz = dx / L * B.sd; if (Math.hypot(PD.x + px - cx, PD.z + pz - cz) > rim) { B.sd = -B.sd; px = -px; pz = -pz; }
            go = [px, pz]; if (V.lock && V.st === 'aim' && V.t > V.tw - .12) dodge();
          } else if (V.st === 'sweep') { see('fan'); if (V.t < .05) dodge(); }
          else if (V.st === 'seam') { see('seam'); const d = Math.hypot(PD.x - V.to[0], PD.z - V.to[1]); if (d < 2) { const ux = (PD.x - V.to[0]) / (d || 1), uz = (PD.z - V.to[1]) / (d || 1); go = [ux || 1, uz]; } }
          else { if (V.st === 'reload') see('reload'); B.vfk = V.st; }
          if (!go && low) { let cb = null, cd = 1e9; for (const k of S.crates) if (k.g.visible && k.cd <= 0) { const d = Math.hypot(k.x - PD.x, k.z - PD.z); if (d < cd) { cd = d; cb = k; } } if (cb && cd > .8) go = [cb.x - PD.x, cb.z - PD.z]; }
          if (!go && ph === 4 && Math.hypot(PD.x - cx, PD.z - cz) > 2.2) go = [cx - PD.x, cz - PD.z];
        } else if (ph === 'br') {
          // along the staff; stop short of a mark, back off one he's right on, run when there are none
          const a = [0, -4.3], b = [0, -9.4], end = [PD_VF_FAR[0], PD_VF_FAR[1] + 1.2];
          if (PD.z > -4.2) go = [a[0] - PD.x, a[1] - PD.z];
          else if (VF.str) { see('strafe'); const live = VF.str.filter(q => q.t != null && !q.done); const on = live.find(q => Math.hypot(PD.x - q.x, PD.z - q.z) < .95); if (on) { const d = PD.z - on.z; go = [-PD.x * 2, d >= 0 ? 1 : -1]; } else if (!live.some(q => q.z < PD.z && PD.z - q.z < 1.7)) go = [end[0] - PD.x, end[1] - PD.z]; }
          else go = [end[0] - PD.x, end[1] - PD.z];
        } else if (ph === 2) {
          if (V.st === 'dive') { see('dive'); const tx = V.to[0] - cx, tz = V.to[1] - cz, L = Math.hypot(tx, tz); const gx = L > .3 ? cx - tx / L * 2.5 : cx + Math.cos(PD.yaw) * 2.5, gz = L > .3 ? cz - tz / L * 2.5 : cz - Math.sin(PD.yaw) * 2.5; go = [gx - PD.x, gz - PD.z]; if (Math.hypot(PD.x - V.to[0], PD.z - V.to[1]) < 1.7 && V.t > V.tw - .45) dodge(); }
          else if (V.st === 'rain' && VF.rain) { see('rain'); const r = VF.rain, w = r[3].t != null && r[3].t <= 0 ? r[3] : r[4]; const gx = cx + w.wx * w.off, gz = cz + w.wz * w.off; if (Math.hypot(gx - PD.x, gz - PD.z) > .15) go = [gx - PD.x, gz - PD.z]; }
          else { B.vfk = V.st; if (low) { const k = S.crates.find(k => k.g.visible && k.cd <= 0); if (k && Math.hypot(k.x - PD.x, k.z - PD.z) > .8) go = [k.x - PD.x, k.z - PD.z]; } }
        } else if (ph === 'st') {
          // stone to stone behind the wave: on to the next one while it'll stay up long enough
          see('stones'); const up = j => { const u = pdVfStU(j); return u >= 2.6 ? 4.2 - u + 1.2 : u < 1.2 ? 1.2 - u : 0; };
          let on = -1; PD_VF_ST.forEach((q, j) => { if (Math.hypot(PD.x - q.x, PD.z - q.z) < .6) on = j; });
          const dx = PD_VF_SEAM[0] - PD_VF_FAR[0], dz = PD_VF_SEAM[1] - PD_VF_FAR[1], L = Math.hypot(dx, dz), along = ((PD.x - PD_VF_FAR[0]) * dx + (PD.z - PD_VF_FAR[1]) * dz) / L;
          const nxt = on >= 0 ? on + 1 : along < 4 ? 0 : 3;
          if (nxt === 3) go = [PD_VF_FAR[0] + dx / L * 9.8 - PD.x, PD_VF_FAR[1] + dz / L * 9.8 - PD.z];
          else if (up(nxt) >= .8) go = [PD_VF_ST[nxt].x - PD.x, PD_VF_ST[nxt].z - PD.z];
          else if (on < 0) { const s0 = [PD_VF_FAR[0] + dx / L * 2.5, PD_VF_FAR[1] + dz / L * 2.5]; if (Math.hypot(s0[0] - PD.x, s0[1] - PD.z) > .2) go = [s0[0] - PD.x, s0[1] - PD.z]; }
        } else if (ph === 3) {
          // the beam: jump it as it comes round; the staff on an anchor close in front
          if (V.shield) { see('beam'); const sp = (.55 + VF.broken * .28) * pdDiff().vs, dx = PD.x - cx, dz = PD.z - cz, la = Math.atan2(-dz, dx), ahead = ((la - VF.bAng) % 6.2832 + 6.2832) % 6.2832; if (Math.hypot(dx, dz) < 3.4 && ahead < sp * .28) dodge();
            if (S.pw[1].cd <= 0 && now - B.lastPw > .6 && VF.anc.some(a => a.on && Math.hypot(a.x - PD.x, a.z - PD.z) < 6.5)) { const a = VF.anc.find(a => a.on); if (a) { aimAt(a.x, 1.25, a.z); t.pw[1] = 1; B.lastPw = now; B.log.push('staff'); } } }
        }
        if (go) mv = go;
      }
      // aim and fire; while walking, only at agents who are close, otherwise look where it goes
      if (tg && (!mv || tg.boss || tg.d < 14)) {
        aimAt(tg.p.x, tg.p.y, tg.p.z);
        t.fire = true;
      } else { t.fire = false; if (mv && !PD.hop) { PD.yaw = Math.atan2(-mv[0], -mv[1]); PD.pitch = 0; } }
      if (mv) stick(mv[0], mv[1]); else stick();
    };
    requestAnimationFrame(tick);
  });
  const bot = (mode) => ev(m => { window.__bot.mode = m; }, mode);
  if (!from5) {
  if (!from2) {
  if (!from1) {
  // the prologue: the Registry, Ranger's office (a shape at the window, two lines), Dubai
  await until(() => PD.where === 'hq', 60000); await p.waitForTimeout(2500); await shot('0hq');
  await line('The Dubai file'); await p.waitForTimeout(900); await shot('0order');
  await until(() => PD.where === 'dxb', 90000); await p.waitForTimeout(3000); await shot('0dubai');
  // the software renderer draws the whole city at about a frame a second, so read on past the shot (the probes cover it)
  await ev(() => { SKIP.on = true; });
  await line('Not his Bangalore'); await p.waitForTimeout(600); await shot('0wrong');
  await line('Find Leo'); await p.waitForTimeout(600); await shot('0ranger');
  if (await ev(() => !PD.hq || !PD.hq.ranger || PD.hq.ranger.o.children.length < 2)) errs.push('PROLOGUE no shape at the window');
  // Chapter 1: the taxi, and the red light
  await until(() => PD.where === 'taxi', 180000); await p.waitForTimeout(2600); await shot('1taxi');
  await until(() => !!document.querySelector('.bub.them'), 60000, false); await p.waitForTimeout(1500); await shot('1phone');
  await line('First time'); await p.waitForTimeout(1200); await shot('1cab');
  if (phone) await p.tap('#skip'); else await p.keyboard.press('KeyX');
  await until(() => PD.where === 'taxi' && PD.free && PD.still, 60000); await p.waitForTimeout(1500); await shot('1redlight');
  console.log('balance', await ev(() => document.getElementById('pdBal') && document.getElementById('pdBal').textContent));
  const crouch = async (on) => { if (await ev(() => IN.sneak) === on) return; if (phone) await p.tap('#bSneak'); else await ev(v => { IN.sneak = v; }, on); };
  await crouch(true);
  await until(() => PD.taxi && PD.taxi.ag && Math.abs(PD.taxi.ag.z - .4) < .1, 90000, false); await p.waitForTimeout(600); await shot('1ducked');
  await until(() => PD.where !== 'taxi' || !PD.free, 90000, false); if (await ev(() => PIF.G.failed)) throw new Error('seen in the taxi');
  // the way the beats are walked: the game's own stick, towards each point in turn, crouched or not
  await ev(() => {
    window.__walk = (path, sneak, sp) => { const W = window.__w = { path: path.slice(), sneak, sp: sp || .9, done: false };
      const tick = () => { if (window.__w !== W) return; if (!PD.free || PIF.G.failed) { STK.id = null; STK.x = STK.y = 0; if (PIF.G.failed) return; requestAnimationFrame(tick); return; }
        IN.sneak = W.sneak; const t = W.path[0]; if (!t) { STK.id = null; STK.x = STK.y = 0; W.done = true; return; }
        const dx = t[0] - PD.x, dz = t[1] - PD.z, d = Math.hypot(dx, dz); if (d < .12) { W.path.shift(); requestAnimationFrame(tick); return; }
        const fx = -Math.sin(PD.yaw), fz = -Math.cos(PD.yaw), rx = Math.cos(PD.yaw), rz = -Math.sin(PD.yaw);
        STK.id = 77; STK.x = (dx * rx + dz * rz) / d * W.sp; STK.y = -(dx * fx + dz * fz) / d * W.sp; requestAnimationFrame(tick); };
      requestAnimationFrame(tick); };
    window.__lphase = () => { const c = PD_HM.look, tot = c.reduce((s, x) => s + x[2], 0); let t = PD.hm.t % tot, k = 0; while (t > c[k][2]) { t -= c[k][2]; k++; } return [k, t]; };
  });
  const walk = (path, sneak, sp) => ev(([a, b, c]) => window.__walk(a, b, c), [path, sneak, sp]);
  const walked = (ms = 60000) => until(() => window.__w && window.__w.done, ms, false);
  // the lobby: first, standing in the open when he looks at the doors (seen, and back to the lobby's checkpoint)
  await until(() => PD.where === 'home' && PD.hb === 'lobby' && PD.free, 60000); await p.waitForTimeout(1200); await shot('2lobby');
  await walk([[0, 3.2]], false); await walked();
  await until(() => !document.getElementById('fail').classList.contains('hide'), 90000, false); await p.waitForTimeout(400); await shot('2seen');
  console.log('lobby seen', await ev(() => [document.getElementById('failT').textContent, PIF.G.cp]));
  await p.click('#fail [data-act="retry"]');
  await until(() => PD.where === 'home' && PD.hb === 'lobby' && PD.free, 60000, false);
  // then the way that works: behind the sofa, and across when he turns to the desk
  await walk([[0, 3.0]], true); await walked(); await p.waitForTimeout(500); await shot('2behind');
  await until(() => { const [k, t] = window.__lphase(); return (k === 1 || k === 3) && t < .6; }, 90000, false);
  await walk([[3.7, 3.3], [5.3, 1.2], [5.45, .15]], true, 1); await walked(); await shot('2button');
  console.log('  ', await ev(() => { const r = pdPrompt(); return r && r.label; })); await use();
  await walk([[5.5, -1.2]], true); await walked();
  await until(() => PD.hm.open, 30000, false); await p.waitForTimeout(700); await shot('2lift');
  await walk([[5.7, -1.2]], true);
  await until(() => PD.hb === 'lift', 30000, false); if (await ev(() => PIF.G.failed)) throw new Error('seen in the lobby');
  // the lift: four, the dark corridor, a corner
  await line('Four. Nobody lives on four'); await p.waitForTimeout(900); await shot('3four');
  await until(() => PD.hb === 'lift' && PD.free, 60000);
  await walk([[40 - .6, .62]], true); await walked();
  await until(() => PD.hm.t > 6.5, 60000, false); await p.waitForTimeout(300); await shot('3light');
  await until(() => PD.hb !== 'lift' || !PD.free, 60000, false); if (await ev(() => PIF.G.failed)) throw new Error('seen in the lift');
  // floor 7: the lights going out, and the creep to the yellow door
  await until(() => PD.hb === 'hall', 60000, false); await p.waitForTimeout(2200); await shot('4lights');
  await until(() => PD.hb === 'hall' && PD.free, 60000); await p.waitForTimeout(500); await shot('4dark');
  await walk([[80 + .3, -1.2], [80 + .05, -2.25]], true); await walked(); await shot('4door');
  console.log('  ', await ev(() => { const r = pdPrompt(); return r && r.label; })); await use();
  await until(() => !PD.free, 30000, false); if (await ev(() => PIF.G.failed)) throw new Error('heard in the hall');
  await line('^In$'); await p.waitForTimeout(700); await shot('4in');
  }
  // the room: Vox, the cooking, cut off by the knock
  await line('Door’s shut'); await p.waitForTimeout(900); await shot('5welcome');
  console.log('mood', await ev(() => AU.mood));
  const at = (x, z, yaw = 0) => ev(([x, z, yaw]) => { PD.x = x; PD.z = z; PD.yaw = yaw; PD.pitch = -.35; }, [x, z, yaw]);
  const prompt = () => ev(() => { const r = pdPrompt(); return r && r.label; });
  await until(() => PD.task === 'cook' && PD.cook && PD.free, 200000); console.log('cooking', await ev(() => PIF.G.obj));
  await at(-2.95, -2.6, 0); await p.waitForTimeout(300); console.log('  ', await prompt()); await use();
  await until(() => PD.seat && PD.cook.st === 'fridge', 20000, false); await p.waitForTimeout(700); await shot('5seated');
  const seat0 = await ev(() => [PD.x, PD.z]);
  const t0c = Date.now();
  while (Date.now() - t0c < 120000) { const c = await ev(() => [PD.task, PD.cook && PD.cook.st, PD.cook && PD.cook.n, PD.chat]); if (c[0] !== 'cook') break; if (c[1] === 'stir' && c[2] === 1) await shot('5stir'); const l = await prompt(); if (l && !c[3]) { await use(); console.log('  ', l); } await p.waitForTimeout(450); }
  const seat1 = await ev(() => [PD.x, PD.z, PD.seat]); if (Math.hypot(seat0[0] - seat1[0], seat0[1] - seat1[1]) > .01) throw new Error('moved while seated ' + JSON.stringify([seat0, seat1]));
  await line('Nobody knocks on this floor'); await p.waitForTimeout(800); await shot('6knock');
  await line('They know which door');
  console.log('cook', Math.round((Date.now() - t0c) / 1000), 's', JSON.stringify(await ev(() => [pdTime(), PD.bal])));
  }
  // Chapter 2: the door, the speakers, the seal
  await until(() => PD.ch === 1 && PD.free && PD.task === 'door', 90000); await p.waitForTimeout(600); await shot('8knock');
  console.log('ch2', JSON.stringify(await st()), await ev(() => localStorage.getItem('pif-pd')));
  await ev(() => { PD.x = -.15; PD.z = 3.8; PD.yaw = Math.PI; }); await p.waitForTimeout(200); await use();
  await until(() => PD.task === 'speakers', 4000, false);
  await ev(() => { PD.x = 3; PD.z = -3.2; PD.yaw = 0; }); await p.waitForTimeout(200); await use();
  await until(() => PD.task !== 'speakers', 4000, false); console.log('lofi off', await ev(() => !PD.lofi));
  await until(() => PD.room.reg.seal.visible, 120000); await p.waitForTimeout(1200); await shot('9seal');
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
  // PDUPTO=2 stops here, after the search in Chapter 2 (the phone and reduced-motion passes only need the start of the game)
  if (process.env.PDUPTO === '2') { console.log('stopped after chapter 2 (PDUPTO=2)', 'errors', JSON.stringify(errs.slice(0, 3))); process.exit(errs.length ? 1 : 0); }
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
  if (await ev(() => PIF.G.failed)) errs.push('RACK opening Rack 07 failed the chapter');
  const fork = await leg([[14.08, 1.02], [12.0, 1.02], [11.9, .3], [10.2, .2]]); console.log('back to the fork', fork);
  if (fork !== 'ok' || await ev(() => PIF.G.failed)) errs.push('RACK caught on the way back to the fork: ' + fork);
  await p.waitForTimeout(300); await shot('21vance');
  console.log('the courtyard', await leg([[10.2, -1.9], [10.6, -4.0]]));
  await line('balance is zero'); await p.waitForTimeout(600); await shot('22cornered');
  await line('moon gate goes to'); await p.waitForTimeout(600); await shot('23gate');
  // Chapter 4 opens at the moon gate: two agents, fists; strike when they're close (a raised slate leaves them open)
  await until(() => PD.duel && !PD.duel.done && PD.free, 90000);
  await p.waitForTimeout(1500); await shot('23duel');
  const duel = await ev(() => new Promise(res => {
    const t0 = performance.now();
    const tick = () => {
      const D = PD.duel; if (!D || D.done || PIF.G.failed) return res(PIF.G.failed ? 'failed' : 'won');
      if (performance.now() - t0 > 180000) return res('timeout');
      const L = pdDuelLive(); if (L.length) { let g = L[0], bd = 1e9; for (const h of L) { const d = Math.hypot(h.a.x - PD.x, h.a.z - PD.z); if (d < bd) { bd = d; g = h; } }
        const dx = g.a.x - PD.x, dz = g.a.z - PD.z, d = Math.hypot(dx, dz); PD.yaw = Math.atan2(-dx, -dz);
        if (d > 1.7) { const nx = PD.x + dx / d * .05, nz = PD.z + dz / d * .05; if (pdOk(nx, nz)) { PD.x = nx; PD.z = nz; } }
        else if (D.cd <= 0) pdDuelHit(); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));
  console.log('gate duel', duel); if (duel !== 'won') errs.push('DUEL ' + duel);
  // no way between any more: the Stamp cuts straight to the island
  await until(() => PD.where === 'ml', 60000);
  await until(() => !document.getElementById('cap').classList.contains('hide') && /Mandalink/.test(document.getElementById('cap').textContent), 90000); await shot('24through');
  await line('That came through after us'); await p.waitForTimeout(400); await shot('24arm');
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
  // signs: none left on the main island (boards, stands, posts, labels, floating cards); the radical islands keep theirs; both door faces show
  { const sg = await ev(() => { const T = R3.T3, bb = new T.Box3(), c = new T.Vector3(), M = PD.ml, root = M.door.parent;
      const pic = m => m && m.map && (m.map.image || m.map.source && m.map.source.data), seen = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      const up = (o, k) => { for (let q = o; q; q = q.parent) if (q.userData && q.userData[k]) return true; return false; };
      let hub = 0, isl = 0, posts = 0; root.updateMatrixWorld(true);
      root.traverse(o => { if (!(o.userData || {}).kw || !seen(o) || up(o, 'mldoor')) return; const m = o.material;
        const sign = o.isSprite || (o.isMesh && (Array.isArray(m) ? m.some(pic) : pic(m) && o.geometry.type === 'PlaneGeometry'));
        const post = o.isMesh && (up(o, 'mlsign') || up(o, 'questboard') || up(o, 'mlmap'));
        if (!sign && !post) return; bb.setFromObject(o); bb.getCenter(c); const r = Math.hypot(c.x, c.z);
        if (r < PD_HUB_SIGNS) { if (sign) hub++; else posts++; } else if (r > 9 && r < 14) isl += sign ? 1 : 0; });
      const doorFaces = []; M.door.traverse(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry') doorFaces.push(seen(o)); });
      return { hub, posts, isl, removed: M.signs.length, door: seen(M.door), doorFaces }; });
    console.log('signs', JSON.stringify(sg));
    if (sg.hub || sg.posts) errs.push('SIGNS left on the main island ' + JSON.stringify(sg));
    if (sg.isl < 8) errs.push('SIGNS missing on the radical islands ' + JSON.stringify(sg));
    if (!sg.door || !sg.doorFaces.length || sg.doorFaces.some(v => !v)) errs.push('DOOR not shown ' + JSON.stringify(sg)); }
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
  // seven crates, a clock: drag one from the pile to each mark (two on the first), then let the clock run out
  const lab = () => ev(() => { const r = pdPrompt(); return r && r.label; });
  const pile = polar(15, 32.4);
  const drag = async (to, n) => { console.log('  to the pile', await walk([pile])); console.log('  ', await lab()); await use(); await p.waitForTimeout(300); console.log('  dragging', await ev(() => !!PD.drag), 'to', JSON.stringify(to[to.length - 1]), await walk(to)); console.log('  ', await lab()); await use(); await p.waitForTimeout(400); };
  console.log('clock', await ev(() => [PD.ml.stock, Math.round(PD.ml.buildT), PIF.G.obj]));
  await drag([polar(30, 32.6)]); await shot('36barricade');
  await drag([polar(30, 32.6)]);
  await drag([polar(5, 32.9), polar(0, 32.9)]);
  await drag([polar(5, 32.9), polar(-10, 33), polar(-20, 33), polar(-30, 32.9)]);
  console.log('rows', await ev(() => PD.ml.marks.map(k => k.rows)), 'left', await ev(() => PD.ml.stock), await ev(() => PIF.G.obj));
  await ev(() => { PD.ml.buildT = .5; }); await until(() => PD.task !== 'build', 20000, false);
  console.log('saved bars', await ev(() => JSON.stringify(JSON.parse(localStorage.getItem('pif-pd') || '{}').bars)));
  console.log('barricades', await ev(() => PD.ml.bar.length), 'task', await ev(() => PD.task));
  // the staff prompt: from about 2.8 m off Wukong's edge when facing him (the same on a phone), and not when facing away
  await until(() => !PD.ml.wk.tgt, 60000, false);
  const ask = await ev(() => { const W = PD.ml.wk, a = Math.atan2(PD.z - W.z, PD.x - W.x), out = {};
    for (const d of [3.1, 3.5]) { const x = W.x + Math.cos(a) * d, z = W.z + Math.sin(a) * d; PD.x = x; PD.z = z; PD.yaw = Math.atan2(-(W.x - x), -(W.z - z)); const r = pdPrompt(); out['face' + d] = r && r.label; }
    PD.yaw += Math.PI; const r = pdPrompt(); out.away = r && r.label; PD.yaw -= Math.PI; PD.x = W.x + Math.cos(a) * 3.0; PD.z = W.z + Math.sin(a) * 3.0; return out; });
  console.log('staff prompt by Wukong', JSON.stringify(ask)); await p.waitForTimeout(500); await shot('36staffask');
  if (!ask['face3.1'] || ask.away) errs.push('STAFF prompt: ' + JSON.stringify(ask));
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
      if (process.env.PDLOG && (Date.now() - t0) % 30000 < 320) console.log('  play', JSON.stringify(await ev(() => { const S = PD.sg; if (!S) return 0; const V = S.boss; return { x: +PD.x.toFixed(2), z: +PD.z.toFixed(2), free: PD.free, obj: PIF.G.obj, ph: V && V.ph, sealed: V && V.sealed, out: V && V.out, wkAt: S.wkAt, staff: S.leoStaff, ok: S.wkAt && pdOkBase(S.wkAt[0], S.wkAt[1]), log: window.__bot.log.slice(-4) }; })));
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
  // Vance is a long boss now (several minutes): only the v mode plays him at full health and checks how long he lasts
  const VG_FULL = fromV; if (!VG_FULL) await ev(() => { PD_VG.hp = 320; PD_VG.half = 160; const V = PD.sg.boss; if (V) { V.max = 320; V.hp = Math.min(V.hp, 320); if (V.floor) V.floor = 160; } });
  const VT = VG_FULL ? 3600000 : 600000;
  if (!fromV && !fromW) {
  await p.waitForTimeout(1500); await shot('41road');
  console.log('ch5 start', JSON.stringify(await fight()), 'guns', await ev(() => PD.sg.have.join(',')));
  // first try: walk out from behind the barricades to the agents and do nothing, and Leo is Downed
  // (the fights are easy now, so start him low: this only checks what being Downed looks like)
  await bot('idle'); await ev(() => { PD.sg.hp = Math.min(PD.sg.hp, 25); });
  // (a line of dialogue can open meanwhile: read on past it, and only then)
  { const t0 = Date.now(); while (!(await ev(() => !document.getElementById('fail').classList.contains('hide')))) { if (Date.now() - t0 > 400000) throw new Error('timeout: never Downed ' + JSON.stringify(await st())); if (await ev(() => PIF.G.scene)) await advance(); await p.waitForTimeout(300); } }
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
  }
  await bot('play'); await p.waitForTimeout(2500); await shot('47vfight');
  const vph = () => ev(() => PD.sg.vf && PD.sg.vf.ph);
  // phase 1 on the hub: the red line, the fan, the crack
  await play(() => (PD.sg.boss && PD.sg.boss.st === 'aim' && PD.sg.boss.t > .5) || !(PD.sg.vf && PD.sg.vf.ph === 1), 240000); await shot('47vaim');
  await play(() => (PD.sg.boss && PD.sg.boss.st === 'sweep') || !(PD.sg.vf && PD.sg.vf.ph === 1), 240000); await shot('47vfan');
  // he takes off; the staff bridge, strafed
  await play(() => PD.sg.vf && PD.sg.vf.ph === 'br' && PD.free, VT); await p.waitForTimeout(1200); await shot('48bridge');
  await play(() => (PD.sg.vf && PD.sg.vf.str && PD.sg.vf.str.some(q => q.t != null && q.t > 0 && q.t < .4)) || PIF.G.cp >= 5, VT); await shot('48strafe');
  await play(() => PIF.G.cp >= 5 && PD.free && PD.sg.on, VT);
  console.log('the far island', JSON.stringify(await fight())); await p.waitForTimeout(1500); await shot('48far');
  await until(() => !PD.sg.br.length, 8000);
  { const k = await ev(() => ({ spoke: pdOkMl(...pdPolar(30, 22)), north: pdOkMl(0, -31), outer: pdOkMl(...pdPolar(0, 38)), far: pdOkMl(PD_FAR.x, PD_FAR.z), isl: pdOkMl(...pdPolar(-90, 11.5)), hub: pdOkMl(.5, .5), torn: pdOkMl(...pdPolar(-90, 6.1)) }));
    console.log('sunk (decay 2)', JSON.stringify(k)); if (k.spoke || k.north || k.outer || k.far || !k.isl || !k.hub || k.torn) errs.push('SUNK sunk islands still walkable, or the far island not ' + JSON.stringify(k)); }
  // phase 2 in the air: the dive, the rows
  await play(() => (PD.sg.boss && PD.sg.boss.st === 'dive' && PD.sg.boss.t > .5) || !(PD.sg.vf && PD.sg.vf.ph === 2), VT); await shot('49dive');
  await play(() => (PD.sg.boss && PD.sg.boss.st === 'ground') || !(PD.sg.vf && PD.sg.vf.ph === 2), VT); await shot('49ground');
  // the stones to the seam island, then the seam
  await play(() => PD.sg.vf && PD.sg.vf.ph === 'st', VT); await p.waitForTimeout(1500); await shot('49stones');
  await play(() => PIF.G.cp >= 6 && PD.free && PD.sg.on, VT);
  { const k = await ev(() => ({ far: pdOkMl(...pdPolar(-90, 11.5)), seam: pdOkMl(...PD_VF_SEAM), shield: !!PD.sg.boss.shield, anc: PD.sg.vf.anc.filter(a => a.on).length }));
    console.log('phase 3', JSON.stringify(k)); if (k.far || !k.seam || !k.shield || k.anc < 2) errs.push('SEAM the far island still there, or no shield and anchors ' + JSON.stringify(k)); }
  console.log('the seam', JSON.stringify(await fight())); await p.waitForTimeout(1200); await shot('50seam');
  await play(() => (PD.sg.vf && PD.sg.vf.broken >= 1) || PIF.G.cp >= 7, VT); await p.waitForTimeout(300); await shot('50anchor');
  await play(() => (PD.sg.boss && PD.sg.boss.st === 'down') || !PD.free || PIF.G.cp >= 7, VT);
  if (await ev(() => !(PD.sg.vf && PD.sg.vf.ph === 4))) { await line('Noted'); await p.waitForTimeout(300); await shot('50noted'); }
  if (await ev(() => !(PD.sg.vf && PD.sg.vf.ph === 4))) { await line('Yours is the last one'); await p.waitForTimeout(400); await shot('50file'); }
  // the last of him, on the seam island, with Wukong out and Vox held
  await play(() => PD.sg.vf && PD.sg.vf.ph === 4 && PD.free, VT); await p.waitForTimeout(1500); await shot('50last');
  { const k = await ev(() => ({ held: PD.sg.voxHeld, wk: PD.ml.wk.o.visible, noWk: PD.sg.noWk })); console.log('last round', JSON.stringify(k)); if (!k.held || !k.noWk) errs.push('LAST Vox not held or Wukong still fighting ' + JSON.stringify(k)); }
  await line('Paid isn'); await p.waitForTimeout(300); await shot('50zero');
  await play(() => PIF.G.cp >= 7, VT);
  console.log('Vance down', JSON.stringify(await fight()), 'dry', await ev(() => window.__bot.dry || 0));
  if (await ev(() => window.__bot.dry || 0)) errs.push('AMMO the rifle ran dry in a fight');
  await bot('off');
  { const c = await ev(() => window.__bot.vfc || {}); console.log('his attacks the bot saw', JSON.stringify(c)); const miss = ['burst', fromW ? '' : 'fan', 'strafe', 'stones', 'beam'].filter(Boolean).filter(k => !c[k]); if (miss.length) errs.push('VANCE never saw ' + miss.join(', ')); }
  { const v = await ev(() => PD.sg.vgLog); console.log('vance lasted', JSON.stringify(v));
    if (VG_FULL && (!v || v.hits < 150 || v.t < 120)) errs.push('VANCE the fight was too short ' + JSON.stringify(v)); }
  await line('File escalated'); await p.waitForTimeout(500); await shot('51shard');
  await line('Go\\. Go, go'); await p.waitForTimeout(400); await shot('52run');
  await until(() => PD.ruf.hang, 120000); await p.waitForTimeout(600); await shot('52rim');
  // the grip: hold for a while, let go, and it always ends in the slip; Leo's arm and Vox's hand both in view
  await until(() => PD.sg.grip && !PD.sg.grip.slip, 120000, false);
  await ev(() => { window.__pdGripHold = true; }); await p.waitForTimeout(2600); await shot('53grip');
  { const g = await ev(() => { const T = R3.T3, c = PD.cam, S = PD.sg, F = PD.ruf; c.updateMatrixWorld(); const cp = [c.position.x, c.position.y, c.position.z];
      const one = (o, sk) => { const v = o.getWorldPosition(new T.Vector3()), n = v.clone().project(c); return { ndc: [+n.x.toFixed(2), +n.y.toFixed(2)], in: Math.abs(n.x) < 1 && Math.abs(n.y) < 1 && n.z < 1, see: pdSeeOk(cp, [v.x, v.y, v.z], sk) }; };
      return { arm: S.garm && S.garm.g.visible ? one(S.garm.hand, [S.garm.g, F.e.o]) : null, vox: one(F.e.arms[1].hd, [S.garm && S.garm.g, F.e.o].filter(Boolean)) }; });
    console.log('grip view', JSON.stringify(g)); if (!g.arm || !g.arm.in || !g.vox.in || !g.vox.see) errs.push('GRIP Leo\'s arm or Vox\'s hand not in view ' + JSON.stringify(g)); }
  await ev(() => { window.__pdGripHold = false; });
  await until(() => PD.sg.grip && PD.sg.grip.slip, 60000, false);
  { const g = await ev(() => PD.sg.grip); console.log('grip', JSON.stringify(g)); if (!g.slip || g.t < 5.5) errs.push('GRIP it didn\'t end in the slip at about 6 s ' + JSON.stringify(g)); }
  await until(() => PD.ruf.hang && PD.ruf.hang.fall > 4, 60000, false); await p.waitForTimeout(800); await shot('54fall');
  await until(() => PD.mark && PD.mark.id === 'seated', 120000); await p.waitForTimeout(1500); await shot('55seated');
  { const f = await ev(() => { const T = R3.T3, c = PD.cam, L = PD.ml.decoy; c.updateMatrixWorld(); L.o.updateMatrixWorld(true); const cp = [c.position.x, c.position.y, c.position.z];
      return L.legs.map(l => { const v = new T.Vector3(0, -.78, 0); l.localToWorld(v); const n = v.clone().project(c); return { ndc: [+n.x.toFixed(2), +n.y.toFixed(2)], in: Math.abs(n.x) < .95 && Math.abs(n.y) < .95 && n.z < 1, see: pdSeeOk(cp, [v.x, v.y, v.z], [L.o]), y: +v.y.toFixed(2) }; }); });
    console.log('seated feet', JSON.stringify(f)); if (f.some(q => !q.in || !q.see || q.y > 0)) errs.push('SEAT Leo\'s legs not hanging in view ' + JSON.stringify(f)); }
  { const k = await ev(() => ({ isl: pdOkMl(...pdPolar(30, 11.5)), stone: pdOkMl(...pdPolar(30, 6.1)), hub: pdOkMl(.5, .5) })); console.log('sunk (Vox\'s island)', JSON.stringify(k));
    if (k.isl || k.stone || !k.hub) errs.push('SUNK Vox\'s island can still be stood on ' + JSON.stringify(k)); }
  // after the siege: Leo alone among the agents; the holding cell; they wake; Wukong sends him back; the summit
  await until(() => PIF.G.obj === 'Look around' && PD.free, 90000); await p.waitForTimeout(2500); await shot('55aftermath');
  if (!(await ev(() => PD.ml.home.visible && !PD.ml.rim1.visible))) errs.push('AFTER the portal should stand there dead and dark');
  if (await ev(() => (PD.sg.civ || []).filter(c => c.e.o.visible).length) < 4) errs.push('AFTER the agents should be lying on the hub');
  { const k = await ev(() => ({ keeps: (PD.sg.keeps || []).length, down: PD.sg.down })); console.log('keepsakes left on the stone', JSON.stringify(k)); if (!from5 && k.down >= 6 && !k.keeps) errs.push('KEEP no keepsakes left by ' + k.down + ' agents'); }
  await until(() => PD.post && PD.post.stage === 'giant', 240000); await p.waitForTimeout(2500); await shot('56cell');
  await line('Where is this'); await p.waitForTimeout(500); await shot('57wake');
  await line('My daughter'); await p.waitForTimeout(500); await shot('58beads');
  { const h = await ev(() => (PD.sg.civ || []).filter(c => c.e.hel && c.e.hel.g.parent === c.e.head).length); if (h) errs.push('WAKE ' + h + ' still in their helmets'); }
  await line('They were people'); await p.waitForTimeout(500); await shot('59people');
  await line('Go back'); await p.waitForTimeout(500); await shot('60goback');
  await until(() => PD.where === 'peak', 60000); await p.waitForTimeout(2500); await shot('61summit');
  await line('Since when is there a sea'); await p.waitForTimeout(500); await shot('61sea');
  await line('That isn'); await p.waitForTimeout(500); await shot('62patch');
  await line('It always has been'); await p.waitForTimeout(500); await shot('62ranger');
  if (await ev(() => !/^The man in the mask$/.test(document.getElementById('dlgN').textContent))) errs.push('SUMMIT the masked man is labelled ' + await ev(() => document.getElementById('dlgN').textContent) + ', not unnamed');
  await line('Get some sleep'); await p.waitForTimeout(500); await shot('63mask');
  if (await ev(() => !PD.peak || !PD.peak.climb || !PD.peak.climb.diag.visible || !PD.peak.frz)) errs.push('SUMMIT no diagram, or the flag not frozen');
  console.log('fails in Chapter 5', fails.length + 1, JSON.stringify(fails));
  // Leo on his mark: in each of Chapter 5's scenes that happen in one place, he's on it and still the whole time
  const ml = await ev(() => (PD.markLog || []).map(r => ({ id: r.id, bad: r.bad, n: r.n })));
  console.log('marks', JSON.stringify(ml), 'stills', [...marks].join(','));
  for (const id of ['vance in', 'freeze', 'vox taken', 'his file', 'vance down', 'vox falls', 'seated', 'wake', 'sent']) if (!ml.some(r => r.id === id && r.n > 0)) errs.push('MARK no scene on the mark ' + id);
  for (const r of ml) if (r.bad) errs.push('MARK Leo left his mark in ' + r.id + ' (' + r.bad + ' of ' + r.n + ' frames)');
  markRun = false;
  // the end card, then the scene after the credits (tests/postcredits.js covers it in detail)
  await until(() => PD.post && PD.post.id === 1 && PD.where === 'post', 120000); await p.waitForTimeout(1500); await shot('67post1');
  await until(() => PIF.G.mode === 'menu', 240000); await p.waitForTimeout(1200); await shot('40menu');
  console.log('save', await ev(() => localStorage.getItem('pif-pd')), 'menu', await ev(() => document.getElementById('mNewS').textContent));
  if (await ev(() => document.getElementById('mNewS').textContent) !== 'All chapters played') errs.push('MENU the menu doesn\'t say All chapters played');
  console.log('hscroll', await ev(() => document.documentElement.scrollWidth > innerWidth));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
