// Chapter 8's ending, from the checkpoint at the gate to the credits, then its replay from the Scenes list.
// MODE=keys (Enter), touch (a 390 px phone, taps anywhere), rm (reduced motion). node tests/ch8end.js [shot-dir]
const { open } = require('./lib');
(async () => {
  const M = process.env.MODE || 'keys', touch = M === 'touch', out = process.argv[2] || '.';
  const T = await open({ touch, rm: M === 'rm', viewport: touch ? { width: 390, height: 844 } : { width: 960, height: 540 } }), { p, ev, st } = T, bad = [];
  const adv = async () => { if (touch) await p.touchscreen.tap(120 + Math.random() * 150, 420 + Math.random() * 200); else await p.keyboard.press('Enter'); };
  const wait = async (fn, ms, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, a)) return true; await adv(); await p.waitForTimeout(250); } bad.push('stuck waiting for ' + fn.toString().slice(0, 80) + ' ' + JSON.stringify(await st())); return false; };
  await T.start('ch=8&cp=6');
  await wait(() => /west gate/.test(PIF.G.obj) && !PIF.G.scene, 90000);
  await ev(() => { GD.R = 0; GD.near = 0; knockDown(PIF.G.guards.find(g => g.key === 'imran'), 'shot'); });
  let t0 = Date.now();
  await wait(() => /Get to Noor/.test(PIF.G.obj) && !PIF.G.scene, 400000);
  console.log('Imran and Kesar', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await ev(() => { PIF.P.x = 1 * 40; PIF.P.y = 18.5 * 40; });
  t0 = Date.now(); const seen = {};
  for (const c of ['dawn', 'home', 'stamp']) {
    if (!await wait(c => PIF.G.card === c, 200000, c)) break;
    seen[c] = ((Date.now() - t0) / 1000).toFixed(1);
    // the picture before anyone speaks, then once the card's second beat has happened (or its end)
    await p.waitForTimeout(1600); await p.screenshot({ path: `${out}/end_${M}_${c}.png` });
    if (c === 'dawn') { const th = await ev(() => AU.TH.want); if (th !== 'end') bad.push('theme at dawn: ' + th); }
    if (c !== 'stamp') { await wait(() => PIF.G.cardK === 1, 60000); await p.waitForTimeout(touch ? 900 : 1800); await p.screenshot({ path: `${out}/end_${M}_${c}2.png` }); }
  }
  if (await wait(() => PIF.G.mode === 'credits', 200000)) seen.credits = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('ending', JSON.stringify(seen), 'theme', await ev(() => AU.TH.want));
  // the replay: the dawn, from the Scenes list (it waits for the recording to be saved)
  await p.waitForTimeout(1500);
  const id = await ev(async () => { for (let i = 0; i < 30; i++) { const s = TAPE.seen.find(x => x.ch === 8 && /Dubai International/.test(x.title)); if (s) return s.id; await new Promise(r => setTimeout(r, 300)); } return null; });
  if (!id) bad.push('no replay of the dawn in Scenes: ' + JSON.stringify(await ev(() => TAPE.seen.filter(x => x.ch === 8).map(x => x.title))));
  else {
    await ev(id => tapePlay(id), id);
    const r = await wait(() => PIF.G.card === 'dawn' && TAPE.play, 15000);
    const k = await (async () => { const t1 = Date.now(); while (Date.now() - t1 < 60000) { const v = await ev(() => ({ k: PIF.G.cardK, th: AU.TH.want, play: !!TAPE.play })); if (v.k === 1 || !v.play) return v; await p.waitForTimeout(400); } return null; })();
    console.log('replay', r, JSON.stringify(k)); if (!r || !k || k.k !== 1 || k.th !== 'end') bad.push('the dawn replay: ' + JSON.stringify(k));
    await p.screenshot({ path: `${out}/end_${M}_replay.png` });
  }
  const all = bad.concat(T.errs); console.log(all.length ? 'BROKEN\n' + all.join('\n') : 'ending ok'); await T.b.close(); process.exit(all.length ? 1 : 0);
})();
