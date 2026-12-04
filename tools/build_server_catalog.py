#!/usr/bin/env python3
"""Writes server/src/catalog.json: every furniture piece with its footprint, colours and kind, read the same way js/catalog.js reads it.
The cloud server uses it to check placements (size, collisions, valid colours). Run it after adding furniture, before committing."""
import os, re, json
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILE = 48
COLOR_NAMES = ['white','light gray','gray','black','brown','red','orange','yellow','lime','green','cyan','light blue','blue','purple','magenta','pink']
fur = os.path.join(base, 'furniture')
out = {}
for name in sorted(os.listdir(fur)):
    d = os.path.join(fur, name)
    if not os.path.isdir(d) or not os.path.exists(os.path.join(d, 'info.txt')):
        continue
    info = {}
    for line in open(os.path.join(d, 'info.txt'), encoding='utf-8').read().splitlines():
        m = re.match(r'^\s*(\w+)\s*=\s*(.*)$', line)
        if m: info[m.group(1).lower()] = m.group(2).strip()
    colors = [f[:-4].lower() for f in os.listdir(d) if f.lower().endswith('.svg')]
    if not colors: continue
    colors.sort(key=lambda c: (COLOR_NAMES.index(c) + 99) % 99 if c in COLOR_NAMES else 0)
    block = int(info.get('block') or 0) if (info.get('block') or '0').isdigit() else 0
    svg = open(os.path.join(d, colors[0] + '.svg'), encoding='utf-8').read()
    vb = re.search(r'viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"', svg)
    sw = float(vb.group(1)) if vb else TILE * max(1, block)
    sh = float(vb.group(2)) if vb else TILE
    edge = block == 0
    out[name] = {'w': max(1, round(sw / TILE)), 'h': max(1, round(sh / TILE)), 'edge': edge,
                 'npc': (not edge) and info.get('npc') == '1', 'colors': colors}
with open(os.path.join(base, 'server', 'src', 'catalog.json'), 'w') as f:
    json.dump(out, f, separators=(',', ':'), sort_keys=True)
ver = re.search(r"VERSION\s*=\s*'([^']+)'", open(os.path.join(base, 'js', 'config.js')).read()).group(1)
with open(os.path.join(base, 'server', 'src', 'version.js'), 'w') as f:
    f.write("// Written by tools/build_server_catalog.py: the game version this server's furniture list was built for.\nexport const CV = '%s';\n" % ver)
print(len(out), 'pieces, built for v' + ver)
