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
# ANY CLAIM, DAMAGES OR OTHER LIABILITY ARISING FROM IT OR ITS USE.
"""Writes furniture/familycar/<colour>.svg (+ <colour>~1.svg): the family SUV seen from above, 2 tiles wide and 4 long (96 x 192), nose pointing down.
The artwork is tools/familycar_art.svg (grey, nose up): it is turned round, fitted to 96 x 192, its paint re-tinted per colour and tyres added.
js/npcx.js drawCar() draws doors, lights, trunk and flames live on top, so keep the two in step. Run: python3 tools/gen_familycar.py"""
import os, re
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLORS = {'white': '#f4f4f2', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#33353c', 'brown': '#8a5a3b', 'red': '#e03c3c',
          'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
          'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}
art = open(os.path.join(base, 'tools', 'familycar_art.svg')).read()
inner = art[art.index('<defs>'):art.rindex('</svg>')]
K = 0.39
PAINT = {'#484B4F', '#707479', '#8C9096', '#7D8187', '#6B6F74', '#8E9298', '#63676C', '#686C71'}
def tint(m, col):
    h = m.group(0).upper()
    if h not in PAINT: return h
    g = int(h[1:3], 16); f = min(1.35, g / 140)
    return '#%02x%02x%02x' % tuple(min(255, round(int(col[i:i + 2], 16) * f)) for i in (1, 3, 5))
tyres = ''.join(f'<rect x="{cx - 11}" y="{cy - 36}" width="22" height="72" rx="10" fill="#0d0e10"/>' for cx, cy in [(63, 127), (237, 127), (63, 393), (237, 393)])
out = os.path.join(base, 'furniture', 'familycar'); os.makedirs(out, exist_ok=True)
for name, hx in COLORS.items():
    body = re.sub(r'#[0-9A-Fa-f]{6}\b', lambda m: tint(m, hx), inner)
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#000" fill-opacity=".15"/>'
           f'<g transform="translate(48 96) rotate(180) scale({K}) translate(-150 -260)">{tyres}{body}</g></svg>')
    for suffix in ('', '~1'):
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'familycar pictures')
