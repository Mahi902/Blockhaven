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
"""Generates the Party set. Art for state.stage N is '<colour>~N.svg' (N=0 is '<colour>.svg'): python3 tools/gen_party.py"""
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

# ---- balloons
def balloon(c, st):
    d = shade(c, -.45)
    if st == 4:
        b = ell(24, 42, 10, 2.4, '#000', op=.15) + path('M16 40 C18 37 24 38 26 40 C24 43 18 43 16 40Z', c, d, 1.4) + path('M28 41 L33 39 L31 43Z', c, d, 1)
        b += confetti([(10, 36), (34, 34), (20, 30), (30, 28), (14, 28), (26, 36), (38, 40), (8, 41)]) + circ(40, 44, 1.8, '#8b8f96')
        return svg(48, 48, b)
    s = (.62, .8, .98, 1.16)[st]; rx, ry = 9 * s, 11 * s; knot = 34; cy = knot - ry
    b = ell(24, 44, 8, 2, '#000', op=.15) + path(f'M24 {knot} C20 38 28 40 24 44', 'none', '#8b8f96', 1) + rect(21.5, 42.5, 5, 3, '#8b8f96', 1) + path(f'M24 {knot-.5} L21.6 {knot+3} L26.4 {knot+3}Z', d)
    b += ell(24, cy, rx, ry, c, d, 1.8) + ell(24 - rx * .4, cy - ry * .35, rx * .18, ry * .3, '#fff', op=.5)
    return svg(48, 48, b)
def balloons(c, st):
    cols = [c, '#f6d43c', '#3166e0']; pos = [(15, 17), (33, 15), (24, 11)]; b = ell(24, 44, 11, 2.2, '#000', op=.15) + rect(20, 42, 8, 3, '#8b8f96', 1)
    for i, (x, y) in enumerate(pos):
        col = cols[i]; dd = shade(col, -.45)
        if i < st: b += confetti([(x - 5 + j * 3, 40 - j * 2) for j in range(2)]); continue
        b += path(f'M24 42 C{x} 36 {x+3} 30 {x} {y+12}', 'none', '#8b8f96', 1) + ell(x, y, 8, 10, col, dd, 1.6) + ell(x - 3, y - 4, 1.8, 3, '#fff', op=.5) + path(f'M{x} {y+10} L{x-2} {y+13} L{x+2} {y+13}Z', dd)
    if st == 3: b += path('M16 41 C18 39 22 40 24 41 C22 43 18 43 16 41Z', c, shade(c, -.45), 1) + path('M28 41 L33 40 L31 43Z', '#f6d43c', '#a8901c', 1)
    return svg(48, 48, b)

# ---- birthday cake: 6 wedges, stage 0 candles lit, 1 candles out, 2..7 = 1..6 slices eaten
CX, CY, RX, RY, H = 24, 25, 18, 8, 11
def P(a, r=1.0, y=0): return (round(CX + RX * r * math.cos(math.radians(a)), 2), round(CY + RY * r * math.sin(math.radians(a)) + y, 2))
ORDER = [0, 1, 5, 2, 4, 3]
def cake(c, st):
    d = shade(c, -.4); sp, spd = '#f2d49a', '#c9a465'
    removed = set(ORDER[:max(0, st - 1)])
    b = ell(24, 34, 22, 10.5, '#e9edf2', '#aab2bd', 1.6) + ell(24, 33, 18.5, 8.6, '#ffffff', None, 1, .8)
    if len(removed) == 6:
        return svg(48, 48, b + confetti([(18, 32), (26, 35), (31, 31), (22, 29)]) + circ(30, 35, 1, '#c9a465') + circ(17, 35, .9, '#c9a465'))
    ws = sorted(range(6), key=lambda k: math.sin(math.radians(90 + 60 * k)))
    for k in ws:
        if k in removed: continue
        a0, a1 = 60 + 60 * k, 120 + 60 * k; mid = 90 + 60 * k
        for nb, ang in (((k + 1) % 6, a1), ((k - 1) % 6, a0)):     # cut wall where the neighbour is gone
            if nb in removed:
                p = P(ang); b += path(f'M{CX} {CY} L{p[0]} {p[1]} L{p[0]} {p[1]+H} L{CX} {CY+H}Z', '#f7e3b6', spd, 1.2) + path(f'M{CX} {CY} L{p[0]} {p[1]} L{p[0]} {p[1]+3.5} L{CX} {CY+3.5}Z', c, d, 1)
        if math.sin(math.radians(mid)) > 0 or math.sin(math.radians(a0)) > 0 or math.sin(math.radians(a1)) > 0:
            p0, p1, q0, q1 = P(a0), P(a1), P(a0, 1, H), P(a1, 1, H)
            b += path(f'M{p0[0]} {p0[1]} A{RX} {RY} 0 0 1 {p1[0]} {p1[1]} L{q1[0]} {q1[1]} A{RX} {RY} 0 0 0 {q0[0]} {q0[1]}Z', sp, spd, 1.3)
            r0, r1 = P(a0, 1, 4), P(a1, 1, 4)
            b += path(f'M{p0[0]} {p0[1]} A{RX} {RY} 0 0 1 {p1[0]} {p1[1]} L{r1[0]} {r1[1]} A{RX} {RY} 0 0 0 {r0[0]} {r0[1]}Z', c, d, 1.1)
        p0, p1 = P(a0), P(a1)
        b += path(f'M{CX} {CY} L{p0[0]} {p0[1]} A{RX} {RY} 0 0 1 {p1[0]} {p1[1]}Z', shade(c, .22), d, 1.3)
        cp = P(mid, .68); b += circ(cp[0], cp[1], 1.8, '#e03c3c', '#8a1f1f', .8)
    if st <= 1:
        for x, y in ((16, 24), (24, 20.5), (32, 24)):
            b += rect(x - 1.1, y - 7, 2.2, 8, '#fff', .6, '#c9cdd3', .6) + line(x - 1.1, y - 4, x + 1.1, y - 3, '#e03c3c', .8)
            b += path(f'M{x} {y-7.2} C{x-2.4} {y-10} {x-1} {y-12} {x} {y-13.5} C{x+1} {y-12} {x+2.4} {y-10} {x} {y-7.2}Z', '#ffb02e', '#f2711c', .7) if st == 0 else path(f'M{x} {y-7.4} C{x-2} {y-10} {x+2} {y-12} {x} {y-15}', 'none', '#9aa1ab', .8, .7)
    return svg(48, 48, b)

def cupcake(c, st):
    d = shade(c, -.4); b = ell(24, 43, 11, 2.2, '#000', op=.15)
    b += path('M12 28 L15 43 L33 43 L36 28Z', c, d, 1.6) + ''.join(line(x, 30, x + (x - 24) * .12, 42, d, .9) for x in (16, 20, 24, 28, 32))
    if st == 2: return svg(48, 48, b + confetti([(18, 34), (28, 38)]) + circ(22, 31, 1, '#c9a465') + circ(30, 33, .9, '#c9a465'))
    b += path('M10 28 C8 20 14 16 24 16 C34 16 40 20 38 28Z', '#f2d49a', '#c9a465', 1.5)
    sw = '#ffd6e8' if st == 0 else '#ffd6e8'
    b += path('M12 24 C10 18 18 15 24 14 C32 14 38 18 36 24Z', sw, '#d98fb0', 1.4) + path('M15 17 C16 11 32 11 33 17Z', '#fff0f6', '#d98fb0', 1.3) + path('M19 11 C20 6 28 6 29 11Z', '#ffd6e8', '#d98fb0', 1.2)
    if st == 0: b += circ(24, 6, 2.4, '#e03c3c', '#8a1f1f', 1) + circ(23, 5, .7, '#fff', op=.7)
    else: b += ell(35, 17, 5, 5, '#f2d49a', None) + path('M30 12 C34 10 38 12 39 16 C36 14 33 14 30 16Z', '#f2d49a') + circ(36, 14, 2, '#fff0f6')
    return svg(48, 48, b)

def pizza(c, st):
    d = shade(c, -.4); cx, cy, r = 24, 25, 16
    b = ell(24, 28, 22, 18, '#000', op=.12) + circ(24, 25, 21, c, d, 2) + circ(24, 25, 18, shade(c, .15), d, 1)
    removed = {1, 4, 0, 3, 2, 5}; gone = set(sorted(removed, key=lambda k: [1, 4, 0, 3, 2, 5].index(k))[:st])
    for k in range(6):
        if k in gone: continue
        a0, a1 = -90 + 60 * k, -30 + 60 * k
        p0 = (cx + r * math.cos(math.radians(a0)), cy + r * math.sin(math.radians(a0))); p1 = (cx + r * math.cos(math.radians(a1)), cy + r * math.sin(math.radians(a1)))
        b += path(f'M{cx} {cy} L{p0[0]:.1f} {p0[1]:.1f} A{r} {r} 0 0 1 {p1[0]:.1f} {p1[1]:.1f}Z', '#f6d46a', '#d89a48', 2.2)
        m = math.radians(a0 + 30)
        for rr, rad in ((.55, 2.6), (.82, 2.0)):
            b += circ(round(cx + r * rr * math.cos(m + (.12 if rr > .7 else -.05)), 1), round(cy + r * rr * math.sin(m + (.12 if rr > .7 else -.05)), 1), rad, '#d1453b', '#8a2a24', .7)
        b += circ(round(cx + r * .4 * math.cos(m + .3), 1), round(cy + r * .4 * math.sin(m + .3), 1), 1, '#4f9d4a')
    if st == 6: b += confetti([(18, 22), (27, 29), (23, 24)])
    return svg(48, 48, b)

def punchbowl(c, st):
    d = shade(c, -.45); b = ell(24, 43, 15, 2.4, '#000', op=.15) + rect(18, 37, 12, 6, shade(c, -.2), 2, d, 1.4)
    b += path('M5 21 C5 40 43 40 43 21Z', c, d, 1.8) + path('M9 27 C10 33 14 36 18 37', 'none', '#fff', 1.6, .5) + ell(24, 21, 19, 5.5, shade(c, -.25), d, 1.8)
    if st < 3: b += ell(24, 21 + st * 2.5, 16.5 - st * 3, 4 - st * .8, '#e8455a', '#a82a3d', 1.2) + (circ(18, 20 + st * 2.5, 2, '#f6d43c', '#a8901c', .8) if st < 2 else '')
    else: b += confetti([(20, 22), (27, 21)])
    b += path('M32 4 C34 12 30 18 28 24', 'none', '#aab2bd', 2) + ell(27, 24, 3.4, 2, '#aab2bd', '#6b727d', 1)
    return svg(48, 48, b)

def gift(c, st):
    d = shade(c, -.45); rb = '#ffffff' if c != '#f4f4f2' else '#e03c3c'; rd = '#b9bfc7'
    b = ell(24, 43, 16, 2.6, '#000', op=.15) + rect(9, 24, 30, 19, c, 2, d, 1.8)
    if st == 0:
        b += rect(7, 18, 34, 8, shade(c, .12), 2, d, 1.8) + rect(21, 18, 6, 25, rb, 1, rd, 1) + path('M24 18 C14 6 8 14 24 18 C40 14 34 6 24 18Z', rb, rd, 1.3) + circ(24, 18, 2.4, rb, rd, 1)
    else:
        b += rect(21, 24, 6, 19, rb, 1, rd, 1) + rect(11, 24, 26, 4, shade(c, -.25), 1, d, 1) + path('M30 20 L44 12 L46 18 L33 26Z', shade(c, .12), d, 1.6) + rect(36, 14, 3, 12, rb, 0, rd, 1).replace('<rect', '<rect transform="rotate(-30 37 20)"', 1)
        b += path('M24 10 L26 16 L32 16 L27 20 L29 26 L24 22 L19 26 L21 20 L16 16 L22 16Z', '#f6d43c', '#a8901c', 1.2) + circ(14, 14, 2, '#e03c3c') + circ(34, 8, 1.8, '#3166e0') + circ(10, 8, 1.6, '#2fa953') + confetti([(8, 20), (38, 6), (22, 3), (40, 22)])
    return svg(48, 48, b)

def pinata(c, st):
    d = shade(c, -.45); cols = [c, '#f6d43c', '#2bc9d8', '#d63fc0']
    if st == 3:
        b = ell(24, 43, 20, 3, '#000', op=.15) + path('M6 40 C6 32 16 30 20 38 L20 42 L6 42Z', c, d, 1.6) + path('M28 42 L28 38 C32 30 42 32 42 40 L42 42Z', '#f6d43c', '#a8901c', 1.6)
        for i, (x, y) in enumerate(((22, 40), (25, 41), (14, 41), (35, 41), (28, 38), (11, 37), (40, 38), (20, 36))): b += circ(x, y, 1.9, CONF[i % 6], shade(CONF[i % 6], -.4), .7)
        return svg(48, 48, b)
    b = line(24, 0, 24, 13, '#8a6340', 1.6) + ell(24, 25, 13, 12, c, d, 1.8)
    for i, (rx, f) in enumerate(((13, c), (10, '#f6d43c'), (7, '#2bc9d8'), (4, '#d63fc0'))): b += ell(24, 25, rx, rx * .92, f, d, 1)
    for a in range(0, 360, 45): b += line(round(24 + 12 * math.cos(math.radians(a)), 1), round(25 + 11 * math.sin(math.radians(a)), 1), round(24 + 16 * math.cos(math.radians(a)), 1), round(25 + 15 * math.sin(math.radians(a)), 1), cols[(a // 45) % 4], 2.2)
    b += circ(24, 13, 1.6, '#8a6340')
    if st >= 1: b += path('M17 17 L21 23 L19 28 L24 33', 'none', '#33353c', 1.4) + path('M31 20 L27 25 L29 29', 'none', '#33353c', 1.2)
    if st >= 2: b += path('M22 24 L27 22 L29 28 L23 30Z', '#2b2024', '#33353c', 1) + circ(25, 36, 1.6, '#e03c3c') + circ(21, 40, 1.6, '#2fa953') + circ(28, 41, 1.6, '#f6d43c')
    return svg(48, 48, b)

def discoball(c, st):
    d = shade(c, -.45); b = line(24, 0, 24, 8, '#8b8f96', 1.4) + rect(20, 6, 8, 4, c, 1.5, d, 1.2) + circ(24, 24, 14, '#cfd5de', '#7b8492', 1.8)
    for i in range(5):
        for j in range(5):
            x, y = 13 + i * 5.5, 13 + j * 5.5
            if math.hypot(x - 24, y - 24) < 13: b += rect(x, y, 4.2, 4.2, ['#ffffff', '#aab4c3', '#e8ecf2', c][(i * 2 + j) % 4], .5, None, 0, .9)
    b += path('M14 19 C16 14 20 12 25 11', 'none', '#fff', 2, .8) + ell(24, 43, 9, 2, '#000', op=.12)
    for x, y in ((8, 40), (40, 36), (12, 32), (36, 44), (44, 24)): b += circ(x, y, 1.4, c, None, 0, .6)
    return svg(48, 48, b)

def popper(c, st):
    d = shade(c, -.45); b = ell(24, 44, 9, 2, '#000', op=.15)
    if st == 0: return svg(48, 48, b + path('M14 44 L22 14 L28 14 L36 44Z', c, d, 1.8) + path('M16 36 L34 36', 'none', '#fff', 2, .7) + path('M18 26 L31 26', 'none', '#f6d43c', 2) + ell(25, 13, 4.5, 2, shade(c, .3), d, 1.2) + line(25, 12, 22, 7, '#8b8f96', 1.2) + circ(22, 6, 1.3, '#f6d43c'))
    b += path('M16 44 L22 26 L28 26 L34 44Z', c, d, 1.8) + ell(25, 26, 4.5, 2, shade(c, -.2), d, 1.2)
    for i, (x, y) in enumerate(((10, 8), (18, 4), (28, 2), (38, 6), (14, 14), (34, 14), (24, 10), (8, 20), (42, 20), (20, 18), (30, 18), (6, 30), (44, 30))):
        b += rect(x, y, 3.2, 1.8, CONF[i % 6], .5).replace('<rect', f'<rect transform="rotate({i*37 % 180} {x} {y})"', 1)
    b += path('M25 24 C10 20 18 10 8 6', 'none', '#f6d43c', 1.2) + path('M26 24 C36 18 30 10 40 4', 'none', '#2bc9d8', 1.2) + path('M25 24 C22 14 30 12 26 2', 'none', '#e03c3c', 1.2)
    return svg(48, 48, b)

def banner(c, st):   # 96x48 bunting
    d = shade(c, -.45); b = rect(5, 4, 3, 40, '#8a6340', 1.2, '#5e3b24', 1) + rect(88, 4, 3, 40, '#8a6340', 1.2, '#5e3b24', 1) + path('M8 8 C30 26 66 26 88 8', 'none', '#6b4a2e', 1.4)
    cols = [c, '#f6d43c', '#ffffff', '#2bc9d8', c, '#f6d43c', '#ffffff', '#2bc9d8']
    for i in range(8):
        t = (i + .6) / 8.2; x = 8 + 80 * t; y = 8 + 4 * 4.5 * (1 - (2 * t - 1) ** 2) * 1.05 + 1
        b += path(f'M{x-5:.1f} {y:.1f} L{x+5:.1f} {y:.1f} L{x:.1f} {y+14:.1f}Z', cols[i], shade(cols[i], -.4), 1.2)
    return svg(96, 48, b)

ITEMS = {
 'balloon': ('Balloon', 'Blow it up bigger... if it dares. It might pop!', 1, balloon, 4, ('Blow up / pop', 'balloon')),
 'balloons': ('Balloon Bunch', 'Three balloons on a weight. Pop them one by one.', 1, balloons, 3, ('Pop a balloon', 'balloons')),
 'bdaycake': ('Birthday Cake', 'Blow out the candles, then eat it slice by slice. The colour is the icing.', 1, cake, 7, ('Blow out / eat a slice', 'cake')),
 'cupcake': ('Cupcake', 'One bite at a time.', 1, cupcake, 2, ('Take a bite', 'cupcake')),
 'pizza': ('Party Pizza', 'Six slices. No sharing required.', 1, pizza, 6, ('Eat a slice', 'pizza')),
 'punchbowl': ('Punch Bowl', 'Fruit punch, ladled until it is gone.', 1, punchbowl, 3, ('Have a drink', 'punch')),
 'gift': ('Gift Box', 'Open it for a surprise.', 1, gift, 1, ('Open it', 'gift')),
 'pinata': ('Pinata', 'Whack it until the candy falls out.', 1, pinata, 3, ('Whack it', 'pinata')),
 'discoball': ('Disco Ball', 'Click to change the party lights.', 1, discoball, 0, ('Party lights', 'disco')),
 'popper': ('Confetti Popper', 'Pull the string... BANG.', 1, popper, 1, ('Pop it', 'popper')),
 'banner': ('Party Banner', 'Bunting for the walls of any party.', 2, banner, 0, ('Cheer', 'banner')),
}
HDR = open(os.path.join(ROOT, 'furniture', 'lamp', 'function.js')).read().split('// Toggle the lamp')[0]
J = {
 'balloon': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 4) { delete api.state.stage; api.say("Tied on a fresh balloon."); api.sound("click"); return; }\n  if (s === 3 || (s >= 2 && Math.random() < 0.3)) { api.state.stage = 4; api.say("POP!"); api.sound("pop"); return; }\n  api.state.stage = s + 1; api.say(["Huff... huff...", "Bigger! Keep going...", "Uh-oh, it\'s getting tight..."][s]); api.sound("click"); };\n',
 'balloons': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 3) { delete api.state.stage; api.say("Grabbed a fresh bunch!"); api.sound("click"); return; }\n  api.state.stage = s + 1; api.say(["POP!", "POP! Two down.", "POP! Got them all."][s]); api.sound("pop"); };\n',
 'cake': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 7) { delete api.state.stage; api.say("Baked a fresh cake!"); api.sound("good"); return; }\n  api.state.stage = s + 1;\n  if (s === 0) { api.say("Wish made, candles out!"); api.sound("pop"); return; }\n  api.say(s === 6 ? "Snatched the last slice!" : ["Mmm, cake!", "Just one more slice...", "Okay, one more...", "Not sharing this one.", "Cake o\'clock!"][s - 1]); api.sound("snack"); };\n',
 'cupcake': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 2) { delete api.state.stage; api.say("Grabbed a fresh cupcake!"); api.sound("good"); return; }\n  api.state.stage = s + 1; api.say(s ? "Gone. Zero crumbs left." : "Nom! Big bite."); api.sound("snack"); };\n',
 'pizza': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 6) { delete api.state.stage; api.say("Ordered another pizza!"); api.sound("good"); return; }\n  api.state.stage = s + 1; api.say(s === 5 ? "Snatched the last slice!" : ["Cheesy!", "Mmm, pepperoni!", "Grabbed a slice.", "Stretchy cheese!", "Hot and fresh!"][s]); api.sound("snack"); };\n',
 'punch': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 3) { delete api.state.stage; api.say("Refilled the punch bowl!"); api.sound("water"); return; }\n  api.state.stage = s + 1; api.say(s === 2 ? "Drained the whole bowl!" : ["Sweet and fruity!", "Ahh, refreshing."][s]); api.sound("water"); };\n',
 'gift': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 1) { delete api.state.stage; api.say("Wrapped it back up."); api.sound("click"); return; }\n  api.state.stage = 1; api.say(["It\'s a star!", "Surprise! Confetti!", "A tiny gift inside the gift!"][Math.floor(Math.random() * 3)]); api.sound("good"); };\n',
 'pinata': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 3) { delete api.state.stage; api.say("Hung up a new pi\u00f1ata."); api.sound("click"); return; }\n  api.state.stage = s + 1; api.say(["Thwack!", "Crack! It\'s giving way...", "It burst! Candy everywhere!"][s]); api.sound(s === 2 ? "good" : "click"); };\n',
 'disco': 'export default api => { api.state._t = Date.now(); const on = !api.state.on; api.state.on = on; api.glow(on ? ["#ff4d6d", "#4dd2ff", "#ffe14d", "#8cff4d", "#c04dff"] : null, 5); api.say(on ? "Let\'s party!" : "Lights out."); api.sound("switch"); };\n',
 'popper': 'export default api => { api.state._t = Date.now(); const s = api.state.stage | 0;\n  if (s >= 1) { delete api.state.stage; api.say("Reloaded the popper."); api.sound("click"); return; }\n  api.state.stage = 1; api.say("BANG! Confetti!"); api.sound("pop"); };\n',
 'banner': 'export default api => { api.state._t = Date.now(); api.say(["Hip hip hooray!", "Happy party!", "Let\'s celebrate!"][Math.floor(Math.random() * 3)]); api.sound("good"); };\n',
}
for key, (nm, desc, blk, fn, ns, (tip, jk)) in ITEMS.items():
    for n, h in COLORS.items():
        for s in range(ns + 1):
            write(os.path.join(ROOT, 'furniture', key, n + ('' if s == 0 else f'~{s}') + '.svg'), fn(h, s))
    with open(os.path.join(ROOT, 'furniture', key, 'info.txt'), 'w') as f: f.write(f'name={nm}\ndescription={desc}\nblock={blk}\nfunction={tip}\n')
    open(os.path.join(ROOT, 'furniture', key, 'function.js'), 'w').write(HDR + J[jk])
