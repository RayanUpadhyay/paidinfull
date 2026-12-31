#!/usr/bin/env node
/* What Past Due leaves out of the site's room (js/pdroomdata.js): nothing in it is clickable in the game, so the rings
   over things go, and so do three things the game can't show truthfully:
   - the noticeboard by the window (it shows Mandalink's live announcements, which the game can't reach),
   - the visitor counter over the door (a live count),
   - the little figure of Rayan's character on the bottom shelf (in the game it's out with Leo the whole time).
   tools/export-room.js runs this on every export; run it by hand on an existing file:
     node tools/prune-room.js
   Then python3 tools/scrub-room.py repaints the few pictures that carry a real name.
*/
const fs = require('fs'), path = require('path'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'js', 'pdroomdata.js');
const drop = u => u.base != null || u.section === 'news' || u.egg === 'counter' || u.egg === 'rusumm';
function prune(data) {
  const j = data.scene; let n = 0;
  (function walk(o) { if (!o.children) return; o.children = o.children.filter(c => { if (drop(c.userData || {})) { n++; return false; } walk(c); return true; }); })(j.object);
  // drop the geometries, materials, textures and images nothing uses any more
  const used = { geometries: new Set(), materials: new Set() };
  (function walk(o) { if (o.geometry) used.geometries.add(o.geometry); [].concat(o.material || []).forEach(m => used.materials.add(m)); (o.children || []).forEach(walk); })(j.object);
  j.geometries = (j.geometries || []).filter(g => used.geometries.has(g.uuid));
  j.materials = (j.materials || []).filter(m => used.materials.has(m.uuid));
  const tex = new Set(); const maps = m => Object.keys(m).forEach(k => { if (/map$|Map$/.test(k) && typeof m[k] === 'string') tex.add(m[k]); });
  j.materials.forEach(maps); (function walk(o) { if (typeof o.background === 'string') tex.add(o.background); (o.children || []).forEach(walk); })(j.object);
  j.textures = (j.textures || []).filter(t => tex.has(t.uuid));
  const img = new Set(j.textures.map(t => t.image)); j.images = (j.images || []).filter(i => img.has(i.uuid));
  // nothing is clicked, so the site's click labels and section blurbs aren't needed
  return { scene: j, n };
}
module.exports = prune;
if (require.main === module) {
  const c = {}; vm.runInNewContext(fs.readFileSync(FILE, 'utf8') + ';this.PD_ROOM = PD_ROOM;', c);
  const r = prune(c.PD_ROOM);
  fs.writeFileSync(FILE, "'use strict';\n/* The room, saved by tools/export-room.js. Don't edit by hand. */\nconst PD_ROOM = " + JSON.stringify({ scene: r.scene }) + ';\n');
  console.log(FILE, (fs.statSync(FILE).size / 1e6).toFixed(2) + ' MB', 'removed', r.n);
}
