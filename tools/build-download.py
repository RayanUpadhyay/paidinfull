#!/usr/bin/env python3
"""Build the Part 1 download: one self-contained HTML file that runs by double-clicking it.

Every script is inlined (Part 2 is replaced by tools/part2-stub.js), Three.js goes into an
inline module, and the manifest and service worker are left out. Usage:

    python3 tools/build-download.py [out.html]   # default: dist/paid-in-full.html
"""
import base64, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'paid-in-full.html')
read = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
safe = lambda js: js.replace('</script', '<\\/script')

html = read('index.html')
html = re.sub(r'\s*<link rel="manifest"[^>]*>', '', html)
html = re.sub(r'\s*<link rel="apple-touch-icon"[^>]*>', '', html)
icon = base64.b64encode(open(os.path.join(ROOT, 'icons', 'icon-192.png'), 'rb').read()).decode()
html = re.sub(r'<link rel="icon"[^>]*>', f'<link rel="icon" type="image/png" href="data:image/png;base64,{icon}">', html)

# no trace of Part 2: its menu entry and its credits
html = re.sub(r'\s*<button class="mbtn p2b"[^>]*>.*?</button>', '', html)
html = re.sub(r'\s*<(div|p) class="[^"]*\bp2o\b[^"]*">.*?</\1>', '', html, flags=re.S)
assert 'Borrowed' not in html and 'Asha' not in html, 'Part 2 text left in the page'

def inline(m):
    src = m.group(1)
    js = read('tools/part2-stub.js') if src == 'js/part2.js' else read(src)
    return '<script>\n' + safe(js) + '\n</script>'
html = re.sub(r'<script src="(js/[a-z0-9]+\.js)"></script>', inline, html)
for old in [r"<br>Part 2: <kbd>Tab</kbd> switch Leo and Traveller · <kbd>V</kbd> scan",
            r", taken: ['Taken', 'Brine reached you. He walks, he never runs: keep a door with a clean name over it between you.'], drowned: ['Drowned', 'The water got too high. Keep moving and get everyone to the courtyard.']"]:
    assert old in html, old[:40]
    html = html.replace(old, '')
html = html.replace("P2.who === 'leo' ? 'Leo' : 'Traveller'", "'Leo'")
assert not re.search(r'Asha|Brine|Borrowed', html), 'Part 2 text left in the page'

three = read('vendor/three-0.187.0.min.js')
m = list(re.finditer(r'export\s*\{([^}]*)\}\s*;?', three))
assert m, 'no export list in the Three.js bundle'
pairs = []
for part in m[-1].group(1).split(','):
    a, _, b = part.strip().partition(' as ')
    pairs.append(f'{(b or a).strip()}:{a.strip()}')
three = three[:m[-1].start()] + 'const THREE={' + ','.join(pairs) + '};' + three[m[-1].end():]
lic = '/* Three.js r187 (threejs.org), MIT licence, Copyright 2010-2026 three.js authors */\n'
module = ('<script type="module">\n' + lic + safe(three) +
          '\ntry { R3.init(THREE); } catch (e) { console.warn("3D unavailable", e); R3.fail(e); }\n</script>')
html, n = re.subn(r'<script type="module">.*?</script>', lambda _: module, html, count=1, flags=re.S)
assert n == 1, 'module script not found'

os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(html)
print(out, round(len(html.encode()) / 1e6, 2), 'MB')
