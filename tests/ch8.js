// Chapter 8 played honestly to the credits (CH8PLAY): the guards are left as they are, the gun is holstered with H
// (not swapped for the knife) to walk past Kesar, Imran is shot down, and Leo walks to Noor's car holstered.
// Without CH8PLAY it is the scripted run below. Chapter 8 (Jebel Ali Port), played to the credits on foot: every door on the way, every objective, Kesar,
// Imran at the gate, the walk to Noor's car and the end (the dawn, arrivals, the 04:30 stamp, the credits).
// Run with the game served locally (python3 -m http.server 8000), then: node tests/ch8.js [screenshot-dir]
// Prints one line per step and a list of what broke; exits 1 if anything did.
const { open } = require('./lib');
(async () => {
  const out = process.argv[2] || '.';
  const T = await open(), { p, ev, st } = T, bad = [];
  const step = async (name, f) => { const r = await f(); console.log(name, JSON.stringify(r && r.ok === false ? r : await st())); if (r && r.ok === false) bad.push(name + ': ' + r.why); return r; };
  const honest = !!process.env.CH8PLAY;
  const quiet = () => honest ? null : ev(() => { GD.R = 0; GD.near = 0; for (const g of PIF.G.guards) if (g.state !== 'down') { g.state = 'patrol'; g.sus = 0; } });
  await T.start('ch=8');
  await T.until(() => /office/.test(PIF.G.obj) && !PIF.G.scene, 90000);
  await p.screenshot({ path: out + '/c8_start.png' });
  await quiet();
  // through the hole in the fence and up the container rows to the front door, then in
  await step('to the front door', () => T.walkTo(30, 11));
  await step('through the front door', () => T.walkTo(30, 8));
  await T.until(() => /passport/.test(PIF.G.obj), 5000, false);
  await p.screenshot({ path: out + '/c8_hall.png' });
  await step("into Kesar's office", () => T.walkTo(36, 6));
  await step('to the passport', () => T.walkTo(37, 6));
  await T.hold(1700);
  if (!await ev(() => PIF.G.flags.pass)) bad.push('passport: holding E did not take it ' + JSON.stringify(await st()));
  await step('to the laptop', () => T.walkTo(38, 7));
  await T.hold(4600);
  if (!await ev(() => PIF.G.flags.sent)) bad.push('laptop: holding E did not send the ledger ' + JSON.stringify(await st()));
  await p.screenshot({ path: out + '/c8_office.png' });
  // Kesar comes in through the front; then he stands between Leo and the door
  await T.until(() => /Kesar is between/.test(PIF.G.obj) && !PIF.G.scene, 60000);
  await p.screenshot({ path: out + '/c8_kesar.png' });
  if (honest) { await ev(() => { PIF.P.wpn = 'gun'; }); await p.keyboard.press('KeyH'); await p.waitForTimeout(300); if (await ev(() => PIF.P.wpn) !== 'none') bad.push('H did not holster at Kesar'); }
  else await ev(() => { PIF.P.wpn = 'knife'; });
  const kp = await ev(() => { const k = PIF.G.npcs.find(n => n.look === LOOK.kesar); return k && [Math.floor(k.x / 40), Math.floor(k.y / 40)]; });
  await step('walk past Kesar', () => T.walkTo(35, 5));
  await T.until(() => /west gate/.test(PIF.G.obj) && !PIF.G.scene, 30000);
  // out the way he came in: the hall, the archway, the front door
  await quiet();
  await step('back through the hall', () => T.walkTo(30, 8));
  await step('out the front door', () => T.walkTo(30, 12));
  await p.screenshot({ path: out + '/c8_out.png' });
  // Imran in the gate: put him down
  if (honest) {
    // draw (H), walk towards the gate, and shoot Imran down the way a player would: face him, pull the trigger, reload
    await p.keyboard.press('KeyH'); await p.waitForTimeout(200);
    await step('towards the west gate', () => T.walkTo(13, 20, { stuck: 6000 }));
    const t0 = Date.now(); let down = false;
    while (Date.now() - t0 < 90000) {
      down = await ev(async () => { const im = PIF.G.guards.find(g => g.key === 'imran'); if (!im || im.state === 'down' || im.hp < 80) return true; if (PIF.G.scene || PIF.G.failed) return !!PIF.G.scene;
        PIF.P.a = Math.atan2(im.y - PIF.P.y, im.x - PIF.P.x); PIF.P.pitch = 0;
        // the trigger: the Fire button held for a few frames (a mouse click needs pointer lock, which headless can't take)
        const b = document.getElementById('bFire'), o = { pointerId: 3, pointerType: 'touch', bubbles: true }; b.dispatchEvent(new PointerEvent('pointerdown', o)); for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r)); b.dispatchEvent(new PointerEvent('pointerup', o)); return false; });
      if (down) break;
      if (await ev(() => PIF.G.failed)) { bad.push('died at the gate ' + JSON.stringify(await st())); await p.keyboard.press('Enter'); }
      await p.waitForTimeout(160);
    }
    if (!down) bad.push('Imran never went down ' + JSON.stringify(await st()));
  } else {
  await ev(() => { const im = PIF.G.guards.find(g => g.key === 'imran'); if (im) im.hp = 10; });
  await step('to the west gate', async () => { const r = await T.walkTo(4, 20, { stuck: 6000 }); await ev(() => { const im = PIF.G.guards.find(g => g.key === 'imran'); if (im && im.state !== 'down') knockDown(im, 'shot'); }); return r; });
  }
  await T.until(() => /Get to Noor/.test(PIF.G.obj) && !PIF.G.scene, 120000);
  await p.screenshot({ path: out + '/c8_gate.png' });
  await quiet();
  if (honest) { await p.keyboard.press('KeyH'); await p.waitForTimeout(300); if (await ev(() => PIF.P.wpn) !== 'none') bad.push('H did not holster after the gate ' + JSON.stringify(await st())); }
  await step("to Noor's car", () => T.walkTo(1, 18));
  if (!await T.until(() => PIF.G.card === 'dawn', 20000)) bad.push("Noor's car: the dawn never started " + JSON.stringify(await st()));
  await p.waitForTimeout(1500); await p.screenshot({ path: out + '/c8_dawn.png' });
  if (honest) { await p.keyboard.press('KeyH'); await p.waitForTimeout(300); console.log('holster in the ending', JSON.stringify(await ev(() => ({ wpn: PIF.P.wpn, card: PIF.G.card })))); }
  const th = await ev(() => ({ want: AU.TH.want, on: !!AU.TH.g }));
  console.log('theme at the dawn', JSON.stringify(th)); if (th.want !== 'end') bad.push('the theme is not wanted at the dawn: ' + JSON.stringify(th));
  if (!await T.until(() => PIF.G.card === 'home', 40000)) bad.push('arrivals never came');
  await p.waitForTimeout(1500); await p.screenshot({ path: out + '/c8_home.png' });
  if (!await T.until(() => PIF.G.card === 'stamp', 40000)) bad.push('the stamp never came');
  await p.waitForTimeout(2500); await p.screenshot({ path: out + '/c8_stamp.png' });
  if (!await T.until(() => PIF.G.mode === 'credits', 60000)) bad.push('the credits never came');
  await p.waitForTimeout(800); await p.screenshot({ path: out + '/c8_credits.png' });
  console.log('save', JSON.stringify(await ev(() => PIF.SAVE())));
  const all = bad.concat(T.fail || [], T.errs);
  console.log(all.length ? 'BROKEN\n' + all.join('\n') : 'chapter 8 ok, no errors');
  await T.b.close(); process.exit(all.length ? 1 : 0);
})();
