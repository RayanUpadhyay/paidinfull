'use strict';
/* Past Due: Rayan's room, as it is on rayanupadhyay.com. The room isn't rebuilt by hand: PD_ROOM (js/pdroomdata.js,
   made by tools/export-room.js) is the site's own scene, saved from the site with its layout, colours, canvas textures
   and click tags. The site runs Three.js r128 and this game r187, so loading it puts three things back the way r128 drew
   them: colours are used as they are (no sRGB conversion), lights are scaled by π (r128's "legacy" lights), and point
   lights fade with r128's simpler falloff. */

function pdLegacyLights(THREE, root) {
  const FN = 'float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {\n' +
    '\tif ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );\n\treturn 1.0;\n}\n';
  const chunk = THREE.ShaderChunk.lights_pars_begin.replace(/float getDistanceAttenuation\([\s\S]*?\n}\n/, FN);
  const seen = new Set();
  root.traverse(o => {
    if (o.isLight) o.intensity *= Math.PI;
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      if (!m || seen.has(m) || m.isMeshBasicMaterial || m.isSpriteMaterial || m.isPointsMaterial || m.isLineBasicMaterial) continue;
      seen.add(m);
      m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_pars_begin>', chunk); };
      m.customProgramCacheKey = () => 'pdLegacy';
    }
  });
}

// the site's roomEnv(): a small box of the room's colours, blurred, for the reflections on glossy things
function pdRoomEnv(THREE, renderer) {
  const es = new THREE.Scene(), bm = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
  const cm = THREE.ColorManagement.enabled; THREE.ColorManagement.enabled = false;
  es.add(new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 10), [bm(0xF2E8DA), bm(0xE8E2DA), bm(0xFFF4E2), bm(0x8A6A4A), bm(0xE8E2DA), bm(0x5A6AC8)]));
  const wnd = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide })); wnd.position.set(4.9, .2, -1); wnd.rotation.y = -Math.PI / 2; es.add(wnd);
  THREE.ColorManagement.enabled = cm;
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(es, .04).texture; pm.dispose(); return t;
}

// parse the saved scene; onReady runs once every texture image has decoded
function pdRoomLoad(THREE, renderer, json, onReady) {
  json = JSON.parse(JSON.stringify(json));
  for (const t of json.textures || []) { if (t.encoding === 3001) t.colorSpace = THREE.SRGBColorSpace; delete t.encoding; if (t.format === 1024) t.format = THREE.RedFormat; }   // r128's LuminanceFormat (a toon gradient) is gone in r187
  const cm = THREE.ColorManagement.enabled; THREE.ColorManagement.enabled = false;
  let root;
  try { root = new THREE.ObjectLoader().parse(json, () => onReady && onReady(root)); }
  finally { THREE.ColorManagement.enabled = cm; }
  const env = pdRoomEnv(THREE, renderer);
  root.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m && m.userData && m.userData.env != null) { m.envMap = env; m.envMapIntensity = m.userData.env; m.needsUpdate = true; } });
  pdLegacyLights(THREE, root);
  return root;
}
