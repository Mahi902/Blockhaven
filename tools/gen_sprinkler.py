#!/usr/bin/env python3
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
def brown(c, d):   # wooden stake with rotor
    b = SH + path('M21 26 L27 26 L27 38 L24 44 L21 38 Z', c, d, 1.6) + rect(22.5, 28, 1, 8, d, .5, op=.5) + rect(25, 30, 1, 6, d, .5, op=.5)
    b += rect(14, 20, 20, 8, shade(c, .15), 3, d, 1.7) + rect(16, 22, 16, 1.6, '#ffffff', .8, op=.25) + circ(24, 18, 5, '#c9a36b', d, 1.5) + rect(20, 17, 8, 2.2, d, 1)
    return b
def red(c, d):   # hydrant
    b = SH + rect(15, 38, 18, 5, c, 2, d, 1.6) + rect(17, 22, 14, 17, c, 3, d, 1.8)
    b += path('M16 22 C16 12 32 12 32 22 Z', c, d, 1.8) + circ(24, 12, 2.4, shade(c, -.2), d, 1.2) + circ(13, 29, 3.6, shade(c, -.1), d, 1.5) + circ(35, 29, 3.6, shade(c, -.1), d, 1.5)
    return b + rect(16, 24, 16, 2, '#ffffff', 1, op=.3) + circ(24, 31, 2.2, '#ffd27a', d, 1)
def orange(c, d):   # traffic-cone sprinkler
    b = SH + rect(9, 38, 30, 5, '#3a3d45', 2, '#1c1e24', 1.4) + path('M24 9 L35 39 L13 39 Z', c, d, 1.8)
    b += path('M20 21 L28 21 L30 27 L18 27 Z', '#ffffff', 'none', 0) + circ(24, 9, 2.8, '#d9dde3', d, 1.4)
    return b + path('M18 14 L21 32', 'none', '#ffffff', 1.2, 'opacity=".35"')
def yellow(c, d):   # sun
    b = SH
    for a in range(0, 360, 45): b += rot(a, 24, 25, path('M24 8 L27 15 L21 15 Z', shade(c, .05), d, 1.3))
    return b + circ(24, 25, 10, c, d, 1.8) + circ(24, 25, 3.4, '#ffffff', GRAY, 1.2) + circ(20, 21, 2.2, '#ffffff', op=.4)
def lime(c, d):   # frog
    b = SH + ell(12, 38, 6, 3, c, d, 1.4) + ell(36, 38, 6, 3, c, d, 1.4) + ell(24, 31, 15, 11, c, d, 1.8)
    b += circ(16, 19, 5.2, c, d, 1.6) + circ(32, 19, 5.2, c, d, 1.6) + circ(16, 19, 3, '#ffffff', d, .8) + circ(32, 19, 3, '#ffffff', d, .8) + circ(16.6, 19.4, 1.5, DK) + circ(32.6, 19.4, 1.5, DK)
    return b + ell(24, 32, 6, 3.2, DK) + ell(24, 33.2, 4.4, 1.6, '#e8767c')
def green(c, d):   # lily pad
    b = SH + circ(24, 31, 14, c, d, 1.8) + path('M24 31 L39 26 L39 36 Z', '#4a8fc2', 'none', 0) + path('M24 31 L38 27 M24 31 L38 35', 'none', d, 1.4)
    b += path('M14 31 L24 31 M24 31 L21 41 M24 31 L16 22', 'none', shade(c, -.3), 1, 'opacity=".5"')
    b += rect(23, 14, 2.4, 16, '#4f9d4a', 1) + circ(24, 14, 4.6, '#f7a9c8', '#c96b92', 1.3) + circ(24, 14, 1.9, '#ffd54a') + circ(15, 36, 1.6, '#ffffff', op=.5)
    return b
def cyan(c, d):   # crystal
    b = SH + path('M24 8 L34 21 L29 41 L19 41 L14 21 Z', c, d, 1.8) + path('M24 8 L24 41 M14 21 L34 21 M14 21 L19 41 M34 21 L29 41', 'none', '#ffffff', 1, 'opacity=".45"')
    b += path('M24 8 L34 21 L24 21 Z', '#ffffff', 'none', 0, 'opacity=".35"') + circ(24, 21, 2.2, '#ffffff', GRAY, 1)
    return b
def light_blue(c, d):   # cloud
    b = SH + rect(21, 33, 6, 9, GRAY, 2, '#5a5e66', 1.3) + rect(15, 40, 18, 3, GRAY, 1.5, '#5a5e66', 1.2)
    for x, y, r in ((15, 25, 7), (24, 20, 8.5), (33, 25, 7)): b += circ(x, y, r, c, d, 1.6)
    b += rect(15, 25, 18, 7, c, 3, 'none', 0) + circ(21, 17, 2.6, '#ffffff', op=.5) + circ(29, 13, 1.4, '#ffffff', op=.0)
    for x in (16, 24, 32): b += path(f'M{x} 33 q-1.6 3 0 4 q1.6 -1 0 -4', '#5aa6e0', 'none', 0)
    return b
def blue(c, d):   # whale
    b = SH + ell(22, 32, 16, 9, c, d, 1.8) + path('M36 29 C42 24 46 24 45 18 C41 21 38 21 34 24 Z', c, d, 1.6)
    b += ell(20, 36, 10, 3.4, '#e8f3ff') + circ(13, 29, 1.7, DK) + circ(13.5, 28.5, .6, '#ffffff') + rect(22, 17, 2.6, 14, '#9fd2ff', 1.2, '#5aa6e0', 1) + circ(23.3, 16, 2.6, '#bfe3ff', '#5aa6e0', 1)
    return b
def purple(c, d):   # crystal orb
    b = SH + rect(13, 38, 22, 5, c, 2, d, 1.6) + rect(18, 32, 12, 7, shade(c, -.2), 2, d, 1.5) + circ(24, 22, 11, c, d, 1.8)
    b += circ(24, 22, 8, '#ffffff', op=.1) + path('M19 17 C20 14 23 13 25 13', 'none', '#ffffff', 1.8, 'opacity=".6"')
    for x, y in ((28, 25), (21, 27), (27, 19)): b += circ(x, y, 1, '#ffe27a')
    return b
def magenta(c, d):   # flower
    b = SH
    for a in range(0, 360, 45): b += rot(a, 24, 25, ell(24, 13.5, 4.4, 6.4, c, d, 1.4))
    return b + circ(24, 25, 6, '#ffd54a', '#c99a20', 1.4) + circ(24, 25, 2.2, '#ffffff', GRAY, 1) + circ(22, 23, 1.2, '#ffffff', op=.6)
def pink(c, d):   # flamingo
    b = SH + path('M25 30 L25 43 M31 30 L33 43', 'none', '#e07aa0', 1.6) + path('M33 43 L36 43', 'none', '#e07aa0', 1.6)
    b += ell(28, 27, 11, 7, c, d, 1.8) + path('M20 25 C12 24 14 13 21 12', 'none', d, 4.6) + path('M20 25 C12 24 14 13 21 12', 'none', c, 2.6)
    b += circ(21, 12, 3.4, c, d, 1.4) + path('M23 12 L28 14 L23 15 Z', '#2a2c33') + circ(20.4, 11.4, .9, DK)
    return b + path('M34 27 C38 25 40 28 38 31 Z', shade(c, -.15), d, 1.2)

DESIGNS = {'white': white, 'light gray': light_gray, 'gray': gray, 'black': black, 'brown': brown, 'red': red, 'orange': orange, 'yellow': yellow,
           'lime': lime, 'green': green, 'cyan': cyan, 'light blue': light_blue, 'blue': blue, 'purple': purple, 'magenta': magenta, 'pink': pink}
if __name__ == '__main__':
    for n, h in COLORS.items():
        write(os.path.join(ROOT, 'furniture', 'sprinkler', n + '.svg'), svg(48, 48, DESIGNS[n](h, shade(h, -.5))))
