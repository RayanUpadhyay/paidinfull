'use strict';
/* Paid in Full: the 3D renderer (Three.js, loaded as a module in index.html).
   It reads the same game state as the 2.5D renderer and never changes it: the world is (x, y) on the
   ground with heights in z, shown here as Three's (x, height, y). If WebGL or the module fails to load,
   the 2.5D renderer keeps drawing and nothing else changes. */

const R3 = {
  ok: false, err: null, T3: null, rnd: null, scene: null, cam: null, L: null, bldN: -1, chunks: new Map(),
  dyn: new Map(), seen: new Set(), U: null, mats: {}, geo: {}, tex: {}, ov: null, octx: null, shown: false,
  // quality ladder: [level, max pixel ratio]. Level 0 low, 1 medium, 2 high (shadows).
  ladder: [[2, 2], [2, 1.5], [1, 1.5], [1, 1.25], [0, 1], [0, .8]],
  step: 1, pref: store.get('gfx', 'auto'), gov: { t: 0, n: 0, good: 0, cool: 3, fps: 60 }, applied: null
};
const deg = Math.PI / 180;

R3.use = () => R3.ok && SET.r3d !== false;
R3.fail = e => { R3.err = e; R3.ok = false; };
R3.init = function (THREE) {
  try {
    const gl = $('gl');
    const r = new THREE.WebGLRenderer({ canvas: gl, antialias: !IN.touch, powerPreference: 'high-performance', alpha: false });
    if (!r.getContext()) throw new Error('no WebGL context');
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.T3 = THREE; this.rnd = r;
    this.cam = new THREE.PerspectiveCamera(40, 1, 10, 6000);
    this.U = { uPS: { value: new THREE.Vector2(-999, -999) }, uPR: { value: 0 }, uPZ: { value: 0 } };
    this.ov = $('ov'); this.octx = this.ov.getContext('2d');
    this.makeShared();
    this.step = this.pref === 'auto' ? (IN.touch ? 2 : 0) : { high: 0, medium: 2, low: 4 }[this.pref] ?? 2;
    this.ok = true; this.resize();
  } catch (e) { console.warn('3D renderer unavailable, using 2.5D', e); this.fail(e); }
};
R3.resize = function () {
  if (!this.ok) return;
  const [, maxPr] = this.ladder[this.step];
  this.rnd.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPr));
  this.rnd.setSize(V.W, V.H, false);
  this.cam.aspect = V.W / V.H; this.cam.updateProjectionMatrix();
  const od = Math.min(window.devicePixelRatio || 1, 1.5); this.ov.width = Math.round(V.W * od); this.ov.height = Math.round(V.H * od); this.ovd = od;
};
R3.show = function (on) {
  if (this.shown === on) return; this.shown = on;
  document.body.classList.toggle('r3', on);
};
R3.quality = function () { const [lvl, pr] = this.ladder[this.step]; return { lvl, pr, name: ['Low', 'Medium', 'High'][lvl] }; };
R3.setPref = function (p) {
  this.pref = p; store.set('gfx', p);
  this.step = p === 'auto' ? (IN.touch ? 2 : 0) : { high: 0, medium: 2, low: 4 }[p];
  this.applyQuality(true);
};
R3.applyQuality = function (force) {
  if (!this.ok) return;
  const key = this.step + ':' + (this.L ? this.L.name : '');
  if (!force && this.applied === key) return;
  const prevLvl = this.applied ? this.ladder[+this.applied.split(':')[0]][0] : -1;
  this.applied = key; this.resize();
  const { lvl } = this.quality();
  this.rnd.shadowMap.enabled = lvl === 2;
  if (this.moon) this.moon.castShadow = lvl === 2;
  if (this.shadowPlane) this.shadowPlane.visible = lvl === 2;
  if (this.fireLights) for (const l of this.fireLights) l.visible = lvl >= 1;
  if (this.carSpot) this.carSpot.visible = lvl >= 1;
  if (prevLvl !== -1 && prevLvl !== lvl && this.L) { this.clearChunks(); this.rnd.shadowMap.needsUpdate = true; this.scene.traverse(o => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); } }); }
};
// frame-rate governor: step quality down when frames are slow, back up when there is headroom
R3.govern = function (dt) {
  const g = this.gov; g.t += dt; g.n++; g.cool -= dt;
  if (g.t < 1.5) return;
  const fps = g.n / g.t; g.fps = fps; g.t = 0; g.n = 0;
  if (this.pref !== 'auto' || document.hidden) return;
  if (fps < 45 && g.cool <= 0 && this.step < this.ladder.length - 1) { this.step++; g.cool = 4; g.good = 0; this.applyQuality(true); return; }
  if (fps > 57) g.good += 1.5; else g.good = 0;
  const top = IN.touch ? 1 : 0;
  if (g.good >= 10 && g.cool <= 0 && this.step > top) { this.step--; g.cool = 8; g.good = 0; this.applyQuality(true); }
};

/* ---------- shared textures, materials and geometries ---------- */
R3.canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
R3.ctex = function (cnv, repeat, srgb = true) {
  const t = new this.T3.CanvasTexture(cnv); if (srgb) t.colorSpace = this.T3.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = this.T3.RepeatWrapping; }
  t.anisotropy = 4; return t;
};
R3.makeShared = function () {
  const THREE = this.T3, C = (w, h, f) => this.canvas(w, h, f);
  const win = C(512, 1024, (g) => { for (let r = 0; r < 32; r++) for (let c = 0; c < 16; c++) { const x = c * 32, y = r * 32; g.fillStyle = '#b4b4b4'; g.fillRect(x, y, 32, 32); g.fillStyle = hash(c, r, 9) < .5 ? '#1b2433' : '#222b3a'; g.fillRect(x + 5, y + 7, 22, 19); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 5, y + 7, 22, 4); } });
  const lit = C(512, 1024, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 1024); for (let r = 0; r < 32; r++) for (let c = 0; c < 16; c++) { const h = hash(c, r, 3); if (h > .36) continue; const warm = hash(c, r, 5) < .62, k = .55 + hash(r, c, 7) * .45; g.fillStyle = warm ? `rgba(255,${200 + k * 30 | 0},${130 + k * 40 | 0},${k})` : `rgba(${170 + k * 40 | 0},${215 + k * 30 | 0},255,${k})`; g.fillRect(c * 32 + 5, r * 32 + 7, 22, 19); } });
  const rib = C(64, 64, g => { g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 8) { g.fillStyle = '#9c9c9c'; g.fillRect(x, 0, 2, 64); g.fillStyle = '#eeeeee'; g.fillRect(x + 3, 0, 1, 64); } g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 64, 3); g.fillRect(0, 61, 64, 3); });
  const crate = C(64, 64, g => { g.fillStyle = '#d9c9a8'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#8a7350'; g.lineWidth = 5; g.strokeRect(3, 3, 58, 58); g.beginPath(); g.moveTo(5, 5); g.lineTo(59, 59); g.moveTo(59, 5); g.lineTo(5, 59); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let y = 8; y < 64; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); } });
  const stripe = C(64, 8, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i & 1 ? '#f4efe6' : '#ffffff'; g.fillRect(i * 8, 0, 8, 8); } });
  const stripeC = C(64, 8, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i & 1 ? '#ffffff' : '#6b6b6b'; g.fillRect(i * 8, 0, 8, 8); } });
  const fence = C(64, 64, g => { g.strokeStyle = 'rgba(210,220,232,.75)'; g.lineWidth = 1.5; for (let i = -64; i < 128; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } g.lineWidth = 4; g.strokeStyle = 'rgba(220,228,238,.95)'; g.beginPath(); g.moveTo(0, 2); g.lineTo(64, 2); g.stroke(); });
  const radial = (a0, soft = 1) => C(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(255,255,255,${a0})`); gr.addColorStop(.5 * soft, `rgba(255,255,255,${a0 * .45})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const blob = C(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.6, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const beam = C(4, 128, g => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.8)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); });
  this.tex = { win: this.ctex(win, true), lit: this.ctex(lit, true), rib: this.ctex(rib, true), crate: this.ctex(crate, false), stripe: this.ctex(stripe, true), stripeC: this.ctex(stripeC, true), fence: this.ctex(fence, true), fan: this.ctex(radial(.85, 1.4), false), glow: this.ctex(radial(1, 1), false), blob: this.ctex(blob, false), beam: this.ctex(beam, false) };
  const xray = m => { m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, this.U);
    sh.vertexShader = 'varying float vXD;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vXD = -mvPosition.z;');
    sh.fragmentShader = 'uniform vec2 uPS; uniform float uPR; uniform float uPZ; varying float vXD;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  float xdd = length(gl_FragCoord.xy - uPS);\n  if (xdd < uPR && vXD < uPZ - 16.0) { float ck = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0); if (ck < 1.0 || xdd < uPR * .62) discard; }');
  }; m.customProgramCacheKey = () => 'xray'; return m; };
  const LM = o => xray(new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)));
  this.mats = {
    win: LM({ map: this.tex.win, emissiveMap: this.tex.lit, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.15 }),
    plain: LM({}), rib: LM({ map: this.tex.rib }), crate: LM({ map: this.tex.crate }), stripe: LM({ map: this.tex.stripeC }),
    fence: new THREE.MeshLambertMaterial({ map: this.tex.fence, transparent: true, alphaTest: .25, side: THREE.DoubleSide, depthWrite: false }),
    neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
    blob: new THREE.MeshBasicMaterial({ map: this.tex.blob, transparent: true, depthWrite: false }),
    glass: new THREE.MeshLambertMaterial({ color: '#16202e' }),
    tyre: new THREE.MeshLambertMaterial({ color: '#141416' }),
    head: new THREE.MeshBasicMaterial({ color: '#fff4d2' }), tailOff: new THREE.MeshBasicMaterial({ color: '#7a1414' }), tailOn: new THREE.MeshBasicMaterial({ color: '#ff3030' }),
    red: new THREE.MeshBasicMaterial({ color: '#ff3030' }), blue: new THREE.MeshBasicMaterial({ color: '#3a6bff' }), dim: new THREE.MeshBasicMaterial({ color: '#2a2a3a' }),
    gold: new THREE.MeshBasicMaterial({ color: '#ffd36a' }), coin: new THREE.MeshLambertMaterial({ color: '#e5b84a', emissive: '#5a4210' }),
    ring: new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }),
    pring: new THREE.MeshBasicMaterial({ color: '#3fe0d0', transparent: true, opacity: .65, depthWrite: false }),
    beam: new THREE.MeshBasicMaterial({ map: this.tex.beam, color: '#ffb347', transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    shadow: new THREE.ShadowMaterial({ opacity: .32 })
  };
  const fan = (col, op) => new THREE.MeshBasicMaterial({ map: this.tex.fan, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  this.mats.fanG = fan('#fff1cf', .62); this.mats.fanS = fan('#ffd27a', .7); this.mats.fanA = fan('#ff6a5a', .8); this.mats.fanCar = fan('#fff0cc', .36);
  const fg = new THREE.CircleGeometry(1, 28, -GD.FOV, GD.FOV * 2); fg.rotateX(-Math.PI / 2);
  const fc = new THREE.CircleGeometry(1, 20, -.38, .76); fc.rotateX(-Math.PI / 2);
  const blobG = new THREE.PlaneGeometry(1, 1); blobG.rotateX(-Math.PI / 2);
  const ring = new THREE.RingGeometry(.86, 1, 48); ring.rotateX(-Math.PI / 2);
  const pring = new THREE.RingGeometry(15, 17.5, 40); pring.rotateX(-Math.PI / 2);
  const pcone = new THREE.ConeGeometry(4, 8, 3); pcone.rotateZ(-Math.PI / 2); pcone.translate(23, 0, 0);
  this.geo = { fan: fg, fanCar: fc, blob: blobG, ring, pring, pcone, beam: new THREE.CylinderGeometry(5, 5, 220, 12, 1, true).translate(0, 110, 0), oct: new THREE.OctahedronGeometry(6), coin: new THREE.CylinderGeometry(5, 5, 1.6, 14) };
  this.glowMat = (additive = true, soft = true) => new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 400 }, uA: { value: 1 } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uScale; uniform float uA;\nvoid main(){ vC=color; vA=alpha*uA; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=max(1.0,size*uScale/-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: (soft ? '#define SOFT\n' : '') + 'varying vec3 vC; varying float vA;\nvoid main(){ vec2 p=gl_PointCoord-0.5; float d=length(p)*2.0;\n#ifdef SOFT\n float a=pow(max(0.0,1.0-d),1.7);\n#else\n float a=smoothstep(1.0,0.7,d);\n#endif\n if(a<0.01) discard; gl_FragColor=vec4(vC,a*vA); }'
  });
};
R3.points = function (list, additive = true, soft = true) {
  const THREE = this.T3, n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  list.forEach((p, i) => { pos.set([p[0], p[1], p[2]], i * 3); const c = hexRGB(p[3]); col.set([c[0] / 255, c[1] / 255, c[2] / 255], i * 3); size[i] = p[4]; alpha[i] = p[5] ?? 1; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const m = new THREE.Points(g, this.glowMat(additive, soft)); m.frustumCulled = false; return m;
};

/* ---------- static world ---------- */
function MeshBuilder() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = [[], [], [], [], []]; this.v = 0; }
MeshBuilder.prototype.quad = function (a, b, c, d, n, uvs, col, grp) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  let vs = [a, b, c, d], us = uvs;
  if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { vs = [a, d, c, b]; us = [uvs[0], uvs[3], uvs[2], uvs[1]]; }
  for (let i = 0; i < 4; i++) { this.pos.push(vs[i][0], vs[i][1], vs[i][2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(us[i][0], us[i][1]); this.col.push(col.r, col.g, col.b); }
  const v = this.v; this.idx[grp].push(v, v + 1, v + 2, v, v + 2, v + 3); this.v += 4;
};
MeshBuilder.prototype.tri = function (a, b, c, col, grp) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
  for (const p of [a, b, c]) { this.pos.push(...p); this.nor.push(...n); this.uv.push(0, 0); this.col.push(col.r, col.g, col.b); }
  this.idx[grp].push(this.v, this.v + 1, this.v + 2); this.v += 3;
};
// a box from (x0, y0, z0) to (x1, y1, z1) in Three's axes; mode picks the wall texture mapping
MeshBuilder.prototype.box = function (x0, y0, z0, x1, y1, z1, cw, cr, grp, mode = 'none', ou = 0, ov = 0, roofGrp = 1, sides = 'all') {
  const uvw = (along0, along1, h0, h1) => {
    if (mode === 'win') return [[ou + along0 / 576, ov + h0 / 512], [ou + along1 / 576, ov + h0 / 512], [ou + along1 / 576, ov + h1 / 512], [ou + along0 / 576, ov + h1 / 512]];
    if (mode === 'rib') return [[along0 / 48, h0 / 48], [along1 / 48, h0 / 48], [along1 / 48, h1 / 48], [along0 / 48, h1 / 48]];
    if (mode === 'unit') return [[0, 0], [1, 0], [1, 1], [0, 1]];
    if (mode === 'stripe') return [[along0 / 40, 0], [along1 / 40, 0], [along1 / 40, 1], [along0 / 40, 1]];
    return [[0, 0], [0, 0], [0, 0], [0, 0]];
  };
  const w = x1 - x0, d = z1 - z0;
  if (sides === 'all' || sides === 'walls') {
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], uvw(x0, x1, y0, y1), cw, grp);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uvw(x0, x1, y0, y1), cw, grp);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uvw(z0, z1, y0, y1), cw, grp);
    this.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], uvw(z0, z1, y0, y1), cw, grp);
  }
  const ruv = mode === 'unit' ? [[0, 0], [1, 0], [1, 1], [0, 1]] : mode === 'stripe' ? [[x0 / 40, 0], [x1 / 40, 0], [x1 / 40, 1], [x0 / 40, 1]] : mode === 'rib' && roofGrp === grp ? [[x0 / 48, z0 / 48], [x1 / 48, z0 / 48], [x1 / 48, z1 / 48], [x0 / 48, z1 / 48]] : [[0, 0], [0, 0], [0, 0], [0, 0]];
  if (sides === 'all' || sides === 'top') this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], ruv, cr, roofGrp);
  return w * d;
};
MeshBuilder.prototype.pyramid = function (cx, cz, hw, hd, y0, y1, col, grp) {
  const p = [[cx - hw, y0, cz - hd], [cx + hw, y0, cz - hd], [cx + hw, y0, cz + hd], [cx - hw, y0, cz + hd]], top = [cx, y1, cz];
  for (let i = 0; i < 4; i++) this.tri(p[i], top, p[(i + 1) % 4], col, grp);
};
MeshBuilder.prototype.build = function (T3, mats) {
  if (!this.v) return null;
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.nor, 3));
  g.setAttribute('uv', new T3.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(this.col, 3));
  const all = []; let start = 0;
  this.idx.forEach((ix, i) => { if (!ix.length) return; for (const k of ix) all.push(k); g.addGroup(start, ix.length, i); start += ix.length; });
  g.setIndex(all); g.computeBoundingSphere();
  const m = new T3.Mesh(g, mats); m.castShadow = true; m.receiveShadow = true; return m;
};

R3.dispose = function (root) {
  root.traverse(o => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    if (o.material && !o.userData.sharedMat) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.userData.keep) return; if (m.map && m.map.userData.own) m.map.dispose(); m.dispose(); });
  });
};
R3.build = function (L) {
  const THREE = this.T3;
  if (this.scene) { this.clearChunks(); this.dispose(this.scene); }
  this.chunks.clear(); this.dyn.clear(); this.L = L; this.bldN = L.blds.length;
  for (const m of Object.values(this.mats)) m.userData.keep = true;
  for (const g of Object.values(this.geo)) g.userData.keep = true;
  const s = this.scene = new THREE.Scene();
  const amb = new THREE.Color(L.ambient);
  const bg = amb.clone().multiplyScalar(.22);
  s.background = bg; s.fog = new THREE.Fog(bg, 900, 2600);
  const sky = amb.clone().lerp(new THREE.Color('#9fb4ff'), .35);
  this.hemi = new THREE.HemisphereLight(sky, amb.clone().multiplyScalar(.4), L.kind === 'city' ? 1.05 : 1.15); s.add(this.hemi);
  const moon = this.moon = new THREE.DirectionalLight('#aebfff', .65);
  moon.shadow.mapSize.set(2048, 2048); const sc = moon.shadow.camera; sc.left = -900; sc.right = 900; sc.top = 900; sc.bottom = -900; sc.near = 10; sc.far = 3000; moon.shadow.bias = -.0015;
  s.add(moon); s.add(moon.target);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: this.outCol(L) }));
  base.position.set(L.w * T / 2, -1, L.h * T / 2); s.add(base);
  this.chunkGroup = new THREE.Group(); s.add(this.chunkGroup);
  const sp = this.shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(L.w * T + 2000, L.h * T + 2000).rotateX(-Math.PI / 2), this.mats.shadow);
  sp.position.set(L.w * T / 2, .6, L.h * T / 2); sp.receiveShadow = true; sp.userData.sharedMat = true; s.add(sp);
  this.staticGroup = new THREE.Group(); s.add(this.staticGroup);
  this.buildStatic(L);
  this.buildDecor(L);
  this.dynGroup = new THREE.Group(); s.add(this.dynGroup);
  this.carSpot = new THREE.SpotLight('#fff0cc', 900, 520, .5, .6, 1.2); this.carSpot.visible = false; s.add(this.carSpot); s.add(this.carSpot.target);
  this.buildFx();
  this.applied = null; this.applyQuality(true);
};
R3.outCol = function (L) {
  const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d');
  paintTile(g, L, -50, -50, 0, 0, L.outT); const d = g.getImageData(0, 0, 1, 1).data;
  const a = hexRGB(L.ambient); const col = new this.T3.Color(); col.setRGB(d[0] * a[0] / 65025, d[1] * a[1] / 65025, d[2] * a[2] / 65025, this.T3.SRGBColorSpace); return col;
};
R3.buildStatic = function (L) {
  const THREE = this.T3, mb = new MeshBuilder(), neon = new MeshBuilder(), fence = new MeshBuilder();
  const C = c => new THREE.Color(c), halos = [], beacons = [];
  for (const b of L.blds) {
    const x0 = b.x, z0 = b.y, x1 = b.x + b.w, z1 = b.y + b.h, h = b.z, cw = C(b.col), cr = C(b.cR);
    switch (b.roof) {
      case 'rail': { const t = 2.6, vert = b.vert != null ? b.vert : b.h > b.w; if (vert) { const cx = (x0 + x1) / 2; mb.box(cx - t, 0, z0, cx + t, h, z1, cw, cw, 1); } else { const cz = (z0 + z1) / 2; mb.box(x0, 0, cz - t, x1, h, cz + t, cw, cw, 1); } if (b.gate) { const cx = (x0 + x1) / 2; mb.box(cx - 3, 0, z0 + 6, cx + 3, h + 6, z0 + 12, cw, cw, 1); } break; }
      case 'fence': { const vert = b.vert != null ? b.vert : b.h > b.w, white = C('#ffffff'); if (vert) { const cx = (x0 + x1) / 2; fence.quad([cx, 0, z0], [cx, 0, z1], [cx, h, z1], [cx, h, z0], [1, 0, 0], [[z0 / 64, 0], [z1 / 64, 0], [z1 / 64, h / 64], [z0 / 64, h / 64]], white, 0); for (let z = z0; z <= z1; z += 80) mb.box(cx - 1.5, 0, z - 1.5, cx + 1.5, h + 2, z + 1.5, C('#7d8590'), C('#7d8590'), 1); } else { const cz = (z0 + z1) / 2; fence.quad([x0, 0, cz], [x1, 0, cz], [x1, h, cz], [x0, h, cz], [0, 0, 1], [[x0 / 64, 0], [x1 / 64, 0], [x1 / 64, h / 64], [x0 / 64, h / 64]], white, 0); for (let x = x0; x <= x1; x += 80) mb.box(x - 1.5, 0, cz - 1.5, x + 1.5, h + 2, cz + 1.5, C('#7d8590'), C('#7d8590'), 1); } break; }
      case 'tent': mb.pyramid((x0 + x1) / 2, (z0 + z1) / 2, b.w / 2, b.h / 2, 0, h, cw, 1); break;
      case 'container': mb.box(x0 + 1, 0, z0 + 1, x1 - 1, h, z1 - 1, cw, cr, 2, 'rib', 0, 0, 2); if (h > 60) { const m = C('#000000'); mb.box(x0 + .5, h / 2 - .8, z0 + .5, x1 - .5, h / 2 + .8, z1 - .5, m, m, 1, 'none', 0, 0, 1, 'walls'); } break;
      case 'crate': mb.box(x0 + 2, 0, z0 + 2, x1 - 2, h, z1 - 2, C('#b98b55'), C('#b98b55'), 3, 'unit', 0, 0, 3); break;
      case 'stall': { const col = C(b.col); mb.box(x0 + 3, 0, z0 + 3, x1 - 3, h - 6, z1 - 3, C('#7a5a3a'), C('#9a7a50'), 1); mb.box(x0, h - 6, z0, x1, h, z1, col, col, 4, 'stripe', 0, 0, 4); break; }
      case 'bed': mb.box(x0 + 2, 0, z0 + 2, x1 - 2, h, z1 - 2, C('#e9e4da'), C('#f3efe7'), 1); mb.box(x0 + 4, h, z0 + 4, x0 + 18, h + 4, z1 - 4, C('#c9d6e6'), C('#c9d6e6'), 1); break;
      case 'desk': mb.box(x0 + 2, 0, z0 + 2, x1 - 2, h, z1 - 2, C('#5a3b26'), C('#6e4a2f'), 1); break;
      case 'sofa': mb.box(x0 + 3, 0, z0 + 3, x1 - 3, h, z1 - 3, cw, C(shade(b.col, 1.15)), 1); break;
      case 'cabin': mb.box(x0, 0, z0, x1, h, z1, cw, C('#d9d6ce'), 1); break;
      case 'wall': mb.box(x0, 0, z0, x1, h, z1, cw, cr, 1); break;
      default: {
        const winOK = (b.win || b.roof === 'souk') && h > 40;
        mb.box(x0, 0, z0, x1, h, z1, cw, cr, winOK ? 0 : 1, winOK ? 'win' : 'none', hash(b.id, 1, L.seed), Math.floor(hash(b.id, 2, L.seed) * 8) / 32);
        if (b.roof === 'flat') { mb.box(x0 + 2, h, z0 + 2, x1 - 2, h + 3, z0 + 5, cw, cw, 1); mb.box(x0 + 2, h, z1 - 5, x1 - 2, h + 3, z1 - 2, cw, cw, 1); const n = 1 + (hash(b.id, 1) * 3 | 0); for (let i = 0; i < n; i++) { const u = .2 + hash(b.id, i, 2) * .55, v = .2 + hash(b.id, i, 3) * .55, ax = x0 + u * b.w, az = z0 + v * b.h; const gc = C('#8b9097'); mb.box(ax - 6, h, az - 5, ax + 6, h + 8, az + 5, gc, C('#9aa0a7'), 1); } }
        if (b.roof === 'glass' || b.roof === 'spire') { const ic = C(shade(b.col, .7)); mb.box(x0 + 6, h, z0 + 6, x1 - 6, h + 2, z1 - 6, ic, ic, 1); }
        if (b.roof === 'spire') { mb.pyramid((x0 + x1) / 2, (z0 + z1) / 2, b.w * .32, b.h * .32, h, h + 260, C('#9fb3c9'), 1); beacons.push([(x0 + x1) / 2, h + 262, (z0 + z1) / 2, '#ff3b3b', 70]); }
        if (b.roof === 'terminal') for (let x = x0 + 20; x < x1 - 20; x += 40) mb.box(x, h, z0 + 12, x + 12, h + 3, z1 - 12, C('#9fc7e0'), C('#bfe0f0'), 1);
        if (b.beacon) beacons.push([(x0 + x1) / 2, h + 4, (z0 + z1) / 2, '#ff4040', 40]);
      }
    }
    if (b.trim) {
      const tc = C(b.trim), t = 2.2, y = b.z;
      neon.box(x0 - t, y - t, z0 - t, x1 + t, y + t, z0 + t, tc, tc, 0, 'none', 0, 0, 0); neon.box(x0 - t, y - t, z1 - t, x1 + t, y + t, z1 + t, tc, tc, 0, 'none', 0, 0, 0);
      neon.box(x0 - t, y - t, z0, x0 + t, y + t, z1, tc, tc, 0, 'none', 0, 0, 0); neon.box(x1 - t, y - t, z0, x1 + t, y + t, z1, tc, tc, 0, 'none', 0, 0, 0);
      for (let x = x0; x <= x1; x += 26) { halos.push([x, y, z0, b.trim, 26, .4]); halos.push([x, y, z1, b.trim, 26, .4]); }
    }
  }
  const M = this.mats;
  const m1 = mb.build(THREE, [M.win, M.plain, M.rib, M.crate, M.stripe]); if (m1) { m1.userData.sharedMat = true; this.staticGroup.add(m1); }
  const m2 = neon.build(THREE, [M.neon]); if (m2) { m2.castShadow = false; m2.userData.sharedMat = true; this.staticGroup.add(m2); }
  const m3 = fence.build(THREE, [M.fence]); if (m3) { m3.castShadow = false; m3.userData.sharedMat = true; this.staticGroup.add(m3); }
  if (halos.length) this.staticGroup.add(this.points(halos));
  this.beacons = beacons.length ? this.points(beacons) : null; if (this.beacons) this.staticGroup.add(this.beacons);
};
R3.rebuildStatic = function (L) {
  this.dispose(this.staticGroup); this.scene.remove(this.staticGroup);
  this.staticGroup = new this.T3.Group(); this.scene.add(this.staticGroup); this.buildStatic(L); this.bldN = L.blds.length;
};
R3.buildDecor = function (L) {
  const THREE = this.T3, all = [];
  for (const arr of L.dgrid.values()) all.push(...arr); all.push(...L.big);
  const g = this.decorGroup = new THREE.Group(); this.scene.add(g);
  const by = t => all.filter(d => d.t === t);
  const lamb = c => new THREE.MeshLambertMaterial({ color: c });
  const basic = c => new THREE.MeshBasicMaterial({ color: c });
  const inst = (geo, mat, list, fn) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); list.forEach((d, i) => { fn(d, p, q, s); m4.compose(p, q, s); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; im.castShadow = true; g.add(im); return im; };
  const up = new THREE.Vector3(0, 1, 0), halos = [];
  // palms and trees
  const palms = by('palm'), trees = by('tree');
  const trunk = new THREE.CylinderGeometry(1.6, 2.6, 48, 6).translate(0, 24, 0);
  const crownParts = []; for (let i = 0; i < 7; i++) { const f = new THREE.BoxGeometry(22, 1.2, 6).translate(11, 0, 0); f.rotateZ(-.32); f.rotateY(i / 7 * Math.PI * 2); crownParts.push(f); }
  const crown = mergeGeos(THREE, crownParts).translate(0, 48, 0);
  inst(trunk, lamb('#6b5236'), palms, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, d.r || 0); s.setScalar(d.s); });
  inst(crown, lamb('#2f6a33'), palms, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, d.r || 0); s.setScalar(d.s); });
  inst(new THREE.CylinderGeometry(2, 3, 24, 6).translate(0, 12, 0), lamb('#5a4430'), trees, (d, p, q, s) => { p.set(d.x, 0, d.y); q.identity(); s.setScalar(d.s); });
  inst(new THREE.IcosahedronGeometry(17, 0).translate(0, 34, 0), lamb('#2f5a2d'), trees, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, d.s * 3); s.setScalar(d.s); });
  // street lamps and floodlights
  const lamps = by('lamp');
  inst(new THREE.BoxGeometry(2.4, 36, 2.4).translate(0, 18, 0), lamb('#4a4d55'), lamps, (d, p, q, s) => { p.set(d.x, 0, d.y); q.identity(); s.setScalar(1); });
  inst(new THREE.BoxGeometry(12, 2, 4).translate(6, 36, 0), lamb('#4a4d55'), lamps, (d, p, q, s) => { p.set(d.x, 0, d.y); q.setFromAxisAngle(up, -d.a); s.setScalar(1); });
  for (const d of lamps) halos.push([d.x + Math.cos(d.a) * 11, 34, d.y + Math.sin(d.a) * 11, d.col || '#ffb35c', 46, .85]);
  const floods = by('flood');
  inst(new THREE.CylinderGeometry(2.5, 3.5, 120, 6).translate(0, 60, 0), lamb('#555a63'), floods, (d, p, q, s) => { p.set(d.x, 0, d.y); q.identity(); s.setScalar(1); });
  inst(new THREE.BoxGeometry(26, 8, 12).translate(0, 122, 0), lamb('#2a2d33'), floods, (d, p, q, s) => { p.set(d.x, 0, d.y); q.identity(); s.setScalar(1); });
  for (const d of floods) halos.push([d.x, 118, d.y, '#eaf2ff', 110, 1]);
  // rocks
  inst(new THREE.DodecahedronGeometry(1, 0), lamb('#6b5a47'), by('rock'), (d, p, q, s) => { p.set(d.x, d.r * .2, d.y); q.setFromAxisAngle(up, d.a * 5); s.set(d.r, d.r * .55, d.r * .8); });
  // cranes
  for (const d of by('crane')) {
    const cg = new THREE.Group(), y = 150, mat = lamb('#d99a33');
    for (const [x, z] of [[0, -14], [d.w, -14], [0, 14], [d.w, 14]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(6, y, 6).translate(0, y / 2, 0), mat); leg.position.set(x, 0, z); cg.add(leg); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(d.w + 220, 10, 12), mat); beam.position.set((d.w + 120) / 2, y + 5, -14); cg.add(beam);
    const beam2 = beam.clone(); beam2.position.z = 14; cg.add(beam2);
    const tr = new THREE.Mesh(new THREE.BoxGeometry(22, 14, 40), lamb('#3a3d44')); tr.position.set(d.w / 2, y - 6, 0); cg.add(tr); d._tr = tr;
    cg.position.set(d.x, 0, d.y); cg.traverse(o => { o.castShadow = true; }); g.add(cg);
    halos.push([d.x + d.w / 2, y + 14, d.y, '#ff4040', 40, .9]);
  }
  // planes
  for (const d of by('plane')) {
    const pg = new THREE.Group(), wm = lamb('#e8eaee');
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(8, 7, 160, 12).rotateZ(Math.PI / 2), wm); fus.position.y = 14; pg.add(fus);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(8, 12, 8).scale(1.6, 1, 1), wm); nose.position.set(80, 14, 0); pg.add(nose);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(34, 2.5, 136), wm); wing.position.set(-6, 11, 0); pg.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(16, 2, 50), wm); tail.position.set(-70, 16, 0); pg.add(tail);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(18, 26, 2.5), lamb('#b8344a')); fin.position.set(-70, 30, 0); pg.add(fin);
    for (const z of [-34, 34]) { const en = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 16, 10).rotateZ(Math.PI / 2), lamb('#9aa0aa')); en.position.set(2, 6, z); pg.add(en); }
    pg.position.set(d.x, 0, d.y); pg.rotation.y = -d.a; pg.scale.setScalar(d.s); pg.traverse(o => { o.castShadow = true; }); g.add(pg);
  }
  // boats
  for (const d of by('boat')) {
    const L2 = d.L, W2 = d.W || L2 * .32, hullH = Math.min(26, 6 + L2 * .03);
    const sh = new THREE.Shape(); sh.moveTo(L2 / 2, 0); sh.quadraticCurveTo(L2 * .2, -W2 / 2, -L2 / 2, -W2 / 2.2); sh.lineTo(-L2 / 2, W2 / 2.2); sh.quadraticCurveTo(L2 * .2, W2 / 2, L2 / 2, 0);
    const hull = new THREE.ExtrudeGeometry(sh, { depth: hullH, bevelEnabled: false }).rotateX(-Math.PI / 2);
    const bg = new THREE.Group(), hm = new THREE.Mesh(hull, lamb(d.col || '#e9e6df')); hm.position.y = -4; bg.add(hm);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L2 * .6, 2, W2 * .6), lamb(d.deck || '#8a5d3b')); deck.position.set(-L2 * .1, hullH - 3, 0); bg.add(deck);
    if (d.roofc) { const cab = new THREE.Mesh(new THREE.BoxGeometry(L2 * .35, Math.min(18, hullH), W2 * .64), lamb(d.roofc)); cab.position.set(-L2 * .07, hullH + 5, 0); bg.add(cab); }
    bg.position.set(d.x, 0, d.y); bg.rotation.y = -d.a; bg.traverse(o => { o.castShadow = true; }); g.add(bg);
    if (d.lit) halos.push([d.x + Math.cos(d.a) * L2 * .3, hullH + 8, d.y + Math.sin(d.a) * L2 * .3, '#ffe2a8', 34, .8]);
  }
  // string lights
  const wires = [];
  for (const d of by('string')) { const z = d.z || 40; d.pts.forEach(([x, y], i) => { halos.push([x, z, y, d.cols[i % d.cols.length], 13, .95]); if (i) { const [px, py] = d.pts[i - 1]; wires.push(px, z + 1, py, x, z + 1, y); } }); }
  if (wires.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); g.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#1e1a16' }))); }
  // awnings
  const aw = new MeshBuilder();
  for (const d of by('awning')) { const c = new THREE.Color(d.col); aw.box(d.x, 26, d.y, d.x + d.w, 28, d.y + d.h, c, c, 4, 'stripe', 0, 0, 4); }
  const am = aw.build(THREE, [null, null, null, null, this.mats.stripe]); if (am) { am.userData.sharedMat = true; g.add(am); }
  // fountains
  for (const d of by('fountain')) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(d.r + 6, d.r + 8, 8, 28), lamb('#b9b2a4')); f.position.set(d.x, 4, d.y); g.add(f);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(d.r, d.r, 1, 28), basic('#2f8fb8')); w.position.set(d.x, 8.2, d.y); g.add(w);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 22, 10), lamb('#c9c2b4')); p.position.set(d.x, 11, d.y); g.add(p);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; halos.push([d.x + Math.cos(a) * d.r * .7, 10, d.y + Math.sin(a) * d.r * .7, '#9fe8ff', 22, .8]); }
    halos.push([d.x, 30, d.y, '#bff2ff', 40, .7]);
  }
  // fires
  this.fires = []; this.fireLights = [];
  for (const d of by('fire')) {
    const logs = new THREE.Mesh(new THREE.CylinderGeometry(13, 14, 4, 10), lamb('#3a2a1e')); logs.position.set(d.x, 2, d.y); g.add(logs);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(8, 26, 7), new THREE.MeshBasicMaterial({ color: '#ff9a3a', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); fl.position.set(d.x, 15, d.y); g.add(fl);
    const pl = new THREE.PointLight('#ff9a40', 90, 420, 1.3); pl.position.set(d.x, 40, d.y); g.add(pl);
    this.fires.push(fl); this.fireLights.push(pl);
    halos.push([d.x, 18, d.y, '#ffb35c', 120, .7]);
  }
  // signs
  for (const d of by('sign')) {
    const c = this.canvas(256, 64, gg => { gg.font = '800 34px Barlow, sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.shadowColor = d.col; gg.shadowBlur = 14; gg.fillStyle = d.col; gg.fillText(d.text, 128, 33); gg.shadowBlur = 0; gg.fillStyle = '#ffffff'; gg.fillText(d.text, 128, 33); });
    const t = this.ctex(c); t.userData.own = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
    const s = (d.size || 14) / 14; sp.scale.set(118 * s, 29.5 * s, 1); sp.position.set(d.x, (d.z || 34) + 8, d.y); g.add(sp);
    d._sp = sp;
  }
  // safes, bags, rugs, mats, dunes and parking lines are painted into the ground
  if (halos.length) g.add(this.points(halos));
};
function mergeGeos(THREE, list) {
  const pos = [], nor = [], idx = []; let off = 0;
  for (const g0 of list) { const g = g0.index ? g0 : g0; const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); } const ix = g.index ? g.index.array : [...Array(p.length / 3).keys()]; for (const k of ix) idx.push(k + off); off += p.length / 3; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setIndex(idx); return m;
}

/* ---------- ground: the 2.5D painter's tiles with the static lights baked in ---------- */
R3.chunkRes = function () { return [320, 512, 640][this.quality().lvl]; };
R3.clearChunks = function () { for (const m of this.chunks.values()) { this.chunkGroup.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } this.chunks.clear(); };
R3.groundChunk = function (L, cx, cy) {
  const key = cx + ',' + cy; let m = this.chunks.get(key);
  if (m) { m.userData.used = performance.now(); return m; }
  const THREE = this.T3, N = CH * T, res = this.chunkRes(), k = res / N;
  const base = this.canvas(res, res, g => {
    g.scale(k, k);
    const tx0 = cx * CH, ty0 = cy * CH;
    for (let ty = ty0; ty < ty0 + CH; ty++) for (let tx = tx0; tx < tx0 + CH; tx++) paintTile(g, L, tx, ty, (tx - tx0) * T, (ty - ty0) * T, L.get(tx, ty));
    paintMarks(g, L, tx0, ty0);
    g.translate(-cx * N, -cy * N);
    const vb = { x0: cx * N - 200, x1: cx * N + N + 200, y0: cy * N - 200, y1: cy * N + N + 200 };
    L.inView(L.dgrid, vb, d => { if (['dune', 'park', 'rug', 'mat', 'bags', 'safe'].includes(d.t)) decoLowOne(g, d); });
  });
  const light = this.canvas(res, res, g => {
    g.fillStyle = L.ambient; g.fillRect(0, 0, res, res);
    g.scale(k, k); g.translate(-cx * N, -cy * N); g.globalCompositeOperation = 'lighter';
    const seen = new Set();
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = L.lgrid.get((cx + i) + ',' + (cy + j)); if (a) for (const l of a) { if (seen.has(l)) continue; seen.add(l); g.globalAlpha = Math.min(1, l.a); g.drawImage(lightSprite(l.col), l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); } }
  });
  const bg = base.getContext('2d'); bg.globalCompositeOperation = 'multiply'; bg.drawImage(light, 0, 0);
  bg.globalCompositeOperation = 'lighter'; bg.globalAlpha = .12; bg.drawImage(light, 0, 0);
  const tex = this.ctex(base, false); tex.minFilter = THREE.LinearMipmapLinearFilter;
  m = new THREE.Mesh(new THREE.PlaneGeometry(N, N).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.set(cx * N + N / 2, 0, cy * N + N / 2); m.userData.used = performance.now();
  this.chunkGroup.add(m); this.chunks.set(key, m);
  if (this.chunks.size > 30) { let old = null, ok = null; for (const [k2, v] of this.chunks) if (!old || v.userData.used < old.userData.used) { old = v; ok = k2; } this.chunkGroup.remove(old); old.geometry.dispose(); old.material.map.dispose(); old.material.dispose(); this.chunks.delete(ok); }
  return m;
};
R3.updateGround = function (L) {
  const N = CH * T, r = this.camDist * 1.9, made = { n: 0 };
  const x0 = Math.floor((CAM.x - r) / N), x1 = Math.floor((CAM.x + r) / N), y0 = Math.floor((CAM.y - r * 1.15) / N), y1 = Math.floor((CAM.y + r * .6) / N);
  const want = [];
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { if (cx * N > L.w * T + N || cy * N > L.h * T + N || (cx + 1) * N < -N || (cy + 1) * N < -N) continue; want.push([cx, cy, Math.hypot((cx + .5) * N - CAM.x, (cy + .5) * N - CAM.y)]); }
  want.sort((a, b) => a[2] - b[2]);
  for (const [cx, cy] of want) { if (!this.chunks.has(cx + ',' + cy)) { if (made.n >= (this.chunks.size < 4 ? 9 : 2)) continue; made.n++; } this.groundChunk(L, cx, cy); }
};

/* ---------- moving things ---------- */
R3.buildFx = function () {
  const THREE = this.T3, s = this.scene;
  this.target = new THREE.Group(); const ring = new THREE.Mesh(this.geo.ring, this.mats.ring); ring.position.y = 1.2; this.target.add(ring); const beam = new THREE.Mesh(this.geo.beam, this.mats.beam); this.target.add(beam); this.target.visible = false; this.targetRing = ring; s.add(this.target);
  this.pring = new THREE.Group(); this.pring.add(new THREE.Mesh(this.geo.pring, this.mats.pring)); const pc = new THREE.Mesh(this.geo.pcone, this.mats.pring); pc.position.y = .5; this.pring.add(pc); this.pring.position.y = 1.4; s.add(this.pring);
  const mk = (n, add) => { const THREE2 = this.T3, g = new THREE2.BufferGeometry(); g.setAttribute('position', new THREE2.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE2.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('size', new THREE2.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('alpha', new THREE2.BufferAttribute(new Float32Array(n), 1)); g.setDrawRange(0, 0); const p = new THREE2.Points(g, this.glowMat(add, add)); p.frustumCulled = false; s.add(p); return p; };
  this.ptAdd = mk(700, true); this.ptNorm = mk(700, false); this.dynGlow = mk(400, true);
};
const RGBC = {};
function rgb01(h) { if (RGBC[h]) return RGBC[h]; const c = hexRGB(h); return RGBC[h] = [c[0] / 255, c[1] / 255, c[2] / 255]; }
R3.fillPoints = function (pts, list) {
  const g = pts.geometry, P3 = g.attributes.position.array, Cc = g.attributes.color.array, S = g.attributes.size.array, A = g.attributes.alpha.array, n = Math.min(list.length, S.length);
  for (let i = 0; i < n; i++) { const q = list[i]; P3[i * 3] = q[0]; P3[i * 3 + 1] = q[1]; P3[i * 3 + 2] = q[2]; const c = rgb01(q[3]); Cc[i * 3] = c[0]; Cc[i * 3 + 1] = c[1]; Cc[i * 3 + 2] = c[2]; S[i] = q[4]; A[i] = q[5]; }
  g.setDrawRange(0, n); for (const k of ['position', 'color', 'size', 'alpha']) g.attributes[k].needsUpdate = true;
};
const MATC = new Map();
R3.lam = function (c) { c = c || '#888888'; let m = MATC.get(c); if (!m) { m = new this.T3.MeshLambertMaterial({ color: c }); m.userData.keep = true; MATC.set(c, m); } return m; };
R3.pgeo = function () {
  if (this._pg) return this._pg; const THREE = this.T3;
  const k = g => { g.userData.keep = true; return g; };
  return this._pg = {
    torso: k(new THREE.BoxGeometry(10, 15, 16)), hips: k(new THREE.BoxGeometry(9, 5, 14)), leg: k(new THREE.BoxGeometry(5.5, 13, 5.5).translate(0, -6.5, 0)), arm: k(new THREE.BoxGeometry(4.5, 14, 4.5).translate(0, -6.5, 0)),
    head: k(new THREE.SphereGeometry(6.2, 12, 9)), hair: k(new THREE.SphereGeometry(6.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55)), scarf: k(new THREE.SphereGeometry(7.2, 12, 9)), face: k(new THREE.SphereGeometry(4.2, 10, 8)),
    cap: k(new THREE.CylinderGeometry(6.8, 6.8, 4, 12)), visor: k(new THREE.BoxGeometry(6, 1.2, 9)), beard: k(new THREE.BoxGeometry(3, 5, 8)), hood: k(new THREE.BoxGeometry(5, 8, 12)), vest: k(new THREE.BoxGeometry(10.6, 14, 16.6)),
    box: k(new THREE.BoxGeometry(9, 9, 12)), ring: k(new THREE.SphereGeometry(6.5, 12, 6, 0, Math.PI * 2, Math.PI * .35, Math.PI * .3))
  };
};
R3.person = function (p) {
  const THREE = this.T3, PG = this.pgeo(), L = p.look, M = c => this.lam(c);
  const hold = new THREE.Group(), body = new THREE.Group(); hold.add(body);
  const sh = new THREE.Mesh(this.geo.blob, this.mats.blob); sh.scale.set(30, 1, 30); sh.position.y = .8; hold.add(sh);
  const add = (geo, col, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, M(col)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  add(PG.hips, L.legs, 0, 15, 0);
  const legs = [-4, 4].map(z => { const g = new THREE.Group(); g.position.set(0, 14, z); body.add(g); add(PG.leg, L.legs, 0, 0, 0, g); return g; });
  add(PG.torso, L.top, 0, 25, 0);
  if (L.vest) add(PG.vest, L.vest, -.5, 25, 0);
  if (L.hood) add(PG.hood, L.top2, -6.5, 31, 0);
  const arms = [-10.5, 10.5].map(z => { const g = new THREE.Group(); g.position.set(0, 31, z); body.add(g); add(PG.arm, L.top2 || L.top, 0, 0, 0, g); return g; });
  const carry = add(PG.box, '#b08850', 8, 25, 0); carry.visible = false;
  add(PG.head, L.skin, .8, 38.5, 0);
  if (L.scarf) { add(PG.scarf, L.scarf, -.4, 38.5, 0); add(PG.face, L.skin, 4, 38.5, 0); }
  else if (L.cap) { add(PG.cap, L.cap, 0, 42, 0); add(PG.visor, L.cap, 6, 41, 0); }
  else if (L.bald) add(PG.ring, L.hair, 0, 38, 0);
  else { const h = add(PG.hair, L.hair, -.6, 39.2, 0); h.rotation.z = .35; }
  if (L.beard) add(PG.beard, L.hair, 5.4, 35.5, 0);
  this.dynGroup.add(hold);
  return { o: hold, body, legs, arms, carry };
};
R3.car = function (c) {
  const THREE = this.T3, k = c.kind, Lc = c.L, Wc = c.W, M = col => this.lam(col);
  const hold = new THREE.Group(), body = new THREE.Group(); hold.add(body);
  const sh = new THREE.Mesh(this.geo.blob, this.mats.blob); sh.scale.set(Lc * 1.35, 1, Wc * 1.8); sh.position.y = .7; hold.add(sh);
  const box = (w, h, d, col, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || M(col)); m.position.set(x, y, z); m.castShadow = true; body.add(m); return m; };
  const tall = k === 'van' ? 1 : 0, suv = k === 'suv' ? 1 : 0;
  box(Lc, 9, Wc, c.col, 0, 8.5, 0);
  if (k === 'van') { box(Lc * .72, 14, Wc * .96, '#dedbd3', -Lc * .12, 20, 0); box(Lc * .2, 9, Wc * .9, null, Lc * .3, 16, 0, this.mats.glass); }
  else if (k === 'pickup') { box(Lc * .32, 9, Wc * .9, null, Lc * .14, 17, 0, this.mats.glass); box(Lc * .3, 1.5, Wc * .86, shade(c.col, .85), Lc * .12, 22, 0); box(Lc * .44, 4, Wc * .9, '#2a2622', -Lc * .26, 14, 0); }
  else { box(Lc * (suv ? .62 : .5), suv ? 11 : 9, Wc * .86, null, -Lc * .04, suv ? 18 : 16.5, 0, this.mats.glass); box(Lc * (suv ? .56 : .42), 1.6, Wc * .8, k === 'taxi' ? '#c63b35' : shade(c.col, .88), -Lc * .06, suv ? 24 : 21.6, 0); }
  if (k === 'taxi') box(6, 3, 10, null, -2, 24, 0, this.mats.gold);
  let bar = null;
  if (k === 'police') { box(Lc - 6, 2.5, Wc + .4, '#1f6b46', 0, 9, 0); bar = [box(4, 3, Wc * .38, null, -2, 23, -Wc * .2, this.mats.dim), box(4, 3, Wc * .38, null, -2, 23, Wc * .2, this.mats.dim)]; }
  const wheel = new THREE.CylinderGeometry(4.6, 4.6, 3.4, 10).rotateX(Math.PI / 2);
  for (const [x, z] of [[Lc * .32, Wc / 2], [Lc * .32, -Wc / 2], [-Lc * .32, Wc / 2], [-Lc * .32, -Wc / 2]]) { const w = new THREE.Mesh(wheel, this.mats.tyre); w.position.set(x, 4.6, z); body.add(w); }
  for (const z of [-Wc * .32, Wc * .32]) box(1.5, 3, 4, null, Lc / 2 + .3, 9.5, z, this.mats.head);
  const tails = [-Wc * .32, Wc * .32].map(z => box(1.5, 3, 4.5, null, -Lc / 2 - .3, 10, z, this.mats.tailOff));
  const fan = new THREE.Mesh(this.geo.fanCar, this.mats.fanCar); fan.position.set(Lc / 2, 1.3, 0); fan.scale.set(300, 1, 300); body.add(fan);
  this.dynGroup.add(hold);
  if (tall) body.scale.y = 1;
  return { o: hold, body, tails, bar, fan };
};
R3.door = function (d) {
  const THREE = this.T3, g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(T, 34, 4).translate(T / 2, 17, 0), this.lam(d.locked ? '#5a2f2a' : d.col)); m.castShadow = true; g.add(m); this.dynGroup.add(g); return { o: g, m };
};
R3.sync = function (key, make, fn) { let e = this.dyn.get(key); if (!e) { e = make(); this.dyn.set(key, e); } this.seen.add(key); fn(e); };
R3.frameDyn = function (dt) {
  const THREE = this.T3; this.seen.clear();
  const people = [...G.guards, ...G.npcs]; if (P.mode === 'foot') people.push(P);
  const vb = viewBounds(500);
  const inV = o => o.x > vb.x0 && o.x < vb.x1 && o.y > vb.y0 && o.y < vb.y1;
  for (const p of people) {
    if (!inV(p)) continue;
    this.sync(p, () => this.person(p), e => {
      e.o.position.set(p.x, 0, p.y);
      const down = p.state === 'down';
      if (down) { e.body.rotation.set(0, -(p.da || 0), -Math.PI / 2); e.body.position.y = 8; for (const l of e.legs) l.rotation.z = 0; for (const a of e.arms) a.rotation.z = 0; }
      else {
        e.body.rotation.set(0, -p.a, 0); e.body.position.y = 0;
        const sw = Math.sin(p.phase) * Math.min(1, (p.speed || 0) / 70);
        e.legs[0].rotation.z = sw * .7; e.legs[1].rotation.z = -sw * .7; e.arms[0].rotation.z = -sw * .6; e.arms[1].rotation.z = sw * .6;
        e.body.position.y = Math.abs(sw) * 1.2;
        if (p === P && P.sneak) { e.body.scale.y = .86; } else e.body.scale.y = 1;
      }
      e.carry.visible = !!p.carry;
    });
    if (p.guard && p.flash && p.state !== 'down') this.sync('fan:' + p.idx, () => { const m = new THREE.Mesh(this.geo.fan, this.mats.fanG); this.dynGroup.add(m); return { o: m }; }, e => {
      const R = GD.R * (p.state === 'alert' ? 1.2 : 1); e.o.position.set(p.x + Math.cos(p.a) * 8, 1.6, p.y + Math.sin(p.a) * 8); e.o.rotation.y = -p.a; e.o.scale.set(R, 1, R);
      e.o.material = p.state === 'alert' ? this.mats.fanA : p.state === 'suspect' || p.state === 'search' ? this.mats.fanS : this.mats.fanG;
    });
  }
  let spotted = false;
  for (const c of G.cars) {
    if (!inV(c)) continue;
    this.sync(c, () => this.car(c), e => {
      e.o.position.set(c.x, 0, c.y); e.body.rotation.y = -c.a;
      const fv = c.fwd(); e.body.rotation.z = clamp(-fv / 3000, -.03, .03);
      const on = (G.time * 6 | 0) % 2;
      for (const t of e.tails) t.material = c.brakeT > 0 ? this.mats.tailOn : this.mats.tailOff;
      if (e.bar) { e.bar[0].material = c.siren && on ? this.mats.red : this.mats.dim; e.bar[1].material = c.siren && !on ? this.mats.blue : this.mats.dim; }
      e.fan.visible = !c.parked || c.siren;
      if (c === P.car && this.carSpot.visible) { spotted = true; const fx = Math.cos(c.a), fy = Math.sin(c.a); this.carSpot.position.set(c.x + fx * c.L * .4, 16, c.y + fy * c.L * .4); this.carSpot.target.position.set(c.x + fx * 260, 0, c.y + fy * 260); }
    });
  }
  if (this.carSpot) this.carSpot.intensity = spotted ? 900 : 0;
  for (const d of G.level.doors) this.sync(d, () => this.door(d), e => {
    e.o.position.set(d.vert ? d.x : d.x - T / 2, 0, d.vert ? d.y - T / 2 : d.y);
    const ang = d.open * Math.PI / 2 * (d.vert ? -1 : 1);
    e.o.rotation.y = -((d.vert ? Math.PI / 2 : 0) + ang);
    e.m.material = this.lam(d.locked ? '#5a2f2a' : d.col);
  });
  for (const it of G.items) {
    const vis = it.mark && (!it.cond || it.cond());
    this.sync(it, () => { const m = new THREE.Mesh(this.geo.oct, this.mats.gold); this.dynGroup.add(m); return { o: m }; }, e => { e.o.visible = vis; e.o.position.set(it.x, 30 + Math.sin(G.time * 3) * 4, it.y); e.o.rotation.y += dt * 2; });
  }
  for (const pk of G.pickups) this.sync(pk, () => { const m = new THREE.Mesh(this.geo.coin, this.mats.coin); this.dynGroup.add(m); return { o: m }; }, e => { e.o.position.set(pk.x, 4 + Math.sin(G.time * 4 + pk.x) * 1.5, pk.y); e.o.rotation.x = Math.PI / 2; e.o.rotation.z = G.time * 3; });
  for (const [k, e] of this.dyn) if (!this.seen.has(k)) { this.dynGroup.remove(e.o); if (e.o.isMesh && e.o.geometry && !e.o.geometry.userData.keep) e.o.geometry.dispose(); e.o.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.userData.keep && o.geometry !== this.geo.blob && o.geometry !== this.geo.fanCar) o.geometry.dispose(); }); this.dyn.delete(k); }
  // target marker and the player's ring
  const tg = G.target;
  this.target.visible = !!tg && !G.scene;
  if (tg) { this.target.position.set(tg.x, 0, tg.y); const s = tg.r * (.92 + .08 * Math.sin(G.time * 3)); this.targetRing.scale.set(s, 1, s); this.targetRing.rotation.y = G.time * .6; }
  this.pring.visible = P.mode === 'foot' && !G.scene;
  this.pring.position.x = P.x; this.pring.position.z = P.y; this.pring.rotation.y = -P.a;
  this.mats.pring.color.set(P.sneak ? '#a08cff' : '#3fe0d0');
  // particles, item glows, car lamps and coins in flight
  const add = [], norm = [], glowL = [];
  for (const p of PT) { const t = p.l / p.L, s = lerp(p.s, p.s2 || p.s, t) * 2.6; const h = p.add ? 8 + t * 6 : 6 + t * 34; (p.add ? add : norm).push([p.x, h, p.y, p.c, s * (p.add ? 1.6 : 1), p.a * (1 - t)]); }
  this.fillPoints(this.ptAdd, add); this.fillPoints(this.ptNorm, norm);
  for (const it of G.items) if (it.mark && (!it.cond || it.cond())) glowL.push([it.x, 30, it.y, '#ffd36a', 60 + 10 * Math.sin(G.time * 4), .9]);
  for (const c of G.cars) {
    if (!inV(c) || (c.parked && !c.siren)) continue; const fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx;
    for (const s of [-1, 1]) { glowL.push([c.x + fx * c.L / 2 + rx * s * c.W * .32, 10, c.y + fy * c.L / 2 + ry * s * c.W * .32, '#fff2cc', 26, .9]); glowL.push([c.x - fx * c.L / 2 + rx * s * c.W * .32, 10, c.y - fy * c.L / 2 + ry * s * c.W * .32, '#ff2020', c.brakeT > 0 ? 30 : 16, .9]); }
    if (c.siren) glowL.push([c.x, 26, c.y, (G.time * 6 | 0) % 2 ? '#ff3030' : '#4070ff', 90, 1]);
  }
  for (const t of G.throws) glowL.push([lerp(t.x0, t.x1, t.t), 10 + Math.sin(t.t * Math.PI) * 50, lerp(t.y0, t.y1, t.t), '#ffe6a0', 26, 1]);
  this.fillPoints(this.dynGlow, glowL);
  if (this.beacons) this.beacons.material.uniforms.uA.value = (G.time * 1.2 % 1) < .55 ? 1 : .15;
  if (this.fires) for (const f of this.fires) { const k = 1 + Math.sin(G.time * 13) * .1 + Math.sin(G.time * 7) * .08; f.scale.set(k, k * (1 + Math.sin(G.time * 9) * .15), k); }
  if (this.fireLights) for (const l of this.fireLights) l.intensity = 80 + Math.sin(G.time * 11) * 15;
};

/* ---------- camera, frame and overlays ---------- */
R3.camera = function () {
  const cam = this.cam, pitch = 60 * deg, tanV = Math.tan(cam.fov / 2 * deg), tanH = tanV * cam.aspect;
  const d = V.W < V.H ? (CAM.view / 2) / tanH : (CAM.view / 2) / tanV * .92;
  this.camDist = d;
  const tx = CAM.x + CAM.sx, ty = CAM.y + CAM.sy;
  cam.position.set(tx, d * Math.sin(pitch), ty + d * Math.cos(pitch)); cam.lookAt(tx, 0, ty);
  cam.near = Math.max(5, d * .15); cam.far = d * 4.5; cam.updateProjectionMatrix();
  this.scene.fog.near = d * 1.25; this.scene.fog.far = d * 3.4;
  this.moon.position.set(tx - 500, 1400, ty - 700); this.moon.target.position.set(tx, 0, ty);
  const sc = this.moon.shadow.camera, ext = Math.min(1400, d * 1.4); sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix();
};
const _v3 = { v: null };
R3.toScreen = function (x, h, y) { const v = _v3.v || (_v3.v = new this.T3.Vector3()); v.set(x, h, y).project(this.cam); return [(v.x + 1) / 2 * V.W, (1 - v.y) / 2 * V.H, v.z < 1]; };
R3.frame = function (dt) {
  const L = G.level;
  if (this.L !== L) this.build(L);
  else if (this.bldN !== L.blds.length) this.rebuildStatic(L);
  this.applyQuality();
  this.camera();
  this.updateGround(L);
  this.frameDyn(dt);
  for (const m of [this.ptAdd, this.ptNorm, this.dynGlow, this.beacons, ...this.staticGroup.children.filter(o => o.isPoints), ...this.decorGroup.children.filter(o => o.isPoints)]) if (m && m.material.uniforms) m.material.uniforms.uScale.value = this.rnd.domElement.height / (2 * Math.tan(this.cam.fov / 2 * deg));
  // see-through hole around the player: anything nearer the camera than Leo is dithered away there
  const f = focusObj(), pr = this.rnd.getPixelRatio();
  const [sx, sy, front] = this.toScreen(f.x, 20, f.y);
  if (front) {
    this.U.uPS.value.set(sx * pr, (V.H - sy) * pr); this.U.uPR.value = Math.min(V.W, V.H) * (P.mode === 'car' ? .1 : .085) * pr;
    const v = new this.T3.Vector3(f.x, 20, f.y).applyMatrix4(this.cam.matrixWorldInverse); this.U.uPZ.value = -v.z;
  } else this.U.uPR.value = 0;
  this.rnd.render(this.scene, this.cam);
  this.overlay();
  this.govern(dt);
};
R3.overlay = function () {
  const c = this.octx, d = this.ovd; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.ov.width, this.ov.height); c.setTransform(d, 0, 0, d, 0, 0);
  if (!G.scene) for (const g of G.guards) {
    if (g.state === 'down') continue; const [x, y, ok] = this.toScreen(g.x, 52, g.y); if (!ok || x < -20 || y < -20 || x > V.W + 20 || y > V.H + 20) continue;
    if (g.state === 'alert') { c.fillStyle = '#ff4d4d'; c.font = '900 24px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText('!', x, y); continue; }
    if (g.sus > .02 || g.state === 'suspect' || g.state === 'search') {
      const v = Math.min(1, g.sus); c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(x, y, 10, 0, TAU); c.stroke();
      c.strokeStyle = v > .6 ? '#ff7a4d' : '#ffd23f'; c.beginPath(); c.arc(x, y, 10, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(v, g.state === 'search' ? 1 : .05)); c.stroke();
      c.fillStyle = '#ffd23f'; c.font = '800 13px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + 1); c.textBaseline = 'alphabetic';
    }
  }
  if (G.prompt && G.prompt.hot) { const g = G.guards.find(q => dist(q.x, q.y, P.x, P.y) < 40 && q.state !== 'down'); if (g) { const [x, y] = this.toScreen(g.x, 20, g.y); c.strokeStyle = 'rgba(255,90,90,.85)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.stroke(); } }
  if (G.hold) { const [x, y] = this.toScreen(P.x, 60, P.y), f = G.hold.t / G.hold.item.hold; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.stroke(); c.strokeStyle = '#ffd36a'; c.beginPath(); c.arc(x, y, 12, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke(); }
  if (G.target && !G.scene) {
    let [sx, sy, ok] = this.toScreen(G.target.x, 0, G.target.y); const m = 46;
    if (!ok) { sx = V.W - sx; sy = V.H * 2; }
    if (sx < m || sy < m || sx > V.W - m || sy > V.H - m) {
      const cx = V.W / 2, cy = V.H / 2, a = Math.atan2(sy - cy, sx - cx), r = Math.min((V.W / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (V.H / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
      const ax = cx + Math.cos(a) * r, ay = cy + Math.sin(a) * r;
      c.save(); c.translate(ax, ay); c.rotate(a); c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -10); c.lineTo(-3, 0); c.lineTo(-8, 10); c.closePath(); c.fill(); c.restore();
      const f = focusObj(); c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '600 12px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText(Math.round(dist(f.x, f.y, G.target.x, G.target.y) / 10) + ' m', ax - Math.cos(a) * 26, ay - Math.sin(a) * 26 + 4);
    }
  }
  if (P.mode === 'foot' && G.guards.some(g => g.state === 'alert')) { c.fillStyle = `rgba(255,40,40,${.08 + .05 * Math.sin(G.time * 8)})`; c.fillRect(0, 0, V.W, V.H); }
};

addEventListener('resize', () => R3.resize());
