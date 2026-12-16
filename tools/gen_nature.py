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

def rock(c):
    d = shade(c, -.45); b = sh(34) + path('M8 40 C6 30 12 20 22 18 C32 16 42 24 40 40 Z', c, d, 2) + path('M22 18 C32 16 42 24 40 40 L28 40 C30 30 28 22 22 18Z', shade(c, -.15)) + path('M13 28 C15 24 19 22 22 22', 'none', '#fff', 1.6).replace('fill="none"', 'fill="none" opacity=".5"')
    return svg(48, 48, b)
def boulder(c):
    d = shade(c, -.45); b = rect(10, 82, 76, 6, '#000', 3, op=.2) + path('M8 84 C4 60 16 30 44 24 C70 18 92 40 88 84 Z', c, d, 2.5) + path('M44 24 C70 18 92 40 88 84 L62 84 C68 56 60 34 44 24Z', shade(c, -.15))
    b += path('M20 52 C24 42 32 36 40 34', 'none', None) + circ(30, 48, 3, '#fff', op=.25) + circ(52, 40, 2, '#fff', op=.2) + path('M40 60 L48 70 L44 82', 'none', None)
    return svg(96, 96, b)
def log(c):   # 96x48: a long log, two seats
    d = shade(c, -.5); b = rect(5, 40, 86, 4, '#000', 2, op=.2) + rect(8, 20, 84, 20, c, 6, d, 2) + rect(12, 24, 76, 3, '#fff', 1.5, op=.25)
    for x in (26, 44, 60, 74): b += rect(x, 31, 8, 1.2, d, .6, op=.6)
    b += rect(40, 8, 3, 4, '#5fb85a', 1.5) + circ(9, 30, 10, shade(c, .35), d, 2) + circ(9, 30, 6.5, shade(c, .15), d, 1) + circ(9, 30, 3, shade(c, -.15))
    b += path('M62 20 C62 12 70 10 74 12 C72 17 68 20 62 20Z', '#5fb85a', GD, 1)
    return svg(96, 48, b)
def bench(c):   # 96x48 park bench
    d = shade(c, -.5); b = rect(6, 40, 84, 4, '#000', 2, op=.2)
    for x in (12, 78): b += rect(x, 24, 6, 18, '#4a4f58', 2, '#2d3036', 1.4)
    b += rect(8, 8, 80, 6, c, 2.5, d, 1.6) + rect(8, 16, 80, 6, c, 2.5, d, 1.6) + rect(8, 26, 80, 8, shade(c, .12), 3, d, 1.8) + rect(10, 27.5, 76, 2.4, '#fff', 1.2, op=.3)
    return svg(96, 48, b)
def stump(c):
    d = shade(c, -.5); b = sh(32) + rect(10, 22, 28, 20, c, 6, d, 2) + rect(12, 25, 4, 15, '#fff', 2, op=.2)
    b += '<ellipse cx="24" cy="22" rx="14" ry="7" fill="%s" stroke="%s" stroke-width="2"/>' % (shade(c, .35), d) + '<ellipse cx="24" cy="22" rx="9" ry="4.2" fill="none" stroke="%s" stroke-width="1"/>' % d + '<ellipse cx="24" cy="22" rx="4" ry="2" fill="none" stroke="%s" stroke-width="1"/>' % d
    return svg(48, 48, b)
def mushroom(c):
    d = shade(c, -.45); b = sh(26) + rect(20, 26, 9, 16, '#f2e8d5', 3, '#b9a98a', 1.5) + path('M7 28 C7 12 41 12 41 28 C41 31 7 31 7 28 Z', c, d, 2)
    for x, y, r in ((16, 21, 3), (26, 17, 3.4), (33, 24, 2.6), (22, 26, 1.8)): b += circ(x, y, r, '#fff', op=.9)
    return svg(48, 48, b)
def fern(c):
    d = shade(c, -.45); b = sh(30)
    for ang, x in ((-50, 8), (-25, 14), (0, 24), (25, 34), (50, 40)):
        b += f'<g transform="rotate({ang} 24 44)">' + path('M24 44 C20 30 22 16 24 6 C26 16 28 30 24 44Z', c, d, 1.4) + rect(23.6, 8, .8, 34, d, .4, op=.6) + '</g>'
    return svg(48, 48, b)
def grass(c):
    d = shade(c, -.4); b = sh(28)
    for x, h, w in ((12, 22, 5), (18, 30, 5), (24, 36, 6), (30, 28, 5), (36, 20, 5)):
        b += path(f'M{x-w/2} 44 C{x-w/2} {44-h*.6} {x} {44-h*.9} {x+2} {44-h} C{x+w/2} {44-h*.5} {x+w/2} 44 {x+w/2} 44Z', c, d, 1.2)
    return svg(48, 48, b)
def campfire(c):
    d = shade(c, -.5); b = sh(34) + rect(6, 38, 36, 5, '#6b4a2e', 2.5, '#4a3220', 1.5).replace('<rect', '<rect transform="rotate(-8 24 40)"', 1)
    b += rect(8, 38, 34, 5, '#8a5a3b', 2.5, '#4a3220', 1.5).replace('<rect', '<rect transform="rotate(8 24 40)"', 1)
    b += path('M24 6 C34 18 38 26 34 34 C32 40 16 40 14 34 C10 26 18 18 24 6Z', c, d, 1.8) + path('M24 18 C30 26 31 32 28 36 C26 39 21 39 20 36 C17 32 19 26 24 18Z', shade(c, .4)) + path('M24 28 C27 31 27 35 24 36 C21 35 21 31 24 28Z', '#fff7c2')
    return svg(48, 48, b)
def haybale(c):
    d = shade(c, -.5); b = rect(5, 40, 38, 4, '#000', 2, op=.2) + rect(5, 18, 38, 24, c, 5, d, 2)
    for x in (16, 32): b += rect(x, 18, 2.4, 24, shade(c, -.55), 1, op=.7)
    for y in (24, 30, 36): b += rect(8, y, 32, 1.1, d, .5, op=.45)
    return svg(48, 48, b)
def pond(c):
    d = shade(c, -.4); b = '<ellipse cx="24" cy="30" rx="21" ry="14" fill="#9a9a8a" stroke="#6a6a5a" stroke-width="2"/><ellipse cx="24" cy="29" rx="18" ry="11.5" fill="%s" stroke="%s" stroke-width="1.5"/>' % (c, d)
    b += '<ellipse cx="18" cy="26" rx="6" ry="2" fill="#fff" opacity=".4"/>' + circ(32, 32, 4, '#4faa4f', '#2f6b2f', 1) + path('M32 32 L36 30 L35 34Z', c)
    b += circ(33, 30.5, 1.6, '#f8a5c9')
    return svg(48, 48, b)

def birch(c):
    d = shade(c, -.45); b = rect(28, 88, 40, 5, '#000', 2.5, op=.2) + rect(42, 40, 12, 50, '#f2f2ee', 4, '#9a9a94', 2)
    for y in (48, 58, 68, 78): b += rect(42, y, 7, 2.4, '#33353c', 1)
    for x, y, r in ((34, 30, 16), (62, 30, 16), (48, 18, 18), (48, 38, 14)): b += circ(x, y, r, c, d, 2)
    for x, y in ((40, 14), (30, 28), (58, 22)): b += circ(x, y, 5, shade(c, .3), op=.7)
    return svg(96, 96, b)
def appletree(c):
    d = shade(c, -.45); b = rect(24, 88, 48, 5, '#000', 2.5, op=.2) + rect(41, 54, 14, 36, '#8a5a3b', 4, '#5e3b24', 2)
    for x, y, r in ((30, 40, 19), (66, 40, 19), (48, 26, 23), (48, 50, 15)): b += circ(x, y, r, '#4f9d4a', GD, 2)
    for x, y in ((30, 36), (52, 24), (66, 42), (42, 48), (58, 54), (24, 48)): b += circ(x, y, 4.5, c, shade(c, -.45), 1.4) + circ(x - 1, y - 1.5, 1.1, '#fff', op=.6)
    return svg(96, 96, b)
def bamboo(c):
    d = shade(c, -.5); b = sh(26)
    for x, h in ((14, 34), (24, 42), (34, 30)):
        b += rect(x - 2.5, 44 - h, 5, h, c, 2, d, 1.4)
        for y in range(44 - h + 8, 44, 10): b += rect(x - 3.2, y, 6.4, 2, d, 1)
        b += path(f'M{x} {44-h+6} C{x+9} {44-h+2} {x+13} {44-h+8} {x+13} {44-h+8} C{x+6} {44-h+10} {x} {44-h+8} {x} {44-h+6}Z', '#5fb85a', GD, .8)
    return svg(48, 48, b)
def pumpkin(c):
    d = shade(c, -.45); b = sh(34)
    for x, w in ((10, 14), (30, 14), (17, 16)): b += '<ellipse cx="%s" cy="30" rx="%s" ry="13" fill="%s" stroke="%s" stroke-width="1.8"/>' % (x + 7, w / 2 + 2, c if x != 17 else shade(c, .12), d)
    b += rect(22, 12, 5, 8, '#5a7a3a', 2, '#3a5a22', 1.2) + path('M27 16 C34 12 38 16 36 20 C32 20 29 19 27 16Z', '#5fb85a', GD, 1)
    return svg(48, 48, b)
def pumpkin_face(c, lit):
    ink = '#ffd23c' if lit else '#3a2410'; b = pumpkin(c)[:-7] if False else ''
    f = path('M13 24 L19 24 L16 19Z', ink) + path('M29 24 L35 24 L32 19Z', ink) + path('M24 27 L21.5 31 L26.5 31Z', ink)
    f += path('M14 34 L18 37 L21 34 L24 37 L27 34 L30 37 L34 34 L32 39 L28 40 L24 38 L20 40 L16 39Z', ink)
    if lit: f = ell_glow(24, 30, 15) + f
    return f
def ell_glow(cx, cy, r): return '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="#ffb347" opacity=".35"/>' % (cx, cy, r + 4, r)
def pumpkin_stage(c, lit):
    s = pumpkin(c); return s.replace('</svg>', pumpkin_face(c, lit) + '</svg>')
def beehive(c):
    d = shade(c, -.5); b = sh(28) + rect(12, 40, 24, 4, '#8a5a3b', 1.5, '#5e3b24', 1.2)
    for i, y in enumerate((34, 26, 18, 10)):
        w = 26 - i * 4; b += rect(24 - w / 2, y, w, 9, c, 4, d, 1.6)
    b += '<ellipse cx="24" cy="36" rx="4" ry="3" fill="#33353c"/>' + circ(36, 22, 1.4, '#f6d43c', '#33353c', .6) + circ(38, 26, 1.2, '#f6d43c', '#33353c', .6)
    return svg(48, 48, b)
def cattail(c):
    d = shade(c, -.5); b = sh(26)
    for x, h in ((16, 34), (24, 40), (32, 30)):
        b += stem(x, 44 - h, 44) + rect(x - 2.2, 44 - h - 3, 4.4, 12, c, 2.2, d, 1.2) + path(f'M{x} 44 C{x-6} 30 {x-8} 26 {x-9} 22 C{x-3} 28 {x} 36 {x} 44Z', '#5fb85a', GD, .8)
    return svg(48, 48, b)
def snowman(c):
    d = shade(c, -.35); b = sh(30) + circ(24, 34, 11, c, d, 1.8) + circ(24, 18, 8, c, d, 1.8)
    b += circ(21, 16, 1.3, '#222') + circ(27, 16, 1.3, '#222') + path('M24 18 L31 20 L24 21Z', '#f28a2e') + rect(14, 8, 20, 3, '#33353c', 1) + rect(18, 1, 12, 8, '#33353c', 1.5) + rect(14, 24, 20, 3, '#e03c3c', 1.5)
    b += circ(24, 31, 1.3, '#222') + circ(24, 37, 1.3, '#222')
    return svg(48, 48, b)
BATCHES = {
 'trees': {'oak': ('Oak Tree', 'A big leafy tree. Pick any leaf colour, even autumn ones.', 2, oak), 'pine': ('Pine Tree', 'A tall evergreen. Turn it white for a snowy tree.', 2, pine),
           'palm': ('Palm Tree', 'Swaying fronds for a beach plot.', 2, palm), 'sakura': ('Blossom Tree', 'Soft petals all year round.', 2, sakura), 'bush': ('Bush', 'A round, leafy hedge bush.', 1, bush)},
 'flowers': {'tulip': ('Tulip', 'A cheerful spring tulip.', 1, tulip), 'daisy': ('Daisy', 'White petals, your choice of centre.', 1, daisy), 'sunflower': ('Sunflower', 'Always faces the light.', 1, sunflower),
             'rose': ('Rose', 'Pretty, but it does not bite.', 1, rose), 'lavender': ('Lavender', 'Purple spikes for a cottage garden.', 1, lavender), 'flowerbed': ('Flower Bed', 'A little patch of blooms in soil.', 1, flowerbed), 'sprout': ('Sprout', 'A tiny seedling.', 1, sprout)},
 'ground': {'rock': ('Rock', 'A small mossy rock.', 1, rock), 'boulder': ('Boulder', 'A big heavy boulder.', 2, boulder), 'log': ('Log', 'A long fallen log. Several people can sit on it; use the arrow keys to slide along.', 2, log), 'stump': ('Tree Stump', 'Rings and all. Sit on it.', 1, stump),
            'mushroom': ('Mushroom', 'Spotted toadstool.', 1, mushroom), 'fern': ('Fern', 'A leafy forest fern.', 1, fern), 'grass': ('Tall Grass', 'A tuft of tall grass.', 1, grass),
            'campfire': ('Campfire', 'Crackling logs and flames.', 1, campfire), 'haybale': ('Hay Bale', 'Farm fresh. Sit on it.', 1, haybale), 'bench': ('Park Bench', 'A wooden bench for two or more. Slide along with the arrow keys.', 2, bench), 'pond': ('Pond', 'A tiny pond with a lily pad.', 1, pond)},
 'more': {'birch': ('Birch Tree', 'White bark, light leaves.', 2, birch), 'appletree': ('Apple Tree', 'Pick the apple colour: red, green, yellow...', 2, appletree), 'bamboo': ('Bamboo', 'Tall green-ish stalks.', 1, bamboo), 'pumpkin': ('Pumpkin', 'Carve a face, then light it up.', 1, pumpkin),
          'beehive': ('Beehive', 'Buzzing quietly.', 1, beehive), 'cattail': ('Cattails', 'A pond-side reed.', 1, cattail), 'snowman': ('Snowman', 'Hat, scarf, carrot nose.', 1, snowman)},
}

LEAD = "// Blockhaven nature piece function\n"
SIT = ('Sit down', 'export default api => api.sit();\n')
SLIDE = ('Sit down', 'export default api => { api.sit(); api.say("\\u25C0 \\u25B6 to change seats."); };\n')
def talk(msgs, snd='click'): return 'const L = %s;\nexport default api => { const i = (api.state.i || 0) %% L.length; api.state.i = i + 1; api.say(L[i]); api.sound("%s"); };\n' % (msgs, snd)
def glowfn(col, r, on, off): return 'export default api => { const on = !api.state.on; api.state.on = on; api.glow(on ? "%s" : null, %d); api.say(on ? "%s" : "%s"); api.sound("switch"); };\n' % (col, r, on, off)
PUMPKIN_JS = 'export default api => { const s = api.state.stage | 0;\n  if (s === 0) { api.state.stage = 1; api.say("Carved a spooky face!"); api.sound("click"); return; }\n  if (s === 1) { api.state.stage = 2; api.glow("#ffb347", 3); api.say("Lit it up. Perfect!"); api.sound("switch"); return; }\n  delete api.state.stage; api.glow(null, 3); api.say("Blew it out. Time for a fresh one."); api.sound("pop"); };\n'
FUNCS = {
 'stump': ('Sit down', SIT[1]), 'log': ('Sit down', SLIDE[1]), 'bench': ('Sit down', SLIDE[1]), 'haybale': ('Sit down', SIT[1]), 'rock': ('Sit down', SIT[1]), 'boulder': ('Sit on the boulder', SIT[1]),
 'campfire': ('Light / put out', glowfn('#ff9a3c', 4, 'Got the fire going!', 'Fire is out. Smells like smoke.')),
 'pumpkin': ('Carve / light', PUMPKIN_JS),
 'appletree': ('Pick an apple', talk('["Snagged an apple. Crunchy!", "Another apple, why not.", "Plenty more where that came from."]', 'click')),
 'sakura': ('Shake the tree', talk('["Petals are falling... so pretty!", "I could stay here all day."]')),
 'oak': ('Rest in the shade', talk('["Ahh, nice and shady.", "A leaf just landed on my head."]')),
 'pine': ('Sniff the pine', talk('["Mmm, smells like a forest.", "Fresh pine, love it."]')),
 'palm': ('Look up', talk('["Is that a coconut up there?", "Beach vibes."]')),
 'birch': ('Pat the bark', talk('["Smooth, papery bark.", "Listen to the leaves rustle."]')),
 'beehive': ('Listen', talk('["Shh... can you hear the buzzing?", "Busy little bees.", "No honey theft today."]')),
 'snowman': ('Chat', talk('["Hello, Mr. Snowman!", "Nice scarf!", "I think he is smiling at me."]')),
 'mushroom': ('Poke it', talk('["Boing! So squishy.", "Definitely not eating this."]')),
 'sunflower': ('Smell', talk('["Following the sun, just like me.", "Save me some seeds!"]')),
 'rose': ('Smell', talk('["Smells lovely.", "Ouch! Thorn."]')),
 'lavender': ('Smell', talk('["So calming.", "Smells like a spa."]')),
 'daisy': ('Pick petals', talk('["Loves me...", "Loves me not...", "Loves me!"]')),
 'tulip': ('Smell', talk('["Spring has arrived!"]')),
 'pond': ('Look in', talk('["Ooh, ripples and a lily pad.", "Did a frog just hop by?"]', 'water')),
}

for batch in BATCHES.values():
    for key, (nm, desc, blk, fn) in batch.items():
        for n, h in COLORS.items():
            write(os.path.join(ROOT, 'furniture', key, n + '.svg'), fn(h))
            if key == 'pumpkin':
                for s, lit in ((1, False), (2, True)): write(os.path.join(ROOT, 'furniture', key, n + f'~{s}.svg'), pumpkin_stage(h, lit))
        with open(os.path.join(ROOT, 'furniture', key, 'info.txt'), 'w') as f:
            fn = FUNCS.get(key)
            f.write(f'name={nm}\ndescription={desc}\nblock={blk}\nfunction={fn[0] if fn else ""}\n')
        fj = os.path.join(ROOT, 'furniture', key, 'function.js')
        if fn:
            hdr = open(os.path.join(ROOT, 'furniture', 'lamp', 'function.js')).read().split('// Toggle the lamp')[0]
            open(fj, 'w').write(hdr + fn[1])
        elif os.path.exists(fj): os.remove(fj)
