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
"""Renders Dishwasher screenshots: all 16 colours plus idle / washing / drying / done states (mirrors fx.js drawDishwasher)."""
import os, io, math, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'screenshots', 'dishwasher'); os.makedirs(OUT, exist_ok=True)
K = 6; BG = (214, 196, 160, 255)
COLORS = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
def sprite(c):
    png = cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', 'dishwasher', c + '.svg'), output_width=48 * K, output_height=48 * K)
    return Image.open(io.BytesIO(png)).convert('RGBA')
def frame(c, p=None, t=0.0):
    img = Image.new('RGBA', (48 * K, 48 * K), BG); img.alpha_composite(sprite(c))
    if p is None: return img
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov, 'RGBA')
    P = lambda x, y: (24 * K + x * K, 24 * K + y * K)
    run = p < 1; wash = p < .75
    if run and wash:
        d.rectangle([P(-13.5, -4.5), P(13.5, 11.5)], fill=(150, 210, 255, 77))
        ln = 11 * math.cos(t / 170); d.line([P(-ln, 0), P(ln, 0)], fill=(107, 118, 132), width=int(1.3 * K))
        for i in range(18):
            side = 1 if i % 2 else -1; x = side * ln * (.35 + (i % 5) * .16) + math.sin(t / 200 + i) * 1.2
            y = ((t / 28) * (.5 + (i % 3) * .25) + i * 7) % 14; r = .6 + (i % 3) * .2
            d.ellipse([P(x - r, y - 1 - r), P(x + r, y - 1 + r)], fill=(232, 246, 255, 255))
    elif run:
        for i in range(7):
            u = ((t / 900) + i / 7) % 1; x = -10 + i * 3.4 + math.sin(t / 400 + i) * 1.5; r = 1.6 + u * 1.8
            d.ellipse([P(x - r, 11 - u * 15 - r), P(x + r, 11 - u * 15 + r)], fill=(255, 255, 255, int(127 * (1 - u))))
    else:
        for i in range(6):
            tw = (math.sin(t / 260 + i * 1.9) + 1) / 2; x = -11 + i * 4.4; y = 6 + ((i * 5) % 5); s = .8 + tw * 1.2
            col = (255, 255, 255, int(255 * (.35 + tw * .65)))
            d.line([P(x - s, y), P(x + s, y)], fill=col, width=int(.7 * K)); d.line([P(x, y - s), P(x, y + s)], fill=col, width=int(.7 * K))
    # keep the glass effects inside the window
    mask = Image.new('L', img.size, 0); ImageDraw.Draw(mask).rounded_rectangle([P(-13.5, -4.5), P(13.5, 11.5)], radius=2 * K, fill=255)
    clipped = Image.new('RGBA', img.size, (0, 0, 0, 0)); clipped.paste(ov, (0, 0), mask); img.alpha_composite(clipped)
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([P(-13, -13.8), P(-13 + 12 * min(1, p), -12.2)], fill=(111, 140, 255, 255) if run else (143, 240, 164, 255))
    a = int(255 * (.45 + math.sin(t / 220) * .45)) if run else 255
    d.ellipse([P(12.4, -14.6), P(15.6, -11.4)], fill=(255, 190, 70, a) if run else (143, 240, 164, 255))
    return img
def sheet(frames, labels, path):
    w, h = frames[0].size; s = Image.new('RGB', (w * len(frames), h + 22), (30, 41, 59)); dr = ImageDraw.Draw(s)
    for i, (f, l) in enumerate(zip(frames, labels)):
        s.paste(f.convert('RGB'), (i * w, 22)); dr.text((i * w + 8, 5), l, fill=(255, 255, 255))
    s.save(path)
for i in range(0, 16, 4):
    cs = COLORS[i:i + 4]; sheet([frame(c) for c in cs], cs, os.path.join(OUT, f'dishwasher_colors_{i // 4 + 1}.png'))
for c in ['white', 'black', 'red', 'blue', 'pink', 'green']:   # every cycle phase, spread over the colours
    fr = [frame(c), frame(c, .1, 300), frame(c, .45, 1100), frame(c, .85, 2200), frame(c, 1.5, 3000)]
    sheet(fr, ['idle', 'start', 'washing', 'drying', 'done'], os.path.join(OUT, f'dishwasher_use_{c}.png'))
