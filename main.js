const { app, BrowserWindow, Tray, Menu, ipcMain, screen } = require('electron');
const fs = require('fs');
const path = require('path');
const { createDynamicIcon, createWindowIcon, pictureSize } = require('./icons');
const { customCSS, CHECK_UNREAD_SCRIPT, domPollerScript, navigateScript } = require('./page-scripts');
const { MOBILE_VIEWPORT, restoreAfterAttachment } = require('./window-size');

let mainWindow;
let tray;
let autoOpenEnabled = true;
let previousMessagesCount = 0;
let unreadCountsInitialized = false;
// Windows: a drawer above the tray. Linux: a normal window with a title bar, to move, resize and close.
const WINDOW_STYLE = process.platform === 'linux'
  ? { resizable: true, frame: true, minWidth: 320, minHeight: 480 }
  : { resizable: false, frame: false, alwaysOnTop: true };
const SIGN_IN_URL = 'https://accounts.google.com/ServiceLogin?continue=https%3A%2F%2Fvoice.google.com%2F';
const TASKBAR_CLEARANCE = 8;
const SCREEN_EDGE_CLEARANCE = 12;
// The narrow window keeps a phone-sized viewport but a DESKTOP browser identity: Google Voice's website only places
// calls for desktop browsers (as an iPhone it expects the iOS app, and Call did nothing; Bryson 2026-12-17).
const DESKTOP_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

// Settings from before 2.2.0 also say which of the old icons were on. That is ignored: there is one icon, always.
function loadSettings() {
  try {
    const settings = JSON.parse(fs.readFileSync(getSettingsPath(), 'utf8'));
    autoOpenEnabled = settings.autoOpenEnabled !== false;
  } catch {
    autoOpenEnabled = true;
  }
}

function saveSettings() {
  fs.writeFileSync(getSettingsPath(), JSON.stringify({ autoOpenEnabled }, null, 2));
}

function checkUnreadNow(window) {
  if (!window || window.isDestroyed()) return;
  window.webContents.executeJavaScript(CHECK_UNREAD_SCRIPT).catch(() => {});
}

async function enableMobileDeviceMode(window) {
  const debuggerProtocol = window.webContents.debugger;

  try {
    debuggerProtocol.attach('1.3');
    await updateMobileDeviceMetrics(window);
    await debuggerProtocol.sendCommand('Emulation.setTouchEmulationEnabled', {
      enabled: true,
      maxTouchPoints: 5
    });
  } catch (error) {
    console.warn('Mobile device emulation is unavailable; using the mobile viewport instead.', error.message);
    if (debuggerProtocol.isAttached()) debuggerProtocol.detach();
  }
}

async function updateMobileDeviceMetrics(window) {
  if (!window || window.isDestroyed()) return;

  const debuggerProtocol = window.webContents.debugger;
  if (!debuggerProtocol.isAttached()) return;

  const [width, height] = window.getContentSize();
  await debuggerProtocol.sendCommand('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: true,
    screenWidth: width,
    screenHeight: height,
    positionX: 0,
    positionY: 0
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: MOBILE_VIEWPORT.width,
    height: MOBILE_VIEWPORT.height,
    useContentSize: true,
    ...WINDOW_STYLE,
    show: false,
    autoHideMenuBar: true,
    title: "Google Voice",
    icon: createWindowIcon(),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      partition: 'persist:google_voice_session',
      // Keep the unread poller at full speed while the window is hidden;
      // otherwise Chromium throttles it and the tray dot lags.
      backgroundThrottling: false
    }
  });

  mainWindow.webContents.setUserAgent(DESKTOP_USER_AGENT);
  // Signed out, Google Voice shows its sales page: the sign-in page instead. Once: an account without Voice ends there too.
  mainWindow.webContents.once('did-navigate', (_event, url) => {
    if (new URL(url).hostname === 'workspace.google.com') mainWindow.loadURL(SIGN_IN_URL);
  });
  mainWindow.loadURL('https://voice.google.com/');
  Promise.race([
    enableMobileDeviceMode(mainWindow),
    new Promise((resolve) => setTimeout(resolve, 3000))
  ]).catch((error) => {
    console.warn('Mobile device emulation setup failed:', error.message);
  });

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.insertCSS(customCSS);
    mainWindow.webContents.executeJavaScript(domPollerScript);
  });

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  // Hiding it from the tray while an attachment has it enlarged brings it back
  // normal-sized next time.
  mainWindow.on('hide', () => restoreAfterAttachment(mainWindow));

  mainWindow.on('resize', () => {
    updateMobileDeviceMetrics(mainWindow).catch((error) => {
      console.warn('Mobile viewport resize failed:', error.message);
    });
  });
}

function positionWindowNearTray(window) {
  if (!window || !tray) return;
  if (process.platform === 'linux') return; // a normal window: the desktop places it

  const trayBounds = tray.getBounds();
  const display = screen.getDisplayNearestPoint({
    x: trayBounds.x + Math.round(trayBounds.width / 2),
    y: trayBounds.y + Math.round(trayBounds.height / 2)
  });
  const workArea = display.workArea;
  const [windowWidth, windowHeight] = window.getSize();
  const x = Math.max(
    workArea.x,
    workArea.x + workArea.width - windowWidth - SCREEN_EDGE_CLEARANCE
  );
  const y = Math.max(
    workArea.y,
    workArea.y + workArea.height - windowHeight - TASKBAR_CLEARANCE
  );

  window.setPosition(x, y);
}

function showTab(tab) {
  if (!mainWindow.isVisible()) positionWindowNearTray(mainWindow);
  mainWindow.show();
  mainWindow.focus();
  mainWindow.webContents.executeJavaScript(navigateScript(tab));
}

// A click on the dot: open the window on Messages, or hide it.
function toggleWindow() {
  checkUnreadNow(mainWindow);
  if (mainWindow.isVisible()) mainWindow.hide();
  else showTab('messages');
}

function toggleAutoOpen(menuItem) {
  autoOpenEnabled = menuItem.checked;
  saveSettings();
}

function quitApp() {
  app.isQuitting = true;
  app.quit();
}

function createTray() {
  tray = new Tray(createDynamicIcon(0));
  tray.setToolTip('Google Voice');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Messages', click: () => showTab('messages') },
    { label: 'Open Voicemail', click: () => showTab('voicemail') },
    { type: 'separator' },
    { label: 'Auto-open on new messages', type: 'checkbox', checked: autoOpenEnabled, click: toggleAutoOpen },
    { type: 'separator' },
    { label: 'Quit App', click: quitApp }
  ]));
  tray.on('click', toggleWindow);
}

const plural = (count, one, many) => (count > 0 ? [`${count} ${count === 1 ? one : many}`] : []);

function unreadText(messages, voicemail, calls) {
  const parts = [...plural(messages, 'unread text', 'unread texts'), ...plural(calls, 'missed call', 'missed calls'),
    ...plural(voicemail, 'voicemail', 'voicemails')];
  return parts.length ? `Google Voice: ${parts.join(', ')}` : 'Google Voice';
}

// The page reports its counts every second. The dot is drawn again only when it changes: on Linux every redraw is a new
// picture for the panel and an error in the log.
const shown = {};
function showUnread(messages, voicemail, calls) {
  if (!tray) return;
  const count = messages + voicemail + calls;
  const picture = `${count > 0} at ${pictureSize()}`;      // also drawn again when the screen's scale changes
  if (shown.picture !== picture) tray.setImage(createDynamicIcon(count));
  const text = unreadText(messages, voicemail, calls);
  if (shown.text !== text) tray.setToolTip(text);
  Object.assign(shown, { picture, text });
}

ipcMain.on('update-unread-counts', (event, messagesCount, voicemailCount, callsCount = 0) => {
  const newMessagesReceived = messagesCount > 0 && previousMessagesCount === 0;
  previousMessagesCount = messagesCount;
  require('./phone').voicemail(voicemailCount);

  if (!unreadCountsInitialized) {
    unreadCountsInitialized = true;
  } else if (autoOpenEnabled && newMessagesReceived) {
    showTab('messages');
  }

  showUnread(messagesCount, voicemailCount, callsCount);
});

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    loadSettings();
    createWindow();
    createTray();
    require('./phone').start(mainWindow, showTab);
  });
}

app.on('window-all-closed', (e) => e.preventDefault());
