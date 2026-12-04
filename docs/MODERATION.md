# Moderation and permissions

Blockhaven online play has **two separate layers of control**. Mixing them up is the most common confusion, so this page keeps them apart.

| Layer | Who | Where it applies | Where you use it |
|---|---|---|---|
| **The server** | Server Owner, Server Admin | Every world on one Cloudflare server | The server's web page and Cloudflare |
| **A world** | World Owner, World Admin, Moderator, Builder, Visitor | One single world | Inside the game |

Being **World Owner** of a world gives you no power over the server or over other worlds. Being a **Server Admin** does not make you a World Admin of anything. The words are chosen to be different on purpose.

---

## Quick glossary

| Name | What it is | Secret in Cloudflare |
|---|---|---|
| **Server Owner** | The person who owns the server. Holds the *server owner key*. | `OWNER_KEY` |
| **Server Admin** | Runs the server's web page. Holds the *server admin key*. | `ADMIN_KEY` |
| **World creation key** | Shared with people allowed to make new worlds. Gives no other power. | `CREATE_KEY` |
| **World Owner** | A player's role in one world. | none (a role, stored in the world) |
| **World Admin** | A player's role in one world. | none |
| **Moderator** | A player's role in one world. | none |
| **Builder / Visitor** | A player's role in one world. | none |
| **Recovery key** | A one-time key that gets a device World Owner or World Admin of one world back. | none (made on demand) |

---

## World roles (inside the game)

Roles are ranked. You can only act on players **below** your own role, and you can only give roles **below** your own.

| Role | Can do |
|---|---|
| **Visitor** | Look around, chat (unless muted). Cannot build. |
| **Builder** | Everything a Visitor can, plus build and move things. |
| **Moderator** | Everything a Builder can, plus **kick**, **ban** and **mute** players below them, and set roles of players below them up to Builder. |
| **World Admin** | Everything a Moderator can, plus **lift bans**, edit the **allow list**, **lock** the world, **freeze building**, change **settings**, make a **new invite link**, **save**, **export** and **reset** the world, and give roles up to Moderator. |
| **World Owner** | Everything a World Admin can, plus give the World Admin role, **transfer ownership** and **delete the world**. There is exactly one World Owner per world. |

New players start with the world's *default role* (Builder or Visitor, chosen when the world is created and changeable in settings).

### What the world controls do

- **Kick**: removes a player right now. They can come back.
- **Ban**: removes a player and refuses them until a World Admin lifts the ban.
- **Mute**: the player can stay and build but cannot chat.
- **Allow list**: when on, only players on the list (plus staff) can join. Players who try to join are noted so an admin can allow them.
- **Lock**: stops new players below Moderator from joining. Moderators, World Admins and the World Owner can still get in.
- **Freeze building**: only World Admins and the World Owner can build. Everyone else can only look around.
- **New invite link**: makes a fresh invite. Old links stop working for new players.
- **Export / Reset**: save a copy of the world, or replace it with an empty or uploaded one.

### Who can join

A player is refused if any of these is true: they are **banned**, the world is **locked**, the **allow list** is on and they are not on it, the world is **private** and they have no valid invite, or the world is **full**. Moderators and above skip the lock, allow list, invite and full checks.

Every moderation action is written to the world's log.

---

## Players and devices

The server knows a player by a key that is created on their device and never sent in the clear. This means:

- Roles, bans and mutes **stick to the device**, even if the player changes their name.
- A new device, or cleared browser data, is a **new player** with the default role.
- There is no account to log in to and no way to copy a device's identity to another device. Getting a role back on a new device is done with a **recovery key** (below).

---

## Server layer

### The three keys

All three are **secrets** set in Cloudflare (Workers & Pages, your server, Settings, Variables and Secrets, type **Secret**, Production). Secrets are hidden after saving and survive redeploys. Save them in a password manager, because you cannot read them back. If you lose one, set a new value.

```bash
cd server
npx wrangler secret put CREATE_KEY   # who may make worlds
npx wrangler secret put ADMIN_KEY    # who may use the Server Admin tools
npx wrangler secret put OWNER_KEY    # who may make recovery keys. Make it different from ADMIN_KEY
```

| Key | Needed for | If it is not set |
|---|---|---|
| `CREATE_KEY` | Creating a world (entered on the game's create screen as the *world creation key*) | **Nobody can create worlds.** Creation is always locked. |
| `ADMIN_KEY` | Unlocking the Server Admin area on the web page | The Server Admin area refuses everyone, with the same answer as a wrong key |
| `OWNER_KEY` | Making recovery keys (together with `ADMIN_KEY`) | Recovery keys are off |

Other server settings (`MAX_WORLDS`, `MAX_PER_PLAYER`, `SERVER_NAME`, `SERVER_ADMINS`, and so on) live in `server/wrangler.jsonc` as plain variables. `SERVER_ADMINS` only controls the names shown on the status page.

### Making a world

Anyone with the server's address and the **world creation key** can make a world. Each world gets its own players limit (2 to 50), name, privacy and default role. The server caps the total number of worlds (`MAX_WORLDS`) and worlds per player (`MAX_PER_PLAYER`). The per-player limit is a soft limit, because a player can always start a fresh device.

### The Server Admin area (web page)

Open the server's address in a browser. Under **Server Admin**, enter the server admin key and press **Validate**. Visitors only see the box and the button.

Once unlocked you can:

- see **every world**, including private ones, with their invite codes
- **delete** any world
- make **recovery keys** (this also needs the server owner key)

Press **Lock** when you are done. Only unlock this page on a device you trust.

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
2. Press **Recovery key** on the world.
3. Choose **World Admin** or **World Owner**, enter the **server owner key**, and press **Create recovery key**.
4. Copy the key straight away. It looks like `XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX`.

Choosing **World Owner** makes whoever uses the key the owner, and the previous World Owner becomes a World Admin.

### Using a recovery key

1. In the game, go to **Join a game**, then **Need help?**, then **Recovery key**.
2. Enter the server address and the key, and press **Use key**.
3. The device now has that role in that world. Using the key also lifts any ban on that player in that world.

### Why two keys are needed

A Server Admin can see and delete worlds, but cannot hand out ownership on their own. Making a recovery key needs the **server owner key** as well, so an admin cannot make themselves World Owner and demote the real owner. Only give the server owner key to the person who owns the server.

---

## Who can do what

| Action | Visitor | Builder | Moderator | World Admin | World Owner | Server Admin | Server Owner |
|---|---|---|---|---|---|---|---|
| Build | | yes | yes | yes | yes | | |
| Chat | yes | yes | yes | yes | yes | | |
| Kick, ban, mute | | | yes (below them) | yes | yes | | |
| Lift a ban, allow list, lock, freeze, settings, invite | | | | yes | yes | | |
| Export or reset the world | | | | yes | yes | | |
| Transfer ownership | | | | | yes | | |
| Delete the world (in the game) | | | | | yes | | |
| See every world and delete any world (web page) | | | | | | yes | yes |
| Make a recovery key (web page, needs both keys) | | | | | | with the owner key | yes |
| Make a new world | needs the world creation key | | | | | | |

Server roles are keys, not players, so they are independent of the world roles. A Server Admin or Server Owner has no role in a world unless they join it like any other player.

---

## Common questions

**I lost the device that made my world.** Ask the Server Owner for a recovery key for that world (World Owner), then use it in the game.

**I own several worlds and lost my device.** Each world needs its own recovery key. One key never covers more than one world.

**The key says it is wrong, used or expired.** Keys work once and last 24 hours. Ask for a new one. Check the server address too.

**I cannot create a world.** The server needs the world creation key (`CREATE_KEY`). If it says creation is turned off, the server owner has not set `CREATE_KEY` yet.

**A World Admin is misbehaving.** Only the World Owner can change that role. If the World Owner is gone, the Server Owner can make a World Owner recovery key, and the new owner can change the roles.

**Can a Server Admin read my world's chat or build in it?** No. The Server Admin area lists worlds and their invites and can delete worlds. It does not give any in-world role.

**Does a Server Admin need to be a player?** No. The Server Admin area works from the web page with no game involved.
