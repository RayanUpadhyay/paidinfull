#!/usr/bin/env python3
"""Build a download: one self-contained HTML file that runs by double-clicking it.

Every script is inlined, Three.js goes into an inline module, and the manifest and service
worker are left out. The Part 1 download replaces Part 2 with tools/part2-stub.js and strips
every trace of it; --part2 builds the Part 2 download instead, the whole game with both parts.

    python3 tools/build-download.py [out.html]            # default: dist/paid-in-full.html
    python3 tools/build-download.py --part2 [out.html]    # default: dist/paid-in-full-part2.html
    python3 tools/build-download.py --pastdue [out.html]  # default: dist/past-due.html (Past Due, its own app)
"""
import base64, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if a not in ('--part2', '--pastdue')]
P2 = '--part2' in sys.argv[1:]
PD = '--pastdue' in sys.argv[1:]
out = os.path.abspath(args[0] if args else os.path.join(ROOT, 'dist', 'past-due.html' if PD else 'paid-in-full-part2.html' if P2 else 'paid-in-full.html'))
read = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
safe = lambda js: js.replace('</script', '<\\/script')

html = read('pastdue/index.html' if PD else 'index.html')
if PD:  # the page lives one folder down: its scripts come from ../, its icons from pastdue/icons
    html = re.sub(r'<!-- Generated[^\n]*-->\n', '', html)
    html = html.replace('src="../', 'src="').replace("import('../vendor/", "import('./vendor/")
html = re.sub(r'\s*<meta name="pif-site"[^>]*>', '', html)  # the downloads aren't the site
html = re.sub(r'\s*<link rel="manifest"[^>]*>', '', html)
html = re.sub(r'\s*<link rel="apple-touch-icon"[^>]*>', '', html)
icon = base64.b64encode(open(os.path.join(ROOT, 'pastdue/icons' if PD else 'icons', 'icon-192.png'), 'rb').read()).decode()
html = re.sub(r'<link rel="icon"[^>]*>', f'<link rel="icon" type="image/png" href="data:image/png;base64,{icon}">', html)

# no trace of Part 2 in the Part 1 download: its menu entry and its credits
if not P2: html = re.sub(r'\s*<button class="mbtn p2b"[^>]*>.*?</button>', '', html)
if not P2 and not PD:
    html = re.sub(r'\s*<(div|p) class="[^"]*\bp2o\b[^"]*">.*?</\1>', '', html, flags=re.S)
    assert 'Borrowed' not in html and 'Asha' not in html, 'Part 2 text left in the page'

def inline(m):
    src = m.group(1)
    js = read('tools/part2-stub.js') if src == 'js/part2.js' and not P2 else read(src)
    if src == 'js/pastdue.js': js = read('js/pdroomdata.js') + '\n' + read('js/pdmlwdata.js') + '\n' + js  # the room and Mandalink world, inlined, so the file works on its own
    return '<script>\n' + safe(js) + '\n</script>'
html = re.sub(r'<script src="((?:js|tools)/[a-z0-9-]+\.js)"></script>', inline, html)
for old in ([] if P2 or PD else [r"<br>Part 2: <kbd>Tab</kbd> switch Leo and Traveller · <kbd>V</kbd> scan",
            r", taken: ['Taken', 'Brine reached you. He walks, he never runs: keep a door with a clean name over it between you.'], drowned: ['Drowned', 'The water got too high. Keep moving and get everyone to the courtyard.']"]):
    assert old in html, old[:40]
    html = html.replace(old, '')
if PD:
    assert 'PD_ROOM' in html and 'PD_MLW' in html and 'pif-app' in html and 'Borrowed' not in html, 'Past Due download incomplete'
elif P2:
    assert 'Borrowed Time' in html and 'function p2Step' in html, 'Part 2 missing from the Part 2 download'
else:
    html = html.replace("P2.who === 'leo' ? 'Leo' : 'Traveller'", "'Leo'")
    # the one mention of the sequel allowed is the title card at the end of the scene after the credits
    assert html.count('id="pdtease"') == 1, 'the title card after the credits is missing'
    rest = re.sub(r'<div id="pdtease".*?</div>', '', html, flags=re.S)
    assert not re.search(r'Asha|Brine|Borrowed|Past Due|PD_ROOM', rest), 'Part 2 text left in the page'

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
