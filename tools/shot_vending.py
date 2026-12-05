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
"""Renders Vending Machine screenshots: all 16 colours plus idle / blending / done states (mirrors fx.js drawVending Machine)."""
import os, io, math, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'screenshots', 'vending'); os.makedirs(OUT, exist_ok=True)
K = 6; BG = (214, 196, 160, 255)
COLORS = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
def sprite(c):
    png = cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', 'vending', c + '.svg'), output_width=48 * K, output_height=48 * K)
    return Image.open(io.BytesIO(png)).convert('RGBA')
def frame(c, col=None, p=None, t=0.0):
    img = Image.new('RGBA', (48 * K, 48 * K), BG); img.alpha_composite(sprite(c))
    if col is None: return img
    d = ImageDraw.Draw(img); P = lambda x, y: (24 * K + x * K, 24 * K + y * K)
    p = min(1, p); run = p < 1; y = -14 + 25 * p * p if run else 11
    d.rectangle([P(-6, y), P(-1.6, y + 7)], fill=col, outline=(0, 0, 0), width=K // 5)
    d.rectangle([P(-5.2, y + .8), P(-4.2, y + 5.8)], fill=(255, 255, 255))
    if run: d.ellipse([P(9.8, -15.2), P(12.2, -12.8)], fill=(143, 240, 164, int(255 * (.5 + math.sin(t / 80) * .5))))
    return img
def sheet(frames, labels, path):
    w, h = frames[0].size; s = Image.new('RGB', (w * len(frames), h + 22), (30, 41, 59)); dr = ImageDraw.Draw(s)
    for i, (f, l) in enumerate(zip(frames, labels)):
        s.paste(f.convert('RGB'), (i * w, 22)); dr.text((i * w + 8, 5), l, fill=(255, 255, 255))
    s.save(path)
for i in range(0, 16, 4):   # all 16 colours, idle
    cs = COLORS[i:i + 4]; sheet([frame(c) for c in cs], cs, os.path.join(OUT, f'vending_colors_{i // 4 + 1}.png'))
for col, c in [('#e0524a', 'white'), ('#f2c230', 'black'), ('#4fb0e8', 'red'), ('#7bc74d', 'blue'), ('#e0524a', 'pink')]:
    fr = [frame(c), frame(c, col, .15, 1000), frame(c, col, .5, 1200), frame(c, col, .85, 1500), frame(c, col, 1.5, 0)]
    sheet(fr, ['idle', 'start', 'falling', 'landing', 'ready'], os.path.join(OUT, f'vending_use_{c}.png'))
