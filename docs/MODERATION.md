# Moderation and permissions (online multiplayer)

> Setting up your own server first? See the step-by-step guide: [BSS-SETUP.md](BSS-SETUP.md).

Blockhaven online play has **two separate layers of control**. Mixing them up is the most common confusion, so this page keeps them apart and then describes every role, every power and every rule in detail.

| Layer | Who | Where it applies | Where you use it |
|---|---|---|---|
| **The server** | Server Owner, Server Admin | Every world on one Cloudflare server | The server's web page (the admin panel) and Cloudflare |
| **A world** | World Owner, World Admin, Moderator, Builder, Visitor | One single world | Inside the game (the world's player panel) |

Being **World Owner** of a world gives you no power over the server or over other worlds. Being a **Server Admin** does not make you a World Admin of anything. The words are chosen to be different on purpose.

**Contents**

1. [Quick glossary](#quick-glossary)
2. [World roles](#world-roles-inside-the-game)
3. [Detailed powers of each world role](#detailed-powers-of-each-world-role)
4. [The rank rule](#the-rank-rule)
5. [Moderation tools and what they do](#moderation-tools-and-what-they-do)
6. [Who can join](#who-can-join)
7. [Where staff find the tools in the game](#where-staff-find-the-tools-in-the-game)
8. [Players and devices](#players-and-devices)
9. [Server layer](#server-layer)
10. [The Server Admin panel](#the-server-admin-panel)
11. [Recovery keys](#recovery-keys)
12. [Furniture bans](#furniture-bans)
13. [Logs, chat history and records](#logs-chat-history-and-records)
14. [Limits and automatic protection](#limits-and-automatic-protection)
15. [Who can do what (master table)](#who-can-do-what)
16. [Common questions](#common-questions)

---


## Server Owner Area

The **Server overview** of the Server Admin panel has an **Owner area** under **Every world**. It opens like the owner area inside a world: hold the button for 3 seconds, then type the `OWNER_KEY` (the admin key is needed too). It is the only place for the server settings (`wrangler.jsonc` holds none): **server name**, **server description**, **created by**, **server admins** (names shown on the landing page, up to 8, they give no power), **announcements** on or off, **most worlds** (1 to 1000, never below the number of worlds that exist) and **most worlds per player** (1 to 100), plus the **mega switch**, which turns the whole server off or on. Off closes every world for everybody, blocks joining and world creation, and shows a switched-off notice on the landing page. Worlds are kept and the panel stays usable. A new server starts with built-in defaults ("My Blockhaven Server", no description, 25 worlds, 5 per player, announcements on, no creator, no admins) and **Use defaults** goes back to them. The mega switch only lives on the server and is never synced to GitHub.

**GitHub sync** (also in the Owner Area): with a fine-grained token (Contents read and write, one or two repos) the server commits saved settings to `server/bss-settings.jsonc` (made on the first save), picks up changes made to that file in the repo (every 2 hours or **Sync now**), and can back worlds up to a **private** repo. Public repos are refused for world backups. See [BSS-SETUP.md](BSS-SETUP.md).

**Scripts, plugins and world zips** also live in the Owner Area and need the owner key: see [PLUGINS.md](PLUGINS.md).

## Quick glossary

| Name | What it is | Secret in Cloudflare |
|---|---|---|
| **Server Owner** | The person who owns the server. Holds the *server owner key*. | `OWNER_KEY` |
| **Server Admin** | Runs the server's admin panel. Holds the *server admin key*. | `ADMIN_KEY` |
| **World creation key** | Shared with people allowed to make new worlds. Gives no other power. | `CREATE_KEY` |
| **World Owner** | A player's role in one world. Exactly one per world. | none (a role, stored in the world) |
| **World Admin** | A player's role in one world. | none |
| **Moderator** | A player's role in one world. | none |
| **Builder / Visitor** | A player's role in one world. | none |
| **Recovery key** | A one-time key that gets a device World Owner or World Admin of one world back. | none (made on demand) |

---

## World roles (inside the game)

Roles are ranked from lowest to highest:

| Rank | Role | In one line |
|---|---|---|
| 0 | **Visitor** | Looks around, chats and uses things. Cannot build. |
| 1 | **Builder** | A Visitor who can also build, and change the time of day and weather. |
| 2 | **Moderator** | A Builder who can also kick, ban and mute players below them. |
| 3 | **World Admin** | A Moderator who also runs the world: access, settings, backups, reset. |
| 4 | **World Owner** | A World Admin who can also give the world away or delete it. |

New players start with the world's *default role* (Builder or Visitor, chosen when the world is made and changeable in the world settings). Everybody above Builder has to be given their role by someone higher up.

---

## Detailed powers of each world role

Each role has **everything the role below it has**, plus the extras listed.

### Visitor (rank 0)

- Walk around, see the world and the other players.
- **Chat**, unless muted. Chat messages are limited to 140 characters and to a few messages per second.
- **Use things.** A Visitor can change the *state* of furniture that already exists (for example switch a lamp, open a door, sit on a sofa, play a TV). The server accepts a state change and nothing else.
- Use emotes, change their own name and look.
- **Cannot:** place, move, rotate, recolour or remove anything, paint floors, make rooms, or change the time of day or weather.
- Any build attempt is refused by the server and the player's screen is corrected back to the real world.

### Builder (rank 1)

- Everything a Visitor can do.
- **Build and edit freely:** place, move, rotate, recolour and remove furniture; place and remove walls, doors and windows; paint and clear floors (including water); create and edit rooms.
- **Change the time of day** (day or night) and the **weather** (sunny, rain, autumn, late autumn, spring, winter). This changes it for everybody in the world.
- Subject to the world's building limits (see [Limits](#limits-and-automatic-protection)) and to the world's **furniture bans** (see [Furniture bans](#furniture-bans)).
- **Cannot:** moderate anybody. Cannot build while building is **frozen**.

### Moderator (rank 2)

- Everything a Builder can do.
- **Kick** a player who is online (they can come back).
- **Ban** a player (online or not) so they cannot come back.
- **Mute** and **unmute** a player.
- **Set the role of players below them**, but only up to Builder. A Moderator can switch a player between Visitor and Builder and cannot make anyone a Moderator.
- See the **Members**, **Banned** and **Log** tabs of the world's panel.
- **Skip the join checks:** a Moderator can enter a world that is **locked**, **full**, **private without an invite**, or has the **allow list** on.
- **Cannot:** lift a ban, change the allow list, lock the world, freeze building, change settings, make a new invite link, save, export, reset, or touch anybody of the same or a higher role.

### World Admin (rank 3)

- Everything a Moderator can do.
- **Lift bans** (unban).
- **Allow list:** turn it on or off, and add or remove players on it.
- **Lock** and unlock the world.
- **Freeze** and unfreeze building.
- **Change settings:** name (up to 40 characters), description (up to 140), public or private, most players at once (2 to 50), and the default role for new players.
- **Make a new invite link.** Old links stop working for new players.
- **Save now**, **download a backup** (export) and **reset** the world (empty it, with a confirmation).
- **Set roles** of players below them, up to Moderator.
- See the **Settings** and **World** tabs, and the invite link.
- **Cannot:** give the World Admin role, transfer ownership or delete the world. Cannot act on another World Admin or on the World Owner.

### World Owner (rank 4)

- Everything a World Admin can do.
- **Give the World Admin role** (the only role that can).
- **Transfer ownership** to another player. The previous owner becomes a World Admin.
- **Delete the world** for good, with a confirmation. Everyone online is told the world was deleted by its owner and is disconnected.
- There is **exactly one World Owner per world.** The owner cannot be kicked, banned, muted or demoted by anybody inside the game. Only a recovery key or the Server Owner's tools can change who the owner is.

---

## The rank rule

Two rules apply to every moderation action inside the game:

1. **You can only act on players strictly below your own rank.** A Moderator cannot kick, ban, mute or re-role another Moderator, a World Admin or the Owner. A World Admin cannot act on another World Admin. You cannot act on yourself.
2. **You can only give roles strictly below your own rank.**

| If you are | You can set a player's role to | You can kick / ban / mute |
|---|---|---|
| Moderator | Visitor, Builder | Visitors, Builders |
| World Admin | Visitor, Builder, Moderator | Visitors, Builders, Moderators |
| World Owner | Visitor, Builder, Moderator, World Admin | Everybody else |

If either rule is broken the server answers *"You can only do that to players below your own role"* or *"You can only give roles below your own"* and nothing changes. Players with a rank under Moderator who try any moderation action get *"You are not allowed to do that"*.

---

## Moderation tools and what they do

Every tool below is checked by the server, not by the game screen, so a modified game cannot get around it.

### Kick
Removes a player who is online **right now**. They see the reason if one was given. They **can rejoin** straight away (if the world's access rules allow it). Needs: Moderator or above, target below you, target online.

### Ban
Removes the player (if online) and **refuses them every time they try to join** until the ban is lifted. A ban can have a short reason (up to 80 characters). The ban records who made it and when. It sticks to the player's **device**, not to their name (see [Players and devices](#players-and-devices)). Banning works on players who are offline too, as long as they are in the world's member list. Needs: Moderator or above, target below you. **Lifting a ban needs World Admin or above.**

### Mute and unmute
A muted player can stay, walk and build but **cannot chat**. They see *"You are muted in this world"* when they try. The mute is stored, so it **survives rejoining**. Other players see a muted marker next to the name. Needs: Moderator or above, target below you.

### Roles
Moves a player between Visitor, Builder, Moderator and World Admin, within the rank rule. The change is instant for players who are online and is stored for those who are not.

### Allow list (World Admin or above)
When it is **on**, only players on the list (and staff, Moderator and above) can join. This applies to **everyone below Moderator, including existing Builders and Visitors**, so turning it on locks out players who are not listed yet. Players who are already inside when you turn it on are not thrown out. New players who try to join while it is on are noted as **waiting** (shown as *asked to join* in the Members tab) so an admin can allow them. A player allowed from the waiting list joins as a **Visitor** until someone promotes them.

### Lock (World Admin or above)
Stops new players **below Moderator** from joining. Players already inside stay. Moderators, World Admins and the World Owner can still get in. Players who try to join see *"This server is locked right now. Try again later."*

### Freeze building (World Admin or above)
While frozen, **only World Admins and the World Owner can build.** Everybody else, Moderators and Builders included, is treated like a Visitor: they can look around, chat and use things, but every build attempt is refused and put back. Unfreezing opens building again.

### New invite link (World Admin or above)
Makes a fresh invite. **Old links stop working for new players.** Players who have already joined the world before can still come back without the new link. In a **public** world no invite is needed at all.

### Settings (World Admin or above)
Name, description, public or private, most players at once (2 to 50) and the default role for new players. Changing public or private changes whether the world appears in the server's list.

### Save, export, reset
- **Save now** writes the world to storage immediately (it is saved automatically every few seconds anyway).
- **Export / Download a backup** gives a `.blockhaven.json` copy of the world.
- **Reset** replaces the world with an empty one for everybody online. It needs a confirmation. Download a backup first.

### Transfer and delete (World Owner)
- **Transfer ownership** makes another player the World Owner and turns the old owner into a World Admin.
- **Delete the world** removes it and everything in it, permanently.

---

## Who can join

A player is refused if any of these is true. The checks run in this order:

1. The player's game is a different version of the online protocol (they are asked to refresh).
2. Their player key is not valid.
3. They are **banned.** (This applies to everybody, staff included.)
4. For players **below Moderator** only, any of:
   - the world is **locked**;
   - the **allow list** is on and they are not on it;
   - the world is **private** and they have no valid invite and have not been a member before;
   - the world is **full**.

**Moderators and above skip step 4 completely.**

Other things that happen on joining:

- A new player gets the world's **default role**. A returning player gets the role they had.
- If the same player joins from a second tab or place, the **older connection is closed** ("You joined this world from somewhere else").
- A player who goes quiet for about 50 seconds is disconnected automatically.

---

## Where staff find the tools in the game

Open the world's player panel inside the game. The tabs you see depend on your role:

| Tab | Who sees it | What it holds |
|---|---|---|
| **Players** | Everybody | Who is online. Moderators and above get **Mute / Unmute**, **Kick** and **Ban** buttons next to players below them. Ban asks to be confirmed. |
| **Members** | Moderator and above | Everybody who has ever joined, with a role dropdown (only roles below yours). World Admin and above also get **Allow / Unlist**. The World Owner also gets **Make owner**. |
| **Banned** | Moderator and above | The ban list with reason and who banned them. World Admin and above get an **Unban** button. |
| **Settings** | World Admin and above | Name, description, max players, public, default role, lock, freeze, allow list, new invite link. |
| **World** | World Admin and above | Save now, download a backup, reset. The World Owner also sees **Delete**. |
| **Log** | Moderator and above | The recent moderation log. |
| **Invite** | Everybody | How to share the world. The invite link itself is only included for World Admin and above. |

Moderation buttons in the game are for quick use, so the Ban button there does not ask for a reason. A reason can be written in the Server Admin panel.

---

## Players and devices

The server knows a player by a key that is created on their device. Only a hash of it is kept. This means:

- Roles, bans and mutes **stick to the device**, even if the player changes their name.
- A new device, or cleared browser data, is a **new player** with the default role and no ban.
- There is no account to log in to and no way to copy a device's identity to another device. Getting a role back on a new device is done with a **recovery key** (below).
- Names are up to 16 characters and are cleaned of hidden and control characters.

Because of this, a ban stops a *device*, not a person. A determined player with a fresh device can come back, so use **lock**, the **allow list** and **private** worlds for stronger protection.

---

## Server layer

### The three keys

All three are **secrets** set in Cloudflare (Workers & Pages, your server, Settings, Variables and Secrets, type **Secret**, Production). Secrets are hidden after saving and survive redeploys. Save them in a password manager, because you cannot read them back. If you lose one, set a new value.

```bash
cd server
npx wrangler secret put CREATE_KEY   # who may make worlds
npx wrangler secret put ADMIN_KEY    # who may use the Server Admin panel
npx wrangler secret put OWNER_KEY    # the serious actions. Make it different from ADMIN_KEY
```

| Key | Needed for | If it is not set |
|---|---|---|
| `CREATE_KEY` | Creating a world (entered on the game's create screen as the *world creation key*) | **Nobody can create worlds.** Creation is always locked. |
| `ADMIN_KEY` | Unlocking the Server Admin panel | The panel refuses everyone, with the same answer as a wrong key |
| `OWNER_KEY` | The serious actions (see below), together with `ADMIN_KEY` | The serious actions and recovery keys are off |

The other server settings (most worlds, most worlds per player, server name, description, created by, server admins, announcements) are set only in the Owner Area, not in `wrangler.jsonc`. The server admins list only controls the names shown on the status page.

### Making a world

Anyone with the server's address and the **world creation key** can make a world. Each world gets its own players limit (2 to 50), name, privacy and default role. A world can start from an uploaded world file (up to about 3 MB). The server caps the total number of worlds (default 25) and worlds per player (default 5); the server owner changes both in the Owner Area. The per-player limit is a soft limit, because a player can always start a fresh device. The person who makes a world becomes its **World Owner**.

---

## The Server Admin panel

Open the server's address in a browser. Under **Server Admin**, enter the server admin key and press **Validate**. Visitors only see the box and the button. Once validated, the whole page turns into an admin panel. Press **Lock** when you are done and only unlock it on a device you trust.

The first screen lists **every world**, private ones too: name, ID, owner, players online out of the maximum, access (public or private, locked, allow list) and when it was last active. Click a world to manage it. Each world has these tabs:

| Tab | What it does |
|---|---|
| **Players** | Every known player with online status, tile position and the emote they are doing. Role dropdown, **Mute / Unmute**, **Kick**, **Tell** (a private server message), **Ban**, **Rename**, **Allow / Unallow**, **Forget**. The ban list with **Unban** and **Lift every ban**. |
| **Chat & emotes** | The last 150 chat messages and 100 emotes (including together emotes), what each player is doing right now, and **Clear chat history**. |
| **Logs** | The world's moderation log, and joins and leaves. |
| **World** | World settings, Lock, Freeze, Allow list (with the waiting list), New invite, **Kick everyone**, Time and weather, Save now, Download world file, Clear chat history, and the owner-key actions. |
| **Furniture** | Ban and allow furniture types, remove every piece of a type, remove single placed pieces, and see counts against the limits. |
| **Live map** | A read-only map of the world with rooms, furniture and where players are right now. |
| **Keys & danger** | The invite code, the server owner key box, **Recovery key** and **Delete this world**. |

The server can also send a **message to one world or to every world** at once. It shows up in the world's chat and as a notice to everyone online, labelled *Server*.

### What a Server Admin can do with the admin key alone

- See every world, its players, chat, emotes, logs and furniture.
- Kick, ban, mute, rename, tell and forget players. Lift bans. Allow and unallow players.
- Set a player's role to **Visitor, Builder, Moderator or World Admin**. The Server Admin acts **without the rank rule**, so they can act on a World Admin too.
- Lock, freeze, change settings, turn the allow list on or off, make a new invite, kick everyone, clear chat, lift every ban.
- Change the time of day and weather, save the world and download a copy.
- Ban, allow and remove furniture types, and remove placed pieces.

### What needs the server owner key as well

These are the serious actions. The panel asks for the **server owner key** next to the admin key, and the server refuses them without it:

- **Delete a world**
- **Reset a world** to empty
- **Import**: replace a world with an uploaded file
- **Remove all furniture** in a world
- **Make a player the World Owner** (transfer)
- **Make a recovery key**

If `OWNER_KEY` is not set on the server, these actions are off for everybody. The panel only keeps the owner key while it is open.

### What a Server Admin cannot do

- **Cannot change the World Owner** with the normal tools. The owner's role is protected. Use a recovery key or the owner-key transfer.
- **Cannot place or edit buildings**, or act as a player inside the world, unless they join the game like anyone else. The Server Admin area works from the web page with no game involved.
- **Cannot create worlds** without the world creation key.

All Server Admin actions are written into the world's log under the name **Server admin**. The log does not say which person did it, so share the admin key carefully.

---

## Recovery keys

A recovery key gets a **device** back into the **World Owner** or **World Admin** role of **one world**, for example after losing the device that created it.

Properties:

- **One world.** A key is made for a single world. If you own several worlds, each one needs its own key.
- **One role.** The person making it picks World Owner or World Admin.
- **One use.** The key stops working the moment it is used.
- **24 hours.** An unused key stops working 24 hours after it was made.
- **Not stored.** The server keeps only a hash of the key. It is shown once, when it is made.

### Making a recovery key

1. Open the server's web page and unlock **Server Admin** with the server admin key.
2. Open the world, go to **Keys & danger**, and enter the **server owner key**.
3. Choose **World Admin** or **World Owner** and press **Create recovery key**.
4. Copy the key straight away. It looks like `XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX`.

### Using a recovery key

1. In the game, go to **Join a game**, then **Need help?**, then **Recovery key**.
2. Enter the server address and the key, and press **Use key**.
3. The device now has that role in that world.

What happens when a key is used:

- Choosing **World Owner** makes whoever uses the key the owner, and the **previous World Owner becomes a World Admin**.
- Using the key also **lifts any ban** on that device in that world.
- The use is written to the world's log as *Recovery key*.
- If something goes wrong on the server while using it, the key is **not** used up and can be tried again.

### Why two keys are needed

A Server Admin can see and manage worlds, but cannot hand out ownership on their own. Making a recovery key needs the **server owner key** as well, so an admin cannot make themselves World Owner and demote the real owner. Only give the server owner key to the person who owns the server.

---

## Furniture bans

A world can **ban furniture types.** This is a Server Admin tool (Furniture tab).

- A banned type **cannot be placed** by anybody in that world.
- Pieces that are **already built stay**, unless you use **Ban + remove placed**, which removes every placed piece of that type at the same time.
- **Allow** lifts the ban again.
- **Remove all** deletes every placed piece of a type without banning it. A single placed piece can be removed too.
- When a Server Admin resets or imports a world, banned pieces are left out of the result.

---

## Logs, chat history and records

| Record | What it holds | How much is kept |
|---|---|---|
| **Moderation log** | Who did what to whom, with the reason: kick, ban, unban, mute, unmute, role changes, allow and unallow, lock, freeze, settings, new invite, reset, transfer, recovery key, server messages, furniture bans and removals | The last 40 entries (staff in the game see the latest 30) |
| **Chat history** | Chat messages with sender, role and time, plus server messages | The last 150 messages |
| **Emote history** | Which emote each player did and with whom | The last 100 |
| **Joins and leaves** | When players came and went | The last 100, only since the world last woke up |
| **Ban list** | Name, reason, who banned them and when | Up to 200 shown |
| **Member list** | Name, role, last seen, muted, on the allow list, waiting | Up to 500 shown to the Server Admin and 300 to world staff |

Every moderation action is written to the log. Older entries drop off the end when the log is full, so copy anything you need to keep.

---

## Limits and automatic protection

The server checks every change, so these cannot be skipped from the game.

**Building limits per world**

| Limit | Value |
|---|---|
| Furniture pieces | 3000 |
| Walls, doors and windows | 5000 |
| Rooms | 120 |
| Extra state on one piece | 4096 bytes |
| Players at once | 2 to 50 |
| Uploaded world file | about 3 MB |

**Rate limits.** Chat is limited to a short burst and then about one message every couple of seconds ("Slow down a little"). Moderation actions, profile changes, building changes and movement updates all have their own limits. A player who goes over is refused for a moment, and refused building changes are corrected on their screen.

**Text cleaning.** Names, chat, reasons and messages have control characters and hidden characters removed. Reasons are cut at 80 characters, chat at 140, names at 16.

---

## Who can do what

| Action | Visitor | Builder | Moderator | World Admin | World Owner | Server Admin | Server Owner |
|---|---|---|---|---|---|---|---|
| Look around, chat, emotes | yes | yes | yes | yes | yes | | |
| Use things (change furniture state) | yes | yes | yes | yes | yes | | |
| Build, move, remove, paint floors, make rooms | | yes | yes | yes | yes | | |
| Build while building is frozen | | | | yes | yes | | |
| Change time of day and weather | | yes | yes | yes | yes | yes | yes |
| Kick, ban, mute | | | yes (below them) | yes (below them) | yes (below them) | yes | yes |
| Set roles | | | up to Builder | up to Moderator | up to World Admin | up to World Admin | up to World Admin |
| Join a locked, full, private or allow-listed world | | | yes | yes | yes | | |
| Lift a ban | | | | yes | yes | yes | yes |
| Allow list on/off and edit the list | | | | yes | yes | yes | yes |
| Lock, freeze, settings, new invite | | | | yes | yes | yes | yes |
| Save, export, reset the world | | | | yes | yes | save and export | all |
| Transfer ownership | | | | | yes | with the owner key | yes |
| Delete the world | | | | | yes (in the game) | with the owner key | yes |
| Read chat and logs of a world, outside the game | | | | | | yes | yes |
| Ban furniture, remove placed furniture | | | | | | yes | yes |
| See every world, including private ones | | | | | | yes | yes |
| Remove all furniture, import a world file | | | | | | with the owner key | yes |
| Make a recovery key (needs both keys) | | | | | | with the owner key | yes |
| Make a new world | needs the world creation key | | | | | | |

Server roles are keys, not players, so they are independent of the world roles. A Server Admin or Server Owner has no role in a world unless they join it like any other player.

---

## Common questions

**I lost the device that made my world.** Ask the Server Owner for a recovery key for that world (World Owner), then use it in the game.

**I own several worlds and lost my device.** Each world needs its own recovery key. One key never covers more than one world.

**The key says it is wrong, used or expired.** Keys work once and last 24 hours. Ask for a new one. Check the server address too.

**I cannot create a world.** The server needs the world creation key (`CREATE_KEY`). If it says creation is turned off, the server owner has not set `CREATE_KEY` yet.

**A World Admin is misbehaving.** Only the World Owner can change that role. If the World Owner is gone, the Server Owner can make a World Owner recovery key, and the new owner can change the roles. A Server Admin can also lower the role from the admin panel.

**A Moderator keeps banning people unfairly.** Check the world's **Log** to see who did what. A World Admin or above can lift the bans and lower the Moderator's role.

**A banned player came back with a different name.** Bans follow the device, not the name. If they came back on a new device or with cleared browser data they look like a new player. Turn on the **allow list** or make the world **private** and change the invite.

**I turned the allow list on and my friends cannot get in.** The allow list applies to every Builder and Visitor, including old members. Add them in the Members tab (World Admin or above) or in the Server Admin panel.

**I locked the world but people are still inside.** Lock only stops *new* players. Use **Kick** on individual players, or **Kick everyone** in the Server Admin panel.

**Why can a Builder change the weather?** By design, Builders can change the time of day and weather. If that is a problem, make new players **Visitors** by default and promote the people you trust.

**Can a Server Admin read my world's chat?** Yes. The Server Admin panel shows each world's chat, emotes, players and logs. It does not let them build in the world or play as a player. Only give the admin key to people you trust.

**Can a Server Admin build in my world?** No. They can remove furniture and ban furniture types, but not place or edit it.

**Does a Server Admin need to be a player?** No. The Server Admin panel works from the web page with no game involved.

**Does Rename in the admin panel last?** Only until the player changes their name or joins again. A player's own name is set from their device each time they join.

**What does Forget do?** It removes a player from the member list (and kicks them if they are online). They come back as a brand new player with the default role. It does **not** lift a ban.

---

For servers hosted using BSS: This server and every world on it run BSS (Blockhaven Server Software). The BSS server code, the Blockhaven name and the Blockhaven game are created and owned by Mahi902, and all rights are reserved. Whoever hosts this server runs it on their own Cloudflare account and is solely responsible for it: its security, its uptime and availability, its data and backups, its players, its moderation and everything that happens on it. Self-hosted servers and worlds are provided as is, with no warranty of any kind, and Blockhaven and Mahi902 do not operate, control, monitor or take responsibility for them, for any content or behaviour on them, or for any loss, downtime or damage that comes from using or hosting one. Join and host at your own risk.
