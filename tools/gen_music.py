#!/usr/bin/env python3
"""Generates the Music set: python3 tools/gen_music.py <id>..."""
import os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_assets import COLORS, shade, rect, circ, svg, write, ROOT

def path(d, f, s=None, w=1.5):
    return f'<path d="{d}" fill="{f}"' + (f' stroke="{s}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"' if s else '') + '/>'
def ell(x, y, rx, ry, f, s=None, w=1.5):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{f}"' + (f' stroke="{s}" stroke-width="{w}"' if s else '') + '/>'
def ln(d, s, w=1): return path(d, 'none', s, w)
SH = ell(24, 44, 15, 2.4, '#00000026')

def guitar(c, d, on):
    b = rect(22, 4, 4, 22, '#8a5a32', 1, '#4d3019') + rect(20, 2, 8, 6, d, 2) + circ(24, 33, 11, c, d, 1.8) + circ(24, 24, 7.5, c, d, 1.8) + rect(19, 24, 10, 7, c) + circ(24, 30, 3.6, '#2a1c12') + rect(20, 37, 8, 2.5, '#4d3019')
    return b + ''.join(ln(f'M{x} 6 L{x + (2 if on and i % 2 else 0)} 23 L{x} 38', '#eee', .6) for i, x in enumerate((22.8, 24, 25.2)))
def drums(c, d, on):
    b = ''.join(ln(f'M{x} {y} L{x} 43', '#8b8f96', 1.5) + ell(x, y - (1 if on else 0), 8, 2.4, '#f2c94c', '#9a7a1c') for x, y in ((9, 15), (39, 13)))
    b += circ(24, 31, 12, c, d, 2) + circ(24, 31, 8, '#f4f1ea', d, 1)
    b += ''.join(rect(x, 17, 11, 7, c, 2, d) + ell(x + 5.5, 17, 5.5, 2, '#f4f1ea', d) for x in (12, 25))
    return b + (ln('M13 6 L20 16 M35 6 L28 16', '#b98650', 2) if on else ln('M15 8 L23 14 M33 8 L25 14', '#b98650', 2))
def xylophone(c, d, on):
    b = ln('M5 17 L43 23 M5 37 L43 31', '#8a5a32', 3)
    for i, col in enumerate(('#e03c3c', '#f28a2e', '#f6d43c', '#2fa953', '#31b6c9', '#3166e0', '#8a4fd0')):
        b += rect(7 + i * 5, 13 + i + (1.5 if on and i % 2 else 0), 4, 28 - i * 2, col, 1.5, '#33333366', 1)
    return b + rect(4, 40, 40, 3, c, 1.5, d) + ln('M30 4 L20 18', '#b98650', 1.5) + circ(20, 18, 3, c, d)
def harp(c, d, on):
    b = path('M11 42 L11 6 C20 2 24 14 39 8 L40 13 L22 42Z', 'none', d, 5.5) + path('M11 42 L11 6 C20 2 24 14 39 8 L40 13 L22 42Z', 'none', c, 3)
    for i, x in enumerate((16, 20, 24, 28, 32)):
        y = 33 - i * 5.3
        b += ln(f'M{x} {9 + i * .8} Q{x + (1.8 if on and i % 2 == 0 else 0)} {(y + 9) / 2} {x} {y}', '#d9d2c0', .9)
    return b + rect(8, 41, 18, 3.5, d, 1.5)
def violin(c, d, on):
    b = rect(22.5, 4, 3, 16, '#2a1c12', 1) + circ(24, 4, 2.4, d) + ell(24, 22, 8, 7, c, d) + ell(24, 34, 10.5, 9, c, d) + rect(19, 24, 10, 6, c)
    b += ln('M20 26 Q17 30 20 34 M28 26 Q31 30 28 34', '#2a1c12', 1) + ln('M23 8 L23 39 M25 8 L25 39', '#eee', .5) + rect(21, 37, 6, 3, '#2a1c12', 1)
    return b + (ln('M6 34 L42 24', '#b98650', 2) if on else ln('M38 10 L40 42', '#b98650', 2))
def trumpet(c, d, on):
    b = rect(20, 34, 8, 9, '#8b8f96', 1) + ln('M14 36 L34 36', '#8b8f96', 3)
    b += ln('M6 23 L32 23 M14 23 C10 23 10 31 16 31 L28 31 C33 31 33 25 30 23', '#c9971f', 3.5) + path('M30 21 L43 14 L43 32 L30 25Z', '#f2c94c', '#9a7a1c')
    b += ''.join(rect(x, 15 + (3 if on and i == 1 else 0), 3, 8, '#f2c94c', 1, '#9a7a1c', 1) for i, x in enumerate((15, 20, 25)))
    return b + rect(3, 20, 4, 6, c, 1, d)
def microphone(c, d, on):
    b = ell(24, 42, 11, 3, '#4a4f58', '#23262c') + ln('M24 41 L24 18', '#8b8f96', 2.5) + rect(19, 16, 10, 7, c, 2, d) + circ(24, 11, 8, '#c9cdd3', '#4a4f58', 1.8)
    b += ln('M17 9 L31 9 M17 13 L31 13 M21 4 L21 18 M27 4 L27 18', '#7b808a', .8)
    return b + (ln('M11 6 Q8 11 11 16 M37 6 Q40 11 37 16', c, 2) if on else '')
def jukebox(c, d, on):
    b = path('M9 43 L9 18 C9 -1 39 -1 39 18 L39 43Z', c, d, 2) + path('M13 22 L13 18 C13 4 35 4 35 18 L35 22Z', '#fff3c4' if on else '#3a3f4a', d)
    b += circ(24, 16, 6, '#1d1f24') + circ(24, 16, 2, '#f6d43c' if on else '#8b8f96') + rect(13, 25, 22, 6, '#f4f1ea', 1, d, 1)
    b += ''.join(rect(14 + i * 4.3, 26.5, 3, 3, ('#e03c3c', '#2fa953', '#3166e0', '#f28a2e', '#d63fc0')[(i + on) % 5], 1) for i in range(5))
    return b + rect(14, 33, 20, 8, '#4a4f58', 2) + ln('M17 34 L17 40 M21 34 L21 40 M25 34 L25 40 M29 34 L29 40', '#9aa1ab')

INFO = {'guitar': ('Guitar', 'Strum chords or play a tune.', 'Play it'), 'drums': ('Drum Kit', 'Kick, snare and a little solo.', 'Drum'),
 'xylophone': ('Xylophone', 'Rainbow bars that really chime.', 'Play it'), 'harp': ('Harp', 'Soft strings and sweeping glissandos.', 'Pluck it'),
 'violin': ('Violin', 'A little string recital.', 'Play it'), 'trumpet': ('Trumpet', 'Loud, proud and brassy.', 'Blow it'),
 'microphone': ('Microphone', 'Step up and sing.', 'Sing'), 'jukebox': ('Jukebox', 'Pick a record and the lights dance.', 'Pick a song')}

# [label, step ms, midi notes (tuple = chord, None = rest), line said]
TW = [60,60,67,67,69,69,67,None,65,65,64,64,62,62,60]
ODE = [64,64,65,67,67,65,64,62,60,60,62,64,64,62,62]
JOY = [67,None,67,69,67,72,71,None,67,None,67,69,67,74,72]
C, F, G, Am = (48,55,60,64), (53,57,60,65), (43,55,59,62), (45,57,60,64)
SONGS = {
 'guitar': [['Campfire chords',480,[C,G,Am,F,C,G,F,C],'Sing along!'],['Twinkle',300,TW,'Little star...'],['One big strum',100,[48,52,55,60,64,67],'Braaang!']],
 'drums': [['Rock beat',220,[36,(84,),38,84,36,36,38,84]*2,'Boom, tss, bap!'],['Drum solo',110,[36,50,48,45,38,38,36,50,48,45,38,84,36,36,38,(36,84)],'Ba-dum tss!'],['One hit',100,[38],'Bap.']],
 'xylophone': [['Scale',150,[72,74,76,77,79,81,83,84],'Do re mi!'],['Ode to Joy',270,[n + 12 for n in ODE],'Ding ding ding.'],['Twinkle',280,[n + 12 if n else n for n in TW],'Sparkly.']],
 'harp': [['Glissando',70,[48,52,55,60,64,67,72,76,79,84,88],'So dreamy...'],['Lullaby',420,[(48,64),64,67,None,(43,64),64,67,None,(48,64),67,72,71,(53,69),69,67],'*yawn*'],['Ripple',130,[60,67,72,76,72,67]*3,'Like water.']],
 'violin': [['Ode to Joy',360,ODE,'Bravo!'],['Sad song',560,[69,68,67,66,65,None,64],'Tiny violin, big feelings.'],['Fiddle jig',150,[74,78,81,78,74,78,81,86,83,79,76,79,81,78,74],'Yee-haw!']],
 'trumpet': [['Fanfare',170,[67,67,67,72,None,67,72,76],'Make way!'],['Birthday tune',300,JOY,'Happy birthday!'],['Wake-up call',170,[55,60,64,60,67,None,55,60,64,60,67],'Everybody up!']],
 'microphone': [['Sing a ballad',460,ODE,'La la laaa...'],['Sing something silly',180,[60,72,59,71,62,74,60],'Doo-be-doo-wop!'],['Hold a high note',120,[72,74,76,79,84,(84,88)],'Laaaaaa!']],
 'jukebox': [['Diner swing',240,[(48,64),67,(52,69),67,(53,72),69,(55,67),64]*3,'Now this is a tune.'],['Slow dance',520,[(48,72),76,(45,72),76,(41,69),72,(43,71),74],'May I have this dance?'],['Dance party',160,[(36,72),84,(36,72),79,(41,77),84,(43,79),83]*4,'Dance break!']],
}
HDR = ''.join(l for l in open(os.path.join(ROOT, 'furniture/tv/function.js')) .readlines()[:14] if l.startswith('//'))
import json
for fid in (sys.argv[1:] if __name__ == "__main__" else []):
    name, desc, fn = INFO[fid]; dr = os.path.join(ROOT, 'furniture', fid)
    for cn, c in (COLORS.items() if isinstance(COLORS, dict) else COLORS):
        for st in (0, 1):
            write(os.path.join(dr, cn + ('~1' if st else '') + '.svg'), svg(48, 48, SH + globals()[fid](c, shade(c, -.45), st)))
    write(os.path.join(dr, 'info.txt'), f'name={name}\ndescription={desc}\nblock=1\nfunction={fn}\n')
    drum = fid == 'drums'
    play = 'api.note(m, m >= 80 ? 0.07 : 0.22, m >= 80 ? 0.4 : 1.4)' if drum else f'api.note(m, {dict(violin=1.1, trumpet=.5, harp=2, microphone=.9, xylophone=.7).get(fid, 1.4)}, 1)'
    write(os.path.join(dr, 'function.js'), f'''{HDR}// {name}: plays real notes, animates while playing.
const SONGS = {json.dumps(SONGS[fid])};

function perform(api, [, ms, notes, line]) {{
  api.closeModal();
  if (!api.soundOn) return api.say("I can't hear it - sound is off.");
  const run = (api.state._run || 0) + 1;
  api.state._run = run; api.say(line);
  const step = i => {{
    if (!api.exists() || api.state._run !== run) return;
    if (i >= notes.length) {{ delete api.state.stage; delete api.state._t; api.badge(null); api.glow(null); api.save(); return; }}
    [].concat(notes[i] ?? []).forEach(m => {play});
    api.state.stage = i % 2 ? 0 : 1; api.state._t = Date.now();
    api.badge(i % 2 ? "\\u{{1F3B5}}" : "\\u{{1F3B6}}", {{ temp: true }});
    {"api.glow(api.palette ? ['#ff4fa3', '#4fd2ff', '#ffe04f', '#7dff6b'][i % 4] : '#ffe04f', 3, { temp: true });" if fid == 'jukebox' else ""}
    api.save(); api.after(ms, () => step(i + 1));
  }};
  step(0);
}}

export default api => {{
  const {{ h, choice }} = api.ui;
  const rows = SONGS.map(s => choice(s[0], "Play", () => perform(api, s)));
  rows.push(choice("Stop", "Quiet please", () => {{ api.state._run = (api.state._run || 0) + 1; delete api.state.stage; delete api.state._t; api.badge(null); api.glow(null); api.closeModal(); api.save(); }}));
  api.modal({{ title: "{name}", subtitle: "{desc}", body: h("div", {{ class: "bh-list" }}, rows) }});
}};
''')
    # wobble while playing
    p = os.path.join(ROOT, 'js/partyfx.js'); s = open(p).read()
    if f"'{fid}'" not in s:
        s = s.replace("'floatduck']);", f"'floatduck', '{fid}']);", 1) if "'floatduck']);" in s else re.sub(r"(export const PARTY = new Set\(\[[^\]]*)\]", rf"\1, '{fid}']", s, 1)
        s = s.replace("  switch (it.type) {\n", f"  switch (it.type) {{\n    case '{fid}': return a < 900 ? {{ dx: Math.sin(a / 45) * 1.2, dy: -Math.abs(Math.sin(now / 110)) * 1.5, rot: Math.sin(now / 130) * 0.05 }} : null;\n", 1)
        open(p, 'w').write(s)
