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
BODY = [(93, -7), (86, -13), (62, -21), (46, -26), (32, -31), (18, -35), (-10, -37), (-40, -40), (-70, -40), (-86, -34), (-92, -22),
        (-92, 22), (-86, 34), (-70, 40), (-40, 40), (-10, 37), (18, 35), (32, 31), (46, 26), (62, 21), (86, 13), (93, 7)]
def car(col, puffs):
    edge, hi, mid, low = shade(col, -.6), shade(col, .5), shade(col, .15), shade(col, -.3)
    o = []
    defs = lg('b', [(0, low), (.22, mid), (.5, hi), (.78, mid), (1, low)]) + lg('g', [(0, '#3a5877'), (1, '#0b1522')], 0, 0, 14, 0) + lg('t', [(0, '#17191d'), (1, '#0a0b0d')])
    for wx, wy, w, h in [(56, -41, 34, 12), (56, 41, 34, 12), (-56, -42, 38, 14), (-56, 42, 38, 14)]:
        o.append(rect(wx - w / 2, wy - h / 2, w, h, 5, 'url(#t)'))
    o.append(poly(BODY, 'url(#b)', edge, 2.4, join='miter'))
    for sg in (-1, 1):
        o.append(line(f'M90 {sg * 3} L48 {sg * 7} L36 {sg * 17}', edge, 1.1, .8))                 # bonnet creases
        o.append(line(f'M86 {sg * 12} L60 {sg * 20} L40 {sg * 25}', '#ffffff', 1, .35))
        o.append(poly([(62, sg * 18), (82, sg * 10), (79, sg * 8), (60, sg * 13)], '#e8f1fa', edge, .9)); o.append(line(f'M64 {sg * 15.5} L79 {sg * 9.5}', '#ffd25a', 1))   # headlights
        o.append(poly([(-26, sg * 38.5), (-36, sg * 30), (-52, sg * 31), (-47, sg * 39.5)], '#0c0d10', edge, 1))   # side intakes
        o.append(poly([(20, sg * 34), (29, sg * 41), (23, sg * 44.5), (16, sg * 38)], '#111317', edge, 1))           # mirrors
        o.append(line(f'M31 {sg * 28} L28 {sg * 34} M-8 {sg * 37} L-7 {sg * 31}', edge, 1, .7))                        # door cut lines
        o.append(poly([(-36, sg * 5), (-42, sg * 22), (-74, sg * 24), (-80, sg * 9), (-60, sg * 5)], '#08090b', edge, 1.2))   # engine windows
        o.append(line(f'M-46 {sg * 8} L-60 {sg * 14} L-72 {sg * 12} M-52 {sg * 19} L-64 {sg * 9}', '#5b616c', 1.3)); o.append(f'<circle cx="-56" cy="{sg * 14}" r="3" fill="#2a2d33" stroke="#7c828d" stroke-width=".8"/>')
        o.append(poly([(-79, sg * 8), (-84, sg * 14), (-88, sg * 21), (-82, sg * 21), (-78, sg * 14)], '#e0301e', edge, .8)); o.append(line(f'M-81 {sg * 10} L-85 {sg * 18}', '#ff9d8a', .9))   # tail lights
    o.append(poly([(93, -9), (96, -6), (96, 6), (93, 9)], '#0d0e11', edge, 1))                                   # splitter
    o.append('<circle cx="62" cy="0" r="3.2" fill="#c9a54a" stroke="#4b3a12" stroke-width=".8"/>')               # fake badge
    # open cockpit: tub, windscreen, red-lined bucket seats, roll hoops
    o.append(poly([(26, -19), (12, -23), (-20, -23), (-24, -18), (-24, 18), (-20, 23), (12, 23), (26, 19)], '#0c0d10', edge, 1.4))
    o.append(poly([(40, -19), (26, -23), (26, 23), (40, 19)], 'url(#g)', edge, 1.6)); o.append(poly([(36, -17), (30, -19), (30, -6), (36, -5)], '#ffffff', op=.15))
    o.append(rect(-8, -2, 22, 4, 1.5, '#2a2d33')); o.append('<circle cx="10" cy="0" r="1.4" fill="#e0301e"/>')
    for sy in (-13, 13):
        o.append(rect(-14, sy - 10, 20, 20, 7, '#14151a', '#000', .8)); o.append(rect(-11, sy - 7, 14, 14, 5, 'none', '#e0301e', 2)); o.append(rect(-18, sy - 5, 5, 10, 2, '#14151a'))
    o.append(rect(-27, -24, 5, 48, 2, '#1b1d22', edge, .8))
    # rear wing
    o.append(rect(-96, -38, 12, 76, 2.5, '#101114', edge, 1.4)); o.append(line('M-92 -35 L-92 35', '#4a4f58', 1)); o.append(rect(-96, -38, 12, 4, 1.5, '#1b1d22')); o.append(rect(-96, 34, 12, 4, 1.5, '#1b1d22'))
    if puffs: o += [f'<circle cx="{-104 - i * 3}" cy="{(i % 2) * 3 - 1.5 + 8}" r="{2.6 + i * .5}" fill="#d2d2d7" opacity="{.5 - i * .1:.2f}"/>' for i in range(3)]
    return f'<defs>{defs}</defs><g transform="translate(48 96) scale(.92) rotate(90)">' + ''.join(o) + '</g>'
out = os.path.join(base, 'furniture', 'vantor'); os.makedirs(out, exist_ok=True)
for name, hx in COLORS.items():
    for suffix, puffs in (('', False), ('~1', True)):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="192" height="384" viewBox="0 0 96 192"><ellipse cx="48" cy="104" rx="46" ry="84" fill="#00000026"/>{car(hx, puffs)}</svg>'
        with open(os.path.join(out, f'{name}{suffix}.svg'), 'w') as f: f.write(svg)
print('wrote', len(COLORS) * 2, 'vantor pictures')
