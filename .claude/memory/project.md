---
name: project
description: How googlevoicetray works, the design decisions behind it with their dates and reasons, and build lessons
metadata:
  type: project
---
Electron tray app that shows Google's own Voice and Chat pages. Features, files and build commands: `readme.md`. Test scripts:
`tools/README.md`. Open work: [[open-items]].

## How it works
- Icons are drawn in code (no icon files): circle = Messages, upside-down triangle = Voicemail, square = Chat. Grey #808080 with
  nothing unread, green with something unread (#00C853).
- Voice window: 375x667, no frame, bottom right above the taskbar; drag its top edge to change the height. Chat window: twice
  as wide. On Linux both are normal windows with a title bar, placed by the desktop (2026-12-22).
- An icon is redrawn only when its count changes (2026-12-22): on Linux every redraw put an error in the log.
- Signed out, Google Voice shows its sales page, so the app opens Google's sign-in page instead, once.
- Scripts injected by `main.js` read the unread counts from each page every second; `window.__gvtCheckUnread()` runs one check now.

## Decisions (keep these)
- **Desktop browser identity in the narrow window** (2026-12-17): Google Voice's website only places calls for desktop browsers.
  As an iPhone it expects the iOS app, and Call did nothing.
- **Unread dots clear fast** (asked 2026-10-28, built 2026-11-01): a tray click forces a check, and both windows set
  `backgroundThrottling: false`, because Chromium probably slowed the 1 s check while they were hidden.
- **Chat unread check** (2026-11-01): matching any "unread" label kept the dot always green, because Chat has a permanent "Unread"
  filter and hidden "Mark as unread" buttons. Count only labels like "3 unread" or "unread messages", or "(N)" in the page title.
- **Single-key shortcuts are off** (2026-11-01): typing outside the message box kept archiving the thread. `preload.js` blocks plain
  keys outside text fields and moves focus to a visible message box. Tested live with a real key press.
- **Attachments grow the window** (2026-11-01): clicking a photo or video of 60 px or more grows it to fit, up to 95% of the screen.
  It shrinks back when no picture covers 40% of the window, or when the window hides.
- **Linux phones** (2026-12-17): a normal app icon instead of a tray, and voicemail notifications. How it works: top of `phone.js`.

- **Icon pixels go in as blue, green, red, alpha, colors multiplied by the alpha** (2026-12-26): written as red, green, blue, the green
  came out as #53C800 with yellow edges on Windows and Linux. Paint through `paintPixel`; check with `tools/compare-icons.js`.

## Build lessons
- `build.files` in `package.json` must list every main-process file. `phone.js` was missing once: "Cannot find module './phone'".
- Linux phone package: on Linux or WSL, `npm ci`, then `npx electron-builder --linux deb --arm64`.
- The Windows build goes to `dist/GoogleVoiceTray.exe`; copy it to the root `GoogleVoiceTray.exe`, which the readme links to.
- altbryson.com has a demo of this app. If the icons, menu or screens change, the demo needs the same change.
