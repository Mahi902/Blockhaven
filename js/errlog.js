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
// Blockhaven - on-screen error report: shows the newest error in a small red box (tap to copy and close)
let box = null, last = '', count = 0;

function short(s) { return String(s || '').replace(/https?:\/\/[^/]+\/[^/]*\//g, '').replace(/\?v=[\d.]+/g, ''); }

export function report(where, e, file, line) {
  try {
    const msg = (e && e.message) || String(e || 'unknown');
    const stack = (e && e.stack ? String(e.stack).split('\n').slice(1, 4).map(s => short(s.trim())).join(' | ') : '') || short((file || '') + ':' + (line || ''));
    const text = 'v' + (window.__bhVersion || '?') + ' [' + where + '] ' + msg + (stack ? ' @ ' + stack : '');
    if (text === last) { count++; if (box) box.firstChild.nodeValue = text + (count > 1 ? '  (x' + count + ')' : ''); return; }
    last = text; count = 1;
    console.error('Blockhaven error', text);
    if (!document.body) return;
    if (!box) {
      box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:70px;z-index:100001;background:#7f1d1d;color:#fff;font:12px/1.35 monospace;padding:8px 10px;border-radius:8px;border:2px solid #fecaca;word-break:break-word;max-height:30vh;overflow:auto';
      box.appendChild(document.createTextNode(''));
      box.addEventListener('click', () => { try { navigator.clipboard.writeText(last); } catch (x) { /* no clipboard */ } box.remove(); box = null; });
      document.body.appendChild(box);
    }
    box.firstChild.nodeValue = text + '  (tap to copy and close)';
  } catch (x) { /* never let the reporter itself fail */ }
}

window.addEventListener('error', ev => report('error', ev.error || ev.message, ev.filename, ev.lineno));
window.addEventListener('unhandledrejection', ev => report('promise', ev.reason));
