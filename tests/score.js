// The score: CC0 beds (explore, stealth, chase: none of them cut from the theme) play in both games in place of the
// synthesised mood music; the theme is kept for the big moments, with only a sting on chapter cards (not checkpoints)
// and a quiet hint now and then; some stretches have no music, just the place; the car radio and Leo's speakers play
// real CC0 tracks; if a file can't be loaded, the old synthesised music carries on. node tests/score.js  (with the game served at BASE, default http://localhost:8000)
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
// each bed's loop length (s), so a test knows which file is playing: the CC0 tracks, not the theme's old cuts
const LEN = { 'cue-explore': 47.9, 'cue-stealth': 40.4, 'cue-hint': 27.9, 'cue-dread': 39.1, 'cue-imran': 44.3, 'cue-hunt': 42.4 };
// what each bed sounds like, so a story beat can say what it needs: the darbuka chase is upbeat (its own page says so)
const FEEL = { 'cue-explore': 'quiet', 'cue-stealth': 'tense', 'cue-dread': 'tense', 'cue-imran': 'urgent', 'cue-hunt': 'urgent', 'cue-chase': 'upbeat' };
const feel = k => k ? FEEL[k] || '?' : 'silence';
const has = (bufs, n) => bufs.some(d => Math.abs(d - LEN[n]) < .2);
const S = () => ({ th: AU.TH.want, thLv: AU.TH.lv, hints: AU.CU && AU.CU.hints, k: AU.CU && AU.CU.k, src: !!(AU.CU && AU.CU.src && AU.CU.src.buffer), loop: !!(AU.CU && AU.CU.src && AU.CU.src.loop), syn: window.__syn, bufs: window.__bufs.slice(-6), stings: AU.CU && AU.CU.stings, mood: AU.mood, rad: AU.rad && AU.rad.src ? Math.round(AU.rad.src.buffer.duration) : 0, spk: !!AU.spk });
const playing = () => PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card;
(async () => {
  // Paid in Full: the explore cue in Chapter 1, nothing synthesised on the music bus, the chase cue, the radio
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try {
      await T.start('ch=1'); await T.until(playing, 120000);
      await p.waitForTimeout(4000); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(3000);
      const a = await ev(S);
      check('PiF chapter 1 plays the explore bed (Lights at Night)', a.k === 'cue-explore' && a.src && a.loop && a.syn === 0 && has(a.bufs, 'cue-explore'), a);
      const st0 = a.stings;
      await ev(() => { AU.mood = 3; }); await p.waitForTimeout(3000); const b = await ev(S);
      check('PiF a chase plays the dark chase bed (The Hunt), not the darbuka', b.k === 'cue-hunt' && b.src && b.syn === 0 && has(b.bufs, 'cue-hunt'), b);
      await ev(() => { AU.mood = 2; }); await p.waitForTimeout(3000); const b2 = await ev(S);
      check('PiF stealth plays the stealth bed (Espionage)', b2.k === 'cue-stealth' && b2.src && b2.syn === 0 && has(b2.bufs, 'cue-stealth'), b2);
      await ev(() => { AU.mood = 1; AU.radio(1); }); await p.waitForTimeout(3000); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(1500); const c = await ev(S);
      check('PiF the radio plays a recorded track, and the score rests', c.rad > 50 && c.k === null && c.syn === 0, c);
      const n42 = () => ev(() => window.__bufs.filter(d => d === 4.2).length), s0 = await n42();
      await ev(() => { AU.radio(0); PIF.G.cp = 1; checkpoint(2); }); await p.waitForTimeout(1500); const d = await ev(S); d.started = (await n42()) - s0;
      check('PiF a checkpoint plays no sting', d.stings === (st0 || 0) && d.started === 0, d);
      // the quiet hint: the theme's opening, once; the bed rests under it and comes back after
      await ev(() => AU.hint()); await p.waitForTimeout(2500); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(1000); const h = await ev(S);
      check('PiF the quiet hint plays once and the bed rests under it', h.hints === 1 && has(h.bufs, 'cue-hint') && h.k === null && h.syn === 0, h);
      await ev(() => AU.hint()); await p.waitForTimeout(500); const h2 = await ev(S);
      check('PiF a second hint while one plays does nothing', h2.hints === 1, h2);
      // a story beat gets the theme, softly; the ending's theme takes it up to full
      await ev(() => { AU.CU.hintT = 0; AU.theme('beat'); }); await p.waitForTimeout(2500); const e = await ev(S);
      check('PiF a story beat plays the theme softly, and the bed rests', e.th === 'beat' && e.thLv < .7 && e.k === null, e);
      await ev(() => AU.theme('end')); await p.waitForTimeout(500); const e2 = await ev(S);
      check('PiF the ending takes the theme up to full', e2.th === 'end' && e2.thLv === 1, e2);
      await ev(() => AU.theme(null));
    } catch (e) { check('PiF', false, { err: e.message.slice(0, 200), errs: T.errs.slice(0, 3) }); }
    if (T.errs.length) check('PiF errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  // a chapter card plays the sting
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try { await T.start('ch=2'); await T.until(() => PIF.G.mode === 'play' && !document.getElementById('chap').classList.contains('hide'), 60000, false); await p.waitForTimeout(1500);
      const a = await ev(S); check('PiF a chapter card plays the sting', a.stings >= 1 && a.bufs.includes(4.2), a);
    } catch (e) { check('PiF card', false, { err: e.message.slice(0, 200) }); }
    await T.b.close(); }
  // some stretches have no music, just the place: Deira opens on the souk, and the chase brings the bed in
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try { await T.start('ch=3'); await T.until(() => PIF.G.mode === 'play' && PIF.G.scene, 90000);
      await p.waitForTimeout(3000); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(1500);
      const a = await ev(S); check('PiF Deira opens with no music, just the souk', a.mood === 0 && a.k === null && a.syn === 0 && a.th === null, a);
      await T.until(() => AU.mood === 3, 90000); await p.waitForTimeout(3500); const b = await ev(S);
      check('PiF then the chase brings in the chase bed (The Hunt)', b.k === 'cue-hunt' && b.src, b);
      // after the chase, Noor and Leo on the creek: quiet
      await ev(() => { const d = PIF.G.level.marks.dock; PIF.P.x = d.x; PIF.P.y = d.y; }); await T.until(() => PIF.G.card === 'creek', 30000); await p.waitForTimeout(3500);
      const c = await ev(S); check('PiF Deira: the talk on the creek has no music (silence)', feel(c.k) === 'silence', { feel: feel(c.k), ...c });
    } catch (e) { check('PiF Deira', false, { err: e.message.slice(0, 200) }); }
    await T.b.close(); }
  // the score follows the story, not only the gameplay. Chapter 4, Dhow Wharf, beat by beat: the creek on the way in
  // (silence), the cargo yard hunted on foot (tense), Imran at the gate (urgent), and after him (silence)
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try { await T.start('ch=4'); await T.until(() => PIF.G.mode === 'play' && PIF.G.scene, 90000); await p.waitForTimeout(3000);
      const a = await ev(S); check('PiF ch4 the abra puts in: no music, just the creek', feel(a.k) === 'silence', { feel: feel(a.k), ...a });
      await T.until(() => PIF.G.cp >= 1 && PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card, 120000); await p.waitForTimeout(3500);
      const b = await ev(S); check('PiF ch4 the cargo yard, hunted: tense (not the upbeat chase)', feel(b.k) === 'tense' && b.src && has(b.bufs, b.k), { feel: feel(b.k), ...b });
      await ev(() => { PIF.P.y = 24 * T; }); await T.until(() => PIF.G.guards.some(g => g.key === 'imran' && g.state === 'alert') || PIF.G.scene, 30000); await p.waitForTimeout(3500);
      const c = await ev(S); check('PiF ch4 Imran at the gate: urgent', feel(c.k) === 'urgent' && c.src, { feel: feel(c.k), ...c });
      for (let i = 0; i < 60 && await ev(() => PIF.G.scene); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(250); }
      await ev(() => { const im = PIF.G.guards.find(g => g.key === 'imran'); if (im) im.hp = 40; });
      await T.until(() => PIF.G.won, 30000); await p.waitForTimeout(3500);
      const d = await ev(S); check('PiF ch4 Imran on the ground, the SUV: silence', feel(d.k) === 'silence', { feel: feel(d.k), ...d });
    } catch (e) { check('PiF ch4', false, { err: e.message.slice(0, 200), errs: T.errs.slice(0, 3) }); }
    if (T.errs.length) check('PiF ch4 errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  // Chapter 5, Karama: Nani's flat is quiet; the streets with Kesar's men in them are tense
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try { await T.start('ch=5'); await T.until(() => PIF.G.card === 'flat', 90000); await p.waitForTimeout(3500);
      const a = await ev(S); check("PiF ch5 Nani's flat: silence", feel(a.k) === 'silence', { feel: feel(a.k), ...a });
      await T.until(() => PIF.G.cp >= 1 && PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card, 150000); await p.waitForTimeout(3500);
      const b = await ev(S); check("PiF ch5 the walk past Kesar's men: tense", feel(b.k) === 'tense' && b.src, { feel: feel(b.k), ...b });
    } catch (e) { check('PiF ch5', false, { err: e.message.slice(0, 200) }); }
    await T.b.close(); }
  // Chapter 6, the desert road: the chase is urgent; once they're lost, the dawn and the call with his father are quiet
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try { await T.start('ch=6&cp=2'); await T.until(() => PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card && PIF.G.pursuit, 120000); await p.waitForTimeout(3500);
      const a = await ev(S); check('PiF ch6 the chase into the dunes: urgent', feel(a.k) === 'urgent' && a.src, { feel: feel(a.k), ...a });
      await ev(() => endPursuit()); await p.waitForTimeout(3500);
      const b = await ev(S); check('PiF ch6 lost them, the drive to the camp: silence (not the spy bed)', feel(b.k) === 'silence', { feel: feel(b.k), ...b });
    } catch (e) { check('PiF ch6', false, { err: e.message.slice(0, 200) }); }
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
      check('Past Due with the speakers off, chapter 2 plays the stealth bed', b.k === 'cue-stealth' && b.src && !b.spk && b.syn === 0 && has(b.bufs, 'cue-stealth'), b);
      await ev(() => pdLofi(true)); await p.waitForTimeout(2500); const c = await ev(S);
      check('Past Due the speakers back on: the score rests again', c.spk && c.k === null, c);
    } catch (e) { check('Past Due', false, { err: e.message.slice(0, 200), errs: T.errs.slice(0, 3) }); }
    if (T.errs.length) check('Past Due errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  // Past Due: the taxi home has no music, just the city; a checkpoint plays no sting
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try {
      await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
      await p.goto(BASE + '/pastdue/index.html?pd=1&ch=0');
      await T.until(() => PD.on && PD.where === 'taxi', 120000);   // (Enter skips the prologue's scenes)
      await p.waitForTimeout(4000); await ev(() => { window.__syn = 0; }); await p.waitForTimeout(1500);
      const a = await ev(S); check('Past Due the taxi home has no music, just the city', a.mood === 0 && a.k === null && a.syn === 0 && a.th === null, a);
      const n0 = await ev(() => window.__bufs.filter(d => d === 4.2).length), s0 = a.stings;
      await ev(() => checkpoint(2)); await p.waitForTimeout(1500);
      const b = await ev(S); b.started = (await ev(() => window.__bufs.filter(d => d === 4.2).length)) - n0;
      check('Past Due a checkpoint plays no sting', b.stings === s0 && b.started === 0, b);
    } catch (e) { check('Past Due taxi', false, { err: e.message.slice(0, 200), errs: T.errs.slice(0, 3) }); }
    if (T.errs.length) check('Past Due taxi errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try {
      await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
      await p.goto(BASE + '/pastdue/index.html?pd=1&ch=4');
      await T.until(() => PD.on && PD.sg && PD.sg.on && !PIF.G.scene, 150000);
      await p.waitForTimeout(3500); const a = await ev(S);
      check('Past Due the siege plays the dark chase bed (The Hunt), not the darbuka', a.k === 'cue-hunt' && a.src && a.syn === 0 && has(a.bufs, 'cue-hunt'), a);
      // Vance, one-on-one: the urgent piano
      const v = await ev(() => { const S = PD.sg, b0 = S.boss; S.boss = { dead: false }; const m = pdMood(); S.boss = b0; return { m, bed: AU.bedFor(m) }; });
      check('Past Due the fight with Vance: urgent (Vicegrip of Pursuit)', v.bed === 'cue-imran' && feel(v.bed) === 'urgent', v);
      const d = await ev(() => { const k = PD.duel, w = PD.where; PD.duel = {}; const r0 = PD.room, g0 = PD.sg; PD.room = r0 || {}; PD.sg = null; PD.where = 'room'; const m = pdMood(); PD.room = r0; PD.sg = g0; PD.duel = k; PD.where = w; return { m, bed: AU.bedFor(m) }; });
      check('Past Due the duel at the gate: urgent (Vicegrip of Pursuit)', d.bed === 'cue-imran', d);
      const c = await ev(() => { const k = PD.chase, w = PD.where, k2 = PD.duel; PD.chase = { on: true }; PD.duel = null; const r0 = PD.room, g0 = PD.sg; PD.room = r0 || {}; PD.sg = null; PD.where = 'room'; const m = pdMood(); PD.room = r0; PD.sg = g0; PD.chase = k; PD.duel = k2; PD.where = w; return { m, bed: AU.bedFor(m) }; });
      check('Past Due the run through the passage: The Hunt', c.bed === 'cue-hunt', c);
    } catch (e) { check('Past Due siege', false, { err: e.message.slice(0, 200) }); }
    if (T.errs.length) check('Past Due siege errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  const bad = res.filter(x => !x).length; console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
