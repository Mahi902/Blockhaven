# Blockhaven Status widget

An Android home-screen widget for your Blockhaven server, made with [Weblet](https://mahi902.github.io/Weblet/). It shows live status, players online, history graphs and your public worlds. The **left half** opens the game, the **right half** flips to the next page.

| File | What it is |
|---|---|
| `blockhaven-status.wledit` | Editable project. **Use this one**: you set your own server address in it. |
| `blockhaven-status.weblet` | Finished package with the placeholder address `YOUR-SERVER.workers.dev`. It can't be edited, so it only works after the address is replaced. |

You need an Android phone (8.0 or newer) and your Blockhaven server updated to the latest version (it provides the `/api/widget` address the widget reads).

## 1. Check your server

Open this in a browser, with your own server address:

```
https://YOUR-SERVER.workers.dev/api/widget
```

You should see a block of JSON (`name`, `players`, `worlds`, `ps`, `r1`, ...). A 404 means the server isn't updated yet. Wait for the deploy to finish, or redeploy it.

## 2. Download and install Weblet

1. On your phone open **https://mahi902.github.io/Weblet/** and tap **Download APK** (`Weblet.apk`, about 7 MB).
2. Open the file. If Android asks, allow **Install unknown apps** for your browser or file manager, then tap **Install**.
3. If you already have Weblet, install the new APK over it. Your widgets and projects stay. This widget needs **Weblet 1.2.0 or newer**.

## 3. Get the widget into Weblet

1. Download `blockhaven-status.wledit` to your phone (open this repo on your phone, tap the file, then Download or the raw button).
2. In Weblet, go to **Projects** and open the file. It becomes a new project.
3. Open the project and set your address in **two places**:
   - **Data → URL**: `https://YOUR-SERVER.workers.dev/api/widget`
   - **Tap zones**: `left=https://YOUR-SERVER.workers.dev/api/widget/join; right=script`
   Keep **Tap URL** pointing at `.../api/widget/join` too.
4. Tap **Test fetch**. It should say it worked and show your values.
5. Tap **Add to library**.

## 4. Put it on your home screen

1. Touch and hold an empty spot on your home screen and tap **Widgets**.
2. Find **Weblet** and drag the **Wide (4x2)** widget onto the screen.
3. Pick **Blockhaven Status** from the list.
4. Resize it if the text looks cramped. A bit taller works best.

## How it behaves

- Pages rotate by themselves every 7 seconds: **Overview**, **Graphs**, **Public worlds**.
- **Left half** opens the game in your browser and takes you to the busiest open public world (or the game itself if none is open).
- **Right half** jumps to the next page.
- The data refreshes about every 15 minutes (Weblet's minimum).
- The "ms" figure is the server's own database response time, not your phone's ping.

## If animations stop or it looks wrong

- Allow notifications for Weblet (Android 13 and newer) and set its battery use to **Unrestricted**. The animations run through a small background service while the screen is on.
- **Unreachable** in red: the address is wrong, or the server is down.
- **Switched off** in yellow: the owner's mega switch is off in the Owner Area.
- Graphs show as boxes or gaps: your phone's font lacks the block characters. Tell me and I'll switch the graph style.
- **Test fetch gives 404**: the server doesn't have `/api/widget` yet (see step 1).
- Tap zones not found in the editor: update Weblet to 1.2.0 or newer.
