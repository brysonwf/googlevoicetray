#!/usr/bin/env bash
# Starts the dot with the desktop and lets the extension in Chrome reach it. Needs python3-pyqt5. Remove: install.sh back
set -eu
here=$(cd "$(dirname "$0")" && pwd); name=io.github.brysonwf.voicedot
start=~/.config/autostart/google-voice-dot.desktop
host=~/.config/google-chrome/NativeMessagingHosts/$name.json
if [ "${1:-}" = back ]; then
  rm -f "$start" "$host"; echo "removed; right-click the dot and choose Quit, and remove the extension in Chrome"; exit 0
fi
mkdir -p "$(dirname "$start")" "$(dirname "$host")"
printf '[Desktop Entry]\nType=Application\nName=Google Voice dot\nExec=/usr/bin/python3 "%s/voice-dot.py"\n' "$here" > "$start"
cat > "$host" <<EOF
{ "name": "$name", "description": "Google Voice dot", "path": "$here/chrome-host.py", "type": "stdio",
  "allowed_origins": ["chrome-extension://acaihinndobfbknhbeficfogiihhbbpp/"] }
EOF
echo "installed: the dot starts at the next sign-in"
echo "In Chrome: chrome://extensions, Developer mode on, Load unpacked, pick $here/extension"
