#!/usr/bin/env python3
"""Contact sheets of every colour for Cactus and Bonsai: python3 tools/shot_plants2.py"""
import os, io, cairosvg
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); K = 4; BG = (214, 196, 160)
COLORS = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
for name in ('cactus', 'bonsai'):
    out = os.path.join(ROOT, 'docs', 'screenshots', name); os.makedirs(out, exist_ok=True)
    s = Image.new('RGB', (48 * K * 8, (48 * K + 16) * 2), BG); d = ImageDraw.Draw(s)
    for i, c in enumerate(COLORS):
        png = cairosvg.svg2png(url=os.path.join(ROOT, 'furniture', name, c + '.svg'), output_width=48 * K, output_height=48 * K)
        x, y = (i % 8) * 48 * K, (i // 8) * (48 * K + 16)
        s.paste(Image.open(io.BytesIO(png)).convert('RGBA'), (x, y + 16), Image.open(io.BytesIO(png)).convert('RGBA')); d.text((x + 4, y + 2), c, fill=(30, 41, 59))
    s.save(os.path.join(out, f'{name}_all_colors.png'))
