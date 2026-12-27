# Google Voice Tray

Google Voice in the system tray, with a light for unread messages and voicemail. Built with Electron, for Windows, macOS and Linux,
and for Linux phones. It shows Google's own website and keeps you signed in. Not made by or connected with Google.

## What it does

- **Three tray icons**, each of which you can turn off (one always stays):
  - a speech bubble for messages: green with unread ones, grey without (white on Linux, like the bar's own signs)
  - a tape for voicemail: the same colors
  - two speech bubbles for Google Chat, which opens Chat in its own, wider window
- **Click an icon** and Google Voice opens on that tab, in a narrow phone-shaped window (375 x 667) next to the tray. Click again to
  hide it.
- **Right-click an icon** to choose which icons show, turn "Auto-open on new messages" on or off, or quit.
- **Calls** work in the narrow window.
- **Photos and videos:** click one and the window grows to fit it, then shrinks back.
- Google Voice's single-key shortcuts are off, so typing never triggers one by accident.
- Only one copy runs at a time.

**On Linux** the windows are normal ones with a title bar, placed by the desktop, that you can move and resize. You also get a notification for each new voicemail; tap it to open Voicemail.

**On a Linux phone** (Phosh, Plasma Mobile, OpenDuo) it is a normal app instead of a tray icon. After the first start it also runs in
the background from login, so voicemail notifications arrive.

## Get it

**Windows:** download [`GoogleVoiceTray.exe`](GoogleVoiceTray.exe) from this repository and run it. There is nothing to install.

**macOS and Linux:** build it, on that system.

## Build

You need Node.js 18 or newer.

```bash
npm install
npm start               # run it without building
npm run dist:win        # dist/GoogleVoiceTray.exe
npm run dist:mac        # dist/GoogleVoiceTray.dmg and a .zip
npm run dist:linux      # dist/GoogleVoiceTray.AppImage and a .deb
```

## Files

| File | What |
|---|---|
| `main.js` | the windows, the tray and the unread counts |
| `icons.js` | draws the three tray icons, sharp at any size |
| `phone.js` | Linux: voicemail notifications, and how it behaves on a phone |
| `preload.js` | the bridge between Google's page and the app |
| `tools/` | [test scripts](tools/README.md) |
