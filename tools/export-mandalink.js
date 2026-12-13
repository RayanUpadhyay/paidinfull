#!/usr/bin/env node
/* Save Mandalink world from rayanupadhyay.com as js/pdmlwdata.js, for Past Due's Chapter 4.

   Read-only, like tools/export-room.js: it opens the site's room headlessly (Three.js r128, as the site uses), travels to
   Mandalink island through the pause menu's own Travel button (the same thing a visitor clicks), waits for the world to
   finish building, and saves the scene with three.js's own toJSON. The site's code isn't touched or called directly.
   It's saved with the Mandalink story finished (Sun Wukong beat in the cloud duel, so he's a friend, standing on the hub,
   and the far island is there), because Past Due's Chapter 4 happens after it.

   Left out: the player's view hands and anything built from a 64x64 skin (the companion, other visitors), the speech
   bubbles over the outer ring's people, the story's beacon and the Hall of Fame's live data (it shows the site's
   "Could be you." plaques). Textures are re-encoded as WebP, and userData keeps only plain values.

     SITE=http://localhost:8765 THREE128=/path/to/three.min.js NODE_PATH=$(npm root -g) node tools/export-mandalink.js
*/
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const SITE = process.env.SITE || 'http://localhost:8765', T128 = process.env.THREE128, WHEN = process.env.WHEN || '2026-10-14T12:30:00Z';
const OUT = path.join(__dirname, '..', 'js', 'pdmlwdata.js');
if (!T128) { console.error('Set THREE128 to three.js r128 build/three.min.js'); process.exit(1); }

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1300, height: 850 } })).newPage();
  await p.addInitScript(t => {
    try {
      localStorage.setItem('ru-lowfx', '0'); localStorage.setItem('ru-starthere', '1'); localStorage.setItem('ru-buddy', 'home');
      localStorage.setItem('ml-story', JSON.stringify({ ch: 10, cloud: true, eyes: true })); localStorage.setItem('ml-outer', '1');
    } catch (e) {}
    const off = t - Date.now(), D = Date; class FD extends D { constructor(...a) { if (!a.length) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } } window.Date = FD;
  }, new Date(WHEN).getTime());
  // catch Mandalink world's scene as the site renders it (it's the scene with the island's fog)
  await p.addInitScript(() => {
    let T; const isW = s => s && s.isScene && s.fog && s.fog.color && [0xD8ECF8, 0xF7C9B0].includes(s.fog.color.getHex());
    const wrap = WR => function (o) { const r = new WR(o), r0 = r.render; r.render = function (s, c) { if (isW(s)) { window.__ws = s; window.__wc = c; } return r0.apply(this, arguments); }; return r; };
    Object.defineProperty(window, 'THREE', { configurable: true, get() { return T; }, set(v) { T = v; let W; try { Object.defineProperty(v, 'WebGLRenderer', { configurable: true, enumerable: true, get() { return W; }, set(f) { W = wrap(f); } }); } catch (e) {} } });
  });
  await p.route(/three\.min\.js/, r => r.fulfill({ path: T128, contentType: 'text/javascript' }));
  await p.route(/open-meteo|onrender|supabase|itunes|formsubmit/, r => r.abort());
  await p.goto(SITE + '/?room&notour&weather=clear'); await p.waitForTimeout(9000);
  const btn = await p.$('text=Open the door'); if (btn) await btn.click({ timeout: 8000, force: true });
  await p.waitForTimeout(6000);
  // the pause menu's Travel tile for Mandalink island
  await p.evaluate(() => { const bx = document.getElementById('pauseBox'), t = document.createElement('button'); t.dataset.pa = 'go:hub'; t.id = '__go'; bx.appendChild(t); t.click(); t.remove(); });
  await p.waitForFunction(() => !!window.__ws, null, { timeout: 30000 }); await p.waitForTimeout(6000);
  const out = await p.evaluate(async () => {
    const s = window.__ws, THREE = window.THREE, info = { drop: [], kept: 0 };
    const skinOf = o => { let hit = 0, n = 0; o.traverse(q => { const ms = q.material ? (Array.isArray(q.material) ? q.material : [q.material]) : []; if (q.isMesh) n++; ms.slice(0, 1).forEach(m => { const im = m && m.map && m.map.image; if (im && im.width === 64 && (im.height === 64 || im.height === 16) && !(im instanceof HTMLCanvasElement)) hit++; }); }); return n > 0 && hit / n > .5; };
    const cp = window.__wc.getWorldPosition(new THREE.Vector3());
    const gone = [];
    s.traverse(o => {
      if (o === s) return;
      const m = o.material, nd = m && !Array.isArray(m) && m.depthTest === false && m.transparent;   // speech bubbles
      const beacon = o.isMesh && o.geometry && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.height === 9 && o.geometry.parameters.openEnded;
      if (nd || beacon || (o.parent === s && skinOf(o)) || (o.parent === s && !o.isLight && o.getWorldPosition(new THREE.Vector3()).distanceTo(cp) < .9)) gone.push(o);
    });
    gone.forEach(o => { info.drop.push(o.type); o.parent && o.parent.remove(o); });
    // the far island's cloud duel is over; Wukong (userData.mk = 'wk') and his parked cloud stay tagged for the game
    const clean = (v, d) => { if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v; if (Array.isArray(v)) { const a = v.map(x => clean(x, d + 1)); return a.every(x => x !== undefined) ? a : undefined; } if (d < 3 && Object.getPrototypeOf(v) === Object.prototype) { const o = {}; for (const k in v) { const q = clean(v[k], d + 1); if (q !== undefined) o[k] = q; } return o; } return undefined; };
    s.traverse(o => { o.userData = clean(o.userData, 0) || {}; if (o.raycast !== THREE.Mesh.prototype.raycast && o.isMesh) o.userData.noPick = true; const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach(m => { m.userData = clean(m.userData, 0) || {}; }); });
    s.environment = null;
    const j = s.toJSON();
    for (const e of j.images || []) { const u = typeof e.url === 'string' ? e.url : null; if (!u || !u.startsWith('data:')) continue;
      const img = new Image(); img.src = u; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0);
      const w = cv.toDataURL('image/webp', .82); if (w.length < u.length) e.url = w; }
    info.kept = s.children.length; info.fog = [s.fog.color.getHex(), s.fog.near, s.fog.far];
    return { j, info };
  });
  const j = out.j;
  // drop the geometries, materials, textures and images nothing uses any more
  const used = { geometries: new Set(), materials: new Set() };
  (function walk(o) { if (o.geometry) used.geometries.add(o.geometry); [].concat(o.material || []).forEach(m => used.materials.add(m)); (o.children || []).forEach(walk); })(j.object);
  j.geometries = (j.geometries || []).filter(g => used.geometries.has(g.uuid));
  j.materials = (j.materials || []).filter(m => used.materials.has(m.uuid));
  const tex = new Set(); j.materials.forEach(m => Object.keys(m).forEach(k => { if (/map$|Map$/.test(k) && typeof m[k] === 'string') tex.add(m[k]); }));
  j.textures = (j.textures || []).filter(t => tex.has(t.uuid));
  const img = new Set(j.textures.map(t => t.image)); j.images = (j.images || []).filter(i => img.has(i.uuid));
  fs.writeFileSync(OUT, "'use strict';\n/* Mandalink world from rayanupadhyay.com, saved by tools/export-mandalink.js. Don't edit by hand. */\nconst PD_MLW = " + JSON.stringify({ scene: j }) + ';\n');
  console.log(OUT, (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB', JSON.stringify(out.info));
  await b.close();
})();
