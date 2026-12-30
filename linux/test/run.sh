#!/usr/bin/env bash
# Tests the dot from end to end with a made-up Google Voice page, in an invisible desktop and an empty Chrome profile of its own.
# Nothing reaches your windows, your Chrome or Google. Logs land in the folder given (default: a new one in /tmp).
# Needs kwin_wayland, plasmashell, google-chrome and node.
set -eu
here=$(cd "$(dirname "$0")" && pwd); out=${1:-$(mktemp -d)}; work=$(mktemp -d); mkdir -p "$out"
stop_all() {              # whatever still runs in the invisible desktop
  for env in /proc/[0-9]*/environ; do
    if tr '\0' '\n' < "$env" 2> /dev/null | grep -qx "XDG_RUNTIME_DIR=$work/run"; then
      pid=${env#/proc/}; pid=${pid%/environ}; [ "$pid" = $$ ] || kill -9 "$pid" 2> /dev/null || true
    fi
  done
  sleep 1
}
trap 'stop_all 2> /dev/null; umount -l "$work/run/doc" 2> /dev/null || true; rm -rf "$work"' EXIT
mkdir -p "$work"/{run,home,bin,chrome/NativeMessagingHosts}; chmod 700 "$work/run"
HOME="$work/home" "$here/../install.sh" > /dev/null
cp "$work"/home/.config/google-chrome/NativeMessagingHosts/* "$work/chrome/NativeMessagingHosts/"
rm -r "$work/home/.config/autostart"
printf '#!/bin/sh\nexec /usr/bin/google-chrome --user-data-dir="%s" --no-first-run "$@"\n' "$work/chrome" > "$work/bin/google-chrome"
chmod +x "$work/bin/google-chrome"
export HOME="$work/home" XDG_RUNTIME_DIR="$work/run" PATH="$work/bin:$PATH" OUT="$out" WORK="$work" HERE="$here"
export QT_QPA_PLATFORM=wayland XDG_CURRENT_DESKTOP=KDE KDE_SESSION_VERSION=5 LIBGL_ALWAYS_SOFTWARE=1
unset DISPLAY WAYLAND_DISPLAY DBUS_SESSION_BUS_ADDRESS XDG_CONFIG_HOME XDG_CACHE_HOME XDG_DATA_HOME
timeout 170 dbus-run-session -- bash -c '
  # kded5 knows the icons by the clock. It goes first and without a screen: started later, it restarts the screen.
  QT_QPA_PLATFORM=offscreen KDE_FULL_SESSION=true kded5 > "$OUT/kded.log" 2>&1 & kded=$!
  sleep 5
  kwin_wayland --virtual --width 1280 --height 800 --socket wayland-test > "$OUT/kwin.log" 2>&1 & kwin=$!
  sleep 3; export WAYLAND_DISPLAY=wayland-test; dbus-update-activation-environment WAYLAND_DISPLAY
  plasmashell > "$OUT/plasma.log" 2>&1 & shell=$!
  sleep 8
  KDE_FULL_SESSION=true /usr/bin/python3 "$HERE/../voice-dot.py" > "$OUT/dot.log" 2>&1 & dot=$!
  code=0; DOT_PID=$dot node "$HERE/drive.js" || code=$?
  kill $dot $shell $kded $kwin; exit $code' 2> "$out/desktop.log"
