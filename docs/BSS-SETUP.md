# BSS setup: host your own Blockhaven server

**BSS** is the Blockhaven Server Software. It keeps your worlds online 24/7 so friends can join any time, even when your own device is off. It runs on **Cloudflare**, which has a free plan. You do not need a credit card, a spare PC or any programming skill.

This guide is written for everybody. Pick the path that matches you, follow the steps in order, and do not skip the checks.

**Contents**

1. [Read this first](#1-read-this-first)
2. [How it works in 30 seconds](#2-how-it-works-in-30-seconds)
3. [What you need](#3-what-you-need)
4. [Pick your path](#4-pick-your-path)
5. [Step 0 (everyone): make your free Cloudflare account](#5-step-0-everyone-make-your-free-cloudflare-account)
6. [Path A: no terminal, any device (phone, tablet, PC)](#6-path-a-no-terminal-any-device-phone-tablet-pc)
7. [Path B: terminal on a PC, download the repo](#7-path-b-terminal-on-a-pc-download-the-repo)
8. [Path C: terminal on a PC, fork the repo](#8-path-c-terminal-on-a-pc-fork-the-repo)
9. [Path D: no PC, a terminal in your browser (Codespaces)](#9-path-d-no-pc-a-terminal-in-your-browser-codespaces)
10. [Path E: Android with Termux (advanced)](#10-path-e-android-with-termux-advanced)
11. [Set your three keys](#11-set-your-three-keys)
12. [Check that your server works](#12-check-that-your-server-works)
13. [Make your first world and invite friends](#13-make-your-first-world-and-invite-friends)
14. [Open the Server Admin panel](#14-open-the-server-admin-panel)
15. [Change your server's name and limits](#15-change-your-servers-name-and-limits)
16. [Update your server later](#16-update-your-server-later)
17. [Fixing problems](#17-fixing-problems)
18. [Words explained](#18-words-explained)
19. [Questions](#19-questions)

---

## 1. Read this first

Blockhaven and BSS belong to **Mohtadi Azad Mahi** (GitHub: [mahi902](https://github.com/mahi902)) and use the **Blockhaven Personal Use License**. In plain words (the full text is in [`LICENSING.md`](../LICENSING.md) and `LICENSE`):

- Running BSS for **yourself**, for study and for non-commercial use is allowed.
- **Running a server that other people can join**, publishing it or hosting it for others needs **written permission from the owner**. Ask on [github.com/mahi902](https://github.com/mahi902) before you invite people.
- Never remove the owner's name, the license or the notice from any file.

Keep those rules in mind for the rest of this guide.

---

## 2. How it works in 30 seconds

- You put the **server folder** of the Blockhaven repo on **Cloudflare Workers**. Cloudflare runs it for you.
- You get a web address like `blockhaven-server.your-name.workers.dev`. That is **your server address**.
- Opening that address in a browser shows a **status page**. It also hides the **Server Admin panel** (see [section 14](#14-open-the-server-admin-panel)).
- Players type your server address in the game under **Always-online world**. Each world on the server keeps running even when nobody is in it.
- Three secret passwords (**keys**) control who may create worlds and who may manage the server. You choose them.

---

## 3. What you need

| You need | Notes |
|---|---|
| A device with a browser | Phone, tablet or PC all work for Path A |
| An email address | For the free Cloudflare account |
| A free **GitHub** account | Only for Paths A, C and D. Free at [github.com/signup](https://github.com/signup) |
| About 15 to 30 minutes | The first time only |
| A password manager or a notes app you trust | To save your three keys. You cannot read them back later |

You do **not** need a credit card, a domain name or your own computer left on.

---

## 4. Pick your path

| Your situation | Use |
|---|---|
| "I do not want to type commands. I have a phone or a PC." | **Path A** |
| "I have a PC and I am happy to copy and paste a few commands. I just want to download the files." | **Path B** |
| "I have a PC and a terminal, and I want my own copy on GitHub so it updates easily." | **Path C** |
| "I have no PC, only a phone or tablet, but I want a terminal." | **Path D** (or Path E on Android) |
| "I know Termux and use an Android phone." | **Path E** |

If you are not sure, choose **Path A**. It works on every device.

All paths start with **Step 0** and end with the same last steps: [set your keys](#11-set-your-three-keys), [check the server](#12-check-that-your-server-works), [make a world](#13-make-your-first-world-and-invite-friends).

---

## 5. Step 0 (everyone): make your free Cloudflare account

1. Open [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up).
2. Type your email and a password, then tap **Sign up**.
3. Open the email Cloudflare sent you and tap the link to **verify** your email.
4. Cloudflare may ask what you want to do or offer a plan. Choose the **Free** plan. Skip anything that asks you to add a website or a domain. You do not need one.
5. You should now see the Cloudflare dashboard.
6. Find **Workers & Pages** in the left menu (on a phone, tap the menu button first). If Cloudflare asks you to pick a **workers.dev subdomain**, choose a short name you like. This becomes part of your server address. Letters, numbers and dashes only.

Cloudflare sometimes renames menu items. If a button here looks a little different on your screen, look for the one with a similar name.

**Check:** you can see the dashboard and **Workers & Pages** in the menu.

---

## 6. Path A: no terminal, any device (phone, tablet, PC)

You will make a copy ("fork") of the Blockhaven repo on your own GitHub account, then tell Cloudflare to run the `server` folder from that copy.

### A1. Make your GitHub copy (fork)

1. Open [github.com/Mahi902/Blockhaven](https://github.com/Mahi902/Blockhaven) and sign in to GitHub.
2. Tap **Fork** (top right; on a phone you may need to scroll or request the desktop site).
3. Leave the name as it is and tap **Create fork**.
4. You now have `github.com/YOUR-NAME/Blockhaven`.

### A2. Connect Cloudflare to your fork

1. In the Cloudflare dashboard, open **Workers & Pages**.
2. Tap **Create** (or **Create application**).
3. Choose the option to **import a repository** or **connect to Git** (it may be named *Import a repository*, *Connect to Git* or *Workers Builds*).
4. Tap **GitHub** and let Cloudflare connect. GitHub asks for permission. Allow access to **only your Blockhaven fork**.
5. Pick your **Blockhaven** repository.

### A3. Fill in the build settings

Cloudflare shows a form. Fill it in like this:

| Setting | Value |
|---|---|
| Project / Worker name | `blockhaven-server` (any name you like, lowercase, dashes ok) |
| Production branch | `main` |
| **Root directory** (also called *Path*) | `server` |
| Build command | `npm install` (or leave blank) |
| Deploy command | `npx wrangler deploy` |

The **Root directory must be `server`**. This is the most common mistake. If it is blank, the deploy will fail.

6. Tap **Save and Deploy** (or **Deploy**).
7. Wait. The first deploy takes a minute or two. Cloudflare shows a log. At the end it should say it succeeded and show your address, something like `https://blockhaven-server.YOUR-SUBDOMAIN.workers.dev`.

If the page asks you to approve **Durable Objects** or a **migration**, accept it. BSS needs them, and they are included in the free plan.

**Check:** open the address Cloudflare gave you. You should see the Blockhaven server status page.

Now go to [section 11](#11-set-your-three-keys) to set your keys.

---

## 7. Path B: terminal on a PC, download the repo

Use this if you want to type a few commands and do not need your own GitHub copy.

### B1. Install the two tools

1. **Node.js** (the engine that runs the tools): go to [nodejs.org](https://nodejs.org), download the **LTS** version and install it with the default options.
2. Open a **terminal**:
   - **Windows:** press the Windows key, type `PowerShell`, press Enter.
   - **Mac:** press Cmd + Space, type `Terminal`, press Enter.
   - **Linux:** open your Terminal app.
3. Check Node works. Type this and press Enter:

```bash
node --version
```

You should see a number like `v22.x.x`. If you see "not found", close the terminal, open it again and retry. If it still fails, reinstall Node.

### B2. Download the repo

1. Open [github.com/Mahi902/Blockhaven](https://github.com/Mahi902/Blockhaven).
2. Tap the green **Code** button, then **Download ZIP**.
3. Find the downloaded ZIP and **extract** it:
   - **Windows:** right-click, **Extract All**.
   - **Mac:** double-click it.
4. You get a folder named `Blockhaven-main`. Remember where it is (for example your Downloads folder).

### B3. Go into the server folder

In the terminal, go into the folder. Replace the path with where yours is:

```bash
cd Downloads/Blockhaven-main/server
```

(On Windows, `cd Downloads\Blockhaven-main\server` also works.) Tip: type `cd ` then drag the `server` folder into the terminal window and press Enter.

### B4. Install and deploy

```bash
npm install
npx wrangler login
```

`wrangler login` opens your browser. Log in to Cloudflare and tap **Allow**. Return to the terminal, then:

```bash
npx wrangler deploy
```

At the end it prints a line with your address, like `https://blockhaven-server.YOUR-SUBDOMAIN.workers.dev`. **Copy it.**

If it asks you to register a workers.dev subdomain, type a name you like.

Go to [section 11](#11-set-your-three-keys).

---

## 8. Path C: terminal on a PC, fork the repo

This gives you your own GitHub copy that is easy to update. Do Path B's step **B1** (Node.js and a terminal) first. Also install **Git** from [git-scm.com](https://git-scm.com/downloads).

1. Fork the repo on GitHub (see [A1](#a1-make-your-github-copy-fork)).
2. In your terminal, download your fork. Replace `YOUR-NAME`:

```bash
git clone https://github.com/YOUR-NAME/Blockhaven.git
cd Blockhaven/server
```

3. Install, log in and deploy:

```bash
npm install
npx wrangler login
npx wrangler deploy
```

4. Copy the address it prints.

Later, to update, see [section 16](#16-update-your-server-later).

Go to [section 11](#11-set-your-three-keys).

---

## 9. Path D: no PC, a terminal in your browser (Codespaces)

GitHub can give you a free terminal that runs in a browser tab, so a phone or tablet is enough. (GitHub has a monthly free allowance for this. Check it on GitHub if you are unsure.)

1. Fork the repo (see [A1](#a1-make-your-github-copy-fork)).
2. On your fork's page, tap **Code**, then the **Codespaces** tab, then **Create codespace on main**.
3. Wait for the editor to load. Open its **Terminal** (menu, Terminal, New Terminal).
4. Go to the server folder and install:

```bash
cd server
npm install
```

5. A browser login does not work well inside Codespaces, so use an **API token** instead:
   1. In a new tab open the Cloudflare dashboard, then **My Profile**, **API Tokens**, **Create Token**.
   2. Pick the template **Edit Cloudflare Workers** and create the token.
   3. Copy the token (you only see it once).
6. Back in the terminal, give the token to the tools for this session. Replace `PASTE-TOKEN-HERE`:

```bash
export CLOUDFLARE_API_TOKEN=PASTE-TOKEN-HERE
npx wrangler deploy
```

7. Copy the address it prints.

Do **not** share the token or put it in any file.

Go to [section 11](#11-set-your-three-keys). In Codespaces the `export` line must be run again in each new terminal.

---

## 10. Path E: Android with Termux (advanced)

This path is for people who already use Termux. It is **not fully tested**. If anything fails, use Path A instead.

1. Install **Termux** from [F-Droid](https://f-droid.org) (the Play Store version is outdated).
2. In Termux:

```bash
pkg update
pkg install nodejs git
git clone https://github.com/Mahi902/Blockhaven.git
cd Blockhaven/server
npm install
npx wrangler login
npx wrangler deploy
```

3. If `wrangler login` cannot open a browser, use the API token method from [Path D](#9-path-d-no-pc-a-terminal-in-your-browser-codespaces) (step 5 and 6).

---

## 11. Set your three keys

Your server uses three secret passwords, called **keys**. Choose them now and **save them in a password manager or a notes app only you can open**. You cannot read them back from Cloudflare later. If you lose one, you just set a new one.

| Key | Name in Cloudflare | What it lets someone do | If you skip it |
|---|---|---|---|
| **World creation key** | `CREATE_KEY` | Create new worlds on your server. Share it only with people you want to allow. | **Nobody can create worlds.** Set this one for sure. |
| **Server admin key** | `ADMIN_KEY` | Use the Server Admin panel (see every world, delete worlds). | The panel stays locked for everyone. |
| **Server owner key** | `OWNER_KEY` | The serious actions, plus recovery keys. Needs `ADMIN_KEY` too. Keep it **different** from the other two. | Serious actions and recovery keys stay off. |

Make each key long and hard to guess (for example three or four random words joined together, or 16 or more mixed characters). Do not use the same key twice.

### Way 1: in the Cloudflare dashboard (works on every device, no terminal)

1. Open the Cloudflare dashboard, then **Workers & Pages**.
2. Tap your server (`blockhaven-server`).
3. Open **Settings**, then **Variables and Secrets**.
4. Tap **Add**.
5. Set **Type** to **Secret**. Type the name exactly as in the table, for example `CREATE_KEY`, and paste your key as the value.
6. Tap **Deploy** or **Save**.
7. Repeat for `ADMIN_KEY` and `OWNER_KEY`.

Names must be **exactly** `CREATE_KEY`, `ADMIN_KEY` and `OWNER_KEY` in capital letters.

### Way 2: in the terminal

From the `server` folder, run each line. It asks you to type or paste the value (nothing shows on screen while you paste; that is normal). Press Enter.

```bash
npx wrangler secret put CREATE_KEY
npx wrangler secret put ADMIN_KEY
npx wrangler secret put OWNER_KEY
```

**Check:** the three names are listed under **Variables and Secrets** (their values are hidden).

---

## 12. Check that your server works

1. Open your server address in a browser, for example `https://blockhaven-server.YOUR-SUBDOMAIN.workers.dev`.
2. You should see a page with your server's name, a status light and the text **Operational** once it has measured the connection.
3. Write your server address down **without** `https://`. In the game you type it like this:

```text
blockhaven-server.YOUR-SUBDOMAIN.workers.dev
```

If the page does not open, see [Fixing problems](#17-fixing-problems).

---

## 13. Make your first world and invite friends

1. Open Blockhaven (the installed app or the website).
2. Open **Multiplayer**, then **Always-online world** (the screen for making a world on a server).
3. Paste your **server address** in the **Server** box.
4. Give the world a **name**.
5. In **World creation key**, type your `CREATE_KEY`.
6. Choose **Who can join?**
   - **Only people I invite**: private. Only people with your link or code can join.
   - **Anyone (listed publicly)**: public. It shows up in everyone's **Join a game** list if your server announces itself.
7. Under **More options** you can set the player limit (2 to 50) and whether new players can **build** or only **look**.
8. Tap **Create world**.
9. A screen shows an **invite link**, a **QR code** and an **invite code**. Send the link or the QR code to your friends.

Friends open the link, or choose **Join a game** and paste the invite code. They do not need a Cloudflare account and never see your keys.

**Tip:** the person who creates the world becomes its **World Owner**. If they ever lose their device, you (the server owner) can make them a **recovery key** from the Server Admin panel. See [`MODERATION.md`](MODERATION.md) for all roles and tools.

---

## 14. Open the Server Admin panel

The panel lets the server owner see every world and manage them. It is hidden so nobody stumbles into it.

1. Open your server address in a browser.
2. **Tap the "Operational" bar 10 times quickly** (each tap within a couple of seconds of the last).
3. The Server Admin part appears and stays visible on that device for 7 days. Ten more taps hide it again.
4. Type your `ADMIN_KEY` to unlock it.

Recovery keys also need your `OWNER_KEY`. The full list of what each key can do is in [`MODERATION.md`](MODERATION.md).

---

## 15. Change your server's name and limits

These are plain settings in `server/wrangler.jsonc`, in the `vars` part:

| Setting | What it does | Default |
|---|---|---|
| `SERVER_NAME` | The name shown on the status page | `My Blockhaven Server` |
| `SERVER_DESC` | A short description on the status page | empty |
| `SERVER_CREATOR` | Who made the server, shown on the status page | empty |
| `SERVER_ADMINS` | Names of admins shown on the status page, separated by commas | empty |
| `MAX_WORLDS` | The most worlds the server will hold | `25` |
| `MAX_PER_PLAYER` | The most worlds one player may create | `5` |
| `ANNOUNCE` | `true` lets a server with public worlds announce itself so the in-game list can find it. `false` keeps it hidden | `true` |

### With no terminal (Path A)

1. Open your fork on GitHub and go to `server/wrangler.jsonc`.
2. Tap the **pencil** (Edit) icon.
3. Change the text between the quotes. For example, change `"SERVER_NAME": "My Blockhaven Server"` to `"SERVER_NAME": "Sam's Hangout"`. Keep the quotes and commas.
4. Tap **Commit changes**.
5. Cloudflare sees the change and redeploys by itself in a minute or two.

### With a terminal

Edit the file in any text editor, save it, then run `npx wrangler deploy` again from the `server` folder.

Keep every quote `"` and comma `,` in place. A missing one breaks the file.

---

## 16. Update your server later

When a new version of Blockhaven server software comes out:

- **Path A (Cloudflare connected to your fork):**
  1. Open your fork on GitHub.
  2. If it says your fork is **behind**, tap **Sync fork**, then **Update branch**.
  3. Cloudflare redeploys automatically.
- **Path B (downloaded ZIP):** download a new ZIP, extract it, go into its `server` folder in the terminal and run `npm install` and `npx wrangler deploy` again. Your worlds and keys stay safe, because they live on Cloudflare, not in the folder.
- **Path C and Path E (git):** from the repo folder run:

```bash
git pull
cd server
npm install
npx wrangler deploy
```

- **Path D (Codespaces):** run the same `git pull` and `npx wrangler deploy` commands, with your token set.

Updating the server does not delete your worlds.

---

## 17. Fixing problems

**The deploy failed in Cloudflare (Path A).**
Check the **Root directory**. It must be exactly `server`. Open the build log and read the last red line. Also check the Deploy command is `npx wrangler deploy`.

**"wrangler: command not found" or "npx: command not found".**
Node.js is not installed or the terminal was opened before installing. Install Node.js LTS, close the terminal, open a new one and try again.

**"Not logged in" or "Authentication error".**
Run `npx wrangler login` again, or set `CLOUDFLARE_API_TOKEN` (see Path D).

**The server address shows an error page or "not found".**
Wait two minutes and refresh. Make sure you typed the address exactly, with your own subdomain. In Cloudflare open **Workers & Pages**, tap the server and check that the latest deploy says **success**.

**The game says it can't reach the server.**
Paste only the address, like `blockhaven-server.YOUR-SUBDOMAIN.workers.dev`, without `https://` and without extra spaces or a slash at the end. Check the status page opens in a browser first.

**"Can't create a world" or "creation is turned off".**
You have not set `CREATE_KEY`, or the key you typed is wrong. Set it again in [section 11](#11-set-your-three-keys) and wait a minute.

**The admin panel will not appear.**
Tap the **Operational** bar 10 times quickly. If you wait too long between taps, the count restarts. The bar only says Operational when the server is reachable.

**"Too many worlds" or "limit reached".**
Raise `MAX_WORLDS` or `MAX_PER_PLAYER` (see [section 15](#15-change-your-servers-name-and-limits)), or delete old worlds from the Server Admin panel.

**My friends cannot join.**
Send them the **invite link** again. For a private world, only the link or code works. Make sure they use the same server address you do.

**My world is gone.**
Open the Server Admin panel and check the world list. A world is only removed if a World Owner or an admin deletes it.

**I lost a key.**
Keys cannot be read back. Set a new value with the same name in **Variables and Secrets** (or with `wrangler secret put`).

**Something else is wrong.**
Open an issue at [github.com/Mahi902/Blockhaven/issues](https://github.com/Mahi902/Blockhaven/issues). Include the exact error text and which path you used. **Never** include your keys or your API token.

---

## 18. Words explained

| Word | Meaning |
|---|---|
| **BSS** | Blockhaven Server Software. The code in the `server` folder |
| **Cloudflare** | The company that runs your server for free |
| **Worker** | A small program that runs on Cloudflare. Your server is one |
| **Durable Object** | Cloudflare's way of keeping each world alive and saved. BSS uses them |
| **Repo** | A project folder on GitHub (Blockhaven is one) |
| **Fork** | Your own copy of a repo on your own GitHub account |
| **Terminal** | A text window where you type commands |
| **Node.js / npm / npx** | Free tools that run the setup commands |
| **wrangler** | Cloudflare's tool that uploads your server |
| **Secret** | A hidden value (like a password) stored in Cloudflare |
| **workers.dev** | The free web address Cloudflare gives your server |
| **Server address** | Your `something.workers.dev` address that players type in the game |

---

## 19. Questions

**Is it really free?**
BSS runs on Cloudflare's free plan. No card is needed to start. Cloudflare sets its own limits and can change them, so look at Cloudflare's current free plan page if you plan a very busy server.

**Do I need to keep a device on?**
No. Cloudflare keeps the server running.

**Can I use my own domain name?**
Yes, in Cloudflare's dashboard, but it is optional and may need a paid domain. The free `workers.dev` address works fine.

**Can I run more than one server?**
Yes. Deploy again with a different `name` in `wrangler.jsonc` (or a different project name in Cloudflare). Each gets its own address, keys and worlds.

**What if I delete the server?**
Its worlds are deleted with it. Back worlds up first from inside the game.

**Who can see my worlds?**
Players with the link or code (private) or anyone (public). Server admins can see every world's chat and players. Read [`MODERATION.md`](MODERATION.md) for roles, bans and recovery keys.

**Where do I go for moderation help?**
[`MODERATION.md`](MODERATION.md) covers every role, every power and the Server Admin panel in detail.
