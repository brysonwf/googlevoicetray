// Window sizes the page asks for: dragging the top edge, and growing to fit a clicked photo or video.
const { BrowserWindow, ipcMain, screen } = require('electron');

const MOBILE_VIEWPORT = { width: 375, height: 667 };
const MIN_WINDOW_HEIGHT = 320;
const topResizeStates = new Map();

ipcMain.on('top-resize-start', (event, screenY) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window || window.isDestroyed()) return;

  const bounds = window.getBounds();
  topResizeStates.set(window.id, {
    startScreenY: screenY,
    startY: bounds.y,
    startHeight: bounds.height
  });
});

ipcMain.on('top-resize-move', (event, screenY) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  const resizeState = window && topResizeStates.get(window.id);
  if (!resizeState || window.isDestroyed()) return;

  const delta = screenY - resizeState.startScreenY;
  const height = Math.max(MIN_WINDOW_HEIGHT, resizeState.startHeight - delta);
  const y = resizeState.startY + resizeState.startHeight - height;
  window.setBounds({ y, height }, false);
});

ipcMain.on('top-resize-end', (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window) topResizeStates.delete(window.id);
});

// Clicking a photo/video attachment grows the window to fit it (up to 95% of
// the screen, centred); when the viewer closes, the window goes back to its
// earlier size and spot. preload.js decides when a viewer is open.
const attachmentRestoreBounds = new Map();

ipcMain.on('attachment-open', (event, mediaWidth, mediaHeight) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window || window.isDestroyed()) return;

  const before = window.getBounds();
  if (!attachmentRestoreBounds.has(window.id)) attachmentRestoreBounds.set(window.id, before);

  const area = screen.getDisplayMatching(before).workArea;
  const maxW = Math.round(area.width * 0.95);
  const maxH = Math.round(area.height * 0.95);
  // Fit the media's shape inside the screen; unknown sizes get the full 95%.
  let width = maxW;
  let height = maxH;
  if (mediaWidth > 0 && mediaHeight > 0) {
    const scale = Math.min(maxW / mediaWidth, maxH / mediaHeight);
    width = Math.round(mediaWidth * scale);
    height = Math.round(mediaHeight * scale);
  }
  width = Math.max(width, MOBILE_VIEWPORT.width);
  height = Math.max(height, MOBILE_VIEWPORT.height);

  window.setBounds({
    x: area.x + Math.round((area.width - width) / 2),
    y: area.y + Math.round((area.height - height) / 2),
    width,
    height
  }, false);
});

function restoreAfterAttachment(window) {
  if (!window || window.isDestroyed()) return;
  const before = attachmentRestoreBounds.get(window.id);
  attachmentRestoreBounds.delete(window.id);
  if (before) window.setBounds(before, false);
}

ipcMain.on('attachment-close', (event) => {
  restoreAfterAttachment(BrowserWindow.fromWebContents(event.sender));
});

module.exports = { MOBILE_VIEWPORT, restoreAfterAttachment };
