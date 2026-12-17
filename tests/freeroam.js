const { chromium } = require('playwright');
// Run with the game served locally, e.g. python3 -m http.server 8000, then: node tests/freeroam.js [screenshot-dir]
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 200)); });
  const ev = (f, a) => p.evaluate(f, a);
  const st = () => ev(() => ({ obj: PIF.G.obj, scene: PIF.G.scene, card: PIF.G.card, failed: PIF.G.failed, quest: PIF.G.quest, brawl: !!PIF.G.brawl, q: JSON.stringify(ROAM.q), cash: ROAM.cash, hp: Math.round(PIF.P.hp), pm: PIF.P.mode }));
  async function until(fn, ms = 60000, adv = true, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, arg)) return true; if (adv) await p.keyboard.press('Enter'); await p.waitForTimeout(150); } console.log('TIMEOUT', fn.toString().slice(0, 120), JSON.stringify(await st()), errs.slice(-3)); return false; }
  async function hold(ms) { const o0 = await ev(() => PIF.G.obj + JSON.stringify(PIF.G.flags)); await p.keyboard.down('KeyE'); const t0 = Date.now(); while (Date.now() - t0 < ms * 8) { await p.waitForTimeout(250); if (await ev(() => PIF.G.obj + JSON.stringify(PIF.G.flags)) !== o0) break; } await p.keyboard.up('KeyE'); console.log('  prompt was', await ev(() => PIF.G.prompt && PIF.G.prompt.label)); }
  const tp = (x, y) => ev(([x, y]) => { PIF.P.x = x; PIF.P.y = y; }, [x, y]);
  const talk = async id => { await ev(id => { const g = PIF.G.npcs.find(n => n.giver === id); PIF.P.x = g.x + 12; PIF.P.y = g.y; }, id); await p.waitForTimeout(400); await p.keyboard.press('KeyE'); await p.waitForTimeout(300); };
  const winBrawl = async () => { await until(() => PIF.G.brawl, 30000); const c0 = await ev(() => ROAM.cash); await ev(() => { BR.foes.forEach(f => foeTakeHit(f, 999)); }); await until(c0 => !PIF.G.brawl || ROAM.cash > c0, 20000, false, c0); };
  await p.goto(BASE + '/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
  await p.goto(BASE + '/index.html?ch=9'); await p.waitForTimeout(3000);
  for (let i = 0; i < 6; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(150); }
  await ev(() => { GD.R = 0; GD.near = 0; PIF.G.posts = null; LIFE.encT = 1e9; LIFE.stormT = 1e9; });
  console.log('start', JSON.stringify(await st()), await ev(() => PIF.G.items.length + ' items, givers ' + PIF.G.npcs.filter(n => n.giver).length));
  // 1. the ring: two wins and the scripted loss
  await talk('ring'); await until(() => /ring in the dunes/.test(PIF.G.obj), 30000);
  await ev(() => { const r = PLACES.ring; PIF.P.x = r.x + 100; PIF.P.y = r.y; });
  await until(() => PIF.G.brawl, 60000);
  await p.waitForTimeout(800); await p.screenshot({ path: out + '/u_ring1.png' });
  // let Faisal swing at a blocking player for a few seconds: blocking should keep damage small
  await ev(() => { BTN.block = true; const f = BR.foes[0]; PIF.P.x = f.x - 18; PIF.P.y = f.y; PIF.P.a = 0; f.br.cd = 0; });
  await p.waitForTimeout(6000); const hpBlock = await ev(() => PIF.P.hp); await ev(() => { BTN.block = false; });
  await p.screenshot({ path: out + '/u_ring_block.png' });
  console.log('hp after blocking', Math.round(hpBlock));
  // punch for real a few times
  await ev(() => { const f = BR.foes[0]; PIF.P.a = Math.atan2(f.y - PIF.P.y, f.x - PIF.P.x); });
  for (let i = 0; i < 4; i++) { await p.mouse.move(320, 180); await ev(() => { BTN.fire = true; }); await p.waitForTimeout(250); await ev(() => { BTN.fire = false; }); await p.waitForTimeout(350); }
  console.log('faisal hp after punches', await ev(() => Math.round(BR.foes[0].br.hp)));
  await winBrawl(); console.log('fight1', JSON.stringify(await st()));
  await winBrawl(); console.log('fight2', JSON.stringify(await st()));
  await until(() => PIF.G.brawl, 60000); await ev(() => { BR.lose.after = 1; }); await p.waitForTimeout(1500); await p.screenshot({ path: out + '/u_champ.png' });
  await until(() => PIF.G.card === 'down', 60000, false); await p.waitForTimeout(1500); await p.screenshot({ path: out + '/u_down.png' });
  await until(() => !PIF.G.quest, 60000); console.log('champ loss', JSON.stringify(await st()));
  // 2. the ledger
  await talk('ledger'); await until(() => /ledger back from/.test(PIF.G.obj), 30000);
  await ev(() => { GD.R = 0; const a = PLACES.ledger; PIF.P.x = a.x; PIF.P.y = a.y + 10; }); await p.waitForTimeout(400); await hold(2500);
  await until(() => /back to Yusuf/.test(PIF.G.obj), 10000, false);
  await ev(() => { const a = PLACES.yusuf; PIF.P.x = a.x + 10; PIF.P.y = a.y; }); await until(() => !PIF.G.quest, 30000); console.log('ledger', JSON.stringify(await st()));
  // 3. the rematch
  await talk('ring'); await until(() => /ring in the dunes/.test(PIF.G.obj), 30000);
  await ev(() => { const r = PLACES.ring; PIF.P.x = r.x + 100; PIF.P.y = r.y; });
  await winBrawl(); await until(() => !PIF.G.quest, 30000); console.log('rematch', JSON.stringify(await st()));
  // 4. fares
  await talk('fares'); await until(() => /taxi/.test(PIF.G.obj), 30000);
  await ev(() => { const t = PIF.G.cars.find(c => c.kind === 'taxi' && c.enter); enterCar(t); });
  await until(() => PIF.P.mode === 'car', 8000, false);
  for (let i = 0; i < 3; i++) { await until(() => /Fare/.test(PIF.G.obj), 10000, false); await ev(i => { const t = PLACES.fares[i], c = PIF.P.car; c.x = t.x; c.y = t.y; c.vx = c.vy = 0; }, i); await until((i) => !new RegExp('Fare ' + (i + 1) + ' of').test(PIF.G.obj), 10000, false, i); }
  await until(() => !PIF.G.quest, 30000); console.log('fares', JSON.stringify(await st()));
  await ev(() => { if (PIF.P.car) exitCar(); });
  // 5. old debts: the jump you lose, then the garage
  await talk('debts'); await until(() => /old cinema/.test(PIF.G.obj), 30000);
  await ev(() => { const a = PLACES.meet; PIF.P.x = a.x; PIF.P.y = a.y; });
  await until(() => PIF.G.brawl, 30000); await ev(() => { BR.lose.after = 1; }); await p.waitForTimeout(1200); await p.screenshot({ path: out + '/u_jump.png' });
  await until(() => /garage/.test(PIF.G.obj), 90000); console.log('jumped', JSON.stringify(await st()));
  await ev(() => { GD.R = 0; doorUse(LIFE.doors.find(d => d.id === 'garage')); });
  await until(() => PIF.G.brawl, 30000); await p.waitForTimeout(1000); await p.screenshot({ path: out + '/u_daoud.png' });
  await winBrawl(); await until(() => /back to Tariq/.test(PIF.G.obj) && !PIF.G.scene, 20000);
  await ev(() => leaveRoom()); await until(() => PIF.G.level.name === 'Dubai', 10000, false);
  await ev(() => { const a = PLACES.tariq; PIF.P.x = a.x + 10; PIF.P.y = a.y; }); await until(() => !PIF.G.quest, 30000); console.log('debts', JSON.stringify(await st()));
  // 6. postcards
  for (let i = 0; i < 8; i++) { if (i === 2 || i === 3) continue; await ev(i => { const c = PLACES.cards[i]; PIF.P.x = c.x + 5; PIF.P.y = c.y; }, i); await p.waitForTimeout(400); await p.keyboard.press('KeyE'); await p.waitForTimeout(300); }
  // the two indoor postcards, and everything else behind the doors
  const enter = async id => { await ev(id => doorUse(LIFE.doors.find(d => d.id === id)), id); await until(() => PIF.G.level.name !== 'Dubai', 10000, false); await p.waitForTimeout(600); };
  const leave = async () => { await ev(() => leaveRoom()); await until(() => PIF.G.level.name === 'Dubai', 10000, false); await p.waitForTimeout(600); };
  const use = async label => { await ev(l => { const it = PIF.G.items.find(i => i.label.startsWith(l)); PIF.P.x = it.x + 4; PIF.P.y = it.y; }, label); await p.waitForTimeout(400); await p.keyboard.press('KeyE'); await p.waitForTimeout(500); };
  await enter('records'); await use('Put a record on'); console.log('record radio', await ev(() => AU.rad && AU.rad.st)); await use('Pick up the postcard'); await leave();
  console.log('record off after leaving', await ev(() => AU.rad && AU.rad.st));
  await enter('cafe'); await ev(() => { PIF.P.hp = 40; }); await use('Pick up the postcard'); const c0 = await ev(() => ROAM.cash); await use('Karak'); console.log('karak', await ev(c0 => [c0 - ROAM.cash, Math.round(PIF.P.hp)], c0)); await leave();
  await p.waitForTimeout(4500);
  console.log('cards', await ev(() => Object.keys(ROAM.cards).length), 'cash', await ev(() => ROAM.cash));
  // the club: heavy bag and a sparring win
  await enter('club'); await use('Work the heavy bag'); for (let i = 0; i < 8; i++) { await ev(() => { BTN.fire = true; }); await p.waitForTimeout(120); await ev(() => { BTN.fire = false; }); await p.waitForTimeout(120); }
  await until(() => !PIF.G.brawl, 60000, false); console.log('bag', await ev(() => ROAM.bag));
  await use('Spar with Karim'); await p.waitForTimeout(1200); await p.screenshot({ path: out + '/u_spar.png' }); await winBrawl(); await until(() => !PIF.G.scene && !PIF.G.brawl, 30000); console.log('sparred', await ev(() => ROAM.sparred)); await leave();
  // home: sleep, save, the board
  await enter('home'); const t0 = await ev(() => LIFE.tod); await ev(() => { const it = PIF.G.items.find(i => i.label.startsWith('Sleep')); PIF.P.x = it.x; PIF.P.y = it.y; }); await p.keyboard.down('KeyE'); await p.waitForTimeout(4000); await p.keyboard.up('KeyE'); await p.waitForTimeout(1500);
  console.log('slept', await ev(t0 => ((LIFE.tod - t0 + 24) % 24).toFixed(1), t0)); await use('Save here'); console.log('spawn', await ev(() => ROAM.spawn)); await leave();
  // a car parked outside survives a trip indoors
  await ev(() => { const d = LIFE.doors.find(d => d.id === 'cafe'); window.__car = addCar('sedan', d.x - Math.cos(d.a) * 60, d.y - Math.sin(d.a) * 60, 0, { parked: true }); }); await enter('cafe'); await leave();
  console.log('car kept', await ev(() => PIF.G.cars.includes(window.__car)));
  // locked during a chase
  await ev(() => { PIF.G.pursuit = { cars: [], escT: 0, bustT: 0, o: {} }; doorUse(LIFE.doors.find(d => d.id === 'home')); }); await p.waitForTimeout(500); console.log('locked in chase', await ev(() => PIF.G.level.name)); await ev(() => { PIF.G.pursuit = null; });
  // a stall, the abra, the metro
  await ev(() => { PIF.P.hp = 50; const s = STALLS[0]; PIF.P.x = s.pos.x; PIF.P.y = s.pos.y; }); await p.waitForTimeout(400); const c1 = await ev(() => ROAM.cash); await p.keyboard.press('KeyE'); await p.waitForTimeout(500); console.log('shawarma', await ev(c1 => [c1 - ROAM.cash, Math.round(PIF.P.hp)], c1));
  const y0 = await ev(() => { const it = PIF.G.items.find(i => i.label.startsWith('Take the abra')); return it.y; }); await use('Take the abra'); await until(() => PIF.G.card, 15000, false); await until(() => !PIF.G.card && !PIF.G.scene, 30000); console.log('abra moved', await ev(y0 => Math.round(Math.abs(PIF.P.y - y0)), y0));
  const m0 = await ev(() => { const it = PIF.G.items.find(i => i.label.startsWith('Ride the metro')); return it.y; }); await use('Ride the metro'); await until(() => PIF.G.card, 15000, false); await until(() => !PIF.G.card && !PIF.G.scene, 30000); console.log('metro moved', await ev(m0 => Math.round(Math.abs(PIF.P.y - m0)), m0));
  // radio in a car
  await ev(() => { const c = addCar('sedan', PIF.P.x, PIF.P.y, 0, {}); enterCar(c); }); await p.keyboard.press('KeyR'); await p.waitForTimeout(500); await p.keyboard.press('KeyR'); await p.waitForTimeout(500); console.log('radio', await ev(() => [LIFE.radio, AU.rad && AU.rad.st]));
  // the call to prayer
  await ev(() => { LIFE.tod = 12.39; LIFE.prayed = -1; }); await p.waitForTimeout(3000); console.log('prayer', await ev(() => LIFE.prayed));
  // encounters: each one, forced
  await ev(() => { exitCar(); });
  for (const id of ['directions', 'pickpocket', 'breakdown', 'race']) {
    if (id === 'breakdown' || id === 'race') await ev(() => { const n = PIF.G.level.nodes[40]; const c = addCar('sedan', n.x, n.y + 120, -Math.PI / 2, {}); enterCar(c); c.sp = 0; });
    await ev(id => { ROAM.cash = Math.max(ROAM.cash, 200); LIFE.encT = 0; LIFE.enc = null; const keep = ENCOUNTERS; window.__force = id; for (const k in keep) keep[k].__w = keep[k].when; for (const k in keep) keep[k].when = k === id ? keep[k].__w : () => false; }, id);
    await until(id => LIFE.enc === id, 20000, false, id);
    const cash = await ev(() => ROAM.cash);
    if (id === 'directions') { await until(() => !PIF.G.scene, 20000); await ev(() => { const t = PIF.G.target; PIF.P.x = t.x; PIF.P.y = t.y; const f = PIF.G.npcs.find(n => n.state === 'buddy') || PIF.G.npcs.filter(n => n.key === 'pTourist').pop(); /* the one following Leo, not a passer-by with the same look */ f.x = t.x + 10; f.y = t.y; }); }
    if (id === 'pickpocket') { await until(() => /pickpocket/.test(PIF.G.obj) || LIFE.enc !== 'pickpocket', 60000, false); await p.screenshot({ path: out + '/u_pick.png' }); for (let k = 0; k < 20; k++) { await p.waitForTimeout(400); const done = await ev(() => { const t = PIF.G.target; if (t && LIFE.enc === 'pickpocket') { PIF.P.x = t.x + 5; PIF.P.y = t.y; return false; } return true; }); if (done) break; } }
    if (id === 'breakdown') { await until(() => /broken down/.test(PIF.G.obj), 20000, false); await ev(() => exitCar()); await ev(() => { const it = PIF.G.items.find(i => /jump/.test(i.label)); PIF.P.x = it.x + 4; PIF.P.y = it.y; }); await p.keyboard.down('KeyE'); await until(() => LIFE.enc !== 'breakdown' || PIF.G.scene, 60000, false); await p.keyboard.up('KeyE'); }
    if (id === 'race') { await p.waitForTimeout(800); await p.keyboard.press('KeyE'); await until(() => /Race to the finish/.test(PIF.G.obj), 20000, false); await p.screenshot({ path: out + '/u_race.png' }); await ev(() => { const t = PIF.G.target, c = PIF.P.car; c.x = t.x; c.y = t.y; c.vx = c.vy = 0; }); }
    await until(id => LIFE.enc !== id, 60000, true, id);
    console.log('encounter', id, 'paid', await ev(c => ROAM.cash - c, cash));
    await ev(() => { for (const k in ENCOUNTERS) ENCOUNTERS[k].when = ENCOUNTERS[k].__w; if (PIF.P.car) exitCar(); });
  }
  console.log('end', JSON.stringify(await st()), 'cards', await ev(() => Object.keys(ROAM.cards).length));
  console.log('ERRS', errs.slice(0, 8)); await b.close();
})();
