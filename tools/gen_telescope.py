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
"""Generates the Telescope sprites (16 colours): python3 tools/gen_telescope.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def line(x1, y1, x2, y2, col, w):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'

def telescope(c):
    d = shade(c, -.5)
    b = circ(26, 27, 19, '#000', op=.16)                                                              # shadow
    for x, y in ((7, 38), (41, 38), (24, 5)):                                                         # tripod legs seen from above
        b += line(24, 24, x, y, '#3b3f49', 3.4) + circ(x, y, 2.4, '#20232a')
    b += circ(24, 24, 5.5, '#4a4f5a', '#2b2f38', 1.2)                                                 # mount
    t = rect(16, 20, 34, 9, c, 4, d, 1.5) + rect(16, 20, 34, 2.6, '#ffffff', 3, op=.3)               # tube
    t += rect(42, 18.5, 6, 12, '#20232a', 2.5) + rect(43.4, 20.4, 3.2, 8.2, '#7fc6f6', 1.5, op=.85)   # lens end
    t += rect(10, 21.5, 7, 6, '#20232a', 2) + rect(7.5, 22.7, 4, 3.6, '#15171d', 1.5)                 # eyepiece
    t += rect(24, 12.5, 14, 4.2, shade(c, -.15), 2, d, 1) + circ(37.2, 14.6, 1.6, '#20232a')           # finder scope
    t += rect(22, 15.5, 2.2, 5, '#3b3f49', .8) + rect(33, 15.5, 2.2, 5, '#3b3f49', .8)                 # finder brackets
    b += f'<g transform="rotate(-38 24 24)">{t}</g>'
    return svg(48, 48, b)

for n, h in COLORS.items():
    write(os.path.join(ROOT, 'furniture', 'telescope', n + '.svg'), telescope(h))
