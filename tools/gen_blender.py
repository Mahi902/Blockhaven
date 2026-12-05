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
"""Generates the Blender sprites (16 colours): python3 tools/gen_blender.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def blender(c):
    d = shade(c, -.5)
    b = rect(12, 41, 26, 4, '#000', 2, op=.2)                       # shadow
    b += rect(10, 30, 28, 12, c, 4, d, 1.8) + rect(10, 30, 28, 3, '#ffffff', 3, op=.3)   # motor base
    b += rect(14, 35, 8, 3, shade(c, -.3), 1.2) + circ(31, 36.5, 2.4, '#2a2c33', d, 1) + circ(31, 36.5, .8, '#8ff0a4')
    b += '<path d="M14 8 L34 8 L31 30 L17 30 Z" fill="#cfe8f5" fill-opacity=".55" stroke="#8aa4b4" stroke-width="1.6" stroke-linejoin="round"/>'
    b += '<path d="M17 11 L19 11 L21 27 L19.6 27 Z" fill="#ffffff" fill-opacity=".45"/>'
    b += rect(13, 5, 22, 4, c, 2, d, 1.4) + rect(21, 2.5, 6, 3, shade(c, -.3), 1.2, d, 1)   # lid + cap
    b += rect(35, 12, 5, 12, '#2a2c33', 2) + rect(36, 14, 3, 8, shade(c, -.2), 1)           # handle
    return svg(48, 48, b)

for n, h in COLORS.items():
    write(os.path.join(ROOT, 'furniture', 'blender', n + '.svg'), blender(h))
