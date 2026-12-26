# World scripts and plugins

Each world has its own scripts. The server owner uploads them in the Server Admin panel: open the world, then **Keys & danger > Scripts and plugins** (needs `OWNER_KEY`). They run only in that world.

Cloudflare Workers cannot run uploaded code, so plugins run **in each player's browser** while they are in that world. They are sandboxed: no access to the game page, the player's keys or storage, and no network. A plugin cannot change the world or the server's rules.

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

`setTimeout` and `setInterval` work. Each plugin may show 6 messages every 10 seconds. Limits: 20 plugins per world, 200 KB of code each. Changes apply the next time a player joins.

# World zips

**Owner area > Export worlds** saves one world or all of them: `world.json` (the build), `settings.json`, `members.json`, `bans.json`, `chat.json`, `log.json`, `activity.json`, `messages.json`, `plugins.json` (that world's scripts), `textures/`, `music.mp3`, `favicon` and `screenshots/`. A zip holds personal information: keep it private.

**Importing** is done per world: open the world, then **Keys & danger > Import into this world** (server owner key needed). It replaces everything in that one world, including its World Owner. A zip with several worlds must include the one you opened. To bring back a deleted world, make a new one and import into it.

Not included: server-wide settings, server reviews, secrets and unused recovery keys.
