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
"""Generates the Vending Machine sprites (16 colours): python3 tools/gen_vending.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def vending(c):
    d = shade(c, -.5)
    b = rect(8, 44, 32, 3, '#000', 1.5, op=.2)
    b += rect(7, 2, 34, 42, c, 3, d, 1.8) + rect(7, 2, 34, 4, '#ffffff', 3, op=.3)
    b += rect(10, 6, 20, 27, '#1c2a3a', 1.5, '#8aa4b4', 1.2)                                   # window
    for i, y in enumerate((9, 17, 25)):
        b += rect(10, y + 6, 20, 1.2, '#8aa4b4', .5)
        for j, col in enumerate(('#e0524a', '#f2c230', '#4fb0e8', '#7bc74d', '#c070e0')):
            if (i + j) % 4 != 3: b += rect(12 + j * 3.6, y, 2.8, 6, col, 1)                     # stocked cans
    b += rect(11, 7, 2, 24, '#ffffff', 1, op=.15)
    b += rect(32, 8, 6, 4, '#101820', 1, d, .8) + circ(35, 10, .9, '#8ff0a4')                 # display
    for i in range(3): b += rect(32.5, 15 + i * 5, 5, 3.2, shade(c, -.3), 1, d, .6)            # buttons
    b += rect(10, 35, 20, 7, '#15171d', 1.5, d, 1) + rect(12, 36.5, 16, 1.2, '#ffffff', .6, op=.15)  # pickup tray
    b += rect(32, 36, 6, 2, '#15171d', 1)                                                       # coin slot
    return svg(48, 48, b)

for n, h in COLORS.items():
    write(os.path.join(ROOT, 'furniture', 'vending', n + '.svg'), vending(h))
