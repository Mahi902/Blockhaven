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
"""Generates the Playground set: python3 tools/gen_playground.py <id>...
Sprites are 16 colours each (viewBox size = footprint, 48 units per tile); stages are extra art named colour~1.svg, colour~2.svg;
motion (swinging, spinning, bouncing) is added to js/partyfx.js, which animates anything whose state.stage is above 0."""
import os, sys, re, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT
from gen_music import ln, ell, path, HDR

SKIN, SKIND = '#f2c9a0', '#8a5a3b'
def kid(x, y, shirt, r=4.5): return circ(x, y, r, SKIN, SKIND, 1) + rect(x - r - 1, y + r - .5, r * 2 + 2, 7, shirt, 2.5)
def shadow(w, h, rx): return ell(w / 2, h - 4, rx, 3, '#00000026')

def swingset(c, d, s):
    b = shadow(144, 96, 62) + ln('M12 88 L30 9 M48 88 L30 9 M96 88 L114 9 M132 88 L114 9', d, 6) + ln('M12 88 L30 9 M48 88 L30 9 M96 88 L114 9 M132 88 L114 9', c, 3.6)
    b += rect(24, 5, 96, 7, c, 3, d)
    if s == 0:
        for x in (48, 96): b += ln(f'M{x - 5} 12 L{x - 6} 56 M{x + 5} 12 L{x + 6} 56', '#9aa1ab', 1.6) + rect(x - 10, 55, 20, 5, '#2a2d33', 2.5)
    return b
def slide(c, d, s):
    p = 'M36 34 C60 38 76 56 88 84'
    b = shadow(96, 96, 42) + ln(p, d, 14) + ln(p, c, 10) + ln('M36 31 C60 35 75 53 87 80', shade(c, .45), 2.4)
    b += rect(8, 32, 5, 56, '#8b8f96', 1) + rect(30, 32, 5, 56, '#8b8f96', 1) + ''.join(rect(13, y, 17, 3, '#c98f55', 1, '#7a5230', 1) for y in (42, 54, 66, 78))
    b += rect(5, 28, 33, 6, '#c98f55', 1, '#7a5230') + path('M3 26 L21 8 L40 26Z', c, d, 1.8) + ln('M8 28 L8 34 M33 28 L33 34', d, 1)
    return b + (kid(60, 49, '#3166e0') if s else '')
def seesaw(c, d, s):
    b = shadow(96, 48, 40) + path('M38 45 L48 27 L58 45Z', d, shade(d, -.3), 1.5) + rect(6, 22, 84, 6, '#c98f55', 2, '#7a5230') + circ(48, 26, 3.2, '#c9cdd3', '#6b7280', 1)
    b += rect(10, 17, 11, 6, c, 2, d) + rect(75, 17, 11, 6, c, 2, d) + ln('M15 17 L15 10 M81 17 L81 10 M11 10 L19 10 M77 10 L85 10', '#8b8f96', 2.2)
    return b + (circ(15, 5, 3.6, SKIN, SKIND, 1) + rect(11, 8, 8, 5, '#e03c3c', 2) + circ(81, 5, 3.6, SKIN, SKIND, 1) + rect(77, 8, 8, 5, '#3166e0', 2) if s else '')
def sandbox(c, d, s):
    b = shadow(96, 96, 44) + rect(6, 8, 84, 78, c, 4, d, 2) + rect(12, 14, 72, 66, '#e8cf92', 2, '#c9a867', 1)
    b += ''.join(circ(x, y, 1, '#c9a867') for x, y in ((22, 26), (40, 22), (70, 34), (28, 66), (58, 70), (74, 60), (48, 44), (20, 46)))
    if s == 0: b += rect(60, 24, 13, 13, '#e03c3c', 2, '#8a1f1f', 1) + ln('M24 64 L35 50', '#8b8f96', 2.5) + rect(33, 45, 8, 7, '#2bc9d8', 1.5)
    if s == 1: b += ell(40, 50, 15, 10, '#b8935a', '#8a6c3a', 1.2) + ell(64, 58, 13, 7, '#f0dba8', '#c9a867', 1) + ln('M58 54 L70 44', '#8b8f96', 2.5) + rect(68, 40, 8, 7, '#2bc9d8', 1.5)
    if s == 2: b += rect(28, 40, 40, 24, '#f0dba8', 1.5, '#c9a867', 1.2) + ''.join(rect(x, 31, 10, 33, '#f0dba8', 1.5, '#c9a867', 1.2) + path(f'M{x - 1} 31 L{x + 5} 22 L{x + 11} 31Z', '#e03c3c', '#8a1f1f', 1) for x in (24, 62)) + rect(40, 52, 14, 12, '#c9a867', 1.5) + ln('M48 40 L48 28', '#6b7280', 1.5) + path('M48 28 L58 31 L48 34Z', '#f6d43c', '#9a7a1c', 1)
    return b
def merrygoround(c, d, s):
    b = shadow(96, 96, 42) + circ(48, 48, 41, d)
    for i in range(6):
        a0, a1 = math.radians(i * 60), math.radians(i * 60 + 60)
        b += path(f'M48 48 L{48 + 38 * math.cos(a0):.1f} {48 + 38 * math.sin(a0):.1f} A38 38 0 0 1 {48 + 38 * math.cos(a1):.1f} {48 + 38 * math.sin(a1):.1f}Z', c if i % 2 == 0 else shade(c, .4), d, 1)
    for i in range(6):
        a = math.radians(i * 60 + 30); b += ln(f'M{48 + 12 * math.cos(a):.1f} {48 + 12 * math.sin(a):.1f} L{48 + 34 * math.cos(a):.1f} {48 + 34 * math.sin(a):.1f}', '#c9cdd3', 2.4) + circ(48 + 34 * math.cos(a), 48 + 34 * math.sin(a), 2.8, '#e03c3c', '#8a1f1f', 1)
    b += circ(48, 48, 8, '#c9cdd3', '#6b7280', 1.5) + circ(48, 48, 3, '#6b7280')
    return b + (''.join(circ(x, y, 4.6, SKIN, SKIND, 1) + circ(x, y - 1.3, 3.4, hc, None) for x, y, hc in ((30, 36, '#3a2616'), (70, 40, '#e6b877'), (48, 72, '#8a5a3b'))) if s else '')
def monkeybars(c, d, s):
    b = shadow(144, 48, 64) + ''.join(rect(x, 10, 5, 34, '#8b8f96', 1) for x in (8, 46, 93, 131)) + rect(6, 8, 132, 4, c, 2, d) + rect(6, 22, 132, 4, c, 2, d)
    b += ''.join(ln(f'M{x} 12 L{x} 22', '#c9cdd3', 2.4) for x in range(16, 136, 11))
    return b + (circ(72, 36, 4.6, SKIN, SKIND, 1) + rect(66, 40, 12, 4, '#3166e0', 2) + ln('M68 34 L65 26 M76 34 L79 26', SKIND, 1.8) + circ(65, 25, 1.8, SKIN) + circ(79, 25, 1.8, SKIN) if s else '')
def trampoline(c, d, s):
    b = shadow(96, 96, 42) + circ(48, 48, 41, '#2a2d33') + circ(48, 48, 36, c, d, 2) + circ(48, 48, 28, '#3a3f4a', '#23262c', 1.5)
    b += ''.join(circ(48 + 32 * math.cos(math.radians(i * 15)), 48 + 32 * math.sin(math.radians(i * 15)), 1.3, '#c9cdd3') for i in range(24)) + ln('M30 36 A24 24 0 0 1 44 26', '#ffffff30', 3)
    return b + (circ(48, 46, 5.5, SKIN, SKIND, 1) + rect(42, 50, 12, 9, '#e03c3c', 3) + ln('M42 52 L35 44 M54 52 L61 44', SKIND, 2) if s else '')
def springrider(c, d, s):
    b = shadow(48, 48, 15) + ell(24, 41, 11, 3.4, d) + ''.join(ln(f'M17 {38 - i * 4} Q24 {35 - i * 4} 31 {38 - i * 4}', '#9aa1ab', 2) for i in range(4))
    b += ln('M11 18 L5 27', '#2a2d33', 2.6) + ell(24, 21, 14, 8, c, d, 1.8) + path('M33 17 L38 8 L43 11 L39 21Z', c, d, 1.5) + ell(41, 9, 5.5, 4, c, d, 1.5) + circ(42, 8, 1, '#111') + ln('M36 8 L33 15', '#2a2d33', 2.2) + rect(18, 15, 9, 4, '#f6d43c', 1.5, '#9a7a1c', 1) + ln('M32 11 L38 5', '#e03c3c', 2)
    return b + (ln('M2 12 L5 14 M1 20 L4 20 M46 22 L43 20' , '#9aa1ab', 1.4) if s else '')
def basketballhoop(c, d, s):
    ball = lambda x, y: circ(x, y, 5.5, '#f28a2e', '#8a3d0a', 1.2) + ln(f'M{x - 5.5} {y} L{x + 5.5} {y} M{x} {y - 5.5} L{x} {y + 5.5}', '#8a3d0a', .8)
    b = shadow(48, 96, 17) + rect(12, 82, 24, 8, '#2a2d33', 3) + rect(22, 18, 5, 66, '#8b8f96', 1.5) + rect(8, 4, 32, 22, '#ffffff', 2, c, 2.6) + rect(17, 12, 14, 9, '#ffffff', 1, c, 1.6)
    if s == 2: b += path('M15 31 L19 40 L24 46 L29 40 L33 31', 'none', '#ffffff', 1.4) + ln('M17 36 L31 36', '#ffffff', 1.1)
    else: b += ln('M15 31 L19 42 M24 31 L24 44 M33 31 L29 42 M17 36 L31 36 M20 41 L28 41', '#ffffff', 1.2)
    b += ell(24, 30, 10, 2.6, 'none', '#e03c3c', 2.4)
    return b + (ball(24, 34) if s == 2 else ball(36, 20) if s == 1 else ball(36, 80))
def playhouse(c, d, s):
    b = shadow(96, 96, 42) + rect(66, 14, 9, 16, d, 1) + rect(14, 44, 68, 43, c, 2, d)
    b += rect(40, 58, 18, 29, '#2a1c12' if s == 1 else '#8a5a3b', 2, '#4d3019') + (path('M40 58 L31 62 L31 87 L40 87Z', '#8a5a3b', '#4d3019', 1.5) if s == 1 else circ(54, 73, 1.5, '#f2c94c'))
    b += rect(19, 55, 17, 15, '#ffe27a' if s == 2 else '#bfe6ff', 2, d) + ln('M27.5 55 L27.5 70 M19 62.5 L36 62.5', d, 1.2) + (circ(27, 65, 4, SKIN, SKIND, 1) if s == 2 else '')
    b += rect(17, 72, 22, 5, '#8a5a3b', 1.5) + circ(22, 71, 2.2, '#e03c3c') + circ(28, 70, 2.2, '#f6d43c') + circ(34, 71, 2.2, '#f8a5c9')
    return b + path('M7 49 L48 9 L89 49Z', shade(c, -.2), d, 2) + ln('M15 45 L48 14', shade(c, .3), 2)

# id: (name, description, verb, footprint w, h, stages, acts[label, stage, line, sound, badge, ms])
P = {
 'swingset': ('Swing Set', 'Pump your legs and fly.', 'Swing', 3, 2, 2, [['Swing high', 1, 'Higher! HIGHER!', 'switch', '😆', 8000], ['Swing slowly', 1, 'Just a gentle sway.', 'click', '🍃', 5000], ['Jump off', 0, 'Stuck the landing!', 'good', '🤸', 0]]),
 'slide': ('Slide', 'Up the ladder, down in a flash.', 'Slide down', 2, 2, 2, [['Climb up and slide', 1, 'WHEEEEE!', 'good', '🎢', 2600], ['Slide down on your belly', 1, 'Head first!', 'switch', '😝', 2600], ['Wait your turn', 0, 'Okay, okay, I am waiting.', 'click', '', 0]]),
 'seesaw': ('Seesaw', 'Up, down, up, down.', 'Play', 2, 1, 2, [['Rock it', 1, 'Up! Down! Up! Down!', 'switch', '↕️', 7000], ['Get stuck at the top', 1, 'Hey, let me down!', 'click', '😅', 3000], ['Hop off', 0, 'BUMP!', 'click', '', 0]]),
 'sandbox': ('Sandbox', 'Dig it, pat it, build it.', 'Play in the sand', 2, 2, 3, [['Dig a hole', 1, 'To the other side of the world!', 'click', '🕳️', 0], ['Build a sandcastle', 2, 'A castle fit for a crab king.', 'good', '🏰', 0], ['Smooth it all out', 0, 'Clean slate.', 'click', '', 0]]),
 'merrygoround': ('Merry-Go-Round', 'Hold on tight and spin.', 'Spin it', 2, 2, 2, [['Spin it fast', 1, 'Round and round and round!', 'switch', '🌀', 7000], ['Spin it slow', 1, 'Nice and easy.', 'click', '🎠', 5000], ['Stop it', 0, 'Whoa, the world is still spinning.', 'click', '😵‍💫', 0]]),
 'monkeybars': ('Monkey Bars', 'Hand over hand across.', 'Swing across', 3, 1, 2, [['Swing across', 1, 'Ooh ooh ah ah!', 'good', '🐒', 4000], ['Hang upside down', 1, 'The world looks different from here.', 'click', '🙃', 4000], ['Drop down', 0, 'Thud.', 'click', '', 0]]),
 'trampoline': ('Trampoline', 'Boing, boing, boing.', 'Bounce', 2, 2, 2, [['Bounce', 1, 'BOING BOING BOING!', 'switch', '🤾', 6000], ['Try a big jump', 1, 'I touched the clouds!', 'good', '☁️', 3500], ['Climb off', 0, 'My legs feel like jelly.', 'click', '', 0]]),
 'springrider': ('Spring Rider', 'A horse that only goes back and forth.', 'Ride', 1, 1, 2, [['Rock back and forth', 1, 'Giddy up!', 'switch', '🐴', 5000], ['Gallop!', 1, 'Yeehaw!', 'good', '🤠', 5000], ['Dismount', 0, 'Good horse.', 'click', '', 0]]),
 'basketballhoop': ('Basketball Hoop', 'Nothing but net. Sometimes.', 'Shoot', 1, 2, 3, [['Take a shot', 1, 'Shoots... and...', 'click', '🏀', 900], ['Score!', 2, 'SWISH! Nothing but net.', 'good', '🏆', 2500], ['Pick up the ball', 0, 'Ball in hand.', 'click', '', 0]]),
 'playhouse': ('Playhouse', 'A tiny house just your size.', 'Go in', 2, 2, 3, [['Open the door', 1, 'Knock knock! Anyone home?', 'click', '🚪', 0], ['Peek out the window', 2, 'I can see my house from here.', 'good', '👀', 0], ['Close up', 0, 'Door shut. Secret base secured.', 'click', '', 0]]),
}
# motion: JS case bodies for partyWobble(it) in js/partyfx.js; anything not listed here just shakes briefly when used
SHAKE = "a < 700 ? { dx: Math.sin(a / 35) * 1.4 * (1 - a / 700), dy: 0, rot: Math.sin(a / 70) * 0.04 * (1 - a / 700) } : null"
MOVE = {
 'seesaw': "stage ? { dx: 0, dy: 0, rot: Math.sin(now / 520 + p) * 0.2 } : null",
 'merrygoround': "stage ? { dx: 0, dy: 0, rot: now / 450 } : null",
 'trampoline': "stage ? { dx: 0, dy: -Math.abs(Math.sin(now / 300 + p)) * 10, rot: 0 } : null",
 'springrider': "stage ? { dx: Math.sin(now / 200 + p) * 2.2, dy: 0, rot: Math.sin(now / 200 + p) * 0.14 } : null",
 'monkeybars': "stage ? { dx: Math.sin(now / 240) * 0.8, dy: 0, rot: 0 } : null",
 'basketballhoop': "stage === 2 && a < 900 ? { dx: Math.sin(a / 40) * 0.8 * (1 - a / 900), dy: 0, rot: 0 } : null",
}
# overlays drawn on top of the sprite by drawPartyFx(c, it); the origin is the sprite centre
OVER = {
 'swingset': """      if (stage === 1) for (const [i, x] of [[0, -24], [1, 24]]) {
        const th = Math.sin(now / 430 + i * 1.9 + p) * 0.75, sx = x + Math.sin(th) * 46, sy = -36 + Math.cos(th) * 46, k = Math.cos(th) * 8, m = Math.sin(th) * 8;
        c.save(); c.strokeStyle = '#9aa1ab'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 5, -36); c.lineTo(sx - k, sy + m); c.moveTo(x + 5, -36); c.lineTo(sx + k, sy - m); c.stroke();
        c.strokeStyle = '#2a2d33'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx - k, sy + m); c.lineTo(sx + k, sy - m); c.stroke(); c.restore();
      }
      break;
"""}

def put_motion(ids):
    p = os.path.join(ROOT, 'js/partyfx.js'); s = open(p, encoding='utf-8').read(); add = [i for i in ids if f"'{i}'" not in s.split('export function partyWobble')[0]]
    if add:
        j = s.index(']);', s.index('export const PARTY = new Set(['))
        s = s[:j] + ''.join(f", '{i}'" for i in add) + s[j:]
    for i in ids:
        if f"case '{i}':" not in s.split('export function drawPartyFx')[0]:
            s = s.replace("  switch (it.type) {\n", f"  switch (it.type) {{\n    case '{i}': return {MOVE.get(i, SHAKE)};\n", 1)
        if i in OVER and f"case '{i}':" not in s.split('export function drawPartyFx')[1]:
            k = s.index('export function drawPartyFx'); k = s.index("  switch (it.type) {\n", k) + len("  switch (it.type) {\n")
            s = s[:k] + f"    case '{i}':\n" + OVER[i] + s[k:]
    open(p, 'w', encoding='utf-8').write(s)

for fid in (sys.argv[1:] if __name__ == "__main__" else []):
    name, desc, verb, tw, th, stages, acts = P[fid]; dr = os.path.join(ROOT, 'furniture', fid)
    for cn, c in COLORS.items():
        for st in range(stages):
            write(os.path.join(dr, cn + (f'~{st}' if st else '') + '.svg'), svg(tw * 48, th * 48, globals()[fid](c, shade(c, -.45), st)))
    write(os.path.join(dr, 'info.txt'), f'name={name}\ndescription={desc}\nblock={tw * th}\nfunction={verb}\n')
    write(os.path.join(dr, 'function.js'), f'''{HDR}// {name}
const ACTS = {json.dumps(acts, ensure_ascii=False)};

export default api => {{
  const {{ h, choice }} = api.ui;
  const rows = ACTS.map(([label, stage, line, snd, emoji, ms]) => choice(label, "Do it", () => {{
    api.closeModal(); api.sound(snd);
    const t = api.state._t = Date.now();
    if (stage) api.state.stage = stage; else delete api.state.stage;
    api.say(line);
    api.badge(emoji || null, {{ temp: true, ms: 2500 }});
    if (ms) api.after(ms, () => {{ if (api.exists() && api.state._t === t) {{ delete api.state.stage; api.save(); }} }});
    api.save();
  }}));
  api.modal({{ title: "{name}", subtitle: "{desc}", body: h("div", {{ class: "bh-list" }}, rows) }});
}};
''')
if __name__ == "__main__" and len(sys.argv) > 1: put_motion(sys.argv[1:])
