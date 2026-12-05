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
