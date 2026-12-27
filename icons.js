// The tray icons, drawn in code: a speech bubble for messages, a tape with two reels for voicemail, two bubbles for Google Chat.
// Grey (Linux: white) with nothing unread, green with something unread, clear everywhere else. All three fill the same box.
const { nativeImage, screen } = require('electron');

const GREY = [0x80, 0x80, 0x80];
const WHITE = [0xFF, 0xFF, 0xFF];
const GREEN = [0x00, 0xC8, 0x53];
// Linux bars show their own signs in white. Not taken from the desktop's light or dark setting: the bar can differ from it.
const NOTHING_NEW = process.platform === 'linux' ? WHITE : GREY;
const TRAY = 16;          // the size of a tray icon on a screen at 100%
const LARGE = 128;        // Linux takes one picture and scales it to its bar, so it gets a large one
const FINE = 8;           // each pixel is checked at 8 x 8 points, which gives the smooth edges

// Is this point inside the shape? x and y run from 0 to 1 across the icon's box, y downwards.
const inBox = (x, y, [x0, y0, x1, y1], r) => {
  const dx = Math.max(x0 + r - x, x - (x1 - r), 0);
  const dy = Math.max(y0 + r - y, y - (y1 - r), 0);
  return dx * dx + dy * dy <= r * r;
};
const inRing = (x, y, cx, cy) => {
  const d = Math.hypot(x - cx, y - cy);
  return d <= 0.22 && d >= 0.1;
};
const inReels = (x, y) => inRing(x, y, 0.29, 0.47) || inRing(x, y, 0.71, 0.47) ||
  (y >= 0.58 && y <= 0.69 && x >= 0.29 && x <= 0.71);
// A speech bubble: a rounded box with a tail, pointing down on the left or the right.
const inBubble = (x, y, box, tailX, dir) => inBox(x, y, box, 0.15) ||
  (y >= box[3] - 0.02 && y <= box[3] + 0.2 && (x - tailX) * dir >= 0 && (x - tailX) * dir <= box[3] + 0.2 - y);

const FRONT = [0.3, 0.32, 1, 0.8];
const nearFront = (x, y) => inBox(x, y, [FRONT[0] - 0.08, FRONT[1] - 0.08, 1.1, 0.9], 0.2);
const SHAPES = {
  // messages: a speech bubble with two lines of text
  messages: (x, y) => inBubble(x, y, [0, 0, 1, 0.8], 0.18, 1) &&
    !inBox(x, y, [0.2, 0.2, 0.8, 0.33], 0.05) && !inBox(x, y, [0.2, 0.46, 0.62, 0.59], 0.05),
  // voicemail: the two tape reels, cut out of a cassette so it is as large as the other two
  voicemail: (x, y) => inBox(x, y, [0, 0.06, 1, 0.94], 0.15) && !inReels(x, y),
  // chat: two speech bubbles
  chat: (x, y) => inBubble(x, y, FRONT, 0.84, -1) || (inBubble(x, y, [0, 0, 0.74, 0.5], 0.12, 1) && !nearFront(x, y))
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

function draw(shape, color, size) {
  const image = nativeImage.createFromBuffer(pixels(SHAPES[shape], color, size), { width: size, height: size });
  if (process.platform === 'darwin') {      // the Mac picks the picture that fits the screen
    const width = size * 2;
    image.addRepresentation({ scaleFactor: 2, width, height: width, buffer: pixels(SHAPES[shape], color, width) });
  }
  return image;
}

const trayColor = (count) => (count > 0 ? GREEN : NOTHING_NEW);

module.exports = {
  createDynamicIcon: (count, size = pictureSize()) => draw('messages', trayColor(count), size),
  createTriangleIcon: (count, size = pictureSize()) => draw('voicemail', trayColor(count), size),
  createChatIcon: (count = 0, size = pictureSize()) => draw('chat', trayColor(count), size),
  createWindowIcon: () => draw('messages', GREY, pictureSize(TRAY * 2)),
  pictureSize
};
