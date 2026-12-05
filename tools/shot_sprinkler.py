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
"""Sprinkler screenshots: all 16 designs, plus jet/ring at low/medium/high (mirrors fx.js drawSprinkler)."""
import os, io, math, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'docs', 'screenshots', 'sprinkler'); os.makedirs(OUT, exist_ok=True)
K = 3; N = 240; REACH = [0, 60, 84, 108]; RPS = [0, .3, .55, .9]
ARM = {'white': (255, 255, 255), 'red': (224, 60, 60), 'pink': (244, 143, 177), 'blue': (51, 102, 221), 'lime': (150, 220, 50)}
def sprite(c):
    return Image.open(io.BytesIO(cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', 'sprinkler', c + '.svg'), output_width=48 * K, output_height=48 * K))).convert('RGBA')
def frame(c, mode, sp, t):
    img = Image.new('RGBA', (N * K, N * K), (120, 170, 90, 255)); ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    O = N * K // 2; P = lambda x, y: (O + x * K, O + y * K); R = REACH[sp]; phi = t * RPS[sp] * math.tau
    img.alpha_composite(sprite(c), (O - 24 * K, O - 24 * K))
    if mode == 'ring': d.ellipse([P(-R * .95, -R * .95), P(R * .95, R * .95)], fill=(70, 130, 200, 33))
    else: d.pieslice([P(-R * .92, -R * .92), P(R * .92, R * .92)], math.degrees(phi - .9), math.degrees(phi), fill=(70, 130, 200, 31))
    angles = [i * math.tau / 14 + t * .15 for i in range(14)] if mode == 'ring' else [phi, phi - .12, phi - .24]
    spd = .7 + sp * .25
    for j, a in enumerate(angles):
        w = 1 if mode == 'ring' else (1 if j == 0 else .55 - j * .12)
        for k in range(9):
            ph = (t * spd + k / 9 + j * .07) % 1; r = 13 + ph * (R - 13); lift = math.sin(ph * math.pi) * 5
            x, y = math.cos(a) * r, math.sin(a) * r - lift; rad = (2.3 - ph * 1.1) * (.7 + w * .3); al = (.95 - ph * .35) * w
            d.ellipse([P(x - rad - .8, y - rad - .8), P(x + rad + .8, y + rad + .8)], fill=(70, 130, 200, int(255 * al * .7)))
            d.ellipse([P(x - rad, y - rad), P(x + rad, y + rad)], fill=(255, 255, 255, int(255 * al)))
    arms = 4 if mode == 'ring' else 1; hp = t * 3 * sp if mode == 'ring' else phi
    for i in range(arms):
        a = hp + i * math.tau / arms; e = P(math.cos(a) * 7, math.sin(a) * 7)
        d.line([P(0, 0), e], fill=(20, 24, 34, 150), width=int(4 * K)); d.line([P(0, 0), e], fill=ARM.get(c, (140, 150, 160)) + (255,), width=int(2.4 * K))
    d.ellipse([P(-2.4, -2.4), P(2.4, 2.4)], fill=(232, 243, 255, 255), outline=(90, 94, 102, 255))
    img.alpha_composite(ov); return img.convert('RGB')
for c in ('white', 'red', 'pink'):
    cells = [(m, s) for m in ('jet', 'ring') for s in (1, 2, 3)]
    sheet = Image.new('RGB', (N * K * 3 // 2, N * K * 2 // 2 + 0), (30, 41, 59)); W2 = N * K // 2
    for i, (m, s) in enumerate(cells):
        f = frame(c, m, s, 3.1).resize((W2, W2)); sheet.paste(f, ((i % 3) * W2, (i // 3) * W2))
        ImageDraw.Draw(sheet).text(((i % 3) * W2 + 6, (i // 3) * W2 + 4), f'{"rotating jet" if m == "jet" else "full ring"} - {["", "low", "medium", "high"][s]}', fill=(255, 255, 255))
    sheet.save(os.path.join(OUT, f'sprinkler_use_{c}.png'))
