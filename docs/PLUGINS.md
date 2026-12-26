# Server scripts and plugins

The server owner uploads these in the Server Admin panel: **Owner area > Scripts and plugins** (needs `OWNER_KEY`).

Cloudflare Workers cannot run uploaded code, so plugins run **in each player's browser** while they are in a world on your server. They are sandboxed: no access to the game page, the player's keys or storage, and no network. A plugin cannot change the world or the server's rules.

## A script

One `.js` file:

```js
bh.on('join', info => bh.toast('Welcome, ' + info.player + '!'));
bh.command('rules', () => bh.panel('Rules', '1. Be kind.\n2. Ask before editing a build.'));
bh.command('roll', () => bh.toast('You rolled ' + (1 + Math.floor(Math.random() * 6))));
```

## A plugin

A `.zip` holding `plugin.json` and the files it lists (joined in that order):

```json
{ "name": "Welcome kit", "version": "1.2", "description": "Rules and greetings", "files": ["main.js"] }
```

## What you can use

| Call | What it does |
|---|---|
| `bh.on('join', fn)` | You entered a world. `fn({ player, world, role })` |
| `bh.on('chat', fn)` | Someone else said something. `fn({ name, text, role })` |
| `bh.on('playerjoin', fn)`, `bh.on('playerleave', fn)` | `fn({ name })` |
| `bh.command('name', fn)` | Typing `/name words` in chat calls `fn('words')` instead of sending it |
| `bh.toast(text)` | A short message, labelled with the plugin's name |
| `bh.panel(title, text)` | A message box with a Close button (plain text) |

`setTimeout` and `setInterval` work. Each plugin may show 6 messages every 10 seconds. Limits: 20 plugins, 200 KB of code each. Changes apply the next time a player joins.

# World zips

**Owner area > Export worlds** (server owner) saves one world or all of them: `world.json` (the build), `settings.json`, `members.json`, `bans.json`, `chat.json`, `log.json`, `activity.json`, `messages.json`, `textures/`, `music.mp3`, `favicon` and `screenshots/`. A zip holds personal information: keep it private.

**Importing** is done by the **world owner**, inside that world: open the world panel, **World > Import a world**, and choose a zip or a `.blockhaven.json` backup. It replaces the build of that one world only (furniture, walls, rooms, floors). Players, roles, bans and settings stay as they are. A zip with several worlds must include the world you are in. Pieces that are banned or unknown in this world are left out.
