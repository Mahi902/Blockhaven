# Blockhaven Server Viewer (browser extension)

One Manifest V3 build for Chrome, Edge (Bing), Yandex, Opera, Brave and Firefox.

- **Public tab:** type a server host (e.g. `my-server.workers.dev`) → shows name, info and public worlds from `/api/status`.
- **Admin tab:** enter the server's `ADMIN_KEY` → loads the admin report via `/api/admin`.

## Install
- **Chrome / Edge / Yandex / Opera / Brave:** `chrome://extensions` → Developer mode → *Load unpacked* → pick this `extensions` folder.
- **Firefox:** `about:debugging#/runtime/this-firefox` → *Load Temporary Add-on* → pick `manifest.json`.
