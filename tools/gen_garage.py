#!/usr/bin/env python3
"""Generates the Garage set: python3 tools/gen_garage.py <id>..."""
import os, sys, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT
from gen_music import ln, ell, path, SH, HDR

def wheel(x, y, r): return circ(x, y, r, '#2a2d33', '#111317') + circ(x, y, r * .42, '#c9cdd3')
def toolbox(c, d, s):
    b = ln('M17 20 L17 14 L31 14 L31 20', '#8b8f96', 3)
    if s: b += rect(7, 8, 34, 8, shade(c, .15), 2, d) + ln('M14 28 L12 15', '#c9cdd3', 3) + circ(12, 14, 3, 'none', '#c9cdd3', 2.5) + ln('M33 28 L35 15', '#b98650', 3) + rect(30, 12, 11, 5, '#6b7280', 1)
    return b + rect(6, 22, 36, 21, c, 3, d) + rect(6, 27, 36, 3, d) + rect(20, 26, 8, 6, '#f2c94c', 1, '#9a7a1c')
def workbench(c, d, s):
    b = rect(7, 26, 4, 18, d) + rect(37, 26, 4, 18, d) + rect(9, 35, 30, 3, c) + rect(3, 21, 42, 6, '#c98f55', 1, '#7a5230') + rect(34, 14, 8, 7, '#6b7280', 1, '#3a3f4a') + rect(3, 4, 42, 12, shade(c, .2), 1, d) + ln('M9 7 L9 13 M15 7 L15 13 M13 7 L17 7', '#4a4f58', 1.5)
    if s == 1: b += rect(10, 17, 18, 4, '#e6b877', 0, '#9a6b3a') + ln('M18 17 L27 9', '#b98650', 2.5) + rect(24, 6, 8, 5, '#6b7280', 1)
    if s == 2: b += rect(12, 8, 12, 13, c, 1, d) + path('M10 9 L18 3 L26 9Z', '#e03c3c', '#8a1f1f') + circ(18, 14, 2.5, '#2a1c12')
    return b
def tirestack(c, d, s):
    n = (3, 2, 1)[s]; b = ''
    for i in range(n): y = 38 - i * 10; b += rect(10, y - 6, 28, 11, '#2a2d33', 5, '#111317') + ln(f'M14 {y} L34 {y}', c, 2.5)
    return b + ''.join(wheel(41 - i * 33, 37, 7) for i in range(3 - n))
def lawnmower(c, d, s):
    b = ln('M30 30 L42 8 L46 8', '#4a4f58', 2.5) + rect(8, 26, 28, 12, c, 4, d) + rect(14, 18, 14, 10, shade(c, -.2), 3, d) + wheel(12, 39, 5) + wheel(33, 39, 5)
    return b + (''.join(ln(f'M{x} 44 l-3 -7', '#4f9d4a', 1.5) for x in (5, 8, 41, 45)) + circ(21, 13, 3, '#c9cdd3') + circ(26, 8, 4, '#c9cdd3') if s else '')
def ladder(c, d, s):
    if s: return ln('M24 6 L10 43 M24 6 L38 43', d, 4) + ln('M24 6 L10 43 M24 6 L38 43', c, 2) + ''.join(ln(f'M{24 - i*2.6} {6 + i*7} L{24 + i*2.6} {6 + i*7}', '#c9cdd3', 2.5) for i in range(1, 6)) + circ(24, 6, 3, d)
    return ln('M17 4 L14 43 M31 4 L34 43', d, 4) + ln('M17 4 L14 43 M31 4 L34 43', c, 2) + ''.join(ln(f'M{16.5 - i*.4} {9 + i*7} L{31.5 + i*.4} {9 + i*7}', '#c9cdd3', 2.5) for i in range(5))
def gokart(c, d, s):
    x = 3 if s else 0
    b = path('M5 34 L10 25 L20 25 L24 30 L38 27 L45 34 L45 37 L5 37Z', c, d, 1.8) + rect(10, 18, 8, 10, '#2a2d33', 2) + ln('M28 29 L25 20 M22 20 L29 19', '#4a4f58', 2.5) + circ(36, 32, 3, '#fff') + wheel(12, 38, 6.5) + wheel(37, 38, 6.5)
    return b + (ln('M2 24 L8 24 M1 30 L5 30', '#9aa1ab', 1.5) if s else '')
def aircompressor(c, d, s):
    b = ell(22, 33, 17, 9, c, d, 1.8) + rect(14, 14, 16, 11, '#4a4f58', 2, '#23262c') + circ(34, 20, 5, '#fff', d) + ln('M34 20 L' + ('37 17' if s else '31 22'), '#e03c3c', 1.3) + wheel(12, 42, 3.5) + wheel(32, 42, 3.5)
    return b + ln('M38 32 C48 30 46 14 41 8', '#2a2d33', 1.8) + (ln('M40 7 L36 3 M42 6 L42 1 M44 7 L47 3', '#6fc3f0', 1.5) if s else '')
def oildrum(c, d, s):
    b = rect(12, 8, 24, 35, c, 3, d) + ''.join(rect(10.5, y, 27, 3, shade(c, -.2), 1.5, d, 1) for y in (15, 33)) + ell(24, 8, 12, 3, shade(c, .2), d) + path('M24 20 q7 9 0 11 q-7 -2 0 -11Z', '#f6d43c', '#9a7a1c')
    if s: b += path('M17 8 C14 -2 21 1 22 -1 C24 3 30 0 31 8Z', '#ff8a2a', '#d9480f') + path('M21 8 C20 2 25 4 26 2 C28 5 28 7 27 8Z', '#ffe04f')
    return b

P = {
 'toolbox': ('Toolbox', 'Every tool except the one you need.', 'Open it', 2, [['Open it',1,'Where is the 10mm socket?','click','🔧',0],['Fix something',1,'Fixed it! Mostly.','good','🔨',0],['Close it',0,'Clunk.','switch','',0]]),
 'workbench': ('Workbench', 'Make something with your hands.', 'Build', 3, [['Saw some wood',1,'Sawdust everywhere!','click','🪚',0],['Build a birdhouse',2,'A five-star home for birds.','good','🐦',0],['Clear the bench',0,'All clean.','switch','🧹',0]]),
 'tirestack': ('Tire Stack', 'Roll one, stack one.', 'Grab a tire', 3, [['Take one off',1,'Heave!','click','🛞',0],['Roll two around',2,'Wheee!','good','💨',0],['Stack them up',0,'Neat stack.','click','',0]]),
 'lawnmower': ('Lawn Mower', 'Vroom. Snip.', 'Mow', 2, [['Start the engine',1,'VRRRRRM!','switch','🌱',6000],['Stop',0,'The grass is safe. For now.','click','',0]]),
 'ladder': ('Ladder', 'Folds, unfolds, wobbles.', 'Use it', 2, [['Unfold it',1,'Do not stand on the top step.','click','🪜',0],['Change a bulb',1,'Let there be light!','good','💡',0],['Fold it',0,'Folded without pinching a finger!','switch','',0]]),
 'gokart': ('Go-Kart', 'Small kart, big dreams.', 'Start it', 2, [['Rev the engine',1,'Vroom VROOM!','switch','🏎️',4000],['Honk',0,'Beep beep!','click','📣',0]]),
 'aircompressor': ('Air Compressor', 'Full of hot air.', 'Run it', 2, [['Pump up',1,'PSSSHHH!','switch','💨',5000],['Blow off the dust',1,'Achoo!','click','🤧',3000],['Switch off',0,'Ahh, silence.','click','',0]]),
 'oildrum': ('Oil Drum', 'A barrel that can keep you warm.', 'Check it', 2, [['Light a fire',1,'Toasty.','good','🔥',0],['Bang on it',0,'BONG!','click','🥁',0],['Put it out',0,'Sizzle.','switch','💧',0]]),
}
for fid in (sys.argv[1:] if __name__ == "__main__" else []):
    name, desc, verb, stages, acts = P[fid]; dr = os.path.join(ROOT, 'furniture', fid)
    for cn, c in (COLORS.items() if isinstance(COLORS, dict) else COLORS):
        for st in range(stages):
            write(os.path.join(dr, cn + (f'~{st}' if st else '') + '.svg'), svg(48, 48, SH + globals()[fid](c, shade(c, -.45), st)))
    write(os.path.join(dr, 'info.txt'), f'name={name}\ndescription={desc}\nblock=1\nfunction={verb}\n')
    write(os.path.join(dr, 'function.js'), f'''{HDR}// {name}
const ACTS = {json.dumps(acts, ensure_ascii=False)};
const PLACES = ["Tokyo! Ramen time.", "Cairo! Pyramids ahead.", "Dhaka! Rickshaws and biryani.", "Iceland! Brr.", "Brazil! Samba!", "The middle of the ocean. Oops."];

export default api => {{
  const {{ h, choice }} = api.ui;
  const rows = ACTS.map(([label, stage, line, snd, emoji, ms]) => choice(label, "Do it", () => {{
    api.closeModal(); api.sound(snd);
    const t = api.state._t = Date.now();
    if (stage) api.state.stage = stage; else delete api.state.stage;
    api.say(line === "SPIN" ? PLACES[Math.floor(Math.random() * PLACES.length)] : line);
    api.badge(emoji || null, {{ temp: true, ms: 2500 }});
    if (ms) api.after(ms, () => {{ if (api.exists() && api.state._t === t) {{ delete api.state.stage; api.save(); }} }});
    api.save();
  }}));
  api.modal({{ title: "{name}", subtitle: "{desc}", body: h("div", {{ class: "bh-list" }}, rows) }});
}};
''')
    p = os.path.join(ROOT, 'js/partyfx.js'); s = open(p).read()
    if f"'{fid}'" not in s:
        s = s.replace("]);", f", '{fid}']);", 1)
        s = s.replace("  switch (it.type) {\n", f"  switch (it.type) {{\n    case '{fid}': return a < 700 ? {{ dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) }} : null;\n", 1)
        open(p, 'w').write(s)
