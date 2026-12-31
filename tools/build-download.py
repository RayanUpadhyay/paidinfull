#!/usr/bin/env python3
"""Build a download: one self-contained HTML file that runs by double-clicking it.

Every script is inlined, Three.js goes into an inline module, and the manifest and service
worker are left out.

    python3 tools/build-download.py [out.html]            # default: dist/paid-in-full.html
    python3 tools/build-download.py --pastdue [out.html]  # default: dist/past-due.html (Past Due, its own app)
"""
import base64, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if a != '--pastdue']
PD = '--pastdue' in sys.argv[1:]
out = os.path.abspath(args[0] if args else os.path.join(ROOT, 'dist', 'past-due.html' if PD else 'paid-in-full.html'))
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

def inline(m):
    src = m.group(1)
    js = read(src)
    if src == 'js/pastdue.js': js = read('js/pdroomdata.js') + '\n' + read('js/pdmlwdata.js') + '\n' + js  # the room and Mandalink world, inlined, so the file works on its own
    return '<script>\n' + safe(js) + '\n</script>'
html = re.sub(r'<script src="(js/[a-z0-9-]+\.js)"></script>', inline, html)
if PD:
    assert 'PD_ROOM' in html and 'PD_MLW' in html and 'pif-app' in html, 'Past Due download incomplete'
    # Past Due names nobody from the real site. The shared scripts carry a few of Paid in Full's own lines that Past Due
    # never shows (Part 1's paper reference, its boss's label, a postcard, its Android link); in this file they go too.
    for a2, b2 in [('Rayan Upadhyay and Sankar Balasubramanian', 'the two authors'), ('"Rayan\'s character"', '"the boss"'),
                   (' rayanupadhyay.com\'],', '\'],'), ("'https://rayanupadhyay.com/downloads/paid-in-full-1.0.apk'", "''")]:
        html = html.replace(a2, b2)
    # the menu's footer credit is the one place the site's name is allowed
    left = sorted(set(m.group(0) for m in re.finditer(r'.{0,40}rayan.{0,40}', html.replace('Set in the world of rayanupadhyay.com', ''), flags=re.I)))
    assert not left, 'a real name left in Past Due: ' + ' | '.join(left[:5])
else:
    # the one mention of the sequel allowed is the title card at the end of the scene after the credits
    assert html.count('id="pdtease"') == 1, 'the title card after the credits is missing'
    rest = re.sub(r'<div id="pdtease".*?</div>', '', html, flags=re.S)
    assert not re.search(r'Past Due|PD_ROOM', rest), 'sequel text left in the page'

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

# the theme (the instrumental), inline so the file works offline: a text block the game decodes only when it first
# plays it (core.js, AU.thLoad). The vocal version (music/theme-full.mp3) is for Paid in Full 3 and never goes in.
theme = base64.b64encode(open(os.path.join(ROOT, 'music', 'theme-instrumental.webm'), 'rb').read()).decode()
html, n = re.subn(r'</body>', lambda _: f'<script type="text/plain" id="pifTheme">{theme}</script>\n</body>', html, count=1)
assert n == 1, 'no </body> for the theme'
assert 'theme-full' not in html, 'the vocal version must not be in a download'

# the score's beds (CC0 tracks), the sting and the quiet hint (from the theme) and the CC0 tracks the game plays, inline the same way
# (#pifA-<name>, decoded by core.js's AU.af the first time each is wanted). Paid in Full has the car radio's three
# stations; Past Due has Leo's speakers.
files = ['cue-explore.webm', 'cue-stealth.webm', 'cue-hunt.webm', 'cue-imran.webm'] + ([] if PD else ['cue-dread.webm']) + ['cue-sting.webm', 'cue-hint.webm'] + (['lofi-room.mp3'] if PD else ['radio-creek.mp3', 'radio-gulf.mp3', 'radio-dune.mp3'])
# The recorded sounds (sound/: the sprite of short sounds and the ambience beds) go in too: Past Due only uses the
# city's bed, Paid in Full all six.
snd = ['sfx-all.webm'] + (['amb-city.webm'] if PD else ['amb-' + k + '.webm' for k in ('city', 'ac', 'creek', 'souk', 'desert', 'storm')])
src = [('music', f) for f in files] + [('sound', f) for f in snd]
blocks = ''.join(f'<script type="text/plain" id="pifA-{os.path.splitext(f)[0]}">' + base64.b64encode(open(os.path.join(ROOT, d, f), 'rb').read()).decode() + '</script>\n' for d, f in src)
html, n = re.subn(r'</body>', lambda _: blocks + '</body>', html, count=1)
assert n == 1, 'no </body> for the music'

os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(html)
print(out, round(len(html.encode()) / 1e6, 2), 'MB')
