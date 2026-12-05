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
"""Generates the Weight Bench sprites (16 colours): python3 tools/gen_weightbench.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def weightbench(c):
    d = shade(c, -.5)
    b = rect(6, 8, 40, 88, '#000', 6, op=.2)                                                                  # shadow
    b += rect(9, 4, 30, 88, '#4a4f5a', 5, '#2b2f38', 1.5)                                                     # steel frame
    b += rect(12, 10, 24, 76, c, 6, d, 1.8) + rect(12, 10, 24, 6, '#ffffff', 5, op=.28)                       # padded bench
    b += rect(14, 34, 20, 1.2, d, .6, op=.5) + rect(14, 64, 20, 1.2, d, .6, op=.5)                            # pad seams
    b += rect(3, 49, 7, 12, '#4a4f5a', 2, '#2b2f38', 1) + rect(38, 49, 7, 12, '#4a4f5a', 2, '#2b2f38', 1)    # uprights
    b += rect(0, 53, 48, 3, '#c7ccd3', 1.2, '#8b919a', .6)                                                    # bar
    for x in (3, 41):
        b += rect(x, 45, 4, 19, '#2a2d34', 1.5, '#15171d', .6)                                                # outer plates
    for x in (8, 36):
        b += rect(x, 47, 3, 15, '#3a3e48', 1.2, '#15171d', .6)                                                # inner plates
    return svg(48, 96, b)

for n, h in COLORS.items():
    write(os.path.join(ROOT, 'furniture', 'weightbench', n + '.svg'), weightbench(h))
