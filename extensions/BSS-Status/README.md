# BSS Status (browser extension)

One Manifest V3 build for Chrome, Edge (Bing), Yandex, Opera, Brave and Firefox.

- **Public tab:** type a server host (e.g. `my-server.workers.dev`) → shows name, info and public worlds from `/api/status`.
- **Saved servers:** recent servers appear as chips for one-tap switching.
- **Refresh / Auto:** manual refresh, plus optional 15 s auto-refresh on the Public tab, with last-updated time and ping.
- **Copy:** copy the server address, or click a world to copy its ID.
- **Admin tab:** enter the server's `ADMIN_KEY` → loads the admin report via `/api/admin`. Keys are stored per server and only if *Remember key* is ticked; the key is never sent over plain http. Notifications can be filtered by kind.

## Install
- **Download the folder:** Go to `https://download-directory.github.io` and enter the link `https://github.com/Mahi902/Blockhaven/tree/main/extensions/BSS-Status`.
- **Chrome / Edge / Yandex / Opera / Brave:** `chrome://extensions` → Developer mode → *Load unpacked* → pick the `extensions/BSS-Status` folder.
- **Firefox:** `about:debugging#/runtime/this-firefox` → *Load Temporary Add-on* → pick `manifest.json`.
