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
def car(col, puffs):
    dark, glass, hi, low, o = '#14161a', '#1f3247', shade(col, .4), shade(col, -.3), []
    # tyres (poking out past the body), with hub caps
    for wx, wy in [(58, -42), (58, 42), (-58, -42), (-58, 42)]:
        o.append(rect(wx - 17, wy - 7.5, 34, 15, 6, '#0f1013'))
        o.append(line(''.join(f'M{wx + x} {wy - 5.5} L{wx + x} {wy + 5.5} ' for x in range(-13, 14, 6)), '#2c2f36', 1.5))
        o.append(f'<circle cx="{wx}" cy="{wy + 7 if wy < 0 else wy - 7}" r="2.4" fill="#a9afb8"/>')
    o.append(line('M58 -36 L58 36 M-58 -36 L-58 36', '#8b9099', 3))
    # body shell with a dark outline, like the kart's
    o.append(rect(-91, -39, 182, 78, 24, col, dark, 4)); o.append(rect(-91, -39, 182, 78, 24, 'none', '#00000040', 1.2))
    o += [rect(-80, -36, 140, 4, 2, hi, op=.6), rect(-80, 32, 140, 4, 2, hi, op=.6)]
    # bonnet: raised centre, scoop and vents
    o.append(rect(44, -28, 42, 56, 12, hi, '#00000066', 1.6, .45)); o.append(rect(52, -9, 26, 18, 6, low, '#00000066', 1.2, .7))
    o.append(line('M56 -4 L74 -4 M56 0 L74 0 M56 4 L74 4', '#00000070', 1.2))
    o.append(line('M42 -33 Q40 0 42 33', '#00000066', 1.4))
    # front: grille + headlight clusters + bumper
    o.append(rect(88, -22, 5, 44, 2, '#1b1d22', dark, 1.4)); o.append(line('M90 -17 L90 17', '#4a505a', 1.2))
    for sy in (-1, 1):
        o.append(rect(81, 19 * sy - 6.5 if sy > 0 else -31.5, 10, 13, 4, '#e9edf2', dark, 1.6)); o.append(rect(84, (19 if sy > 0 else -31.5) + 3, 5, 7, 2.5, '#fff6b8'))
        o.append(rect(86, (36 if sy > 0 else -40), 5, 4, 1.5, '#f2b03a'))
    o.append(line('M95 -24 Q98 0 95 24', dark, 3.5))
    # cabin floor and seats first, so the tinted roof lies over them
    o.append(rect(-74, -30, 98, 60, 10, '#2b2f37'))
    for i, (sx, sy) in enumerate(SEATS):
        o += [rect(sx - 11, sy - 11.5, 22, 23, 6, '#15171b'), rect(sx - 8, sy - 8.5, 16, 17, 5, '#3a4352' if i == 0 else '#2a2e36'), rect(sx - 15, sy - 10.5, 6, 21, 3, '#15171b'), rect(sx - 14, sy - 4.5, 3, 9, 1.5, col)]
    # windscreen and rear glass
    o.append(poly([(24, -32), (42, -28), (42, 28), (24, 32)], glass, dark, 2)); o.append(poly([(28, -26), (33, -25), (33, 5), (28, 6)], '#ffffff', op=.14))
    o.append(poly([(-76, -32), (-88, -27), (-88, 27), (-76, 32)], glass, dark, 2))
    # roof: a body-coloured frame round a tinted panoramic glass roof (seats show through)
    o.append(f'<path d="{rrp(-78, -34, 104, 68, 14)} {rrp(-70, -27, 88, 54, 9)}" fill="{col}" fill-rule="evenodd" stroke="{dark}" stroke-width="2.2"/>')
    o.append(rect(-70, -27, 88, 54, 9, '#16263a', None, 1, .5)); o.append(poly([(-60, -25), (-48, -25), (-62, 25), (-74, 25)], '#ffffff', op=.1))
    o.append(rect(-76, -33.5, 100, 4, 2, hi, op=.5)); o.append(rect(-76, 29.5, 100, 4, 2, hi, op=.5))
    # roof rack
    o.append(line('M-72 -31 L24 -31 M-72 31 L24 31', '#b9c0c9', 3.4)); o.append(line('M-72 -31 L24 -31 M-72 31 L24 31', '#6b7280', 1))
    o.append(line('M-52 -33 L-52 33 M-16 -33 L-16 33 M14 -33 L14 33', '#9aa3ad', 2.6))
    # steering wheel
    o.append(f'<circle cx="29" cy="-19" r="6.5" fill="none" stroke="#101216" stroke-width="3"/>'); o.append(line('M29 -25.5 L29 -12.5 M22.5 -19 L35.5 -19', '#e8ecf2', 1))
    # door seams and handles
    for i, (sx, sy) in enumerate(SEATS):
        sg = -1 if sy < 0 else 1
        o.append(line(f'M{sx - 16} {sg * 33} L{sx - 16} {sg * 39}', '#00000099', 1.3)); o.append(rect(sx - 10, sg * 36.3 - 1.2, 9, 2.6, 1.3, '#d7dce3', '#00000066', .6))
    # wing mirrors
    for sg in (-1, 1):
        o.append(rect(31, sg * 45 - 3.5, 10, 7, 3, col, dark, 1.6)); o.append(rect(33, sg * 45 - 1.5, 6, 3, 1.5, '#9fc3e8'))
    # rear: spoiler, tail lights, plate, exhaust
    o.append(rect(-92, -30, 7, 60, 3, low, dark, 1.6)); o.append(rect(-91, -28, 2.5, 56, 1.2, hi, op=.5))
    o += [rect(-96, -35, 5, 17, 2, '#c42525', dark, 1), rect(-96, 18, 5, 17, 2, '#c42525', dark, 1), rect(-97, -9, 4, 18, 1.5, '#f4f4f2', '#00000066', .8)]
    o.append(line('M-95 12 L-102 12', '#b9bec7', 3.6))
    if puffs: o += [f'<circle cx="{-105 - i * 3}" cy="{12 + (i % 2) * 3 - 1.5}" r="{2.6 + i * .5}" fill="#d2d2d7" opacity="{.5 - i * .1:.2f}"/>' for i in range(3)]
    return '<g transform="translate(48 96) scale(.92) rotate(90)">' + ''.join(o) + '</g>'
out = os.path.join(base, 'furniture', 'familycar'); os.makedirs(out, exist_ok=True)
for name, hx in COLORS.items():
    for suffix, puffs in (('', False), ('~1', True)):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#00000026"/>{car(hx, puffs)}</svg>'
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'familycar pictures')
