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
"""Writes furniture/index.json, emotes/index.json and img/player/custom/index.json: {folder: [files...]}.
The game uses them to auto-recognise furniture / colour variations, emotes and custom characters."""
import os, json
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for name in ('furniture', 'emotes', 'img/player/custom'):
    root = os.path.join(base, name)
    if not os.path.isdir(root):
        continue
    out = {d: sorted(os.listdir(os.path.join(root, d))) for d in sorted(os.listdir(root)) if os.path.isdir(os.path.join(root, d))}
    with open(os.path.join(root, 'index.json'), 'w') as f:
        json.dump(out, f, indent=1)
    print(f'{name}/index.json:', len(out), 'folders')
