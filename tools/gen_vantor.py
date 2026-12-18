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
"""Writes furniture/vantor/<colour>.svg (+ <colour>~1.svg, with exhaust puffs): the Aeron Vantor supercar seen from above, 2 tiles wide and 4 long
(96 x 192), nose pointing down. js/npcx.js drawSuper() draws the same car live (lifting doors, lights, engine cover, flames), so keep the two in step.
Run: python3 tools/gen_vantor.py"""
import os
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLORS = {'white': '#f4f4f2', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#33353c', 'brown': '#8a5a3b', 'red': '#e03c3c',
          'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
          'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}
def shade(hex_, f):
    n = int(hex_[1:], 16); r, g, b = n >> 16, (n >> 8) & 255, n & 255
    m = lambda v: max(0, min(255, round(v * (1 + f) if f < 0 else v + (255 - v) * f)))
    return '#%02x%02x%02x' % (m(r), m(g), m(b))
def rect(x, y, w, h, r, fill, stroke=None, sw=1, op=None):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"' + (f' stroke="{stroke}" stroke-width="{sw}"' if stroke else '') + (f' opacity="{op}"' if op else '') + '/>'
def line(d, stroke, sw, op=None):
    return f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"' + (f' opacity="{op}"' if op else '') + '/>'
def poly(pts, fill, stroke=None, sw=1, op=None, join='round'):
    return '<path d="M' + ' L'.join(f'{x} {y}' for x, y in pts) + f'Z" fill="{fill}"' + (f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="{join}"' if stroke else '') + (f' opacity="{op}"' if op else '') + '/>'
def lg(i, stops, x1=0, y1=-40, x2=0, y2=40):
    return f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient>'
BODY = [(93, -6), (80, -15), (66, -22), (50, -28), (34, -33), (14, -36), (-8, -36), (-28, -40), (-62, -41), (-82, -37), (-92, -25),
        (-92, 25), (-82, 37), (-62, 41), (-28, 40), (-8, 36), (14, 36), (34, 33), (50, 28), (66, 22), (80, 15), (93, 6)]
def car(col, puffs):
    edge, hi, mid, low, deep = shade(col, -.62), shade(col, .55), shade(col, .1), shade(col, -.28), shade(col, -.45)
    o = []
    defs = lg('b', [(0, low), (.3, mid), (.5, hi), (.7, mid), (1, low)], 0, -41, 0, 41) + lg('g', [(0, '#41607f'), (1, '#0a1320')], 40, 0, 24, 0) + lg('t', [(0, '#1a1c20'), (1, '#07080a')])
    for wx, wy, w, h in [(58, -39, 38, 14), (58, 39, 38, 14), (-52, -41, 42, 16), (-52, 41, 42, 16)]:
        o.append(rect(wx - w / 2, wy - h / 2, w, h, 5, 'url(#t)'))
    o.append(poly(BODY, 'url(#b)', edge, 2.6, join='miter'))
    for sg in (-1, 1):
        # faceted hood: darker fender wedges, sharp centre arrow, nose intakes
        o.append(poly([(93, sg * 6), (80, sg * 15), (66, sg * 22), (50, sg * 28), (38, sg * 30), (44, sg * 16), (70, sg * 8)], deep, None, op=.35))
        o.append(line(f'M93 {sg * 6} L70 {sg * 8} L44 {sg * 16} L36 {sg * 30}', edge, 1.3, .9))
        o.append(line(f'M70 {sg * 8} L52 0 L40 0', edge, 1.1, .6))
        o.append(poly([(76, sg * 13), (88, sg * 8), (86, sg * 6.4), (72, sg * 10.5)], '#0b0c0f', edge, .8)); o.append(line(f'M76 {sg * 11.5} L87 {sg * 7.4}', '#f2f7ff', 1.4))   # slim headlights
        o.append(poly([(64, sg * 18), (58, sg * 24), (48, sg * 26), (54, sg * 19)], '#0b0c0f', edge, .8))                       # fender vents
        # sides: dark blade intakes, door line, mirrors
        o.append(poly([(-24, sg * 38.5), (-36, sg * 31), (-58, sg * 33), (-48, sg * 40.5)], '#0b0c0f', edge, 1))
        o.append(poly([(18, sg * 35), (28, sg * 42), (21, sg * 46), (12, sg * 38)], '#14161a', edge, 1))
        o.append(line(f'M32 {sg * 30} L28 {sg * 35} M-10 {sg * 36} L-8 {sg * 30}', edge, 1.1, .8))
        # big angular engine windows, like the photo
        o.append(poly([(-28, sg * 4), (-34, sg * 20), (-58, sg * 34), (-80, sg * 31), (-82, sg * 14), (-60, sg * 6)], '#08090b', edge, 1.5))
        o.append(line(f'M-40 {sg * 9} L-58 {sg * 16} L-74 {sg * 14} M-48 {sg * 24} L-64 {sg * 12} M-52 {sg * 30} L-70 {sg * 22}', '#7a808b', 1.4))
        o.append(f'<circle cx="-62" cy="{sg * 17}" r="4.2" fill="#23262c" stroke="#9aa0ab" stroke-width="1"/><circle cx="-62" cy="{sg * 17}" r="1.4" fill="#9aa0ab"/>')
        o.append(poly([(-82, sg * 12), (-86, sg * 18), (-90, sg * 22), (-86, sg * 24), (-83, sg * 18)], '#e0301e', edge, .8)); o.append(line(f'M-84 {sg * 14} L-88 {sg * 21}', '#ffb0a0', 1))   # tail lights
    o.append(poly([(-28, -5), (-28, 5), (-37, 0)], '#0b0c0f', edge, 1))                                     # arrow between the windows
    o.append(poly([(93, -7), (97, -4), (97, 4), (93, 7)], '#0d0e11', edge, 1))                                # splitter
    o.append('<path d="M14 -37.5 l4 -2.3 l4 2.3 v4.6 l-4 2.3 l-4 -2.3z" fill="#f4f6f9" stroke="#444" stroke-width=".8"/>')   # fuel flap, like the photo
    # open cockpit: wide windscreen, tub, red-ringed bucket seats, roll bar
    o.append(poly([(24, -30), (0, -33), (-26, -30), (-30, -22), (-30, 22), (-26, 30), (0, 33), (24, 30)], '#0b0c0f', edge, 1.6))
    o.append(poly([(40, -27), (24, -33), (24, 33), (40, 27)], 'url(#g)', edge, 1.8)); o.append(poly([(36, -24), (29, -27), (29, -6), (36, -4)], '#ffffff', op=.16))
    o.append(line('M40 -27 L24 -33 M40 27 L24 33', '#0b0c0f', 3))
    for sy in (-14, 14):
        o.append(rect(-14, sy - 11, 26, 22, 8, '#15161a', '#000', .8))
        o.append(f'<path d="M7 {sy - 9} Q-12 {sy - 11} -12 {sy} Q-12 {sy + 11} 7 {sy + 9}" fill="none" stroke="#e8381f" stroke-width="2.4" stroke-linecap="round"/><path d="M7 {sy - 9} L12 {sy - 9} M7 {sy + 9} L12 {sy + 9}" stroke="#e8381f" stroke-width="2.4" stroke-linecap="round"/>')
        o.append(rect(-20, sy - 6, 6, 12, 2.5, '#101114'))
    o.append(rect(-10, -3, 22, 6, 2, '#2a2d33')); o.append('<circle cx="8" cy="0" r="1.6" fill="#e8381f"/>')
    o.append(rect(-29, -34, 7, 68, 3, '#181a1f', edge, 1))
    # rear wing, wider than the body, with endplates
    o.append(poly([(-98, -44), (-86, -42), (-86, 42), (-98, 44)], '#101114', edge, 1.6, join='miter')); o.append(line('M-92 -40 L-92 40', '#59606b', 1)); o.append(poly([(-98, -44), (-86, -42), (-86, -37), (-98, -39)], '#1d1f25'))
    o.append(poly([(-98, 44), (-86, 42), (-86, 37), (-98, 39)], '#1d1f25'))
    if puffs: o += [f'<circle cx="{-104 - i * 3}" cy="{(i % 2) * 3 - 1.5 + 8}" r="{2.6 + i * .5}" fill="#d2d2d7" opacity="{.5 - i * .1:.2f}"/>' for i in range(3)]
    return f'<defs>{defs}</defs><g transform="translate(48 96) scale(.92) rotate(90)">' + ''.join(o) + '</g>'
out = os.path.join(base, 'furniture', 'vantor'); os.makedirs(out, exist_ok=True)
for name, hx in COLORS.items():
    for suffix, puffs in (('', False), ('~1', True)):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#000" fill-opacity=".15"/>{car(hx, puffs)}</svg>'
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'vantor pictures')
