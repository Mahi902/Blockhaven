#!/usr/bin/env python3
"""Renders Telescope colour sheets (all 16 colours). The eyepiece views are rendered by tools/shot_telescope.mjs."""
import os, io, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'screenshots', 'telescope'); os.makedirs(OUT, exist_ok=True)
K = 6; BG = (214, 196, 160, 255)
COLORS = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
def sprite(c):
    png = cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', 'telescope', c + '.svg'), output_width=48 * K, output_height=48 * K)
    return Image.open(io.BytesIO(png)).convert('RGBA')
for i in range(0, 16, 4):
    cs = COLORS[i:i + 4]; w = 48 * K; s = Image.new('RGB', (w * 4, w + 22), (30, 41, 59)); dr = ImageDraw.Draw(s)
    for j, c in enumerate(cs):
        f = Image.new('RGBA', (w, w), BG); f.alpha_composite(sprite(c)); s.paste(f.convert('RGB'), (j * w, 22)); dr.text((j * w + 8, 5), c, fill=(255, 255, 255))
    s.save(os.path.join(OUT, f'telescope_colors_{i // 4 + 1}.png'))
