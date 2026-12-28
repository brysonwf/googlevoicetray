// The tray icon, drawn in code: a plain round dot, as in the first version. Grey with nothing unread, green with something
// unread, clear around it. The same on every system.
const { nativeImage, screen } = require('electron');

const GREY = [0x80, 0x80, 0x80];
const GREEN = [0x00, 0xC8, 0x53];
const TRAY = 16;          // the size of a tray icon on a screen at 100%
const LARGE = 128;        // Linux takes one picture and scales it to its bar, so it gets a large one
const FINE = 8;           // each pixel is checked at 8 x 8 points, which gives the smooth edges

// Is this point inside the dot? x and y run from 0 to 1 across the picture, which the dot fills.
const inDot = (x, y) => Math.hypot(x - 0.5, y - 0.5) <= 0.5;

// How much of this pixel the dot covers, from 0 to 1.
function coverage(px, py, size) {
  let hits = 0;
  for (let i = 0; i < FINE * FINE; i++) {
    const x = (px + (i % FINE + 0.5) / FINE) / size;
    const y = (py + (Math.floor(i / FINE) + 0.5) / FINE) / size;
    if (inDot(x, y)) hits++;
  }
  return hits / (FINE * FINE);
}

// Electron reads raw icon pixels as blue, green, red, alpha, with the colors already multiplied by the alpha.
function paintPixel(buffer, idx, [r, g, b], alpha) {
  [b, g, r].forEach((value, i) => { buffer[idx + i] = Math.round(value * alpha / 255); });
  buffer[idx + 3] = alpha;
}

function pixels(color, size) {
  const buffer = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    paintPixel(buffer, i * 4, color, Math.round(coverage(i % size, Math.floor(i / size), size) * 255));
  }
  return buffer;
}

// Windows: as many pixels as the main screen's scale asks for (16, 24, 32), so nothing is stretched.
function pictureSize(size = TRAY) {
  if (process.platform === 'linux') return LARGE;
  if (process.platform === 'darwin') return size;
  return Math.round(size * screen.getPrimaryDisplay().scaleFactor);
}

function draw(color, size) {
  const image = nativeImage.createFromBuffer(pixels(color, size), { width: size, height: size });
  if (process.platform === 'darwin') {      // the Mac picks the picture that fits the screen
    const width = size * 2;
    image.addRepresentation({ scaleFactor: 2, width, height: width, buffer: pixels(color, width) });
  }
  return image;
}

module.exports = {
  createDynamicIcon: (count, size = pictureSize()) => draw(count > 0 ? GREEN : GREY, size),
  createWindowIcon: () => draw(GREY, pictureSize(TRAY * 2)),
  pictureSize
};
