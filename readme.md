# Google Voice Tray

Google Voice in the system tray, with a light for unread messages and voicemail. Built with Electron, for Windows, macOS and Linux,
and for Linux phones. It shows Google's own website and keeps you signed in. Not made by or connected with Google.

## What it does

- **One tray icon, a plain dot:** grey with nothing unread, green with unread texts, missed calls or voicemail. Point at it to see how
  many of each.
- **Click the dot** and Google Voice opens on Messages, in a narrow phone-shaped window (375 x 667) next to the tray. Click again to
  hide it.
- **Right-click the dot** to open Messages or Voicemail, turn "Auto-open on new messages" on or off, or quit.
- **Calls** work in the narrow window.
- **Photos and videos:** click one and the window grows to fit it, then shrinks back.
- Google Voice's single-key shortcuts are off, so typing never triggers one by accident.
- Only one copy runs at a time.

**On Linux** the window is a normal one with a title bar, placed by the desktop, that you can move and resize. You also get a notification for each new voicemail; tap it to open Voicemail.

**Signing in:** the app tells Google truthfully what it is: this app, on your system, with its real browser version. Google may answer "This browser or app may
not be secure" and refuse the sign-in. Then use Google Voice in your normal browser.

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
npm run dist:linux -- deb --arm64      # the .deb for a Linux phone
```

## Files

| File | What |
|---|---|
| `main.js` | the window, the tray dot and the unread counts |
| `page-scripts.js` | what the app adds to Google's page: styles and the unread check |
| `window-size.js` | dragging the top edge, and growing to fit a photo |
| `icons.js` | draws the dot, sharp at any size |
| `linux-icons/` | the app icon on Linux, drawn by `tools/make-linux-icon.js` |
| `phone.js` | Linux: voicemail notifications, and how it behaves on a phone |
| `preload.js` | the bridge between Google's page and the app |
| `tools/` | [test scripts](tools/README.md) |
