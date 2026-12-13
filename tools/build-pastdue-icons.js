// Render Past Due's icons from pastdue/icons/icon.svg: the web app's PNGs and the Android flavour's launcher icons.
//   NODE_PATH=$(npm root -g) node tools/build-pastdue-icons.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), svg = fs.readFileSync(path.join(ROOT, 'pastdue/icons/icon.svg'), 'utf8');
// "safe" icons keep the door inside the middle 80%, for masks that crop the edges (maskable, Android's adaptive icon)
const safe = svg.replace('<g id="door">', '<g id="door" transform="translate(256 270) scale(.78) translate(-256 -270)">');
const RES = path.join(ROOT, 'android/app/src/pastdue/res');
const out = [['pastdue/icons/icon-192.png', 192, svg], ['pastdue/icons/icon-512.png', 512, svg], ['pastdue/icons/icon-maskable-512.png', 512, safe], ['pastdue/icons/apple-touch-icon.png', 180, svg]];
[['mdpi', 48, 82], ['hdpi', 72, 123], ['xhdpi', 96, 164], ['xxhdpi', 144, 246], ['xxxhdpi', 192, 328]].forEach(([d, a, m]) => {
  out.push([path.join(RES, 'mipmap-' + d, 'ic_launcher.png'), a, svg], [path.join(RES, 'mipmap-' + d, 'ic_maskable.png'), m, safe]);
});
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [f, n, s] of out) {
    await p.setViewportSize({ width: n, height: n });
    await p.setContent('<style>*{margin:0}svg{display:block;width:' + n + 'px;height:' + n + 'px}</style>' + s);
    const file = path.isAbsolute(f) ? f : path.join(ROOT, f); fs.mkdirSync(path.dirname(file), { recursive: true });
    await p.screenshot({ path: file, omitBackground: false }); console.log(path.relative(ROOT, file), n);
  }
  await b.close();
})();
