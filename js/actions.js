// BLOCKHAVEN: THE VANILLA BLOCKHAVEN GAME AT ITS CORE, AND EVERYTHING IN IT,
// INCLUDING ITS GAMEPLAY, WORLDS, BUILDING, FURNITURE, CHARACTERS, EMOTES,
// MUSIC, ARTWORK, CODE AND THE SERVER SOFTWARE THAT HOSTS ITS ONLINE WORLDS,
// BELONGS TO MOHTADI AZAD MAHI (GITHUB: MAHI902, HTTPS://GITHUB.COM/MAHI902).
// COPYRIGHT (C) 2026 MOHTADI AZAD MAHI. ALL RIGHTS RESERVED. PERMISSION IS
// GRANTED ONLY FOR PERSONAL, NON-COMMERCIAL, UNPUBLISHED, EDUCATIONAL USE
// UNDER THE BLOCKHAVEN PERSONAL USE LICENSE (SEE THE FILE NAMED LICENSE).
// PUBLISHING, SHARING, HOSTING FOR OTHERS, OR ANY COMMERCIAL USE IS NOT
// ALLOWED WITHOUT WRITTEN PERMISSION FROM THE OWNER. THIS NOTICE AND THE
// ORIGINAL LICENSE MUST STAY IN EVERY FILE YOU COPY OR CHANGE, AND MUST NEVER
// BE REMOVED, HIDDEN OR ALTERED. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT
// WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, AND THE OWNER IS NOT LIABLE FOR
// ANY CLAIM, DAMAGES OR OTHER LIABILITY ARISING FROM IT OR ITS USE.
// Blockhaven - the action buttons (bottom left). Everything usable right now gets a button and they stack:
// one action -> key E; several -> E x1 (bottom), E x2 (above it), E x3 ... Press E that many times in a row to pick one.
// An emote-together request adds "Accept ..." and "Decline ..." buttons to the same stack. On a phone just tap the button.
import { S } from './state.js';
import { interactWith } from './api.js';
import { leaveSeatNow, interactablesNear, boardKart, kartTaken, honk } from './player.js';
import { kindOf, kartStatus, carToggle, carFlags, kartSpec } from './npcx.js';
import * as W from './world.js';
import { pendingRequest, respond } from './together.js';

const CAP = 8;          // most buttons at once
const PRESS_MS = 320;   // pause after the last E press before the action runs
const $ = id => document.getElementById(id);
let sig = '', presses = 0, pressTimer = 0;

const seatText = seat => (seat.run ? 'Stop running' : seat.swim ? 'Climb out' : seat.sway ? 'Get out' : 'Stand up');
const keyLabel = (i, n) => (n === 1 ? 'E' : 'E\u00d7' + (i + 1));

/** Every frame: work out what can be done right now and show a button for each. */
export function updateActions() {
  const A = [];
  S.nearbyAll = [];
  if (S.mode === 'play' && S.started && !S.modalOpen) {
    const P = S.player, req = pendingRequest(), room = CAP - (req ? 2 : 0);
    if (P.seat) {
      A.push({ label: seatText(P.seat), run: () => leaveSeatNow() });
      const ride = P.seat.kart ? W.byId('item', P.seat.id) : null, cf = ride ? carFlags(ride) : null;
      if (cf && cf.bus) { if (P.seat.slot === 0) A.push({ label: cf.dr ? 'Close the doors' : 'Open the doors', run: () => carToggle(ride, 'door', 0) }); }
      else if (cf && cf.car && !cf.bike) A.push({ label: (cf.dr >> P.seat.slot & 1) ? (cf.sc ? 'Lower my door' : 'Close my door') : (cf.sc ? 'Lift my door' : 'Open my door'), run: () => carToggle(ride, 'door', P.seat.slot) });
      if (cf && cf.car && !cf.bus && !cf.bike && P.seat.slot > 0) A.push({ label: cf.lt ? 'Headlights off' : 'Headlights on', key: 'L', run: () => carToggle(ride, 'lights') });   // everybody can open the door beside them
      const it = P.seat.kart && P.seat.slot === 0 ? ride : null;   // driver: Beep / Boost / Brake sit in the same stack (held, not tapped)
      if (it) {
        const st = kartStatus(it), wait = Math.ceil(st.hcd);
        if (cf.car) A.push({ label: cf.lt ? 'Headlights off' : 'Headlights on', key: 'L', cls: 'bh-gold', run: () => carToggle(it, 'lights') }, { label: cf.hz ? 'Hazards off' : 'Hazards on', run: () => carToggle(it, 'hazard') }, ...(cf.bus || cf.bike ? [] : [{ label: cf.sc ? (cf.tr ? 'Close engine cover' : 'Lift engine cover') : cf.tr ? 'Close trunk' : 'Open trunk', run: () => carToggle(it, 'trunk') }]));
        A.push({ label: wait > 0 ? 'Beep ' + wait + 's' : 'Beep', key: 'H', cls: 'bh-blue', off: wait > 0, run: () => honk() },
               { label: 'Boost', key: 'Shift', cls: 'bh-dgreen', hold: 'boost', off: st.exh, run: () => {} },
               { label: cf && cf.sc ? 'Handbrake' : 'Brake', key: 'X', cls: 'bh-red', hold: 'brake', run: () => {} });
      }
    } else {
      S.nearbyAll = interactablesNear(46);
      for (const e of S.nearbyAll.slice(0, room)) {
        if (e.obj && kindOf(e.obj) === 'kart') {   // a kart lists every seat, so you can pick one
          const taken = kartTaken(e.obj);
          if (carFlags(e.obj).bike) { ['Ride (front)', 'Passenger seat'].forEach((label, slot) => A.push({ label, off: taken.has(slot), target: e, run: () => boardKart(e.obj, slot) })); continue; }
          if (carFlags(e.obj).bus) { A.push({ label: 'Drive the bus', off: taken.has(0), target: e, run: () => boardKart(e.obj, 0) }, { label: 'Take a seat', off: taken.size >= kartSpec(e.obj).seats.length, target: e, run: () => boardKart(e.obj, -2) }); continue; }
          if (carFlags(e.obj).car) A.push({ label: carFlags(e.obj).sc ? (carFlags(e.obj).tr ? 'Close engine cover' : 'Lift engine cover') : carFlags(e.obj).tr ? 'Close trunk' : 'Open trunk', target: e, run: () => carToggle(e.obj, 'trunk') });
          (carFlags(e.obj).sc ? ['Drive (left seat)', 'Passenger seat'] : carFlags(e.obj).car ? ['Drive (front left)', 'Front right seat', 'Middle left seat', 'Middle right seat', 'Back left seat', 'Back right seat'] : ['Drive']).forEach((label, slot) => A.push({ label, off: taken.has(slot), target: e, run: () => boardKart(e.obj, slot) }));
        } else A.push({ label: e.def.tip, target: e, run: () => interactWith(e.kind, e.obj) });
      }
      if (S.partner && A.length < room) A.push({ label: 'Perform Emote Together', run: () => { if (S.onTogether && S.partner) S.onTogether(S.partner); } });
    }
    if (req) A.push({ label: 'Accept ' + req.label, off: req.why, run: () => respond(true) }, { label: 'Decline ' + req.label, run: () => respond(false) });   // an emote request: the same buttons and keys as everything else
  }
  S.nearby = S.nearbyAll[0] || null;
  S.actions = A;
  if (!A.length) cancelPresses();
  paint(A);
}

function paint(A) {
  const list = $('actionList'); if (!list) return;
  const nE = A.filter(a => !a.key).length, s = A.map(a => a.label + (a.off ? '!' : '')).join('|');
  if (s !== sig) {
    sig = s; list.replaceChildren();
    A.forEach((a, i) => {
      const b = document.createElement('button');
      b.className = 'bh-btn ' + (a.cls || 'bh-gold') + (a.off ? ' off' : ''); b.type = 'button'; if (a.off) b.setAttribute('aria-disabled', 'true');
      const k = document.createElement('kbd'); k.textContent = a.key || keyLabel(i, nE);
      const t = document.createElement('span'); t.textContent = a.label;
      b.append(k, t);
      if (a.hold) {
        const set = v => { S.kartBtn[a.hold] = v; b.classList.toggle('on', v); };
        b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => set(false)));
      } else b.addEventListener('click', () => runAction(i));
      b.addEventListener('pointerenter', () => { S.actionHover = i; });
      b.addEventListener('pointerleave', () => { if (S.actionHover === i) S.actionHover = -1; });
      list.append(b);
    });
    if (S.actionHover >= A.length) S.actionHover = -1;
  }
  [...list.children].forEach((b, i) => b.classList.toggle('armed', nE > 1 && presses === i + 1 && !A[i].key));
  S.actionFocus = S.actionHover >= 0 ? S.actionHover : (nE > 1 && presses ? presses - 1 : -1);
}

export function runAction(i) {
  if (S.modalOpen || !S.started || S.mode !== 'play') return;
  const a = S.actions && S.actions[i];
  if (a) a.run();
}

function cancelPresses() { presses = 0; clearTimeout(pressTimer); pressTimer = 0; }

/** The E key. One action runs at once; with several, the number of presses in a row picks which. */
export function pressAction() {
  if (S.modalOpen || !S.started || S.mode !== 'play') return;
  const n = (S.actions || []).filter(a => !a.hold && !a.key).length;
  if (!n) return;
  if (n === 1) { runAction(0); return; }
  presses++;
  clearTimeout(pressTimer);
  const fire = () => { const i = Math.min(presses, n) - 1; cancelPresses(); runAction(i); };
  if (presses >= n) fire(); else pressTimer = setTimeout(fire, PRESS_MS);
}
