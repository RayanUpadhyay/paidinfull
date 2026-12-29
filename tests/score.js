// The score: the theme's instrumental cut into cues (explore, stealth, chase and a sting) plays in both games in place
// of the synthesised mood music; the car radio and Leo's speakers play real CC0 tracks; if a file can't be loaded, the
// old synthesised music carries on. node tests/score.js  (with the game served at BASE, default http://localhost:8000)
const { open, BASE } = require('./lib');
const res = []; const check = (name, ok, info) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(info)); };
// counts what the synthesised score sends to the music bus, and every buffer that starts
const SPY = () => {
  window.__syn = 0; window.__bufs = [];
  const st = AudioBufferSourceNode.prototype.start;
  // (the recorded sounds' sprite starts a take for every footstep; it isn't music, so it isn't counted)
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && !(typeof AU !== 'undefined' && AU.AF && AU.AF['sfx-all'] && this.buffer === AU.AF['sfx-all'].buf)) window.__bufs.push(Math.round(this.buffer.duration * 10) / 10); return st.apply(this, a); };
  const t = setInterval(() => {
    if (typeof AU === 'undefined' || !AU.voice || AU.voice.__spy) return;
    for (const k of ['voice', 'noise']) { const f = AU[k]; AU[k] = function (...a) { if (a.includes(AU.mus) && AU.mus) window.__syn++; return f.apply(this, a); }; AU[k].__spy = 1; }
    clearInterval(t);
  }, 20);
};
const S = () => ({ k: AU.CU && AU.CU.k, src: !!(AU.CU && AU.CU.src && AU.CU.src.buffer), loop: !!(AU.CU && AU.CU.src && AU.CU.src.loop), syn: window.__syn, bufs: window.__bufs.slice(-6), stings: AU.CU && AU.CU.stings, mood: AU.mood, rad: AU.rad && AU.rad.src ? Math.round(AU.rad.src.buffer.duration) : 0, spk: !!AU.spk });
const playing = () => PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card;
(async () => {
  // Paid in Full: the explore cue in Chapter 1, nothing synthesised on the music bus, the chase cue, the radio
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try {
      await T.start('ch=1'); await T.until(playing, 120000);
      await p.waitForTimeout(4000); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(3000);
      const a = await ev(S);
      check('PiF chapter 1 plays the explore cue', a.k === 'cue-explore' && a.src && a.loop && a.syn === 0, a);
      const st0 = a.stings;
      await ev(() => { AU.mood = 3; }); await p.waitForTimeout(3000); const b = await ev(S);
      check('PiF a chase plays the chase cue', b.k === 'cue-chase' && b.src && b.syn === 0, b);
      await ev(() => { AU.mood = 2; }); await p.waitForTimeout(3000); const b2 = await ev(S);
      check('PiF stealth plays the stealth cue', b2.k === 'cue-stealth' && b2.src && b2.syn === 0, b2);
      await ev(() => { AU.mood = 1; AU.radio(1); }); await p.waitForTimeout(3000); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(1500); const c = await ev(S);
      check('PiF the radio plays a recorded track, and the score rests', c.rad > 50 && c.k === null && c.syn === 0, c);
      await ev(() => { AU.radio(0); PIF.G.cp = 1; checkpoint(2); }); await p.waitForTimeout(1500); const d = await ev(S);
      check('PiF a checkpoint plays the sting', d.stings > (st0 || 0) && d.bufs.includes(4.2), d);
    } catch (e) { check('PiF', false, { err: e.message.slice(0, 200), errs: T.errs.slice(0, 3) }); }
    if (T.errs.length) check('PiF errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  // a chapter card plays the sting
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try { await T.start('ch=2'); await T.until(() => PIF.G.mode === 'play' && !document.getElementById('chap').classList.contains('hide'), 60000, false); await p.waitForTimeout(1500);
      const a = await ev(S); check('PiF a chapter card plays the sting', a.stings >= 1 && a.bufs.includes(4.2), a);
    } catch (e) { check('PiF card', false, { err: e.message.slice(0, 200) }); }
    await T.b.close(); }
  // the cues can't be loaded: the synthesised music carries on
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    // (the service worker would serve them past a route, so fetch itself refuses them)
    await p.addInitScript(() => { const f = window.fetch; window.fetch = function (u, ...a) { if (/cue-/.test(String(u))) return Promise.reject(new Error('blocked')); return f.call(this, u, ...a); }; });
    try { await T.start('ch=1'); await T.until(playing, 120000); await p.waitForTimeout(3000); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(3000);
      const a = await ev(S); check('PiF without the cue files, the old music plays', a.syn > 0 && !a.src, a);
    } catch (e) { check('PiF fallback', false, { err: e.message.slice(0, 200) }); }
    T.errs.length = 0; await T.b.close(); }
  // Past Due: Chapter 2 is stealth, Leo's speakers play a recorded track and the score rests; the siege is the chase cue
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try {
      await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
      await p.goto(BASE + '/pastdue/index.html?pd=1&ch=1');
      await T.until(() => PD.on && PD.free && !PIF.G.scene, 120000);
      await p.waitForTimeout(3500); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(2000);
      // the Knock opens with Leo's record on: the speakers play the recorded track, and the score rests
      const a = await ev(S); check('Past Due Leo’s speakers play a recorded track, and the score rests', a.spk && a.k === null && a.bufs.includes(50) && a.syn === 0, a);
      await ev(() => pdLofi(false)); await p.waitForTimeout(3000); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(1500); const b = await ev(S);
      check('Past Due with the speakers off, chapter 2 plays the stealth cue', b.k === 'cue-stealth' && b.src && !b.spk && b.syn === 0, b);
      await ev(() => pdLofi(true)); await p.waitForTimeout(2500); const c = await ev(S);
      check('Past Due the speakers back on: the score rests again', c.spk && c.k === null, c);
    } catch (e) { check('Past Due', false, { err: e.message.slice(0, 200), errs: T.errs.slice(0, 3) }); }
    if (T.errs.length) check('Past Due errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try {
      await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
      await p.goto(BASE + '/pastdue/index.html?pd=1&ch=4');
      await T.until(() => PD.on && PD.sg && PD.sg.on && !PIF.G.scene, 150000);
      await p.waitForTimeout(3500); const a = await ev(S);
      check('Past Due the siege plays the chase cue', a.k === 'cue-chase' && a.src && a.syn === 0, a);
    } catch (e) { check('Past Due siege', false, { err: e.message.slice(0, 200) }); }
    if (T.errs.length) check('Past Due siege errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  const bad = res.filter(x => !x).length; console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
