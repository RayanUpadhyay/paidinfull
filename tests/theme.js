const { chromium } = require('playwright');
// The theme on the title screen: it plays after one click, tap or key press, in both games, from a fresh browser and
// after a reload. Serve the repo locally (python3 -m http.server 8000), then: node tests/theme.js
// PD_SITE=<url> adds Past Due as its own site builds it (sh tools/build-pastdue-site.sh, then serve out/), the layout
// pastdue.rayanupadhyay.com has, where a missing music/ folder means the theme 404s and the old music plays instead.
//
// Headless Chromium lets Web Audio start without a gesture, so this test puts the browser's real rule back (Chrome's
// autoplay policy, after the HTML spec's user activation): an AudioContext made before the page has had a user
// activation starts suspended, and resume() only works once it has had one. A mouse button, a key, or the end of a
// tap (pointerup or touchend) is a user activation; the start of a tap (pointerdown or touchstart from a finger) isn't.
const BASE = process.env.BASE || 'http://localhost:8000';
const STRICT = () => {
  let had = false;
  const act = e => { if (e.type === 'keydown' || e.type === 'mousedown' || e.type === 'touchend' || (e.type === 'pointerdown' && e.pointerType === 'mouse') || (e.type === 'pointerup' && e.pointerType !== 'mouse')) had = true; };
  for (const t of ['keydown', 'mousedown', 'pointerdown', 'pointerup', 'touchend']) addEventListener(t, act, true);
  const C = window.AudioContext;
  window.AudioContext = window.webkitAudioContext = class extends C {
    constructor(...a) { super(...a); this.__lock = !had; if (this.__lock) super.suspend(); }
    get state() { return this.__lock ? 'suspended' : super.state; }
    resume() { if (!had) return Promise.resolve(); this.__lock = false; return super.resume(); }
  };
  const st = AudioBufferSourceNode.prototype.start; window.__thStarts = 0;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 30) window.__thStarts++; return st.apply(this, a); };
};
const cases = [['Paid in Full', BASE + '/'], ['Past Due', BASE + '/pastdue/']];
if (process.env.PD_SITE) cases.push(['Past Due (its own site)', process.env.PD_SITE.replace(/\/?$/, '/')]);
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [game, url] of cases) for (const how of ['click', 'tap', 'key']) {
    const touch = how === 'tap';
    const ctx = await b.newContext(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(STRICT);
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('response', r => { if (/theme-instrumental/.test(r.url()) && !r.ok()) errs.push(r.status() + ' ' + r.url()); });
    for (const round of ['fresh', 'reload']) {
      if (round === 'fresh') await p.goto(url); else await p.reload();
      await p.waitForFunction(() => typeof AU !== 'undefined' && AU.TH.want === 'menu', null, { timeout: 20000 });
      await p.waitForTimeout(800);
      const before = await p.evaluate(() => window.__thStarts && AU.ac && AU.ac.state === 'running');
      // one gesture, on empty space on the title screen (not on a button, which would start a chapter)
      if (how === 'click') await p.mouse.click(10, 10); else if (how === 'tap') await p.touchscreen.tap(8, 8); else await p.keyboard.press('Shift');
      let s = null; const t0 = Date.now();
      while (Date.now() - t0 < 15000) { s = await p.evaluate(() => ({ ac: AU.ac && AU.ac.state, want: AU.TH.want, loaded: !!AU.TH.buf, fail: AU.TH.fail, starts: window.__thStarts, synth: !AU.TH.g })); if (s.ac === 'running' && s.loaded && s.starts > 0 && !s.synth) break; await p.waitForTimeout(300); }
      const ok = !before && s.ac === 'running' && s.loaded && s.starts > 0 && !s.synth && !s.fail && !errs.length;
      if (!ok) bad++;
      console.log((ok ? 'ok  ' : 'FAIL') + ' ' + game + ', ' + how + ', ' + round + ': ' + JSON.stringify(s) + (errs.length ? ' ' + errs.join('; ') : ''));
    }
    await ctx.close();
  }
  await b.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
