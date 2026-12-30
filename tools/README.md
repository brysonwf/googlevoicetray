# tools

| Script | What it does |
|---|---|
| `check-injected.js` | Syntax-checks the scripts from `page-scripts.js` that the app injects into the Voice page (`node --check` can't see inside them). |
| `inspect-unread.js [port] [page-scripts.js]` | With the app started as `npx electron . --remote-debugging-port=9333`, lists every element on the live Voice page whose label mentions "unread". Given `page-scripts.js`, it also dry-runs that file's poller on the live page and prints what it would send to the tray, without changing the tray. It reads labels and titles only, not message text. |
| `test-hotkeys-attachments.js [port]` | With the app started as `npx electron . --remote-debugging-port=9333`, checks on the live Voice page that single-key shortcuts are blocked and that clicking a (fake) attachment grows the window and restores it afterwards. Touches no conversations. |
| `compare-icons.js <out.png> "Old=old-main.js" "New=icons.js"` | Run with `npx electron tools/compare-icons.js ...`. Give each label a space (`"1. Old=..."`): Electron refuses arguments that look like a web address. Draws the tray dot of several versions side by side and checks size, colors and clear corners at 16, 24, 32 and 128 px. Opens no tray and no Google page. |
| `fake-tray-bar.py` | Linux only: a pretend tray bar that prints the size and colors of the icons the app really sends. How to run it: top of the file. |
| `check-identity.js` | Run with `npx electron tools/check-identity.js`. Starts the app with an empty profile, prints the browser identity Google Voice gets to see, and checks that it names this system and the real browser version, and that the text and the client hints agree. Nobody signs in. |
| `make-linux-icon.js` | Run with `npx electron tools/make-linux-icon.js`. Draws the green dot into `linux-icons/`. |
