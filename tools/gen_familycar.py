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
"""Writes furniture/familycar/<colour>.svg (+ <colour>~1.svg, with exhaust puffs): the family SUV seen from above, 2 tiles wide and 4 long (96 x 192),
nose pointing down. js/npcx.js drawCar() draws the same car live (doors, lights and trunk too), so keep the two in step.
Run: python3 tools/gen_familycar.py"""
import os
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLORS = {'white': '#f4f4f2', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#33353c', 'brown': '#8a5a3b', 'red': '#e03c3c',
          'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
          'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}
SEATS = [(12, -19), (12, 19), (-22, -19), (-22, 19), (-56, -19), (-56, 19)]
def shade(hex_, f):
    n = int(hex_[1:], 16); r, g, b = n >> 16, (n >> 8) & 255, n & 255
    m = lambda v: max(0, min(255, round(v * (1 + f) if f < 0 else v + (255 - v) * f)))
    return '#%02x%02x%02x' % (m(r), m(g), m(b))
def rect(x, y, w, h, r, fill, stroke=None, sw=1, op=None):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"' + (f' stroke="{stroke}" stroke-width="{sw}"' if stroke else '') + (f' opacity="{op}"' if op else '') + '/>'
def line(d, stroke, sw, cap='round'):
    return f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="{cap}" stroke-linejoin="round"/>'
def circ(cx, cy, r, fill): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"/>'
def poly(pts, fill, stroke=None, sw=1, op=None):
    return '<path d="M' + ' L'.join(f'{x} {y}' for x, y in pts) + f'Z" fill="{fill}"' + (f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"' if stroke else '') + (f' opacity="{op}"' if op else '') + '/>'
def car(col, puffs):
    dark, glass, hi, low, o = '#14161a', '#25384c', shade(col, .35), shade(col, -.28), []
    for wx, wy in [(58, -41), (58, 41), (-58, -41), (-58, 41)]:
        o.append(rect(wx - 16, wy - 6.5, 32, 13, 5, '#0f1013'))
        o.append(line(''.join(f'M{wx + x} {wy - 5} L{wx + x} {wy + 5} ' for x in range(-14, 14, 6)), '#2c2f36', 1.4))
    o.append(rect(-90, -38, 180, 76, 24, col, dark, 2.2)); o.append(rect(44, -27, 40, 54, 14, hi, op=.4)); o.append(line('M42 -30 L42 30', low, 1.2))
    o.append(line(''.join(f'M{sx - 15} {-31 if sy < 0 else 31} L{sx - 15} {-38 if sy < 0 else 38} ' for sx, sy in SEATS), '#00000073', 1))
    for i, (sx, sy) in enumerate(SEATS):
        o += [rect(sx - 11, sy - 11, 22, 22, 6, '#15171b'), rect(sx - 8, sy - 8, 16, 16, 5, '#3a4352' if i == 0 else '#2f343d'), rect(sx - 15, sy - 10, 5, 20, 2.5, '#15171b')]
    o.append(poly([(26, -31), (41, -28), (41, 28), (26, 31)], glass, dark, 1.4)); o.append(poly([(-75, -31), (-87, -27), (-87, 27), (-75, 31)], glass, dark, 1.4))
    o.append(rect(-75, -33, 101, 66, 14, hi, dark, 1.6, .58)); o.append(rect(-34, -20, 44, 40, 7, '#25384cbf'))
    o.append(line('M-68 -29 L20 -29 M-68 29 L20 29', '#aab3bd', 3)); o.append(line('M-50 -31 L-50 31 M0 -31 L0 31', '#aab3bd', 2.4))
    o.append(f'<circle cx="28" cy="-19" r="6.5" fill="none" stroke="#101216" stroke-width="3"/>'); o.append(line('M28 -25.5 L28 -12.5 M21.5 -19 L34.5 -19', '#e8ecf2', 1))
    o += [rect(30, -46, 9, 6, 2, low), rect(30, 40, 9, 6, 2, low), rect(85, -31, 6, 13, 3, '#cfd6de'), rect(85, 18, 6, 13, 3, '#cfd6de'), rect(-92, -33, 4, 14, 2, '#8a2020'), rect(-92, 19, 4, 14, 2, '#8a2020')]
    if puffs: o += [f'<circle cx="{-98 - i * 3}" cy="{18 + (i % 2) * 3 - 1.5}" r="{2.6 + i * .5}" fill="#d2d2d7" opacity="{.5 - i * .1:.2f}"/>' for i in range(3)]
    return '<g transform="translate(48 96) rotate(90)">' + ''.join(o) + '</g>'
out = os.path.join(base, 'furniture', 'familycar'); os.makedirs(out, exist_ok=True)
for name, hx in COLORS.items():
    for suffix, puffs in (('', False), ('~1', True)):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#00000026"/>{car(hx, puffs)}</svg>'
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'familycar pictures')
