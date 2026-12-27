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
"""Writes assets.json: {v, files: {path: [hash, bytes]}} for every file the app needs to run offline.
The in-game installer (js/offline.js) compares it with what is stored on the device and downloads only changed files.
Run it AFTER build_index.py and after bumping the version, before every commit."""
import os, re, json, hashlib, gzip, struct, mimetypes
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'.git', 'docs', 'tools', 'vid', '__pycache__', 'node_modules', '.github', 'examples'}   # vid/ = website trailer only, the game never loads it
SKIP_FILES = {'invite.html', 'sw.js', 'assets.json', 'pack.bin', 'README.md', 'LICENSE', 'CNAME'}
files = {}
for root, dirs, names in os.walk(base):
    dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS and not d.startswith('.'))
    for n in sorted(names):
        if n in SKIP_FILES or n.startswith('.'):
            continue
        p = os.path.join(root, n); rel = os.path.relpath(p, base).replace(os.sep, '/')
        with open(p, 'rb') as f:
            data = f.read()
        files[rel] = [hashlib.sha1(data).hexdigest()[:10], len(data)]
ver = re.search(r"VERSION\s*=\s*'([^']+)'", open(os.path.join(base, 'js', 'config.js')).read()).group(1)
# pack.bin = every file in ONE gzip stream, so a first install is a single download instead of ~1000 requests.
# layout (after gunzip): u32le headerLen | header JSON {v, files:{path:[offset,length,mime,hash]}} | file bytes back to back
MIME = {'.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
        '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain'}
head, blobs, off = {}, [], 0
for rel in files:
    with open(os.path.join(base, rel), 'rb') as f:
        data = f.read()
    mime = MIME.get(os.path.splitext(rel)[1].lower()) or mimetypes.guess_type(rel)[0] or 'application/octet-stream'
    head[rel] = [off, len(data), mime, files[rel][0]]
    blobs.append(data); off += len(data)
hj = json.dumps({'v': ver, 'files': head}, separators=(',', ':')).encode()
raw = struct.pack('<I', len(hj)) + hj + b''.join(blobs)
packed = gzip.compress(raw, 9, mtime=0)
with open(os.path.join(base, 'pack.bin'), 'wb') as f:
    f.write(packed)
with open(os.path.join(base, 'assets.json'), 'w') as f:
    json.dump({'v': ver, 'pack': len(packed), 'files': files}, f, separators=(',', ':'))
print(f'assets.json: v{ver}, {len(files)} files, {sum(v[1] for v in files.values()) / 1e6:.1f} MB; pack.bin {len(packed) / 1e6:.1f} MB')
