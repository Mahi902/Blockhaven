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
"""Generates the Sprinkler sprites: 16 colours, 16 different sprinkler designs: python3 tools/gen_sprinkler.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def rot(a, cx, cy, inner): return f'<g transform="rotate({a} {cx} {cy})">{inner}</g>'
def path(dd, fill, stroke='none', sw=0, extra=''): return f'<path d="{dd}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def ell(cx, cy, rx, ry, fill, stroke='none', sw=0): return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
SH = rect(12, 43, 24, 3, '#000', 1.5, op=.2)
GRAY, DK = '#8b8f96', '#2a2c33'

def white(c, d):   # classic pop-up
    return SH + rect(15, 34, 18, 8, c, 3, d, 1.6) + rect(21, 22, 6, 14, '#d9dde3', 2, GRAY, 1.2) + circ(24, 20, 6.5, c, d, 1.6) + rect(19, 17, 10, 2.6, GRAY, 1.2) + rect(21, 36, 6, 2, d, 1, op=.4)
def light_gray(c, d):   # tripod
    b = SH + path('M24 26 L11 42 M24 26 L37 42 M24 26 L24 43', 'none', d, 2.6)
    b += path('M24 26 L11 42 M24 26 L37 42 M24 26 L24 43', 'none', c, 1.2)
    return b + rect(21, 20, 6, 8, c, 2, d, 1.6) + rect(11, 17, 26, 3.4, c, 1.7, d, 1.4) + circ(24, 18.7, 3, GRAY, d, 1.2)
def gray(c, d):   # impact sprinkler
    b = SH + rect(17, 37, 14, 5, c, 2, d, 1.6) + rect(22, 25, 4, 13, c, 1.5, d, 1.4) + circ(24, 24, 3.4, GRAY, d, 1.2)
    b += rect(8, 21, 26, 3.4, c, 1.7, d, 1.4) + path('M8 20 L4 18 L4 25 L8 24 Z', c, d, 1.3) + circ(36, 22.6, 3.2, c, d, 1.4) + rect(33, 19, 3, 7, d, 1, op=.5)
    return b
def black(c, d):   # oscillating bar
    b = SH + rect(5, 31, 38, 9, c, 3.5, d, 1.8) + rect(5, 31, 38, 3, '#ffffff', 3, op=.2)
    for i in range(7): b += circ(9 + i * 5, 35.5, 1.5, '#9aa0aa', DK, .8)
    b += path('M10 31 C10 17 38 17 38 31', 'none', d, 3) + path('M10 31 C10 17 38 17 38 31', 'none', c, 1.4) + rect(2.5, 33, 4, 5, d, 1.5) + rect(41.5, 33, 4, 5, d, 1.5)
    return b
BRASS, HOSE = '#c9a14a', '#2f5d34'
def brown(c, d):   # spike-mounted rotary
    b = SH + path('M22 34 L26 34 L24 45 Z', GRAY, DK, 1.3) + rect(22, 25, 4, 10, c, 1.5, d, 1.4) + path('M19 33 L22 31 L22 36 Z M29 33 L26 31 L26 36 Z', c, d, 1)
    b += circ(24, 22, 6, c, d, 1.7) + rect(13, 19.5, 22, 3.4, c, 1.7, d, 1.4) + rect(11, 18.5, 3, 5.4, BRASS, 1.2, d, 1) + rect(21, 17, 6, 2, '#ffffff', 1, op=.3)
    return b
def red(c, d):   # big-gun rain cannon
    b = SH + rect(11, 38, 26, 5, GRAY, 2, DK, 1.4) + rect(20, 28, 8, 11, c, 2, d, 1.6) + circ(24, 27, 5.5, GRAY, DK, 1.5)
    b += rot(-28, 24, 27, rect(24, 23.5, 16, 7, c, 2, d, 1.6) + rect(38, 22, 4.5, 10, BRASS, 1.5, d, 1.2) + rect(26, 25, 9, 1.6, '#ffffff', .8, op=.3))
    return b
def orange(c, d):   # sled-base rotary
    b = SH + rect(6, 41, 36, 2.6, '#3a3d45', 1.3) + rect(8, 35, 32, 6.5, c, 2.5, d, 1.7) + rect(20, 25, 8, 11, '#d9dde3', 2, GRAY, 1.3)
    b += circ(24, 22, 5.5, c, d, 1.6) + rect(14, 19.5, 20, 3.2, c, 1.6, d, 1.3) + rect(12, 18.7, 3, 4.8, BRASS, 1.2, d, 1)
    return b
def yellow(c, d):   # three-arm spinner
    b = SH + rect(16, 38, 16, 5, GRAY, 2, DK, 1.4) + rect(22, 27, 4, 12, GRAY, 1.5, DK, 1.2)
    for a in (-90, 30, 150): b += rot(a, 24, 24, rect(24, 22.6, 15, 2.8, c, 1.4, d, 1.3) + circ(40, 24, 2.6, BRASS, d, 1.2))
    return b + circ(24, 24, 4.2, c, d, 1.6) + circ(24, 24, 1.5, '#ffffff')
def lime(c, d):   # gear-drive rotor
    b = SH + rect(16, 27, 16, 15, c, 3, d, 1.7) + rect(15, 27, 18, 3.2, DK, 1.4) + rect(21, 17, 6, 11, GRAY, 1.5, DK, 1.2)
    b += rect(16, 12, 16, 6, c, 2.5, d, 1.6) + rect(30, 13, 4, 4, BRASS, 1.2, d, 1) + rect(19, 34, 10, 1.6, '#ffffff', .8, op=.3) + path('M18 30 L30 30', 'none', '#ffffff', .8, 'opacity=".4"')
    return b
def green(c, d):   # micro-sprinkler on a stake
    b = SH + path('M22.4 30 L25.6 30 L24 45 Z', c, d, 1.2) + rect(22.6, 21, 2.8, 11, c, 1.2, d, 1.2)
    b += path('M24 40 C16 38 10 42 4 41', 'none', '#1c2a1e', 3.6) + path('M24 40 C16 38 10 42 4 41', 'none', HOSE, 2) + circ(24, 20, 3.6, c, d, 1.5)
    b += path('M18 17 L24 20 L30 17 M24 20 L24 14', 'none', GRAY, 1.5) + circ(24, 14, 1.6, '#e8f3ff', GRAY, 1)
    return b
def cyan(c, d):   # misting ring on a stand
    b = SH + rect(16, 40, 16, 3.4, GRAY, 1.7, DK, 1.3) + rect(22.2, 28, 3.6, 13, GRAY, 1.4, DK, 1.2) + circ(24, 25, 4, c, d, 1.5)
    b += ell(24, 20, 14, 5, 'none', d, 4.4) + ell(24, 20, 14, 5, 'none', c, 2.6)
    for i in range(10):
        import math; a = i * math.tau / 10; b += circ(round(24 + math.cos(a) * 14, 1), round(20 + math.sin(a) * 5, 1), 1.5, '#e8f3ff', GRAY, .8)
    return b
def light_blue(c, d):   # tall riser pipe sprinkler
    b = SH + rect(14, 40, 20, 3.4, c, 1.7, d, 1.4) + rect(22.3, 14, 3.4, 27, GRAY, 1.4, DK, 1.2) + rect(21, 36, 6, 3.4, c, 1.3, d, 1.2)
    b += rect(17, 8, 14, 7, c, 2.5, d, 1.6) + rect(30, 9, 5, 4.4, BRASS, 1.3, d, 1.1) + rect(19, 9.4, 8, 1.6, '#ffffff', .8, op=.35)
    return b
def blue(c, d):   # irrigation boom span with drop nozzles
    b = SH + path('M10 21 L5 42 M10 21 L15 42 M38 21 L33 42 M38 21 L43 42', 'none', GRAY, 2.2) + rect(3, 17, 42, 5, c, 2, d, 1.7) + rect(3, 17, 42, 1.8, '#ffffff', 1, op=.3)
    for x in (13, 24, 35): b += rect(x - .8, 22, 1.6, 9, GRAY, .8) + circ(x, 32.5, 2.6, '#e8f3ff', GRAY, 1.2) + circ(x, 32.5, .9, c)
    return b
def purple(c, d):   # dome turret rotor
    b = SH + rect(14, 36, 20, 6.4, c, 2.5, d, 1.7) + path('M14 36 C14 18 34 18 34 36 Z', c, d, 1.8)
    for x in (19, 24, 29): b += path(f'M{x} 33 L{x} 25', 'none', DK, 1.3)
    return b + path('M18 26 C20 22 24 21 26 21', 'none', '#ffffff', 1.6, 'opacity=".45"') + circ(24, 20, 2, BRASS, d, 1)
def magenta(c, d):   # wobbler head on a stake
    b = SH + path('M22.4 33 L25.6 33 L24 45 Z', GRAY, DK, 1.1) + rect(22.4, 25, 3.2, 9, GRAY, 1.2, DK, 1.1)
    b += path('M16 24 L32 24 L28 31 L20 31 Z', c, d, 1.6) + ell(24, 20, 10, 4, c, d, 1.7) + ell(24, 19.2, 6, 1.8, '#ffffff') + path('M21 16 L27 16 L26 20 L22 20 Z', shade(c, -.2), d, 1.2)
    return b
def pink(c, d):   # traveling sprinkler cart
    b = SH + rect(9, 29, 30, 9, c, 3, d, 1.8) + rect(9, 29, 30, 3, '#ffffff', 3, op=.25) + rect(36, 31, 9, 3.4, '#1c2a1e', 1.4) + rect(36.4, 31.6, 8, 2.2, HOSE, 1)
    for x in (14, 34): b += circ(x, 41, 4.2, '#2a2c33', '#555a63', 1.4) + circ(x, 41, 1.4, GRAY)
    b += rect(22, 22, 4, 8, GRAY, 1.2, DK, 1.1) + circ(24, 20, 4.8, c, d, 1.6) + rect(13, 18.4, 22, 3, c, 1.5, d, 1.3) + rect(11, 17.6, 3, 4.6, BRASS, 1.2, d, 1)
    return b

DESIGNS = {'white': white, 'light gray': light_gray, 'gray': gray, 'black': black, 'brown': brown, 'red': red, 'orange': orange, 'yellow': yellow,
           'lime': lime, 'green': green, 'cyan': cyan, 'light blue': light_blue, 'blue': blue, 'purple': purple, 'magenta': magenta, 'pink': pink}
if __name__ == '__main__':
    for n, h in COLORS.items():
        write(os.path.join(ROOT, 'furniture', 'sprinkler', n + '.svg'), svg(48, 48, DESIGNS[n](h, shade(h, -.5))))
