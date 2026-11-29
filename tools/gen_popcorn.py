#!/usr/bin/env python3
"""Generates the Popcorn Machine sprites (16 colours): python3 tools/gen_popcorn.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def popcorn(c):
    d = shade(c, -.5)
    b = rect(8, 43, 34, 3, '#000', 1.5, op=.2)
    b += rect(8, 36, 32, 8, c, 2.5, d, 1.8)                                    # base
    b += rect(12, 39, 10, 3, shade(c, -.3), 1) + circ(33, 40, 2.2, '#2a2c33', d, 1)
    b += rect(9, 10, 30, 27, '#cfe8f5', 3, '#8aa4b4', 1.6, op=.5)              # glass cabinet
    b += rect(11, 12, 3, 22, '#ffffff', 1, op=.4)
    b += rect(9, 30, 30, 6, '#ffffff', 0, op=.12)
    b += f'<path d="M5 12 L10 3 L38 3 L43 12 Z" fill="{c}" stroke="{d}" stroke-width="1.8" stroke-linejoin="round"/>'  # roof
    b += rect(14, 5, 20, 3, '#ffffff', 1.2, op=.5) + circ(24, 1.8, 1.6, '#ffd27a', d, 1)
    b += f'<path d="M20 36 L28 36 L26 40 L22 40 Z" fill="#2a2c33"/>'
    return svg(48, 48, b)

for n, h in COLORS.items():
    write(os.path.join(ROOT, 'furniture', 'popcorn', n + '.svg'), popcorn(h))
