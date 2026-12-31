#!/usr/bin/env python3
"""Past Due names nobody from the real site. The room and Mandalink world are saved from rayanupadhyay.com with their
canvases baked in (tools/export-room.js, tools/export-mandalink.js), so this repaints the few that carry a name, a
signature, the site's address or the portrait, and the island's sign that explained how Mandalink works. Run it after
an export: python3 tools/scrub-room.py. It finds each picture by what it shows (its size and a few pixels), so it's
safe to run twice. Needs Pillow."""
import base64, io, json, re, sys, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FB = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
FR = '/usr/share/fonts/opentype/inter/Inter-Medium.otf'
def font(f, s):
    try: return ImageFont.truetype(f, s)
    except Exception: return ImageFont.load_default()

def ctext(d, box, text, f, fill):
    x0, y0, x1, y1 = box; w = d.textlength(text, font=f); a, b = f.getbbox(text)[1], f.getbbox(text)[3]
    d.text(((x0 + x1 - w) / 2, (y0 + y1) / 2 - (a + b) / 2), text, font=f, fill=fill)

def door(im):                       # 'Rayan's room' on the door plate: the guest room now
    d = ImageDraw.Draw(im); d.rectangle((40, 40, im.width - 40, im.height - 40), fill=(23, 24, 28))
    f = font(FB, 92); ctext(d, (0, 40, im.width, 160), 'Guest', f, (244, 196, 64)); ctext(d, (0, 150, im.width, 280), 'room', f, (244, 196, 64))
def login(im):                      # the laptop's login pill named the desktop after him
    d = ImageDraw.Draw(im); d.rounded_rectangle((120, 206, 360, 240), 17, fill=(238, 236, 236)); ctext(d, (120, 206, 360, 240), 'Click to log in', font(FR, 15), (40, 40, 44))
def cover(text):                    # a paper's cover: the author line goes, the journal and year stay
    def f(im):
        d = ImageDraw.Draw(im); d.rectangle((15, 132, im.width - 10, 160), fill=(255, 255, 255)); d.text((22, 137), text, font=font(FR, 13), fill=(90, 90, 96))
    return f
def board(im):                      # the whiteboard's signature
    d = ImageDraw.Draw(im); d.rectangle((688, 455, 805, 512), fill=(250, 251, 248))
def board2(im):                     # the second board's author line
    d = ImageDraw.Draw(im); d.rectangle((30, 138, 470, 164), fill=(10, 16, 23))
def seal(im):                       # the initials in the card's red seal
    d = ImageDraw.Draw(im); d.rectangle((134, 456, 186, 500), fill=(192, 39, 29))
def rack(im):                       # the server rack's plate
    d = ImageDraw.Draw(im); d.rectangle((6, 6, im.width - 6, im.height - 6), fill=(11, 25, 45)); ctext(d, (0, 0, im.width, im.height), 'RACK 01', font(FB, 40), (198, 214, 236))
def picture(im):                    # the portrait: a painting of the city at dusk instead
    w, h = im.size; d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / h; c = (int(46 + 196 * t), int(38 + 96 * t), int(96 - 10 * t)); d.line((0, y, w, y), fill=c)
    d.ellipse((w * .62, h * .5, w * .78, h * .66), fill=(255, 212, 150))
    import random; r = random.Random(7); x = 0
    while x < w:
        bw = r.randint(18, 46); bh = r.randint(int(h * .12), int(h * .42)); d.rectangle((x, h - bh, x + bw, h), fill=(32, 26, 46))
        for wy in range(h - bh + 8, h - 6, 12):
            for wx in range(x + 5, x + bw - 6, 9):
                if r.random() < .35: d.rectangle((wx, wy, wx + 3, wy + 4), fill=(255, 206, 120))
        x += bw + r.randint(0, 6)
def signml(im):                     # the island's sign said how it works; just the name and its spiral now
    w, h = im.size; d = ImageDraw.Draw(im, 'RGBA'); d.rectangle((0, 0, w, h), fill=(108, 207, 185))
    cx, cy = w * .84, h * .5
    for k in range(7): r = 14 + k * 12; d.arc((cx - r, cy - r, cx + r, cy + r), 30 * k, 30 * k + 250, fill=(255, 255, 255, 150 - k * 12), width=5)
    d.ellipse((cx - 10, cy - 10, cx + 10, cy + 10), fill=(255, 255, 255, 200))
    d.text((30, h * .5 - 30), 'Mandalink', font=font(FB, 46), fill=(255, 255, 255))
def portalml(im):                   # the portal's tagline
    d = ImageDraw.Draw(im); d.rectangle((20, 424, im.width - 20, 462), fill=(126, 196, 241))

import hashlib
# each picture by the md5 of the file as the export saved it, so a repainted one is never matched again
RULES = {
    '71c2146b6765': (door, 'door plate'), '9763b8c262be': (login, 'laptop login'),
    '6fd559f0a222': (cover('NHSJS 2026'), 'first paper cover'), '7a48ee6ffe62': (cover('JHSS 2026'), 'second paper cover'),
    'bedca276add0': (board, 'whiteboard signature'), '7a465e167eab': (board2, 'second board author line'),
    '061bb9394aab': (seal, 'card seal'), '290ccb759ff6': (rack, 'rack plate'), '8e38c15d1c38': (picture, 'portrait'),
    'c313ecad76d6': (signml, 'island sign'), '36d08d066b69': (portalml, 'portal tagline'),
}

def main():
    for fn in ('pdroomdata.js', 'pdmlwdata.js'):
        p = os.path.join(ROOT, 'js', fn); s = open(p, encoding='utf-8').read(); i = s.index('{'); j = s.rindex(';')
        data = json.loads(s[i:j]); sc = data['scene']; done = []
        for im in sc.get('images', []):
            u = im['url']; url = u if isinstance(u, str) else (u.get('data', '') if isinstance(u, dict) else '')
            if not isinstance(url, str): continue
            m = re.match(r'data:image/(\w+);base64,(.*)$', url, re.S)
            if not m: continue
            raw = base64.b64decode(m.group(2)); r = RULES.get(hashlib.md5(raw).hexdigest()[:12])
            for fix, name in [r] if r else []:
                pic = Image.open(io.BytesIO(raw)); pic = pic.convert('RGBA' if pic.mode == 'RGBA' else 'RGB')
                fix(pic); out = io.BytesIO(); pic.save(out, 'WEBP', quality=88)
                nu = 'data:image/webp;base64,' + base64.b64encode(out.getvalue()).decode()
                if isinstance(u, str): im['url'] = nu
                else: u['data'] = nu
                done.append(name)
        head = s[:i]; head = re.sub(r"/\*.*?\*/", lambda mm: mm.group(0).replace("Rayan's room from rayanupadhyay.com", 'The room').replace('Mandalink world from rayanupadhyay.com', 'Mandalink world'), head, flags=re.S)
        open(p, 'w', encoding='utf-8').write(head + json.dumps(data, separators=(',', ':'), ensure_ascii=False) + s[j:])
        print(fn, 'repainted:', ', '.join(done) or 'nothing (already done?)')

if __name__ == '__main__': main()
