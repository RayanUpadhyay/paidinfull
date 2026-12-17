const { chromium } = require('playwright');
// Nobody stands inside anything: starts every Part 1 chapter at each checkpoint, plays its scenes for a while, and fails
// if a person (NPC or guard who's up) or the objective marker is on a solid tile, or a person is inside a crate or chair.
// Run with the game served locally, e.g. python3 -m http.server 8000, then: node tests/placement.js
const BASE = process.env.BASE || 'http://localhost:8000';
const CPS = +process.env.CPS || 5, SECS = +process.env.SECS || 10, FAST = +process.env.FAST || 4;   // FAST: game time runs this many times faster, so the scenes reach their objectives in time
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const ev = (f, a) => p.evaluate(f, a);
  await p.goto(BASE + '/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
  const n = await ev(() => CHAPTERS.filter(c => !c.free).length);
  const bad = new Map();
  const check = () => ev(() => {
    const G = PIF.G, L = G.level, out = [], T = 40;
    if (!L || !L.solidT || !L.inb) return out;
    const on = (x, y) => L.inb(Math.floor(x / T), Math.floor(y / T)) && x > 0 && y > 0;
    const name = q => (q.look && q.look.name) || q.key || 'someone';
    for (const q of [...G.npcs, ...G.guards]) {
      if (!q || q.hidden || q.state === 'down' || !on(q.x, q.y)) continue;
      if (L.solidAt(q.x, q.y)) out.push(`${name(q)} inside a solid tile at ${(q.x / T).toFixed(1)}, ${(q.y / T).toFixed(1)}`);
      for (const pr of G.props || []) if (!pr.fixed && !pr.fell && !pr.dir && Math.hypot(pr.x - q.x, pr.y - q.y) < T * .45) out.push(`${name(q)} inside a ${pr.kind} at ${(pr.x / T).toFixed(1)}, ${(pr.y / T).toFixed(1)}`);
    }
    const t = G.target;
    if (t && on(t.x, t.y) && L.solidAt(t.x, t.y)) {
      // a marker on a desk or a door is fine as long as there's open floor within reach of it
      const reach = Math.max(t.r || 40, 40) + 20, tx = Math.floor(t.x / T), ty = Math.floor(t.y / T); let ok = false;
      for (let y = ty - 2; y <= ty + 2 && !ok; y++) for (let x = tx - 2; x <= tx + 2 && !ok; x++) if (!L.solidT(x, y) && Math.hypot((x + .5) * T - t.x, (y + .5) * T - t.y) < reach) ok = true;
      if (!ok) out.push(`objective "${G.obj}" out of reach inside a solid tile at ${(t.x / T).toFixed(1)}, ${(t.y / T).toFixed(1)}`);
    }
    return out;
  });
  const ONLY = process.env.CH ? process.env.CH.split(',').map(Number) : null;   // CH=5,8 checks just those chapters
  for (let ch = 0; ch < n; ch++) for (let cp = 0; cp < CPS; cp++) {
    if (ONLY && !ONLY.includes(ch)) continue;
    await p.goto(BASE + `/index.html?ch=${ch}&cp=${cp}`);
    await ev(F => { PIF.R3.setPref && PIF.R3.setPref('low'); const u = update; window.update = dt => u(dt * F); }, FAST);
    const t0 = Date.now(); let targets = 0;
    while (Date.now() - t0 < SECS * 1000) {
      if (await ev(() => !!PIF.G.target)) targets++;
      for (const v of await check()) { const k = `ch ${ch} cp ${cp}: ${v}`; if (!bad.has(k)) bad.set(k, 1); }
      await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    }
    console.log('ch', ch, 'cp', cp, 'checked', targets ? `with an objective marker in ${targets} samples` : '(no objective marker yet)');
  }
  await b.close();
  for (const k of bad.keys()) console.log('BAD', k);
  console.log(errs.slice(0, 5).join('\n') || 'no errors');
  if (bad.size) { console.log(bad.size + ' placement problems'); process.exit(1); }
  console.log('placement ok');
})();
