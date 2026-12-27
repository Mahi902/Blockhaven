# World API

Let a script, an AI assistant or any app read and change **one world** with an API key.

## Make a key

1. Open your server's admin panel and pick the world.
2. Open **Keys & danger**, hold to continue and enter the **server owner key**.
3. Under **API keys**, give the key a name, choose when it expires (1 day to 1 year, a date you pick, or never), the requests per minute (1 to 600) and tick **Read** and/or **Write** for each area.
4. Press **Create API key** and copy it. It is shown once; the server keeps only a hash of it.

Every request made with a key is listed under **Logs → API logs** in the admin panel (the last 1000 are kept per world, 200 shown). Request bodies and keys are not stored.

**Revoke** stops a key at once. A world can have 50 keys. Deleting the world deletes its keys. World zips never contain keys.

## Call it

Base address: `https://YOUR-SERVER/api/v1`. Send the key in a header: `Authorization: Bearer bhk_...` (or `X-API-Key: bhk_...`). Never put it in the address.

| Request | What it does |
| --- | --- |
| `GET /api/v1` | Lists areas, actions and parameters. No key needed. |
| `GET /api/v1/me` | The key's world, rights and expiry |
| `GET /api/v1/world` | Every area the key may read |
| `GET /api/v1/world/{area}` | One area |
| `POST /api/v1/world` | One change: `{"action": "...", ...}` |

```bash
KEY=bhk_your_key
curl -H "Authorization: Bearer $KEY" https://YOUR-SERVER/api/v1/world/info
curl -H "Authorization: Bearer $KEY" -d '{"action":"settings","name":"My new name"}' https://YOUR-SERVER/api/v1/world
```

**For an AI:** give it the server address and the key, and tell it to call `GET /api/v1` first.

## Areas and actions

A write action needs **write** on its area. `k` is a player's id, from `GET /api/v1/world/players`.

| Area | Actions (parameters) |
| --- | --- |
| `info` | `settings` (name, desc, public, max, defaultRole), `welcomemsg` (nwelcome, welcome), `spawn` (x, y), `spawnauto`, `spawnclear` |
| `access` | `lock` (on), `wl` (on), `invite`, `wladd` (k), `wlrem` (k), `bannames` (list) |
| `players` | `kick`, `ban` (k, why), `unban` (k), `unbanall`, `kickall`, `mute`, `pfreeze` (k, on), `pbound` (k, x1, y1, x2, y2 or clear), `tell` (k, text), `rename` (k, name), `forget` (k), `role` (k, role), `tp` (k, x, y or to:"spawn") |
| `chat` | `say` (text), `clearchat`, `addword`, `delword` (word), `banemote`, `allowemote` (id) |
| `logs` | Read only |
| `build` | `build` (below), `freeze` (on), `limits` (items, edges, rooms), `delitem` (id, kind), `deltype` (type), `bantype` (type, remove), `unbantype` (type), `banfloor` (type, remove), `allowfloor` (type), `save` |
| `environment` | `night` (on), `weather` (v: sunny, rain, autumn, lateautumn, spring, winter), `envlock` (on), `floorsound` (type, sound) |
| `customize` | `cfsave` (type, def, items, active), `cfdel` (type), `texmode` (type, on), `texset` (type, items), `texdel` (type, color), `texclear` (type) |
| `music` | `music` (data: base64 mp3, name), `musicdel`, `musicvol` (v: 0.1 to 0.4) |
| `images` | `icon_set` (img), `icon_delete`, `shot_add` (img), `shot_delete` (u). `img` is a `data:image/...;base64,` URL |
| `plugins` | `plugin_add` (name, code, version, desc, kind, opts), `plugin_edit` (id, then any of name, code, version, desc, kind, opts, on), `plugin_toggle` (id, on), `plugin_delete` (id). See [PLUGINS.md](PLUGINS.md) |
| `scriptlog` | `scriptlog_clear` |
| `danger` | Write only: `wipe`, `reset` (confirm:true), `import` (world, confirm:true), `resize` (w, h), `transfer` (k) |

## Scripts

`GET /api/v1/world/plugins` lists every script with its `id`, `kind` (`script` = Game, `call` = On call, `active` = Active, `plugin`), on/off state, `opts` and `code`. `GET /api/v1/world/scriptlog` gives the last 300 calls, newest first.

```json
{ "action": "plugin_edit", "id": "abc123", "opts": { "manual": true, "auto": "timer", "every": 60, "cooldown": 10 } }
```

`auto` is `""`, `join`, `playerjoin`, `chat` or `timer`. Changing what runs sends players out so they can allow it again. A key made before `scriptlog` existed does not have that right; make a new key.

## Building

Up to 1000 changes in one call. `GET /api/v1/world/build` gives what is there, the piece types (`catalog`) and `floorNames`.

```json
{
  "action": "build",
  "items":  [{ "type": "chair", "x": 3, "y": 3, "rot": 0, "color": "red" }],
  "walls":  [{ "type": "wall", "o": "h", "x": 1, "y": 1 }],
  "rooms":  [{ "name": "Den", "x": 0, "y": 0, "w": 4, "h": 4, "floor": "blue" }],
  "floors": { "5,5": "water", "6,5": null }
}
```

- No `id`: a new piece. The reply lists the new `ids`.
- With `id`: changes that piece, for example `{ "id": 1000, "x": 8 }`.
- With `id` and `"remove": true`: removes it.
- `o` is `h` or `v` (wall, door or window direction). `rot` is 0 to 3.
- A floor of `null` clears the tile.

Pieces that do not fit, are banned or go over a limit are listed in `refused`; the others are still made. Players in the world see changes live.

## Full world file

For a key with the **file** right. It is off unless you tick it; the "everything" buttons skip it.

| Request | Needs | What it does |
| --- | --- | --- |
| `GET /api/v1/world/file` | file read | The whole world: `{"files": {name: content}}` |
| `POST /api/v1/world/file` | file write | Replaces files: `{"confirm": true, "files": {name: content}}` |

The names are the same as inside the admin panel's world zip, sent as one JSON object instead of a zip.

| File | Content |
| --- | --- |
| `world.json` | Object: `items`, `edges` (walls, doors, windows), `rooms`, `floors` |
| `settings.json` | Object: the world's settings, size (`w`, `h`), owner and custom furniture |
| `members.json`, `bans.json`, `messages.json`, `plugins.json` | Lists |
| `chat.json`, `log.json`, `activity.json` | Lists |
| `wind.json` | Wind state |
| `textures/TYPE/COLOUR.svg` | SVG text |
| `music.mp3` | Base64 |
| `favicon.png` or `.webp`, `screenshots/01.png` ... | `data:image/...;base64,` URL |

- Send only the files you want to change. The rest stay as they are. Each file you send replaces that whole file.
- `null` deletes a texture, the music, the favicon or a screenshot.
- The world size comes from `settings.json`, not from `world.json`.
- Entries that fail the checks are left out; the reply counts them in `dropped`.
- A replace can change the owner and every role. Download a copy first so you can put it back.
- Very large worlds may be too big for one request. Use the admin panel's zip for those.

```bash
curl -H "Authorization: Bearer $KEY" https://YOUR-SERVER/api/v1/world/file > backup.json
curl -H "Authorization: Bearer $KEY" -d '{"confirm":true,"files":{"chat.json":[]}}' https://YOUR-SERVER/api/v1/world/file
```

**This download is sensitive:** it holds player key hashes, the invite code and people's contact messages.

## Errors

Errors look like `{"error": "code", "msg": "..."}`. A refused world action looks like `{"ok": false, "msg": "..."}`.

| Status | Meaning |
| --- | --- |
| 400 | Bad request or refused action |
| 401 | Key missing, wrong, revoked or expired |
| 403 | The key lacks that right |
| 404 | No such endpoint, area or world |
| 429 | Over the key's requests per minute |
| 503 | The server is switched off |

## Not possible with a key

Deleting the world, making recovery keys, making other API keys, replying to contact messages (the full world file can read and replace them) and server-wide settings.

## Keep it safe

A key with `file` access can read private data or overwrite everything. A key with `players` write can make someone World Admin, and `danger` write can erase the world or hand it to another player. `plugins` write adds code that runs (sandboxed) for every player. Give each app only what it needs, set an expiry, and revoke keys you no longer use.
