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
"""Renders Blender screenshots: all 16 colours plus idle / blending / done states (mirrors fx.js drawBlender)."""
import os, io, math, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'screenshots', 'blender'); os.makedirs(OUT, exist_ok=True)
K = 6; BG = (214, 196, 160, 255)
COLORS = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
def sprite(c):
    png = cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', 'blender', c + '.svg'), output_width=48 * K, output_height=48 * K)
    return Image.open(io.BytesIO(png)).convert('RGBA')
def frame(c, col=None, p=None, t=0.0):
    img = Image.new('RGBA', (48 * K, 48 * K), BG); img.alpha_composite(sprite(c))
    if col is None: return img
    run = p < 1; L = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    top = (4 - 17 * min(1, p * 4)) if run else -11
    ox = 24 * K + (math.sin(t / 38) * 0.6 * K if run else 0); oy = 24 * K
    P = lambda x, y: (ox + x * K, oy + y * K)
    d.rectangle([P(-10, top), P(10, 20)], fill=col)
    if run:
        for i in range(8):
            a = t / 90 + i * .8; r = 2 + (i % 3) * 1.6; x, y = math.cos(a) * r, top + 3 + ((i * 5) % 12) + math.sin(a) * 1.4
            d.ellipse([P(x - 1.3, y - 1.3), P(x + 1.3, y + 1.3)], fill=(255, 255, 255, int(255 * (.35 - (i % 3) * .08))))
        d.ellipse([P(-6, top), P(6, top + 3)], outline=(255, 255, 255, 128), width=K)
    else:
        d.rectangle([P(-7, top), P(7, top + 1.6)], fill=(255, 255, 255, 76))
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).polygon([P(-8, -15), P(8, -15), P(5.5, 5), P(-5.5, 5)], fill=255)   # jar clip
    L.putalpha(Image.composite(L.getchannel('A'), Image.new('L', img.size, 0), m)); img.alpha_composite(L)
    if run:
        d2 = ImageDraw.Draw(img); g = int(255 * (.6 + math.sin(t / 90) * .4)); r = 1.6
        d2.ellipse([P(7 - r, 12.5 - r), P(7 + r, 12.5 + r)], fill=(143, 240, 164, g))
    return img
def sheet(frames, labels, path):
    w, h = frames[0].size; s = Image.new('RGB', (w * len(frames), h + 22), (30, 41, 59)); dr = ImageDraw.Draw(s)
    for i, (f, l) in enumerate(zip(frames, labels)):
        s.paste(f.convert('RGB'), (i * w, 22)); dr.text((i * w + 8, 5), l, fill=(255, 255, 255))
    s.save(path)
for i in range(0, 16, 4):   # all 16 colours, idle
    cs = COLORS[i:i + 4]; sheet([frame(c) for c in cs], cs, os.path.join(OUT, f'blender_colors_{i // 4 + 1}.png'))
for c in ['white', 'black', 'red', 'blue', 'pink']:   # interaction: idle -> blending (3 stages) -> ready to pour
    col = (240, 96, 126, 255)
    fr = [frame(c), frame(c, col, .1, 1000), frame(c, col, .45, 1200), frame(c, col, .8, 1500), frame(c, col, 1.5, 0)]
    sheet(fr, ['idle', 'start 10%', '45%', '80%', 'ready'], os.path.join(OUT, f'blender_use_{c}.png'))
