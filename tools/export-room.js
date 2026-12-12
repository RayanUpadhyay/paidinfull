#!/usr/bin/env node
/* Save Rayan's room from rayanupadhyay.com as js/pdroomdata.js, for Past Due.

   It opens the site's room headlessly (Three.js r128, as the site uses), waits for it to finish building, and saves
   the scene with three.js's own toJSON: every mesh, colour, light, canvas texture and click tag. Kept: the bedroom,
   its hallway and the passage behind the bookshelf. Left out: Rayan's character itself, the view hands, anything
   outside the house, and the December extras (it's saved on an October evening, so the window shows a clear dusk).
   Textures are re-encoded as WebP, and userData keeps only plain values.

   Needs a served copy of the site and three.js r128's build/three.min.js (from npm: three@0.128.0):
     SITE=http://localhost:8765 THREE128=/path/to/three.min.js NODE_PATH=$(npm root -g) node tools/export-room.js
*/
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const SITE = process.env.SITE || 'http://localhost:8765', T128 = process.env.THREE128, WHEN = process.env.WHEN || '2026-10-14T12:30:00Z';
const OUT = path.join(__dirname, '..', 'js', 'pdroomdata.js');
if (!T128) { console.error('Set THREE128 to three.js r128 build/three.min.js'); process.exit(1); }

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1300, height: 850 } })).newPage();
  await p.addInitScript(t => {
    try { localStorage.setItem('ru-lowfx', '0'); localStorage.setItem('ru-starthere', '1'); localStorage.setItem('ru-buddy', 'home'); } catch (e) {}
    const off = t - Date.now(), D = Date; class FD extends D { constructor(...a) { if (!a.length) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } } window.Date = FD;
  }, new Date(WHEN).getTime());
  // catch the room's scene as the site renders it (r128 builds its renderer methods per instance, so wrap the constructor)
  await p.addInitScript(() => {
    let T; const wrap = WR => function (o) { const r = new WR(o), r0 = r.render; r.render = function (s, c) { if (s && s.isScene && s.fog && s.fog.color && s.fog.color.getHex() === 0x0E1016 && !window.__rs) { window.__rs = s; window.__rc = c; } return r0.apply(this, arguments); }; return r; };
    Object.defineProperty(window, 'THREE', { configurable: true, get() { return T; }, set(v) { T = v; let W; try { Object.defineProperty(v, 'WebGLRenderer', { configurable: true, enumerable: true, get() { return W; }, set(f) { W = wrap(f); } }); } catch (e) {} } });
  });
  await p.route(/three\.min\.js/, r => r.fulfill({ path: T128, contentType: 'text/javascript' }));
  await p.route(/open-meteo|onrender|supabase|itunes|formsubmit/, r => r.abort());
  await p.goto(SITE + '/?room&notour&weather=clear'); await p.waitForTimeout(9000);
  const btn = await p.$('text=Open the door'); if (btn) await btn.click({ timeout: 8000, force: true });
  await p.waitForTimeout(7000);
  const out = await p.evaluate(async () => {
    const s = window.__rs, THREE = window.THREE, box = new THREE.Box3(), c = new THREE.Vector3(), info = { drop: [] };
    const skinOf = o => { let hit = 0, n = 0; o.traverse(q => { const ms = q.material ? (Array.isArray(q.material) ? q.material : [q.material]) : []; if (q.isMesh) n++; ms.slice(0, 1).forEach(m => { const im = m && m.map && m.map.image; if (im && im.width === 64 && (im.height === 64 || im.height === 16) && !(im instanceof HTMLCanvasElement)) hit++; }); }); return n > 0 && hit / n > .5; };
    s.children.slice().forEach(o => { box.setFromObject(o); if (box.isEmpty()) return; box.getCenter(c);
      const inHouse = c.x > -5.4 && c.x < 15.4 && c.z > -14 && c.z < 11.6 && c.y > -1 && c.y < 4.2;
      if (!inHouse || skinOf(o)) { info.drop.push(o.type); s.remove(o); } });
    const cp = window.__rc.getWorldPosition(new THREE.Vector3());   // the view hands follow the camera
    s.children.slice().forEach(o => { if (!o.isLight && o.getWorldPosition(new THREE.Vector3()).distanceTo(cp) < .9) { info.drop.push('hands'); s.remove(o); } });
    const clean = (v, d) => { if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v; if (Array.isArray(v)) { const a = v.map(x => clean(x, d + 1)); return a.every(x => x !== undefined) ? a : undefined; } if (d < 3 && Object.getPrototypeOf(v) === Object.prototype) { const o = {}; for (const k in v) { const q = clean(v[k], d + 1); if (q !== undefined) o[k] = q; } return o; } return undefined; };
    s.traverse(o => { o.userData = clean(o.userData, 0) || {}; const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach(m => { m.userData = clean(m.userData, 0) || {}; if (m.envMap) { m.userData.env = m.envMapIntensity; m.envMap = null; } }); });
    s.environment = null;
    const j = s.toJSON();
    for (const e of j.images || []) { const u = typeof e.url === 'string' ? e.url : null; if (!u || !u.startsWith('data:')) continue;
      const img = new Image(); img.src = u; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0);
      const w = cv.toDataURL('image/webp', .82); if (w.length < u.length) e.url = w; }
    // what each section is, in the site's own words (its heading and first line), for the room's click cards
    const secs = {}; document.querySelectorAll('#simple section.sec[data-s]').forEach(sec => { const h = sec.querySelector('h2'), q = sec.querySelector('p.sub, p'); secs[sec.dataset.s] = [h ? h.textContent.trim() : '', q ? q.textContent.trim().replace(/\s+/g, ' ') : '']; });
    return { j, info, secs };
  });
  // the site's own labels for things you can click (plain object literals in its source)
  const src = await (await fetch(SITE + '/index.html')).text(), labels = {};
  const lit = s => Function('"use strict"; return (' + s + ')')();
  const m = src.match(/const LABELS = (\{[^\n]*?\});/); if (m) Object.assign(labels, lit(m[1]));
  for (const a of src.matchAll(/Object\.assign\(LABELS, (\{[^\n]*?\})\);/g)) try { Object.assign(labels, lit(a[1])); } catch (e) {}
  const data = { scene: out.j, labels, secs: out.secs };
  fs.writeFileSync(OUT, "'use strict';\n/* Rayan's room from rayanupadhyay.com, saved by tools/export-room.js. Don't edit by hand. */\nconst PD_ROOM = " + JSON.stringify(data) + ';\n');
  console.log(OUT, (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB', 'dropped', out.info.drop.length);
  await b.close();
})();
