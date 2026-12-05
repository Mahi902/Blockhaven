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
"""Mirrors js/player.js bakeCustomImage (backdrop keying, 3:4 fit, feet on the ground line) for every custom character, next to the stock sprite."""
import os, io, sys, cairosvg
from collections import deque
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BASE = os.path.join(ROOT, 'img', 'player', 'custom'); OUT = os.path.join(ROOT, 'docs', 'screenshots', 'custom-character'); os.makedirs(OUT, exist_ok=True)
DIRS = ['down', 'up', 'left', 'right']; EXT = ('.png', '.webp', '.jpg', '.jpeg', '.gif', '.avif', '.svg')
def key(im):
    w, h = im.size; px = im.load(); co = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    if not all(c[3] > 240 for c in co): return im
    bg = [sum(c[i] for c in co) / 4 for i in range(3)]; near = lambda c: abs(c[0] - bg[0]) + abs(c[1] - bg[1]) + abs(c[2] - bg[2]) <= 60
    seen = set(); q = deque()
    for x in range(w):
        for y in (0, h - 1): q.append((x, y))
    for y in range(h):
        for x in (0, w - 1): q.append((x, y))
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or not near(px[x, y]): continue
        seen.add((x, y)); px[x, y] = (0, 0, 0, 0); q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    return im
def bake(path):
    im = Image.open(path).convert('RGBA'); k = min(1, 900 / im.height); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k)))); im = key(im)
    bb = im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox() or (0, 0, im.width, im.height); im = im.crop(bb)
    W, H = 384, 512; sc = min(H * 54 / 64 / im.height, W * .92 / im.width); dw, dh = round(im.width * sc), round(im.height * sc)
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0)); cv.alpha_composite(im.resize((dw, dh), Image.LANCZOS), ((W - dw) // 2, round(H * 57 / 64 - dh))); return cv
def stock(d): return Image.open(io.BytesIO(cairosvg.svg2png(url=os.path.join(ROOT, 'img', 'player', d + '.svg'), output_width=384, output_height=512))).convert('RGBA')
for name in sorted(os.listdir(BASE)):
    folder = os.path.join(BASE, name)
    if not os.path.isdir(folder): continue
    files = os.listdir(folder); sheet = Image.new('RGB', (384 * 4, 512 * 2 + 40), (120, 170, 90)); dr = ImageDraw.Draw(sheet)
    for i, d in enumerate(DIRS):
        f = next((x for x in files if os.path.splitext(x)[0].lower() == d and x.lower().endswith(EXT)), None)
        if not f: continue
        a = bake(os.path.join(folder, f)); sheet.paste(a, (i * 384, 20), a); s = stock(d); sheet.paste(s, (i * 384, 532), s)
        dr.text((i * 384 + 6, 4), f'{name}: {d} ({f})', fill=(255, 255, 255)); dr.text((i * 384 + 6, 516 + 20), f'stock sprite: {d}', fill=(255, 255, 255))
    sheet.save(os.path.join(OUT, name.replace(' ', '_') + '.png')); print('wrote', name)
