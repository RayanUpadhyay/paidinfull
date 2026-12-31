#!/usr/bin/env python3
"""Build pastdue/index.html, Past Due's own app page, from the game's index.html.

Past Due runs on the same engine as Paid in Full, so its page is the game's page with its own head (title,
manifest, icons, fonts), its own look, its own title screen and logo, and its own page transition. Scripts
come from the folder above. Run it after changing index.html, then commit the result:

    python3 tools/build-pastdue.py
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
html = read('index.html')

def sub(pat, rep, flags=0):
    global html
    html, n = re.subn(pat, lambda _: rep, html, count=1, flags=flags)
    assert n == 1, pat[:50]

# the head
sub(r'<meta name="pif-site"[^>]*>', '<meta name="pif-app" content="pastdue">')
sub(r'<title>.*?</title>', '<title>Past Due</title>')
sub(r'<meta name="description"[^>]*>', '<meta name="description" content="Past Due: Leo’s file doesn’t add up, and the Registry wants him back.">')
sub(r'<meta name="theme-color"[^>]*>', '<meta name="theme-color" content="#0c0e20">')
sub(r'<meta name="apple-mobile-web-app-title"[^>]*>', '<meta name="apple-mobile-web-app-title" content="Past Due">')
sub(r'family=Bebas\+Neue&', 'family=Big+Shoulders+Display:wght@800;900&family=Bebas+Neue&')
sub(r'<canvas id="gl" aria-label="[^"]*">', '<canvas id="gl" aria-label="Past Due 3D view">')
sub(r'<canvas id="game" aria-label="[^"]*">', '<canvas id="game" aria-label="Past Due game view">')

# its look, after the game's own styles
LOOK = '''
/* Past Due: night indigo and the yellow of the room's door */
:root{--bg:#0c0e20;--gold:#ffc93c;--dim:#9ea3cc;--panel:rgba(12,14,32,.84);--disp:'Big Shoulders Display','Bebas Neue',Impact,sans-serif}
#menu{background:radial-gradient(ellipse 70% 90% at 80% 62%,#1d2150 0%,#0f1230 45%,#090a18 100%);overflow:hidden}
#menu::before{content:'';position:absolute;left:78%;top:16%;width:12px;height:60%;background:linear-gradient(#fff2c2,#ffc93c 70%,#f2a33a);box-shadow:0 0 28px 6px rgba(255,201,60,.45),0 0 120px 30px rgba(255,201,60,.16);border-radius:2px;pointer-events:none}
#menu::after{content:'';position:absolute;left:calc(78% - 40vw);top:76%;width:calc(80vw + 12px);height:30%;background:linear-gradient(rgba(255,201,60,.34),rgba(255,201,60,0) 80%);clip-path:polygon(calc(50% - 6px) 0,calc(50% + 6px) 0,100% 100%,0 100%);pointer-events:none}
#menu>*:not(.foot){position:relative;z-index:1}#menu .foot{z-index:1}
.play #menu::before,#menu.play::before{animation:pdflick 5s ease-in-out infinite}
@keyframes pdflick{0%,100%{opacity:1}46%{opacity:1}50%{opacity:.82}54%{opacity:1}}
.logo .pdw{transform-box:view-box;transform-origin:44px 130px}
.play .logo .pdw{animation:pdopen 1.5s cubic-bezier(.3,.7,.2,1) .15s both}
@keyframes pdopen{from{transform:scaleX(.04)}}
.mbtn{letter-spacing:.05em}
.mbtn small{letter-spacing:.04em}
#chap{background:radial-gradient(ellipse at center,#1c2050 0%,#07081a 72%)}
#stampT{background:#0c0e20}
#stampT .pdgap{position:absolute;left:50%;top:0;bottom:0;width:8px;margin-left:-4px;background:linear-gradient(#fff2c2,#ffc93c 70%,#f2a33a);box-shadow:0 0 60px 20px rgba(255,201,60,.35);animation:pdgap .62s cubic-bezier(.5,0,.3,1) both}
@keyframes pdgap{to{width:120vw;margin-left:-60vw;opacity:.9}}
@media (max-width:640px) and (orientation:portrait){#menu::before{left:88%;top:62%;height:24%}#menu::after{left:calc(88% - 40vw);top:86%;height:14%}}
@media (max-height:520px) and (orientation:landscape){#menu::before{left:93%}#menu::after{left:calc(93% - 40vw)}}
@media (prefers-reduced-motion:reduce){.play .logo .pdw,#menu::before,#stampT .pdgap{animation:none!important}}
'''
# the Scenes list's replays: the black cover while a scene is set up, and no Restart in the pause menu during one
LOOK += '''#pdRpCov{position:fixed;inset:0;background:#000;z-index:30;display:grid;place-items:center;color:rgba(255,255,255,.45);font:600 12px Barlow,sans-serif;letter-spacing:.2em;text-transform:uppercase}#pdRpCov.hide{display:none}
body.pdrp [data-act="restart"]{display:none}.pbtn small{font-weight:500;opacity:.7}
'''
sub(r'</style>\s*</head>', LOOK + '</style>\n</head>')

LOGO = '''<svg class="logo" viewBox="0 20 640 210" role="img" aria-label="Past Due">
    <defs>
      <linearGradient id="pdLit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c8"/><stop offset=".6" stop-color="#ffcf4a"/><stop offset="1" stop-color="#f29a2e"/></linearGradient>
      <linearGradient id="pdBeam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd25a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></linearGradient>
      <filter id="pdSoft" filterUnits="userSpaceOnUse" x="-100" y="-100" width="840" height="500"><feGaussianBlur stdDeviation="7"/></filter>
      <mask id="pdM" maskUnits="userSpaceOnUse" x="-100" y="-100" width="840" height="500"><g class="pdw"><polygon points="44,48 44,212 470,290 300,-40" fill="#fff" filter="url(#pdSoft)"/></g></mask>
    </defs>
    <g class="pdw"><polygon points="44,48 44,212 470,290 300,-40" fill="url(#pdBeam)" opacity=".35" filter="url(#pdSoft)"/></g>
    <rect x="30" y="46" width="14" height="168" rx="2" fill="#ffd25a"/>
    <rect x="24" y="42" width="5" height="176" fill="#2c3160"/>
    <g font-family="'Big Shoulders Display', Impact, sans-serif" font-weight="900" font-size="150" letter-spacing="3">
      <text x="66" y="200" fill="#252a57" stroke="#5a61a0" stroke-width="2">PAST DUE</text>
      <text x="66" y="200" fill="url(#pdLit)" mask="url(#pdM)">PAST DUE</text>
    </g>
  </svg>'''

MENU = '''<div id="menu" class="hide">
  <h1 class="lh">''' + LOGO + '''</h1>
  <div class="mb">
    <button class="mbtn" data-act="pdcont" id="mCont">Continue<small id="mContS"></small></button>
    <button class="mbtn" data-act="pdnew">New game<small id="mNewS"></small></button>
    <button class="mbtn" data-act="pdch">Chapters</button>
    <button class="mbtn" data-act="pdscenes">Scenes</button>
  </div>
  <div class="mrow"><button class="mbtn" data-act="story">Story</button><button class="mbtn" data-act="controls">Controls</button><button class="mbtn" data-act="settings">Settings</button><button class="mbtn" data-act="install">Install</button></div>
  <div class="foot">Set in the world of rayanupadhyay.com</div>
</div>
'''
sub(r'<div id="menu" class="hide">.*?\n</div>\n', MENU, re.S)
sub(r'<div id="credits" class="hide">.*?\n</div>\n', '<div id="credits" class="hide"></div>\n', re.S)
sub(r'<div id="stampT"[^\n]*</div>', '<div id="stampT" class="hide" aria-hidden="true"><i class="pdgap"></i></div>')

# scripts from the folder above
sub(r'<script src="js/main\.js"></script>', '<script src="js/pdroom.js"></script>\n<script src="js/pastdue.js"></script>\n<script src="js/main.js"></script>')
html = re.sub(r'<script src="(js/[a-z0-9]+\.js)"></script>', r'<script src="../\1"></script>', html)
sub(r"import\('\./vendor/", "import('../vendor/")
assert 'src="js/' not in html and 'Paid in Full' not in html.split('</head>')[0].replace('Paid in Full,', ''), 'leftover'

html = html.replace('<!doctype html>\n', '<!doctype html>\n<!-- Generated from ../index.html by tools/build-pastdue.py: edit that, not this. -->\n', 1)
os.makedirs(os.path.join(ROOT, 'pastdue'), exist_ok=True)
open(os.path.join(ROOT, 'pastdue', 'index.html'), 'w', encoding='utf-8').write(html)
print('pastdue/index.html', round(len(html.encode()) / 1e3), 'kB')
