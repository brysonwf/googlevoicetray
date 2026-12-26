// Draws the tray icons of two versions of main.js side by side in one picture, and checks the colors that really come out.
// Usage: npx electron tools/compare-icons.js <before main.js> <after main.js> <out.png>
// It runs only the icon functions: no tray, no Google pages, no profile.
const { app, BrowserWindow, nativeImage } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ICONS = { createDynamicIcon: 'Messages', createTriangleIcon: 'Voicemail', createChatIcon: 'Google Chat' };
const NAMES = Object.keys(ICONS);
const WANTED = { 0: '#808080', 3: '#00C853' };
const [beforeFile, afterFile, outFile] = process.argv.slice(-3).map((f) => path.resolve(f));

function loadIcons(file) {
  const src = fs.readFileSync(file, 'utf8').replace(/\r/g, '');
  const grab = (name) => (src.match(new RegExp(`^function ${name}\\([\\s\\S]*?^}`, 'm')) || [''])[0];
  const code = ['paintPixel', ...NAMES].map(grab).join('\n');
  return new Function('nativeImage', `${code}; return { ${NAMES} };`)(nativeImage);
}

const img = (icons, name, count, size) =>
  `<img data-want="${WANTED[count]}" data-name="${ICONS[name]} ${count ? 'unread' : 'read'}"
    style="width:${size}px;height:${size}px" src="${icons[name](count).toDataURL()}">`;

function bar(icons, count, color) {
  return `<div class="bar" style="background:${color}">${NAMES.map((n) => img(icons, n, count, 16)).join('')}</div>`;
}

function side(icons, title) {
  const rows = [[0, 'Nothing unread'], [3, 'Unread']].map(([count, text]) =>
    `<div class="row"><span>${text}</span>${bar(icons, count, '#202020')}${bar(icons, count, '#eeeeee')}</div>`);
  const large = [0, 3].map((count) => `<div class="big">${NAMES.map((n) =>
    `<figure>${img(icons, n, count, 160)}<figcaption>${ICONS[n]}</figcaption></figure>`).join('')}</div>`);
  return `<section><h2>${title}</h2><h3>Tray size (16 px)</h3>${rows.join('')}<h3>Large</h3>${large.join('')}</section>`;
}

const CSS = `body{margin:0;padding:28px 32px;font:16px Segoe UI,sans-serif;background:#fff;color:#111;width:1236px}
  h1{margin:0 0 18px;font-size:26px}main{display:flex;gap:24px}section{flex:1;border:1px solid #ccc;border-radius:10px;padding:16px 20px}
  h2{margin:0;font-size:21px}h3{margin:16px 0 8px;font-size:15px}.row{display:flex;align-items:center;gap:12px;margin:8px 0}
  .row span{width:120px}.bar{display:flex;gap:12px;padding:12px 16px;border-radius:6px;border:1px solid #bbb}
  img{image-rendering:pixelated;display:block}.big{display:flex;gap:16px;margin-bottom:14px}figure{margin:0}figcaption{font-size:13px}`;

// Runs in the page: the color at the middle of each large icon, as the screen would show it.
const READ_COLORS = `[...document.querySelectorAll('section')].map((s) => [...s.querySelectorAll('.big img')].map((i) => {
  const c = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }).getContext('2d');
  c.drawImage(i, 0, 0, 16, 16);
  const hex = [...c.getImageData(8, 7, 1, 1).data].slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('');
  return { name: i.dataset.name, want: i.dataset.want, got: '#' + hex.toUpperCase() };
}))`;

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'compare-icons-')));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1300, height: 760, useContentSize: true, show: false, webPreferences: { offscreen: true } });
  const page = path.join(app.getPath('userData'), 'sheet.html');
  fs.writeFileSync(page, `<meta charset="utf8"><style>${CSS}</style><h1>Google Voice Tray icons</h1>
    <main>${side(loadIcons(beforeFile), 'Before')}${side(loadIcons(afterFile), 'After')}</main>`);
  await win.loadFile(page);
  const [before, after] = await win.webContents.executeJavaScript(READ_COLORS);
  after.forEach((a, i) => console.log(`${a.name}: before ${before[i].got}, after ${a.got}, wanted ${a.want}`));
  await new Promise((done) => setTimeout(done, 800));
  fs.writeFileSync(outFile, (await win.webContents.capturePage()).toPNG());
  app.exit(after.every((a) => a.got === a.want) ? 0 : 1);
}).catch((error) => { console.error(error); app.exit(2); });
