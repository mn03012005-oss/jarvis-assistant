# JARVIS — Personal Assistant

A local, installable personal assistant with a JARVIS / ULTRON persona, voice input, tasks, and timed reminders. No account, no build step, no data leaving the machine.

## Features

- Voice command input (Web Speech API) and typed commands
- Tasks with check-off and deletion, stored in `localStorage`
- Timed reminders that fire in-app and speak a notification
- JARVIS and ULTRON personas (tone, color, and phrasing)
- Installable PWA: standalone window, offline shell, home-screen/desktop icon

## Run locally

Any static server works. From this folder:

```powershell
python -m http.server 8080
```

Then open <http://localhost:8080>. For the app to be installable, serve it over `http://localhost` or HTTPS.

## Deploy (GitHub Pages)

This repo is configured for Pages: Settings → Pages → Source: `main` / `/ (root)`. The app is then available at:

```
https://<username>.github.io/jarvis-assistant/
```

## Privacy

Tasks and reminders live in the browser's `localStorage` on that device. The app makes no network requests and has no analytics.

## Project layout

```
index.html            the app (UI + logic)
manifest.webmanifest  PWA metadata
sw.js                 offline cache
icons/                app icons (192, 512, maskable, apple-touch)
```

## Desktop app (Windows)

Desktop builds are published in [GitHub Releases](https://github.com/mn03012005-oss/jarvis-assistant/releases):

- `JARVIS-Setup-1.0.0.exe` — installer (Start Menu + desktop shortcut)
- `JARVIS-portable-1.0.0.exe` — portable build, no installation

The desktop app is an Electron shell around the same local assistant. It serves the app from a local loopback server so the PWA features (offline shell, reminders) work in a native window.

Build from source:

```powershell
npm install
npm run build
```

Artifacts land in `dist/`. Binaries are not code-signed, so Windows SmartScreen may show a warning: choose **More info → Run anyway**.
