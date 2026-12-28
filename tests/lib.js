// Shared helpers for the Paid in Full tests: a browser, a page with error capture, and a player that walks.
// walkTo() really walks: a tile path (BFS over the level, doors counted as passable), the movement keys held
// with Leo turned along the path, a door opened with E when it's shut in the way, and a stuck check.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8000';
async function open(o = {}) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: o.viewport || { width: 480, height: 270 }, hasTouch: !!o.touch, isMobile: !!o.touch, reducedMotion: o.rm ? 'reduce' : 'no-preference' });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error' && !/vibrate|favicon/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a);
  const st = () => ev(() => ({ ch: PIF.G.ch, cp: PIF.G.cp, obj: PIF.G.obj, scene: PIF.G.scene, failed: PIF.G.failed, card: PIF.G.card, mode: PIF.G.mode, pm: PIF.P.mode, x: Math.round(PIF.P.x), y: Math.round(PIF.P.y), hp: PIF.P.hp }));
  const T = { p, b, errs, ev, st };
  // wait for fn() in the page; adv presses Enter between polls to move dialogue on
  T.until = async (fn, ms = 30000, adv = true, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, a)) return true; if (adv) await p.keyboard.press('Enter'); await p.waitForTimeout(120); } T.fail = (T.fail || []).concat(['TIMEOUT ' + fn.toString().slice(0, 140) + ' ' + JSON.stringify(await st())]); console.log('TIMEOUT', fn.toString().slice(0, 160), JSON.stringify(await st())); return false; };
  T.start = async (q) => {
    await p.goto(BASE + '/index.html'); await ev(() => { localStorage.clear(); localStorage.setItem('pif-gfx', JSON.stringify('low')); });
    await p.goto(BASE + '/index.html?' + q); await ev(() => { PIF.R3.setPref('low'); });
  };
  T.hold = async (ms) => { const o0 = await ev(() => PIF.G.obj + '|' + JSON.stringify(PIF.G.flags)); await p.keyboard.down('KeyE'); const t0 = Date.now(); while (Date.now() - t0 < ms * 6) { await p.waitForTimeout(250); if (await ev(() => PIF.G.obj + '|' + JSON.stringify(PIF.G.flags)) !== o0) break; } await p.keyboard.up('KeyE'); };
  // walk to tile (tx, ty) on foot. Returns { ok, why, doors: [tiles opened] }
  T.walkTo = async (tx, ty, o = {}) => {
    const path = await ev(([tx, ty]) => {
      const L = PIF.G.level, Tz = 40, sx = Math.floor(PIF.P.x / Tz), sy = Math.floor(PIF.P.y / Tz);
      const door = (x, y) => L.dmap.get(y * 4096 + x);
      // a tile Leo can stand in: not solid (shut doors count as open), and not crowded by obstacles
      const ok = (x, y) => { if (!L.inb(x, y)) return false; const d = door(x, y); if (d) return !d.locked; if (L.solidT(x, y)) return false; for (const ob of L.obst) if (Math.hypot(ob.x - (x + .5) * Tz, ob.y - (y + .5) * Tz) < ob.r + 12) return false; return true; };
      const prev = new Map(), q = [[sx, sy]]; prev.set(sy * 4096 + sx, -1);
      while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * 4096 + nx; if (prev.has(k) || !ok(nx, ny)) continue; prev.set(k, y * 4096 + x); q.push([nx, ny]); } }
      let k = ty * 4096 + tx; if (!prev.has(k)) return null; const out = []; while (k !== -1) { out.push([k % 4096, Math.floor(k / 4096)]); k = prev.get(k); } return out.reverse();
    }, [tx, ty]);
    if (!path) return { ok: false, why: 'no path to ' + tx + ',' + ty };
    const opened = [];
    let i = 1, best = 1e9, bestT = Date.now();
    await p.keyboard.down('KeyW');
    try {
      while (i < path.length) {
        const r = await ev(([nx, ny, last]) => {
          const L = PIF.G.level, P = PIF.P, Tz = 40, d = L.dmap.get(ny * 4096 + nx);
          if (PIF.G.scene || PIF.G.mode !== 'play' || PIF.G.card) return { busy: true };
          if (d && d.open < .6) return { door: [nx, ny], want: d.want, open: d.open };
          const gx = (nx + .5) * Tz, gy = (ny + .5) * Tz, dd = Math.hypot(gx - P.x, gy - P.y);
          P.a = Math.atan2(gy - P.y, gx - P.x); P.pitch = 0;
          return { dd, reached: dd < (last ? 10 : 18) };
        }, [path[i][0], path[i][1], i === path.length - 1]);
        // a scene took over: let it play out, and if it moved Leo somewhere else, the old path is finished with
        if (r.busy) {
          await p.keyboard.up('KeyW');
          // a card (the ending) or the credits: the walk is over, and the caller watches what comes next
          if (await ev(() => PIF.G.card || PIF.G.mode !== 'play')) return { ok: true, why: 'a card', opened, moved: true };
          while (await ev(() => PIF.G.scene && !PIF.G.card && PIF.G.mode === 'play')) { await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
          if (await ev(() => PIF.G.card || PIF.G.mode !== 'play')) return { ok: true, why: 'a card', opened, moved: true };
          const far = await ev(([x, y]) => Math.hypot(PIF.P.x - (x + .5) * 40, PIF.P.y - (y + .5) * 40) > 80, path[Math.max(0, i - 1)]);
          if (far) return { ok: true, why: 'moved by a scene', opened, moved: true };
          await p.keyboard.down('KeyW'); bestT = Date.now(); continue;
        }
        if (r.door) {
          // walk on into it until the door's prompt shows (a player stops when they see it), then press E
          const t1 = Date.now(); let pr = null;
          while (Date.now() - t1 < 2500) { pr = await ev(([x, y]) => { const P = PIF.P; P.a = Math.atan2((y + .5) * 40 - P.y, (x + .5) * 40 - P.x); return PIF.G.prompt && PIF.G.prompt.label; }, r.door); if (/door|Locked/.test(pr || '')) break; await p.waitForTimeout(40); }
          await p.keyboard.up('KeyW');
          if (!/door/.test(pr || '')) return { ok: false, why: 'no door prompt walking into ' + r.door + ' (prompt: ' + pr + ', at ' + JSON.stringify(await st()) + ')', opened };
          if (!r.want) { await p.keyboard.press('KeyE'); opened.push(r.door.join(',')); }
          const t0 = Date.now(); while (Date.now() - t0 < 3000 && await ev(([x, y]) => PIF.G.level.dmap.get(y * 4096 + x).open < .6, r.door)) await p.waitForTimeout(100);
          if (await ev(([x, y]) => PIF.G.level.dmap.get(y * 4096 + x).open < .6, r.door)) return { ok: false, why: 'door ' + r.door + ' would not open (prompt: ' + await ev(() => PIF.G.prompt && PIF.G.prompt.label) + ')', opened };
          await p.keyboard.down('KeyW'); bestT = Date.now(); continue;
        }
        if (r.reached) { i++; best = 1e9; bestT = Date.now(); continue; }
        if (r.dd < best - 1) { best = r.dd; bestT = Date.now(); }
        if (Date.now() - bestT > (o.stuck || 4000)) return { ok: false, why: 'stuck at ' + JSON.stringify(await st()) + ' heading for ' + path[i], opened };
        await p.waitForTimeout(40);
      }
    } finally { await p.keyboard.up('KeyW'); }
    return { ok: true, opened };
  };
  return T;
}
module.exports = { open, BASE };
