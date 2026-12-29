// Chapter 8's mechanisms, one check each (each one failed before its fix):
//   tap      a tap anywhere on a phone moves a cutscene's dialogue on (the invisible touch controls ate it)
//   trap     closing a door while standing in it doesn't shut Leo inside the wall
//   reach    a door's prompt shows from either side when Leo is up against it
//   safe     the safe in Kesar's alcove is solid
//   feedback closing a door you're standing in says why, out loud and on screen
//   cpoffice reaching the office saves a checkpoint, and a retry starts inside
//   cpgate   the fight with Imran saves a checkpoint near the gate, not back at the office
// Run with the game served locally: node tests/ch8mech.js [name ...]
const { open } = require('./lib');
const only = process.argv.slice(2), want = n => !only.length || only.includes(n);
const res = [];
const ok = (n, pass, info) => { res.push([n, pass]); console.log(pass ? 'PASS' : 'FAIL', n, info ? JSON.stringify(info) : ''); };
const toChapter8 = async (T, q = 'ch=8') => { await T.start(q); await T.until(() => PIF.G.ch === 8 && PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card && PIF.G.obj, 90000); await T.ev(() => { GD.R = 0; GD.near = 0; }); };
(async () => {
  if (want('tap')) {
    const T = await open({ touch: true, viewport: { width: 390, height: 844 } }), { p, ev } = T;
    await T.start('ch=8'); await T.until(() => PIF.G.scene && !document.getElementById('dlg').classList.contains('hide') && document.getElementById('dlgMore') && !document.getElementById('dlgMore').classList.contains('hide'), 60000, false);
    const before = await ev(() => document.getElementById('dlgT').textContent);
    // the left half of the screen (the joystick's area) and the right (the look pad): both should move the line on
    let moved = 0;
    for (const [x, y] of [[90, 520], [300, 520]]) { const t0 = await ev(() => document.getElementById('dlgT').textContent); await p.touchscreen.tap(x, y); await p.waitForTimeout(900); if (await ev(() => document.getElementById('dlgT').textContent) !== t0) moved++; await T.until(() => !document.getElementById('dlgMore').classList.contains('hide') || !PIF.G.scene, 8000, false); }
    ok('tap', moved === 2, { moved, before }); await T.b.close();
  }
  if (want('trap') || want('feedback')) {
    const T = await open(), { p, ev } = T; await toChapter8(T);
    await ev(() => { const d = PIF.G.level.dmap.get(10 * 4096 + 30); d.want = 1; d.open = 1; PIF.P.x = 30.5 * 40; PIF.P.y = 10.5 * 40; PIF.P.a = -Math.PI / 2; });
    await p.waitForTimeout(400); const pr = await ev(() => PIF.G.prompt && PIF.G.prompt.label);
    await p.keyboard.press('KeyE'); await p.waitForTimeout(700);
    const toast = await ev(() => { const t = document.getElementById('toast'); return t && !t.classList.contains('out') ? t.textContent : ''; });
    await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW');
    const r = await ev(() => ({ y: Math.round(PIF.P.y), open: PIF.G.level.dmap.get(10 * 4096 + 30).open }));
    if (want('trap')) ok('trap', r.y < 405, { prompt: pr, ...r });
    if (want('feedback')) ok('feedback', /doorway/i.test(toast), { toast });
    await T.b.close();
  }
  if (want('reach')) {
    const T = await open(), { p, ev } = T; await toChapter8(T);
    // inside the vestibule, up against the front door (Leo's body is 6 wide in first person, so he can get to y 394)
    const r = [];
    for (const [x, y, a] of [[30.5, 9.82, Math.PI / 2], [30.5, 11.18, -Math.PI / 2], [33.82, 5.5, 0], [35.18, 5.5, Math.PI]]) { await ev(([x, y, a]) => { PIF.P.x = x * 40; PIF.P.y = y * 40; PIF.P.a = a; }, [x, y, a]); await p.waitForTimeout(400); r.push(await ev(() => PIF.G.prompt && PIF.G.prompt.label)); }
    ok('reach', r.every(l => /door/.test(l || '')), r); await T.b.close();
  }
  if (want('safe')) {
    const T = await open(), { ev } = T; await toChapter8(T);
    const r = await ev(() => { const L = PIF.G.level; return circleHits(L, 35.6 * 40, 9.3 * 40, 6); });
    ok('safe', r === true, { solid: r }); await T.b.close();
  }
  if (want('cpoffice')) {
    const T = await open(), { p, ev } = T; await toChapter8(T);
    await ev(() => { PIF.P.x = 30.5 * 40; PIF.P.y = 8.5 * 40; }); await p.waitForTimeout(1200);
    const cp = await ev(() => ({ cp: PIF.G.cp, save: PIF.SAVE().cp, obj: PIF.G.obj }));
    await ev(() => PIF.startChapter(8, PIF.SAVE().cp, 1)); await T.until(() => PIF.G.mode === 'play' && !PIF.G.scene && /passport/.test(PIF.G.obj), 60000);
    const at = await ev(() => ({ tx: Math.floor(PIF.P.x / 40), ty: Math.floor(PIF.P.y / 40), obj: PIF.G.obj }));
    ok('cpoffice', cp.save >= 2 && /passport/.test(cp.obj) && at.ty <= 9 && at.ty >= 4 && at.tx >= 23 && at.tx <= 39, { cp, at }); await T.b.close();
  }
  if (want('cpgate')) {
    const T = await open(), { p, ev } = T; await T.start('ch=8&cp=5'); await T.until(() => /west gate/.test(PIF.G.obj) && !PIF.G.scene, 90000);
    const cp0 = await ev(() => PIF.SAVE().cp);
    // walk towards the gate until Imran's lot come for him, then fail
    await ev(() => { PIF.P.x = 12 * 40; PIF.P.y = 20.5 * 40; }); await p.waitForTimeout(1500);
    const cp1 = await ev(() => PIF.SAVE().cp);
    await ev(() => PIF.startChapter(8, PIF.SAVE().cp, 1)); await T.until(() => PIF.G.mode === 'play' && !PIF.G.scene && /west gate/.test(PIF.G.obj), 60000);
    const at = await ev(() => ({ tx: Math.floor(PIF.P.x / 40), ty: Math.floor(PIF.P.y / 40), imran: (() => { const im = PIF.G.guards.find(g => g.key === 'imran'); return im ? Math.round(Math.hypot(im.x - PIF.P.x, im.y - PIF.P.y) / 40) : -1; })() }));
    ok('cpgate', cp1 > cp0 && at.imran > 0 && at.imran <= 16, { cp0, cp1, at }); await T.b.close();
  }
  const f = res.filter(r => !r[1]); console.log(f.length ? 'FAILED: ' + f.map(r => r[0]).join(' ') : 'all passed'); process.exit(f.length ? 1 : 0);
})();
