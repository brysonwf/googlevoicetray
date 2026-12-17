---
name: project
description: What googlevoicetray is, its stack, hosting/deploy and repo location, and how it appears on the altbryson portfolio
metadata:
  type: project
---
Google Voice Tray = Electron system-tray wrapper for Google Voice (Windows mainly; mac/Linux builds are configured). See readme.md for features and build commands.

- Three tray icons drawn in code (no icon files): circle = Messages, upside-down triangle = Voicemail, square = Google Chat. Grey #808080 at 0 unread, green #00C853 when unread. Clicking toggles a fixed 375x667 frameless window bottom-right above the taskbar. Right-click menu: Open…, Auto-open on new messages, show/hide each icon (at least one must stay on), Quit App.
- The Chat window loads chat.google.com with a desktop user agent; Voice uses a narrow iPhone-SE-sized viewport.
- Build: `npm run dist` → dist/GoogleVoiceTray.exe (portable).
- Repo: github.com/brysonwf/googlevoicetray.

Portfolio: Bryson's portfolio desktop at altbryson.com (repo Projects/altbryson) recreates this app. The three tray icons sit in its dock with demo Messages/Voicemail/Chat screens and the same right-click menu, and every screen links to this repo so visitors can download it. If the app's icons, menu or screens change, update that demo too.

**Linux phones (2026-12-17, Bryson: "install Google voice tray on Linux" = the Surface Duo; "It can be a reg icon"; "I just
want to be able to see voicemail notifications"):** `phone.js` = no tray there, so the app icon (`--show`) opens the window,
a notification pops when unread voicemails go up (tap = Voicemail tab), and the first launch writes + enables
`~/.config/systemd/user/google-voice-tray.service` (`--hidden`; OpenDuo's duo-shell starts background apps as systemd user
services, not ~/.config/autostart; duo-shell is also the notification server). Build in WSL: copy the repo to ~/gvt,
`npm ci`, `npx electron-builder --linux deb --arm64` (69 MB). Installed on the Duo 2026-12-17; Bryson signs in himself.
build.files must list every main-process file (phone.js was missing once: "Cannot find module './phone'").
