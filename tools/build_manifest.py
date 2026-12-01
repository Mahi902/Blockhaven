#!/usr/bin/env python3
"""Writes assets.json: {v, files: {path: [hash, bytes]}} for every file the app needs to run offline.
The in-game installer (js/offline.js) compares it with what is stored on the device and downloads only changed files.
Run it AFTER build_index.py and after bumping the version, before every commit."""
import os, re, json, hashlib
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'.git', 'docs', 'tools', 'vid', '__pycache__', 'node_modules', '.github'}   # vid/ = website trailer only, the game never loads it
SKIP_FILES = {'sw.js', 'assets.json', 'README.md', 'LICENSE', 'CNAME'}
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
with open(os.path.join(base, 'assets.json'), 'w') as f:
    json.dump({'v': ver, 'files': files}, f, separators=(',', ':'))
print(f'assets.json: v{ver}, {len(files)} files, {sum(v[1] for v in files.values()) / 1e6:.1f} MB')
