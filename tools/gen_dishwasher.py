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
"""Generates the Dishwasher sprites (16 colours): python3 tools/gen_dishwasher.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, shadow, ROOT

def dishwasher(c):
    d = shade(c, -.5)
    b = shadow(4, 5, 40, 40, 5)
    b += rect(4, 4, 40, 40, c, 5, d, 1.8) + rect(4, 4, 40, 4, '#ffffff', 4, op=.3)                                  # body
    b += rect(8, 7, 32, 8, shade(c, -.1), 2, shade(c, -.35), 1)                                                     # control strip
    b += rect(10, 9, 14, 4, '#15171d', 1.2) + rect(11, 10.2, 5, 1.6, '#6f8cff', .6)                                 # display
    b += circ(29, 11, 1.7, shade(c, -.45)) + circ(33.5, 11, 1.7, shade(c, -.45)) + circ(38, 11, 1.5, '#6b7280')     # buttons + status light
    b += rect(9, 18, 30, 19, '#1c2230', 3, shade(c, -.5), 1.3) + rect(10.5, 19.5, 27, 16, '#9fd3ee', 2, op=.9)     # window
    b += rect(11, 33.4, 26, 1.2, '#8a94a3', .5)                                                                      # lower rack
    for i in range(6):
        b += rect(12 + i * 4.2, 27, 2.2, 7, '#ffffff', 1, '#aab4c0', .5)                                             # plates
    b += circ(24, 24, 1.3, '#8a94a3')                                                                                # spray arm hub
    b += rect(14, 39.5, 20, 2.4, shade(c, -.3), 1.2, shade(c, -.55), .6)                                             # handle
    return svg(48, 48, b)

for n, h in COLORS.items():
    write(os.path.join(ROOT, 'furniture', 'dishwasher', n + '.svg'), dishwasher(h))
