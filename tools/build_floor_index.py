#!/usr/bin/env python3
"""Writes img/floor/index.json: every floor in img/floor/ plus a representative colour (for the minimap). Run after adding or removing a floor svg."""
import os, re, json, glob
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); d = os.path.join(base, 'img', 'floor')
ORDER = ['water', 'oak planks', 'birch planks', 'maple floor', 'ash wood', 'cherry wood', 'walnut planks', 'dark wood', 'gray laminate', 'bamboo', 'wood deck', 'parquet', 'dark parquet', 'vinyl', 'linoleum', 'hospital floor', 'rubber floor', 'tatami',
         'white tile', 'subway tile', 'bathroom tile', 'penny tile', 'pool tile', 'beige tile', 'dark tile', 'kitchen tile', 'checker black', 'checker blue', 'checker red', 'green checker', 'diamond tile', 'terrazzo', 'travertine', 'marble', 'dark marble', 'terracotta', 'granite',
         'stone', 'flagstone', 'sandstone', 'cobblestone', 'mossy stone', 'slate', 'brick', 'white brick', 'brick pavers', 'gray pavers', 'sidewalk', 'concrete', 'asphalt', 'gravel', 'carpet beige', 'carpet red', 'carpet blue', 'carpet green', 'carpet gray', 'carpet purple',
         'grass', 'astroturf', 'sand', 'dirt', 'mud', 'clay court', 'snow', 'ice',
         'white', 'light gray', 'gray', 'black', 'brown', 'red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light blue', 'blue', 'purple', 'magenta', 'pink']
ORDER_OLD = ['water', 'oak planks', 'birch planks', 'walnut planks', 'dark wood', 'parquet', 'dark parquet', 'white tile', 'bathroom tile', 'checker black', 'checker blue', 'checker red', 'marble', 'dark marble', 'terracotta',
         'stone', 'cobblestone', 'slate', 'brick', 'white brick', 'concrete', 'gravel', 'carpet beige', 'carpet red', 'carpet blue', 'carpet green', 'carpet gray', 'carpet purple', 'grass', 'sand', 'dirt', 'snow',
         'white', 'light gray', 'gray', 'black', 'brown', 'red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light blue', 'blue', 'purple', 'magenta', 'pink']
names = sorted(os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(d, '*.svg')))
names = [n for n in ORDER if n in names] + [n for n in names if n not in ORDER]
def col(n):
    s = open(os.path.join(d, n + '.svg')).read(); m = re.search(r'fill="(#[0-9a-fA-F]{6})"', s)
    cs = re.findall(r'fill="(#[0-9a-fA-F]{6})"', s)[:40]
    if not cs: return '#888888'
    v = [[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in cs]; a = [sum(x[k] for x in v) // len(v) for k in range(3)]; return '#%02x%02x%02x' % tuple(a)
json.dump({'floors': names, 'colors': {n: col(n) for n in names}}, open(os.path.join(d, 'index.json'), 'w'), separators=(',', ':'))
print(len(names), 'floors')
