#!/usr/bin/env python3
# BLOCKHAVEN: THE VANILLA BLOCKHAVEN GAME AT ITS CORE, AND EVERYTHING IN IT,
# INCLUDING ITS GAMEPLAY, WORLDS, BUILDING, FURNITURE, CHARACTERS, EMOTES,
# MUSIC, ARTWORK, CODE AND THE SERVER SOFTWARE THAT HOSTS ITS ONLINE WORLDS,
# BELONGS TO MOHTADI AZAD MAHI (GITHUB: MAHI902, HTTPS://GITHUB.COM/MAHI902).
# COPYRIGHT (C) 2026 MOHTADI AZAD MAHI. ALL RIGHTS RESERVED. PERMISSION IS
# GRANTED ONLY FOR PERSONAL, NON-COMMERCIAL, UNPUBLISHED, EDUCATIONAL USE
# UNDER THE BLOCKHAVEN PERSONAL USE LICENSE (SEE THE FILE NAMED LICENSE).
# PUBLISHING, SHARING, HOSTING FOR OTHERS, OR ANY COMMERCIAL USE IS NOT
# ALLOWED WITHOUT WRITTEN PERMISSION FROM THE OWNER. THIS NOTICE AND THE
# ORIGINAL LICENSE MUST STAY IN EVERY FILE YOU COPY OR CHANGE, AND MUST NEVER
# BE REMOVED, HIDDEN OR ALTERED. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT
# WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, AND THE OWNER IS NOT LIABLE FOR
"""Writes furniture/monstertruck/<colour>.svg (+ <colour>~1.svg): the Rhino Rampage monster truck seen from above, 3 tiles wide and 4 long (144 x 192), nose pointing down.
The artwork is tools/monstertruck_art.svg (blue, nose up): it is turned round, fitted to 144 x 192, and its blue paint is re-tinted per colour.
js/monstertruck.js draws doors, tailgate, lights, hazards and nitro flames live on top, so keep the two in step. Run: python3 tools/gen_monstertruck.py
Also writes preview pictures to docs/misc/monstertruck/ when cairosvg and Pillow are installed (pip install cairosvg pillow)."""
import os, re
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLORS = {'white': '#ffffff', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#3a3c44', 'brown': '#8a5a3b', 'red': '#e03c3c',
          'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
          'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}
art = open(os.path.join(base, 'tools', 'monstertruck_art.svg')).read()
inner = art[art.index('<defs>'):art.rindex('</svg>')].replace(' filter="url(#monsterShadow)"', '')
inner = re.sub(r'<filter id="monsterShadow".*?</filter>', '', inner, flags=re.S)
S = 192 / 540   # art pixels -> sprite pixels (the art is 540 tall, the sprite 192)
def shade(h, f):
    r, g, b = int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)
    m = lambda v: max(0, min(255, round(v * (1 + f) if f < 0 else v + (255 - v) * f)))
    return '#%02x%02x%02x' % (m(r), m(g), m(b))
def paint(col):   # the art's four paint blues: edge, base, light, highlight
    out = inner
    for old, new in (('#1E3A8A', shade(col, -.55)), ('#2563EB', col), ('#60A5FA', shade(col, .35)), ('#93C5FD', shade(col, .55))):
        out = re.sub(old, new, out, flags=re.I)
    return out
out = os.path.join(base, 'furniture', 'monstertruck'); os.makedirs(out, exist_ok=True)
svgs = {}
for name, hx in COLORS.items():
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="288" height="384" viewBox="0 0 144 192">'
           f'<g transform="translate(72 96) rotate(180) scale({S:.5f}) translate(-190 -270)">{paint(hx)}</g></svg>')
    svgs[name] = svg
    for suffix in ('', '~1'):
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'monstertruck pictures')
try:
    import cairosvg
    from PIL import Image
    docs = os.path.join(base, 'docs', 'misc', 'monstertruck'); os.makedirs(docs, exist_ok=True)
    sheet = Image.new('RGBA', (4 * 300, 4 * 396), (74, 140, 58, 255))
    for i, (name, svg) in enumerate(svgs.items()):
        p = os.path.join(docs, name.replace(' ', '-') + '.png'); cairosvg.svg2png(bytestring=svg.encode(), write_to=p)
        sheet.alpha_composite(Image.open(p).convert('RGBA'), ((i % 4) * 300 + 6, (i // 4) * 396 + 6))
    sheet.save(os.path.join(docs, 'all-colours.png')); print('wrote previews to docs/misc/monstertruck')
except ImportError:
    print('cairosvg/Pillow missing: skipped the docs/misc/monstertruck previews')
