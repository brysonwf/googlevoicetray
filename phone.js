// Linux phones (Phosh, Plasma Mobile): a regular app icon instead of a tray, and voicemail notifications
// (Bryson 2026-12-17: "install Google voice tray on Linux" (the Surface Duo), "It can be a reg icon",
// "I just want to be able to see voicemail notifications").
// - No tray to click there, so the window shows at launch; opening the app again brings it back (main.js
//   'second-instance'). It adds itself to ~/.config/autostart so it keeps watching after a reboot.
// - On every Linux desktop: a notification when the unread voicemail count goes up; tapping it opens Voicemail.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Notification } = require('electron');

const PHONE_SHELLS = /phosh|plasma-mobile|plasmamobile|gnome-mobile/i;
let lastVoicemail = null;           // null until the first count: no alert for voicemails already there at start
let openTab = null;

function isPhone() {
  if (process.platform !== 'linux') return false;
  const desk = `${process.env.XDG_CURRENT_DESKTOP || ''}:${process.env.XDG_SESSION_DESKTOP || ''}`;
  return PHONE_SHELLS.test(desk) || process.argv.includes('--show') || process.env.GVT_SHOW === '1';
}

function autostart() {
  const dir = path.join(os.homedir(), '.config', 'autostart');
  const file = path.join(dir, 'google-voice-tray.desktop');
  if (fs.existsSync(file)) return;
  const exec = process.env.APPIMAGE || process.execPath;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, `[Desktop Entry]\nType=Application\nName=Google Voice Tray\nExec="${exec}" --hidden\n` +
    'X-GNOME-Autostart-enabled=true\n');
}

function start(win, open) {
  openTab = open;
  if (!win || !isPhone()) return;
  win.setAlwaysOnTop(false);          // a phone shell manages the screen itself
  win.setResizable(true);             // let the shell size it to the screen
  try { autostart(); } catch (e) { console.error('autostart:', e.message); }
  if (process.argv.includes('--hidden')) return;      // started at login: just watch
  if (win.webContents.isLoading()) win.once('ready-to-show', () => win.show());
  else win.show();
}

// Called with every unread voicemail count; returns it (main.js keeps it as previousVoicemailCount).
function voicemail(count) {
  const more = lastVoicemail !== null && count > lastVoicemail;
  if (process.platform === 'linux' && more && Notification.isSupported()) {
    const body = `Google Voice: ${count} unread voicemail${count > 1 ? 's' : ''}`;
    const n = new Notification({ title: 'New voicemail', body, urgency: 'normal' });
    n.on('click', () => openTab && openTab('voicemail'));
    n.show();
  }
  lastVoicemail = count;
  return count;
}

module.exports = { start, isPhone, voicemail };
