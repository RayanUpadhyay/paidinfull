// Recorded sounds: footsteps by surface, doors, guns, punches and hits, the interface and the ambience play real CC0
// recordings (one sprite, sound/sfx-all, and a loop per ambience bed) in both games, a different take each time; the
// warning tones stay synthesised, and if the recordings can't be loaded the old synthesised sounds carry on.
// node tests/sound.js  (with the game served at BASE, default http://localhost:8000)
const { open, BASE } = require('./lib');
const res = []; const check = (name, ok, info) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(info)); };
// every buffer that starts, with its offset, and how much synthesised sound goes to the effects bus
const SPY = () => {
  window.__st = []; window.__syn = 0;
  const st = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer) window.__st.push({ d: Math.round(this.buffer.duration * 10) / 10, off: a[1] || 0, len: a[2] || 0, loop: this.loop }); return st.apply(this, a); };
  const t = setInterval(() => {
    if (typeof AU === 'undefined' || !AU.voice || AU.voice.__spy) return;
    for (const k of ['voice', 'noise', 'soft']) { const f = AU[k]; if (!f) continue; AU[k] = function (...a) { window.__syn++; return f.apply(this, a); }; AU[k].__spy = 1; }
    clearInterval(t);
  }, 20);
};
// plays a sound and says what started: the sprite take it came from (by offset), and whether anything was synthesised
const PLAY = async (ev, call) => ev(call => {
  window.__st.length = 0; window.__syn = 0; (0, eval)(call);
  const spr = AU.AF && AU.AF['sfx-all'] && AU.AF['sfx-all'].buf, M = AU.SPR || {};
  const s = window.__st.find(x => spr && Math.abs(x.d - Math.round(spr.duration * 10) / 10) < .05);
  let from = null; if (s) for (const k in M) M[k].forEach(([o, d], i) => { if (Math.abs(o - s.off) < .002) from = k + ':' + i; });
  return { from, syn: window.__syn, n: window.__st.length };
}, call);
const NAMES = [['door', "AU.sfx('door')"], ['knock', "AU.sfx('knock')"], ['shot', "AU.sfx('shot')"], ['reload', "AU.sfx('reload')"], ['hit', "AU.sfx('hit')"],
  ['whip', "AU.sfx('whip')"], ['crash', "AU.sfx('crash')"], ['click', "AU.sfx('click')"], ['ui', "AU.sfx('ui')"], ['cash', "AU.sfx('cash')"], ['whoosh', "AU.sfx('whoosh')"],
  ['foot_wood', "AU.foot('wood')"], ['foot_metal', "AU.foot('metal')"], ['foot_sand', "AU.foot('sand')"], ['foot_stone', "AU.foot('stone')"], ['foot_stone', "AU.sfx('step')"]];
const playing = () => PIF.G.mode === 'play' && !PIF.G.scene && !PIF.G.card;
(async () => {
  // Paid in Full: each sound plays a take from the sprite and nothing synthesised; takes vary; the city's ambience is recorded
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try {
      await T.start('ch=1'); await T.until(playing, 120000);
      await T.until(() => AU.AF && AU.AF['sfx-all'] && AU.AF['sfx-all'].buf, 20000, false);
      for (const [k, call] of NAMES) { const r = await PLAY(ev, call); check('PiF ' + call + ' plays a recording', r.from && r.from.split(':')[0] === k && r.syn === 0, r); await p.waitForTimeout(120); }
      const takes = new Set(); for (let i = 0; i < 6; i++) { const r = await PLAY(ev, "AU.sfx('door')"); takes.add(r.from); await p.waitForTimeout(80); }
      check('PiF a door takes a different take each time', takes.size >= 3, [...takes]);
      const w = await PLAY(ev, "AU.sfx('alert')"); check('PiF a warning tone stays synthesised', w.syn > 0 && !w.from, w);
      await ev(() => { AU.amb({ city: 1, creek: 1, souk: 1 }); }); await p.waitForTimeout(4000);
      const a = await ev(() => { AU.amb({ city: 1, creek: 1, souk: 1 }); const L = AU.ambL || {}; return Object.fromEntries(Object.keys(L).map(k => [k, !!(L[k].rec && L[k].rec.buffer && L[k].rec.loop)])); });
      check('PiF the city, creek and souk beds are recordings', a.city && a.creek && a.souk && a.ac, a);
      await ev(() => AU.amb({}));
    } catch (e) { check('PiF', false, { err: e.message.slice(0, 200), errs: T.errs.slice(0, 3) }); }
    if (T.errs.length) check('PiF errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  // the recordings can't be loaded: the synthesised sounds carry on
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    await p.addInitScript(() => { const f = window.fetch; window.fetch = function (u, ...a) { if (/sfx-all|amb-/.test(String(u))) return Promise.reject(new Error('blocked')); return f.call(this, u, ...a); }; });
    try { await T.start('ch=1'); await T.until(playing, 120000); await p.waitForTimeout(2500);
      const r = await PLAY(ev, "AU.sfx('door')"); const f = await PLAY(ev, "AU.foot('wood')");
      check('PiF without the recordings, the old sounds play', r.syn > 0 && !r.from && f.syn > 0 && !f.from, { r, f });
    } catch (e) { check('PiF fallback', false, { err: e.message.slice(0, 200) }); }
    if (T.errs.length) check('PiF fallback errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  // Past Due: the same recordings, from its own folder
  { const T = await open(), { p, ev } = T; await p.addInitScript(SPY);
    try {
      await p.goto(BASE + '/pastdue/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
      await p.goto(BASE + '/pastdue/index.html?pd=1&ch=1');
      await T.until(() => PD.on && PD.free && !PIF.G.scene, 120000);
      await T.until(() => AU.AF && AU.AF['sfx-all'] && AU.AF['sfx-all'].buf, 20000, false);
      for (const [k, call] of [['knock', "AU.sfx('knock')"], ['door', "AU.sfx('door')"], ['foot_stone', "AU.sfx('step')"], ['shot', "AU.sfx('shot')"], ['hit', "AU.sfx('hit')"]]) {
        const r = await PLAY(ev, call); check('PD ' + call + ' plays a recording', r.from && r.from.split(':')[0] === k && r.syn === 0, r); await p.waitForTimeout(120); }
    } catch (e) { check('PD', false, { err: e.message.slice(0, 200), errs: T.errs.slice(0, 3) }); }
    if (T.errs.length) check('PD errors', false, T.errs.slice(0, 3));
    await T.b.close(); }
  const ok = res.filter(Boolean).length; console.log(ok + '/' + res.length + ' passed'); process.exit(ok === res.length ? 0 : 1);
})();
