#!/usr/bin/env python3
"""Writes furniture/metrobus/<colour>.svg (+ ~1 twin) from tools/metrobus_art.svg: the Urbanline Metrobus, 3 tiles wide and 7 long, nose DOWN on the grid
(like the Family Car). js/npcx.js drawBus() draws doors, lights and exhaust smoke live on top, so keep the two in step. Run: python3 tools/gen_metrobus.py"""
import os, re
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLORS = {'white': '#f4f4f2', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#33353c', 'brown': '#8a5a3b', 'red': '#e03c3c',
          'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
          'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}
art = open(os.path.join(base, 'tools', 'metrobus_art.svg')).read()
inner = art[art.index('<defs>'):art.rindex('</svg>')]
def tone(hexc, t):
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    if t >= 0: r, g, b = (round(v + (255 - v) * t) for v in (r, g, b))
    else: r, g, b = (round(v * (1 + t)) for v in (r, g, b))
    return '#%02x%02x%02x' % (r, g, b)
BODY = {'#B8C0C8': -0.30, '#E2E8F0': 0.06, '#FFFFFF': 0.30, '#F8FAFC': 0.22}
S = 0.49
os.makedirs(os.path.join(base, 'furniture', 'metrobus'), exist_ok=True)
for name, hexc in COLORS.items():
    d = inner
    a = d.index('<linearGradient id="busBody"'); b = d.index('</linearGradient>', a)
    seg = d[a:b]
    for k, t in BODY.items(): seg = seg.replace(k, tone(hexc, t))
    d = d[:a] + seg + d[b:]
    if name not in ('white', 'light gray'):
        a = d.index('<linearGradient id="busBlue"'); b = d.index('</linearGradient>', a)
        seg = d[a:b].replace('#1D4ED8', tone(hexc, -0.42)).replace('#3B82F6', tone(hexc, -0.12))
        d = d[:a] + seg + d[b:]
    tyres = ''.join('<rect x="%d" y="%d" width="15" height="58" rx="6" fill="#0d0e10"/>' % (x, y) for x in (56, 249) for y in (138, 505))
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="288" height="672" viewBox="0 0 144 336">'
           '<ellipse cx="72" cy="178" rx="70" ry="160" fill="#000" fill-opacity=".15"/>'
           '<g transform="translate(72 168) rotate(180) scale(%s) translate(-160 -370)">%s%s</g></svg>' % (S, tyres, re.sub(r'\n\s*', '', d)))
    for fn in (name + '.svg', name + '~1.svg'):
        open(os.path.join(base, 'furniture', 'metrobus', fn), 'w').write(svg)
print('metrobus: ok')
