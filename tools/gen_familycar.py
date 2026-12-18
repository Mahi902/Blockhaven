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
def poly(pts, fill, stroke=None, sw=1, op=None):
    return '<path d="M' + ' L'.join(f'{x} {y}' for x, y in pts) + f'Z" fill="{fill}"' + (f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"' if stroke else '') + (f' opacity="{op}"' if op else '') + '/>'
def rrp(x, y, w, h, r):
    return f'M{x + r} {y} H{x + w - r} Q{x + w} {y} {x + w} {y + r} V{y + h - r} Q{x + w} {y + h} {x + w - r} {y + h} H{x + r} Q{x} {y + h} {x} {y + h - r} V{y + r} Q{x} {y} {x + r} {y}Z'
BODY = 'M92 -20 C92 -30 80 -33 66 -35 C48 -37 40 -39 28 -39 L-70 -39 C-84 -39 -92 -34 -93 -24 L-93 24 C-92 34 -84 39 -70 39 L28 39 C40 39 48 37 66 35 C80 33 92 30 92 20 Z'
def car(col, puffs):
    dark, glass, hi, low, o = '#14161a', '#1b2c40', shade(col, .4), shade(col, -.3), []
    roof = shade(col, .14)
    # tyres only peek out from under the body, like a real car seen from above
    for wx, wy in [(58, -40), (58, 40), (-58, -40), (-58, 40)]:
        o.append(rect(wx - 17, wy - 6, 34, 12, 5, '#0f1013'))
    o.append(f'<path d="{BODY}" fill="{col}" stroke="{dark}" stroke-width="4" stroke-linejoin="round"/>'); o.append(f'<path d="{BODY}" fill="none" stroke="#00000033" stroke-width="1.2"/>')
    # bonnet: raised centre, crease lines, vents
    o.append(f'<path d="M44 -26 Q70 -30 86 -17 L86 17 Q70 30 44 26 Z" fill="{hi}" opacity=".4" stroke="#00000055" stroke-width="1.4" stroke-linejoin="round"/>')
    o.append(line('M48 -14 Q66 -15 80 -8 M48 14 Q66 15 80 8', '#00000066', 1.3)); o.append(rect(56, -5, 20, 10, 4, low, '#00000055', 1, .7))
    # front: grille, slim LED headlights, bumper lip
    o.append(rect(88, -15, 5, 30, 2.5, '#1b1d22', dark, 1.2)); o.append(line('M90.5 -11 L90.5 11', '#4a505a', 1))
    for sg in (-1, 1):
        o.append(poly([(79, sg * 33.5), (90, sg * 27), (92, sg * 21), (86, sg * 21), (78, sg * 28)], '#eef1f5', dark, 1.6)); o.append(poly([(83, sg * 29.5), (89, sg * 25.5), (89, sg * 23.5), (84, sg * 25)], '#fff6b8'))
    # windscreen, rear glass
    o.append(poly([(22, -32), (43, -27), (43, 27), (22, 32)], glass, dark, 2)); o.append(poly([(27, -27), (32, -26), (32, 4), (27, 5)], '#ffffff', op=.16))
    o.append(poly([(-76, -31), (-89, -26), (-89, 26), (-76, 31)], glass, dark, 2)); o.append(poly([(-80, -24), (-84, -22), (-84, -4), (-80, -3)], '#ffffff', op=.13))
    # roof, side windows with door pillars, sunroof, rails
    o.append(rect(-76, -31, 100, 62, 12, roof, dark, 2.2)); o.append(rect(-72, -29, 92, 3.5, 1.7, hi, op=.55)); o.append(rect(-72, 25.5, 92, 3.5, 1.7, hi, op=.55))
    for sg in (-1, 1):
        o.append(rect(-72, sg * 33.5 - 2, 94, 4, 2, glass))
    o.append(rect(-54, -19, 50, 38, 6, glass, dark, 1.6)); o.append(line('M-29 -19 L-29 19', '#0a1018', 1.6)); o.append(poly([(-50, -17), (-40, -17), (-48, 17), (-54, 17)], '#ffffff', op=.1))
    o.append(line('M-72 -31 L20 -31 M-72 31 L20 31', '#b9c0c9', 2.4)); o.append(line('M-72 -31 L20 -31 M-72 31 L20 31', '#6b7280', .8))
    for sx, sy in SEATS:
        sg = -1 if sy < 0 else 1
        o.append(line(f'M{sx - 16} {sg * 31} L{sx - 16} {sg * 38.5}', '#00000099', 1.3)); o.append(rect(sx - 10, sg * 37 - 1.1, 9, 2.2, 1.1, '#d7dce3', '#00000066', .5))
    # wing mirrors
    for sg in (-1, 1):
        o.append(rect(29, sg * 45 - 3.5, 11, 7, 3, col, dark, 1.6)); o.append(rect(31, sg * 45 - 1.5, 7, 3, 1.5, '#9fc3e8'))
    # rear: spoiler, wrap-round tail lights, plate, exhausts
    o.append(rect(-92, -27, 6, 54, 3, low, dark, 1.5)); o.append(rect(-91, -25, 2.2, 50, 1.1, hi, op=.5))
    for sg in (-1, 1): o.append(poly([(-94, sg * 33), (-86, sg * 36.5), (-86, sg * 28), (-94, sg * 23)], '#c42525', dark, 1.2))
    o.append(rect(-97, -8, 4, 16, 1.5, '#f4f4f2', '#00000066', .8)); o.append(rect(-97, -36, 5, 2.4, 1, '#8b9099')); o.append(line('M-95 14 L-102 14', '#b9bec7', 3.4))
    if puffs: o += [f'<circle cx="{-105 - i * 3}" cy="{14 + (i % 2) * 3 - 1.5}" r="{2.6 + i * .5}" fill="#d2d2d7" opacity="{.5 - i * .1:.2f}"/>' for i in range(3)]
    return '<g transform="translate(48 96) scale(.92) rotate(90)">' + ''.join(o) + '</g>'
out = os.path.join(base, 'furniture', 'familycar'); os.makedirs(out, exist_ok=True)
for name, hx in COLORS.items():
    for suffix, puffs in (('', False), ('~1', True)):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#00000026"/>{car(hx, puffs)}</svg>'
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'familycar pictures')
