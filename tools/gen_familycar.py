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
def lg(i, stops, x1=0, y1=-39, x2=0, y2=39):
    return f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient>'
def car(col, puffs):
    edge, hi, mid, low = shade(col, -.55), shade(col, .45), shade(col, .12), shade(col, -.25)
    glass_a, glass_b, o = '#33506d', '#0d1826', []
    defs = (lg('b', [(0, low), (.22, col), (.5, mid), (.78, col), (1, low)]) + lg('r', [(0, shade(col, .02)), (.5, shade(col, .3)), (1, shade(col, .02))], -76, 0, 24, 0)
            + lg('g', [(0, glass_a), (1, glass_b)], 0, -30, 0, 30) + lg('gx', [(0, glass_a), (1, glass_b)], 40, 0, 20, 0) + lg('t', [(0, '#16181c'), (1, '#0b0c0e')]))
    # tyres peek out from under the body
    for wx, wy in [(58, -40), (58, 40), (-58, -40), (-58, 40)]:
        o.append(rect(wx - 17, wy - 5.5, 34, 11, 5, 'url(#t)'))
    o.append(f'<path d="{BODY}" fill="url(#b)" stroke="{edge}" stroke-width="2.6" stroke-linejoin="round"/>')
    # bonnet: soft highlight and one centre crease
    o.append(f'<path d="M46 -25 Q72 -29 85 -16 L85 16 Q72 29 46 25 Z" fill="{hi}" opacity=".3"/>'); o.append(line('M48 0 L84 0', shade(col, -.3), 1, 'butt'))
    o.append(line('M47 -26 Q72 -30 86 -17', '#ffffff', 1.4)); o[-1] = o[-1].replace('fill="none"', 'fill="none" opacity=".4"')
    # front: lower grille and slim headlights
    o.append(rect(88, -13, 4.5, 26, 2.2, '#1a1c21', edge, 1)); o.append(line('M90.2 -9 L90.2 9', '#59606b', .9))
    for sg in (-1, 1):
        o.append(poly([(78, sg * 33), (89, sg * 27.5), (92, sg * 22), (86.5, sg * 21.5), (79, sg * 27)], '#f4f6f9', edge, 1.2)); o.append(poly([(82.5, sg * 29), (88.5, sg * 25.8), (89.5, sg * 23.8), (84.5, sg * 25)], '#fff3b0'))
    # windscreen and rear glass, with a soft reflection
    o.append(poly([(22, -32), (43, -27), (43, 27), (22, 32)], 'url(#gx)', edge, 1.8)); o.append(poly([(26, -28), (33, -26.5), (33, -2), (26, 0)], '#ffffff', op=.14))
    o.append(poly([(-76, -31), (-89, -26), (-89, 26), (-76, 31)], 'url(#g)', edge, 1.8)); o.append(poly([(-80, -23), (-85, -21), (-85, -5), (-80, -4)], '#ffffff', op=.12))
    # roof with side windows, sunroof and chrome rails
    for sg in (-1, 1): o.append(rect(-73, sg * 33.2 - 2.4, 96, 4.8, 2.4, 'url(#g)'))
    o.append(rect(-76, -31, 100, 62, 12, 'url(#r)', edge, 1.8)); o.append(rect(-69, -28.5, 86, 2.4, 1.2, '#ffffff', op=.35))
    o.append(rect(-54, -19, 50, 38, 6, 'url(#g)', edge, 1.4)); o.append(line('M-29 -19 L-29 19', edge, 1.2)); o.append(poly([(-50, -17), (-41, -17), (-49, 17), (-54, 17)], '#ffffff', op=.12))
    o.append(line('M-72 -31 L20 -31 M-72 31 L20 31', '#c9d0d9', 2.2)); o.append(line('M-72 -31.9 L20 -31.9 M-72 30.1 L20 30.1', '#ffffff', .7))
    for sx, sy in SEATS:
        sg = -1 if sy < 0 else 1
        o.append(line(f'M{sx - 16} {sg * 31.5} L{sx - 16} {sg * 38.4}', edge, 1.1)); o.append(rect(sx - 10, sg * 36.6 - 1, 8, 2, 1, '#e4e8ee', edge, .4))
    # wing mirrors
    for sg in (-1, 1):
        o.append(rect(29, sg * 45 - 3.4, 11, 6.8, 3.2, col, edge, 1.3)); o.append(rect(31, sg * 45 - 1.4, 7, 2.8, 1.4, '#a8c8e8'))
    # rear: tail lights, spoiler lip, plate, exhaust
    o.append(rect(-92, -26, 5, 52, 2.5, low, edge, 1.2)); o.append(rect(-91, -24.5, 1.6, 49, .8, hi, op=.5))
    for sg in (-1, 1): o.append(poly([(-94, sg * 33), (-86, sg * 36.5), (-86, sg * 28), (-94, sg * 23)], '#d62b2b', edge, 1)); o.append(poly([(-92, sg * 30), (-88, sg * 32), (-88, sg * 29.5), (-92, sg * 27)], '#ff8c8c', op=.7))
    o.append(rect(-96.5, -8, 4, 16, 1.5, '#f4f4f2', edge, .6)); o.append(line('M-95 14 L-101 14', '#c3c8d0', 3))
    if puffs: o += [f'<circle cx="{-104 - i * 3}" cy="{14 + (i % 2) * 3 - 1.5}" r="{2.6 + i * .5}" fill="#d2d2d7" opacity="{.5 - i * .1:.2f}"/>' for i in range(3)]
    return f'<defs>{defs}</defs><g transform="translate(48 96) scale(.92) rotate(90)">' + ''.join(o) + '</g>'
out = os.path.join(base, 'furniture', 'familycar'); os.makedirs(out, exist_ok=True)
for name, hx in COLORS.items():
    for suffix, puffs in (('', False), ('~1', True)):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#00000026"/>{car(hx, puffs)}</svg>'
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'familycar pictures')
