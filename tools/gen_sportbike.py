#!/usr/bin/env python3
"""Writes furniture/sportbike/<colour>.svg (+ ~1 twin) from tools/sportbike_art.svg: the Zephyr Rapide sportbike, 1 tile wide and 3 long, nose DOWN on the grid.
js/npcx.js drawBike() draws lights and flames live on top, so keep the two in step. Run: python3 tools/gen_sportbike.py"""
import os, re
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLORS = {'white': '#f4f4f2', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#33353c', 'brown': '#8a5a3b', 'red': '#e03c3c',
          'orange': '#f28a2e', 'yellow': '#f6d43c', 'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6',
          'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}
art = open(os.path.join(base, 'tools', 'sportbike_art.svg')).read()
inner = art[art.index('<defs>'):art.rindex('</svg>')]
def tone(h, t):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    if t >= 0: r, g, b = (round(v + (255 - v) * t) for v in (r, g, b))
    else: r, g, b = (round(v * (1 + t)) for v in (r, g, b))
    return '#%02x%02x%02x' % (r, g, b)
MAP = {'#6B0B08': -0.6, '#B91C1C': -0.3, '#EF4444': 0.0, '#F87171': 0.2, '#7F1D1D': -0.5, '#FCA5A5': 0.45}
os.makedirs(os.path.join(base, 'furniture', 'sportbike'), exist_ok=True)
for name, hexc in COLORS.items():
    d = inner
    for k, t in MAP.items(): d = d.replace(k, tone(hexc, t))
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="288" viewBox="0 0 48 144">'
           '<g transform="translate(24 72) rotate(180) scale(0.3) translate(-120 -234)"><ellipse cx="122" cy="246" rx="46" ry="205" fill="#000" opacity="0.16"/>%s</g></svg>' % re.sub(r'\n\s*', '', d))
    for fn in (name + '.svg', name + '~1.svg'):
        open(os.path.join(base, 'furniture', 'sportbike', fn), 'w').write(svg)
print('sportbike: ok')
