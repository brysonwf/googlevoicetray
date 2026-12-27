// The tray icons, drawn in code: a circle for messages, an upside-down triangle for voicemail, a square for Google Chat.
// Grey with nothing unread, green with something unread, clear everywhere else. All three fill the same box.
const { nativeImage, screen } = require('electron');

const GREY = [0x80, 0x80, 0x80];
const GREEN = [0x00, 0xC8, 0x53];
const TRAY = 16;          // the size of a tray icon on a screen at 100%
const LARGE = 128;        // Linux takes one picture and scales it to its bar, so it gets a large one
const FINE = 8;           // each pixel is checked at 8 x 8 points, which gives the smooth edges

// Is this point inside the shape? x and y run from 0 to 1 across the icon's box, y downwards.
const SHAPES = {
  circle: (x, y) => (x - 0.5) ** 2 + (y - 0.5) ** 2 <= 0.25,
  triangle: (x, y) => Math.abs(x - 0.5) <= (1 - y) / 2,
  square: () => true
};

// How much of this pixel the shape covers, from 0 to 1.
function coverage(inside, px, py, box) {
  let hits = 0;
  for (let i = 0; i < FINE * FINE; i++) {
    const x = (px + (i % FINE + 0.5) / FINE) / box;
    const y = (py + (Math.floor(i / FINE) + 0.5) / FINE) / box;
    if (inside(x, y)) hits++;
  }
  return hits / (FINE * FINE);
}

// Electron reads raw icon pixels as blue, green, red, alpha, with the colors already multiplied by the alpha.
function paintPixel(buffer, idx, [r, g, b], alpha) {
  [b, g, r].forEach((value, i) => { buffer[idx + i] = Math.round(value * alpha / 255); });
  buffer[idx + 3] = alpha;
}

// The margin is a whole number of pixels, so straight sides stay sharp at every size.
function pixels(inside, color, size) {
  const buffer = Buffer.alloc(size * size * 4);
  const margin = Math.max(1, Math.round(size / 16));
  const box = size - 2 * margin;
  for (let y = 0; y < box; y++) {
    for (let x = 0; x < box; x++) {
      const alpha = Math.round(coverage(inside, x, y, box) * 255);
      paintPixel(buffer, ((y + margin) * size + x + margin) * 4, color, alpha);
    }
  }
  return buffer;
}

// Windows: as many pixels as the main screen's scale asks for (16, 24, 32), so nothing is stretched.
function pictureSize(size = TRAY) {
  if (process.platform === 'linux') return LARGE;
  if (process.platform === 'darwin') return size;
  return Math.round(size * screen.getPrimaryDisplay().scaleFactor);
}

function draw(shape, unread, size) {
  const color = unread ? GREEN : GREY;
  const image = nativeImage.createFromBuffer(pixels(SHAPES[shape], color, size), { width: size, height: size });
  if (process.platform === 'darwin') {      // the Mac picks the picture that fits the screen
    const width = size * 2;
    image.addRepresentation({ scaleFactor: 2, width, height: width, buffer: pixels(SHAPES[shape], color, width) });
  }
  return image;
}

module.exports = {
  createDynamicIcon: (count, size = pictureSize()) => draw('circle', count > 0, size),
  createTriangleIcon: (count, size = pictureSize()) => draw('triangle', count > 0, size),
  createChatIcon: (count = 0, size = pictureSize()) => draw('square', count > 0, size),
  createWindowIcon: () => draw('circle', false, pictureSize(TRAY * 2)),
  pictureSize
};
