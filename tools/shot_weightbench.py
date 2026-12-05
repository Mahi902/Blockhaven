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
"""Renders Weight Bench screenshots: all 16 colours plus idle / lifting states with a lying player (mirrors fx.js drawBench)."""
import os, io, math, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'screenshots', 'weightbench'); os.makedirs(OUT, exist_ok=True)
K = 5; BG = (214, 196, 160, 255)
COLORS = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
def sprite(c):
    png = cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', 'weightbench', c + '.svg'), output_width=48 * K, output_height=96 * K)
    return Image.open(io.BytesIO(png)).convert('RGBA')
def frame(c, k=None, body=False):
    img = Image.new('RGBA', (48 * K, 96 * K), BG); img.alpha_composite(sprite(c))
    P = lambda x, y: (24 * K + x * K, 48 * K + y * K)
    d = ImageDraw.Draw(img, 'RGBA')
    if body:   # simple lying player: head at the pillow end, arms up to the bar
        d.rounded_rectangle([P(-6, 12 - 48 + 8), P(6, 30)], radius=4 * K, fill=(70, 110, 200, 255))
        d.ellipse([P(-5, -13), P(5, -3)], fill=(240, 200, 160, 255))
        for sx in (-1, 1): d.line([P(sx * 6, 4), P(sx * 9, 6.5)], fill=(240, 200, 160, 255), width=2 * K)
    if k is not None:
        s = 1 + .16 * k; Q = lambda x, y: P(x * s, 6.5 + y * s)
        ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); ImageDraw.Draw(ov).rectangle([Q(-24, 2), Q(24, 5)], fill=(0, 0, 0, int(255 * (.12 + .1 * k)))); img.alpha_composite(ov); d = ImageDraw.Draw(img, 'RGBA')
        d.rectangle([Q(-24, -1.5), Q(24, 1.5)], fill=(199, 204, 211, 255), outline=(139, 145, 154, 255))
        for a, b in ((-21, -17), (17, 21)): d.rectangle([Q(a, -9.5), Q(b, 9.5)], fill=(42, 45, 52, 255))
        for a, b in ((-16, -13), (12, 15)): d.rectangle([Q(a, -7.5), Q(b, 7.5)], fill=(58, 62, 72, 255))
    return img
def sheet(frames, labels, path):
    w, h = frames[0].size; s = Image.new('RGB', (w * len(frames), h + 22), (30, 41, 59)); dr = ImageDraw.Draw(s)
    for i, (f, l) in enumerate(zip(frames, labels)):
        s.paste(f.convert('RGB'), (i * w, 22)); dr.text((i * w + 8, 5), l, fill=(255, 255, 255))
    s.save(path)
for i in range(0, 16, 4):
    cs = COLORS[i:i + 4]; sheet([frame(c) for c in cs], cs, os.path.join(OUT, f'weightbench_colors_{i // 4 + 1}.png'))
for c in ['white', 'black', 'red', 'blue', 'pink', 'green']:
    sheet([frame(c), frame(c, 0, True), frame(c, .5, True), frame(c, 1, True)], ['idle', 'lying, bar racked', 'pressing', 'arms extended'], os.path.join(OUT, f'weightbench_use_{c}.png'))
