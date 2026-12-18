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
"""Writes furniture/gokart/<colour>.svg (+ <colour>~1.svg, the same kart with exhaust puffs): a six-seat go-kart seen from above,
2 tiles wide and 3 long (96 x 144), nose pointing down. js/npcx.js drawKart() draws the same kart live, so keep the two in step.
Run: python3 tools/gen_gokart.py"""
import os
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLORS = {'white': '#f4f4f2', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#33353c', 'brown': '#8a5a3b', 'red': '#e03c3c',
          'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
          'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}
SEATS = [(14, -17), (14, 17), (-12, -17), (-12, 17), (-38, -17), (-38, 17)]
def shade(hex_, f):
    n = int(hex_[1:], 16); r, g, b = n >> 16, (n >> 8) & 255, n & 255
    m = lambda v: max(0, min(255, round(v * (1 + f) if f < 0 else v + (255 - v) * f)))
    return '#%02x%02x%02x' % (m(r), m(g), m(b))
def rect(x, y, w, h, r, fill, stroke=None, sw=1, op=None):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"' + (f' stroke="{stroke}" stroke-width="{sw}"' if stroke else '') + (f' opacity="{op}"' if op else '') + '/>'
def line(d, stroke, sw, cap='round'):
    return f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="{cap}" stroke-linejoin="round"/>'
def kart(col, puffs):
    dark, steel, hi, o = '#14161a', '#3b4049', shade(col, .4), []
    o.append(rect(-68, -38, 136, 76, 18, 'none', dark, 5)); o.append(rect(-68, -38, 136, 76, 18, 'none', '#3a3f47', 1.2))
    for wx, wy, wl, ww in [(44, -39, 28, 14), (44, 39, 28, 14), (-42, -39, 32, 14), (-42, 39, 32, 14)]:
        o.append(rect(wx - wl / 2, wy - ww / 2, wl, ww, 5, '#0f1013'))
        d = ''.join(f'M{wx + x} {wy - ww / 2 + 1.5} L{wx + x} {wy + ww / 2 - 1.5} ' for x in range(int(-wl / 2 + 2), int(wl / 2 - 1), 6))
        o.append(line(d, '#2c2f36', 1.4)); o.append(f'<circle cx="{wx}" cy="{wy + ww / 2 - .5 if wy < 0 else wy - ww / 2 + .5}" r="2.2" fill="#a9afb8"/>')
    o.append(line('M44 -34 L44 34 M-42 -34 L-42 34', '#8b9099', 3))
    o.append(rect(-58, -30, 112, 60, 10, steel, dark, 2)); o.append(line('M-50 -26 L48 -26 M-50 26 L48 26', '#59606b', 1.4))
    o.append(rect(-67, -24, 17, 48, 5, '#2a2d33', dark, 1.6)); o.append(line(''.join(f'M{-64 + i * 4} -20 L{-64 + i * 4} 20 ' for i in range(4)), '#5b616c', 1.4))
    o.append(line('M-50 17 L-72 17', '#b9bec7', 3.6))
    o.append(rect(-50, -35, 82, 10, 5, col, '#00000080', 1.8)); o.append(rect(-50, 25, 82, 10, 5, col, '#00000080', 1.8))
    o.append(f'<path d="M26 -27 L50 -25 Q68 -20 68 -7 L68 7 Q68 20 50 25 L26 27Z" fill="{col}" stroke="#00000080" stroke-width="1.8" stroke-linejoin="round"/>')
    o += [rect(-46, -33, 70, 3, 1.5, hi, op=.55), rect(-46, 30, 70, 3, 1.5, hi, op=.55), rect(30, -2, 32, 4, 2, hi, op=.55)]
    o.append(line('M72 -17 Q77 0 72 17', dark, 4))
    o.append('<circle cx="52" cy="0" r="9" fill="#fff" stroke="#00000066" stroke-width="1"/>')
    o.append('<text x="52" y="4" font-family="Fredoka,Arial,sans-serif" font-weight="700" font-size="11" text-anchor="middle" fill="#111" transform="rotate(-90 52 0)">7</text>')
    for i, (sx, sy) in enumerate(SEATS):
        o += [rect(sx - 10, sy - 11, 21, 22, 6, '#15171b'), rect(sx - 7, sy - 8, 16, 16, 5, '#3a4352' if i == 0 else '#2a2e36'),
              rect(sx - 14, sy - 11.5, 6, 23, 3, '#15171b'), rect(sx - 13, sy - 5, 3, 10, 1.5, col)]
    dx, dy = SEATS[0]
    o.append(line(f'M{dx + 20} {dy} L{dx + 12} {dy}', '#4a4f58', 2.4)); o.append(f'<circle cx="{dx + 21}" cy="{dy}" r="6.5" fill="none" stroke="#101216" stroke-width="3"/>')
    o.append(line(f'M{dx + 21} {dy - 6.5} L{dx + 21} {dy + 6.5} M{dx + 14.5} {dy} L{dx + 27.5} {dy}', '#e8ecf2', 1))
    o += [rect(-71, -30, 4, 12, 2, '#6b1c1c'), rect(-71, 18, 4, 12, 2, '#6b1c1c')]
    if puffs: o += [f'<circle cx="{-77 - i * 3}" cy="{17 + (i % 2) * 3 - 1.5}" r="{2.6 + i * .5}" fill="#d2d2d7" opacity="{.5 - i * .1:.2f}"/>' for i in range(3)]
    return '<g transform="translate(48 72) rotate(90)">' + ''.join(o) + '</g>'
out = os.path.join(base, 'furniture', 'gokart')
for name, hx in COLORS.items():
    for suffix, puffs in (('', False), ('~1', True)):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="192" height="288" viewBox="0 0 96 144"><ellipse cx="48" cy="80" rx="46" ry="62" fill="#00000026"/>{kart(hx, puffs)}</svg>'
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'gokart pictures')
