'use strict';
/* Paid in Full: the 3D renderer (Three.js r187, loaded as a module in index.html), drawn in the style of
   the city: real-world scale (1 m = 8 units), PBR materials, facades with lit windows and
   glowing shopfronts, kerbs and traffic lights, the night palette, and a first-person view with Leo's hand
   and pistol. It reads the game state and never changes it; if WebGL fails, the 2.5D renderer takes over. */

const M8 = 8;
const R3 = {
  ok: false, err: null, T3: null, rnd: null, scene: null, cam: null, L: null, bldN: -1, chunks: new Map(),
  dyn: new Map(), seen: new Set(), mats: {}, geo: {}, tex: {}, ov: null, octx: null, shown: false, chase: false,
  // quality ladder: [level, max pixel ratio]. Level 0 low, 1 medium, 2 high (shadows)
  ladder: [[2, 2], [2, 1.5], [1, 1.5], [1, 1.25], [0, 1], [0, .8]],
  step: 1, pref: store.get('gfx', 'auto'), gov: { t: 0, n: 0, good: 0, cool: 3, fps: 60 }, applied: null, lightT: 0
};
const deg = Math.PI / 180;
// palettes after the site's night look (sky top, fog, hemisphere sky/ground, moon), one per place
const PAL3 = {
  city: { top: '#02040C', fog: '#15141f', hs: '#6070A0', hg: '#101216', moon: '#B8C8FF', far: 4200, glow: '#5a3418' },
  marina: { top: '#020614', fog: '#0B1428', hs: '#5f78b0', hg: '#0e1420', moon: '#B8C8FF', far: 1500 },
  // the souk's far end fades into warm haze from the lamps instead of black
  souk: { top: '#06040c', fog: '#2a1c26', hs: '#8a6a8a', hg: '#1a1014', moon: '#ffd2b0', far: 1100 },
  port: { top: '#02040C', fog: '#121a2c', hs: '#7888b8', hg: '#22242c', moon: '#B8C8FF', far: 1500, hi: 1.5 },
  // the old Part 2: a red city, Leo's memories in daylight, and the interiors
  red: { top: '#1a0206', fog: '#4a1418', hs: '#c86a5a', hg: '#2a0e10', moon: '#ff9a8a', far: 1800, glow: '#8a2a20', hi: 1.1 },
  memory: { top: '#7aa6d8', fog: '#d8c6a8', hs: '#f2e4c8', hg: '#6a5a40', moon: '#fff2d0', far: 1800, hi: .8 },
  block: { top: '#06060c', fog: '#141218', hs: '#b8a08a', hg: '#2a2220', moon: '#ffd2b0', far: 1800, hi: 1.6 },
  registry: { top: '#06060c', fog: '#16141c', hs: '#c0bccc', hg: '#2a282c', moon: '#e8eef8', far: 1800, hi: 1.6 },
  shop: { top: '#06060c', fog: '#1a1410', hs: '#fff0dc', hg: '#a88a6a', moon: '#ffe0b0', far: 3200, hi: 2.8 },
  pump: { top: '#02060c', fog: '#0c1620', hs: '#7aa8c8', hg: '#1a2630', moon: '#9fd8ff', far: 1800, hi: 1.5 }
};

R3.use = () => R3.ok && SET.r3d !== false;
// Layering. The renderer keeps a logarithmic depth buffer, which writes each pixel's depth from the shader, so a
// material's polygon offset does nothing at all: a decal, a sign or a face laid on another one fought it at every
// distance. Instead, the face in front is drawn a small step towards the camera, in the shader: its depth is moved
// nearer by a fixed fraction of its distance (about a quarter of a per cent per step, a few millimetres close up and a
// few centimetres far away). Any material with a polygon offset gets it, a step per unit of factor and per four of
// units, and R3.ahead(material, steps) asks for it by name.
R3.aheadInit = function (THREE) {
  const C = THREE.ShaderChunk, k = 'logdepthbuf_fragment';
  if (!C[k].includes('R3_AHEAD')) C[k] = C[k].replace(/#endif\s*$/, '\t#ifdef R3_AHEAD\n\tgl_FragDepth = max( 0.0, gl_FragDepth - R3_AHEAD * logDepthBufFC * 0.5 );\n\t#endif\n#endif');
  const ah = this.ahead.bind(this);
  THREE.Material.prototype.onBeforeRender = function () {
    if (this.polygonOffset && this.userData.r3a == null) ah(this, Math.max(1, Math.abs(this.polygonOffsetFactor || 0) + Math.abs(this.polygonOffsetUnits || 0) / 4));
  };
};
R3.ahead = function (m, steps = 1) {
  if (!m) return m; const ms = [].concat(m);
  for (const x of ms) { const n = Math.min(24, +steps || 1); if (x.userData.r3a === n) continue; x.userData.r3a = n; x.defines = Object.assign({}, x.defines, { R3_AHEAD: (n * .004).toFixed(4) }); x.needsUpdate = true; }
  return m;
};
R3.fail = e => { R3.err = e; R3.ok = false; };
R3.init = function (THREE) {
  try {
    const r = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: !IN.touch, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
    if (!r.getContext()) throw new Error('no WebGL context');
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
    r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false;
    this.T3 = THREE; this.rnd = r; this.aheadInit(THREE);
    this.cam = new THREE.PerspectiveCamera(72, 1, 1.2, 3000);
    this.vmScene = new THREE.Scene(); this.vmCam = new THREE.PerspectiveCamera(60, 1, .01, 10);
    this.vmScene.add(new THREE.HemisphereLight('#c8d4ff', '#2a2622', 1.4)); const vl = new THREE.DirectionalLight('#ffe8cc', 1.4); vl.position.set(.5, 1, .6); this.vmScene.add(vl);
    this.ov = $('ov'); this.octx = this.ov.getContext('2d');
    this.makeShared(); this.buildViewModel();
    this.step = this.pref === 'auto' ? (IN.touch ? 2 : 0) : { high: 0, medium: 2, low: 4 }[this.pref] ?? 2;
    this.ok = true; this.resize();
  } catch (e) { console.warn('3D renderer unavailable, using 2.5D', e); this.fail(e); }
};
R3.resize = function () {
  if (!this.ok) return;
  const [, maxPr] = this.ladder[this.step];
  this.rnd.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPr));
  this.rnd.setSize(V.W, V.H, false);
  this.cam.aspect = this.vmCam.aspect = V.W / V.H; this.cam.updateProjectionMatrix(); this.vmCam.updateProjectionMatrix();
  const od = Math.min(window.devicePixelRatio || 1, 1.5); this.ov.width = Math.round(V.W * od); this.ov.height = Math.round(V.H * od); this.ovd = od;
};
R3.show = function (on) { if (this.shown === on) return; this.shown = on; document.body.classList.toggle('r3', on); };
R3.hiFx = function () { return this.ok && this.quality().lvl === 2 && (!IN.touch || this.pref === 'high'); };   // the realism extras (grit, weathering, post) are High only
R3.quality = function () { const [lvl, pr] = this.ladder[this.step]; return { lvl, pr, name: ['Low', 'Medium', 'High'][lvl] }; };
R3.setPref = function (p) { this.pref = p; store.set('gfx', p); this.step = p === 'auto' ? (IN.touch ? 2 : 0) : { high: 0, medium: 2, low: 4 }[p]; this.applyQuality(true); };
R3.applyQuality = function (force) {
  if (!this.ok) return;
  const key = this.step + ':' + (this.L ? this.L.name : '');
  if (!force && this.applied === key) return;
  const prevLvl = this.applied ? this.ladder[+this.applied.split(':')[0]][0] : -1;
  this.applied = key; this.resize();
  const { lvl } = this.quality();
  this.rnd.shadowMap.enabled = lvl === 2;
  if (this.moon) this.moon.castShadow = lvl === 2;
  if (this.fireLights) for (const l of this.fireLights) l.visible = lvl >= 1;
  if (this.carSpot) this.carSpot.visible = lvl >= 1;
  if (this.roofMesh) this.roofMesh.visible = this.hiFx();
  if (this.L && this.pool && this.pool.length !== [0, 4, 6][lvl]) this.makePool();
  if (prevLvl !== -1 && prevLvl !== lvl && this.L) { this.clearChunks(); this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { if (m) m.needsUpdate = true; }); });
    for (const m of MATC.values()) m.needsUpdate = true; for (const m of Object.values(this.mats)) [].concat(m).forEach(x => { if (x) x.needsUpdate = true; }); }
};
// frame-rate governor: drop a step when frames are slow, climb back when there's headroom
R3.govern = function (dt) {
  const g = this.gov; g.t += dt; g.n++; g.cool -= dt;
  if (g.t < 1.5) return;
  const fps = g.n / g.t; g.fps = fps; g.t = 0; g.n = 0;
  if (this.pref !== 'auto' || document.hidden) return;
  if (fps < 45 && g.cool <= 0 && this.step < this.ladder.length - (IN.touch ? 1 : 2)) { this.step++; g.cool = 4; g.good = 0; this.applyQuality(true); return; }
  if (fps > 57) g.good += 1.5; else g.good = 0;
  const top = IN.touch ? 1 : 0;
  if (g.good >= 10 && g.cool <= 0 && this.step > top) { this.step--; g.cool = 8; g.good = 0; this.applyQuality(true); }
};

/* ---------- shared textures and materials ---------- */
R3.canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
R3.ctex = function (cnv, repeat, srgb = true) { const t = new this.T3.CanvasTexture(cnv); if (srgb) t.colorSpace = this.T3.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = this.T3.RepeatWrapping; t.anisotropy = this.rnd ? this.rnd.capabilities.getMaxAnisotropy() : 8; return t; };
// the site's facade textures: 8 bays by 8 floors (a bay is 4 m, a floor 3.5 m), a daytime map and a lit-windows map
// (0 glass offices, 1 apartments with AC units and balconies, 2 brick, 3 sandstone with screened arches). All drawn here.
R3.facadeTex = function (k) {
  const S = IN.touch ? 768 : 1024, N = 8;
  const R = (i, j, s = 0) => { const v = Math.sin(i * 12.9898 + j * 78.233 + k * 3.1 + s * 17.17) * 43758.5453; return v - Math.floor(v); };
  const warmC = (i, j) => { const r = R(j, i, 1); return r < .16 ? '#BFD8F0' : r < .24 ? '#9FB8FF' : R(i + 7, j, 2) > .5 ? '#FFD27A' : r < .6 ? '#FFC27A' : '#FFE2A8'; };
  // a lit room: brighter at the ceiling, a light pool, and what's in front of it (curtains, blinds, a person, a lamp)
  const room = (c, x, y, w, h, i, j) => {
    const col = warmC(i, j), g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, col); g.addColorStop(.55, col); g.addColorStop(1, 'rgba(0,0,0,.9)');
    c.globalAlpha = .5 + R(i + 3, j, 3) * .5; c.fillStyle = g; c.fillRect(x, y, w, h);
    const lp = c.createRadialGradient(x + w * (.3 + R(i, j, 4) * .4), y + h * .15, 0, x + w * .5, y + h * .2, w * .7); lp.addColorStop(0, 'rgba(255,255,255,.55)'); lp.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = lp; c.fillRect(x, y, w, h); c.globalAlpha = 1;
    const st = R(i, j, 5);
    c.fillStyle = 'rgba(0,0,0,.55)';
    if (st < .28) { const cw = w * (.18 + R(i, j, 6) * .2); for (const sx of [x, x + w - cw]) { c.fillRect(sx, y, cw, h); c.fillStyle = 'rgba(0,0,0,.25)'; for (let f = 0; f < 4; f++) c.fillRect(sx + f * cw / 4, y, 1.5, h); c.fillStyle = 'rgba(0,0,0,.55)'; } }
    else if (st < .5) { const d = h * (.25 + R(i, j, 7) * .5); for (let yy = y; yy < y + d; yy += 4) c.fillRect(x, yy, w, 2.2); }
    else if (st < .58) { c.fillStyle = 'rgba(0,0,0,.8)'; const px = x + w * (.25 + R(i, j, 8) * .5); c.beginPath(); c.arc(px, y + h * .55, w * .06, 0, TAU); c.fill(); c.fillRect(px - w * .08, y + h * .64, w * .16, h * .36); }
    else if (st < .66) { c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(x, y + h * .7, w, h * .3); c.fillStyle = 'rgba(120,170,255,.5)'; c.fillRect(x + w * .55, y + h * .45, w * .25, h * .18); }
  };
  const draw = lit => this.canvas(S, S, (c, w, h) => {
    const bw = w / N, fh = h / N;
    if (!lit) {
      c.fillStyle = ['#56697A', '#E2D8C4', '#CDB995', '#D6C4A0'][k]; c.fillRect(0, 0, w, h);
      if (k === 2) { for (let n = 0; n < 3000; n++) { c.fillStyle = `rgba(${R(n, 1) > .5 ? '60,45,25' : '255,245,225'},${.03 + R(n, 2) * .05})`; c.fillRect(R(n, 3) * w, R(n, 4) * h, 2.5, 2); }
        for (let j = 0; j < N; j++) { c.fillStyle = '#BDA783'; c.fillRect(0, j * fh + fh * .8, w, fh * .2); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, j * fh + fh * .8, w, 2); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, j * fh + fh - 2, w, 2); } }
      if (k === 3) { for (let n = 0; n < 2600; n++) { c.fillStyle = `rgba(${R(n, 8) > .5 ? '90,70,45' : '250,240,220'},${.04 + R(n, 9) * .07})`; const r = 1 + R(n, 10) * 3; c.fillRect(R(n, 11) * w, R(n, 12) * h, r, r * .8); } }
      if (k === 1) { for (let n = 0; n < 2400; n++) { c.fillStyle = `rgba(0,0,0,${.02 + R(n, 5) * .05})`; c.fillRect(R(n, 6) * w, R(n, 7) * h, 2, 2); }
        for (let i = 0; i < N; i++) { const gx = i * bw + bw * .02, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(1, 'rgba(60,40,20,.08)'); c.fillStyle = g; c.fillRect(gx, 0, bw * .96, h); }
        for (let j = 0; j < N; j++) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, j * fh + fh - fh * .05, w, fh * .025); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, j * fh + fh - fh * .025, w, fh * .012); } }
      if (k === 0) { c.fillStyle = '#7f8b96'; for (let i = 0; i <= N; i++) c.fillRect(i * bw - 2, 0, 4, h); }
    } else { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = i * bw, y = j * fh, on = R(i, j) > .4;
      if (k === 0) {
        const gy = y + 3, gh = fh * .74, sp = y + fh * .78;
        if (!lit) {
          const g = c.createLinearGradient(x, y, x + bw * .6, y + fh); const t = R(i >> 1, 0, 9) * .25; g.addColorStop(0, '#7F9CB4'); g.addColorStop(.35 + t, '#4C6378'); g.addColorStop(.5 + t, '#8AA6BC'); g.addColorStop(1, '#2E3F50'); c.fillStyle = g; c.fillRect(x + 2, gy, bw - 4, gh);
          c.fillStyle = '#26323e'; c.fillRect(x + 2, sp, bw - 4, fh * .2); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + 2, sp, bw - 4, 2);
          c.fillStyle = '#7f8b96'; c.fillRect(x + bw / 2 - 1.5, gy, 3, gh); c.fillRect(x, sp - 2, bw, 4);
        } else if (on) {
          room(c, x + 2, gy, bw - 4, gh, i, j);
          c.fillStyle = 'rgba(255,250,235,.85)'; for (let q = 0; q < 2; q++) c.fillRect(x + bw * (.12 + q * .45), gy + 3, bw * .3, 2.5);
          c.fillStyle = '#000'; c.fillRect(x + bw / 2 - 1.5, gy, 3, gh);
        }
      } else {
        const arch = k === 3, wx = x + bw * (arch ? .3 : .2), wy = y + fh * .16, ww = bw * (arch ? .4 : .6), wh = fh * (arch ? .62 : .58);
        const shape = () => { c.beginPath(); c.moveTo(wx, wy + wh); c.lineTo(wx, wy + ww / 2); c.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); c.lineTo(wx + ww, wy + wh); c.closePath(); };
        const screen = arch && R(i, j, 11) > .5, ac = k === 1 && R(i, j, 12) > .62, bal = k === 1 && (j % 3 === 1) && R(i >> 1, j, 13) > .3;
        if (!lit) {
          c.fillStyle = k === 1 ? '#8A7A62' : k === 3 ? '#9a7a50' : '#E8E3D6'; if (arch) { c.save(); c.translate(0, 0); c.lineWidth = 7; c.strokeStyle = c.fillStyle; shape(); c.stroke(); c.restore(); } else c.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
          const g = c.createLinearGradient(wx, wy, wx + ww * .4, wy + wh); g.addColorStop(0, '#5A6C7E'); g.addColorStop(.45, '#2E3844'); g.addColorStop(.55, '#55697c'); g.addColorStop(1, '#1D232B'); c.fillStyle = g;
          if (arch) { shape(); c.fill(); } else { c.fillRect(wx, wy, ww, wh); c.fillStyle = k === 1 ? '#8A7A62' : '#E8E3D6'; c.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); c.fillRect(wx, wy + wh * .38, ww, 2.5); }
          if (k === 2) { c.fillStyle = '#d8ccb4'; c.fillRect(wx - 7, wy - 9, ww + 14, 6); }
          c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(wx - 6, wy + wh + 4, ww + 12, 3); c.fillStyle = k === 1 ? '#9A8E7A' : '#cfc4ae'; c.fillRect(wx - 7, wy + wh + 1, ww + 14, 4);
          if (screen) { c.save(); shape(); c.clip(); c.fillStyle = 'rgba(120,85,45,.85)'; c.fillRect(wx, wy, ww, wh); c.strokeStyle = 'rgba(60,40,20,.9)'; c.lineWidth = 1.4; for (let d = -wh; d < ww + wh; d += 6) { c.beginPath(); c.moveTo(wx + d, wy); c.lineTo(wx + d + wh, wy + wh); c.moveTo(wx + d, wy + wh); c.lineTo(wx + d + wh, wy); c.stroke(); } c.restore(); }
          if (ac) { const ax = wx + ww + bw * .04, ay = wy + wh * .55, aw = bw * .13, ah = fh * .17; c.fillStyle = '#d9d9d4'; c.fillRect(ax, ay, aw, ah); c.fillStyle = '#9a9a96'; for (let l = 2; l < ah - 2; l += 3) c.fillRect(ax + 2, ay + l, aw - 4, 1.2); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(ax, ay + ah, aw, 2); c.fillStyle = 'rgba(70,60,50,.25)'; c.fillRect(ax + aw * .4, ay + ah + 2, 2, fh * .3); }
          if (bal) { const by = wy + wh * .55; c.fillStyle = 'rgba(40,40,44,.55)'; c.fillRect(wx - bw * .1, by + wh * .45, ww + bw * .2, 3); c.fillStyle = 'rgba(40,40,44,.8)'; c.fillRect(wx - bw * .1, by, ww + bw * .2, 2.5); for (let b = wx - bw * .1; b <= wx + ww + bw * .1; b += 5) c.fillRect(b, by, 1.4, wh * .45); }
        } else if (on) {
          c.save(); if (arch) { shape(); c.clip(); room(c, wx, wy, ww, wh, i, j); } else { c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); room(c, wx, wy, ww, wh, i, j); c.fillStyle = '#000'; c.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); c.fillRect(wx, wy + wh * .38, ww, 2.5); }
          if (screen) { c.strokeStyle = '#000'; c.lineWidth = 2.6; for (let d = -wh; d < ww + wh; d += 6) { c.beginPath(); c.moveTo(wx + d, wy); c.lineTo(wx + d + wh, wy + wh); c.moveTo(wx + d, wy + wh); c.lineTo(wx + d + wh, wy); c.stroke(); } }
          c.restore();
          if (bal) { const by = wy + wh * .55; c.fillStyle = '#000'; c.fillRect(wx - bw * .1, by, ww + bw * .2, 2.5); for (let b = wx - bw * .1; b <= wx + ww + bw * .1; b += 5) c.fillRect(b, by, 1.4, wh * .45); }
        }
      }
    }
  });
  return [this.ctex(draw(false), true), this.ctex(draw(true), true)];
};
R3.facadeMat = function (k) {
  const THREE = this.T3, [map, em] = this.facadeTex(k);
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: .95, roughness: [.25, .85, .9, .9][k], metalness: [.55, .05, .02, .02][k] });
  m.onBeforeCompile = sh => {
    sh.uniforms.gT = { value: this.gritTex() }; sh.uniforms.fFarK = this.facFarK || (this.facFarK = { value: 1 }); if (this.hiFx()) sh.fragmentShader = '#define PIF_HI\n' + sh.fragmentShader;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBC; varying vec3 vWP; varying vec3 vWN; varying vec2 vBC;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWP = (modelMatrix * vec4(transformed, 1.0)).xyz * 0.125; vWN = normalize(mat3(modelMatrix) * objectNormal); vBC = aBC;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; varying vec2 vBC; uniform sampler2D gT; uniform float fFarK; float gFn;\nfloat fHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
      .replace('#include <map_fragment>', `
        vec3 fan = abs(vWN); float fRoof = step(0.5, fan.y); float fHz = fan.x > fan.z ? vWP.z : vWP.x; vec2 fK = floor(vBC + 0.5); float fB = fHash(fK);
        vec2 fuv = vec2(fHz / 32.0 + floor(fB * 28.0) * 0.125, (vWP.y - 4.0) / 28.0 + floor(fB * 12.0) * 0.125);
        float fFar = smoothstep(1100.0, 3200.0, length(vViewPosition) * fFarK); vec3 fCol = texture2D(map, fuv, fFar * 2.5).rgb * mix(0.82, 1.15, fHash(fK + 1.7));
        float fShop = step(vWP.y, 4.0) * (1.0 - fRoof);
        // the sign band over each shop: a plain lightbox fascia in one of the colours Dubai's shopfronts use, a metal edge top
        // and bottom, brighter near its bottom where the tubes are. Shops that are named have a real sign (R3.signs) over it
        float fBay = floor(fHz / 5.0), fPk = fHash(vec2(fBay, fK.x * 3.0 + fK.y));
        vec3 fSign = fPk < 0.3 ? vec3(0.86, 0.85, 0.8) : fPk < 0.45 ? vec3(0.08, 0.32, 0.2) : fPk < 0.6 ? vec3(0.55, 0.1, 0.09) : fPk < 0.75 ? vec3(0.1, 0.2, 0.42) : fPk < 0.88 ? vec3(0.78, 0.6, 0.18) : vec3(0.12, 0.12, 0.13);
        fSign *= 0.8 + 0.25 * smoothstep(3.75, 3.0, vWP.y);
        fSign = mix(fSign, vec3(0.42, 0.43, 0.45), step(3.72, vWP.y) + step(vWP.y, 2.98));
        // the shopfronts: 5 m bays, each a stone plinth, a frame, glass with a lit shop behind it (shelves and goods), a door
        // in some, a transom light; or a roller shutter pulled down. The frames are a metal grey, the plinth a dark stone
        float fShut = step(fHash(vec2(fBay, fK.x + fK.y * 7.0)), 0.42), fU = fract(fHz / 5.0) * 5.0, fY = vWP.y;
        float fDoor = step(0.5, fHash(vec2(fBay, fK.y + 11.0))) * step(abs(fU - 2.5), 0.65);
        float fFrm = max(max(step(fU, 0.14), step(4.86, fU)), max(step(abs(fY - 2.55), 0.05), step(abs(fY - 0.62), 0.04)));
        fFrm = max(fFrm, fDoor * max(step(abs(abs(fU - 2.5) - 0.62), 0.04), step(abs(fY - 2.3), 0.04) * step(fY, 2.55)));
        // behind the glass: a warm-lit room, shelves every 45 cm up to 2.2 m with small goods in a few colours, a counter low down
        float fGx = floor(fHz * 6.0), fGy = floor(fY * 2.2), fIt = fHash(vec2(fGx, fGy + fBay * 3.0)), fShelf = step(fract(fY * 2.2), 0.1) * step(fY, 2.2);
        vec3 fGood = fIt < 0.25 ? vec3(0.62, 0.2, 0.16) : fIt < 0.45 ? vec3(0.2, 0.36, 0.55) : fIt < 0.6 ? vec3(0.78, 0.66, 0.38) : fIt < 0.72 ? vec3(0.24, 0.45, 0.28) : vec3(0.3, 0.26, 0.22);
        float fGo = step(0.18, fract(fHz * 6.0)) * step(fract(fY * 2.2), 0.72) * step(0.3, fIt + fHash(vec2(fGx, fBay)) * 0.4) * step(fY, 2.2);
        vec3 fIn = mix(vec3(0.34, 0.28, 0.21), vec3(0.42, 0.4, 0.37), fHash(vec2(fBay, fK.x)));
        fIn = mix(fIn, fGood, fGo * 0.85); fIn = mix(fIn, vec3(0.16, 0.13, 0.1), fShelf);
        fIn = mix(fIn, vec3(0.3, 0.24, 0.18), step(fY, 1.05) * step(1.2, abs(fU - 2.5)) * 0.8);
        fIn = mix(fIn, vec3(0.32, 0.34, 0.37), step(2.55, fY));
        fIn = mix(fIn, vec3(0.2, 0.18, 0.16), fDoor * step(fY, 2.3) * 0.6);
        fIn = mix(fIn, vec3(0.5, 0.56, 0.62), 0.12 + 0.1 * smoothstep(0.6, 2.5, fY) * step(fY, 2.55));
        vec3 fShutC = vec3(0.36, 0.37, 0.38) * (0.78 + 0.22 * step(0.5, fract(fY * 6.0))) * mix(1.0, 0.82, fHash(vec2(fBay, 4.0)));
        vec3 fGround = mix(fY < 0.62 ? vec3(0.19, 0.18, 0.17) : fIn, fShutC, fShut * step(0.62, fY));
        fGround = mix(fGround, vec3(0.34, 0.35, 0.37), fFrm * (1.0 - fShut * step(0.62, fY) * step(fY, 2.5)));
        vec3 fShopC = fY < 0.35 ? vec3(0.2) : fY < 2.9 ? fGround : fY < 3.8 ? fSign : vec3(0.3);
        fCol *= mix(0.7, 1.0, smoothstep(0.0, 6.0, vWP.y - 0.3)); fCol = mix(fCol, fShopC, fShop); vec2 fTg = fract(vWP.xz / 0.62); float fJt = max(step(fTg.x, 0.05), step(fTg.y, 0.05)) * (1.0 - fFar);
        vec3 fRf = mix(vec3(0.46, 0.44, 0.41), vec3(0.3, 0.31, 0.32), fHash(fK + 4.4)) * mix(1.0, 0.8, fJt) * (0.92 + 0.16 * fHash(floor(vWP.xz / 0.62)));
        fCol = mix(fCol, fRf, fRoof);
        // weathering: patchy staining in world space, and streaks running down from the sills, fading with distance
        gFn = 0.5;
        #ifdef PIF_HI
        gFn = texture2D(gT, vec2(fHz, vWP.y) * 0.07).r * 0.6 + texture2D(gT, vec2(fHz, vWP.y) * 0.31 + 0.5).r * 0.4;
        float gSt = texture2D(gT, vec2(fHz * 0.9, vWP.y * 0.035 + fB)).r, gWx = (1.0 - fShop) * (1.0 - fRoof) * (1.0 - fFar);
        fCol *= mix(1.0, 0.78 + texture2D(gT, vWP.xz * 0.05).r * 0.4, fRoof * (1.0 - fFar));
        fCol *= mix(1.0, (0.84 + gFn * 0.32) * (1.0 - smoothstep(0.5, 0.85, gSt) * 0.2), gWx);
        #endif
        diffuseColor.rgb *= fCol;`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix(metalnessFactor, 0.0, clamp(fRoof + fShop * 0.5, 0.0, 1.0)); roughnessFactor = mix(roughnessFactor, 0.95, fRoof); roughnessFactor = clamp(roughnessFactor + (gFn - 0.5) * 0.25, 0.05, 1.0);')
      .replace('#include <emissivemap_fragment>', `
        vec3 fEm = texture2D(emissiveMap, fuv, fFar * 2.5).rgb * (1.0 - fShop) * (1.0 - fFar * 0.35);
        vec3 fShopE = (vWP.y > 0.62 && vWP.y < 2.9) ? fIn * vec3(1.0, 0.85, 0.65) * 0.3 * (1.0 - fShut) * (1.0 - fFrm) * (0.6 + 0.6 * fHash(vec2(fBay, fK.y))) * (1.0 - fShelf * 0.6) : (vWP.y >= 2.98 && vWP.y < 3.72) ? fSign * 0.55 : vec3(0.0);
        totalEmissiveRadiance *= (fEm + fShop * fShopE) * (1.0 - fRoof);`);
  };
  m.customProgramCacheKey = () => 'pif-facade' + k + (this.hiFx() ? 'h' : ''); return m;
};
R3.makeShared = function () {
  const THREE = this.T3, C = (w, h, f) => this.canvas(w, h, f);
  const rib = C(64, 64, g => { g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 8) { g.fillStyle = '#9c9c9c'; g.fillRect(x, 0, 2, 64); g.fillStyle = '#eeeeee'; g.fillRect(x + 3, 0, 1, 64); } g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 64, 3); g.fillRect(0, 61, 64, 3); });
  const crate = C(64, 64, g => { g.fillStyle = '#d9c9a8'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#8a7350'; g.lineWidth = 5; g.strokeRect(3, 3, 58, 58); g.beginPath(); g.moveTo(5, 5); g.lineTo(59, 59); g.moveTo(59, 5); g.lineTo(5, 59); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let y = 8; y < 64; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); } });
  const stripe = C(64, 8, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i & 1 ? '#ffffff' : '#6b6b6b'; g.fillRect(i * 8, 0, 8, 8); } });
  const fence = C(64, 64, g => { g.strokeStyle = 'rgba(210,220,232,.8)'; g.lineWidth = 1.5; for (let i = -64; i < 128; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } g.lineWidth = 4; g.strokeStyle = 'rgba(220,228,238,.95)'; g.beginPath(); g.moveTo(0, 2); g.lineTo(64, 2); g.stroke(); });
  const radial = (a0, soft = 1) => C(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(255,255,255,${a0})`); gr.addColorStop(.5 * soft, `rgba(255,255,255,${a0 * .45})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const blob = C(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.6, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const beam = C(4, 128, g => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.8)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); });
  const cone = C(8, 128, g => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.85, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 128); });
  const flash = C(128, 128, g => { g.translate(64, 64); for (let i = 0; i < 7; i++) { g.rotate(Math.PI * 2 / 7); const gr = g.createLinearGradient(0, 0, 0, -60); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-7, 0); g.lineTo(0, -60 + i % 2 * 18); g.lineTo(7, 0); g.fill(); } const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gr; g.fillRect(-30, -30, 60, 60); });
  this.tex = { rib: this.ctex(rib, true), crate: this.ctex(crate, false), stripe: this.ctex(stripe, true), fence: this.ctex(fence, true), fan: this.ctex(radial(.85, 1.4), false), blob: this.ctex(blob, false), beam: this.ctex(beam, false), cone: this.ctex(cone, false), flash: this.ctex(flash, false) };
  const S = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
  this.mats = {
    fac: [0, 1, 2, 3].map(k => this.facadeMat(k)),
    plain: S({ vertexColors: true }), rib: S({ vertexColors: true, map: this.tex.rib, roughness: .6, metalness: .3 }), crate: S({ vertexColors: true, map: this.tex.crate }), stripe: S({ vertexColors: true, map: this.tex.stripe }),
    fence: S({ map: this.tex.fence, transparent: true, alphaTest: .25, side: THREE.DoubleSide, depthWrite: false, metalness: .5 }),
    neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
    blob: new THREE.MeshBasicMaterial({ map: this.tex.blob, transparent: true, depthWrite: false }),
    glass: S({ color: '#0e141c', roughness: .08, metalness: .7 }), tyre: S({ color: '#141416', roughness: .9 }), chrome: S({ color: '#c9cfd8', roughness: .2, metalness: .9 }),
    head: new THREE.MeshBasicMaterial({ color: '#fff4d2' }), tailOff: new THREE.MeshBasicMaterial({ color: '#7a1414' }), tailOn: new THREE.MeshBasicMaterial({ color: '#ff3030' }),
    red: new THREE.MeshBasicMaterial({ color: '#ff3030' }), blue: new THREE.MeshBasicMaterial({ color: '#3a6bff' }), dim: new THREE.MeshBasicMaterial({ color: '#2a2a3a' }),
    gold: new THREE.MeshBasicMaterial({ color: '#ffd36a' }), coin: S({ color: '#e5b84a', emissive: '#5a4210', metalness: .8, roughness: .3 }), ammo: S({ color: '#3d5a3a', emissive: '#1a2a18' }),
    ring: new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }),
    beam: new THREE.MeshBasicMaterial({ map: this.tex.beam, color: '#ffb347', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    tracer: new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    metal: S({ color: '#2a2d33', metalness: .7, roughness: .35 }), dark: S({ color: '#16181D' })
  };
  const fan = (col, op) => new THREE.MeshBasicMaterial({ map: this.tex.fan, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  const vol = (col, op) => new THREE.MeshBasicMaterial({ map: this.tex.cone, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  Object.assign(this.mats, { fanG: fan('#fff1cf', .4), fanS: fan('#ffd27a', .5), fanA: fan('#ff6a5a', .55), fanCar: fan('#fff0cc', .32), volG: vol('#fff1cf', .07), volS: vol('#ffd27a', .09), volA: vol('#ff6a5a', .11) });
  const fg = new THREE.CircleGeometry(1, 28, -GD.FOV, GD.FOV * 2); fg.rotateX(-Math.PI / 2);
  const fc = new THREE.CircleGeometry(1, 20, -.38, .76); fc.rotateX(-Math.PI / 2);
  const blobG = new THREE.PlaneGeometry(1, 1); blobG.rotateX(-Math.PI / 2);
  const ring = new THREE.RingGeometry(.86, 1, 48); ring.rotateX(-Math.PI / 2);
  // a torch beam: a cone lying along +x with its tip at the torch
  const volG = new THREE.ConeGeometry(1, 1, 18, 1, true); volG.translate(0, -.5, 0); volG.rotateZ(Math.PI / 2);
  this.geo = { fan: fg, fanCar: fc, blob: blobG, ring, vol: volG, beam: new THREE.CylinderGeometry(5, 5, 220, 12, 1, true).translate(0, 110, 0), oct: new THREE.OctahedronGeometry(3), coin: new THREE.CylinderGeometry(1.6, 1.6, .5, 14), ammo: new THREE.BoxGeometry(3, 2, 2) };
  for (const m of [...Object.values(this.mats).filter(m => !Array.isArray(m)), ...this.mats.fac]) m.userData.keep = true;
  for (const k of ['plain', 'rib', 'crate', 'stripe', 'metal', 'dark', 'tyre']) this.grit(this.mats[k]);
  for (const g of Object.values(this.geo)) g.userData.keep = true;
  // the halos write their colour as it should look on screen; drawn into the post pass's linear target (uLin 1) they
  // convert it first, so the final sRGB step doesn't lift their faint edges into wide discs
  this.glowLin = this.glowLin || { value: 0 };
  this.glowMat = (additive = true, soft = true) => new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 400 }, uA: { value: 1 }, uLin: this.glowLin }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uScale; uniform float uA;\nvoid main(){ vC=color; vA=alpha*uA; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=clamp(size*uScale/-mv.z,1.0,256.0); gl_Position=projectionMatrix*mv;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: (soft ? '#define SOFT\n' : '') + (additive ? '#define ADD\n' : '') + '#include <logdepthbuf_pars_fragment>\nvarying vec3 vC; varying float vA; uniform float uLin;\nvoid main(){\n#include <logdepthbuf_fragment>\n vec2 p=gl_PointCoord-0.5; float d=length(p)*2.0;\n#ifdef SOFT\n float a=pow(max(0.0,1.0-d),1.7);\n#else\n float a=smoothstep(1.0,0.7,d);\n#endif\n if(a<0.01) discard; gl_FragColor=vec4(vC,a*vA);\n#ifdef ADD\n if (uLin > 0.5) gl_FragColor = vec4(pow(vC * a * vA, vec3(2.2)), 1.0);\n#endif\n }'
  });
};
/* ---------- realism: grit on shared materials ----------
   One tiling value-noise texture, drawn once, read in world space (two octaves, projected on the surface's main axis),
   varies roughness and colour a little so flat surfaces stop reading as plastic, and darkens the bottom of walls, props
   and people where they meet the floor, a cheap contact shadow. Two texture reads per pixel, no new lights.
   Classes: 'obj' (props, walls, cars, people) and 'ground' (the painted ground chunks). The uniforms are shared per
   class, so every material of a class shares one program. */
R3.gritTex = function () {
  if (this._gt) return this._gt;
  const N = 128, C = 16, rnd = [];
  for (let i = 0; i < C * C; i++) { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; rnd.push(v - Math.floor(v)); }
  const at = (x, y) => rnd[((y % C + C) % C) * C + ((x % C + C) % C)], sm = t => t * t * (3 - 2 * t);
  const cv = this.canvas(N, N, (g, w, h) => {
    const im = g.createImageData(w, h), k = C / N;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x * k, fy = y * k, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
      const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * tx, b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * tx, v = Math.round((a + (b - a) * ty) * 255), o = (y * w + x) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
  const t = this._gt = this.ctex(cv, true, false); t.userData.keep = true; return t;
};
// per class: noise scale (1 / the size of one tile of noise), roughness swing, colour swing, contact darkening, its height
// [noise scale, roughness swing, colour swing, darkening at the floor, how high that darkening reaches], in Paid in Full's units
// room: interiors with pale painted walls (the sequel's rooms), finer and much gentler, so a cream wall doesn't look stained
const GRIT = { obj: [1 / 90, .3, .26, .3, 3.4], ground: [1 / 150, .36, .2, 0, 0], room: [1 / 20, .22, .055, .2, 3.2] };
// Paid in Full draws in units of 8 to the metre and the sequel's own scenes in metres; the people and props they share use
// the same materials, so whichever is drawing sets the noise's scale and the contact shadow's height for that frame.
R3.gritUnits = function (metres) {
  if (!this._gu || this._gm === metres) return; this._gm = metres; const k = metres ? M8 : 1;
  for (const [cls, U] of Object.entries(this._gu)) { const G0 = GRIT[cls]; U.gK.value.x = G0[0] * k; U.gY.value = G0[4] / k; }
};
R3.grit = function (m, cls = 'obj') {
  if (!m || !m.isMeshStandardMaterial || m.userData.grit || m.transparent) return m;
  // a material that already has a shader hook (the sequel's room, lit the site's old way) keeps it: the grit runs after it
  const base = this.T3.Material.prototype.onBeforeCompile, prev = m.onBeforeCompile !== base ? m.onBeforeCompile : null, prevKey = prev && m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
  const G0 = GRIT[cls]; if (!G0) return m;
  this._gu = this._gu || {};
  const U = this._gu[cls] || (this._gu[cls] = { gT: { value: this.gritTex() }, gK: { value: new this.T3.Vector4(G0[0], G0[1], G0[2], G0[3]) }, gY: { value: G0[4] } });
  m.userData.grit = cls;
  m.onBeforeCompile = (sh, rr) => {
    if (prev) prev(sh, rr);
    if (!this.hiFx()) return;   // Low and Medium keep the plain shader, as fast as before
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW; varying vec3 vGN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 gW4 = vec4(transformed, 1.0); vec3 gN3 = objectNormal;
  #ifdef USE_INSTANCING
  gW4 = instanceMatrix * gW4; gN3 = mat3(instanceMatrix) * gN3;
  #endif
  vGW = (modelMatrix * gW4).xyz; vGN = normalize(mat3(modelMatrix) * gN3);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gT; uniform vec4 gK; uniform float gY; varying vec3 vGW; varying vec3 vGN;')
      .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 gA = abs(vGN); float gUp = step(max(gA.x, gA.z), gA.y);
  vec2 gUV = gUp > 0.5 ? vGW.xz : (gA.x > gA.z ? vGW.zy : vGW.xy);
  float gn = texture2D(gT, gUV * gK.x).r * 0.62 + texture2D(gT, gUV * gK.x * 4.7 + 0.37).r * 0.38;
  diffuseColor.rgb *= 1.0 + (gn - 0.5) * gK.z;
  diffuseColor.rgb *= mix(1.0 - gK.w, 1.0, max(gUp, smoothstep(0.0, gY, vGW.y)));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor + (gn - 0.5) * gK.y, 0.05, 1.0);');
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() + '-' : '') + 'grit-' + cls + (this.hiFx() ? 1 : 0); m.needsUpdate = true;
  return m;
};
R3.points = function (list, additive = true, soft = true) {
  const THREE = this.T3, n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  list.forEach((p, i) => { pos.set([p[0], p[1], p[2]], i * 3); const c = hexRGB(p[3]); col.set([c[0] / 255, c[1] / 255, c[2] / 255], i * 3); size[i] = p[4]; alpha[i] = p[5] ?? 1; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const m = new THREE.Points(g, this.glowMat(additive, soft)); m.frustumCulled = false; return m;
};

/* ---------- static world: one merged mesh, one draw group per material ---------- */
const GRP = { fac0: 0, plain: 4, rib: 5, crate: 6, stripe: 7 };
function MeshBuilder() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.bc = []; this.idx = [[], [], [], [], [], [], [], []]; this.v = 0; this.cur = [0, 0]; }
MeshBuilder.prototype.quad = function (a, b, c, d, n, uvs, col, grp) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  let vs = [a, b, c, d], us = uvs;
  if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { vs = [a, d, c, b]; us = [uvs[0], uvs[3], uvs[2], uvs[1]]; }
  for (let i = 0; i < 4; i++) { this.pos.push(vs[i][0], vs[i][1], vs[i][2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(us[i][0], us[i][1]); this.col.push(col.r, col.g, col.b); this.bc.push(this.cur[0], this.cur[1]); }
  const v = this.v; this.idx[grp].push(v, v + 1, v + 2, v, v + 2, v + 3); this.v += 4;
};
MeshBuilder.prototype.tri = function (a, b, c, col, grp) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
  for (const p of [a, b, c]) { this.pos.push(...p); this.nor.push(...n); this.uv.push(0, 0); this.col.push(col.r, col.g, col.b); this.bc.push(this.cur[0], this.cur[1]); }
  this.idx[grp].push(this.v, this.v + 1, this.v + 2); this.v += 3;
};
MeshBuilder.prototype.box = function (x0, y0, z0, x1, y1, z1, cw, cr, grp, mode = 'none', roofGrp = GRP.plain, sides = 'all') {
  const uvw = (a0, a1, h0, h1) => mode === 'rib' ? [[a0 / 48, h0 / 48], [a1 / 48, h0 / 48], [a1 / 48, h1 / 48], [a0 / 48, h1 / 48]] : mode === 'stripe' ? [[a0 / 40, 0], [a1 / 40, 0], [a1 / 40, 1], [a0 / 40, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
  if (sides !== 'top') {
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], uvw(x0, x1, y0, y1), cw, grp);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uvw(x0, x1, y0, y1), cw, grp);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uvw(z0, z1, y0, y1), cw, grp);
    this.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], uvw(z0, z1, y0, y1), cw, grp);
  }
  if (sides !== 'walls') { const ruv = mode === 'unit' ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[x0 / 40, z0 / 40], [x1 / 40, z0 / 40], [x1 / 40, z1 / 40], [x0 / 40, z1 / 40]]; this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], ruv, cr, roofGrp); }
};
MeshBuilder.prototype.pyramid = function (cx, cz, hw, hd, y0, y1, col, grp) { const p = [[cx - hw, y0, cz - hd], [cx + hw, y0, cz - hd], [cx + hw, y0, cz + hd], [cx - hw, y0, cz + hd]], top = [cx, y1, cz]; for (let i = 0; i < 4; i++) this.tri(p[i], top, p[(i + 1) % 4], col, grp); };
MeshBuilder.prototype.build = function (T3, mats) {
  if (!this.v) return null;
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.nor, 3));
  g.setAttribute('uv', new T3.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(this.col, 3)); g.setAttribute('aBC', new T3.Float32BufferAttribute(this.bc, 2));
  const all = []; let start = 0;
  this.idx.forEach((ix, i) => { if (!ix.length) return; for (const k of ix) all.push(k); g.addGroup(start, ix.length, i); start += ix.length; });
  g.setIndex(all); g.computeBoundingSphere();
  const m = new T3.Mesh(g, mats); m.castShadow = true; m.receiveShadow = true; m.userData.sharedMat = true; return m;
};

R3.dispose = function (root) {
  root.traverse(o => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    if (o.material && !o.userData.sharedMat) [].concat(o.material).forEach(m => { if (!m || m.userData.keep) return; if (m.map && m.map.userData.own) m.map.dispose(); m.dispose(); });
  });
};
R3.build = function (L) {
  const THREE = this.T3;
  if (this.scene) { this.clearChunks(); this.dispose(this.scene); if (this.envRT) this.envRT.dispose(); }
  this.chunks.clear(); this.dyn.clear(); this.L = L; this.bldN = L.blds.length; this.dayPts = []; this.lmK = 2.2; this.nightK = 1;
  const pal = this.pal = PAL3[L.kind] || PAL3.city;
  const s = this.scene = new THREE.Scene();
  s.background = new THREE.Color(pal.fog); s.fog = new THREE.Fog(pal.fog, pal.far > 3000 ? 600 : 240, pal.far);
  // the site's sky dome: fog colour at the horizon to the top colour overhead, and stars
  const skyR = pal.far + 1200;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(skyR, 32, 16), new THREE.ShaderMaterial({ uniforms: { top: { value: new THREE.Color(pal.top) }, bot: { value: new THREE.Color(pal.fog) }, glow: { value: new THREE.Color(pal.glow || '#000000') }, under: this.skyUnder || (this.skyUnder = { value: 1 }) }, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform vec3 top; uniform vec3 bot; uniform vec3 glow; uniform float under; varying vec3 vD; void main(){\n#include <logdepthbuf_fragment>\n float h = clamp(vD.y, 0.0, 1.0); gl_FragColor = vec4(mix(bot, top, pow(h, 0.5)) + glow * pow(1.0 - h, 7.0) * mix(smoothstep(-0.06, 0.0, vD.y), 1.0, under), 1.0); }' }));
  sky.frustumCulled = false; sky.renderOrder = -10; s.add(sky); this.sky = sky; this.skyR = skyR;
  const st = []; for (let i = 0; i < 1100; i++) { const a = Math.random() * TAU, b = Math.acos(Math.random() * .95), r = skyR - 100; st.push(r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(st, 3));
  this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })); this.stars.frustumCulled = false; s.add(this.stars);
  // the moon, low in the sky where you'll see it, with a soft halo; drawn here, craters and all
  { const mc = this.canvas(256, 256, (c, w) => { const h = c.createRadialGradient(w / 2, w / 2, w * .16, w / 2, w / 2, w / 2); h.addColorStop(0, 'rgba(200,215,255,.35)'); h.addColorStop(.4, 'rgba(200,215,255,.08)'); h.addColorStop(1, 'rgba(200,215,255,0)'); c.fillStyle = h; c.fillRect(0, 0, w, w);
      const r = w * .16, g = c.createRadialGradient(w / 2 - r * .3, w / 2 - r * .3, r * .1, w / 2, w / 2, r); g.addColorStop(0, '#fbfaf2'); g.addColorStop(1, '#cfd3dc'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, w / 2, r, 0, TAU); c.fill();
      c.fillStyle = 'rgba(120,128,150,.28)'; for (const [a, b, q] of [[-.3, -.2, .28], [.25, .1, .2], [-.05, .35, .16], [.35, -.35, .12], [-.4, .25, .1]]) { c.beginPath(); c.arc(w / 2 + a * r, w / 2 + b * r, q * r, 0, TAU); c.fill(); } });
    const mt = this.ctex(mc, false), ms = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, fog: false, depthWrite: false, transparent: true }));
    const md = new THREE.Vector3(-.55, .36, -.75).normalize().multiplyScalar(skyR - 160); ms.position.copy(md); ms.scale.setScalar(skyR * .12); ms.renderOrder = -9; this.stars.add(ms); this.moonDisc = ms; ms.visible = !(L.kind === 'memory'); }
  // reflections for glass, paint and metal come from the sky
  try { const pm = new THREE.PMREMGenerator(this.rnd), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), sky.material)); this.envRT = pm.fromScene(es, 0, .1, 300); s.environment = this.envRT.texture; s.environmentIntensity = .6; pm.dispose(); } catch (e) { /* no reflections */ }
  this.hemi = new THREE.HemisphereLight(pal.hs, pal.hg, pal.hi || .9); s.add(this.hemi);
  const moon = this.moon = new THREE.DirectionalLight(pal.moon, .75);
  moon.shadow.mapSize.set(2048, 2048); const sc = moon.shadow.camera; sc.left = -500; sc.right = 500; sc.top = 500; sc.bottom = -500; sc.near = 10; sc.far = 3000; moon.shadow.bias = -.001; moon.shadow.normalBias = .4;
  s.add(moon); s.add(moon.target);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: this.outCol(L), roughness: 1 }));
  base.position.set(L.w * T / 2, -6, L.h * T / 2); base.receiveShadow = true; s.add(base);
  // past the detailed ground, a low-resolution painting of the whole map, so distant ground matches when it loads
  try {
    const px = Math.min(8, Math.floor(2048 / Math.max(L.w, L.h))), fc = this.canvas(L.w * px, L.h * px, g => { g.scale(px / T, px / T); for (let ty = 0; ty < L.h; ty++) for (let tx = 0; tx < L.w; tx++) paintTile(g, L, tx, ty, tx * T, ty * T, L.get(tx, ty)); for (let ty = 0; ty < L.h; ty++) for (let tx = 0; tx < L.w; tx++) if (L.get(tx, ty) === TL.WATER) g.clearRect(tx * T, ty * T, T, T); });
    const ft = this.ctex(fc, false), fg = new THREE.Mesh(new THREE.PlaneGeometry(L.w * T, L.h * T).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ft, color: '#8a8a8a', roughness: 1, alphaTest: .5 }));
    fg.position.set(L.w * T / 2, -.9, L.h * T / 2); fg.receiveShadow = true; s.add(fg); this.farGround = fg;
  } catch (e) { /* the flat base is enough */ }
  this.buildWater(L);
  this.chunkGroup = new THREE.Group(); s.add(this.chunkGroup);
  this.staticGroup = new THREE.Group(); s.add(this.staticGroup);
  this.buildStatic(L); this.buildDecor(L);
  for (const m of this.mats.fac) m.emissiveIntensity = .95; this.rnd.toneMappingExposure = 1.2;
  this.sky.visible = this.stars.visible = !L.ceil; this.moon.intensity = L.ceil ? (L.kind === 'shop' ? .5 : .12) : .75; if (L.ceil) this.buildCeiling(L);
  this.dynGroup = new THREE.Group(); s.add(this.dynGroup);
  this.carSpot = new THREE.SpotLight('#fff0cc', 900, 640, .5, .6, 1.2); s.add(this.carSpot); s.add(this.carSpot.target);
  // a level can hang one hard light: a narrow cone from the ceiling, for a room that should be mostly shadow
  if (L.hard) { const h = L.hard, sp = new THREE.SpotLight(h.col, h.i || 1400, 240, .62, .35, 1.25); sp.position.set(h.x, (L.ceil || 36) - 3, h.y); sp.target.position.set(h.tx, 0, h.ty); sp.castShadow = this.quality().lvl > 1; s.add(sp); s.add(sp.target); }
  this.flashL = new THREE.PointLight('#ffb35c', 0, 260, 1.2); s.add(this.flashL);
  this.pool = null; this.makePool(); this.buildFx();
  this.applied = null; this.applyQuality(true);
};
// a few real lights follow the street lamps nearest the camera, so walls and people near you are lit by them
R3.makePool = function () {
  if (this.pool) for (const l of this.pool) this.scene.remove(l);
  const n = [0, 4, 6][this.quality().lvl]; this.pool = [];
  for (let i = 0; i < n; i++) { const l = new this.T3.PointLight('#ffb35c', 0, 300, 1.1); l.position.set(0, -999, 0); this.scene.add(l); this.pool.push(l); }
  this.lightT = 0;
};
// the real lights move between lamps by fading out and back in, so the floor's lighting never pops as you walk
R3.poolStep = function (dt) {
  if (!this.pool.length) return;
  const full = l => l.a * (l.r > 250 ? 60 : 26) * (this.nightK ?? 1), k = 1 - Math.exp(-dt * 4);
  if ((this.lightT -= dt) <= 0) {
    this.lightT = .3;
    const cx = this.cam.position.x, cz = this.cam.position.z, best = [];
    this.L.near(this.L.lgrid, cx, cz, l => { if (l.r < 100) return; best.push([dist(cx, cz, l.x, l.y), l]); });
    best.sort((a, b) => a[0] - b[0]); this.want = new Set(best.slice(0, this.pool.length).map(b => b[1]));
  }
  const want = this.want || new Set(), held = new Set(this.pool.map(pl => pl.userData.l).filter(Boolean));
  for (const pl of this.pool) {
    const l = pl.userData.l;
    if (l && want.has(l)) { pl.intensity += (full(l) - pl.intensity) * k; continue; }
    pl.intensity += (0 - pl.intensity) * k * 1.5;
    if (pl.intensity < .4) {
      const nl = [...want].find(w => !held.has(w));
      if (nl) { held.add(nl); pl.userData.l = nl; pl.position.set(nl.x, nl.r > 250 ? 110 : 30, nl.y); pl.color.set(nl.col); pl.distance = nl.r * 1.6; pl.intensity = 0; }
      else { pl.userData.l = null; pl.intensity = 0; }
    }
  }
};
/* water: a real surface a little below the ground, stone quay walls, railings on bridges, and seas and creeks that carry on past the map's edge */
R3.buildWater = function (L) {
  const THREE = this.T3, W = TL.WATER, wy = -2.2, far = 300, rects = [];
  let any = false; for (let i = 0; i < L.t.length; i++) if (L.t[i] === W) { any = true; break; }
  if (!any) return;
  for (let y = 0; y < L.h; y++) {
    let x = 0;
    while (x < L.w) {
      if (L.t[y * L.w + x] !== W) { x++; continue; }
      let e = x; while (e + 1 < L.w && L.t[y * L.w + e + 1] === W) e++;
      const r = { x0: x === 0 ? -far : x, x1: e === L.w - 1 ? L.w + far : e + 1, y0: y === 0 ? -far : y, y1: y === L.h - 1 ? L.h + far : y + 1 };
      const prev = rects.find(q => q.x0 === r.x0 && q.x1 === r.x1 && q.y1 === y && y !== L.h - 1); if (prev) prev.y1 = r.y1; else rects.push(r);
      x = e + 1;
    }
  }
  const pos = [], nor = [], idx = [];
  const quad = (a, b, c, d, n) => { const o = pos.length / 3; pos.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) nor.push(...n); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const r of rects) quad([r.x0 * T, wy, r.y0 * T], [r.x0 * T, wy, r.y1 * T], [r.x1 * T, wy, r.y1 * T], [r.x1 * T, wy, r.y0 * T], [0, 1, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const wm = new THREE.MeshStandardMaterial({ color: '#2a6a88', roughness: .22, metalness: .05, emissive: '#0c2c3c', emissiveIntensity: .9, envMapIntensity: 1.6 });
  // a slow ripple in the normals, so the water catches light as you move
  wm.onBeforeCompile = sh => { sh.uniforms.uT = this.waterT = { value: 0 }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vWP;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 p = vWP.xz * 0.045; float a = sin(p.x * 1.7 + uT * 0.9) + sin(p.y * 2.3 - uT * 0.7) + sin((p.x + p.y) * 3.1 + uT * 1.3); float b = cos(p.x * 2.1 - uT * 0.8) + cos(p.y * 1.6 + uT * 1.1); normal = normalize(normal + (viewMatrix * vec4(a * 0.05, 0.0, b * 0.05, 0.0)).xyz); }'); };
  const water = new THREE.Mesh(g, wm); water.receiveShadow = true; this.scene.add(water); this.water = water;
  // quay walls where land meets water, and railings where a road crosses it
  const qp = [], qn = [], qi = [], rails = [], solidEdge = t => t !== W;
  const wall = (x0, z0, x1, z1, nx, nz) => { const o = qp.length / 3; qp.push(x0, wy - 4, z0, x1, wy - 4, z1, x1, 0, z1, x0, 0, z0); for (let i = 0; i < 4; i++) qn.push(nx, 0, nz); qi.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); };
  for (let y = -1; y <= L.h; y++) for (let x = -1; x <= L.w; x++) {
    const t = L.get(x, y); if (t !== W) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx2 = x + dx, ny2 = y + dy; if (!L.inb(nx2, ny2) && !L.inb(x, y)) continue;
      const n = L.get(nx2, ny2); if (!solidEdge(n)) continue;
      const ex = dx > 0 ? x + 1 : dx < 0 ? x : null, ey = dy > 0 ? y + 1 : dy < 0 ? y : null;
      if (ex !== null) wall(ex * T, y * T, ex * T, (y + 1) * T, -dx, 0); else wall(x * T, ey * T, (x + 1) * T, ey * T, 0, -dy);
      if (n === TL.ROAD || n === TL.WALK) rails.push(ex !== null ? [ex * T + dx * 1.2, (y + .5) * T, 0] : [(x + .5) * T, ey * T + dy * 1.2, 1]);
    }
  }
  if (qp.length) { const qg = new THREE.BufferGeometry(); qg.setAttribute('position', new THREE.Float32BufferAttribute(qp, 3)); qg.setAttribute('normal', new THREE.Float32BufferAttribute(qn, 3)); qg.setIndex(qi); const q = new THREE.Mesh(qg, new THREE.MeshStandardMaterial({ color: '#6b665c', roughness: .9 })); q.receiveShadow = true; this.scene.add(q); }
  if (rails.length) {
    const rg = new THREE.BoxGeometry(T, 1, .8).translate(0, 7, 0), pg2 = new THREE.BoxGeometry(.9, 7, .9).translate(0, 3.5, 0), rm = new THREE.MeshStandardMaterial({ color: '#c9ccd2', metalness: .6, roughness: .35 });
    const im = new THREE.InstancedMesh(rg, rm, rails.length), ip = new THREE.InstancedMesh(pg2, rm, rails.length), m4 = new THREE.Matrix4();
    rails.forEach(([x, z, v], i) => { m4.makeRotationY(v ? 0 : Math.PI / 2); m4.setPosition(x, 0, z); im.setMatrixAt(i, m4); m4.makeTranslation(x, 0, z); ip.setMatrixAt(i, m4); });
    im.castShadow = ip.castShadow = true; this.scene.add(im); this.scene.add(ip);
  }
};
// indoor levels get a ceiling with light fittings, and no sky
R3.buildCeiling = function (L) {
  const THREE = this.T3, y = L.ceil - .4;
  const c = new THREE.Mesh(new THREE.PlaneGeometry(L.w * T, L.h * T).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6a645c', roughness: .95 }));
  c.position.set(L.w * T / 2, y, L.h * T / 2); c.receiveShadow = true; this.scene.add(c);
  const fit = L.lights.filter(l => l.r <= 200 && !L.solidAt(l.x, l.y));
  if (fit.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(10, .6, 3), new THREE.MeshBasicMaterial({ color: '#fff4dc' }), fit.length), m4 = new THREE.Matrix4();
    fit.forEach((l, i) => { m4.makeTranslation(l.x, y - .4, l.y); im.setMatrixAt(i, m4); }); this.scene.add(im);
  }
  this.scene.background = new THREE.Color('#0c0b0d');
};
R3.outCol = function (L) {
  const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d');
  paintTile(g, L, -50, -50, 0, 0, L.outT); const d = g.getImageData(0, 0, 1, 1).data;
  const col = new this.T3.Color(); col.setRGB(d[0] / 255 * .7, d[1] / 255 * .7, d[2] / 255 * .7, this.T3.SRGBColorSpace); return col;
};
R3.facKind = function (b) {
  if (Math.min(b.w, b.h) <= T || b.z < 34) return GRP.plain;
  if (b.roof === 'glass' || b.roof === 'spire' || b.roof === 'terminal') return 0;
  if (b.roof === 'souk') return hash(b.id, 4) < .5 ? 3 : 2;
  if (this.L.kind === 'city') { if (b.x > 56 * T && b.y < 44 * T) return 3; return hash(b.id, 6) < .55 ? 1 : 2; }
  return 1;
};
R3.buildStatic = function (L) {
  const THREE = this.T3, mb = new MeshBuilder(), neon = new MeshBuilder(), fence = new MeshBuilder(), roof = new MeshBuilder();
  const C = c => new THREE.Color(c), halos = [], beacons = []; this.domes = [];
  for (const b of L.blds) {
    const x0 = b.x, z0 = b.y, x1 = b.x + b.w, z1 = b.y + b.h, h = b.z, cw = C(b.col), cr = C(b.cR);
    // whole numbers: the shader rounds this to pick each building's window layout, and a centre on .5 flickered between two layouts pixel by pixel (streaks and static on facades)
    mb.cur = [Math.round((x0 + x1) / 2 / M8), Math.round((z0 + z1) / 2 / M8)];
    switch (b.roof) {
      case 'rail': {
        const t = 1.2, vert = b.vert != null ? b.vert : b.h > b.w, hh = b.gate ? 18 : Math.min(h, 9);
        if (vert) { const cx = (x0 + x1) / 2; mb.box(cx - t, hh - 1.4, z0, cx + t, hh, z1, cw, cw, GRP.plain); for (let z = z0 + 6; z < z1; z += 14) mb.box(cx - .6, 0, z - .6, cx + .6, hh, z + .6, cw, cw, GRP.plain); }
        else { const cz = (z0 + z1) / 2; mb.box(x0, hh - 1.4, cz - t, x1, hh, cz + t, cw, cw, GRP.plain); for (let x = x0 + 6; x < x1; x += 14) mb.box(x - .6, 0, cz - .6, x + .6, hh, cz + .6, cw, cw, GRP.plain); }
        break;
      }
      case 'fence': {
        const vert = b.vert != null ? b.vert : b.h > b.w, white = C('#ffffff'), hh = 20, post = C('#7d8590');
        if (vert) { const cx = (x0 + x1) / 2; fence.quad([cx, 0, z0], [cx, 0, z1], [cx, hh, z1], [cx, hh, z0], [1, 0, 0], [[z0 / 24, 0], [z1 / 24, 0], [z1 / 24, hh / 24], [z0 / 24, hh / 24]], white, 0); for (let z = z0; z <= z1; z += 24) mb.box(cx - .6, 0, z - .6, cx + .6, hh + 1, z + .6, post, post, GRP.plain); }
        else { const cz = (z0 + z1) / 2; fence.quad([x0, 0, cz], [x1, 0, cz], [x1, hh, cz], [x0, hh, cz], [0, 0, 1], [[x0 / 24, 0], [x1 / 24, 0], [x1 / 24, hh / 24], [x0 / 24, hh / 24]], white, 0); for (let x = x0; x <= x1; x += 24) mb.box(x - .6, 0, cz - .6, x + .6, hh + 1, cz + .6, post, post, GRP.plain); }
        break;
      }
      case 'ridge': { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = b.w * .75, hd = b.h * .75; mb.box(x0, 0, z0, x1, h * .25, z1, cw, cw, GRP.plain); mb.pyramid(cx, cz, hw, hd, h * .25, h, cw, GRP.plain); mb.pyramid(cx + b.w * .3, cz - b.h * .2, hw * .6, hd * .6, 0, h * .7, C(shade(b.col, .85)), GRP.plain); break; }
      case 'tent': mb.pyramid((x0 + x1) / 2, (z0 + z1) / 2, b.w / 2, b.h / 2, 0, h * .6, cw, GRP.plain); break;
      case 'container': { const ch = h > 60 ? 41.6 : 20.8; mb.box(x0 + 1, 0, z0 + 1, x1 - 1, ch, z1 - 1, cw, cr, GRP.rib, 'rib', GRP.rib); if (h > 60) { const m = C('#000000'); mb.box(x0 + .8, ch / 2 - .4, z0 + .8, x1 - .8, ch / 2 + .4, z1 - .8, m, m, GRP.plain, 'none', GRP.plain, 'walls'); } break; }
      case 'crate': mb.box(x0 + 8, 0, z0 + 8, x1 - 8, Math.min(h, 10), z1 - 8, C('#b98b55'), C('#b98b55'), GRP.crate, 'unit', GRP.crate); break;
      case 'stall': { const col = C(b.col), wd = C('#5a4030'); mb.box(x0 + 6, 0, z0 + 6, x1 - 6, 7.5, z1 - 6, C('#7a5a3a'), C('#9a7a50'), GRP.plain); for (const [px, pz] of [[x0 + 7, z0 + 7], [x1 - 7, z0 + 7], [x0 + 7, z1 - 7], [x1 - 7, z1 - 7]]) mb.box(px - .4, 0, pz - .4, px + .4, 17, pz + .4, wd, wd, GRP.plain); mb.box(x0 + 2, 17, z0 + 2, x1 - 2, 18, z1 - 2, col, col, GRP.stripe, 'stripe', GRP.stripe); break; }
      case 'bed': mb.box(x0 + 6, 0, z0 + 4, x1 - 6, 4.5, z1 - 4, C('#e9e4da'), C('#f3efe7'), GRP.plain); mb.box(x0 + 7, 4.5, z0 + 6, x0 + 16, 6, z1 - 6, C('#c9d6e6'), C('#c9d6e6'), GRP.plain); break;
      case 'desk': { const lg = C('#4a3020'); mb.box(x0 + 4, 5.6, z0 + 10, x1 - 4, 6.2, z1 - 10, C('#5a3b26'), C('#6e4a2f'), GRP.plain); for (const [px, pz] of [[x0 + 5, z0 + 11], [x1 - 5, z0 + 11], [x0 + 5, z1 - 11], [x1 - 5, z1 - 11]]) mb.box(px - .5, 0, pz - .5, px + .5, 5.6, pz + .5, lg, lg, GRP.plain); break; }
      case 'sofa': mb.box(x0 + 6, 0, z0 + 8, x1 - 6, 3.4, z1 - 8, cw, C(shade(b.col, 1.15)), GRP.plain); mb.box(x0 + 6, 3.4, z0 + 8, x1 - 6, 6.5, z0 + 11, cw, cw, GRP.plain); break;
      case 'cabin': mb.box(x0, 0, z0, x1, Math.min(h, 24), z1, cw, C('#d9d6ce'), GRP.plain); break;
      // an indoor wall at its full height, with no parapet or roof units (where two met, their parapets shared a plane)
      case 'owall': mb.box(x0, 0, z0, x1, h, z1, cw, cr, GRP.plain); break;
      // the port office's furniture: a square pillar to the wall tops with a base and a cap, steel shelving with box
      // files, a counter with a lighter top, and a water cooler. Each stands on the floor and stays inside its tile
      case 'pillar': { const top = h, sh = C(shade(b.col, .82)); mb.box(x0 + 7, 0, z0 + 7, x1 - 7, 1.6, z1 - 7, sh, sh, GRP.plain); mb.box(x0 + 9, 1.6, z0 + 9, x1 - 9, top - 2, z1 - 9, cw, cw, GRP.plain); mb.box(x0 + 7.5, top - 2, z0 + 7.5, x1 - 7.5, top, z1 - 7.5, sh, sh, GRP.plain); break; }
      case 'shelf': {
        const st = C('#5d6168'), top = Math.min(h, 20), vert = b.h > b.w, files = ['#b23a2e', '#2e6fb2', '#d1a12b', '#3a8a5a', '#e9e4da'];
        const ax0 = vert ? x0 + 12 : x0 + 3, ax1 = vert ? x1 - 12 : x1 - 3, az0 = vert ? z0 + 3 : z0 + 12, az1 = vert ? z1 - 3 : z1 - 12;
        for (const [px, pz] of [[ax0, az0], [ax1 - 1, az0], [ax0, az1 - 1], [ax1 - 1, az1 - 1]]) mb.box(px, 0, pz, px + 1, top, pz + 1, st, st, GRP.plain);
        for (let k = 0; k < 4; k++) { const y = 1 + k * (top - 2) / 3; mb.box(ax0 + .3, y, az0 + .3, ax1 - .3, y + .6, az1 - .3, st, st, GRP.plain);
          if (k < 3) { const len = vert ? az1 - az0 : ax1 - ax0; for (let u = 2, n = 0; u < len - 4; n++) { const wd = 2.2 + hash(b.id, k, n) * 2.4, fc = C(files[(hash(b.id, n, k + 7) * files.length) | 0]), fh = 3.2 + hash(b.id, n, k + 3) * 1.6; if (hash(b.id, n, k + 11) > .18) { if (vert) mb.box(ax0 + 1.5, y + .6, az0 + u, ax1 - 1.5, y + .6 + fh, az0 + u + wd, fc, fc, GRP.plain); else mb.box(ax0 + u, y + .6, az0 + 1.5, ax0 + u + wd, y + .6 + fh, az1 - 1.5, fc, fc, GRP.plain); } u += wd + .4; } } }
        break;
      }
      case 'counter': { const tp = C(shade(b.col, 1.35)); mb.box(x0 + 3, 0, z0 + 10, x1 - 3, 9, z1 - 10, cw, cw, GRP.plain); mb.box(x0 + 2, 9, z0 + 9, x1 - 2, 10, z1 - 9, tp, tp, GRP.plain); break; }
      case 'cooler': { const bl = C('#7fb6e0'); mb.box(x0 + 14, 0, z0 + 14, x1 - 14, 8, z1 - 14, cw, cw, GRP.plain); mb.box(x0 + 15.5, 8, z0 + 15.5, x1 - 15.5, 12.5, z1 - 15.5, bl, bl, GRP.plain); break; }
      case 'wall': mb.box(x0, 0, z0, x1, Math.min(h, this.L && this.L.ceil ? 999 : 26), z1, cw, cr, GRP.plain); if (this.L && this.L.ceil) this.skirting(mb, b, x0, z0, x1, z1, cw, C); break;
      case 'ware': mb.box(x0, 0, z0, x1, h, z1, cw, cr, GRP.rib, 'rib', GRP.plain); break;
      case 'dome': { mb.box(x0, 0, z0, x1, h, z1, cw, cr, GRP.plain); const r = Math.min(b.w, b.h) * .42; this.domes.push([(x0 + x1) / 2, h, (z0 + z1) / 2, r]); for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) mb.box(px - 3, h, pz - 3, px + 3, h + 10, pz + 3, cw, cw, GRP.plain); for (let i = 0; i < 4; i++) { const ax = lerp(x0 + 8, x1 - 8, (i + .5) / 4); halos.push([ax, h * .45, z1 + 1, '#ffd9a0', 10, .8]); halos.push([ax, h * .45, z0 - 1, '#ffd9a0', 10, .8]); } break; }
      case 'ctower': { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, g2 = C('#c9ccd3'); mb.box(cx - 14, 0, cz - 14, cx + 14, h - 40, cz + 14, g2, g2, GRP.plain); mb.box(cx - 34, h - 40, cz - 34, cx + 34, h - 4, cz + 34, C('#3a5a70'), C('#9aa3ad'), GRP.fac0); mb.box(cx - 30, h - 4, cz - 30, cx + 30, h, cz + 30, g2, g2, GRP.plain); beacons.push([cx, h + 6, cz, '#ff4040', 40]); halos.push([cx, h - 22, cz + 35, '#bfe8ff', 40, .6]); break; }
      case 'frame': { // a tower going up: finished floors at the bottom, then bare slabs, columns and a lift core
        const k = this.facKind(b), fin = Math.round(h * .26), conc = C('#a8a49a'), top = h * .86;
        mb.box(x0, 0, z0, x1, fin, z1, cw, cr, k, 'none', GRP.plain);
        for (let y = fin; y < top; y += 30) mb.box(x0 - 2, y, z0 - 2, x1 + 2, y + 3, z1 + 2, conc, conc, GRP.plain);
        const nx = Math.max(1, Math.round((x1 - x0) / 40)), nz = Math.max(1, Math.round((z1 - z0) / 40));
        for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if (i && j && i < nx && j < nz) continue; const cx = x0 + (x1 - x0) * i / nx, cz = z0 + (z1 - z0) * j / nz; mb.box(cx - 2.2, fin, cz - 2.2, cx + 2.2, i % 2 ? top : h, cz + 2.2, conc, conc, GRP.plain); }
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; mb.box(mx - 14, fin, mz - 14, mx + 14, h + 24, mz + 14, C('#8f8b82'), C('#8f8b82'), GRP.plain);
        beacons.push([mx, h + 26, mz, '#ff3b3b', 60]);
        break;
      }
      default: {
        const k = this.facKind(b);
        mb.box(x0, 0, z0, x1, h, z1, cw, cr, k, 'none', GRP.plain);
        mb.box(x0 - .5, h, z0 - .5, x1 + .5, h + 3, z0 + 1.5, cr, cr, GRP.plain); mb.box(x0 - .5, h, z1 - 1.5, x1 + .5, h + 3, z1 + .5, cr, cr, GRP.plain);
        mb.box(x0 - .5, h, z0 + 1.5, x0 + 1.5, h + 2.9, z1 - 1.5, cr, cr, GRP.plain); mb.box(x1 - 1.5, h, z0 + 1.5, x1 + .5, h + 2.9, z1 - 1.5, cr, cr, GRP.plain);
        if (b.roof === 'flat' || b.roof === 'souk') { const n = 1 + (hash(b.id, 1) * 3 | 0); for (let i = 0; i < n; i++) { const u = .2 + hash(b.id, i, 2) * .55, v = .2 + hash(b.id, i, 3) * .55, ax = x0 + u * b.w, az = z0 + v * b.h; if (hash(b.id, i, 4) < .5) mb.box(ax - 6, h, az - 5, ax + 6, h + 8, az + 5, C('#8b9097'), C('#9aa0a7'), GRP.plain); else { const tc = C('#d8d8d2'); mb.box(ax - 4, h, az - 4, ax + 4, h + 9, az + 4, tc, tc, GRP.plain); } } }
        // realism: a darker base course where the wall meets the ground, a drain pipe down one corner, and air-conditioning
        // units on the walls that face a street (only where a person can see them, and never below head height)
        if (h > 30 && !(this.L && this.L.ceil)) this.bldDetail(mb, b, x0, z0, x1, z1, h, cw, C);
        if (!(this.L && this.L.ceil) && (b.roof === 'glass' || b.roof === 'flat' || b.roof === 'souk') && b.w >= 60 && b.h >= 60) { roof.cur = mb.cur; this.roofTop(roof, b, x0, z0, x1, z1, h, cw, cr, C); }
        if (b.roof === 'spire') { mb.pyramid((x0 + x1) / 2, (z0 + z1) / 2, b.w * .32, b.h * .32, h, h + 260, C('#9fb3c9'), GRP.plain); beacons.push([(x0 + x1) / 2, h + 262, (z0 + z1) / 2, '#ff3b3b', 70]); }
        if (b.beacon) beacons.push([(x0 + x1) / 2, h + 4, (z0 + z1) / 2, '#ff4040', 40]);
      }
    }
    if (b.trim) {
      const tc = C(b.trim), t = .8, y = b.z + 3;
      neon.box(x0 - t, y - t, z0 - t, x1 + t, y + t, z0 + t, tc, tc, 0, 'none', 0); neon.box(x0 - t, y - t, z1 - t, x1 + t, y + t, z1 + t, tc, tc, 0, 'none', 0);
      neon.box(x0 - t, y - t, z0, x0 + t, y + t, z1, tc, tc, 0, 'none', 0); neon.box(x1 - t, y - t, z0, x1 + t, y + t, z1, tc, tc, 0, 'none', 0);
      for (let x = x0; x <= x1; x += 30) { halos.push([x, y, z0, b.trim, 22, .35]); halos.push([x, y, z1, b.trim, 22, .35]); }
    }
  }
  // kerbs along every pavement edge that meets a road, like the site's streets
  if (L.kind === 'city') {
    const kc = C('#5C5954'); mb.cur = [0, 0];
    for (let ty = 0; ty < L.h; ty++) for (let tx = 0; tx < L.w; tx++) {
      if (L.get(tx, ty) !== TL.WALK) continue; const x = tx * T, z = ty * T;
      if (L.get(tx, ty - 1) === TL.ROAD) mb.box(x, 0, z, x + T, 1.3, z + 2, kc, kc, GRP.plain);
      if (L.get(tx, ty + 1) === TL.ROAD) mb.box(x, 0, z + T - 2, x + T, 1.3, z + T, kc, kc, GRP.plain);
      if (L.get(tx - 1, ty) === TL.ROAD) mb.box(x, 0, z, x + 2, 1.3, z + T, kc, kc, GRP.plain);
      if (L.get(tx + 1, ty) === TL.ROAD) mb.box(x + T - 2, 0, z, x + T, 1.3, z + T, kc, kc, GRP.plain);
    }
  }
  const Ms = this.mats;
  const m1 = mb.build(THREE, [...Ms.fac, Ms.plain, Ms.rib, Ms.crate, Ms.stripe]); if (m1) this.staticGroup.add(m1);
  const m2 = neon.build(THREE, [Ms.neon]); if (m2) { m2.castShadow = false; this.staticGroup.add(m2); }
  // the rooftops' plant, rails, crowns and pads: one more mesh, shown on High only (R3.applyQuality), so phones draw what they did
  const m4 = roof.build(THREE, [...Ms.fac, Ms.plain, Ms.rib, Ms.crate, Ms.stripe]); this.roofMesh = m4; if (m4) { m4.visible = this.hiFx(); this.staticGroup.add(m4); }
  const m3 = fence.build(THREE, [Ms.fence]); if (m3) { m3.castShadow = false; this.staticGroup.add(m3); }
  for (const [x, y, z, r] of this.domes) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9c48a', metalness: .6, roughness: .35 })); d.position.set(x, y, z); d.castShadow = true; this.staticGroup.add(d); const f = new THREE.Mesh(new THREE.ConeGeometry(1.6, 14, 6), new THREE.MeshBasicMaterial({ color: '#ffe28a' })); f.position.set(x, y + r + 6, z); this.staticGroup.add(f); }
  if (halos.length) { const hp = this.points(halos); this.staticGroup.add(hp); this.dayPts.push(hp); }
  this.beacons = beacons.length ? this.points(beacons) : null; if (this.beacons) this.staticGroup.add(this.beacons);
};
// indoors: a darker skirting board where each wall meets the floor, on the sides that face the room
R3.skirting = function (mb, b, x0, z0, x1, z1, cw, C) {
  const L = this.L, sk = C(shade('#' + cw.getHexString(), .55)), d = .7, hh = 3;
  const open = (x, z) => { const t = L.get(Math.floor(x / T), Math.floor(z / T)); return t !== TL.BLD && t !== TL.VOID && t !== TL.CRATE; };
  if (open((x0 + x1) / 2, z0 - 4)) mb.box(x0, 0, z0 - d, x1, hh, z0, sk, sk, GRP.plain);
  if (open((x0 + x1) / 2, z1 + 4)) mb.box(x0, 0, z1, x1, hh, z1 + d, sk, sk, GRP.plain);
  if (open(x0 - 4, (z0 + z1) / 2)) mb.box(x0 - d, 0, z0, x0, hh, z1, sk, sk, GRP.plain);
  if (open(x1 + 4, (z0 + z1) / 2)) mb.box(x1, 0, z0, x1 + d, hh, z1, sk, sk, GRP.plain);
};
// what stands on a roof: a stair and lift hut on a mid-rise block; on a tower, a set-back plant room with louvres, a lift
// overrun, the window-cleaning rail round the edge, and on glass towers a crown of fins, or a helipad on the plant room.
// All of it sits inside the parapet and on the roof, one mesh with the rest, so it costs no extra draw calls
R3.roofTop = function (mb, b, x0, z0, x1, z1, h, cw, cr, C) {
  const grey = C('#8d9196'), dark = C('#4d5157'), lou = C('#63676d'), r = (i, j) => hash(b.id, i, j), W = x1 - x0, D = z1 - z0;
  if (h < 300) {   // a hut over the stairs in one corner, with its door
    const hx = r(31, 1) < .5 ? x0 + 6 : x1 - 26, hz = r(31, 2) < .5 ? z0 + 6 : z1 - 22;
    mb.box(hx, h, hz, hx + 20, h + 20, hz + 16, grey, C('#9a9ea3'), GRP.plain);
    mb.box(hx + 7, h, hz - .4, hx + 13, h + 16, hz, dark, dark, GRP.plain, 'none', GRP.plain, 'walls');
    return;
  }
  const ix = Math.max(12, W * .2), iz = Math.max(12, D * .2), px0 = x0 + ix, px1 = x1 - ix, pz0 = z0 + iz, pz1 = z1 - iz, ph = 30;
  mb.box(px0, h, pz0, px1, h + ph, pz1, grey, C('#7c8086'), GRP.plain);
  for (let x = px0 + 6; x < px1 - 8; x += 9) { mb.box(x, h + 8, pz0 - .6, x + 5, h + 24, pz0, lou, lou, GRP.plain, 'none', GRP.plain, 'walls'); mb.box(x, h + 8, pz1, x + 5, h + 24, pz1 + .6, lou, lou, GRP.plain, 'none', GRP.plain, 'walls'); }
  const ox = px0 + (px1 - px0) * (.25 + r(32, 1) * .3), oz = pz0 + (pz1 - pz0) * (.25 + r(32, 2) * .3);
  // the window-cleaning rail on posts, inside the parapet
  const rh = h + 9, e = 4;
  for (const [a0, a1, c0, c1] of [[x0 + e, x1 - e, z0 + e, z0 + e + 1.2], [x0 + e, x1 - e, z1 - e - 1.2, z1 - e], [x0 + e, x0 + e + 1.2, z0 + e + 1.2, z1 - e - 1.2], [x1 - e - 1.2, x1 - e, z0 + e + 1.2, z1 - e - 1.2]]) mb.box(a0, rh, c0, a1, rh + 1.2, c1, dark, dark, GRP.plain);
  for (const [qx, qz] of [[x0 + e, z0 + e], [x1 - e - 1.2, z0 + e], [x0 + e, z1 - e - 1.2], [x1 - e - 1.2, z1 - e - 1.2]]) mb.box(qx, h, qz, qx + 1.2, rh, qz + 1.2, dark, dark, GRP.plain);
  const heli = b.roof === 'glass' && r(33, 1) < .3 && px1 - px0 >= 64 && pz1 - pz0 >= 64;
  if (heli) {   // a pad on the plant room: a raised deck, its edge lights' ring and an H
    const cx = (px0 + px1) / 2, cz = (pz0 + pz1) / 2, R = Math.min(px1 - px0, pz1 - pz0) / 2 - 2, y = h + ph, pad = C('#3a3d42'), wh = C('#e8e6df'), yl = C('#e0b43a');
    mb.box(cx - R, y, cz - R, cx + R, y + 1.5, cz + R, pad, pad, GRP.plain);
    const t = 1.6, q = R * .82; mb.box(cx - q, y + 1.5, cz - q, cx + q, y + 1.8, cz - q + t, yl, yl, GRP.plain); mb.box(cx - q, y + 1.5, cz + q - t, cx + q, y + 1.8, cz + q, yl, yl, GRP.plain);
    mb.box(cx - q, y + 1.5, cz - q + t, cx - q + t, y + 1.8, cz + q - t, yl, yl, GRP.plain); mb.box(cx + q - t, y + 1.5, cz - q + t, cx + q, y + 1.8, cz + q - t, yl, yl, GRP.plain);
    const hw = R * .3, hh = R * .42; mb.box(cx - hw, y + 1.5, cz - hh, cx - hw + 3, y + 1.8, cz + hh, wh, wh, GRP.plain); mb.box(cx + hw - 3, y + 1.5, cz - hh, cx + hw, y + 1.8, cz + hh, wh, wh, GRP.plain); mb.box(cx - hw + 3, y + 1.5, cz - 1.5, cx + hw - 3, y + 1.8, cz + 1.5, wh, wh, GRP.plain);
    return;
  }
  mb.box(ox - 8, h + ph, oz - 8, ox + 8, h + ph + 14, oz + 8, grey, grey, GRP.plain);   // the lift overrun
  if (b.roof === 'glass') {   // the crown: slim fins standing up from the parapet, in the tower's own frame colour
    const fc = C(shade(b.col, .7)), fh = 26 + r(34, 1) * 30, st = 14;
    for (let x = x0 + 6; x < x1 - 4; x += st) { mb.box(x, h + 3, z0 - .5, x + 1.6, h + fh, z0 + 1.5, fc, fc, GRP.plain); mb.box(x, h + 3, z1 - 1.5, x + 1.6, h + fh, z1 + .5, fc, fc, GRP.plain); }
    for (let z = z0 + 6; z < z1 - 4; z += st) { mb.box(x0 - .5, h + 2.9, z, x0 + 1.5, h + fh, z + 1.6, fc, fc, GRP.plain); mb.box(x1 - 1.5, h + 2.9, z, x1 + .5, h + fh, z + 1.6, fc, fc, GRP.plain); }
  }
};
R3.bldDetail = function (mb, b, x0, z0, x1, z1, h, cw, C) {
  const L = this.L, base = C('#57524b').lerp(cw, .25), pipe = C('#4a4c52'), ac = C('#b9bcc0'), acD = C('#6c7076');
  const open = (x, z) => { const t = L.get(Math.floor(x / T), Math.floor(z / T)); return t !== TL.BLD && t !== TL.VOID && t !== TL.WATER; };
  const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(([sx, sz]) => open(sx ? (sx < 0 ? x0 - 4 : x1 + 4) : (x0 + x1) / 2, sz ? (sz < 0 ? z0 - 4 : z1 + 4) : (z0 + z1) / 2));
  if (!sides.length) return;
  // the base course only stands out on the open sides, so two buildings side by side never share its face
  const has = (a, c) => sides.some(([sx, sz]) => sx === a && sz === c), e = .6;
  mb.box(x0 - (has(-1, 0) ? e : 0), 0, z0 - (has(0, -1) ? e : 0), x1 + (has(1, 0) ? e : 0), 4.5, z1 + (has(0, 1) ? e : 0), base, base, GRP.plain);
  // the drain pipe, on a corner of the first open side
  { const [sx, sz] = sides[0], px = sx ? (sx < 0 ? x0 - 1.6 : x1) : (hash(b.id, 5) > .5 ? x0 + 2 : x1 - 3.6), pz = sz ? (sz < 0 ? z0 - 1.6 : z1) : (hash(b.id, 6) > .5 ? z0 + 2 : z1 - 3.6);
    mb.box(px, 4.5, pz, px + 1.6, h - 1, pz + 1.6, pipe, pipe, GRP.plain); }
  for (const [sx, sz] of sides) {
    const len = sx ? z1 - z0 : x1 - x0, n = Math.min(4, Math.floor(len / 60)), floors = Math.max(1, Math.min(4, Math.floor((h - 26) / 28)));
    for (let i = 0; i < n; i++) {
      if (hash(b.id, i, sx * 3 + sz + 9) < .45) continue;
      const u = (i + .3 + hash(b.id, i, 4) * .4) / n * len, fy = 26 + 28 * Math.floor(hash(b.id, i, sz + 20) * floors), w = 7, dp = 3.4, hh = 5;
      if (sx) { const x = sx < 0 ? x0 - dp : x1, z = z0 + u; mb.box(x, fy, z - w / 2, x + dp, fy + hh, z + w / 2, ac, ac, GRP.plain); mb.box(x + (sx < 0 ? -.4 : dp - 0), fy + .8, z - w / 2 + .8, x + (sx < 0 ? 0 : dp + .4), fy + hh - .8, z + w / 2 - .8, acD, acD, GRP.plain); }
      else { const z = sz < 0 ? z0 - dp : z1, x = x0 + u; mb.box(x - w / 2, fy, z, x + w / 2, fy + hh, z + dp, ac, ac, GRP.plain); mb.box(x - w / 2 + .8, fy + .8, z + (sz < 0 ? -.4 : dp), x + w / 2 - .8, fy + hh - .8, z + (sz < 0 ? 0 : dp + .4), acD, acD, GRP.plain); }
    }
  }
};
// Signs that belong in the world. Each 'sign' in a level is mounted on what's there (R3.signMount): a lightbox fixed
// to the nearest wall it faces (over the shopfront's sign band when it's a shop's), letters on a roof when the wall is
// too low, a blade on a pole for street names, letters painted on a hull, or a two-sided board on posts. The text is
// drawn on a canvas (English over Arabic) and fitted to the panel; the face sits in front of its box with a polygon
// offset, so it never flickers. Boards with a reference poster face the open side and have a plain back.
R3.SIGN_THIN = { rail: 1, fence: 1, crate: 1, stall: 1, bed: 1, desk: 1, sofa: 1, tent: 1, shelf: 1, counter: 1, cooler: 1, pillar: 1, container: 1, owall: 1, wall: 1 };
R3.signStyle = function (d) {
  if (d.style) return d.style;
  if (d.mount === 'blade') return 'street';
  if (/METRO/.test(d.text)) return 'metro';
  if (/PHARMACY/.test(d.text)) return 'green';
  if (/NO ENTRY/.test(d.text)) return 'hoard';
  if (d.mount === 'paint') return 'paint';
  return 'box';
};
R3.signParts = function (text) {
  const ps = text.split(/\s{2,}|\s·\s/).map(q => q.trim()).filter(Boolean), ar = q => /[\u0600-\u06FF]/.test(q);
  return { en: ps.filter(q => !ar(q)).join(' · ').replace(/^\+\s*/, ''), ar: ps.filter(ar).join(' ') };
};
R3.SIGN_COL = { box: ['#0f1117', null, 1.1], street: ['#1f57a8', '#ffffff', .35], metro: ['#c62828', '#ffffff', 1], green: ['#14853f', '#ffffff', 1], hoard: ['#f2b233', '#141414', .25], paint: [null, null, .3], plaque: ['#17181d', null, .7] };
// the canvas for a sign; w/h is the panel's shape. Returns the texture
R3.signTex = function (d, st, aspect) {
  const { en, ar } = this.signParts(d.text), [bg, fg0, ] = this.SIGN_COL[st], fg = fg0 || d.col, H = 192, W = Math.min(2048, Math.round(H * aspect));
  const c = this.canvas(W, H, (g, w, h) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = st === 'box' || st === 'plaque' ? d.col : fg; g.globalAlpha = st === 'box' ? .55 : .9; g.lineWidth = h * .035; g.strokeRect(h * .045, h * .045, w - h * .09, h * .09 > 0 ? h - h * .09 : h); g.globalAlpha = 1; }
    if (st === 'hoard') { g.fillStyle = '#141414'; for (let x = -h; x < w; x += h * .5) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * .25, h); g.lineTo(x + h * .5, h * .86); g.lineTo(x + h * .25, h * .86); g.closePath(); g.fill(); } }
    let x0 = h * .14, x1 = w - h * .14;
    if (st === 'metro') { g.fillStyle = '#fff'; g.font = `900 ${h * .58}px Barlow, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', h * .5, h * .53); x0 = h * .95; }
    if (st === 'green') { g.fillStyle = '#fff'; const cx = h * .5, cy = h * .5, a = h * .3, b = h * .1; g.fillRect(cx - a, cy - b, a * 2, b * 2); g.fillRect(cx - b, cy - a, b * 2, a * 2); x0 = h * .95; }
    const fit = (txt, font, px, y) => { g.font = `${font} ${px}px ${/[\u0600-\u06FF]/.test(txt) ? '"Noto Naskh Arabic", "Geeza Pro", Tahoma, "Segoe UI", sans-serif' : 'Barlow, "Arial Narrow", sans-serif'}`; const m = g.measureText(txt).width, k = Math.min(1, (x1 - x0) / Math.max(1, m)); g.save(); g.translate((x0 + x1) / 2, y); g.scale(k, 1); g.fillText(txt, 0, 0); g.restore(); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (st === 'box' || st === 'plaque') { g.shadowColor = d.col; g.shadowBlur = h * .08; }
    g.fillStyle = st === 'paint' ? d.col : fg;
    const ep = st === 'paint' ? 'italic 800' : '800', two = en && ar;
    if (two) { fit(en, ep, h * .44, h * .36); g.shadowBlur = 0; g.globalAlpha = .92; fit(ar, '600', h * .3, h * .74); g.globalAlpha = 1; }
    else fit(en || ar, ep, h * .62, h * .53);
  });
  const t = this.ctex(c); t.userData.own = true; t.anisotropy = 4; return t;
};
// how wide the panel wants to be for its text, as width over height
R3.signAspect = function (d, st) {
  const { en, ar } = this.signParts(d.text), g = this.signM || (this.signM = document.createElement('canvas').getContext('2d'));
  g.font = '800 100px Barlow, sans-serif'; const we = en ? g.measureText(en).width : 0; g.font = '600 68px Tahoma, sans-serif'; const wa = ar ? g.measureText(ar).width : 0;
  const two = en && ar, lineH = two ? 100 / .44 : 100 / .62, extra = st === 'metro' || st === 'green' ? .8 : 0;
  return clamp(Math.max(we, two ? wa * 100 / 68 * .3 / .44 * 1.47 : wa) / lineH + .32 + extra, 1.2, 9);
};
// where a sign goes: { kind: 'wall' | 'roof' | 'post' | 'blade' | 'paint', x, z (centre), y (centre height), nx, nz (facing), w, h }
R3.signMount = function (L, d) {
  const st = this.signStyle(d), size = d.size || 14;
  let H = size <= 12 ? clamp(size * .55 + 1.4, 4.2, 6.4) : size * .7; if (d.high && size >= 18) H = size * 1.15;
  let W = H * this.signAspect(d, st);
  const open = (x, z) => { const t = L.get(Math.floor(x / T), Math.floor(z / T)); return !SOLID[t] || t === TL.WATER; };
  if (d.mount === 'blade') { const v = d.along === 'v'; return { kind: 'blade', st, x: d.x, z: d.y, y: 24, nx: v ? 1 : 0, nz: v ? 0 : 1, w: Math.min(W, 18), h: H }; }
  // a sign the level fixes to a wall itself (over a door, a plaque beside one, a company's name on its front)
  if (d.mount === 'wall' && d.face) return { kind: 'wall', st, x: d.x, z: d.y, y: d.z || 26.8, nx: d.face[0], nz: d.face[1], w: W, h: H, shop: false };
  if (d.mount === 'paint') return { kind: 'paint', st, x: d.x, z: d.y, y: d.z || 6, nx: d.face ? d.face[0] : 0, nz: d.face ? d.face[1] : 1, w: W, h: H };
  // the nearest wall the sign stands in front of
  let best = null, bd = d.reach || 40;
  for (const b of L.blds) {
    if (this.SIGN_THIN[b.roof] || b.z < 20) continue;
    const x0 = b.x, x1 = b.x + b.w, z0 = b.y, z1 = b.y + b.h, px = d.x, pz = d.y;
    if (px > x0 && px < x1 && pz > z0 && pz < z1) {
      // a name set into its own building (a warehouse's name high on its front): the nearest face of that building
      if (!d.high) continue;
      const e = [[px - x0, -1, 0], [x1 - px, 1, 0], [pz - z0, 0, -1], [z1 - pz, 0, 1]].filter(([, ex, ez]) => open(ex ? (ex < 0 ? x0 - 4 : x1 + 4) : px, ez ? (ez < 0 ? z0 - 4 : z1 + 4) : pz)).sort((a, c) => a[0] - c[0])[0];
      if (e && e[0] < bd) { bd = e[0]; best = { b, nx: e[1], nz: e[2] }; }
      continue;
    }
    const dx = px < x0 ? x0 - px : px > x1 ? px - x1 : 0, dz = pz < z0 ? z0 - pz : pz > z1 ? pz - z1 : 0; if (dx && dz) continue;
    const dd = dx + dz; if (dd >= bd) continue;
    const nx = dx ? (px < x0 ? -1 : 1) : 0, nz = dz ? (pz < z0 ? -1 : 1) : 0;
    if (!open(dx ? (nx < 0 ? x0 - 4 : x1 + 4) : px, dz ? (nz < 0 ? z0 - 4 : z1 + 4) : pz)) continue;
    bd = dd; best = { b, nx, nz };
  }
  if (best) {
    const { b, nx, nz } = best, len = nx ? b.h : b.w, a0 = nx ? b.y : b.x;
    W = Math.min(W, len - 6); if (W < H * 1.1) W = Math.min(len - 2, H * 1.1);
    const along = clamp(nx ? d.y : d.x, a0 + W / 2 + 2, a0 + len - W / 2 - 2), face = nx ? (nx < 0 ? b.x : b.x + b.w) : (nz < 0 ? b.y : b.y + b.h);
    const shop = size <= 12 && !d.high;
    if (!shop) { H = Math.max(H, size * 1.05); W = Math.min(H * this.signAspect(d, st), len - 6); }
    let y = shop ? 26.8 : clamp(d.high ? d.z : Math.min(d.z || 34, 46), H / 2 + 24, b.z - H / 2 - 4); if (shop) H = Math.min(H, 6.2);
    if (!shop && b.z < H + 30) return { kind: 'roof', st, b, x: nx ? face - nx * 5 : along, z: nz ? face - nz * 5 : along, y: b.z + 3 + H / 2, nx, nz, w: W, h: H };
    return { kind: 'wall', st, b, x: nx ? face : along, z: nz ? face : along, y, nx, nz, w: W, h: H, shop };
  }
  // a board on posts, turned to face where people walk; two-sided
  let ba = 0, bs = -1;
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI; let sc = 0; for (const s2 of [1, -1]) for (let r = 1; r <= 8; r++) { if (!open(d.x + Math.cos(a) * s2 * r * T, d.y + Math.sin(a) * s2 * r * T)) break; sc++; } if (sc > bs) { bs = sc; ba = a; } }
  let x = d.x, z = d.y; const tx = -Math.sin(ba), tz = Math.cos(ba);
  // stand beside the spot, not on it (a sign marks a stop or a door where people stand)
  for (const s2 of [1, -1]) { const qx = d.x + tx * s2 * 16, qz = d.y + tz * s2 * 16; if (open(qx, qz)) { x = qx; z = qz; break; } }
  return { kind: 'post', st, x, z, y: Math.max(14, Math.min(d.z || 20, 26)) + H / 2 - 4, nx: Math.cos(ba), nz: Math.sin(ba), w: Math.min(W, 44), h: H, two: true };
};
R3.signs = function (L, g, signs, boards, std) {
  const THREE = this.T3, frameM = std('#2a2c31', { roughness: .45, metalness: .6 }), poleM = std('#5b6068', { roughness: .4, metalness: .7 });
  const faceMat = (t, st) => { const k = this.SIGN_COL[st][2], m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color('#ffffff'), emissiveIntensity: k, roughness: .55, metalness: 0, transparent: st === 'paint', alphaTest: st === 'paint' ? .35 : 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); return m; };
  const box = (w, h, dpt, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), m);
  this.signList = [];
  for (const d of signs) {
    if (!d.text) continue;
    const M = this.signMount(L, d), grp = new THREE.Group(), ang = Math.atan2(M.nx, M.nz); grp.rotation.y = ang;
    const tex = this.signTex(d, M.st, M.w / M.h), fm = faceMat(tex, M.st), face = new THREE.Mesh(new THREE.PlaneGeometry(M.w, M.h), fm);
    if (M.kind === 'wall') {
      const dp = M.shop ? 1.4 : 1.8; grp.position.set(M.x + M.nx * .4, M.y, M.z + M.nz * .4);
      const bx = box(M.w + .8, M.h + .8, dp, frameM); bx.position.z = dp / 2; grp.add(bx); face.position.z = dp + .15; grp.add(face);
      for (const sx of [-1, 1]) { const so = box(.6, .6, .5, poleM); so.position.set(sx * M.w * .35, 0, -.15); grp.add(so); }
    } else if (M.kind === 'roof') {
      grp.position.set(M.x, M.y, M.z);
      const bx = box(M.w + 1, M.h + 1, 1.6, frameM); grp.add(bx); face.position.z = .95; grp.add(face);
      // legs from the roof to the top of the frame, behind the panel
      const len = M.y + M.h / 2 + .5 - M.b.z;
      for (const sx of [-.4, 0, .4]) { const lg = box(1.2, len, 1.2, poleM); lg.position.set(sx * M.w, M.b.z - M.y + len / 2, -1.6); grp.add(lg); }
    } else if (M.kind === 'paint') {
      grp.position.set(M.x + M.nx * .35, M.y, M.z + M.nz * .35); grp.add(face);
    } else {
      // a pole (and a second one for a wide board) with the panel on it, a face either side
      grp.position.set(M.x, 0, M.z);
      const top = M.y + M.h / 2, dp = M.kind === 'blade' ? .6 : 1.2, bx = box(M.w + .6, M.h + .6, dp, frameM); bx.position.y = M.y; grp.add(bx);
      face.position.set(0, M.y, dp / 2 + .15); grp.add(face);
      const f2 = new THREE.Mesh(face.geometry, fm); f2.rotation.y = Math.PI; f2.position.set(0, M.y, -dp / 2 - .15); grp.add(f2);
      const poles = M.w > 20 ? [-M.w * .38, M.w * .38] : M.kind === 'blade' ? [-M.w / 2 - .9] : [0];
      for (const px of poles) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.55, .65, top + 1.5, 8), poleM); pl.position.set(px, (top + 1.5) / 2, M.kind === 'blade' ? 0 : -(dp / 2 + .7)); pl.castShadow = true; grp.add(pl); }
      for (const px of poles) { const wx = M.x + Math.cos(ang) * px, wz = M.z - Math.sin(ang) * px; if (L.obst) L.obst.push({ x: wx, y: wz, r: 2.2, sign: true }); }
    }
    grp.traverse(o => { if (o.isMesh && o !== face) o.castShadow = true; });
    g.add(grp); this.signList.push({ d, M, grp });
  }
  // the reference posters: a board on a post facing the open side, with a plain back
  for (const d of boards) {
    const c = this.canvas(512, 384, gg => refDraw(gg, d.k, 512, 384)), t = this.ctex(c); t.userData.own = true;
    const open = (x, z) => !SOLID[L.get(Math.floor(x / T), Math.floor(z / T))];
    let ba = 0, bs = -1; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; let sc = 0; for (let r = 1; r <= 8; r++) { if (!open(d.x + Math.cos(a) * r * T, d.y + Math.sin(a) * r * T)) break; sc++; } if (sc > bs) { bs = sc; ba = a; } }
    const grp = new THREE.Group(); grp.position.set(d.x, 0, d.y); grp.rotation.y = Math.atan2(Math.cos(ba), Math.sin(ba));
    const bx = box(21, 16, .8, frameM); bx.position.y = 19; grp.add(bx);
    const fm = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color('#ffffff'), emissiveIntensity: .35, roughness: .7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(20, 15), fm); face.position.set(0, 19, .55); grp.add(face);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.5, .6, 12, 8), std('#3a3d44', { roughness: .5, metalness: .6 })); post.position.set(0, 6, -.9); post.castShadow = true; grp.add(post);
    g.add(grp);
  }
};
R3.rebuildStatic = function (L) { this.dispose(this.staticGroup); this.scene.remove(this.staticGroup); this.staticGroup = new this.T3.Group(); this.scene.add(this.staticGroup); this.buildStatic(L); this.bldN = L.blds.length; };
R3.buildDecor = function (L) {
  const THREE = this.T3, all = [];
  for (const arr of L.dgrid.values()) all.push(...arr); all.push(...L.big);
  const g = this.decorGroup = new THREE.Group(); this.scene.add(g);
  const by = t => all.filter(d => d.t === t);
  const std = (c, o) => this.grit(new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {})));
  const inst = (geo, mat, list, fn) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); list.forEach((d, i) => { fn(d, p, q, s); m4.compose(p, q, s); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
  const up = new THREE.Vector3(0, 1, 0), halos = [];
  const palms = by('palm'), trees = by('tree');
  // palms: a ringed trunk with a slight lean, drooping fronds cut from a drawn leaf, and a cluster of dates
  const bark = this.canvas(64, 256, (c, w, h) => { c.fillStyle = '#8a6e4e'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) { const g = c.createLinearGradient(0, y, 0, y + 9); g.addColorStop(0, '#a68a64'); g.addColorStop(.6, '#7a5e40'); g.addColorStop(1, '#4e3a26'); c.fillStyle = g; c.fillRect(0, y, w, 9); c.fillStyle = 'rgba(40,28,16,.5)'; for (let x = (y / 9 % 2) * 8; x < w; x += 16) c.fillRect(x, y + 6, 9, 2); } for (let n = 0; n < 300; n++) { c.fillStyle = `rgba(${n % 2 ? '255,240,210' : '30,20,10'},.08)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 3); } });
  const leaf = this.canvas(256, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#5d7a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    for (let x = 6; x < w - 4; x += 5) { const t = x / w, L = (1 - t) * .9 + .15, a = .55 + t * .3; for (const s of [-1, 1]) { const g = c.createLinearGradient(x, h / 2, x + 14, h / 2 + s * h * .48 * L); g.addColorStop(0, '#4f7a34'); g.addColorStop(1, '#2c5420'); c.strokeStyle = g; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, h / 2); c.quadraticCurveTo(x + 6 * a, h / 2 + s * h * .25 * L, x + 14 * a, h / 2 + s * h * .48 * L); c.stroke(); } } });
  const barkT = this.ctex(bark, true), leafT = this.ctex(leaf, false);
  const trunk = new THREE.CylinderGeometry(1.1, 2.1, 52, 10, 8).translate(0, 26, 0);
  { const pa = trunk.attributes.position, uv = trunk.attributes.uv; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), t = y / 52; pa.setX(i, pa.getX(i) + t * t * 4); uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 6); } trunk.computeVertexNormals(); }
  const frond = (len, wid, droop) => { const seg = 8, pos = [], uvs = [], idx = []; for (let i = 0; i <= seg; i++) { const t = i / seg, x = t * len, y = -droop * t * t * len, w = wid * (1 - t * .55); pos.push(x, y, -w / 2, x, y + t * .5, w / 2); uvs.push(t, 0, t, 1); if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const crownParts = []; for (let i = 0; i < 11; i++) { const f = frond(24 + (i % 3) * 3, 9, .55 + (i % 2) * .2); f.rotateZ(.35 - (i % 3) * .12); f.rotateY(i / 11 * TAU + (i % 2) * .2); crownParts.push(f); }
  for (let i = 0; i < 3; i++) { const f = frond(14, 6, .15); f.rotateZ(1.05); f.rotateY(i / 3 * TAU + .5); crownParts.push(f); }
  const crown = mergeGeos(THREE, crownParts).translate(4, 51, 0);
  inst(trunk, std('#ffffff', { map: barkT, roughness: .95 }), palms, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, d.r || 0); s.setScalar(d.s); });
  inst(crown, std('#ffffff', { map: leafT, alphaTest: .45, side: THREE.DoubleSide, roughness: .7 }), palms, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, d.r || 0); s.setScalar(d.s); });
  inst(mergeGeos(THREE, [0, 1, 2, 3, 4].map(i => new THREE.SphereGeometry(1.3, 6, 5).translate(4 + Math.cos(i * 1.3) * 1.6, 49 - (i % 2) * 1.2, Math.sin(i * 1.3) * 1.6))), std('#7a4a1e', { roughness: .6 }), palms, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, d.r || 0); s.setScalar(d.s); });
  inst(new THREE.CylinderGeometry(1.5, 2.4, 22, 6).translate(0, 11, 0), std('#5a4430'), trees, (d, p, q, s) => { p.set(d.x, 0, d.y); q.identity(); s.setScalar(d.s); });
  inst(new THREE.IcosahedronGeometry(16, 1).translate(0, 32, 0), std('#2f5a2d', { flatShading: true }), trees, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, d.s * 3); s.setScalar(d.s); });
  // street lamps after the site's: a dark metal pole, an arm and a warm head
  const lamps = by('lamp'), metal = std('#2A2D33', { metalness: .6, roughness: .45 });
  inst(new THREE.CylinderGeometry(.5, .7, 56, 8).translate(0, 28, 0), metal, lamps, (d, p, q, s) => { p.set(d.x, 0, d.y); q.identity(); s.setScalar(1); });
  inst(new THREE.BoxGeometry(14, 1, 1.2).translate(7, 56, 0), metal, lamps, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, -d.a); s.setScalar(1); });
  inst(new THREE.BoxGeometry(5, 1.4, 2.6).translate(13, 55.3, 0), new THREE.MeshBasicMaterial({ color: '#ffe0a8' }), lamps, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, -d.a); s.setScalar(1); });
  for (const d of lamps) halos.push([d.x + Math.cos(d.a) * 13, 54, d.y + Math.sin(d.a) * 13, d.col || '#ffb35c', 30, .9]);
  const floods = by('flood');
  inst(new THREE.CylinderGeometry(1.2, 1.8, 120, 8).translate(0, 60, 0), metal, floods, (d, p, q, s) => { p.set(d.x, 0, d.y); q.identity(); s.setScalar(1); });
  inst(new THREE.BoxGeometry(18, 6, 8).translate(0, 122, 0), std('#2a2d33'), floods, (d, p, q, s) => { p.set(d.x, 0, d.y); q.identity(); s.setScalar(1); });
  for (const d of floods) halos.push([d.x, 119, d.y, '#eaf2ff', 70, 1]);
  inst(new THREE.DodecahedronGeometry(1, 0), std('#6b5a47', { flatShading: true }), by('rock'), (d, p, q, s) => { p.set(d.x, d.r * .1, d.y); q.setFromAxisAngle(up, d.a * 5); s.set(d.r * .6, d.r * .35, d.r * .5); });
  // traffic lights on two corners of every junction
  if (L.nodes) {
    const poles = [];
    for (const n of L.nodes) for (const [sx, sz] of [[1, -1], [-1, 1]]) { const x = n.x + sx * (n.vw / 2 + .6) * T, z = n.y + sz * (n.hw / 2 + .6) * T; poles.push([x, z]); halos.push([x, 31, z, (n.id + (sx > 0 ? 0 : 1)) % 2 ? '#ff3030' : '#30ff80', 9, 1]); }
    inst(new THREE.CylinderGeometry(.6, .6, 32, 8).translate(0, 16, 0), metal, poles, (d, p, q, s) => { p.set(d[0], 0, d[1]); q.identity(); s.setScalar(1); });
    inst(new THREE.BoxGeometry(3, 8.4, 2.6).translate(0, 31, 0), std('#16181D'), poles, (d, p, q, s) => { p.set(d[0], 0, d[1]); q.identity(); s.setScalar(1); });
  }
  for (const d of by('minaret')) {
    const mg = new THREE.Group(), wm = std('#ece4d2'), h = d.h;
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, h, 10).translate(0, h / 2, 0), wm); mg.add(sh);
    for (const f of [.55, .8]) { const bal = new THREE.Mesh(new THREE.CylinderGeometry(10, 9, 4, 12), wm); bal.position.y = h * f; mg.add(bal); }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(6.5, 26, 10), std('#d9c48a', { metalness: .6, roughness: .35 })); cap.position.y = h + 13; mg.add(cap);
    mg.position.set(d.x, 0, d.y); mg.traverse(o => { o.castShadow = true; }); g.add(mg);
    halos.push([d.x, h * .8 + 3, d.y, '#9dffc8', 30, .9]); halos.push([d.x, h * .55 + 3, d.y, '#9dffc8', 22, .7]);
  }
  for (const d of by('barjeel')) { const b2 = new THREE.Mesh(new THREE.BoxGeometry(12, 22, 12).translate(0, 11, 0), std('#c9a87a')); b2.position.set(d.x, d.z, d.y); b2.castShadow = true; g.add(b2); const top = new THREE.Mesh(new THREE.BoxGeometry(14, 2, 14), std('#a8885a')); top.position.set(d.x, d.z + 22, d.y); g.add(top); for (const [ox, oz] of [[6.1, 0], [-6.1, 0], [0, 6.1], [0, -6.1]]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(oz) > 0 ? 8 : .4, 12, Math.abs(ox) > 0 ? 8 : .4), std('#3a2a1e')); sl.position.set(d.x + ox, d.z + 14, d.y + oz); g.add(sl); } }
  for (const d of by('jet')) { const len = d.y1 - d.y0, jb = new THREE.Mesh(new THREE.BoxGeometry(12, 12, len).translate(0, 22, len / 2), std('#b9bcc4', { metalness: .4 })); jb.position.set(d.x, 0, d.y0); jb.castShadow = true; g.add(jb); const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 16).translate(0, 8, 0), std('#55585f')); leg.position.set(d.x, 0, d.y0 + len * .7); g.add(leg); }
  for (const d of by('runway')) {
    const rw = d.x1 - d.x0, rt = this.canvas(512, 64, c => { c.fillStyle = '#2a2c31'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#e8e6dc'; for (let x = 0; x < 512; x += 64) c.fillRect(x, 30, 36, 4); c.fillRect(0, 2, 512, 2); c.fillRect(0, 60, 512, 2); });
    const tx = this.ctex(rt, true); tx.userData.own = true; tx.repeat.set(rw / 640, 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rw, d.w).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set((d.x0 + d.x1) / 2, .35, d.y); m.receiveShadow = true; g.add(m);
    for (let x = d.x0; x <= d.x1; x += 60) { halos.push([x, 1.5, d.y - d.w / 2 - 4, '#ffe8b0', 10, .9]); halos.push([x, 1.5, d.y + d.w / 2 + 4, '#ffe8b0', 10, .9]); }
    for (let x = d.x0; x <= d.x1; x += 120) halos.push([x, 1.2, d.y, '#bfe0ff', 7, .7]);
  }
  this.flyers = [];
  for (const d of by('flyer')) { const pg = new THREE.Group(), wm = std('#e8eaee', { metalness: .3, roughness: .4 }); const fus = new THREE.Mesh(new THREE.CylinderGeometry(8, 7, 160, 12).rotateZ(Math.PI / 2), wm); pg.add(fus); const wing = new THREE.Mesh(new THREE.BoxGeometry(34, 2.5, 136), wm); pg.add(wing); const fin = new THREE.Mesh(new THREE.BoxGeometry(18, 26, 2.5), std('#3a6a9a')); fin.position.set(-70, 16, 0); pg.add(fin); pg.scale.setScalar(2.4); pg.rotation.y = Math.PI; g.add(pg); this.flyers.push({ d, g: pg }); }
  this.trains = [];
  for (const d of by('metro')) {
    const conc = std('#c9c6bd', { roughness: .85 }), h = d.h;
    inst(new THREE.CylinderGeometry(5, 6, h, 10).translate(0, h / 2, 0), conc, d.piers, (y, p, q, s) => { p.set(d.x, 0, y); q.identity(); s.setScalar(1); });
    const len = d.y1 - d.y0, deck = new THREE.Mesh(new THREE.BoxGeometry(46, 8, len), conc); deck.position.set(d.x, h + 4, (d.y0 + d.y1) / 2); deck.castShadow = true; deck.receiveShadow = true; g.add(deck);
    for (const sx of [-21, 21]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(3, 6, len), conc); wall.position.set(d.x + sx, h + 11, (d.y0 + d.y1) / 2); g.add(wall); }
    for (const sy of d.stations) { const stn = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(96, 30, 220), std('#d8dde3', { metalness: .4, roughness: .3 })); body.position.y = h + 24; stn.add(body); const roof = new THREE.Mesh(new THREE.CylinderGeometry(52, 52, 230, 24, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), std('#e8c070', { metalness: .7, roughness: .3 })); roof.position.y = h + 38; stn.add(roof); stn.position.set(d.x, 0, sy); stn.traverse(o => { o.castShadow = true; }); g.add(stn); for (let k = -2; k <= 2; k++) halos.push([d.x + 50, h + 22, sy + k * 40, '#bfe8ff', 18, .7]); }
    const tr = new THREE.Group(), tm = std('#e6e9ee', { metalness: .5, roughness: .3 }), wnd = new THREE.MeshBasicMaterial({ color: '#cfe8ff' }), red = std('#c63b35');
    for (let i = 0; i < 5; i++) { const car = new THREE.Mesh(new THREE.BoxGeometry(24, 22, 92), tm); car.position.set(0, h + 19, i * 96); tr.add(car); for (const sx of [-12.2, 12.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(80, 7), wnd); w.position.set(sx, h + 22, i * 96); w.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; tr.add(w); } const st2 = new THREE.Mesh(new THREE.BoxGeometry(24.4, 2, 92.4), red); st2.position.set(0, h + 12, i * 96); tr.add(st2); }
    tr.position.x = d.x; g.add(tr); this.trains.push({ d, g: tr, len: 5 * 96 });
  }
  for (const d of by('crane')) {
    const cg = new THREE.Group(), y = 150, mat = std('#d99a33', { metalness: .4, roughness: .55 });
    for (const [x, z] of [[0, -14], [d.w, -14], [0, 14], [d.w, 14]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(5, y, 5).translate(0, y / 2, 0), mat); leg.position.set(x, 0, z); cg.add(leg); }
    for (const z of [-14, 14]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(d.w + 220, 8, 8), mat); beam.position.set((d.w + 120) / 2, y + 4, z); cg.add(beam); }
    const tr = new THREE.Mesh(new THREE.BoxGeometry(22, 14, 40), std('#3a3d44')); tr.position.set(d.w / 2, y - 6, 0); cg.add(tr);
    cg.position.set(d.x, 0, d.y); cg.traverse(o => { o.castShadow = true; }); g.add(cg);
    halos.push([d.x + d.w / 2, y + 14, d.y, '#ff4040', 30, .9]);
  }
  for (const d of by('plane')) {
    const pg = new THREE.Group(), wm = std('#e8eaee', { metalness: .3, roughness: .4 });
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(8, 7, 160, 16).rotateZ(Math.PI / 2), wm); fus.position.y = 14; pg.add(fus);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 10).scale(1.6, 1, 1), wm); nose.position.set(80, 14, 0); pg.add(nose);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(34, 2.5, 136), wm); wing.position.set(-6, 11, 0); pg.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(16, 2, 50), wm); tail.position.set(-70, 16, 0); pg.add(tail);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(18, 26, 2.5), std('#b8344a')); fin.position.set(-70, 30, 0); pg.add(fin);
    for (const z of [-34, 34]) { const en = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 16, 12).rotateZ(Math.PI / 2), std('#9aa0aa', { metalness: .6 })); en.position.set(2, 6, z); pg.add(en); }
    pg.position.set(d.x, 0, d.y); pg.rotation.y = -d.a; pg.scale.setScalar(d.s); pg.traverse(o => { o.castShadow = true; }); g.add(pg);
  }
  for (const d of by('boat')) {
    const L2 = d.L, W2 = d.W || L2 * .32, hullH = Math.min(26, 6 + L2 * .03);
    const sh = new THREE.Shape(); sh.moveTo(L2 / 2, 0); sh.quadraticCurveTo(L2 * .2, -W2 / 2, -L2 / 2, -W2 / 2.2); sh.lineTo(-L2 / 2, W2 / 2.2); sh.quadraticCurveTo(L2 * .2, W2 / 2, L2 / 2, 0);
    const hull = new THREE.ExtrudeGeometry(sh, { depth: hullH, bevelEnabled: false }).rotateX(-Math.PI / 2);
    const bg = new THREE.Group(), hm = new THREE.Mesh(hull, std(d.col || '#e9e6df', { roughness: .4 })); hm.position.y = -4; bg.add(hm);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L2 * .6, 1, W2 * .6), std(d.deck || '#8a5d3b')); deck.position.set(-L2 * .1, hullH - 3.5, 0); bg.add(deck);
    if (d.roofc) { const cab = new THREE.Mesh(new THREE.BoxGeometry(L2 * .35, Math.min(18, hullH), W2 * .64), std(d.roofc)); cab.position.set(-L2 * .07, hullH + 5, 0); bg.add(cab); }
    bg.position.set(d.x, 0, d.y); bg.rotation.y = -d.a; bg.traverse(o => { o.castShadow = true; }); g.add(bg);
    if (d.lit) halos.push([d.x + Math.cos(d.a) * L2 * .3, hullH + 8, d.y + Math.sin(d.a) * L2 * .3, '#ffe2a8', 24, .8]);
  }
  const wires = [];
  for (const d of by('string')) { const z = Math.min(d.z || 40, 30); d.pts.forEach(([x, y], i) => { halos.push([x, z, y, d.cols[i % d.cols.length], 6, .95]); if (i) { const [px, py] = d.pts[i - 1]; wires.push(px, z + .5, py, x, z + .5, y); } }); }
  if (wires.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); g.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#1e1a16' }))); }
  const aw = new MeshBuilder();
  for (const d of by('awning')) { const c = new THREE.Color(d.col); aw.box(d.x, 22, d.y, d.x + d.w, 23, d.y + d.h, c, c, GRP.stripe, 'stripe', GRP.stripe); }
  const am = aw.build(THREE, [null, null, null, null, null, null, null, this.mats.stripe]); if (am) g.add(am);
  for (const d of by('fountain')) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(d.r + 6, d.r + 8, 5, 32), std('#bfc6d0', { roughness: .6 })); f.position.set(d.x, 2.5, d.y); g.add(f);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(d.r, d.r, .6, 32), std('#2f8fb8', { roughness: .05, metalness: .2, emissive: '#0a3550' })); w.position.set(d.x, 5, d.y); g.add(w);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(2, 3.5, 14, 12), std('#c9c2b4')); p.position.set(d.x, 7, d.y); g.add(p);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; halos.push([d.x + Math.cos(a) * d.r * .7, 6, d.y + Math.sin(a) * d.r * .7, '#9fe8ff', 14, .8]); }
  }
  this.fires = []; this.fireLights = [];
  for (const d of by('fire')) {
    const logs = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 2, 10), std('#3a2a1e')); logs.position.set(d.x, 1, d.y); g.add(logs);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(4, 13, 7), new THREE.MeshBasicMaterial({ color: '#ff9a3a', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); fl.position.set(d.x, 7.5, d.y); g.add(fl);
    const pl = new THREE.PointLight('#ff9a40', 90, 420, 1.3); pl.position.set(d.x, 20, d.y); g.add(pl);
    this.fires.push(fl); this.fireLights.push(pl); halos.push([d.x, 9, d.y, '#ffb35c', 60, .7]);
  }
  // signs and boards stand on something: a lightbox on a wall, a blade on a pole, letters on a hull or a roof (R3.signs)
  this.signs(L, g, by('sign'), by('board'), std);
  // the old Part 2: statues on the crossings, and the tear
  for (const d of by('statue')) {
    const k = d.small ? .55 : 1, stone = std('#3a1418', { roughness: .5, metalness: .2 });
    const ped = new THREE.Mesh(new THREE.BoxGeometry(26 * k, 18 * k, 26 * k), std('#5a4a48')); ped.position.set(d.x, 9 * k, d.y); ped.castShadow = ped.receiveShadow = true; g.add(ped);
    const fig = new THREE.Group(); fig.position.set(d.x, 18 * k, d.y);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 3.6, 22, 10), stone); torso.position.y = 24; fig.add(torso);
    for (const s2 of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.6, 14, 8), stone); leg.position.set(0, 7, s2 * 2.2); fig.add(leg); }
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.2, 15, 8), stone); arm.position.set(5, 33, 3); arm.rotation.z = -1.2; fig.add(arm);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 10), stone); head.position.y = 39; fig.add(head);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.2, 24, 11), std('#6a0e16')); cape.position.set(-4.5, 23, 0); fig.add(cape);
    fig.scale.setScalar(k * 1.6); fig.traverse(o => { o.castShadow = true; }); g.add(fig);
    halos.push([d.x, 6, d.y, '#ff4a4a', 40 * k, .5]);
  }
  this.tears = [];
  for (const d of by('tear')) {
    const th = L.ceil ? L.ceil - 6 : 120, ty = th / 2 + .5;
    const rift = this.canvas(32, 256, gg => { const gr = gg.createLinearGradient(0, 0, 32, 0); gr.addColorStop(0, 'rgba(160,130,255,0)'); gr.addColorStop(.42, 'rgba(210,190,255,.7)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(.58, 'rgba(210,190,255,.7)'); gr.addColorStop(1, 'rgba(160,130,255,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 32, 256); const v = gg.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.12, 'rgba(0,0,0,0)'); v.addColorStop(.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)'); gg.globalCompositeOperation = 'destination-out'; gg.fillStyle = v; gg.fillRect(0, 0, 32, 256); });
    const rt = this.ctex(rift, false);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6, th), new THREE.MeshBasicMaterial({ map: rt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(d.x, ty, d.y); g.add(m);
    const h2 = new THREE.Mesh(new THREE.PlaneGeometry(26, th * 1.05), new THREE.MeshBasicMaterial({ map: rt, color: '#a08aff', transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    h2.position.set(d.x, ty, d.y); g.add(h2); this.tears.push({ m, h2, ty });
    const pl = new THREE.PointLight('#c8b8ff', 120, 420, 1.2); pl.position.set(d.x, Math.min(50, ty), d.y); g.add(pl);
  }
  // contact shadows: a soft dark patch where each palm, tree, lamp, floodlight, signal pole and board stands (one draw call)
  { const cs = []; for (const d of palms) cs.push([d.x, d.y, 9 * d.s]); for (const d of trees) cs.push([d.x, d.y, 16 * d.s]); for (const d of lamps) cs.push([d.x, d.y, 4.5]); for (const d of floods) cs.push([d.x, d.y, 7]);
    for (const d of by('board')) cs.push([d.x, d.y, 2.6]); if (L.nodes) for (const n of L.nodes) for (const [sx, sz] of [[1, -1], [-1, 1]]) cs.push([n.x + sx * (n.vw / 2 + .6) * T, n.y + sz * (n.hw / 2 + .6) * T, 3]);
    const im = inst(this.geo.blob, this.mats.blob, cs, (d, p, q, s) => { p.set(d[0], .5, d[1]); q.identity(); s.set(d[2] * 2, 1, d[2] * 2); }); if (im) { im.castShadow = false; im.renderOrder = 1; } }
  if (halos.length) { const hp = this.points(halos); g.add(hp); this.dayPts.push(hp); }
};
function mergeGeos(THREE, list) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0; const hasUV = list.every(g => g.attributes.uv);
  for (const g of list) { const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); } if (hasUV) { const u = g.attributes.uv.array; for (let i = 0; i < u.length; i++) uv.push(u[i]); } const ix = g.index ? g.index.array : [...Array(p.length / 3).keys()]; for (const k of ix) idx.push(k + off); off += p.length / 3; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (hasUV) m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.setIndex(idx); return m;
}

/* ---------- ground: the painter's tiles, with the street lights baked into a light map ---------- */
R3.chunkRes = function () { return [384, 640, 1024][this.quality().lvl]; };
R3.disposeChunk = m => { m.geometry.dispose(); m.material.map.dispose(); m.material.lightMap.dispose(); m.material.dispose(); };
R3.clearChunks = function () { for (const m of this.chunks.values()) { this.chunkGroup.remove(m); this.disposeChunk(m); } this.chunks.clear(); };
R3.groundChunk = function (L, cx, cy) {
  const key = cx + ',' + cy; let m = this.chunks.get(key);
  if (m) { m.userData.used = performance.now(); return m; }
  const THREE = this.T3, N = CH * T, res = this.chunkRes(), k = res / N; let hasW = false;
  const base = this.canvas(res, res, g => {
    g.scale(k, k);
    const tx0 = cx * CH, ty0 = cy * CH;
    for (let ty = ty0; ty < ty0 + CH; ty++) for (let tx = tx0; tx < tx0 + CH; tx++) paintTile(g, L, tx, ty, (tx - tx0) * T, (ty - ty0) * T, L.get(tx, ty));
    paintMarks(g, L, tx0, ty0);
    g.translate(-cx * N, -cy * N);
    const vb = { x0: cx * N - 200, x1: cx * N + N + 200, y0: cy * N - 200, y1: cy * N + N + 200 };
    L.inView(L.dgrid, vb, d => { if (['dune', 'park', 'rug', 'mat', 'bags', 'safe', 'puddle'].includes(d.t)) decoLowOne(g, d); });
    g.setTransform(k, 0, 0, k, 0, 0);
    for (let ty = ty0; ty < ty0 + CH; ty++) for (let tx = tx0; tx < tx0 + CH; tx++) if (L.get(tx, ty) === TL.WATER) { g.clearRect((tx - tx0) * T, (ty - ty0) * T, T, T); hasW = true; }
  });
  const lres = res >> 2, lk = lres / N;
  const light = this.canvas(lres, lres, g => {
    g.fillStyle = '#16181f'; g.fillRect(0, 0, lres, lres);
    g.scale(lk, lk); g.translate(-cx * N, -cy * N); g.globalCompositeOperation = 'lighter';
    const seen = new Set();
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = L.lgrid.get((cx + i) + ',' + (cy + j)); if (a) for (const l of a) { if (seen.has(l)) continue; seen.add(l); g.globalAlpha = Math.min(1, l.a); g.drawImage(lightSprite(l.col), l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); } }
  });
  const tex = this.ctex(base, false), lm = this.ctex(light, false);
  m = new THREE.Mesh(new THREE.PlaneGeometry(N, N).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, color: '#e2e2e2', lightMap: lm, lightMapIntensity: this.lmK ?? 2.2, roughness: .9, alphaTest: hasW ? .5 : 0 })); this.grit(m.material, 'ground');
  m.position.set(cx * N + N / 2, 0, cy * N + N / 2); m.receiveShadow = true; m.userData.used = performance.now();
  this.chunkGroup.add(m); this.chunks.set(key, m);
  if (this.chunks.size > (this.chunkCap || 48)) { let old = null, ok = null; for (const [k2, v] of this.chunks) if (!old || v.userData.used < old.userData.used) { old = v; ok = k2; } this.chunkGroup.remove(old); this.disposeChunk(old); this.chunks.delete(ok); }
  return m;
};
R3.updateGround = function (L) {
  const N = CH * T, cx0 = this.cam.position.x, cz0 = this.cam.position.z, r = Math.min(this.pal.far, 1700), want = [];
  for (let cy = Math.floor((cz0 - r) / N); cy <= Math.floor((cz0 + r) / N); cy++) for (let cx = Math.floor((cx0 - r) / N); cx <= Math.floor((cx0 + r) / N); cx++) {
    if (cx * N > L.w * T + N || cy * N > L.h * T + N || (cx + 1) * N < -N || (cy + 1) * N < -N) continue;
    const d = Math.hypot((cx + .5) * N - cx0, (cy + .5) * N - cz0); if (d > r + N * .7) continue; want.push([cx, cy, d]);
  }
  want.sort((a, b) => a[2] - b[2]); let made = 0; this.chunkCap = Math.max(48, want.length + 10);
  for (const [cx, cy] of want) { if (!this.chunks.has(cx + ',' + cy)) { if (made >= (this.chunks.size < 4 ? 9 : 1)) continue; made++; } this.groundChunk(L, cx, cy); }
};

/* ---------- people (built like the site's avatars, in metres) and cars ---------- */
const MATC = new Map();
R3.smat = function (c, o) { c = c || '#888888'; const key = 'S' + c + (o ? JSON.stringify(o) : ''); let m = MATC.get(key); if (!m) { m = new this.T3.MeshStandardMaterial(Object.assign({ color: c, roughness: .65 }, o || {})); m.userData.keep = true; m.userData.grit = 'none'; MATC.set(key, m); } return m; };
R3.std = function (c, o) { c = c || '#888888'; const key = c + (o ? JSON.stringify(o) : ''); let m = MATC.get(key); if (!m) { m = new this.T3.MeshStandardMaterial(Object.assign({ color: c, roughness: .65 }, o || {})); m.userData.keep = true; this.grit(m); MATC.set(key, m); } return m; };
R3.sgeo = function (lite) {
  const key = lite ? '_sgl' : '_sg'; if (this[key]) return this[key];
  const THREE = this.T3, k = g => { g.userData.keep = true; return g; }, n = lite ? 8 : 14, m = lite ? 6 : 10;
  return this[key] = {
    ball: k(new THREE.SphereGeometry(1, n, m)),
    // a soft spike: a cone with a rounded tip
    spike: k((() => { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(Math.max(.02, (1 - t) ** 1.15) * (t > .82 ? Math.cos((t - .82) / .18 * Math.PI / 2) * .9 + .1 : 1), t)); } pts.push(new THREE.Vector2(0, 1)); return new THREE.LatheGeometry(pts, lite ? 5 : 9); })()),
    // the cropped hair, laid on the head's own shape: the top of the head sphere, cut along a hairline, pushed out a touch
    buzz: k((() => { const TM = Math.PI * .62, R = 1.02, g = new THREE.SphereGeometry(R, lite ? 18 : 48, lite ? 8 : 20, 0, Math.PI * 2, 0, TM), P = g.attributes.position;
      // every column of the cap ends exactly on the hairline: high over the forehead, a notch at each temple, down over the ears, low at the nape
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), th = Math.acos(Math.max(-1, Math.min(1, y / R)));
        if (th < 1e-4) continue; const ang = Math.atan2(z, x), c = Math.cos(ang), a = Math.abs(ang);
        const lim = Math.PI * (.5 + (c > 0 ? -.19 * c : -.1 * c) + .05 * Math.exp(-(((a - .8) / .2) ** 2))), t = th / TM * lim, sn = Math.sin(t) / Math.sin(th);
        P.setXYZ(i, x * sn, R * Math.cos(t), z * sn); }
      g.computeVertexNormals(); return g; })()),
    ballH: k(new THREE.SphereGeometry(1, lite ? 14 : 32, lite ? 10 : 20)),
    domeH: k(new THREE.SphereGeometry(1, lite ? 16 : 40, lite ? 6 : 14, 0, Math.PI * 2, 0, Math.PI * .5)),
    // one smooth head: a sphere sculpted into a soft square jaw and a slightly flat face, so nothing intersects
    head: k((() => { const g = new THREE.SphereGeometry(1, lite ? 14 : 36, lite ? 10 : 26), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        if (y < 0) { const t = -y; const sq = 1 + .1 * Math.sin(t * Math.PI); x *= sq * (1 - .1 * t * t); z *= sq * (1 - .2 * t * t); }
        if (x > .55) x = .55 + (x - .55) * .7;
        P.setXYZ(i, x, y, z); }
      g.computeVertexNormals(); return g; })()),
    headY: k((() => { const g = new THREE.SphereGeometry(1, lite ? 14 : 36, lite ? 10 : 26), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        // a real jaw: the cheeks hold their width down to the jaw's angle, then the jawline runs in to a narrow chin
        if (y < .05) { const t = Math.min(1, (.05 - y) / 1.05), zs = t < .6 ? 1 - .08 * (t / .6) ** 2 : .92 - .34 * ((t - .6) / .4) ** 1.6;
          z *= zs; if (x < 0) x *= 1 - .18 * t * t; else x *= 1 - .05 * t; if (x > 0 && t > .7) x += .06 * (t - .7) / .3 * Math.max(0, 1 - Math.abs(z) * 4); }
        if (x > .55) x = .55 + (x - .55) * .7;
        P.setXYZ(i, x, y, z); }
      g.computeVertexNormals(); return g; })()),
    dome: k(new THREE.SphereGeometry(1, n, m, 0, Math.PI * 2, 0, Math.PI * .52)),
    band: k(new THREE.SphereGeometry(1, n, Math.max(4, m >> 1), 0, Math.PI * 2, Math.PI * .4, Math.PI * .24)),
    jaw: k(new THREE.SphereGeometry(1, n, m, Math.PI * .6, Math.PI * .8, Math.PI * .68, Math.PI * .2)),
    leg: k(new THREE.CapsuleGeometry(.088, .66, lite ? 3 : 5, n).translate(0, -.42, 0)),
    shoe: k(new THREE.SphereGeometry(.1, n, m, 0, Math.PI * 2, 0, Math.PI * .62)),
    torso: k(new THREE.CapsuleGeometry(.22, .3, lite ? 3 : 6, n + 2)),
    vest: k(new THREE.CapsuleGeometry(.232, .22, lite ? 3 : 6, n + 2)),
    neck: k(new THREE.CylinderGeometry(.062, .068, .12, n)),
    roll: k(new THREE.TorusGeometry(.16, .062, lite ? 6 : 10, n + 4)),
    cord: k(new THREE.CapsuleGeometry(.008, .14, 2, 6)),
    arm: k(new THREE.CapsuleGeometry(.072, .5, lite ? 3 : 5, n).translate(0, -.32, 0)),
    hand: k(new THREE.SphereGeometry(.072, n, m)),
    cap2: k(new THREE.CapsuleGeometry(.011, .05, 2, 6))
  };
};
R3.pgeo = function () {
  if (this._pg) return this._pg; const THREE = this.T3, k = g => { g.userData.keep = true; return g; };
  return this._pg = {
    leg: k(new THREE.CylinderGeometry(.085, .07, .8, 10).translate(0, -.4, 0)), shoe: k(new THREE.BoxGeometry(.26, .1, .14)), hips: k(new THREE.CylinderGeometry(.2, .19, .18, 12)), torso: k(new THREE.CylinderGeometry(.25, .2, .62, 12)),
    arm: k(new THREE.CylinderGeometry(.068, .058, .64, 10).translate(0, -.32, 0)), hand: k(new THREE.SphereGeometry(.065, 10, 8)), skull: k(new THREE.SphereGeometry(.15, 16, 12)), hair: k(new THREE.SphereGeometry(.158, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.1)),
    eye: k(new THREE.BoxGeometry(.01, .02, .03)), beard: k(new THREE.SphereGeometry(.12, 12, 8, 0, Math.PI * 2, Math.PI * .5, Math.PI * .4)), scarf: k(new THREE.SphereGeometry(.172, 16, 12)), face: k(new THREE.SphereGeometry(.1, 12, 10)), cap: k(new THREE.CylinderGeometry(.16, .165, .1, 16)), visor: k(new THREE.BoxGeometry(.12, .02, .22)),
    hood: k(new THREE.SphereGeometry(.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6)), vest: k(new THREE.CylinderGeometry(.262, .212, .5, 12, 1, true)), ring: k(new THREE.SphereGeometry(.153, 14, 6, 0, Math.PI * 2, Math.PI * .38, Math.PI * .26)), box: k(new THREE.BoxGeometry(.4, .3, .5)),
    gun: k(new THREE.BoxGeometry(.2, .05, .035)), grip: k(new THREE.BoxGeometry(.04, .12, .03)), blade: k(new THREE.BoxGeometry(.2, .035, .008))
  };
};
// The blocky figure: blocks (+x forward, z across). Its face is drawn from the site's eight by eight
// The blocky figure, built from boxes cut from the 64x64 skin (uvBox), an outer layer just outside each one,
// a shade baked into every face so it keeps its shape in dim light, a little self-light, and the cape. Sizes in skin pixels, 32 to 1.8 m.
R3.skinBox = function (w, h, d, u, v, grow) {
  const THREE = this.T3, g = new THREE.BoxGeometry(w + grow, h + grow, d + grow), uv = g.attributes.uv;
  const rects = [[u + d + w, v + d, d, h], [u, v + d, d, h], [u + d, v, w, d], [u + d + w, v, w, d], [u + d, v + d, w, h], [u + 2 * d + w, v + d, w, h]];
  rects.forEach(([x, y, rw, rh], f) => { for (let k = 0; k < 4; k++) { const i = f * 4 + k, U = uv.getX(i), V = uv.getY(i); uv.setXY(i, (x + U * rw) / 64, 1 - (y + (1 - V) * rh) / 64); } });
  const SH = [.8, .8, 1, .56, .94, .86], col = new Float32Array(72); for (let i = 0; i < 24; i++) col.fill(SH[i >> 2], i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); uv.needsUpdate = true; return g;
};
R3.skinMats = function () {
  if (this._sk) return this._sk;
  const THREE = this.T3, tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.userData.keep = true; return t; };
  const st = tex(SKINC.s), glow = new THREE.Color(.22, .2, .18);
  const base = new THREE.MeshLambertMaterial({ map: st, alphaTest: .5, vertexColors: true, emissive: glow, emissiveMap: st });
  const ov = k => new THREE.MeshLambertMaterial({ map: st, alphaTest: .5, side: THREE.DoubleSide, vertexColors: true, emissive: glow, emissiveMap: st, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -k });
  // the cape: its front view outside, the main colour with a darker edge on the side facing the body
  const cp = SKINC.c, px = cp.getContext('2d').getImageData(0, 0, 10, 16).data, n = {};
  for (let i = 0; i < px.length; i += 4) { const k = px[i] + ',' + px[i + 1] + ',' + px[i + 2]; n[k] = (n[k] || 0) + 1; }
  const main = Object.keys(n).sort((a, b) => n[b] - n[a])[0].split(',').map(Number), dark = main.map(x => Math.round(x * .72));
  const ic = document.createElement('canvas'); ic.width = 10; ic.height = 16; const g = ic.getContext('2d'); g.fillStyle = `rgb(${dark})`; g.fillRect(0, 0, 10, 16); g.fillStyle = `rgb(${main})`; g.fillRect(1, 1, 8, 14);
  const edge = new THREE.MeshLambertMaterial({ color: new THREE.Color(`rgb(${dark})`), emissive: glow }), cin = new THREE.MeshLambertMaterial({ map: tex(ic), emissive: glow, emissiveMap: tex(ic) }), cout = new THREE.MeshLambertMaterial({ map: tex(cp), emissive: glow, emissiveMap: tex(cp) });
  const all = [base, ov(2), ov(6), ov(10), ov(14), ov(18), edge, cin, cout]; for (const m of all) m.userData.keep = true;
  return (this._sk = { base, ov: { 2: all[1], 6: all[2], 10: all[3], 14: all[4], 18: all[5] }, cape: [edge, edge, edge, edge, cin, cout] });
};
R3.blocky = function (p) {
  const THREE = this.T3, L = p.look, hold = new THREE.Group(), body = new THREE.Group(); hold.add(body); body.scale.setScalar(M8);
  const sh = new THREE.Mesh(this.geo.blob, this.mats.blob); sh.scale.set(8, 1, 8); sh.position.y = .6; hold.add(sh);
  const u = 1.8 / 32, MT = this.skinMats();
  // the site's model faces +z; here +x is forward, so each part sits on a pivot in this frame with the site's boxes turned inside it.
  // A site position (x, y, z) in skin pixels is (z, y, -x) here.
  const part = (w, h, d, uu, vv, ou, ov, grow, sx, sy, sz, oy, k = 2) => {
    const pv = new THREE.Group(); pv.position.set(sz * u, sy * u, -sx * u); body.add(pv);
    const inn = new THREE.Group(); inn.rotation.y = Math.PI / 2; inn.scale.setScalar(u); pv.add(inn);
    const a = new THREE.Mesh(this.skinBox(w, h, d, uu, vv, 0), MT.base), b = new THREE.Mesh(this.skinBox(w, h, d, ou, ov, grow), MT.ov[k]);
    a.position.y = b.position.y = oy; a.castShadow = true; inn.add(a, b); return pv;
  };
  const head = part(8, 8, 8, 0, 0, 32, 0, 1, 0, 24, 0, 4, 18);
  part(8, 12, 4, 16, 16, 16, 32, .5, 0, 18, 0, 0, 14);
  const armR = part(4, 12, 4, 40, 16, 40, 32, .5, -6, 22, 0, -4), armL = part(4, 12, 4, 32, 48, 48, 48, .5, 6, 22, 0, -4);
  const legR = part(4, 12, 4, 0, 16, 0, 32, .5, -2, 12, 0, -6, 6), legL = part(4, 12, 4, 16, 48, 0, 48, .5, 2, 12, 0, -6, 10);
  const arms = [armL, armR].map(a => { const hd = new THREE.Group(); hd.position.y = -10.5 * u; a.add(hd); return { a, hd }; });
  if (L.dressed) { this.dress(body, head, armL, armR, u, [legL, legR]); this.dynGroup.add(hold); const carry0 = new THREE.Group(); return { o: hold, body, legs: [legL, legR], arms, carry: carry0, head, cape: null, look: L }; }
  // the cape hangs from the shoulders at the back (site z -2.6, here x -2.6) and lifts a little as it walks
  const cape = new THREE.Group(); cape.position.set(-2.6 * u, 24 * u, 0); body.add(cape);
  const ci = new THREE.Group(); ci.rotation.y = Math.PI / 2; ci.scale.setScalar(u); cape.add(ci);
  const cm = new THREE.Mesh(new THREE.BoxGeometry(10, 16, 1), MT.cape); cm.position.y = -8; cm.castShadow = true; ci.add(cm);
  const carry = new THREE.Mesh(new THREE.BoxGeometry(.4, .3, .5), this.std('#b08850')); carry.position.set(.32, 1.15, 0); body.add(carry); carry.visible = false;
  this.dynGroup.add(hold);
  return { o: hold, body, legs: [legL, legR], arms, carry, head, cape, look: L };
};
// clothes for the back room in Karama, hung over the blocky figure as separate boxes (the skin itself is untouched):
// a dark leather jacket a little bigger than the torso and arms, its collar turned up round the head, an open shirt
// at the front with a gold chain, dark glasses, rings and a heavy watch, and a flat cap. Each piece has its own
// polygon offset, so nothing fights the skin's outer layer. Units are skin pixels (u), +x forward, z across.
R3.dress = function (body, head, armL, armR, u, legs) {
  const THREE = this.T3;
  const mat = (col, k, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .6, metalness: 0, emissive: new THREE.Color(col).multiplyScalar(.18), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -(20 + k) }, o)); m.userData.keep = true; return m; };
  const M = this._dress || (this._dress = {
    jacket: mat('#17181b', 0, { roughness: .42, metalness: .15 }), seam: mat('#0d0e10', 2, { roughness: .5 }),
    shirt: mat('#5a1e24', 4, { roughness: .8 }), gold: mat('#d8a63c', 6, { roughness: .28, metalness: .9, emissive: new THREE.Color('#4a3510') }),
    legs: mat('#141416', 14, { roughness: .7 }), glass: mat('#050507', 8, { roughness: .08, metalness: .6 }), cap: mat('#2d2a27', 10, { roughness: .95 }), band: mat('#121214', 12, { roughness: .5 })
  });
  const box = (par, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w * u, h * u, d * u), m); o.position.set(x * u, y * u, z * u); o.castShadow = true; par.add(o); return o; };
  // dark trousers: a shell over each leg, so the sitting pose shows cloth, not the skin
  if (legs) for (const lg of legs) { box(lg, 5.3, 12.4, 5.3, M.legs, 0, -6.1, 0); box(lg, 5.5, 1.2, 5.5, M.seam, 0, -11.6, 0); }
  // the jacket: a shell over the torso (4 deep, 8 across, 12 tall; the skin's outer layer adds half a pixel)
  box(body, 5.3, 12.7, 9, M.jacket, 0, 18, 0);
  box(body, .3, 9, 3.6, M.shirt, 2.72, 19.6, 0);                               // the open shirt in the gap
  for (const sd of [-1, 1]) box(body, .45, 9.6, 1.1, M.seam, 2.8, 19.4, sd * 2.25).rotation.x = sd * -.14; // lapels
  box(body, 5.5, 1, 9.5, M.seam, 0, 12.6, 0);                                  // the hem
  // the collar, turned up round the base of the head, open at the front
  box(body, 1, 2.4, 10.6, M.jacket, -5.05, 24.8, 0);
  for (const sd of [-1, 1]) box(body, 7.6, 2.4, 1, M.jacket, -1.5, 24.8, sd * 5.15);
  // the chain: two short runs meeting in a V, and a small plate
  for (const sd of [-1, 1]) box(body, .5, 3.2, .5, M.gold, 2.98, 21.6, sd * .9).rotation.x = sd * .45;
  box(body, .5, 1, 1, M.gold, 3.02, 19.9, 0);
  // sleeves over the arms (4 by 4, 12 long from the shoulder), stopping short of the hands
  for (const a of [armL, armR]) { box(a, 5.3, 10, 5.3, M.jacket, 0, -2.4, 0); box(a, 5.6, .9, 5.6, M.seam, 0, -7.2, 0); box(a, 4.75, .55, 4.75, M.gold, 0, -9.3, 0); }
  // the watch on the left wrist: a dark band and a gold face on the outside
  box(armL, 5.4, 1.4, 5.4, M.band, 0, -7.95, 0); box(armL, 1.8, 1.2, .5, M.gold, 0, -7.95, -2.95);
  // dark glasses on the face (the head's front is at x 4, its outer layer at 4.5) and the flat cap
  for (const sd of [-1, 1]) box(head, .4, 1.6, 2.6, M.glass, 4.75, 3.6, sd * 1.75);
  box(head, .4, .5, 1.2, M.glass, 4.75, 3.95, 0);
  for (const sd of [-1, 1]) box(head, 4.2, .4, .4, M.glass, 2.6, 4, sd * 4.7);
  box(head, 9.6, 1.4, 9.6, M.cap, 0, 8.9, 0);
  box(head, 3, .5, 9, M.cap, 5.4, 8.45, 0).rotation.z = -.08;
};
R3.person = function (p) {
  if (p.look && p.look.blocky) return this.blocky(p);
  const THREE = this.T3, PG = this.pgeo(), L = p.look, M = c => this.std(c), skinM = this.smat(L.skin, { roughness: .62 });
  const hold = new THREE.Group(), body = new THREE.Group(); hold.add(body); body.scale.setScalar(M8 * (L.scale || 1));
  const sh = new THREE.Mesh(this.geo.blob, this.mats.blob); sh.scale.set(9, 1, 9); sh.position.y = .6; hold.add(sh);
  const part = (geo, m, x, y, z, parent = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  // in this model +x is forward and z runs across the body.
  // The sticker look (the cut-out stickers): soft rounded limbs, a big round head with a drawn face (eyes with a
  // glint, heavy brows, a small nose and mouth, ears), chunky hair, puffy shoulders. The joints are where they always were
  // (hips .86, shoulders 1.47, hands -.68, head 1.72), so every animation fits. lite (phones, crowds): fewer segments, no
  // brows, nose or ears, plainer hair.
  const lite = p.lite || !this.hiFx(), SG = this.sgeo(lite), soft = c => this.std(c, { roughness: .78 });
  const legs = [-1, 1].map(sd => { const l = new THREE.Group(); l.position.set(0, .86, sd * .1); body.add(l); part(SG.leg, soft(L.legs), 0, 0, 0, l); part(SG.shoe, this.std(L.shoe || '#1e1e22', { roughness: .6 }), .05, -.8, 0, l).scale.set(1.5, .62, 1); return l; });
  part(SG.ball, soft(L.legs), 0, .92, 0).scale.set(.2, .13, .21);
  part(SG.torso, soft(L.top), 0, 1.2, 0).scale.set(.9, 1, 1.16);
  if (L.vest) part(SG.vest, soft(L.vest), 0, 1.2, 0).scale.set(.9, 1, 1.08);
  const neck = part(SG.neck, skinM, 0, 1.64, 0); neck.scale.set(1, 1.6, 1);
  if (L.hood) {
    // the hood rolled down round the neck, and its two drawstrings
    { const r = part(SG.roll, soft(L.top2 || L.top), -.015, 1.54, 0); r.rotation.x = Math.PI / 2; r.scale.set(1.02, 1.08, .95); }
    for (const z of [-.05, .05]) part(SG.cord, this.std('#f2efe8', { roughness: .6 }), .2, 1.4, z).rotation.z = -.12;
  }
  const arms = [-1, 1].map(sd => { const a = new THREE.Group(); a.position.set(0, 1.47, sd * .3); body.add(a); part(SG.ball, soft(L.top2 || L.top), 0, -.04, -sd * .03, a).scale.set(.11, .11, .11); part(SG.arm, soft(L.top2 || L.top), 0, 0, 0, a); const hd = new THREE.Group(); hd.position.y = -.68; a.add(hd); part(SG.hand, skinM, 0, 0, 0, hd).scale.set(.9, 1.05, .9); return { a, hd }; });
  if (p.guard && p.armed) { const gun = new THREE.Group(); gun.name = 'gun'; arms[1].hd.add(gun); part(PG.gun, this.mats.metal, .1, -.02, 0, gun); part(PG.grip, this.mats.dark, .02, -.06, 0, gun); }
  if (p.knife) { const kn = new THREE.Group(); arms[1].hd.add(kn); part(PG.blade, this.mats.chrome, .14, -.01, 0, kn); part(PG.grip, this.mats.dark, .03, -.02, 0, kn).rotation.z = Math.PI / 2; }
  const carry = part(PG.box, this.std('#b08850'), .32, 1.15, 0); carry.visible = false;
  const head = new THREE.Group(); head.position.y = 1.8; body.add(head);
  const HR = .172;
  // the sticker's head: big and a little long, full cheeks, a soft square jaw
  if (L.young) part(SG.headY, skinM, 0, 0, 0, head).scale.set(HR * .92, HR * 1.12, HR * .9); else part(SG.head, skinM, 0, 0, 0, head).scale.set(HR * .94, HR * 1.1, HR * .96);
  // the face: black eyes with a glint, a nose, a small mouth, ears, brows
  const ink = this.smat('#141416', { roughness: .4 }), glint = this.mats.glint || (this.mats.glint = new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  for (const sd of [-1, 1]) {
    // the whites, a dark iris looking ahead, a small glint
    part(SG.ball, this.mats.eyeW || (this.mats.eyeW = this.smat('#f4f1ea', { roughness: .4 })), .133, .02, sd * .052, head).scale.set(.008, .014, .021);
    part(SG.ball, ink, .1395, .019, sd * .05, head).scale.set(.005, .0115, .0105);
    part(SG.ball, glint, .1435, .023, sd * .047, head).scale.setScalar(.002);
  }
  part(SG.ball, this.smat(L.lip || shade(L.skin, .72), { roughness: .6 }), .137, -.083, 0, head).scale.set(.004, .0045, .024);
  const skinSh = this.smat(shade(L.skin, .9), { roughness: .62 });
  if (!lite) {
    part(SG.ball, skinSh, .142, -.03, 0, head).scale.set(.015, .022, .013);
    for (const sd of [-1, 1]) part(SG.ball, skinSh, -.015, -.005, sd * .156, head).scale.set(.026, .04, .018);
  }
  const brows = !lite && !L.scarf ? [-1, 1].map(sd => { const b = part(SG.cap2, M(L.brow || L.hair), .136, .056, sd * .054, head); b.scale.set(1.1, .75, 1.05); b.rotation.set(Math.PI / 2 - sd * .2, 0, 0); return b; }) : [];
  void brows;
  if (L.scarf) { part(SG.ball, M(L.scarf), -.03, .01, 0, head).scale.set(HR * 1.12, HR * 1.14, HR * 1.1); part(SG.ball, skinM, .07, -.01, 0, head).scale.set(.105, .13, .118); }
  else if (L.cap) { part(SG.dome, M(L.cap), -.005, .03, 0, head).scale.set(HR * 1.06, HR * 1.0, HR * 1.06); part(SG.ball, M(L.cap), .15, .085, 0, head).scale.set(.1, .016, .13); }
  else if (L.bald) { part(SG.band, M(L.hair), -.03, -.01, 0, head).scale.setScalar(HR * 1.03); }
  else {
    // chunky hair: a cap over the crown and a few soft tufts over the brow
    // a close cap over the crown (lighter at the sides, like the sticker), then the top: Leo's rope twist, or soft tufts
    const top = M(L.hair);
    if (L.buzz) {
      // a buzz cut: hair cropped close to the skull, with a natural hairline above the forehead and round the ears
      part(SG.buzz, top, 0, 0, 0, head).scale.set(HR * .94, HR * 1.12, HR * .92);
    }
    else { const tufts = lite ? [[.06, .15, 0, .07]] : [[.09, .14, -.06, .055], [.1, .15, .02, .06], [.08, .155, .08, .05], [.01, .17, -.02, .065], [-.04, .165, .06, .06]]; for (const [x, y, z, r] of tufts) part(SG.ball, top, x, y, z, head).scale.set(r * 1.1, r * .7, r); }
  }
  if (L.beard) { part(SG.jaw, M(L.hair), .02, -.01, 0, head).scale.setScalar(HR * 1.03); part(SG.ball, M(L.hair), .168, -.058, 0, head).scale.set(.012, .012, .05); }
  if (L.shades) { const sg = this.std('#060608', { roughness: .1, metalness: .6 }); for (const sd of [-1, 1]) part(SG.ball, sg, .162, .02, sd * .06, head).scale.set(.012, .032, .045); part(SG.ball, sg, .165, .03, 0, head).scale.set(.01, .008, .03); }
  let gun = null, shield = null;
  if (p.guard && p.armed) gun = arms[1].hd.getObjectByName('gun');
  if (p.kind === 'shield') { shield = new THREE.Group(); body.add(shield); shield.position.set(.4, 1.12, .08); const pl = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.05, .62), this.std('#2f3d4e', { roughness: .35, metalness: .4 })); pl.castShadow = true; shield.add(pl); const vp = new THREE.Mesh(new THREE.BoxGeometry(.06, .16, .4), this.std('#9cc4e4', { roughness: .1, metalness: .2 })); vp.position.set(.005, .3, 0); shield.add(vp); }
  if (p.kind === 'torch') { const tc = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .26, 10).rotateZ(Math.PI / 2), this.mats.dark); tc.position.set(.12, 0, 0); arms[0].hd.add(tc); const ln = new THREE.Mesh(new THREE.CircleGeometry(.04, 10).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff4d0' })); ln.position.set(.26, 0, 0); arms[0].hd.add(ln); }
  this.dynGroup.add(hold);
  return { o: hold, body, legs, arms, carry, head, look: L, gun, shield };
};
// things that can go over with a shove, and the odd fixed thing on a table. The pivot sits on the edge it tips over.
R3.prop = function (pr) {
  const THREE = this.T3, o = new THREE.Group(), tip = new THREE.Group(); o.add(tip);
  const box = (w, h, d, col, x, y, z, rough = .85) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.std(col, { roughness: rough })); m.position.set(x, y, z); m.castShadow = true; tip.add(m); return m; };
  if (pr.kind === 'chair') {
    tip.position.x = 2; const c = '#3b2a1e';
    box(3.6, .4, 3.6, c, -2, 3.6, 0); box(.4, 4.2, 3.6, c, -3.6, 5.9, 0);
    for (const [x, z] of [[-.4, -1.6], [-.4, 1.6], [-3.6, -1.6], [-3.6, 1.6]]) box(.35, 3.6, .35, '#2a1d14', x, 1.8, z);
  } else if (pr.kind === 'glass') {
    o.position.y = 0; const g = new THREE.Mesh(new THREE.CylinderGeometry(.32, .27, 1, 12), new THREE.MeshStandardMaterial({ color: '#cfe6f2', roughness: .05, metalness: 0, transparent: true, opacity: .45 })); g.position.y = 6.7; tip.add(g);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.29, .26, .6, 12), new THREE.MeshStandardMaterial({ color: '#9fc6dc', roughness: .1, transparent: true, opacity: .6 })); w.position.y = 6.5; tip.add(w);
  } else {
    // a stack of two wooden crates
    tip.position.x = 4; box(7.6, 6, 7.6, '#9a6a43', -4, 3, 0); box(5.4, 4.4, 5.4, '#86603c', -4.3, 8.2, .4);
    for (const y of [1.2, 4.8]) box(7.8, .5, 7.8, '#6e4c2f', -4, y, 0);
  }
  this.dynGroup.add(o);
  return { o, tip };
};
R3.car = function (c) {
  const THREE = this.T3, k = c.kind, Lc = c.L, Wc = c.W, paint = col => this.std(col, { roughness: .32, metalness: .55 });
  const hold = new THREE.Group(), body = new THREE.Group(); hold.add(body);
  const sh = new THREE.Mesh(this.geo.blob, this.mats.blob); sh.scale.set(Lc * 1.3, 1, Wc * 1.7); sh.position.y = .5; hold.add(sh);
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; body.add(m); return m; };
  const P0 = paint(c.col), suv = k === 'suv';
  if (k === 'van' || k === 'pickup') box(Lc, 6, Wc, P0, 0, 5.2, 0);
  box(Lc * .9, 1.4, Wc * 1.02, this.std('#1a1a1e', { roughness: .8 }), 0, 2.6, 0);
  let cabin;
  if (k === 'van') { cabin = box(Lc * .72, 9.5, Wc * .96, paint('#dedbd3'), -Lc * .12, 12.9, 0); box(Lc * .16, 6, Wc * .9, this.mats.glass, Lc * .3, 11, 0); }
  else if (k === 'pickup') { cabin = box(Lc * .3, 6, Wc * .9, this.mats.glass, Lc * .12, 11.2, 0); box(Lc * .3, 1.2, Wc * .86, paint(shade(c.col, .85)), Lc * .12, 14.6, 0); box(Lc * .44, 2.6, Wc * .9, this.std('#2a2622'), -Lc * .26, 9.4, 0); }
  else {
    // a real side profile, extruded across the car: a sloping hood and boot under a glass cabin with a painted roof
    const ex = (pts, w, mat, y0 = 0) => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * Lc, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelThickness: .5, bevelSize: .5, bevelSegments: 2, curveSegments: 4 }); g.translate(0, y0, -w / 2); const m = new THREE.Mesh(g, mat); m.castShadow = true; body.add(m); return m; };
    const top = suv ? 16.6 : 14.8, belt = suv ? 10 : 9;
    ex([[-.5, 2.8], [.5, 2.8], [.5, 6], [.47, belt - .6], [.26, belt], [-.36, belt], [-.48, belt - .4], [-.5, 6.4]], Wc * .98, P0);
    cabin = ex(suv ? [[-.42, belt], [.24, belt], [.12, top - .5], [-.4, top - .5]] : [[-.33, belt], [.24, belt], [.09, top - .5], [-.2, top - .5]], Wc * .88, this.mats.glass);
    ex(suv ? [[-.41, top - .7], [.13, top - .7], [.115, top], [-.4, top]] : [[-.21, top - .7], [.1, top - .7], [.085, top], [-.195, top]], Wc * .86, k === 'taxi' ? this.std('#c63b35') : P0);
    for (const z of [-1, 1]) for (const x of [Lc * .34, -Lc * .34]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, .4, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), this.mats.tyre); a.position.set(x, 3.2, z * (Wc * .49 + .62)); body.add(a); }
    for (const z of [-1, 1]) { const m = box(1.6, 1, .8, P0, Lc * .2, belt + .4, z * (Wc * .5 + .3)); m.castShadow = false; }
  }
  if (k === 'taxi') box(4, 2, 7, this.mats.gold, -2, 16.5, 0);
  let bar = null;
  if (k === 'police') { box(Lc - 4, 1.6, Wc + .3, this.std('#1f6b46'), 0, 5.5, 0); bar = [box(3, 2, Wc * .38, this.mats.dim, -2, 15.6, -Wc * .2), box(3, 2, Wc * .38, this.mats.dim, -2, 15.6, Wc * .2)]; }
  const wheel = new THREE.CylinderGeometry(3.2, 3.2, 2.6, 14).rotateX(Math.PI / 2), hubG = new THREE.CylinderGeometry(1.4, 1.4, 2.8, 10).rotateX(Math.PI / 2);
  for (const [x, z] of [[Lc * .32, Wc / 2], [Lc * .32, -Wc / 2], [-Lc * .32, Wc / 2], [-Lc * .32, -Wc / 2]]) { const w = new THREE.Mesh(wheel, this.mats.tyre); w.position.set(x, 3.2, z); body.add(w); const hub = new THREE.Mesh(hubG, this.mats.chrome); hub.position.set(x, 3.2, z); body.add(hub); }
  const lowN = k !== 'van' && k !== 'pickup';
  for (const z of [-Wc * .32, Wc * .32]) box(.8, 1.6, 3.2, this.mats.head, Lc / 2 + .2, lowN ? 5 : 6.4, z);
  const tails = [-Wc * .32, Wc * .32].map(z => box(.8, 1.6, 3.5, this.mats.tailOff, -Lc / 2 - .2, lowN ? 5.4 : 6.6, z));
  const fan = new THREE.Mesh(this.geo.fanCar, this.mats.fanCar); fan.position.set(Lc / 2, 1, 0); fan.scale.set(300, 1, 300); body.add(fan);
  // what you see from the driver's seat (left-hand drive, as in Dubai): a dashboard and a wheel
  const dash = new THREE.Group(); body.add(dash); dash.visible = false;
  const dm = this.std('#141518', { roughness: .7 });
  const db = new THREE.Mesh(new THREE.BoxGeometry(5, 1.6, Wc * .86), dm); db.position.set(Lc * .16, 8.6, 0); dash.add(db);
  const wh = new THREE.Mesh(new THREE.TorusGeometry(1.7, .25, 8, 24), dm); wh.rotation.y = Math.PI / 2; wh.rotation.x = 0; wh.position.set(Lc * .1, 8.9, -Wc * .22); dash.add(wh); wh.scale.setScalar(.85);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.1), new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: .55 })); gl.position.set(Lc * .16 - 2.6, 9.3, -Wc * .22); gl.rotation.y = -Math.PI / 2; dash.add(gl);
  for (const z of [-Wc * .45, Wc * .45]) { const pil = new THREE.Mesh(new THREE.BoxGeometry(.5, 8, .5), dm); pil.position.set(Lc * .17, 12.6, z); pil.rotation.z = .55; dash.add(pil); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(Lc * .3, .4, Wc * .86), dm); roof.position.set(-Lc * .12, suv ? 17.5 : 16, 0); dash.add(roof);
  this.dynGroup.add(hold);
  return { o: hold, body, tails, bar, fan, dash, cabin };
};
R3.door = function (d) { const g = new this.T3.Group(), m = new this.T3.Mesh(new this.T3.BoxGeometry(T, 17, 1.5).translate(T / 2, 8.5, 0), this.std(d.locked ? '#5a2f2a' : d.col)); m.castShadow = true; g.add(m); this.dynGroup.add(g); return { o: g, m }; };
R3.sync = function (key, make, fn) { let e = this.dyn.get(key); if (!e) { e = make(); this.dyn.set(key, e); } this.seen.add(key); fn(e); };

/* ---------- Leo's hand and pistol, drawn in their own pass over the world ---------- */
R3.buildViewModel = function () {
  const THREE = this.T3, g = this.vm = new THREE.Group(), S = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .6 }, o || {}));
  const metal = S('#2b2e35', { metalness: .75, roughness: .32 }), dark = S('#17181c', { roughness: .7 }), skin = S(LOOK.leo.skin, { roughness: .7 }), sleeve = S(LOOK.leo.top, { roughness: .85 });
  const gun = this.vmGun = new THREE.Group(); g.add(gun);
  const box = (w, h, d, m, x, y, z, p = gun) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  this.vmSlide = box(.034, .036, .19, metal, 0, .028, -.05);
  box(.03, .026, .16, dark, 0, -.002, -.035); box(.032, .1, .046, dark, 0, -.06, .03).rotation.x = .18;
  box(.008, .012, .01, metal, 0, .05, -.135); box(.012, .01, .01, metal, 0, .05, .035);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .02, 8).rotateX(Math.PI / 2), dark); muzzle.position.set(0, .028, -.15); gun.add(muzzle);
  // picked-up guns: the shotgun gets a long double barrel and a pump, the carbine a barrel, a magazine and a stock
  const wood = S('#6e4a2c', { roughness: .7 }), sg = this.vmShot = new THREE.Group(), cb = this.vmCarb = new THREE.Group(); gun.add(sg); gun.add(cb);
  for (const x of [-.011, .011]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .34, 10).rotateX(Math.PI / 2), metal); b.position.set(x, .03, -.25); sg.add(b); }
  box(.04, .034, .12, wood, 0, .006, -.2, sg); box(.03, .04, .14, wood, 0, .01, .13, sg);
  box(.026, .03, .3, metal, 0, .03, -.22, cb); box(.022, .08, .03, dark, 0, -.04, -.08, cb).rotation.x = -.2; box(.024, .03, .16, dark, 0, .015, .14, cb); box(.01, .02, .05, metal, 0, .055, -.1, cb);
  sg.visible = cb.visible = false;
  // the hand, after the site's first-person hands: a palm, a row of knuckles, fingers curled round the grip
  const hand = new THREE.Group(); hand.position.set(.004, -.065, .04); gun.add(hand);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(.036, 12, 10), skin); palm.scale.set(.85, 1.2, 1); hand.add(palm);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.01, .022, 4, 8), skin); f.position.set(-.03, .03 - i * .022, -.012); f.rotation.z = Math.PI / 2; hand.add(f); }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(.011, .03, 4, 8), skin); thumb.position.set(.024, .032, -.01); thumb.rotation.x = -1.1; hand.add(thumb);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, .34, 12).rotateX(Math.PI / 2), sleeve); arm.position.set(.02, -.085, .21); gun.add(arm);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.047, .047, .03, 12).rotateX(Math.PI / 2), S(LOOK.leo.top2)); cuff.position.set(.02, -.08, .05); gun.add(cuff);
  const fl = this.vmFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.flash, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  fl.scale.set(.16, .16, 1); fl.position.set(0, .03, -.2); fl.visible = false; gun.add(fl);
  const kn = this.vmKnife = new THREE.Group(); g.add(kn);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.006, .03, .17), S('#d8dde3', { metalness: .9, roughness: .2 })); blade.position.set(0, .02, -.12); kn.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.015, .04, 4).rotateX(-Math.PI / 2), S('#d8dde3', { metalness: .9, roughness: .2 })); tip.scale.set(.4, 1, 1); tip.position.set(0, .02, -.225); kn.add(tip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(.03, .05, .01), metal); guard.position.set(0, .015, -.03); kn.add(guard);
  const hdl = new THREE.Mesh(new THREE.BoxGeometry(.024, .03, .1), dark); hdl.position.set(0, .012, .03); kn.add(hdl);
  const kh = hand.clone(); kh.position.set(.004, -.01, .03); kn.add(kh);
  const ka = arm.clone(); ka.position.set(.02, -.03, .2); kn.add(ka);
  kn.visible = false;
  // bare fists for the fights: two curled hands on forearms, knuckles forward
  const fists = this.vmFists = new THREE.Group(); g.add(fists); this.vmFist = [];
  for (const sd of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(sd * .13, -.15, -.3); fists.add(f);
    const pm = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 10), skin); pm.scale.set(1, .9, 1.15); f.add(pm);
    for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(.013, 8, 6), skin); k.position.set(-.025 + i * .017, .02, -.04); f.add(k); }
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(.011, .025, 4, 8), skin); th.position.set(-sd * .03, .0, -.025); th.rotation.z = Math.PI / 2; f.add(th);
    const fa = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .3, 12).rotateX(Math.PI / 2), sleeve); fa.position.set(0, -.01, .17); f.add(fa);
    this.vmFist.push(f);
  }
  fists.visible = false;
  this.vmScene.add(g);
};
R3.viewModel = function () {
  const fists = P.wpn === 'fists', show = P.mode === 'foot' && (P.gun.has || fists) && P.wpn !== 'none' && !this.cinema && !G.failed;
  this.vm.visible = show; if (!show) return false;
  const knife = P.wpn === 'knife'; this.vmGun.visible = !knife && !fists; this.vmKnife.visible = knife; this.vmFists.visible = fists;
  if (fists) {
    const mv = Math.min(1, P.speed / 40), bob = Math.abs(Math.cos(P.phase * .5)) * .012 * mv, blk = P.blocking ? 1 : 0;
    this.blk = lerp(this.blk || 0, blk, .3);
    this.vmFist.forEach((f, i) => {
      const sd = i ? 1 : -1, hit = P.punch > 0 && (P.punchSide === i) ? Math.sin((1 - P.punch / .22) * Math.PI) : 0;
      f.position.set(sd * (.13 - this.blk * .07) + hit * -sd * .06, -.15 - bob + this.blk * .1 + Math.sin(G.time * 2 + i) * .004, -.3 - hit * .22 + this.blk * .05);
      f.rotation.set(this.blk * .9 - hit * .2, sd * -.2 + hit * sd * .3, sd * this.blk * .4);
    });
    return true;
  }
  if (knife) { const s = P.swing > 0 ? Math.sin((1 - P.swing / .3) * Math.PI) : 0, mv2 = Math.min(1, P.speed / 40); this.vmKnife.position.set(.14 - s * .16, -.16 - Math.abs(Math.cos(P.phase * .5)) * .012 * mv2 + s * .04, -.3 - s * .12); this.vmKnife.rotation.set(-.2 - s * .5, .3 + s * .9, s * .5); return true; }
  const gn = P.gun, t = G.time, mv = Math.min(1, P.speed / 40), sprint = IN.sprint && P.speed > 45;
  const bobX = Math.sin(P.phase * .5) * .012 * mv, bobY = Math.abs(Math.cos(P.phase * .5)) * .012 * mv;
  const rel = gn.reload > 0 ? Math.sin(Math.min(1, (1.35 - gn.reload) / 1.35) * Math.PI) : 0, kick = Math.min(1, P.recoil * 9);
  // the pistol whip: the gun swings across and down (a shorter, flatter move with reduced motion)
  const wp = P.whip > 0 ? Math.sin((1 - P.whip / .32) * Math.PI) * (RM ? .45 : 1) : 0;
  this.vmGun.position.set(.15 + bobX - wp * .14, -.15 - bobY - rel * .12 - (sprint ? .05 : 0) + Math.sin(t * 1.6) * .002 + wp * .05, -.32 + kick * .035 - wp * .1);
  this.vmGun.rotation.set(kick * .22 - rel * .6 - (sprint ? .35 : 0) - wp * .9, (sprint ? .45 : 0) + .05 + wp * .7, rel * .9 + wp * 1.1);
  this.vmSlide.position.z = -.05 + (gn.cd > .12 ? .03 : 0);
  if (this.vmShot) { this.vmShot.visible = gn.kind === 'shotgun'; this.vmCarb.visible = gn.kind === 'carbine'; }
  const fl = FX.find(f => f.t === 'mz' && f.mine);
  this.vmFlash.visible = !!fl; if (fl) { this.vmFlash.material.rotation = Math.random() * 6; const s = .12 + Math.random() * .08; this.vmFlash.scale.set(s, s, 1); }
  return true;
};

/* ---------- each frame ---------- */
R3.buildFx = function () {
  const THREE = this.T3, s = this.scene;
  this.target = new THREE.Group(); const ring = new THREE.Mesh(this.geo.ring, this.mats.ring); ring.position.y = 1; this.target.add(ring); this.targetBeam = new THREE.Mesh(this.geo.beam, this.mats.beam.clone()); this.target.add(this.targetBeam); this.target.visible = false; this.targetRing = ring; s.add(this.target);
  const mk = (n, add) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setDrawRange(0, 0); const p = new THREE.Points(g, this.glowMat(add, add)); p.frustumCulled = false; s.add(p); return p; };
  this.ptAdd = mk(700, true); this.ptNorm = mk(700, false); this.dynGlow = mk(400, true);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 6), 3)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(120 * 6), 3)); tg.setDrawRange(0, 0);
  this.tracers = new THREE.LineSegments(tg, this.mats.tracer); this.tracers.frustumCulled = false; s.add(this.tracers);
};
const RGBC = {};
function rgb01(h) { if (RGBC[h]) return RGBC[h]; const c = hexRGB(h); return RGBC[h] = [c[0] / 255, c[1] / 255, c[2] / 255]; }
R3.fillPoints = function (pts, list) {
  const g = pts.geometry, P3 = g.attributes.position.array, Cc = g.attributes.color.array, S = g.attributes.size.array, A = g.attributes.alpha.array, n = Math.min(list.length, S.length);
  for (let i = 0; i < n; i++) { const q = list[i]; P3[i * 3] = q[0]; P3[i * 3 + 1] = q[1]; P3[i * 3 + 2] = q[2]; const c = rgb01(q[3]); Cc[i * 3] = c[0]; Cc[i * 3 + 1] = c[1]; Cc[i * 3 + 2] = c[2]; S[i] = q[4]; A[i] = q[5]; }
  g.setDrawRange(0, n); for (const k of ['position', 'color', 'size', 'alpha']) g.attributes[k].needsUpdate = true;
};
R3.frameDyn = function (dt) {
  const THREE = this.T3; this.seen.clear();
  const cx = this.cam.position.x, cz = this.cam.position.z, far = this.pal.far + 200;
  const near = o => Math.abs(o.x - cx) < far && Math.abs(o.y - cz) < far;
  const people = [...G.guards, ...G.npcs]; if (this.cinema && P.mode === 'foot') people.push(P);
  for (const p of people) {
    if (!near(p)) continue;
    const e0 = this.dyn.get(p); if (e0 && e0.look && e0.look !== p.look) { this.dynGroup.remove(e0.o); this.dyn.delete(p); }
    this.sync(p, () => this.person(p), e => {
      e.o.position.set(p.x, 0, p.y);
      // the post-credit scene: p.van (0..1) thins a person into a line of light, p.hidden takes them out of the shot
      e.o.visible = !p.hidden; if (p.van != null || e.van) { const v = p.van || 0; e.van = v > 0; e.o.scale.set(1 - v * .9, 1 + v * .18, 1 - v * .9); }
      // down: an eased fall over half a second (at once under reduced motion, and in a replay), then still
      if (p.state === 'down') { const k = RM || p.downT == null ? 1 : Math.min(1, (G.time - p.downT) / .5), e2 = 1 - (1 - k) * (1 - k); e.body.rotation.set(0, -(p.da || 0), -Math.PI / 2 * e2); e.body.position.y = 1.4 * e2; for (const l of e.legs) l.rotation.z = 0; for (const a of e.arms) a.a.rotation.set(0, 0, 0); }
      else {
        e.body.rotation.set(0, -p.a, 0);
        const sw = Math.sin(p.phase) * Math.min(1, (p.speed || 0) / 20);
        e.legs[0].rotation.z = sw * .6; e.legs[1].rotation.z = -sw * .6; e.arms[0].a.rotation.set(0, 0, -sw * .45); e.arms[1].a.rotation.set(0, 0, sw * .45);
        if (p.aim) { e.arms[1].a.rotation.set(.1, 0, 1.45); e.arms[0].a.rotation.set(-.35, 0, 1.2); }
        if (p.torchOn && !p.aim) e.arms[0].a.rotation.set(-.15, 0, 1.15);
        if (p.shield !== undefined && e.shield) { e.shield.visible = !!p.shield; if (p.shield && !p.aim) e.arms[0].a.rotation.set(-.6, 0, .9); }
        if (e.gun) e.gun.visible = p.armed !== false;
        // reeling from a whip or a falling crate
        if (p.stag > 0) { const k = Math.min(1, p.stag); e.body.rotation.z = -.28 * k; e.body.rotation.x = Math.sin(G.time * 9) * .12 * k; e.arms[0].a.rotation.set(-.8 * k, 0, .6); e.arms[1].a.rotation.set(.8 * k, 0, .6); }
        if (p.knife && p.state === 'alert') e.arms[1].a.rotation.set(0, 0, 1.1 + Math.sin(G.time * 9) * .5);
        if (p.br) {
          const g2 = p.guardUp ? 1.9 : 1.35, pk = p.punch > 0 ? Math.sin((1 - p.punch / .25) * Math.PI) : 0;
          e.arms[0].a.rotation.set(-.55, 0, g2); e.arms[1].a.rotation.set(.55, 0, g2);
          if (p.wind) e.arms[1].a.rotation.set(.9, 0, .5 + Math.sin(G.time * 30) * .05);
          if (pk) e.arms[1].a.rotation.set(.1, 0, 1.4 + pk * .3);
          if (p.br.hitT > 0) e.body.rotation.z = -.18;
        }
        e.body.position.y = Math.abs(sw) * .25;
        // sitting: thighs forward, hips down to chair height, hands on the table
        if (p.sit) { for (const l of e.legs) l.rotation.z = 1.45; const hip = p.look.blocky ? .675 : .86 * (p.look.scale || 1); e.body.position.y = -(hip - .47) * M8; e.arms[0].a.rotation.set(0, 0, .75); e.arms[1].a.rotation.set(0, 0, .75); }
        // the post-credit scene's reactions, eased in by p.rxK: looking up, stepping back, reaching out, calling out, covering up
        if (p.rx) {
          const k = p.rxK == null ? 1 : p.rxK;
          if (p.rx === 'up') e.body.rotation.z = .24 * k;
          else if (p.rx === 'back') { e.body.rotation.z = .28 * k; e.arms[0].a.rotation.set(-.3, 0, .9 * k); e.arms[1].a.rotation.set(.3, 0, .9 * k); }
          else if (p.rx === 'reach') { e.body.rotation.z = -.14 * k; e.arms[1].a.rotation.set(0, 0, 1.5 * k); }
          else if (p.rx === 'call') { e.body.rotation.z = .1 * k; e.arms[1].a.rotation.set(-.35, 0, 2.6 * k); }
          else if (p.rx === 'cover') { e.body.rotation.z = -.22 * k; e.arms[0].a.rotation.set(-.5, 0, 2.7 * k); e.arms[1].a.rotation.set(.5, 0, 2.7 * k); }
          else if (p.rx === 'stoop') { e.body.rotation.z = -.45 * k; e.arms[1].a.rotation.set(0, 0, .9 * k); }
          else if (p.rx === 'kneel') { e.legs[0].rotation.z = 1.5 * k; e.legs[1].rotation.z = -.35 * k; e.body.position.y = -.42 * M8 * k; e.body.rotation.z = -.08 * k; e.arms[0].a.rotation.set(0, 0, .5 * k); e.arms[1].a.rotation.set(0, 0, .5 * k); }
          else if (p.rx === 'phone') { e.body.rotation.z = -.12 * k; e.arms[0].a.rotation.set(.25, 0, 1.25 * k); e.arms[1].a.rotation.set(-.25, 0, 1.25 * k); }
        }
        if (e.cape) e.cape.rotation.z = -Math.min(.5, .08 + (p.speed || 0) / 260 + Math.abs(sw) * .12);
      }
      e.carry.visible = !!p.carry;
    });
    if (p.guard && p.flash && p.state !== 'down') this.sync('fan:' + p.idx, () => { const o = new THREE.Group(), f = new THREE.Mesh(this.geo.fan, this.mats.fanG), v = new THREE.Mesh(this.geo.vol, this.mats.volG); o.add(f); o.add(v); this.dynGroup.add(o); return { o, f, v }; }, e => {
      const R = GD.R * (p.state === 'alert' ? 1.2 : 1), a = p.state === 'alert' ? 'A' : p.state === 'suspect' || p.state === 'search' ? 'S' : 'G';
      e.f.position.set(p.x + Math.cos(p.a) * 3, 1.2, p.y + Math.sin(p.a) * 3); e.f.rotation.y = -p.a; e.f.scale.set(R, 1, R); e.f.material = this.mats['fan' + a];
      const rr2 = Math.tan(GD.FOV) * R * .8; e.v.position.set(p.x + Math.cos(p.a) * 3, 11, p.y + Math.sin(p.a) * 3); e.v.rotation.set(0, -p.a, -.04); e.v.scale.set(R * .9, rr2, rr2 * .55); e.v.material = this.mats['vol' + a];
    });
  }
  for (const pr of G.props || []) {
    if (!near(pr)) continue;
    this.sync(pr, () => this.prop(pr), e => {
      e.o.position.set(pr.x, pr.z || 0, pr.y); e.o.rotation.y = -(pr.dir || pr.a || 0);
      e.tip.rotation.z = -pr.fall * Math.PI / 2;
    });
  }
  let spotted = false;
  for (const c of G.cars) {
    if (!near(c)) continue;
    this.sync(c, () => this.car(c), e => {
      e.o.position.set(c.x, 0, c.y); e.body.rotation.y = -c.a; e.body.rotation.z = clamp(-c.fwd() / 4000, -.025, .025);
      const on = (G.time * 6 | 0) % 2;
      for (const t of e.tails) t.material = c.brakeT > 0 ? this.mats.tailOn : this.mats.tailOff;
      if (e.bar) { e.bar[0].material = c.siren && on ? this.mats.red : this.mats.dim; e.bar[1].material = c.siren && !on ? this.mats.blue : this.mats.dim; }
      e.fan.visible = !c.parked || c.siren;
      const inside = c === P.car && !this.chase && !this.cinema; e.dash.visible = false; e.body.visible = !inside;
      if (c === P.car && this.carSpot.visible) { spotted = true; const fx = Math.cos(c.a), fy = Math.sin(c.a); this.carSpot.position.set(c.x + fx * c.L * .4, 8, c.y + fy * c.L * .4); this.carSpot.target.position.set(c.x + fx * 300, 0, c.y + fy * 300); }
    });
  }
  this.carSpot.intensity = spotted ? 900 : 0;
  if (typeof lifeFrame === 'function') lifeFrame(this, dt);
  for (const d of G.level.doors) this.sync(d, () => this.door(d), e => { e.o.position.set(d.vert ? d.x : d.x - T / 2, 0, d.vert ? d.y - T / 2 : d.y); const ang = d.open * Math.PI / 2 * (d.vert ? -1 : 1) + (d.rattle > 0 ? Math.sin(d.rattle * 70) * .06 : 0); e.o.rotation.y = -((d.vert ? Math.PI / 2 : 0) + ang); e.m.material = this.std(d.locked ? '#5a2f2a' : d.col); });
  for (const it of G.items) { const vis = !!(it.mark && !G.scene && (!it.cond || it.cond())); this.sync(it, () => { const m = new THREE.Mesh(this.geo.oct, this.mats.gold); this.dynGroup.add(m); return { o: m }; }, e => { e.o.visible = vis; e.o.position.set(it.x, 14 + Math.sin(G.time * 3) * 1.2, it.y); e.o.rotation.y += dt * 2; }); }
  // things people let go of when they vanish (a cup, keys, a phone), and the shimmer where they stood
  for (const d of G.drops || []) this.sync(d, () => {
    const o = new THREE.Group(), c = { cup: '#e8e2d4', keys: '#c9cfd8', phone: '#16181c', glasses: '#0b0b0d', bag: '#7a3a2a', book: '#3a5a7a' }[d.kind] || '#ccc';
    const g = d.kind === 'cup' ? new THREE.CylinderGeometry(.55, .45, 1.2, 10) : d.kind === 'keys' ? new THREE.TorusGeometry(.45, .12, 6, 12) : d.kind === 'bag' ? new THREE.BoxGeometry(2.4, 1.8, .9) : d.kind === 'book' ? new THREE.BoxGeometry(1.6, .3, 2.2) : new THREE.BoxGeometry(.8, .12, 1.6);
    const m = new THREE.Mesh(g, this.std(c)); o.add(m); this.dynGroup.add(o); return { o, m };
  }, e => { const k = Math.min(1, d.t / .45), y0 = d.h || 8; e.o.position.set(d.x, d.kind === 'bag' ? .9 : .3 + y0 * (1 - k * k), d.y); e.m.rotation.set(d.kind === 'cup' && k >= 1 ? Math.PI / 2 : k * 2.4, d.a || 0, d.kind === 'keys' && k >= 1 ? Math.PI / 2 : 0); });
  for (const sh of G.shims || []) this.sync(sh, () => {
    const m = new THREE.Mesh(this.geo.beam, new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.scale.set(.42, .07, .42); this.dynGroup.add(m); return { o: m };
  }, e => { const k = sh.t / sh.L; e.o.position.set(sh.x, 0, sh.y); e.o.material.opacity = Math.max(0, Math.sin(k * Math.PI)) * .55 * (.6 + Math.random() * .4); e.o.scale.set(.42 * (1 - k * .7), .07 + k * .05, .42 * (1 - k * .7)); });
  for (const pk of G.pickups) this.sync(pk, () => { const gun = pk.type === 'gun', m = new THREE.Mesh(pk.type === 'ammo' || gun ? this.geo.ammo : this.geo.coin, gun ? this.mats.metal : pk.type === 'ammo' ? this.mats.ammo : this.mats.coin); if (gun) m.scale.set(pk.kind === 'shotgun' ? 3.6 : 3, .7, .8); this.dynGroup.add(m); return { o: m }; }, e => { e.o.position.set(pk.x, 1.6 + Math.sin(G.time * 4 + pk.x) * .4, pk.y); if (pk.type === 'coin' || !pk.type) { e.o.rotation.x = Math.PI / 2; e.o.rotation.z = G.time * 3; } else e.o.rotation.y = G.time; });
  for (const [k, e] of this.dyn) if (!this.seen.has(k)) { this.dynGroup.remove(e.o); e.o.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); this.dyn.delete(k); }
  const tg = G.target; this.target.visible = !!tg && !G.scene;
  // the waypoint's beam fades as you walk into it, so you never look at its texture from the inside
  if (tg) { const cd = Math.hypot(this.cam.position.x - tg.x, this.cam.position.z - tg.y), bk = clamp((cd - tg.r * .6) / (tg.r * 1.4), 0, 1); this.targetBeam.material.opacity = .55 * bk; this.targetBeam.visible = bk > .01; }
  if (tg) { this.target.position.set(tg.x, 0, tg.y); const s = tg.r * (.92 + .08 * Math.sin(G.time * 3)); this.targetRing.scale.set(s, 1, s); this.targetRing.rotation.y = G.time * .6; }
  // particles, glows, tracers and muzzle flashes
  const add = [], norm = [], glowL = [];
  for (const p of PT) { const t = p.l / p.L, s = lerp(p.s, p.s2 || p.s, t) * 1.2, h = p.add ? 4 + t * 3 : 3 + t * 16; (p.add ? add : norm).push([p.x, h, p.y, p.c, s * (p.add ? 1.4 : 1), p.a * (1 - t)]); }
  this.fillPoints(this.ptAdd, add); this.fillPoints(this.ptNorm, norm);
  for (const it of G.items) if (it.mark && (!it.cond || it.cond())) glowL.push([it.x, 14, it.y, '#ffd36a', 24 + 4 * Math.sin(G.time * 4), .9]);
  for (const c of G.cars) {
    if (!near(c) || (c.parked && !c.siren) || (c === P.car && !this.chase && !this.cinema)) continue; const fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx;
    for (const s of [-1, 1]) { glowL.push([c.x + fx * c.L / 2 + rx * s * c.W * .32, 6.4, c.y + fy * c.L / 2 + ry * s * c.W * .32, '#fff2cc', 12, .9]); glowL.push([c.x - fx * c.L / 2 + rx * s * c.W * .32, 6.6, c.y - fy * c.L / 2 + ry * s * c.W * .32, '#ff2020', c.brakeT > 0 ? 12 : 6, .9]); }
    if (c.siren) glowL.push([c.x, 17, c.y, (G.time * 6 | 0) % 2 ? '#ff3030' : '#4070ff', 50, 1]);
  }
  for (const t of G.throws) glowL.push([lerp(t.x0, t.x1, t.t), 8 + Math.sin(t.t * Math.PI) * 24, lerp(t.y0, t.y1, t.t), '#ffe6a0', 8, 1]);
  let flash = 0, fpos = null, nt = 0;
  const tp = this.tracers.geometry.attributes.position.array, tc = this.tracers.geometry.attributes.color.array;
  for (const f of FX) {
    const k = f.l / f.L;
    if (f.t === 'mz') { if (!f.mine) glowL.push([f.x, f.z, f.y, '#ffd08a', 26, k]); if (k > flash) { flash = k; fpos = f; } }
    else if (f.t === 'hit') glowL.push([f.x, f.z, f.y, '#ffcf6a', 10, k]);
    else if (f.t === 'tell') glowL.push([f.x, f.z, f.y, '#fff4c0', 5 + Math.sin(G.time * 30) * 1.5, .9]);
    else if (f.t === 'tr' && nt < 120) { const c = rgb01(f.col), u = Math.max(0, .7 - k); tp.set([lerp(f.x0, f.x1, u), lerp(f.z0, f.z1, u), lerp(f.y0, f.y1, u), f.x1, f.z1, f.y1], nt * 6); tc.set([c[0] * k, c[1] * k, c[2] * k, c[0], c[1], c[2]], nt * 6); nt++; }
  }
  this.tracers.geometry.setDrawRange(0, nt * 2); this.tracers.geometry.attributes.position.needsUpdate = true; this.tracers.geometry.attributes.color.needsUpdate = true;
  if (this.trains) for (const t of this.trains) { const d = t.d, span = d.y1 - d.y0 + t.len, u = (G.time * 160) % (span * 2), y = u < span ? d.y0 - t.len + u : d.y1 - (u - span); t.g.position.z = y; }
  if (this.flyers) for (const f of this.flyers) { const d = f.d, k = (G.time % 42) / 42, x = lerp(d.x, d.x1, k), h = Math.max(4, d.h * Math.pow(1 - k, 1.6)); f.g.position.set(x, h + 8, d.y); f.g.rotation.z = -.05 * (1 - k); glowL.push([x - 40, h + 8, d.y - 150, '#ff4040', 26, (G.time * 1.5 % 1) < .2 ? 1 : .2], [x - 40, h + 8, d.y + 150, '#40ff70', 26, (G.time * 1.5 % 1) < .2 ? 1 : .2], [x + 190, h + 2, d.y, '#fff6d8', 60, 1]); }
  this.fillPoints(this.dynGlow, glowL);
  if (fpos) { this.flashL.position.set(fpos.x, fpos.z + 2, fpos.y); this.flashL.intensity = 120 * flash; } else this.flashL.intensity = 0;
  if (this.beacons) this.beacons.material.uniforms.uA.value = (G.time * 1.2 % 1) < .55 ? 1 : .15;
  if (this.fires) for (const f of this.fires) { const k = 1 + Math.sin(G.time * 13) * .1 + Math.sin(G.time * 7) * .08; f.scale.set(k, k * (1 + Math.sin(G.time * 9) * .15), k); }
  if (this.fireLights) for (const l of this.fireLights) l.intensity = 80 + Math.sin(G.time * 11) * 15;
};
// first person on foot, the driver's seat (or a chase camera), and a cinematic camera for scenes
R3.camera = function (dt) {
  const cam = this.cam, sx = CAM.sx * .15, sy = CAM.sy * .15;
  this.cinema = CAM.lock;
  if (TAPE.play && tapeCamSet(cam)) { /* a replay puts the camera where it was */ }
  else if (this.cinema && cineCam(cam, dt)) { /* a close-up, over the shoulder, a two-shot or a tracking shot */ }
  else if (this.cinema) {
    const d = clamp(CAM.view * .34, 70, 380), az = .35 + (RM ? 0 : Math.sin(G.time * .07) * .12), el = .42;
    cam.fov = 50; cam.position.set(CAM.x + Math.sin(az) * d * Math.cos(el), d * Math.sin(el) + 10, CAM.y + Math.cos(az) * d * Math.cos(el)); cam.lookAt(CAM.x, 10, CAM.y);
  } else if (P.mode === 'car' && P.car) {
    const c = P.car, fx = Math.cos(c.a), fy = Math.sin(c.a), lx = Math.sin(c.a), ly = -Math.cos(c.a);
    if (this.chase) { cam.fov = 70; const b = 62 + c.sp * .05; cam.position.set(c.x - fx * b, 26, c.y - fy * b); cam.lookAt(c.x + fx * 60, 6, c.y + fy * 60); }
    else { cam.fov = 78; const ex = c.x - fx * c.L * .04 + lx * c.W * .22, ey = c.y - fy * c.L * .04 + ly * c.W * .22, eh = c.kind === 'suv' || c.kind === 'van' || c.kind === 'pickup' ? 13.6 : 12.6; cam.position.set(ex + sx, eh, ey + sy); cam.lookAt(ex + fx * 100, eh - 5, ey + fy * 100); }
  } else {
    cam.fov = 72; const eh = EYE * (P.sneak ? .7 : 1) + Math.abs(Math.cos(P.phase * .5)) * Math.min(1, P.speed / 40) * .35;
    this.eh = lerp(this.eh || eh, eh, Math.min(1, dt * 10));
    const tr = 0, pit = P.pitch + P.recoil * .5 + tr * (Math.sin(G.time * 5.3) * .008 + Math.sin(G.time * 11.7) * .004), yaw = P.a + tr * (Math.sin(G.time * 4.1) * .01 + Math.sin(G.time * 9.3) * .005);
    cam.position.set(P.x + sx, this.eh, P.y + sy);
    cam.lookAt(P.x + Math.cos(yaw) * Math.cos(pit) * 100, this.eh + Math.sin(pit) * 100, P.y + Math.sin(yaw) * Math.cos(pit) * 100);
  }
  const farK = [.55, .8, 1][this.quality().lvl], far = this.pal.far * farK; this.scene.fog.far = far;
  cam.near = 1.2; cam.far = far + 400; cam.updateProjectionMatrix();
  const ss = Math.min(1, cam.far * .9 / this.skyR); this.sky.scale.setScalar(ss); this.stars.scale.setScalar(ss);
  this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
  // snap the shadow camera to its texel grid in the light's own space, so shadows don't swim over the floor as you move
  const ms = this.moon.shadow, tex = (ms.camera.right - ms.camera.left) / ms.mapSize.x, lb = this.lb || (this.lb = (() => { const d = [300, -900, 450], n = Math.hypot(...d); const D = d.map(v => v / n), Rt = [D[2], 0, -D[0]], rn = Math.hypot(...Rt); const Rr = Rt.map(v => v / rn), U = [Rr[1] * D[2] - Rr[2] * D[1], Rr[2] * D[0] - Rr[0] * D[2], Rr[0] * D[1] - Rr[1] * D[0]]; return { D, Rr, U }; })());
  const c0 = [cam.position.x, 0, cam.position.z], dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ru = Math.round(dt3(c0, lb.Rr) / tex) * tex, uu = Math.round(dt3(c0, lb.U) / tex) * tex, dd = dt3(c0, lb.D);
  const cx3 = lb.Rr[0] * ru + lb.U[0] * uu + lb.D[0] * dd, cy3 = lb.Rr[1] * ru + lb.U[1] * uu + lb.D[1] * dd, cz3 = lb.Rr[2] * ru + lb.U[2] * uu + lb.D[2] * dd;
  this.moon.target.position.set(cx3, cy3, cz3); this.moon.position.set(cx3 - lb.D[0] * 1000, cy3 - lb.D[1] * 1000, cz3 - lb.D[2] * 1000);
};
const _v3 = { v: null };
R3.toScreen = function (x, h, y) { const v = _v3.v || (_v3.v = new this.T3.Vector3()); v.set(x, h, y).project(this.cam); return [(v.x + 1) / 2 * V.W, (1 - v.y) / 2 * V.H, v.z < 1 && v.z > -1]; };
/* ---------- realism: post-processing, on the High setting only ----------
   The scene is drawn into a half-float target (4x multisampled), the bright parts are blurred at a quarter and an
   eighth of the size for bloom, and one last pass adds the bloom, a light grade (a little lift in the shadows, cooler
   shadows and warmer highlights, a touch more saturation) and a soft vignette, then ACES and sRGB as before. Low and
   Medium draw straight to the screen as they always have, and the governor stepping down to Medium switches it off.
   No motion blur, no camera motion. */
R3.postOn = function () { return this.hiFx() && SET.fx !== false; };
R3.postMake = function () {
  const THREE = this.T3, r = this.rnd, w = r.domElement.width, h = r.domElement.height, P = this.pp || (this.pp = {});
  if (P.w === w && P.h === h) return P;
  for (const k of ['rt', 'a1', 'a2', 'b1', 'b2']) if (P[k]) P[k].dispose();
  const opt = { type: THREE.HalfFloatType, depthBuffer: false };
  P.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  const qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2), ew = Math.max(1, w >> 3), eh = Math.max(1, h >> 3);
  P.a1 = new THREE.WebGLRenderTarget(qw, qh, opt); P.a2 = new THREE.WebGLRenderTarget(qw, qh, opt);
  P.b1 = new THREE.WebGLRenderTarget(ew, eh, opt); P.b2 = new THREE.WebGLRenderTarget(ew, eh, opt);
  P.w = w; P.h = h;
  if (!P.q) {
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const mk = (fs, u, tm) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: !!tm });
    P.bright = mk('uniform sampler2D tS; uniform vec2 px; uniform vec2 uTh; varying vec2 vUv; void main(){ vec3 c = vec3(0.0);\n for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 1 || i == 3 ? 1.0 : -1.0, i > 1 ? 1.0 : -1.0) * px; c += texture2D(tS, vUv + o).rgb; }\n c *= 0.25; float l = max(c.r, max(c.g, c.b)); c *= min(l, 2.2) / max(l, 1e-4); gl_FragColor = vec4(c * smoothstep(uTh.x, uTh.y, l), 1.0); }',
      { tS: { value: null }, px: { value: new THREE.Vector2() }, uTh: { value: new THREE.Vector2(1.2, 2.2) } });
    P.blur = mk('uniform sampler2D tS; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tS, vUv).rgb * 0.227;\n c += (texture2D(tS, vUv + dir * 1.385).rgb + texture2D(tS, vUv - dir * 1.385).rgb) * 0.316;\n c += (texture2D(tS, vUv + dir * 3.231).rgb + texture2D(tS, vUv - dir * 3.231).rgb) * 0.070; gl_FragColor = vec4(c, 1.0); }',
      { tS: { value: null }, dir: { value: new THREE.Vector2() } });
    P.comp = mk(`uniform sampler2D tS; uniform sampler2D tA; uniform sampler2D tB; uniform float uBl; uniform vec3 uLift; uniform float uDec; varying vec2 vUv;
void main(){ vec3 c = texture2D(tS, vUv).rgb + (texture2D(tA, vUv).rgb * 0.7 + texture2D(tB, vUv).rgb * 0.45) * uBl;
 float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
 c = mix(vec3(l), c, 1.0 + 0.07 * (1.0 - uDec));
 c *= mix(vec3(1.0), mix(vec3(0.96, 1.0, 1.05), vec3(1.04, 1.0, 0.95), smoothstep(0.02, 0.6, l)), 1.0 - uDec);
 c += uLift * (1.0 - uDec) * (1.0 - smoothstep(0.0, 0.08, l));
 vec2 d = vUv - 0.5; c *= 1.0 - (0.22 - 0.1 * uDec) * smoothstep(0.25, 0.85, length(d * vec2(1.2, 1.0)));
 gl_FragColor = vec4(max(c, 0.0), 1.0);
 if (uDec > 0.5) gl_FragColor.rgb = sRGBTransferEOTF(gl_FragColor).rgb;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`, { tS: { value: null }, tA: { value: null }, tB: { value: null }, uBl: { value: .42 }, uLift: { value: new THREE.Vector3(.004, .005, .008) }, uDec: { value: 0 } }, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    P.q = new THREE.Mesh(g, P.comp); P.q.frustumCulled = false; P.qs = new THREE.Scene(); P.qs.add(P.q); P.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  return P;
};
// draws scene through the post chain to the screen; false when post is off, so the caller draws as before
// enc: the scene was made to be blended the old way, in sRGB (the sequel's scenes, the site's room). Three.js always draws
// render targets in linear light, so such a scene is drawn straight to the screen as it always was, copied, and the
// glow and grade are worked from the copy (decoded again in the last pass)
R3.postRender = function (scene, cam, bloom, enc) {
  if (!this.postOn()) return false;
  let P; try { P = this.postMake(); } catch (e) { SET.fx = false; return false; }
  P.bright.uniforms.uTh.value.set(enc ? .93 : 1.2, enc ? 1.0 : 2.2); P.comp.uniforms.uDec.value = enc ? 1 : 0;
  const r = this.rnd, pass = (m, to) => { P.q.material = m; r.setRenderTarget(to); r.clear(); r.render(P.qs, P.qc); };
  let src = P.rt.texture;
  if (enc) {
    r.setRenderTarget(null); r.render(scene, cam);
    if (!P.fb || P.fb.image.width !== P.w || P.fb.image.height !== P.h) { if (P.fb) P.fb.dispose(); P.fb = new this.T3.FramebufferTexture(P.w, P.h); }
    r.copyFramebufferToTexture(P.fb); src = P.fb;
  } else { r.setRenderTarget(P.rt); r.clear(); this.glowLin.value = 1; try { r.render(scene, cam); } finally { this.glowLin.value = 0; } }
  P.bright.uniforms.tS.value = src; P.bright.uniforms.px.value.set(1 / P.w, 1 / P.h); pass(P.bright, P.a1);
  const bl = (src, tmp, w, h) => { P.blur.uniforms.tS.value = src.texture; P.blur.uniforms.dir.value.set(1 / w, 0); pass(P.blur, tmp); P.blur.uniforms.tS.value = tmp.texture; P.blur.uniforms.dir.value.set(0, 1 / h); pass(P.blur, src); };
  bl(P.a1, P.a2, P.a1.width, P.a1.height);
  P.blur.uniforms.tS.value = P.a1.texture; P.blur.uniforms.dir.value.set(0, 0); pass(P.blur, P.b1);
  bl(P.b1, P.b2, P.b1.width, P.b1.height);
  const c = P.comp.uniforms; c.tS.value = src; c.tA.value = P.a1.texture; c.tB.value = P.b1.texture; c.uBl.value = bloom ?? .42;
  pass(P.comp, null);
  return true;
};
R3.frame = function (dt) {
  const L = G.level;
  if (this.L !== L) this.build(L); else if (this.bldN !== L.blds.length) this.rebuildStatic(L);
  this.applyQuality();
  this.gritUnits(false); this.camera(dt); if (G.scene) tapeFrame(this.cam);
  this.updateGround(L); this.poolStep(dt); if (this.waterT) this.waterT.value = G.time;
  this.frameDyn(dt);
  const sc = this.rnd.domElement.height / (2 * Math.tan(this.cam.fov / 2 * deg));
  this.scene.traverse(o => { if (o.isPoints && o.material.uniforms && o.material.uniforms.uScale) o.material.uniforms.uScale.value = sc; });
  this.rnd.clear(); if (!this.postRender(this.scene, this.cam)) this.rnd.render(this.scene, this.cam);
  if (this.viewModel()) { this.rnd.clearDepth(); this.rnd.render(this.vmScene, this.vmCam); }
  this.overlay();
  this.govern(dt);
};
R3.overlay = function () {
  const c = this.octx, d = this.ovd; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.ov.width, this.ov.height); c.setTransform(d, 0, 0, d, 0, 0);
  if (!G.scene) for (const g of G.guards) {
    if (g.state === 'down') continue; const [x, y, ok] = this.toScreen(g.x, 21, g.y); if (!ok || x < -20 || y < -20 || x > V.W + 20 || y > V.H + 20) continue;
    if (dist(g.x, g.y, P.x, P.y) > 900) continue;
    if (g.state === 'alert') { c.fillStyle = '#ff4d4d'; c.font = '900 24px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText('!', x, y); continue; }
    if (g.sus > .02 || g.state === 'suspect' || g.state === 'search') {
      const v = Math.min(1, g.sus); c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(x, y, 10, 0, TAU); c.stroke();
      c.strokeStyle = v > .6 ? '#ff7a4d' : '#ffd23f'; c.beginPath(); c.arc(x, y, 10, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(v, g.state === 'search' ? 1 : .05)); c.stroke();
      c.fillStyle = '#ffd23f'; c.font = '800 13px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + 1); c.textBaseline = 'alphabetic';
    }
  }
  if (G.prompt && G.prompt.hot) { const g = G.guards.find(q => dist(q.x, q.y, P.x, P.y) < 40 && q.state !== 'down'); if (g) { const [x, y] = this.toScreen(g.x, 10, g.y); c.strokeStyle = 'rgba(255,90,90,.85)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 34, 0, TAU); c.stroke(); } }
  if (G.hold) { const x = V.W / 2, y = V.H / 2 + 46, f = G.hold.t / G.hold.item.hold; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(x, y, 14, 0, TAU); c.stroke(); c.strokeStyle = '#ffd36a'; c.beginPath(); c.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke(); }
  if (G.dmgDir && G.dmgDir.t > 0) { G.dmgDir.t -= .016; c.save(); c.translate(V.W / 2, V.H / 2); c.rotate(G.dmgDir.a + Math.PI / 2); c.strokeStyle = `rgba(255,60,60,${G.dmgDir.t})`; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 90, -Math.PI / 2 - .35, -Math.PI / 2 + .35); c.stroke(); c.restore(); }
  if (G.target && !G.scene) {
    let [sx, sy, ok] = this.toScreen(G.target.x, 6, G.target.y); const m = 46;
    if (!ok) { sx = V.W - sx; sy = V.H * 2; }
    const f = focusObj(), dm = Math.round(dist(f.x, f.y, G.target.x, G.target.y) / M8);
    if (sx < m || sy < m || sx > V.W - m || sy > V.H - m) {
      const cx = V.W / 2, cy = V.H / 2, a = Math.atan2(sy - cy, sx - cx), r = Math.min((V.W / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (V.H / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
      const ax = cx + Math.cos(a) * r, ay = cy + Math.sin(a) * r;
      c.save(); c.translate(ax, ay); c.rotate(a); c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -10); c.lineTo(-3, 0); c.lineTo(-8, 10); c.closePath(); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '600 12px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText(dm + ' m', ax - Math.cos(a) * 26, ay - Math.sin(a) * 26 + 4);
    } else { c.fillStyle = 'rgba(255,200,120,.95)'; c.font = '700 12px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText('◆ ' + dm + ' m', sx, sy - 10); }
  }
  if (P.mode === 'foot' && G.guards.some(g => g.state === 'alert')) { c.fillStyle = `rgba(255,40,40,${.05 + .04 * Math.sin(G.time * 8)})`; c.fillRect(0, 0, V.W, V.H); }
};
addEventListener('resize', () => R3.resize());
