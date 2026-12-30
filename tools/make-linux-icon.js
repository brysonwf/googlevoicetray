// Draws the Linux app icon, the green dot, into linux-icons/. Run: npx electron tools/make-linux-icon.js
const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const { createDynamicIcon } = require('../icons');

app.whenReady().then(() => {
  const folder = path.join(__dirname, '..', 'linux-icons');
  fs.mkdirSync(folder, { recursive: true });
  [16, 32, 48, 64, 128, 256, 512].forEach((size) => {
    fs.writeFileSync(path.join(folder, `${size}x${size}.png`), createDynamicIcon(1, size).toPNG());
  });
  app.exit(0);
});
