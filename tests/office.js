const { chromium } = require('playwright');
// Chapter 8's port office: an audit of the rebuilt rooms. Run with the game served locally, then:
// node tests/office.js [screenshot-dir]
// 1. the route: from the front door to the passport, the laptop, the back door and the records nook, through doors
// 2. walking through things: every prop and wall stands on tiles the player can't enter
// 3. floating or sunk props: every box in the office starts on the floor or on another box
// 4. flicker: no two visible faces facing the same way share a plane and overlap
// It also takes screenshots from the front door, the hall, the records room and Kesar's office.
const BASE = process.env.BASE || 'http://localhost:8000';
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const ev = (f, a) => p.evaluate(f, a);
  await p.goto(BASE + '/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
  const CH = await (async () => { await p.goto(BASE + '/index.html'); return ev(() => CHAPTERS.findIndex(c => c.run === chPort)); })();
  await p.goto(BASE + '/index.html?ch=' + CH);
  await p.waitForFunction(() => PIF.G.level && PIF.G.level.kind === 'port' && PIF.R3 && PIF.R3.staticGroup, null, { timeout: 120000 });
  for (let i = 0; i < 30 && await ev(() => PIF.G.scene); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(400); }
  const r = await ev(() => {
    const L = PIF.G.level, T = 40, X0 = 22, X1 = 40, Y0 = 3, Y1 = 10, res = { route: {}, walk: [], float: [], cop: [] };
    // 1. the route, by tiles (doors count as open)
    const open = (x, y) => !L.solidT(x, y) || L.doors.some(d => d.tx === x && d.ty === y);
    const seen = new Set(['30,11']), q = [[30, 11]];
    while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (nx < X0 - 2 || nx > X1 + 2 || ny < Y0 - 2 || ny > Y1 + 3 || seen.has(k) || !open(nx, ny)) continue; seen.add(k); q.push([nx, ny]); } }
    const at = m => seen.has(Math.floor(m.x / T) + ',' + Math.floor(m.y / T));
    for (const k of ['passport', 'laptop', 'records', 'kesarDesk']) res.route[k] = at(L.marks[k]);
    res.route.back = seen.has('38,2');
    // 2. every office building block's tiles are solid (walls and furniture), except the ones marked noTile
    for (const bd of L.blds) {
      const tx0 = Math.floor(bd.x / T), ty0 = Math.floor(bd.y / T), tx1 = Math.ceil((bd.x + bd.w) / T) - 1, ty1 = Math.ceil((bd.y + bd.h) / T) - 1;
      if (tx1 < X0 || tx0 > X1 || ty1 < Y0 || ty0 > Y1 || bd.noTile) continue;
      for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) if (!L.solidT(x, y) && !L.doors.some(d => d.tx === x && d.ty === y)) res.walk.push([bd.roof, x, y]);
    }
    // 3 and 4: the office's boxes, from the static mesh's triangles (axis-aligned quads)
    const quads = [];
    PIF.R3.staticGroup.traverse(o => {
      if (!o.isMesh) return; const g = o.geometry, P = g.attributes.position, I = g.index; if (!P) return;
      const n = I ? I.count : P.count, v = i => { const k = I ? I.getX(i) : i; return [P.getX(k), P.getY(k), P.getZ(k)]; };
      for (let t = 0; t + 5 < n; t += 6) {
        const pts = [v(t), v(t + 1), v(t + 2), v(t + 3), v(t + 4), v(t + 5)];
        const mn = [0, 1, 2].map(a => Math.min(...pts.map(p => p[a]))), mx = [0, 1, 2].map(a => Math.max(...pts.map(p => p[a])));
        if (mx[0] < X0 * T || mn[0] > (X1 + 1) * T || mx[2] < Y0 * T || mn[2] > (Y1 + 1) * T) continue;
        const ax = [0, 1, 2].find(a => mx[a] - mn[a] < 1e-3); if (ax == null) continue;
        const a = pts[0], b2 = pts[1], c = pts[2], u = [b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        quads.push({ ax, d: mn[ax], s: Math.sign(nrm[ax]), mn, mx, id: o.id + ':' + t });
      }
    });
    res.quads = quads.length;
    // floating: a face pointing down (the underside of a box) above the floor must sit on the top of something below
    for (const f of quads) if (f.ax === 1 && f.s < 0 && f.d > .05) {
      const cx = (f.mn[0] + f.mx[0]) / 2, cz = (f.mn[2] + f.mx[2]) / 2;
      const under = quads.some(g => g.ax === 1 && g.s > 0 && g.d <= f.d + .05 && g.d >= f.d - 3 && g.mn[0] <= cx && g.mx[0] >= cx && g.mn[2] <= cz && g.mx[2] >= cz) || quads.some(g => g.ax !== 1 && g.mn[1] < f.d && g.mx[1] >= f.d && g.mn[0] <= cx + 1.5 && g.mx[0] >= cx - 1.5 && g.mn[2] <= cz + 1.5 && g.mx[2] >= cz - 1.5);
      if (!under) res.float.push([+cx.toFixed(1), +f.d.toFixed(2), +cz.toFixed(1)]);
    }
    // sunk: nothing in the office goes below the floor
    for (const f of quads) if (f.mn[1] < -.05) res.float.push(['below', f.mn.map(v => +v.toFixed(1))]);
    // coplanar: two quads on the same plane, facing the same way, from different boxes, overlapping by more than a sliver
    const key = f => f.ax + ':' + f.s + ':' + f.d.toFixed(2), bins = new Map();
    for (const f of quads) { const k = key(f); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(f); }
    for (const [k, L2] of bins) for (let i = 0; i < L2.length; i++) for (let j = i + 1; j < L2.length; j++) {
      const A = L2[i], B = L2[j], o = [0, 1, 2].filter(a => a !== A.ax).map(a => Math.min(A.mx[a], B.mx[a]) - Math.max(A.mn[a], B.mn[a]));
      if (o[0] > .05 && o[1] > .05) res.cop.push([k, A.mn.map(v => +v.toFixed(1)), B.mn.map(v => +v.toFixed(1))]);
    }
    res.cop = res.cop.slice(0, 20); res.float = res.float.slice(0, 20);
    return res;
  });
  console.log(JSON.stringify(r));
  for (const [k, v] of Object.entries(r.route)) if (!v) errs.push('ROUTE no way from the front door to ' + k);
  if (r.walk.length) errs.push('WALK props on open tiles ' + JSON.stringify(r.walk.slice(0, 10)));
  if (r.float.length) errs.push('FLOAT ' + JSON.stringify(r.float));
  if (r.cop.length) errs.push('COPLANAR ' + JSON.stringify(r.cop));
  // screenshots from three places, on foot
  for (let i = 0; i < 20; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(500); if (await ev(() => !PIF.G.scene && !PIF.G.card && !document.querySelector('#phone:not(.hide), .phone.on'))) break; }
  for (const [n, x, y, a] of [['door', 30.5, 9.4, -Math.PI / 2], ['hall', 30.5, 6.6, -Math.PI / 2], ['records', 27.4, 5.5, Math.PI], ['office', 35.4, 7.6, -.5]]) {
    await ev(([x, y, a]) => { PIF.P.x = x * 40; PIF.P.y = y * 40; PIF.P.a = a; GD.R = 0; GD.near = 0; }, [x, y, a]); await p.waitForTimeout(1500);
    await p.screenshot({ path: out + '/office_' + n + '.png' });
  }
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
