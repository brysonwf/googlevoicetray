---
name: open-items
description: Unfinished or unverified work in googlevoicetray, as of 2026-12-25
metadata:
  type: project
---
Finished work and the reasons behind it are in [[project]]. Claude cannot sign in to Google Voice, so checks on real threads need
the owner.

- **Merge branch `icon-redraw`** (pushed 2026-12-22, not in main): redraws a tray icon only when its count changes, gives Linux a
  normal window with a title bar, and opens the sign-in page when signed out. Then rebuild `GoogleVoiceTray.exe` (last built
  2026-12-17) and update the window notes in `project.md` and `readme.md` for Linux.
- **Chat dot on a real unread chat** (since 2026-11-01): with nothing unread it is correctly grey; green is not verified. When a
  chat arrives, run `tools/inspect-unread.js` to see Chat's real label.
- **Unread threads at the top of the Voice list** (2026-10-21, 2a39dcb): not tested on the real site. The selectors in `customCSS`
  (`main.js`) are a best guess. If nothing moves, inspect an unread thread in DevTools and fix them.
- **Attachment viewer** (2026-11-01): tested only with a fake picture and viewer. If Voice opens attachments another way (new
  window, smaller overlay), adjust `VIEWER_SHARE` or the detection in `preload.js`.
- **GitHub release**: the repo has no tags, so no release with `GoogleVoiceTray.exe` yet. Once there is one, point the altbryson.com
  demo's "Get it on GitHub" links at it; they open the repo page now.
