#!/usr/bin/env python3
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
