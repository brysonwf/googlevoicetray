# tools

| Script | What it does |
|---|---|
| `check-injected.js main.js` | Syntax-checks the poller scripts `main.js` injects into the Voice and Chat pages (`node --check` can't see inside them). |
| `inspect-unread.js [port] [main.js]` | With the app started as `npx electron . --remote-debugging-port=9333`, lists every element on the live Voice/Chat pages whose label mentions "unread". Given `main.js`, it also dry-runs that file's pollers on the live pages and prints what they'd send to the tray, without changing the tray. It reads labels and titles only, not message text. |
| `test-hotkeys-attachments.js [port]` | With the app started as `npx electron . --remote-debugging-port=9333`, checks on the live Voice page that single-key shortcuts are blocked and that clicking a (fake) attachment grows the window and restores it afterwards. Touches no conversations. |
| `compare-icons.js <out.png> "Old=old-main.js" "New=icons.js"` | Run with `npx electron tools/compare-icons.js ...`. Give each label a space (`"1. Old=..."`): Electron refuses arguments that look like a web address. Draws the tray icons of several versions side by side and checks size, colors and clear corners at 16, 24, 32 and 128 px. Opens no tray and no Google page. |
| `fake-tray-bar.py` | Linux only: a pretend tray bar that prints the size and colors of the icons the app really sends. How to run it: top of the file. |
