---
name: open-items
description: Pending, uncommitted or undeployed work in googlevoicetray as of 2026-10-12
metadata:
  type: project
---
State on 2026-10-12:
- No GitHub release with GoogleVoiceTray.exe has been published yet, so the altbryson demo's "Get it on GitHub" links go to the repo page. Once a release exists, point those links (`GVT_REPO` in altbryson's public/index.html) at it.
- 2026-10-28 (Bryson note): clicking a tray icon should force an immediate check for unread messages so the green dot
  clears faster. 2026-11-01 (branch `click-refresh-unread`, untested on the real sites): each tray click now runs the
  page's `window.__gvtCheckUnread()` immediately, and both windows set `backgroundThrottling: false`. That second
  change is likely the real fix, because Chromium was throttling the 1 s poller while the windows were hidden. The
  same change wires up `chatUnreadPollerScript`, which had never been injected, so the Chat dot never changed before.
  Merged and built (8316c40). The bare `[aria-label*="unread" i]` selector did leave the Chat dot always green.
  `tools/inspect-unread.js` showed it matching Chat's permanent "Unread" filter switch, "Toggle unread filter" and 24
  hidden "Mark as unread" buttons. Fixed 2026-11-01: the check now skips those controls and counts only labels like "3
  unread" or "unread messages", plus a "(N)" in the page title. On the live page with nothing unread, the old code
  reported 1 and the new code reports 0. NOT yet verified that it turns green on a real unread chat; the next time one
  arrives, run the probe to see Chat's real unread label. Bryson keeps notes in `brysonnotes.txt` files. Leave them in
  place; never delete them without his yes.
- 2026-11-01 (Bryson: "all the time i get in there and start typing and all it ever does it archive my thread"): preload.js blocks Voice's single-key shortcuts outside text fields and moves focus to a visible message box instead. Live-tested with `tools/test-hotkeys-attachments.js` (a real key press never reached the page).
- 2026-11-01 (Bryson: "when an attachment is clicked the window needs to fullscreen that attchment and get larger to
  fit"): clicking a photo/video ≥60px grows the Voice window to fit it (95% of the screen, centred), and it restores
  when no image/video covers ≥40% of the window or when the window hides (`attachment-open`/`attachment-close` IPC in
  main.js). Live-tested only with a fake picture and viewer (375x667 → 3210x2006 → 375x667). Claude can't open his
  threads, so it's unverified against Voice's real attachment viewer. If Voice opens attachments differently (new
  window, smaller overlay), adjust `VIEWER_SHARE` / the detection in preload.js.
- 2026-10-21 (c293468, pushed, untested against the real site): `customCSS` in main.js snaps unread conversations to
  the top of the Voice list (flex column + `order: -1` via `:has()`). The selectors (gv-thread-item /
  role=listitem|option, `.unread` or an "Unread" aria-label) are a best guess: Claude cannot sign in to Google Voice
  to see the real markup. If it does nothing, inspect an unread thread in the app's DevTools and fix the selectors.
  The altbryson demo already lists unread threads first.
