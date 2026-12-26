---
name: open-items
description: Unfinished or unverified work in googlevoicetray, as of 2026-12-26
metadata:
  type: project
---
Finished work and the reasons behind it are in [[project]]. Claude cannot sign in to Google Voice, so checks on real threads need
the owner.

- **Linux window from `icon-redraw`** (merged 2026-12-26): not tested on Linux since the merge. On Windows the redraw and sign-in changes
  were tested signed out with an empty profile; signed in is not tested.
- **Unread green is off on Windows**: the code asks for #00C853, but Electron reads the bytes as blue-green-red and draws #53C800, a
  yellower green (seen 2026-12-26). Show the owner both greens before changing it.
- **Chat dot on a real unread chat** (since 2026-11-01): with nothing unread it is correctly grey; green is not verified. When a
  chat arrives, run `tools/inspect-unread.js` to see Chat's real label.
- **Unread threads at the top of the Voice list** (2026-10-21, 2a39dcb): not tested on the real site. The selectors in `customCSS`
  (`main.js`) are a best guess. If nothing moves, inspect an unread thread in DevTools and fix them.
- **Attachment viewer** (2026-11-01): tested only with a fake picture and viewer. If Voice opens attachments another way (new
  window, smaller overlay), adjust `VIEWER_SHARE` or the detection in `preload.js`.
- **GitHub release**: the repo has no tags, so no release with `GoogleVoiceTray.exe` yet. Once there is one, point the altbryson.com
  demo's "Get it on GitHub" links at it; they open the repo page now.
