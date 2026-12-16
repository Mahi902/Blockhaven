#!/usr/bin/env python3
"""Generates the Office set: python3 tools/gen_office.py <id>..."""
import os, sys, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT
from gen_music import ln, ell, path, SH, HDR

def whiteboard(c, d, s):
    b = ln('M10 34 L8 44 M38 34 L40 44', '#8b8f96', 2.5) + rect(3, 6, 42, 29, c, 2, d) + rect(6, 9, 36, 23, '#fbfcfe', 1)
    if s == 1: b += ln('M10 27 L17 21 L23 24 L36 13 M31 13 L36 13 L36 18', '#2fa953', 1.8)
    if s == 2: b += circ(16, 20, 6, 'none', '#3166e0') + ln('M22 20 L31 20 M28 17 L31 20 L28 23', '#e03c3c', 1.5) + rect(32, 16, 7, 8, 'none', 1, '#2a2f38')
    return b
def filecabinet(c, d, s):
    b = rect(12, 5, 24, 38, c, 2, d)
    for i in range(3):
        y = 8 + i * 11.5; o = s == i + 1
        if o: b += rect(10, y - 2, 28, 5, '#f2d49a', 1, '#c9a465')
        b += rect(14 - 2 * o, y + 1 * o, 20 + 4 * o, 10, shade(c, .12), 1, d) + rect(20, y + 3, 8, 2.5, '#d9dde3', 1)
    return b
def globe(c, d, s):
    b = ln('M24 36 L24 42', d, 3) + ell(24, 42, 10, 2.5, c, d) + ln('M36 8 C46 20 38 36 22 37', c, 2.5) + circ(24, 21, 14, '#4aa8e0', '#20618a')
    x = (0, 7, -6)[s]
    return b + path(f'M{17+x} 13 q6 -5 9 0 q-1 6 -6 6 q-5 -1 -3 -6Z', '#4f9d4a') + path(f'M{25+x/2} 24 q7 -2 6 4 q-4 7 -7 2Z', '#4f9d4a')
def watercooler(c, d, s):
    b = rect(14, 20, 20, 23, c, 2, d) + rect(17, 24, 14, 9, shade(c, -.25), 1) + rect(20, 24, 3, 4, '#3166e0') + rect(26, 24, 3, 4, '#e03c3c')
    h = (13, 9, 3)[s]
    b += rect(16, 4, 16, 16, '#d5efff', 5, '#6aa9d0') + rect(17.5, 18 - h, 13, h, '#6fc3f0', 3)
    return b + (rect(19, 29, 5, 5, '#fff', 1, '#aab2bd', 1) if s else '')
def shredder(c, d, s):
    b = rect(11, 20, 26, 23, c, 3, d) + rect(9, 15, 30, 8, shade(c, -.25), 2, d) + rect(14, 18, 20, 2, '#15171b') + rect(15, 27, 18, 12, '#e9edf2', 1, d)
    if s == 1: b += rect(17, 4, 14, 15, '#fff', 0, '#aab2bd', 1) + ln('M20 8 L28 8 M20 11 L28 11 M20 14 L26 14', '#8b8f96')
    if s: b += ''.join(ln(f'M{x} 28 l{(x % 3) - 1} 10', '#9aa1ab', 1.2) for x in range(17, 32, 3))
    return b
def telephone(c, d, s):
    b = path('M9 42 L13 22 L35 22 L39 42Z', c, d, 1.8) + ''.join(circ(19 + i % 3 * 5, 27 + i // 3 * 4.5, 1.6, '#f4f1ea') for i in range(9))
    y = 6 if s else 13
    b += path(f'M7 {y+8} C7 {y-3} 41 {y-3} 41 {y+8} L33 {y+9} C32 {y+4} 16 {y+4} 15 {y+9}Z', c, d, 1.8)
    return b + (ln(f'M9 {y+9} q-6 8 2 12 q5 4 2 8', d, 1.3) if s else '')
def projector(c, d, s):
    b = ln('M14 34 L12 43 M34 34 L36 43', '#4a4f58', 2.5) + (path('M34 26 L47 8 L47 40Z', '#fff3a8') if s else '')
    b += rect(7, 20, 29, 15, c, 4, d) + circ(29, 27, 6, '#2a2f38', d) + circ(29, 27, 3, '#fff3a8' if s else '#4a6a8a')
    return b + ln('M11 25 L20 25 M11 29 L20 29', d, 1.3) + circ(14, 32, 1.3, '#2fa953' if s else '#e03c3c')
def serverrack(c, d, s):
    b = rect(11, 3, 26, 40, c, 2, d)
    for i in range(5):
        y = 6 + i * 7; b += rect(14, y, 20, 5.5, '#1d2026', 1)
        for j in range(3): b += circ(17 + j * 3.5, y + 2.7, 1.1, '#555b66' if s == 2 else ('#3ddc6a' if (i + j + s) % 3 else '#f6b93c'))
        b += ln(f'M28 {y+2.7} L32 {y+2.7}', '#6b7280')
    return b

# id: name, description, verb, stages, actions [label, stage, line, sound, emoji, ms before returning to stage 0 (0 = stays)]
P = {
 'whiteboard': ('Whiteboard', 'Sketch a big idea.', 'Use it', 3, [['Draw a growth chart',1,'Line goes up. Ship it.','click','📈',0],['Plan a project',2,'Step one: make a plan. Done!','click','💡',0],['Wipe it',0,'A clean slate.','switch','🧽',0]]),
 'filecabinet': ('Filing Cabinet', 'Three drawers of important paper.', 'Open a drawer', 4, [['Top drawer',1,'Receipts. So many receipts.','click','🧾',0],['Middle drawer',2,'A folder labelled DO NOT OPEN.','click','📁',0],['Bottom drawer',3,'Emergency snacks! Jackpot.','good','🍫',0],['Close it',0,'Tidy.','switch','',0]]),
 'globe': ('Globe', 'Spin it and pick a place.', 'Spin it', 3, [['Spin the globe',1,'SPIN','click','🌍',0]]),
 'watercooler': ('Water Cooler', 'Fresh water and office gossip.', 'Get water', 3, [['Pour a cup',1,'Glug glug. Refreshing.','good','💧',0],['Share gossip',1,'Did you hear about the stapler?','click','🤫',0],['Swap the bottle',0,'Heavy! All full again.','switch','',0]]),
 'shredder': ('Paper Shredder', 'Makes problems disappear.', 'Shred', 3, [['Shred a paper',1,'BRRRRT. What paper?','switch','📄',0],['Shred your to-do list',1,'Freedom!','good','🎉',0],['Empty the bin',0,'Confetti, anyone?','click','',0]]),
 'telephone': ('Desk Phone', 'Ring ring.', 'Pick up', 2, [['Order pizza',1,'One large, extra cheese, please!','click','🍕',5000],['Call the boss',1,'Yes. No. Of course. ...Yes.','click','💼',5000],['Prank call',1,'Is your fridge running?','good','😂',5000],['Hang up',0,'Click.','switch','',0]]),
 'projector': ('Projector', 'Slideshows on demand.', 'Present', 2, [['Quarterly report',1,'As you can see on slide 47...','switch','📊',0],['Holiday photos',1,'Me at the beach. Again me.','switch','🏖️',0],['Turn off',0,'Meeting adjourned!','switch','',0]]),
 'serverrack': ('Server Rack', 'Blinking lights mean it works. Probably.', 'Check it', 3, [['Run a diagnostic',1,'All systems green-ish.','good','🖥️',0],['Turn it off',2,'Uh oh. Who needed that?','switch','⚠️',0],['Turn it on again',0,'Fixed!','good','✅',0]]),
}
for fid in (sys.argv[1:] if __name__ == "__main__" else []):
    name, desc, verb, stages, acts = P[fid]; dr = os.path.join(ROOT, 'furniture', fid)
    for cn, c in (COLORS.items() if isinstance(COLORS, dict) else COLORS):
        for st in range(stages):
            write(os.path.join(dr, cn + (f'~{st}' if st else '') + '.svg'), svg(48, 48, SH + globals()[fid](c, shade(c, -.45), st)))
    write(os.path.join(dr, 'info.txt'), f'name={name}\ndescription={desc}\nblock=1\nfunction={verb}\n')
    if fid != 'whiteboard': write(os.path.join(dr, 'function.js'), f'''{HDR}// {name}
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
