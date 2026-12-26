<div align="center">

<img src="docs/readme/logo.svg" alt="Blockhaven" width="70%">

### Build it. Decorate it. Live in it. Together.

A cozy, blocky multiplayer world that runs right in your browser. No install, no download.

<a href="https://mahi902.github.io/Blockhaven/"><img src="https://img.shields.io/badge/PLAY_NOW-16a34a?style=for-the-badge&logo=googlechrome&logoColor=white" alt="PLAY_NOW"></a>
<a href="https://mahi902.github.io/Blockhaven/#trailer"><img src="https://img.shields.io/badge/WATCH_TRAILER-0284c7?style=for-the-badge&logo=youtube&logoColor=white" alt="WATCH_TRAILER"></a>
<a href="https://github.com/Mahi902/Blockhaven"><img src="https://img.shields.io/badge/STAR_REPO-f59e0b?style=for-the-badge&logo=github&logoColor=white" alt="STAR_REPO"></a>

![License](https://img.shields.io/github/license/Mahi902/Blockhaven?style=flat-square)
![Stars](https://img.shields.io/github/stars/Mahi902/Blockhaven?style=flat-square)
![Last commit](https://img.shields.io/github/last-commit/Mahi902/Blockhaven?style=flat-square)
![Platform](https://img.shields.io/badge/runs_in-your_browser-16a34a?style=flat-square)

[**Features**](#-features) · [**Controls**](#-controls) · [**Rooms**](#-rooms) · [**Emotes**](#-emotes) · [**Furniture**](#-furniture) · [**Run locally**](#-run-locally)

</div>

---

<img src="docs/readme/about.svg" alt="About the game" width="100%">

## ✦ Features

<div align="center">
  <img src="docs/readme/cards.svg" alt="Build, Decorate, Live, Together" width="100%">
</div>

<table>
  <tr><td>■ <b>Build</b></td><td>Draw rooms, paint floors and raise walls tile by tile</td></tr>
  <tr><td>▲ <b>Decorate</b></td><td>Hundreds of furniture pieces, 16 colors each</td></tr>
  <tr><td>● <b>Live</b></td><td>Customize your character, explore, and express yourself</td></tr>
  <tr><td>◆ <b>Together</b></td><td>Multiplayer with chat, emotes and shared emotes</td></tr>
</table>

<img src="docs/readme/possibilities.svg" alt="Limitless Possibilities" width="100%">

<div align="center">
  <img src="docs/readme/chips.svg" alt="Furniture pieces, 16 colors each, infinite rooms">
  <br><br>
  <img src="characters/blockhaven-characters-v2.png" alt="Male character in blue and female character in red, from the game" width="80%">
  <br>
  <sub>Pick your look: male and female characters, any colors</sub>
</div>

## ⚿ World API

World owners can create API keys so scripts, AI assistants or apps can read and change one world. See [docs/API.md](docs/API.md).

## ▶ Controls

<div align="center">
  <img src="docs/readme/keys.svg" alt="Controls overview">
</div>

| Action | Key |
|---|---|
| → Move | `WASD` or click |
| ◇ Use | `E` |
| … Talk | `Enter` |
| ■ Build mode | `B` |
| ↻ Rotate | `R` |
| ↺ Undo | `Ctrl+Z` |

## ■ Rooms

In Build mode, use the **Room** tool to drag an outline, then set the room's floor, walls and ceiling. The **Floor** tool paints many tiles at once (floor colours are textures).

## ● Emotes

Click the chat button (or press `Enter`), then tap any emote silhouette under the chat box. Everyone in a multiplayer game sees it. Move to stop.

> ◆ In multiplayer, walk up to another player for **Perform Emote Together** (hug, handshake, high five...). They tap to accept, double tap to decline.

## ▲ Furniture

<p align="center">
  <a href="docs/readme/furniture-sheet.png"><img src="docs/readme/furniture-sheet.png" alt="Every furniture piece with all 16 colours, sorted smallest to biggest" width="100%"></a>
</p>

<sub>Every piece (top row) with its 16 colours below, smallest to biggest. Click for the full-resolution sheet (22104 × 15204, transparent PNG).</sub>

Format: [`docs/FURNITURE.md`](docs/FURNITURE.md). Regenerate the stock sprites with:

```bash
python3 tools/gen_assets.py
```

## ➜ Run locally

```bash
git clone https://github.com/Mahi902/Blockhaven.git
cd Blockhaven
python3 -m http.server 8000
# open http://localhost:8000
```

## ● Online servers and moderation

Always-online worlds run on a free Cloudflare server you host yourself (the `server` folder). There are two layers of control: **Server Owner and Server Admin** manage the whole server from its web page, while **World Owner, World Admin and Moderator** manage a single world from inside the game. Lost the device that made your world? A one-time **recovery key** gets you back in.

Want your own server? Follow the step-by-step setup guide for any device, with or without a terminal, or let an AI do it: **[docs/BSS-SETUP.md](docs/BSS-SETUP.md)**

Read the full guide: **[docs/MODERATION.md](docs/MODERATION.md)**

## ► Trailer

<div align="center">
  <a href="https://mahi902.github.io/Blockhaven/#trailer">
    <img src="docs/readme/trailer-panel.svg" alt="Blockhaven Trailer - click to watch" width="88%">
  </a>
  <br>
  <sub>Click the player to watch the trailer</sub>
</div>

---

<div align="center">
  <a href="https://github.com/mahi902"><img src="docs/readme/pill1.svg" alt="mahi902" height="56"></a>
  <a href="https://mahi902.github.io/Blockhaven/"><img src="docs/readme/pill3.svg" alt="Play now" height="56"></a>
</div>

---

## License

Blockhaven, the whole game and everything in it, belongs to **Mohtadi Azad Mahi** ([@mahi902](https://github.com/mahi902)). Free for personal, non-commercial, unpublished, educational use only. The license, the notice and the ownership paragraph must stay with every copy and in every code file. Not open source. See [LICENSE](LICENSE), [NOTICE](NOTICE) and [LICENSING.md](LICENSING.md).
