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
"""Generates the Printer sprites (16 colours): python3 tools/gen_printer.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def printer(c):
    d = shade(c, -.5)
    b = rect(8, 41, 34, 3, '#000', 1.5, op=.2)
    b += rect(14, 3, 20, 14, '#fbfbf8', 1.5, '#b8bcc4', 1) + rect(17, 7, 14, 1.4, '#c9cdd3', .7) + rect(17, 10, 10, 1.4, '#c9cdd3', .7)   # paper in back tray
    b += rect(6, 15, 36, 24, c, 5, d, 1.8) + rect(6, 15, 36, 4, '#ffffff', 4, op=.3)                                                  # body
    b += rect(11, 29, 26, 4, '#15171d', 1.5)                                                                                            # output slot
    b += rect(11, 22, 12, 4, '#1c2230', 1.2, d, .8) + circ(33, 24, 1.5, '#8ff0a4') + circ(37, 24, 1.5, shade(c, -.3), d, .6)           # display + lights
    b += rect(10, 38, 28, 4, shade(c, -.2), 1.5, d, 1)                                                                                  # output tray
    return svg(48, 48, b)

for n, h in COLORS.items():
    write(os.path.join(ROOT, 'furniture', 'printer', n + '.svg'), printer(h))
