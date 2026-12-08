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
11. [Path F: let an AI set it up for you](#11-path-f-let-an-ai-set-it-up-for-you)
12. [Set your three keys](#12-set-your-three-keys)
13. [Check that your server works](#13-check-that-your-server-works)
14. [Make your first world and invite friends](#14-make-your-first-world-and-invite-friends)
15. [Open the Server Admin panel](#15-open-the-server-admin-panel)
16. [Change your server's name and limits](#16-change-your-servers-name-and-limits)
17. [Update your server later](#17-update-your-server-later)
18. [Fixing problems](#18-fixing-problems)
19. [Words explained](#19-words-explained)
20. [Questions](#20-questions)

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
- Opening that address in a browser shows a **status page**. It also hides the **Server Admin panel** (see [section 15](#15-open-the-server-admin-panel)).
- Players type your server address in the game under **Always-online world**. Each world on the server keeps running even when nobody is in it.
- Three secret passwords (**keys**) control who may create worlds and who may manage the server. You choose them.

---

## 3. What you need

| You need | Notes |
|---|---|
| A device with a browser | Phone, tablet or PC all work for Path A |
| An email address | For the free Cloudflare account |
| A free **GitHub** account | Only for Paths A, C and D. Free at [github.com/signup](https://github.com/signup) |
| An AI app (optional) | Only for Path F, for example Claude. It can walk you through it, or do it for you |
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
| "I am lazy. I want an AI to guide me (F1) or do it all for me (F2)." | **Path F** |

If you are not sure, choose **Path A**. It works on every device.

Paths A to E start with **Step 0** and end with the same last steps: [set your keys](#12-set-your-three-keys), [check the server](#13-check-that-your-server-works), [make a world](#14-make-your-first-world-and-invite-friends).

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

Now go to [section 12](#12-set-your-three-keys) to set your keys.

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

Go to [section 12](#12-set-your-three-keys).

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

Later, to update, see [section 17](#17-update-your-server-later).

Go to [section 12](#12-set-your-three-keys).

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

Go to [section 12](#12-set-your-three-keys). In Codespaces the `export` line must be run again in each new terminal.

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

## 11. Path F: let an AI set it up for you

This is the lazy path. You give an AI agent (like Claude) a ready-made **master prompt** and the right access, and it sets the server up for you. You only have to make a free Cloudflare account, create a token or connect a plugin, and read the result.

There are two ways to use an AI here. You can mix them.

| | What the AI does | What you do |
|---|---|---|
| **F1. Guide mode** (the fastest start) | Reads this guide and **walks you through every step**, one at a time, adapting to your device | Do each small step it tells you, and say "done" or ask if you are stuck |
| **F2. Agent mode** | Does the work **for you** (deploys, sets keys, tests) | Make a Cloudflare account, give it a token or connect a plugin, then read the result |

### F1. Guide mode: send the AI the link to this guide

You do not need anything else to start. Open your AI (Claude or any other chatbot that can open web links) and send it this:

````text
Please open this guide and help me set up my own free Blockhaven server (BSS), step by step:
https://github.com/Mahi902/Blockhaven/blob/main/docs/BSS-SETUP.md
(If you can't open that link, try the raw version: https://raw.githubusercontent.com/Mahi902/Blockhaven/main/docs/BSS-SETUP.md)

I am not technical. First ask me which device I am using (phone, tablet or PC), whether I have a terminal, and whether I have a Cloudflare and a GitHub account. Then pick the best path from the guide for me and take me through it ONE small step at a time. Wait for me to say "done" before the next step. If I get an error, ask me what I see and help me fix it. Do not skip the keys step, and do not ask me for my passwords.
````

If your AI **cannot open links**, open the guide yourself, copy the whole text (or the path you need), and paste it into the chat with the same message.

Because the AI knows you, your device and what you already did in the chat, it can adapt the steps to you and answer questions on the spot. This works even with a plain chat AI that cannot run anything. If it also has a terminal or connectors, it can do the work itself (F2, below).

### F2. Agent mode: the AI does the work for you

In agent mode you hand the work to the AI. You make a free Cloudflare account, give the AI access (a connector or a token), paste one master prompt and read the result.

#### What kind of AI works

For the AI to do the work itself, it must be able to **do things**, not only chat. It needs one of these:

| The AI has | Works? | Notes |
|---|---|---|
| A **shell or terminal** and internet (for example Claude Code, Claude Cowork, Codex or another coding agent on your PC, phone or in the cloud) | Yes, best | It runs the same commands as Path B or C. Needs a Cloudflare API token |
| **Connectors / plugins / MCP tools** for Cloudflare and GitHub (a "log in and allow" button) | Yes | No tokens to copy. It uses the tools to deploy |
| Only a chat box that cannot run anything | **Guide mode only** | It cannot deploy for you, but it can open this guide and walk you through every step. See [F1](#f1-guide-mode-send-the-ai-the-link-to-this-guide) |

If your AI's sandbox blocks `cloudflare.com`, it will say so. Then use a coding agent on your own machine, a Cloudflare connector, or a manual path.

#### F2.1 Make your Cloudflare account

Do [Step 0](#5-step-0-everyone-make-your-free-cloudflare-account) yourself. An AI cannot sign up for you, and you should not hand your password to an AI.

#### F2.2 Give the AI access (pick ONE way)

##### Way 1: a plugin or connector (easiest, nothing to copy)

1. In your AI app, open its **connectors / plugins / integrations** settings.
2. Add the **Cloudflare** connector (or Cloudflare MCP server) and sign in when it asks. Allow access to **Workers**.
3. Optional: add the **GitHub** connector too, if you want the AI to make a fork for you.
4. Skip to [F2.4](#f24-paste-the-master-prompt).

Connector names and screens differ between AI apps. If you cannot find a Cloudflare one, use Way 2.

##### Way 2: a Cloudflare API token (for an AI with a terminal)

1. Open the Cloudflare dashboard, tap your profile icon, then **My Profile**, then **API Tokens**.
2. Tap **Create Token**.
3. Next to the template **Edit Cloudflare Workers**, tap **Use template**.
4. Under **Account Resources**, pick **your account** only. If it asks about zones, choose the option that includes all zones (or keep the template's default).
5. Under **TTL** (token lifetime) set a short end date, for example **tomorrow**. The token then stops working by itself.
6. Tap **Continue to summary**, then **Create Token**.
7. **Copy the token now.** Cloudflare shows it only once.
8. Also copy your **Account ID**: in the dashboard open **Workers & Pages**; it is shown on that page (usually on the right side or under the account name).

You will give the AI two things: the **API token** and the **Account ID**.

##### Optional: a GitHub fine-grained token

You do **not** need a GitHub token to deploy. The Blockhaven repo is public, so the AI can download it without one. Make a GitHub token only if you want the AI to **change files in your own fork** (for example to edit `server/bss-settings.jsonc` once GitHub sync has made it) or to set up auto-deploys from your fork.

1. First fork the repo yourself (see [A1](#a1-make-your-github-copy-fork)). One tap.
2. Open GitHub, tap your profile photo, **Settings**.
3. At the bottom of the left menu open **Developer settings**, then **Personal access tokens**, then **Fine-grained tokens**.
4. Tap **Generate new token**.
5. Name it `bss-setup`. Set **Expiration** to **7 days** (or 1 day).
6. Under **Repository access** choose **Only select repositories** and pick **your Blockhaven fork** only.
7. Under **Permissions**, **Repository permissions**, set **Contents** to **Read and write**. Leave **Metadata** as Read-only (it is added by itself). Do not turn on anything else.
8. Tap **Generate token** and copy it (shown once).

#### F2.3 How to hand a token to the AI safely

- Give it only in a **private chat or the AI app's secret/environment settings**. Never in a public chat, a public repo or a screenshot.
- Tell the AI **not to write the token into any file** and **not to commit it**.
- When the server is working, **delete the tokens** (Cloudflare: My Profile, API Tokens, three dots, **Delete**; GitHub: Settings, Developer settings, Fine-grained tokens, **Delete**). The server keeps running without them.
- Giving full control of your accounts is a risk. That is why the tokens are narrow and short-lived.

#### F2.4 Paste the master prompt

Copy **everything** in the box below and paste it into your AI. Then add the access it needs (connector already on, or paste the token and Account ID when it asks).

````text
You are going to set up a free Blockhaven game server (BSS, Blockhaven Server Software) for me on Cloudflare Workers, end to end. I am not technical, so do the work yourself and explain things simply. Ask me only for things you truly cannot do.

BACKGROUND
- BSS is the "server" folder of https://github.com/Mahi902/Blockhaven . It is a Cloudflare Worker with two Durable Object classes (Room, Registry), defined in server/wrangler.jsonc. It runs on Cloudflare's free plan. No credit card is needed.
- Entry file: server/src/index.js. Deploy tool: wrangler (npx wrangler deploy, run from the server folder).
- The full human guide is docs/BSS-SETUP.md and the roles guide is docs/MODERATION.md in the same repo. Read them if you need detail.
- LICENSE: Blockhaven belongs to Mohtadi Azad Mahi (github.com/mahi902) under the Blockhaven Personal Use License. Hosting a server others can join needs the owner's written permission. Before deploying, remind me of this in one short sentence and ask me to confirm I have permission or I am only using it privately. Never remove the license, notice or ownership text from any file.

WHAT I HAVE GIVEN YOU
- Access to my Cloudflare account, either through a connector/plugin or as an API token (CLOUDFLARE_API_TOKEN) plus my Account ID (CLOUDFLARE_ACCOUNT_ID). Use whatever you have. If you have neither, stop and tell me exactly how to get it.
- Optionally a GitHub fine-grained token limited to my fork of the repo.

YOUR JOB, IN ORDER
1. Check what you can do (shell, internet, connectors). If you cannot reach cloudflare.com or cannot run commands, tell me plainly and give me the manual steps from docs/BSS-SETUP.md instead.
2. Get the code: clone https://github.com/Mahi902/Blockhaven.git (or my fork if I give you its address) into a working folder. Do not use a token for a public clone.
3. Install: in the server folder run npm install. Node.js 18 or newer is needed. Install or tell me what is missing.
4. Never write any token or key into a file, a commit, a log you show me, or a chat message to anyone else. Pass tokens only through environment variables or secret prompts.
5. Optional settings: ask me once, in one short message, for (a) a server name to show on the landing page, and (b) whether I want my public worlds to announce themselves (true or false). If I do not care, change nothing: a new server already starts with "My Blockhaven Server" and announcements on. These settings do NOT go in server/wrangler.jsonc (it holds none) and not in any file: they are set only in the Owner Area, so apply them after step 8, once the keys exist, with one POST to https://ADDRESS/api/admin with the JSON body {"adminKey": ..., "ownerKey": ..., "action": "srvset", "name": ..., "announce": true or false}, taking the keys from environment variables and never printing them. The server answers with the saved settings.
6. Deploy: from the server folder run npx wrangler deploy. If Cloudflare asks for a workers.dev subdomain and none exists, help me register one (ask me for a short name). If it asks to apply Durable Object migrations, accept them. The migrations in wrangler.jsonc use SQLite-backed classes, which the free plan supports.
7. Keys. The server needs three secrets, set with npx wrangler secret put NAME (or the connector's secret tool): CREATE_KEY (lets people create worlds; without it nobody can), ADMIN_KEY (Server Admin panel) and OWNER_KEY (serious actions and recovery keys; must differ from ADMIN_KEY). Generate three different strong random keys (at least 24 characters, letters and digits, no spaces) and set them. Then show me all three keys ONCE, clearly labelled, and tell me to save them in a password manager because they cannot be read back. Do not store them anywhere else. If I prefer to choose my own, ask me to set them myself in the Cloudflare dashboard (Workers & Pages, my server, Settings, Variables and Secrets, type Secret) instead.
8. Verify: open the server address (https://NAME.SUBDOMAIN.workers.dev) and request /api/status. Confirm you get a normal answer. If not, read the deploy output and fix the problem, trying at least twice before asking me.
9. Report back in plain language: my server address WITHOUT https:// (this is what players type in the game under Always-online world), the three keys (once), and the next steps: open Blockhaven, Multiplayer, Always-online world, paste the address, type the creation key, make a world and share the invite link.
10. Tell me how to open the admin panel: open the server address, tap the "Operational" bar 10 times quickly, then enter the admin key.
11. Finish by reminding me to delete the Cloudflare API token (and GitHub token if used), because the server keeps working without them.

HOW TO TALK TO ME
- Take me through it. Work as a patient guide, not a lecture. Tell me what you are about to do, do it, and tell me the result in one or two sentences.
- Anything only I can do (making the Cloudflare account, creating a token, approving a sign-in, tapping a button in a dashboard) you must explain ONE small step at a time, with the exact words on the buttons, and wait for me to say "done" before the next step. Adapt to my device (phone, tablet or PC) and to what I tell you I already did.
- Ask me at the start which device I use and whether I already have a Cloudflare account. Do not ask for more than you need.
- If something fails or I seem stuck, ask what I see on my screen, then fix it with me.
- Never ask for my account passwords. Only a token or a connector sign-in.

RULES
- Do not do anything destructive or change anything outside this one Worker and the secrets above without asking me first.
- Do not buy anything or add payment details. Everything here should be free.
- If a step fails, show me the exact error in one or two lines and what you will try next.
- Keep your messages short and friendly. Use simple words.
````

#### F2.5 What the AI does

You should see it download the code, install, deploy, set your three keys, test the server and give you a report with your **server address** and your **keys**.

1. Save the three keys in a password manager.
2. Open the address in a browser and check the status page ([section 13](#13-check-that-your-server-works)).
3. Make a world and invite friends ([section 14](#14-make-your-first-world-and-invite-friends)).
4. **Delete the tokens you gave the AI.**

#### F2.6 If you want auto-updates too

Ask the AI: "Also connect my GitHub fork to Cloudflare so it redeploys when I sync my fork (Path A)." This needs a GitHub connector or a token with access to the fork, and you may have to approve the Cloudflare connection to GitHub yourself in the dashboard.

### F3. If something goes wrong (both modes)

- Paste the AI's last error back to it and say "fix it". Most problems are a missing tool or a wrong token permission.
- If the AI says it cannot reach Cloudflare, switch to a coding agent on your own machine, or use [Path A](#6-path-a-no-terminal-any-device-phone-tablet-pc).
- If the AI asks you to paste your Cloudflare **password** or GitHub **password**, refuse. It only ever needs a token or a connector sign-in.

---

## 12. Set your three keys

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

## 13. Check that your server works

1. Open your server address in a browser, for example `https://blockhaven-server.YOUR-SUBDOMAIN.workers.dev`.
2. You should see a page with your server's name, a status light and the text **Operational** once it has measured the connection.
3. Write your server address down **without** `https://`. In the game you type it like this:

```text
blockhaven-server.YOUR-SUBDOMAIN.workers.dev
```

If the page does not open, see [Fixing problems](#18-fixing-problems).

---

## 14. Make your first world and invite friends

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

## 15. Open the Server Admin panel

The panel lets the server owner see every world and manage them. It is hidden so nobody stumbles into it.

1. Open your server address in a browser.
2. **Tap the "Operational" bar 10 times quickly** (each tap within a couple of seconds of the last).
3. The Server Admin part appears and stays visible on that device for 7 days. Ten more taps hide it again.
4. Type your `ADMIN_KEY` to unlock it.

Recovery keys also need your `OWNER_KEY`. The server name, limits and the other settings live in the **Owner area** of this panel (see [section 16](#16-change-your-servers-name-and-limits)). The full list of what each key can do is in [`MODERATION.md`](MODERATION.md).

---

## 16. Change your server's name and limits

The **Owner Area** is the only place for the server settings. There are no settings in `wrangler.jsonc` and no files to edit by hand. A brand-new server starts with these built-in defaults:

| Setting | What it does | Default |
|---|---|---|
| Server name | The name shown on the landing page | `My Blockhaven Server` |
| Server description | A short description on the landing page (up to 140 letters) | empty |
| Created by | Who made the server, shown on the landing page. If it is empty, the owner of the oldest world is shown | empty |
| Server admins | Up to 8 names shown on the landing page, separated by commas. They only show names: they give nobody any power, the keys do that | none |
| Most worlds on this server | 1 to 1000, and never below the number of worlds that exist now | `25` |
| Most worlds per player | 1 to 100 | `5` |
| Announcements | On lets a server with public worlds announce itself so the in-game list can find it. Off keeps it hidden | on |

### Change them in the Owner Area (no files, no redeploy)

1. Open the Server Admin panel (see [section 15](#15-open-the-server-admin-panel)) and unlock it with your `ADMIN_KEY`.
2. On the **Server overview**, scroll down under **Every world** to **Owner area**.
3. **Hold the button for 3 seconds**, then type your `OWNER_KEY` and tap **Unlock**.
4. Change what you want under **Server settings**.
5. Tap **Save settings**. It applies at once.
6. **Use defaults** goes back to the built-in values in the table above.

**Mega switch:** the big button under the settings turns the **whole server off or on**. When it is off, every world is closed for everybody, nobody can join or make worlds, and the landing page says the server is switched off. Nothing is deleted, and the Server Admin panel keeps working so you can turn the server back on. The mega switch only lives on the server: it is never saved to GitHub.

### Link GitHub (a copy in your repo, sync both ways, worlds backup)

The Owner Area has a **GitHub sync** box. Link it once and:

- **Server to repo:** when you press **Save settings** in the Owner Area, the server commits the settings to a small file in your repo, `server/bss-settings.jsonc`. The file is made the first time you save.
- **Repo to server:** if you change a value in `server/bss-settings.jsonc` on GitHub (for example `"name"` or `"maxPerPlayer"`), the server picks the change up within 2 hours, or right away when you press **Sync now**. A value that is not allowed (for example most worlds below the number of worlds you have) is ignored and the old one is kept, and the Owner Area tells you.
- **Worlds backup (optional):** the server saves each world as a file in a **private** repo (`server-backups/worlds/WORLDID.json`). It only uploads worlds that changed, a few at a time. The server refuses to back up to a public repo, because a world holds players, chat and private builds. To bring one back, make a world and choose **Start from a world file**.

To link it, give the server a **fine-grained GitHub token**:

1. On GitHub tap your profile photo, **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**.
2. Name it `bss-sync`. Pick a long **Expiration** (sync stops when it expires, and you just paste a new one).
3. Under **Repository access** choose **Only select repositories**. Pick your server repo (your fork), and your private backup repo if you want backups.
4. Under **Repository permissions** set **Contents** to **Read and write**. Leave **Metadata** on Read-only. Nothing else is needed.
5. Generate the token and copy it.
6. In the Owner Area, **GitHub sync**, type the repo (`YOUR-NAME/Blockhaven`) and the branch (`main`). Leave the settings file as `server/bss-settings.jsonc`, paste the token and tap **Save and connect**.

The token is kept on your server only and is never shown again. **Disconnect** forgets it. If you leave the token empty on a later save, the old one is kept. Only the server owner (with the owner key) can change any of this.

### Editing the settings file by hand (optional)

`server/bss-settings.jsonc` is plain JSON with a few comment lines on top. Keep the quotes and commas in place, because a missing one makes the file unreadable and the server will say so instead of using it. The values are `name`, `desc`, `creator`, `admins` (a list of names), `maxWorlds`, `maxPerPlayer` and `announce` (`true` or `false`). On **Path A** you can open the file on GitHub, tap the **pencil** icon, change a value and tap **Commit changes**. The server picks it up within 2 hours or when you press **Sync now**. Changing the file does not redeploy anything, because the settings are not part of the code.

### Older servers

If your server was set up before the settings moved, it may still have the old values `SERVER_NAME`, `SERVER_DESC`, `SERVER_CREATOR`, `SERVER_ADMINS`, `MAX_WORLDS`, `MAX_PER_PLAYER` and `ANNOUNCE` set in its Worker. The server reads them **once**, as the starting values, for every setting you have not saved in the Owner Area yet, and keeps them from then on. After that they are ignored and you can delete them. If GitHub sync was linked to `server/wrangler.jsonc`, it switches to `server/bss-settings.jsonc` by itself, and that file is made the next time you save.

---

## 17. Update your server later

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
- **Path F (AI):** ask your AI: "Update my Blockhaven server to the newest version from github.com/Mahi902/Blockhaven. Do not touch my keys or my worlds." Give it access again the same way (connector or a new short-lived token), then delete the token afterwards.

Updating the server does not delete your worlds, and it does not change your server settings, because those live in the Owner Area and not in the code.

---

## 18. Fixing problems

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
You have not set `CREATE_KEY`, or the key you typed is wrong. Set it again in [section 12](#12-set-your-three-keys) and wait a minute.

**The admin panel will not appear.**
Tap the **Operational** bar 10 times quickly. If you wait too long between taps, the count restarts. The bar only says Operational when the server is reachable.

**"Too many worlds" or "limit reached".**
Raise **Most worlds on this server** or **Most worlds per player** in the Owner Area (see [section 16](#16-change-your-servers-name-and-limits)), or delete old worlds from the Server Admin panel.

**My friends cannot join.**
Send them the **invite link** again. For a private world, only the link or code works. Make sure they use the same server address you do.

**My world is gone.**
Open the Server Admin panel and check the world list. A world is only removed if a World Owner or an admin deletes it.

**I lost a key.**
Keys cannot be read back. Set a new value with the same name in **Variables and Secrets** (or with `wrangler secret put`).

**Something else is wrong.**
Open an issue at [github.com/Mahi902/Blockhaven/issues](https://github.com/Mahi902/Blockhaven/issues). Include the exact error text and which path you used. **Never** include your keys or your API token.

---

## 19. Words explained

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
| **API token** | A long secret text that lets a tool act on your account with limited powers. Make it short-lived and delete it afterwards |
| **Connector / plugin (MCP)** | A "log in and allow" add-on that lets an AI app use a service such as Cloudflare or GitHub |
| **Codespaces** | GitHub's free terminal and editor that runs in a browser tab |
| **Server address** | Your `something.workers.dev` address that players type in the game |

---

## 20. Questions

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
