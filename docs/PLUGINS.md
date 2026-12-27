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

# On call and Active scripts

Pick the type when uploading. Both are plain JavaScript in their own frame with internet access and their own page. **Active** runs as soon as a player joins. **On call** runs when the player presses its button or types `/name`. Players must allow scripts to join, and everything is removed when they leave.

| Call | Does |
|---|---|
| `bh.frame({ x, y, w, h })` / `bh.frame()` | Show your page (percent of the screen) / hide it |
| `bh.key('w', true)` | Hold or release a game key |
| `bh.lock(true)` | Block the player's own controls |
| `bh.walk(x, y)`, `bh.teleport(x, y)`, `bh.zoom(z)` | Move the player or the camera |
| `bh.car(type, colour, angle)` / `bh.car()` | Put yourself in your own car (`gokart`, `familycar`, `vantor`, `sportbike`, `monstertruck`) / get out. Any number of players can drive at once |
| `bh.ride(playerId, type, colour)` | Show that player in a car on this device (no type removes it) |
| `bh.say(text)`, `bh.toast(text)` | Chat or show a message |
| `bh.css(text)` | Restyle the game (no `url()` or `@import`) |
| `bh.on('keydown', fn)` | Also `keyup`, `pointerdown`, `pointerup`, `state`, `call` |
| `bh.state()` | Sends a `state` event with positions and players |

`bh.call('Name', 'text')` calls another of these scripts and `bh.stop()` ends this one. Events also include `chat`, `playerjoin` and `playerleave`.

`bh.send(data, ids)` sends a message to the scripts of those players (or everyone), including yourself; receive it with `bh.on('msg', ({ from, data }) => ...)`. See `examples/light-speed` for a full game.

**Who calls it:** set this per script in the admin panel. Players can call it (button, and `/name` for On call), and/or the game calls it on join, when someone joins, on chat or every N seconds, with an optional cooldown (never more than once a second). **Call history** there lists the last 300 calls, starts, stops and errors, as reported by players' devices.

They cannot read the game's page or storage, so player keys stay safe.

## Moving scripts with a world

Zip exports, the full world file (`plugins.json`) and `.json` world files keep every script type (Game, On call, Active, plugin), its on/off state and its call options. A `.json` download includes scripts only when the server owner key is entered. Importing a `.json` file that has a `scripts` list replaces the world's scripts; a file without one leaves them alone. In-game backups hold the build only.
