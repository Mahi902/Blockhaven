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
"""Renders Popcorn Machine screenshots: all 16 colours plus idle / blending / done states (mirrors fx.js drawPopcorn Machine)."""
import os, io, math, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'screenshots', 'popcorn'); os.makedirs(OUT, exist_ok=True)
K = 6; BG = (214, 196, 160, 255)
COLORS = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
def sprite(c):
    png = cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', 'popcorn', c + '.svg'), output_width=48 * K, output_height=48 * K)
    return Image.open(io.BytesIO(png)).convert('RGBA')
def frame(c, col=None, p=None, t=0.0):
    img = Image.new('RGBA', (48 * K, 48 * K), BG); img.alpha_composite(sprite(c))
    if col is None: return img
    run = p < 1; L = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    P = lambda x, y: (24 * K + x * K, 24 * K + y * K)
    heap = min(1, p) * 9
    for i in range(26):
        f = .35 + ((i * 3) % 7) / 10
        if heap * f < 1: continue
        hx, hy = -12 + (i * 7) % 24, 12 - heap * f
        d.ellipse([P(hx - 2.2, hy - 2.2), P(hx + 2.2, hy + 2.2)], fill=col, outline=(120, 80, 20, 128))
    if run:
        for i in range(9):
            ph = (t / 520 + i * .37) % 1; x = -10 + ((i * 11) % 20) + math.sin(t / 200 + i) * 2; y = 8 - math.sin(ph * math.pi) * 18
            d.ellipse([P(x - 1.9, y - 1.9), P(x + 1.9, y + 1.9)], fill=col, outline=(120, 80, 20, 128))
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).rectangle([P(-14, -14), P(14, 12)], fill=255)
    L.putalpha(Image.composite(L.getchannel('A'), Image.new('L', img.size, 0), m)); img.alpha_composite(L)
    if run:
        g = int(255 * (.6 + math.sin(t / 110) * .4)); ImageDraw.Draw(img).ellipse([P(-1.8, -23.8), P(1.8, -20.2)], fill=(255, 210, 122, g))
    return img
def sheet(frames, labels, path):
    w, h = frames[0].size; s = Image.new('RGB', (w * len(frames), h + 22), (30, 41, 59)); dr = ImageDraw.Draw(s)
    for i, (f, l) in enumerate(zip(frames, labels)):
        s.paste(f.convert('RGB'), (i * w, 22)); dr.text((i * w + 8, 5), l, fill=(255, 255, 255))
    s.save(path)
for i in range(0, 16, 4):   # all 16 colours, idle
    cs = COLORS[i:i + 4]; sheet([frame(c) for c in cs], cs, os.path.join(OUT, f'popcorn_colors_{i // 4 + 1}.png'))
for c in ['white', 'black', 'red', 'blue', 'pink']:   # interaction: idle -> blending (3 stages) -> ready to pour
    col = (255, 226, 122, 255)
    fr = [frame(c), frame(c, col, .15, 1000), frame(c, col, .45, 1200), frame(c, col, .8, 1500), frame(c, col, 1.5, 0)]
    sheet(fr, ['idle', 'start', '45%', '80%', 'ready'], os.path.join(OUT, f'popcorn_use_{c}.png'))
