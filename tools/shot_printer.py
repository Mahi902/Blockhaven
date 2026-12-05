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
"""Renders Printer screenshots: all 16 colours plus idle / blending / done states (mirrors fx.js drawPrinter)."""
import os, io, math, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'screenshots', 'printer'); os.makedirs(OUT, exist_ok=True)
K = 6; BG = (214, 196, 160, 255)
COLORS = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
def sprite(c):
    png = cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', 'printer', c + '.svg'), output_width=48 * K, output_height=48 * K)
    return Image.open(io.BytesIO(png)).convert('RGBA')
def frame(c, kind=None, p=None, t=0.0):
    img = Image.new('RGBA', (48 * K, 48 * K), BG); img.alpha_composite(sprite(c))
    if kind is None: return img
    d = ImageDraw.Draw(img); P = lambda x, y: (24 * K + x * K, 24 * K + y * K)
    p = min(1, p); run = p < 1; ln = 2 + 11 * p
    d.rectangle([P(-10, 7), P(10, 7 + ln)], fill=(251, 251, 248), outline=(90, 95, 105), width=K // 4)
    if kind == 'text':
        y = 9
        while y < 7 + ln - 1: d.rectangle([P(-8, y), P(-8 + 10 + ((y * 7) % 6), y + .9)], fill=(74, 79, 90)); y += 2.4
    elif kind == 'photo':
        for i in range(int(max(0, ln - 2) * K)):
            f = i / (11 * K); col = (127, 198, 246) if f < .35 else (246, 212, 60) if f < .75 else (47, 169, 83)
            d.line([P(-8, 8), P(8, 8)] if False else [(P(-8, 8)[0], P(-8, 8)[1] + i), (P(8, 8)[0], P(8, 8)[1] + i)], fill=col)
    else:
        d.rectangle([P(-8, 8), P(8, 8 + max(0, ln - 2))], fill=(224, 60, 60)); d.rectangle([P(-5, 10), P(5, 11.6)], fill='white')
        if ln > 7: d.rectangle([P(-3, 13), P(3, 14.2)], fill='white')
    if run:
        g = int(255 * (.5 + math.sin(t / 100) * .5)); d.ellipse([P(7.4, -1.6), P(10.6, 1.6)], fill=(143, 240, 164, g))
    return img
def sheet(frames, labels, path):
    w, h = frames[0].size; s = Image.new('RGB', (w * len(frames), h + 22), (30, 41, 59)); dr = ImageDraw.Draw(s)
    for i, (f, l) in enumerate(zip(frames, labels)):
        s.paste(f.convert('RGB'), (i * w, 22)); dr.text((i * w + 8, 5), l, fill=(255, 255, 255))
    s.save(path)
for i in range(0, 16, 4):   # all 16 colours, idle
    cs = COLORS[i:i + 4]; sheet([frame(c) for c in cs], cs, os.path.join(OUT, f'printer_colors_{i // 4 + 1}.png'))
for kind, c in [('text', 'white'), ('photo', 'black'), ('poster', 'red'), ('text', 'blue'), ('photo', 'pink')]:
    fr = [frame(c), frame(c, kind, .1, 1000), frame(c, kind, .45, 1200), frame(c, kind, .8, 1500), frame(c, kind, 1.5, 0)]
    sheet(fr, ['idle', 'start', '45%', '80%', 'ready'], os.path.join(OUT, f'printer_use_{kind}_{c}.png'))
