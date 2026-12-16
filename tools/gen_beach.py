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
"""Generates the Beach set. Art for state.stage N is '<colour>~N.svg': python3 tools/gen_beach.py"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def path(d, f, s=None, w=1.5, op=None):
    return f'<path d="{d}" fill="{f}"' + (f' stroke="{s}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"' if s else '') + (f' opacity="{op}"' if op else '') + '/>'
def ell(cx, cy, rx, ry, f, s=None, w=1.5, op=None):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{f}"' + (f' stroke="{s}" stroke-width="{w}"' if s else '') + (f' opacity="{op}"' if op else '') + '/>'
def line(x1, y1, x2, y2, s, w=1): return f'<path d="M{x1} {y1} L{x2} {y2}" stroke="{s}" stroke-width="{w}" stroke-linecap="round" fill="none"/>'
CONF = ['#e03c3c', '#f6d43c', '#3166e0', '#2fa953', '#d63fc0', '#f28a2e']
def confetti(pts):
    return ''.join(rect(x, y, 2.4, 1.4, CONF[i % 6], .4).replace('<rect', f'<rect transform="rotate({i*47 % 180} {x} {y})"', 1) for i, (x, y) in enumerate(pts))

SAND, SANDD, WATER = '#e8cf8f', '#b99a55', '#4fb8e8'
def sh(w=30, y=43): return ell(24, y + 1.5, w / 2, 2.6, '#000', op=.15)

def sandcastle(c, st):   # colour = the pail
    d = shade(c, -.45); b = sh(38)
    if st == 3:
        b += ell(24, 40, 17, 4.5, SAND, SANDD, 1.6) + ell(24, 40, 12, 2.6, '#f3e2b0') + path('M2 42 C8 38 14 44 22 41 C30 38 36 44 46 40 L46 46 L2 46Z', WATER, '#2b86b8', 1.4, .85)
        for x in (7, 17, 28, 39): b += ell(x, 42, 3.2, 1.2, '#ffffff', op=.85)
        return svg(48, 48, b + path('M30 38 C30 34 36 34 36 38Z', '#f7c6d8', '#c58aa3', 1))
    if st == 0:
        b += path('M6 42 C8 30 16 24 24 24 C32 24 40 30 42 42Z', SAND, SANDD, 1.8) + path('M24 24 C32 24 40 30 42 42 L30 42 C30 34 28 28 24 24Z', '#d6bb78')
        b += path('M30 33 L33 43 L43 43 L46 33Z', c, d, 1.5) + ell(38, 33, 8, 2.4, shade(c, .25), d, 1.3) + rect(12, 30, 2.4, 12, '#8a6340', 1, '#5e3b24', 1) + path('M9 30 L17 30 L16 25 L10 25Z', '#bfc6d0', '#7b8492', 1)
        return svg(48, 48, b)
    b += rect(7, 22, 34, 21, SAND, 2, SANDD, 1.8) + rect(7, 22, 34, 4, '#f3e2b0', 1, None, 0)
    for x in (8, 17, 26, 35): b += rect(x, 17, 5, 6, SAND, 1, SANDD, 1.4)
    if st == 1: b = sh(38) + rect(14, 24, 20, 19, SAND, 2, SANDD, 1.8) + rect(14, 24, 20, 4, '#f3e2b0') + ''.join(rect(x, 19, 5, 6, SAND, 1, SANDD, 1.4) for x in (14, 21.5, 29))
    else:
        for x in (3, 34): b += rect(x, 10, 11, 33, SAND, 2.5, SANDD, 1.8) + rect(x, 10, 11, 4, '#f3e2b0') + ''.join(rect(x + dx, 5, 3.4, 6, SAND, .8, SANDD, 1.3) for dx in (0, 3.8, 7.6)) + rect(x + 3.5, 20, 4, 6, '#6b5530', 1)
        b += path('M19 43 L19 33 C19 28 29 28 29 33 L29 43Z', '#6b5530', SANDD, 1.4) + rect(23.2, 0, 1.4, 9, '#8a6340', .5) + path('M24.6 0 L32 3 L24.6 6Z', c, d, 1)
    return svg(48, 48, b)

def beachumbrella(c, st):
    d = shade(c, -.45)
    if st == 1:
        b = sh(16) + rect(23, 4, 2.4, 40, '#e8e0cf', 1, '#b3a98f', 1) + path('M24 6 C18 12 16 30 22 40 L26 40 C32 30 30 12 24 6Z', c, d, 1.6) + path('M24 6 C24 20 24 30 24 40', 'none', '#ffffff', 2, .7) + circ(24, 4, 2, '#e8e0cf', '#b3a98f', 1)
        return svg(48, 48, b)
    b = sh(20) + rect(23, 10, 2.4, 34, '#e8e0cf', 1, '#b3a98f', 1) + path('M2 20 C4 6 20 2 24 2 C28 2 44 6 46 20 C42 17 38 17 35 20 C32 17 28 17 24 20 C20 17 16 17 13 20 C10 17 6 17 2 20Z', c, d, 1.8)
    for x in (9, 24, 39): b += path(f'M24 2 C{(24+x)/2} 6 {x} 12 {x} 19', 'none', '#ffffff', 3.2, .85)
    return svg(48, 48, b + circ(24, 2, 2, '#e8e0cf', '#b3a98f', 1))

def sunbed(c, st):   # 48x96, head (pillow) end at the top
    d = shade(c, -.45); b = ell(24, 90, 22, 4, '#000', op=.15)
    b += rect(6, 8, 36, 80, '#e8e0cf', 5, '#b3a98f', 2) + rect(9, 12, 30, 72, c, 3, d, 1.6)
    for y in range(20, 84, 10): b += rect(9, y, 30, 4.5, '#ffffff', 0, None, 0, .75)
    b += rect(12, 14, 24, 14, '#ffffff', 5, '#c9ced6', 1.5) + rect(14, 17, 20, 2.4, '#ffffff', 1, None, 0) + ell(24, 21, 6, 4, shade('#ffffff', -.08), None)
    b += rect(8, 84, 5, 7, '#8b8f96', 1.5) + rect(35, 84, 5, 7, '#8b8f96', 1.5)
    return svg(48, 96, b)

def deckchair(c, st):
    d = shade(c, -.45); b = sh(32) + path('M8 44 L18 18', 'none', '#8a5a3b', 3) + path('M40 44 L30 18', 'none', '#8a5a3b', 3) + rect(11, 8, 26, 24, c, 3, d, 1.8)
    for y in (14, 20, 26): b += rect(11, y, 26, 3.2, '#ffffff', 0, None, 0, .85)
    b += path('M10 30 C10 34 38 34 38 30 L36 38 C30 40 18 40 12 38Z', shade(c, .1), d, 1.6) + rect(10, 36, 4, 9, '#8a5a3b', 1.5, '#5e3b24', 1.2) + rect(34, 36, 4, 9, '#8a5a3b', 1.5, '#5e3b24', 1.2)
    return svg(48, 48, b)

def icecream(c, st):
    d = shade(c, -.4); b = sh(20) + path('M15 25 L24 46 L33 25Z', '#e0a85a', '#a8742c', 1.6)
    for x1, y1, x2, y2 in ((18, 28, 27, 40), (22, 26, 29, 36), (30, 28, 21, 40), (26, 26, 19, 36)): b += line(x1, y1, x2, y2, '#a8742c', .9)
    if st == 3: return svg(48, 48, b + confetti([(14, 44), (32, 43), (24, 46)]))
    scoops = [(24, 22, '#f7c6d8'), (24, 14, '#ffffff'), (24, 6, c)]
    for i, (x, y, col) in enumerate(scoops[:3 - st][::-1] if False else scoops):
        pass
    cols = ['#f7c6d8', '#f5ecd8', c]; n = 3 - st; y = 23
    for i in range(n):
        col = cols[i if st == 0 else i + st] if False else cols[(3 - n) + i]; yy = 26 - i * 6.5
        b += path(f'M12 {yy+2} C10 {yy-7} 38 {yy-7} 36 {yy+2} C38 {yy+6} 30 {yy+7} 24 {yy+4.5} C18 {yy+7} 10 {yy+6} 12 {yy+2}Z', col, shade(col, -.35), 1.5) + ell(18, yy - 4, 3, 1.6, '#ffffff', op=.5)
    top = 26 - (n - 1) * 6.5
    if st == 0:
        for x, y2, col in ((19, top - 3, '#e03c3c'), (25, top - 5, '#2bc9d8'), (30, top - 2, '#f6d43c'), (22, top - 1, '#d63fc0')): b += rect(x, y2, 2.2, .9, col, .4)
        b += circ(24, top - 6.5, 2.4, '#e03c3c', '#8a1f1f', .9)
    return svg(48, 48, b)

def cooler(c, st):
    d = shade(c, -.45); b = sh(36) + rect(6, 20, 36, 24, c, 3, d, 1.8) + rect(6, 20, 36, 5, shade(c, .15), 2, d, 1.4)
    if st == 0: return svg(48, 48, b + rect(4, 14, 40, 8, '#ffffff', 3, '#c9ced6', 1.8) + path('M19 14 C19 8 29 8 29 14', 'none', '#6b727d', 2.2) + rect(10, 28, 28, 2, '#ffffff', 1, None, 0, .6))
    b = sh(36) + rect(6, 3, 36, 12, '#ffffff', 3, '#c9ced6', 1.8) + rect(18, 7, 12, 4, '#cfd5de', 2) + rect(6, 22, 36, 22, c, 3, d, 1.8) + path('M6 22 L42 22 L40 26 L8 26Z', '#2b2e36')
    for x, col in ((10, '#e03c3c'), (18, '#3166e0'), (26, '#2fa953'), (34, '#f28a2e')):
        if st == 2 and x == 18: continue
        b += rect(x, 16, 6, 12, col, 1.5, shade(col, -.4), 1) + rect(x + 1.2, 15, 3.6, 2, '#cfd5de', .6)
    b += ''.join(circ(x, y, 3, '#e9f6ff', '#a9d4ea', .8) for x, y in ((12, 27), (21, 28), (31, 27), (38, 27)))
    return svg(48, 48, b)

def beachball(c, st):
    d = shade(c, -.4); b = sh(24) + circ(24, 26, 16, '#ffffff', '#b9bfc7', 2)
    for a0 in range(0, 360, 120):
        import math as m
        p0 = (24 + 16 * m.cos(m.radians(a0)), 26 + 16 * m.sin(m.radians(a0))); p1 = (24 + 16 * m.cos(m.radians(a0 + 60)), 26 + 16 * m.sin(m.radians(a0 + 60)))
        b += path(f'M24 26 L{p0[0]:.1f} {p0[1]:.1f} A16 16 0 0 1 {p1[0]:.1f} {p1[1]:.1f}Z', c, d, 1.2)
    b += circ(24, 26, 3, '#f6d43c', '#a8901c', 1) + ell(18, 17, 4, 2.4, '#ffffff', op=.55) + circ(24, 26, 16, 'none', '#b9bfc7', 1.8)
    return svg(48, 48, b)

def surfboard(c, st):
    d = shade(c, -.45); b = sh(18) + ell(24, 43, 4, 1.6, SAND, SANDD, 1) + path('M24 1 C36 10 36 34 31 43 L17 43 C12 34 12 10 24 1Z', c, d, 2) + path('M24 1 L24 43', 'none', '#ffffff', 2.4, .8)
    b += path('M14 18 C20 22 28 22 34 18 L34 22 C28 26 20 26 14 22Z', '#ffffff', None, 0, .8) + path('M16 30 C21 33 27 33 32 30', 'none', '#f6d43c', 2) + path('M20 6 C21 12 21 20 20 28', 'none', '#fff', 1.6, .5)
    return svg(48, 48, b + path('M24 43 L24 47', 'none', '#2d3036', 2))

def tikitorch(c, st):
    d = shade(c, -.5); b = sh(14) + rect(21.5, 18, 5, 26, c, 2, d, 1.6)
    for y in (24, 31, 38): b += rect(21, y, 6, 2, d, .6, None, 0, .5)
    b += path('M16 12 L32 12 L28 20 L20 20Z', '#6b4a2e', '#3e2616', 1.6) + ell(24, 12, 8, 2.4, '#2b2e36', '#3e2616', 1.2)
    if st == 1: b += path('M24 2 C32 10 32 14 29 16 C27 18 21 18 19 16 C16 14 17 10 24 2Z', '#ff9a3c', '#d4561a', 1.4) + path('M24 8 C28 12 28 15 26 16 C25 17 23 17 22 16 C20 15 21 12 24 8Z', '#ffe27a') + ell(24, 6, 8, 8, '#ffb347', None, 0, .18)
    else: b += path('M22 11 L24 8 L26 11Z', '#3a2410')
    return svg(48, 48, b)

def crab(c, st):
    d = shade(c, -.45); b = sh(30)
    for x in (12, 16, 20, 28, 32, 36): b += line(x, 36, x + (-5 if x < 24 else 5), 43, d, 1.6)
    up = st == 1; cl = (-1, 1)
    for s in cl:
        x0 = 24 + s * 8; b += line(x0, 28, 24 + s * 16, 18 if up else 26, d, 2) + path(f'M{24+s*16-5} {18 if up else 26} C{24+s*16-8} {10 if up else 18} {24+s*16+8} {10 if up else 18} {24+s*16+5} {18 if up else 26} L{24+s*16} {21 if up else 28}Z', c, d, 1.5)
    b += ell(24, 32, 12, 8, c, d, 1.8) + circ(19, 22, 2.6, '#ffffff', d, 1) + circ(29, 22, 2.6, '#ffffff', d, 1) + circ(19, 22.4, 1.2, '#222') + circ(29, 22.4, 1.2, '#222') + line(19, 24, 19, 28, d, 1.2) + line(29, 24, 29, 28, d, 1.2) + path('M20 34 C23 36.5 25 36.5 28 34', 'none', d, 1.4)
    return svg(48, 48, b)

def shell(c, st):
    d = shade(c, -.4); b = sh(24) + path('M24 6 C40 8 44 30 38 40 C32 44 16 44 10 40 C4 30 8 8 24 6Z', c, d, 1.8)
    for x in (12, 18, 24, 30, 36): b += path(f'M24 40 L{x} 12', 'none', d, 1.3, .8)
    b += path('M17 42 L31 42 L28 46 L20 46Z', shade(c, -.15), d, 1.4) + ell(16, 18, 3, 1.6, '#ffffff', op=.45)
    return svg(48, 48, b)

def lifebuoy(c, st):
    d = shade(c, -.45); b = ell(24, 42, 18, 3, '#000', op=.15) + circ(24, 25, 18, c, d, 2) + circ(24, 25, 8.5, '#cde8f7', '#7ba7c0', 1.8)
    import math as m
    for a in (0, 90, 180, 270):
        p0 = (24 + 18 * m.cos(m.radians(a - 18)), 25 + 18 * m.sin(m.radians(a - 18))); p1 = (24 + 18 * m.cos(m.radians(a + 18)), 25 + 18 * m.sin(m.radians(a + 18)))
        q1 = (24 + 8.5 * m.cos(m.radians(a + 18)), 25 + 8.5 * m.sin(m.radians(a + 18))); q0 = (24 + 8.5 * m.cos(m.radians(a - 18)), 25 + 8.5 * m.sin(m.radians(a - 18)))
        b += path(f'M{p0[0]:.1f} {p0[1]:.1f} A18 18 0 0 1 {p1[0]:.1f} {p1[1]:.1f} L{q1[0]:.1f} {q1[1]:.1f} A8.5 8.5 0 0 0 {q0[0]:.1f} {q0[1]:.1f}Z', '#ffffff', '#c9ced6', 1.2)
    return svg(48, 48, b)

def floatduck(c, st):
    d = shade(c, -.45); b = ell(24, 38, 21, 8, WATER, '#2b86b8', 1.6, .8) + ell(24, 37, 14, 4.6, '#ffffff', None, 0, .3)
    b += path('M10 30 C10 22 18 20 24 22 C30 20 38 22 38 30 C38 36 30 38 24 38 C18 38 10 36 10 30Z', c, d, 1.8) + path('M28 24 C28 14 40 12 40 22 C40 26 36 28 34 28Z', c, d, 1.6).replace('M28 24', 'M26 24')
    b += path('M14 24 C8 20 6 28 12 30Z', shade(c, .12), d, 1.4) + circ(37, 17, 1.4, '#222') + path('M39 19 L46 21 L39 23Z', '#f28a2e', '#b85d12', 1.2) + ell(14, 30, 4, 2.2, shade(c, .15), None, 0, .8)
    return svg(48, 48, b)

ITEMS = {
 'sandcastle': ('Sandcastle', 'Build it up, tower by tower... until the wave comes. The colour is the pail.', 1, sandcastle, 3, ('Build / wave', 'castle')),
 'beachumbrella': ('Beach Umbrella', 'Shade for the sunny days. Close it up when you are done.', 1, beachumbrella, 1, ('Open / close', 'umbrella')),
 'sunbed': ('Sun Lounger', 'Lie back and soak up the sun.', 2, sunbed, 0, ('Lie down', 'sunbed')),
 'deckchair': ('Deck Chair', 'A striped canvas chair.', 1, deckchair, 0, ('Sit down', 'deckchair')),
 'icecream': ('Ice Cream Cone', 'Three scoops, lick by lick. The colour is the top flavour.', 1, icecream, 3, ('Take a lick', 'icecream')),
 'cooler': ('Cooler Box', 'Packed with cold drinks.', 1, cooler, 2, ('Open / grab a drink', 'cooler')),
 'beachball': ('Beach Ball', 'Give it a bounce.', 1, beachball, 0, ('Bounce', 'ball')),
 'surfboard': ('Surfboard', 'Stuck upright in the sand.', 1, surfboard, 0, ('Hang ten', 'surf')),
 'tikitorch': ('Tiki Torch', 'Light it up for evening luaus.', 1, tikitorch, 1, ('Light / put out', 'tiki')),
 'crab': ('Crab', 'Scuttles sideways. Pinches when poked.', 1, crab, 1, ('Poke', 'crab')),
 'shell': ('Seashell', 'Hold it to your ear.', 1, shell, 0, ('Listen', 'shell')),
 'lifebuoy': ('Life Buoy', 'Safety first at the shore.', 1, lifebuoy, 0, ('Check', 'buoy')),
 'floatduck': ('Duck Float', 'A rubber duck pool float.', 1, floatduck, 0, ('Squeeze', 'duck')),
}
HDR = open(os.path.join(ROOT, 'furniture', 'lamp', 'function.js')).read().split('// Toggle the lamp')[0]
T = 'api.state._t = Date.now(); '
J = {
 'castle': 'export default api => { ' + T + 'const s = api.state.stage | 0;\n  if (s >= 3) { delete api.state.stage; api.say("Starting a brand new sandcastle."); api.sound("click"); return; }\n  api.state.stage = s + 1; api.say(["Packed a sturdy tower!", "Added walls, a gate and a flag!", "Uh-oh... here comes a wave!"][s]); api.sound(s === 2 ? "splash" : "click"); };\n',
 'umbrella': 'export default api => { ' + T + 'const s = api.state.stage | 0; if (s) { delete api.state.stage; api.say("Popped it open. Shade time!"); } else { api.state.stage = 1; api.say("Folded it up for later."); } api.sound("click"); };\n',
 'sunbed': 'export default api => { api.lie(); api.say("Ahh... soaking up the sun."); };\n',
 'deckchair': 'export default api => api.sit();\n',
 'icecream': 'export default api => { ' + T + 'const s = api.state.stage | 0;\n  if (s >= 3) { delete api.state.stage; api.say("Got another cone!"); api.sound("good"); return; }\n  api.state.stage = s + 1; api.say(["Slurp! Brain freeze!", "Mmm, my favourite scoop.", "Last scoop. Savour it."][s]); api.sound("snack"); };\n',
 'cooler': 'export default api => { ' + T + 'const s = api.state.stage | 0;\n  if (s >= 2) { delete api.state.stage; api.say("Restocked it and closed the lid."); api.sound("click"); return; }\n  api.state.stage = s + 1; api.say(s ? "Ahh, ice cold!" : "Let\'s see what\'s in here..."); api.sound(s ? "snack" : "door"); };\n',
 'ball': 'export default api => { ' + T + 'api.say(["Boing!", "Nice bounce!", "Wheee!"][Math.floor(Math.random() * 3)]); api.sound("click"); };\n',
 'surf': 'export default api => { api.say(["Hang ten!", "Cowabunga!", "Surf\'s up!"][Math.floor(Math.random() * 3)]); api.sound("good"); };\n',
 'tiki': 'export default api => { ' + T + 'const s = api.state.stage | 0; if (s) { delete api.state.stage; api.glow(null, 4); api.say("Blew it out."); api.sound("pop"); } else { api.state.stage = 1; api.glow("#ff9a3c", 4); api.say("Lit the torch. Luau time!"); api.sound("switch"); } };\n',
 'crab': 'export default api => { ' + T + 'const s = api.state.stage | 0; if (s) { delete api.state.stage; api.say("Sorry, little guy."); } else { api.state.stage = 1; api.say(["Ow! He pinched me!", "Snip snip! Okay, okay!"][Math.floor(Math.random() * 2)]); } api.sound("click"); };\n',
 'shell': 'export default api => { ' + T + 'api.say(["I can hear the ocean...", "Whoosh... whoosh...", "It sounds like the sea."][Math.floor(Math.random() * 3)]); api.sound("water"); };\n',
 'buoy': 'export default api => { api.say(["Safety first!", "Good thing it is here.", "Ready to rescue!"][Math.floor(Math.random() * 3)]); api.sound("click"); };\n',
 'duck': 'export default api => { ' + T + 'api.say(["Squeak!", "Quack quack!", "Who needs a bath toy?"][Math.floor(Math.random() * 3)]); api.sound("good"); };\n',
}
for key, (nm, desc, blk, fn, ns, (tip, jk)) in ITEMS.items():
    for n, h in COLORS.items():
        for s in range(ns + 1):
            write(os.path.join(ROOT, 'furniture', key, n + ('' if s == 0 else f'~{s}') + '.svg'), fn(h, s))
    with open(os.path.join(ROOT, 'furniture', key, 'info.txt'), 'w') as f: f.write(f'name={nm}\ndescription={desc}\nblock={blk}\nfunction={tip}\n')
    open(os.path.join(ROOT, 'furniture', key, 'function.js'), 'w').write(HDR + J[jk])
