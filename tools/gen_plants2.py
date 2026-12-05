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
"""Generates the Cactus and Bonsai sprites (16 colours, pot is coloured): python3 tools/gen_plants2.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def cactus(c):
    d = shade(c, -.5); g, gd = '#4f9d4a', '#2f6b2f'
    b = rect(12, 43, 24, 3, '#000', 1.5, op=.2)
    b += rect(14, 3, 8, 3, '#000', 0, op=0)
    b += rect(19, 8, 10, 28, g, 5, gd, 1.6)                                              # trunk
    b += rect(9, 17, 6, 14, g, 3, gd, 1.4) + rect(9, 27, 14, 5, g, 2.5, gd, 1.4)        # left arm
    b += rect(33, 12, 6, 14, g, 3, gd, 1.4) + rect(25, 22, 14, 5, g, 2.5, gd, 1.4)      # right arm
    b += rect(23, 8, 1.4, 26, gd, .7, op=.5) + rect(11, 18, 1, 10, gd, .5, op=.5) + rect(35, 13, 1, 10, gd, .5, op=.5)
    for x, y in ((21, 14), (27, 18), (22, 26), (26, 30), (11, 21), (36, 17)): b += circ(x, y, .8, '#fff4c2')
    b += circ(24, 8, 2.2, '#f06fa0', '#b8456f', .8)                                      # flower
    b += f'<path d="M12 34 L36 34 L33 44 L15 44 Z" fill="{c}" stroke="{d}" stroke-width="1.8" stroke-linejoin="round"/>'
    b += rect(11, 32, 26, 4, shade(c, -.15), 1.5, d, 1.6) + rect(14, 38, 4, 4, '#ffffff', 1, op=.25)
    return svg(48, 48, b)

def bonsai(c):
    d = shade(c, -.5); g, g2, gd = '#4f9d4a', '#6bb85f', '#2f6b2f'
    b = rect(10, 43, 28, 3, '#000', 1.5, op=.2)
    b += '<path d="M23 36 C22 28 26 25 24 19 C23 15 21 13 18 11 M24 24 C28 22 31 20 33 16" fill="none" stroke="#6b4a2e" stroke-width="3.6" stroke-linecap="round"/>'
    b += '<path d="M23 36 C22 28 26 25 24 19" fill="none" stroke="#8a6340" stroke-width="1" stroke-linecap="round" opacity=".6"/>'
    for x, y, r in ((15, 11, 6.5), (24, 8, 7), (33, 14, 6.5), (10, 17, 4.5), (26, 16, 5)):
        b += circ(x, y, r, g, gd, 1.4)
    for x, y, r in ((14, 9, 2.4), (23, 6, 2.6), (32, 12, 2.4)): b += circ(x, y, r, g2, op=.8)
    b += rect(8, 36, 32, 7, c, 3, d, 1.8) + rect(8, 36, 32, 3, '#ffffff', 3, op=.25)    # tray pot
    b += rect(11, 36, 26, 2.5, '#5a4a38', 1.2) + rect(13, 43, 5, 2, d, .6) + rect(30, 43, 5, 2, d, .6)  # soil + feet
    b += circ(14, 36.5, 1, '#8b8f96') + circ(32, 36.3, 1.2, '#8b8f96')
    return svg(48, 48, b)

for name, fn in (('cactus', cactus), ('bonsai', bonsai)):
    for n, h in COLORS.items():
        write(os.path.join(ROOT, 'furniture', name, n + '.svg'), fn(h))
