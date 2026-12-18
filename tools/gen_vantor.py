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
"""Writes furniture/vantor/<colour>.svg (+ <colour>~1.svg): the Aeron Vantor supercar seen from above, 2 tiles wide and 4 long (96 x 192), nose pointing down.
The artwork is tools/vantor_art.svg (white); every near-white colour in it is re-tinted per colour, tyres are added, and it is fitted to 96 x 192.
js/npcx.js drawSuper() draws lifting doors, lights, engine cover and flames live on top, so keep the two in step. Run: python3 tools/gen_vantor.py"""
import os, re
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLORS = {'white': '#ffffff', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#3a3c44', 'brown': '#8a5a3b', 'red': '#e03c3c',
          'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
          'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}
art = open(os.path.join(base, 'tools', 'vantor_art.svg')).read()
inner = art[art.index('<defs>'):art.rindex('</svg>')]
K = 0.28   # art pixels -> sprite pixels (art is 658 long; the sprite is 192)
KEEP = {'#F8FAFC'}
def tint(m, col):
    h = m.group(0).upper()
    if h in KEEP: return h
    r, g, b = int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)
    if min(r, g, b) < 0xB0 or max(r, g, b) - min(r, g, b) > 0x12: return h
    f = (r + g + b) / 3 / 255; cr, cg, cb = int(col[1:3], 16), int(col[3:5], 16), int(col[5:7], 16)
    return '#%02x%02x%02x' % (round(cr * f), round(cg * f), round(cb * f))
tyres = ''.join(f'<rect x="{cx - 20}" y="{cy - 66}" width="40" height="132" rx="15" fill="#0d0e10"/>' for cx, cy in [(82, 610), (338, 610), (78, 217), (342, 217)])
out = os.path.join(base, 'furniture', 'vantor'); os.makedirs(out, exist_ok=True)
for name, hx in COLORS.items():
    body = re.sub(r'#[0-9A-Fa-f]{6}\b', lambda m: tint(m, hx), inner)
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#000" fill-opacity=".15"/>'
           f'<g transform="translate(48 96) scale({K}) translate(-210 -403)">{tyres}{body}</g></svg>')
    for suffix in ('', '~1'):
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'vantor pictures')
