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
// Blockhaven - the go-kart driver's buttons: Beep (10 second cool-down), Boost (up to +20%, the tank runs dry) and Brake (down to 60% speed).
// Keys: H beeps, Shift boosts, X brakes. Only the driver (front left seat) sees these.
import { S } from './state.js';
import * as W from './world.js';
import { honk } from './player.js';
import { kartStatus } from './npcx.js';

const $ = id => document.getElementById(id);
let wired = false, shown = false;

export function initKartHud() {}   // the Beep / Boost / Brake buttons now live in the action stack (js/actions.js)

/** Every frame: show the buttons while driving a kart, and keep the boost tank and horn timer up to date. */
export function updateKartHud() {
  const hud = $('kartHud'); if (!hud) return;
  const q = S.player.seat, it = S.mode === 'play' && q && q.kart && q.slot === 0 ? W.byId('item', q.id) : null;
  if (!!it !== shown) { shown = !!it; hud.classList.toggle('hidden', !shown); }
  if (!it) return;
  const st = kartStatus(it);
  $('kartTank').style.width = Math.round(st.en * 100) + '%';
  hud.classList.toggle('dry', st.exh);
}
