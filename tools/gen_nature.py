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
"""Generates the Nature set (trees, flowers, rocks...) in 16 colours: python3 tools/gen_nature.py [batch]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

G, GD = '#4f9d4a', '#2f6b2f'
def sh(w=30, y=43): return rect(24 - w / 2, y, w, 3, '#000', 1.5, op=.2)
def path(d, f, s=None, w=1.5): return f'<path d="{d}" fill="{f}"' + (f' stroke="{s}" stroke-width="{w}" stroke-linejoin="round"' if s else '') + '/>'

def oak(c):   # 96x96: leaves take the colour
    d = shade(c, -.45); b = rect(24, 88, 48, 5, '#000', 2.5, op=.2)
    b += rect(41, 52, 14, 38, '#8a5a3b', 4, '#5e3b24', 2) + rect(44, 56, 3, 30, '#a87550', 1.5, op=.7)
    for x, y, r in ((30, 40, 20), (66, 40, 20), (48, 26, 24), (36, 56, 16), (60, 56, 16)): b += circ(x, y, r, c, d, 2)
    for x, y, r in ((40, 18, 8), (28, 34, 6), (58, 24, 6)): b += circ(x, y, r, shade(c, .3), op=.7)
    return svg(96, 96, b)
def pine(c):
    d = shade(c, -.5); b = rect(30, 88, 36, 5, '#000', 2.5, op=.2) + rect(42, 72, 12, 18, '#6b4a2e', 3, '#4a3220', 2)
    for y, w in ((54, 52), (36, 42), (18, 32), (4, 20)):
        b += path(f'M48 {y-14} L{48+w/2} {y+14} L{48-w/2} {y+14} Z', c, d, 2)
        b += path(f'M48 {y-14} L{48+w/2} {y+14} L48 {y+14} Z', shade(c, -.18), None)
    return svg(96, 96, b)
def palm(c):
    d = shade(c, -.5); b = rect(30, 88, 36, 5, '#000', 2.5, op=.2)
    b += path('M44 90 C40 70 46 50 54 30 L60 32 C54 52 52 70 54 90 Z', '#b98a58', '#7a5632', 2)
    for a in ('M56 30 C40 14 22 18 10 32 C26 26 42 28 56 34', 'M56 30 C74 12 90 20 92 36 C78 28 66 30 56 34', 'M56 30 C50 10 60 0 76 2 C64 8 60 18 58 32', 'M56 30 C40 8 30 4 18 8 C32 14 44 22 56 34'):
        b += path(a, c, d, 2)
    b += circ(54, 34, 4, '#6b4a2e') + circ(60, 36, 4, '#6b4a2e')
    return svg(96, 96, b)
def sakura(c):
    d = shade(c, -.35); b = rect(26, 88, 44, 5, '#000', 2.5, op=.2)
    b += path('M44 90 C44 70 40 60 30 44 M48 70 C54 60 60 52 68 40 M46 80 L46 50', 'none', None) + rect(42, 50, 12, 40, '#5e3b24', 4, '#3e2616', 2)
    for x, y, r in ((26, 40, 17), (70, 40, 17), (48, 24, 22), (36, 54, 14), (60, 54, 14), (48, 44, 16)): b += circ(x, y, r, c, d, 2)
    for x, y in ((30, 30), (60, 20), (70, 38), (40, 46), (52, 34), (24, 46), (64, 52)): b += circ(x, y, 2.2, '#fff', op=.7)
    return svg(96, 96, b)
def bush(c):
    d = shade(c, -.45); b = sh(32)
    for x, y, r in ((15, 32, 10), (33, 32, 10), (24, 26, 12), (24, 36, 9)): b += circ(x, y, r, c, d, 1.8)
    for x, y in ((18, 28), (30, 30), (24, 22), (22, 36)): b += circ(x, y, 1.8, shade(c, .4), op=.8)
    return svg(48, 48, b)

def petals(cx, cy, n, r, pr, c, d, mid):
    import math
    o = ''
    for i in range(n):
        a = 2 * math.pi * i / n; o += circ(round(cx + r * math.cos(a), 2), round(cy + r * math.sin(a), 2), pr, c, d, 1.2)
    return o + circ(cx, cy, pr * .9, mid, shade(mid, -.4), 1)
def stem(x, y0, y1): return rect(x - 1, y0, 2.2, y1 - y0, G, 1, GD, .8)
def leaf(x, y, f=1): return path(f'M{x} {y} C{x+9*f} {y-9} {x+14*f} {y-3} {x+13*f} {y+1} C{x+8*f} {y+4} {x+3*f} {y+2} {x} {y} Z', '#5fb85a', GD, 1)
def tulip(c):
    d = shade(c, -.45); b = sh(20) + stem(24, 22, 44) + leaf(24, 38) + leaf(24, 34, -1)
    b += path('M16 12 L19 24 C22 28 26 28 29 24 L32 12 L27 17 L24 9 L21 17 Z', c, d, 1.6) + path('M24 9 L27 17 L24 26 L21 17 Z', shade(c, .25))
    return svg(48, 48, b)
def daisy(c):
    d = shade(c, -.4); b = sh(20) + stem(24, 22, 44) + leaf(24, 40) + leaf(24, 35, -1)
    b += petals(24, 16, 9, 8, 4, '#fff', '#cfd3da', c)
    return svg(48, 48, b)
def sunflower(c):
    b = sh(20) + stem(24, 20, 44) + leaf(24, 40) + leaf(24, 34, -1)
    b += petals(24, 15, 12, 10, 4.2, c, shade(c, -.4), '#6b4a2e') + circ(24, 15, 5, '#6b4a2e', '#4a3220', 1)
    return svg(48, 48, b)
def rose(c):
    d = shade(c, -.45); b = sh(20) + stem(24, 22, 44) + leaf(24, 38) + leaf(24, 33, -1)
    b += circ(24, 15, 9, c, d, 1.6) + circ(24, 15, 6, shade(c, -.12), d, 1.2) + circ(24, 15, 3, shade(c, .15), d, 1)
    b += path('M18 24 L22 19 L26 19 L30 24 Z', '#4f9d4a', GD, 1)
    return svg(48, 48, b)
def lavender(c):
    d = shade(c, -.4); b = sh(24)
    for x in (16, 24, 32):
        b += stem(x, 20, 44)
        for y in range(8, 24, 4): b += circ(x - 1.5, y + 2, 2.2, c, d, .8) + circ(x + 1.5, y, 2.2, c, d, .8)
    return svg(48, 48, b)
def flowerbed(c):
    d = shade(c, -.4); b = rect(4, 30, 40, 14, '#000', 5, op=.2) + rect(3, 27, 42, 15, '#6b4a2e', 5, '#4a3220', 1.8) + rect(5, 28, 38, 5, '#8a6340', 3, op=.7)
    for x, y in ((11, 24), (21, 20), (32, 23), (38, 27), (16, 30)):
        b += stem(x, y + 3, 32) + petals(x, y, 6, 3.4, 2.4, c if (x // 2) % 2 else shade(c, .35), d, '#ffe27a')
    return svg(48, 48, b)
def sprout(c):
    d = shade(c, -.4); b = sh(18) + circ(24, 42, 6, '#6b4a2e', '#4a3220', 1.2) + stem(24, 28, 42)
    b += path('M24 32 C14 32 10 24 12 18 C20 18 24 24 24 32Z', c, d, 1.4) + path('M24 30 C34 30 38 22 36 16 C28 16 24 22 24 30Z', shade(c, .15), d, 1.4)
    return svg(48, 48, b)
BATCHES = {
 'trees': {'oak': ('Oak Tree', 'A big leafy tree. Pick any leaf colour, even autumn ones.', 2, oak), 'pine': ('Pine Tree', 'A tall evergreen. Turn it white for a snowy tree.', 2, pine),
           'palm': ('Palm Tree', 'Swaying fronds for a beach plot.', 2, palm), 'sakura': ('Blossom Tree', 'Soft petals all year round.', 2, sakura), 'bush': ('Bush', 'A round, leafy hedge bush.', 1, bush)},
 'flowers': {'tulip': ('Tulip', 'A cheerful spring tulip.', 1, tulip), 'daisy': ('Daisy', 'White petals, your choice of centre.', 1, daisy), 'sunflower': ('Sunflower', 'Always faces the light.', 1, sunflower),
             'rose': ('Rose', 'Pretty, but it does not bite.', 1, rose), 'lavender': ('Lavender', 'Purple spikes for a cottage garden.', 1, lavender), 'flowerbed': ('Flower Bed', 'A little patch of blooms in soil.', 1, flowerbed), 'sprout': ('Sprout', 'A tiny seedling.', 1, sprout)},
}

for batch in BATCHES.values():
    for key, (nm, desc, blk, fn) in batch.items():
        for n, h in COLORS.items():
            write(os.path.join(ROOT, 'furniture', key, n + '.svg'), fn(h))
        with open(os.path.join(ROOT, 'furniture', key, 'info.txt'), 'w') as f:
            f.write(f'name={nm}\ndescription={desc}\nblock={blk}\nfunction=\n')
