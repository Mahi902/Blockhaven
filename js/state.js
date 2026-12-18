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
// Blockhaven - shared runtime state (everything that is not saved in the world file)
import { DEFAULT_LOOK, TILE } from './config.js';

export const S = {
  started: false,
  settings: { clickMove: true },
  mode: 'play',               // 'play' | 'build'
  tool: 'select',             // select | place | floor | room | erase
  selected: null,             // { kind: 'item'|'edge'|'room', id }
  camera: { x: 0, y: 0, zoom: 0.9 },
  view: { w: 800, h: 600, dpr: 1 },
  night: false,
  weather: 'sunny',           // sunny | rain | autumn | lateautumn | spring | winter (js/weather.js)
  showCeilings: false,
  modalOpen: false,
  tick: 0,

  // player
  player: {
    name: 'Guest', x: 0, y: 0, dir: 'down', walk: 0, moving: false,
    seat: null,               // { id, lying, back:{x,y} } while sitting / lying down
    look: { ...DEFAULT_LOOK },
  },
  path: null,                 // [{x,y}] world px waypoints for click-to-move
  pendingInteract: null,      // { kind, id } to run on arrival
  bubbles: [],                // { text, ttl, name }
  keys: {},
  touchDir: { up: false, down: false, left: false, right: false },
  kartBtn: { boost: false, brake: false },   // the go-kart driver's on-screen Boost / Brake buttons (held)
  nearby: null,               // { kind, obj } interactable in reach
  actions: [],                // what can be done right now, bottom button first (js/actions.js)
  nearbyAll: [],              // every usable thing in reach, nearest first
  actionFocus: -1, actionHover: -1,
  partner: null,              // another player in reach for "Perform Emote Together" (multiplayer)

  // build tools
  place: { type: null, color: 'white', rot: 0 },
  floorChoice: 'brown',
  hoverWorld: null,           // {x,y} world px under pointer
  ghost: null,                // { type, x, y, rot, ok } cell coords
  linePreview: null,          // [{o,x,y,ok}] edges about to be placed
  rectPreview: null,          // {x,y,w,h,kind}
  dragItem: null,
  remote: [],                 // other players in a multiplayer session
  myId: null,                 // my id in the session ('host', or the id the host gave me)
  onSay: null,
  npcGuest: false,            // multiplayer: this device only shows the NPCs, another player runs them
  onCloudTick: null,          // online play: smooths other players' movement every frame (js/cloud.js)
};

export const worldToScreen = (wx, wy) => ({
  x: (wx - S.camera.x) * S.camera.zoom + S.view.w / 2,
  y: (wy - S.camera.y) * S.camera.zoom + S.view.h / 2,
});
export const screenToWorld = (sx, sy) => ({
  x: (sx - S.view.w / 2) / S.camera.zoom + S.camera.x,
  y: (sy - S.view.h / 2) / S.camera.zoom + S.camera.y,
});
export const cellOf = px => Math.floor(px / TILE);