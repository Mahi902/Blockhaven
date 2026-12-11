#!/usr/bin/env python3
"""Generates every floor texture in img/floor/ (seamless 48x48 tiles) and img/floor/index.json (the list the game and the
Cloudflare server read). Water is hand made and left alone. Run it, then build_manifest.py. To add a floor by hand, just drop a
<name>.svg into img/floor/ (viewBox 0 0 48 48) and run build_floor_index.py (or this script): the server and the game pick it up by themselves."""
import os, json, random, glob

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, 'img', 'floor')
LEGACY = {'white': '#f4f4f2', 'light gray': '#c9cdd3', 'gray': '#8b919a', 'black': '#33353c', 'brown': '#8a5a3b', 'red': '#e03c3c', 'orange': '#f28a2e', 'yellow': '#f6d43c',
          'lime': '#9ee03a', 'green': '#2fa953', 'cyan': '#2bc9d8', 'light blue': '#7fc6f6', 'blue': '#3166e0', 'purple': '#8c52d8', 'magenta': '#d63fc0', 'pink': '#f8a5c9'}

def rgb(c): return [int(c[i:i + 2], 16) for i in (1, 3, 5)]
def hexc(v): return '#%02x%02x%02x' % tuple(max(0, min(255, round(x))) for x in v)
def shade(c, f):   # f > 0 toward white, f < 0 toward black
    v = rgb(c); t = 255 if f > 0 else 0; return hexc([x + (t - x) * abs(f) for x in v])
def mix(a, b, t): return hexc([x + (y - x) * t for x, y in zip(rgb(a), rgb(b))])
def R(x, y, w, h, fill, rx=0, op=None):
    return '<rect x="%g" y="%g" width="%g" height="%g" fill="%s"%s%s/>' % (x, y, w, h, fill, ' rx="%g"' % rx if rx else '', ' opacity="%g"' % op if op is not None else '')
def L(x1, y1, x2, y2, col, w=1, op=None, dash=None):
    return '<path d="M%g %gL%g %g" stroke="%s" stroke-width="%g"%s%s fill="none" stroke-linecap="round"/>' % (x1, y1, x2, y2, col, w, ' opacity="%g"' % op if op is not None else '', ' stroke-dasharray="%s"' % dash if dash else '')
def wrapx(fn, x, w):   # draw a shape again shifted by +-48 when it crosses a tile edge, so the tile repeats seamlessly
    out = [fn(x)]
    if x < 0 or x + w > 48: out += [fn(x - 48), fn(x + 48)]
    return ''.join(out)
def svg(body): return '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 48 48">%s</svg>' % body

def tiles(c, n=2, grout=None, var=0.04, seed=1, shine=True):
    rnd = random.Random(seed); s = 48 / n; g = grout or shade(c, -0.3); b = [R(0, 0, 48, 48, g)]
    for j in range(n):
        for i in range(n):
            f = rnd.uniform(-var, var); t = shade(c, f) if f else c
            b.append(R(i * s + 1, j * s + 1, s - 2, s - 2, t, 1.2 if n <= 4 else 0.8))
            if shine: b.append(R(i * s + 1, j * s + 1, s - 2, max(1.5, s * 0.1), '#ffffff', 1, 0.16))
    return ''.join(b)

def planks(base, var=0.07, rows=4, seed=2, gap=None, grain=True):
    rnd = random.Random(seed); h = 48 / rows; gp = gap or shade(base, -0.4); b = [R(0, 0, 48, 48, gp)]
    for r in range(rows):
        j = rnd.choice([4, 10, 16, 22, 28, 34, 40]); y = r * h
        for k in range(2):
            x0 = (j + 24 * k) % 48; col = shade(base, rnd.uniform(-var, var))
            def one(x, col=col, y=y): return R(x, y + 0.5, 24, h - 1, col)
            b.append(wrapx(one, x0, 24))
            if grain:
                for _ in range(2):
                    gx = x0 + rnd.uniform(2, 14); gy = y + rnd.uniform(2, h - 2); ln = rnd.uniform(4, 9)
                    b.append(wrapx(lambda x, gy=gy, ln=ln: L(x, gy, x + ln, gy, shade(col, -0.18), 0.6, 0.55), gx, ln))
            b.append(wrapx(lambda x, y=y: L(x + 0.5, y + 1, x + 23.5, y + 1, '#ffffff', 0.7, 0.14), x0, 24))
    return ''.join(b)

def parquet(base, alt, seed=3):
    rnd = random.Random(seed); gp = shade(base, -0.45); b = [R(0, 0, 48, 48, gp)]
    for j in range(2):
        for i in range(2):
            horiz = (i + j) % 2 == 0
            for k in range(4):
                col = shade(base if (i + j) % 2 == 0 else alt, rnd.uniform(-0.05, 0.05)); x, y = i * 24, j * 24
                b.append(R(x + 0.5, y + k * 6 + 0.5, 23, 5, col) if horiz else R(x + k * 6 + 0.5, y + 0.5, 5, 23, col))
    return ''.join(b)

def checker(c1, c2, n=4):
    s = 48 / n; b = [R(0, 0, 48, 48, c2)]
    for j in range(n):
        for i in range(n):
            if (i + j) % 2 == 0: b.append(R(i * s, j * s, s, s, c1))
    b.append(R(0, 0, 48, 48, '#ffffff', 0, 0.04)); return ''.join(b)

def marble(base, vein, seed=4, dark=False):
    rnd = random.Random(seed); b = [tiles(base, 2, shade(base, -0.18 if not dark else 0.12), 0.02, seed, True)]
    for j in range(2):
        for i in range(2):
            x0, y0 = i * 24, j * 24
            for _ in range(2):
                a = (x0 + rnd.uniform(3, 21), y0 + rnd.uniform(3, 21)); e = (x0 + rnd.uniform(3, 21), y0 + rnd.uniform(3, 21)); m = (x0 + rnd.uniform(3, 21), y0 + rnd.uniform(3, 21))
                b.append('<path d="M%g %gQ%g %g %g %g" stroke="%s" stroke-width="%g" fill="none" opacity="%g" stroke-linecap="round"/>' % (a[0], a[1], m[0], m[1], e[0], e[1], vein, rnd.choice([0.5, 0.8]), 0.45))
            b.append('<circle cx="%g" cy="%g" r="%g" fill="%s" opacity="0.07"/>' % (x0 + rnd.uniform(6, 18), y0 + rnd.uniform(6, 18), rnd.uniform(5, 9), vein))
    return ''.join(b)

def blocks(base, grout, rows=(12, 16, 8, 12), seed=5, var=0.07, rx=1.4, widths=(10, 14, 18, 22)):
    rnd = random.Random(seed); b = [R(0, 0, 48, 48, grout)]; y = 0
    for h in rows:
        x = 0
        while x < 48:
            w = min(rnd.choice(list(widths)), 48 - x)
            if 48 - x - w < 8: w = 48 - x
            b.append(R(x + 0.8, y + 0.8, w - 1.6, h - 1.6, shade(base, rnd.uniform(-var, var)), rx)); b.append(R(x + 0.8, y + 0.8, w - 1.6, 1.4, '#ffffff', 0.5, 0.15)); x += w
        y += h
    return ''.join(b)

def cobble(base, back, seed=6):
    rnd = random.Random(seed); b = [R(0, 0, 48, 48, back)]
    for r in range(4):
        off = 6 if r % 2 else 0
        for k in range(4):
            x = k * 12 + off + rnd.uniform(-0.6, 0.6); y = r * 12 + 0.8; w = rnd.uniform(9.6, 10.8); h = rnd.uniform(9.6, 10.6); col = shade(base, rnd.uniform(-0.1, 0.1))
            def one(xx, y=y, w=w, h=h, col=col): return R(xx + 0.7, y, w, h, col, 3.6) + R(xx + 1.8, y + 0.9, w - 2.2, 2, '#ffffff', 1, 0.14)
            b.append(wrapx(one, x, 12))
    return ''.join(b)

def brick(brk, mortar, seed=7, rows=6):
    rnd = random.Random(seed); h = 48 / rows; b = [R(0, 0, 48, 48, mortar)]
    for r in range(rows):
        off = 12 if r % 2 else 0
        for k in range(2):
            x = k * 24 + off; col = shade(brk, rnd.uniform(-0.09, 0.09)); y = r * h
            b.append(wrapx(lambda xx, y=y, col=col: R(xx + 0.8, y + 0.8, 22.4, h - 1.6, col, 0.6) + R(xx + 0.8, y + 0.8, 22.4, 1.2, '#ffffff', 0, 0.14), x, 24))
    return ''.join(b)

def speckle(base, n, cols, rmin, rmax, seed, extra=''):
    rnd = random.Random(seed); b = [R(0, 0, 48, 48, base), extra]
    for _ in range(n):
        x, y, r = rnd.uniform(0, 48), rnd.uniform(0, 48), rnd.uniform(rmin, rmax); c = rnd.choice(cols)
        b.append(wrapx(lambda xx, y=y, r=r, c=c: '<circle cx="%g" cy="%g" r="%g" fill="%s" opacity="%g"/>' % (xx, y, r, c, 0.55), x, 0) if 2 < x < 46 else '<circle cx="%g" cy="%g" r="%g" fill="%s" opacity="0.55"/><circle cx="%g" cy="%g" r="%g" fill="%s" opacity="0.55"/>' % (x, y, r, c, (x + 48) % 96 if x < 2 else x - 48, y, r, c))
    return ''.join(b)

def concrete(base, seed=8):
    return speckle(base, 70, [shade(base, 0.18), shade(base, -0.2)], 0.3, 0.8, seed, L(0, 24, 48, 24, shade(base, -0.25), 0.7, 0.45) + L(24, 0, 24, 48, shade(base, -0.25), 0.7, 0.45))

def carpet(c, seed=9):
    rnd = random.Random(seed); dk, lt = shade(c, -0.2), shade(c, 0.16); b = [R(0, 0, 48, 48, c)]
    for y in range(0, 48, 3): b.append(L(0, y + 1.5, 48, y + 1.5, dk if (y // 3) % 2 else lt, 1.1, 0.22, '1.5 1.5'))
    for _ in range(26): b.append(R(rnd.uniform(0, 46), rnd.uniform(0, 46), 1.5, 1, shade(c, rnd.choice([-0.1, 0.1])), 0, 0.35))
    return ''.join(b)

def grass(seed=10):
    rnd = random.Random(seed); c = '#58a640'; b = [R(0, 0, 48, 48, c)]
    for _ in range(14): b.append('<circle cx="%g" cy="%g" r="%g" fill="%s" opacity="0.5"/>' % (rnd.uniform(4, 44), rnd.uniform(4, 44), rnd.uniform(4, 8), rnd.choice(['#4c9636', '#66b34b'])))
    for _ in range(70):
        x, y = rnd.uniform(1, 47), rnd.uniform(2, 47); col = rnd.choice(['#3f8a2e', '#74c158', '#4c9636', '#8bd06b']); b.append(L(x, y, x + rnd.uniform(-1, 1), y - rnd.uniform(1.8, 3.4), col, 0.9, 0.9))
    return ''.join(b)

def sand(seed=11):
    rnd = random.Random(seed); c = '#e6d398'; b = [R(0, 0, 48, 48, c)]
    for k in range(5):
        y = 5 + k * 9 + rnd.uniform(-1, 1); b.append('<path d="M0 %gQ12 %g 24 %gT48 %g" stroke="%s" stroke-width="1" fill="none" opacity="0.5"/>' % (y, y - 2.4, y, y, '#d2bd7c'))
    return ''.join(b) + speckle(c, 70, ['#cdb676', '#f3e6b8', '#bda763'], 0.3, 0.7, seed + 1, '')[len(R(0, 0, 48, 48, c)):]

def dirt(seed=12): return speckle('#7b5637', 55, ['#614228', '#946b46', '#4f3520'], 0.5, 1.5, seed)
def gravel(seed=13): return speckle('#8f8a82', 110, ['#aaa59c', '#6f6a63', '#c2bdb4', '#77726a'], 0.6, 1.5, seed)
def snow(seed=14): return speckle('#eef3f9', 40, ['#d4e0ee', '#ffffff', '#c3d3e6'], 0.5, 1.4, seed)
def minitile(c, grout, n=6): return tiles(c, n, grout, 0.025, 15, True)

F = {}   # name -> svg, in menu order
for nm, c in (('oak planks', '#b9874f'), ('birch planks', '#d9bf8f'), ('walnut planks', '#6e4a30'), ('dark wood', '#4a3224')): F[nm] = planks(c, 0.06, 4, sum(map(ord, nm)) % 97)
F['parquet'] = parquet('#b8844f', '#a4723f'); F['dark parquet'] = parquet('#6a4630', '#58392a', 4)
F['white tile'] = tiles('#f1f3f4', 4, '#c8ced3', 0.015, 21); F['bathroom tile'] = minitile('#bfe3ef', '#e9f5f9')
F['checker black'] = checker('#2b2d33', '#eceae4'); F['checker blue'] = checker('#2f5fb0', '#eaf0f8'); F['checker red'] = checker('#b53636', '#f1e8e4')
F['marble'] = marble('#eeeff0', '#8d96a3', 31); F['dark marble'] = marble('#33363d', '#9aa3b2', 32, True); F['terracotta'] = tiles('#cc7144', 2, '#8d4d2c', 0.03, 33)
F['stone'] = blocks('#a2a6ab', '#6b6f75'); F['cobblestone'] = cobble('#8d9096', '#55585e'); F['slate'] = tiles('#4f5863', 2, '#2f353d', 0.04, 34)
F['brick'] = brick('#b0503a', '#cfc3b3'); F['white brick'] = brick('#ece8e1', '#b9b4ac', 8); F['concrete'] = concrete('#a9acaf'); F['gravel'] = gravel()
for nm, c in (('carpet beige', '#d7c3a1'), ('carpet red', '#a83a3f'), ('carpet blue', '#3d5fa0'), ('carpet green', '#3f7d53'), ('carpet gray', '#7d8189'), ('carpet purple', '#6f4a9a')): F[nm] = carpet(c, sum(map(ord, nm)) % 89)
F['grass'] = grass(); F['sand'] = sand(); F['dirt'] = dirt(); F['snow'] = snow()

# ---------------------------------------------------------------- real life floors, round 2
def diamond(c1, c2, grout=None):
    g = grout or shade(c2, -0.2); b = [R(0, 0, 48, 48, c2)]
    for j in range(5):
        for i in range(5):
            if i % 2 or j % 2: continue
            cx, cy = i * 12, j * 12
            b.append('<path d="M%g %gL%g %gL%g %gL%g %gZ" fill="%s" stroke="%s" stroke-width="0.5"/>' % (cx, cy - 12, cx + 12, cy, cx, cy + 12, cx - 12, cy, c1, g))
    return ''.join(b)
def penny(c, grout, seed=51):
    rnd = random.Random(seed); b = [R(0, 0, 48, 48, grout)]
    for j in range(8):
        for i in range(8):
            x = i * 6 + (3 if j % 2 else 0) + 3; y = j * 6 + 3; col = shade(c, rnd.uniform(-0.04, 0.04))
            b.append(wrapx(lambda xx, y=y, col=col: '<circle cx="%g" cy="%g" r="2.7" fill="%s"/><circle cx="%g" cy="%g" r="1.1" fill="#ffffff" opacity="0.25"/>' % (xx, y, col, xx - 0.8, y - 0.8), x, 0) if 0.1 < x < 47.9 else '<circle cx="%g" cy="%g" r="2.7" fill="%s"/>' % (x % 48, y, col))
    return ''.join(b)
def terrazzo(base, seed=52):
    rnd = random.Random(seed); b = [R(0, 0, 48, 48, base)]
    for _ in range(46):
        x, y = rnd.uniform(3, 45), rnd.uniform(3, 45); rx, ry = rnd.uniform(0.8, 2.4), rnd.uniform(0.6, 1.8)
        b.append('<ellipse cx="%g" cy="%g" rx="%g" ry="%g" fill="%s" opacity="0.85" transform="rotate(%d %g %g)"/>' % (x, y, rx, ry, rnd.choice(['#b86f50', '#6f7f8a', '#d8b25a', '#3b3f46', '#8fa58a', '#c9c2b4']), rnd.randint(0, 170), x, y))
    return ''.join(b)
def travertine(seed=53):
    rnd = random.Random(seed); b = [tiles('#ddd0b6', 2, '#b9a888', 0.025, seed)]
    for _ in range(26):
        x, y = rnd.uniform(3, 44), rnd.uniform(3, 44); b.append(L(x, y, x + rnd.uniform(2, 6), y + rnd.uniform(-0.3, 0.3), '#a89873', 0.7, 0.45))
    return ''.join(b)
def tatami(seed=54):
    b = [R(0, 0, 48, 48, '#c9bf86')]
    for y in (0, 24):
        b.append(R(0, y, 48, 1.6, '#46573a')); b.append(R(0, y + 22.4, 48, 1.6, '#46573a'))
        for k in range(14): b.append(L(0, y + 3 + k * 1.4, 48, y + 3 + k * 1.4, '#a79c63' if k % 2 else '#dcd39c', 0.7, 0.55))
    b.append(L(24, 0, 24, 48, '#46573a', 0.8, 0.5)); return ''.join(b)
def ice(seed=55):
    rnd = random.Random(seed); b = [R(0, 0, 48, 48, '#cfe9f7')]
    for _ in range(6): b.append('<circle cx="%g" cy="%g" r="%g" fill="#ffffff" opacity="0.25"/>' % (rnd.uniform(6, 42), rnd.uniform(6, 42), rnd.uniform(4, 9)))
    for _ in range(5):
        x, y = rnd.uniform(6, 42), rnd.uniform(6, 42); b.append('<path d="M%g %gL%g %gL%g %g" stroke="#ffffff" stroke-width="0.9" fill="none" opacity="0.8"/>' % (x, y, x + rnd.uniform(-9, 9), y + rnd.uniform(3, 9), x + rnd.uniform(-12, 12), y + rnd.uniform(8, 16)))
    return ''.join(b)
def mossy(seed=56):
    rnd = random.Random(seed); b = [cobble('#8a8f86', '#4b5148', seed)]
    for _ in range(16): b.append('<circle cx="%g" cy="%g" r="%g" fill="%s" opacity="0.4"/>' % (rnd.uniform(2, 46), rnd.uniform(2, 46), rnd.uniform(1.5, 4), rnd.choice(['#5f8a3f', '#4d7a35', '#78a04a'])))
    return ''.join(b)
def rubber(seed=57):
    b = [R(0, 0, 48, 48, '#2f3134')]
    for j in range(8):
        for i in range(8): b.append('<circle cx="%g" cy="%g" r="1.3" fill="#1d1e20" opacity="0.7"/><circle cx="%g" cy="%g" r="0.5" fill="#4a4d52" opacity="0.8"/>' % (i * 6 + 3, j * 6 + 3, i * 6 + 2.8, j * 6 + 2.8))
    return ''.join(b)
def turf(seed=58):
    rnd = random.Random(seed); b = [R(0, 0, 48, 48, '#2f8a3a')]
    for k in range(6): b.append(R(0, k * 8, 48, 4, '#36963f', 0, 0.5))
    for _ in range(90):
        x, y = rnd.uniform(1, 47), rnd.uniform(1, 47); b.append(L(x, y, x, y - rnd.uniform(1.2, 2.2), rnd.choice(['#25762f', '#43a64b']), 0.7, 0.8))
    return ''.join(b)

for nm, c, sd in (('maple floor', '#dcb680', 41), ('cherry wood', '#8e4a32', 42), ('ash wood', '#cdbfa8', 43)): F[nm] = planks(c, 0.05, 4, sd)
F['gray laminate'] = planks('#9b9892', 0.05, 3, 44, '#6f6d68'); F['bamboo'] = planks('#cfae5c', 0.05, 8, 45, '#8c7330', False); F['wood deck'] = planks('#8a7660', 0.07, 4, 46, '#3d342b')
F['subway tile'] = brick('#f7f9fa', '#b8c0c6', 11, 8); F['penny tile'] = penny('#f1f3f2', '#9aa3a3'); F['diamond tile'] = diamond('#2b2d33', '#eceae4'); F['kitchen tile'] = checker('#e9c443', '#f4efe1')
F['green checker'] = checker('#3c7d4a', '#e8efe2'); F['terrazzo'] = terrazzo('#e8e3da'); F['travertine'] = travertine(); F['beige tile'] = tiles('#d9cdb8', 2, '#b3a48a', 0.03, 47)
F['dark tile'] = tiles('#464a50', 4, '#25282c', 0.03, 48); F['pool tile'] = minitile('#5bb8d6', '#d9eef5', 8)
F['granite'] = speckle('#5b5d63', 140, ['#2c2d31', '#8d9097', '#c9c6c0', '#3d3f45'], 0.4, 1.0, 61); F['sandstone'] = blocks('#d3b27f', '#a98a58', (12, 12, 12, 12), 62, 0.06, 1.2, (14, 18, 22))
F['flagstone'] = blocks('#a39a8c', '#5f584e', (16, 16, 16), 63, 0.1, 3, (16, 20, 24)); F['brick pavers'] = brick('#a85a48', '#7a7f82', 64, 6); F['gray pavers'] = brick('#8b8d92', '#5e6065', 65, 6)
F['sidewalk'] = concrete('#bdbcb6', 66); F['asphalt'] = speckle('#3a3b3f', 130, ['#55565b', '#2a2b2e', '#6a6b70'], 0.4, 0.9, 67); F['mossy stone'] = mossy()
F['rubber floor'] = rubber(); F['vinyl'] = planks('#8e8f8f', 0.03, 3, 68, '#707171', False); F['linoleum'] = speckle('#7aa27a', 80, ['#a8c5a0', '#5f8760', '#e0e8d6'], 0.4, 1.0, 69)
F['hospital floor'] = speckle('#cfd9d6', 70, ['#b5c2be', '#e7efed', '#9fb0ab'], 0.4, 0.9, 70); F['tatami'] = tatami(); F['mud'] = speckle('#5a4330', 60, ['#473322', '#6e523a'], 0.8, 2.2, 71)
F['ice'] = ice(); F['astroturf'] = turf(); F['clay court'] = speckle('#b95e3a', 90, ['#a14f2e', '#cf7550', '#8f4527'], 0.4, 1.0, 72)
for nm, c in LEGACY.items(): F[nm] = tiles(c, 2, shade(c, -0.26), 0.035, sum(map(ord, nm)) % 83)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for nm, body in F.items():
        open(os.path.join(OUT, nm + '.svg'), 'w').write(svg(body))
    exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_floor_index.py')).read())
