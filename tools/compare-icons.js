// Draws the tray icons of several versions in one picture and checks the pixels that really come out.
// Usage: npx electron tools/compare-icons.js <out.png> "Old=old-main.js" "New=icons.js" ...
// A version is an icons.js, or a main.js from before 2026-12-27 (it drew the icons itself). The checks run on the icons.js ones.
// It runs only the icon functions: no tray, no Google pages, no profile.
const { app, BrowserWindow, nativeImage } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ICONS = { createDynamicIcon: 'Messages', createTriangleIcon: 'Voicemail', createChatIcon: 'Google Chat' };
const NAMES = Object.keys(ICONS);
const NOTHING_NEW = process.platform === 'linux' ? [0xFF, 0xFF, 0xFF] : [0x80, 0x80, 0x80];
const COLORS = { 0: NOTHING_NEW, 3: [0x00, 0xC8, 0x53] };
const WINDOWS = { 16: '100%', 24: '150%', 32: '200%' };
const LINUX = 128;
const BARS = ['#1b1e25', '#eff0f1'];
const args = process.argv.slice(process.argv.findIndex((a) => /compare-icons\.js$/.test(a)) + 1);
const outFile = path.resolve(args[0]);

function load(arg) {
  const [title, file] = arg.split('=');
  const src = fs.readFileSync(file, 'utf8').replace(/\r/g, '');
  if (!/^function createDynamicIcon\(/m.test(src)) return { title, drawn: true, icons: require(path.resolve(file)) };
  const grab = (name) => (src.match(new RegExp(`^function ${name}\\([\\s\\S]*?^}`, 'm')) || [''])[0];
  const code = ['paintPixel', ...NAMES].map(grab).join('\n');
  return { title, drawn: false, icons: new Function('nativeImage', `${code}; return { ${NAMES} };`)(nativeImage) };
}

// The box around the pixels that are at least half covered, the clear corners, and any color that is off.
function measure(image, size, want) {
  const raw = image.toBitmap();
  const at = (x, y) => [...raw.subarray((y * size + x) * 4, (y * size + x) * 4 + 4)];
  const seen = { x0: size, y0: size, x1: -1, y1: -1, smooth: 0, wrong: 0 };
  for (let i = 0; i < size * size; i++) {
    const [x, y] = [i % size, Math.floor(i / size)];
    const [b, g, r, a] = at(x, y);
    if (a > 0 && a < 255) seen.smooth++;
    if ([r, g, b].some((v, n) => Math.abs(v - want[n] * a / 255) > 1)) seen.wrong++;
    if (a >= 128) Object.assign(seen, { x0: Math.min(seen.x0, x), y0: Math.min(seen.y0, y), x1: Math.max(seen.x1, x), y1: Math.max(seen.y1, y) });
  }
  const corners = [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]].every(([x, y]) => at(x, y)[3] === 0);
  return { ...seen, corners, width: seen.x1 - seen.x0 + 1, height: seen.y1 - seen.y0 + 1 };
}

function check({ title, icons }) {
  let ok = true;
  for (const size of [...Object.keys(WINDOWS).map(Number), LINUX]) {
    for (const count of [0, 3]) {
      const found = NAMES.map((n) => measure(icons[n](count, size), size, COLORS[count]));
      const good = found.every((f) => f.corners && !f.wrong);
      ok = ok && good;
      const boxes = found.map((f, i) => `${ICONS[NAMES[i]]} ${f.width}x${f.height}`).join(', ');
      console.log(`${title}, ${size} px, ${count ? 'unread' : 'nothing new'}: ${boxes}: ${good ? 'colors and corners ok' : 'WRONG'}`);
    }
  }
  return ok;
}

const img = (v, n, count, size, shown) =>
  `<img style="width:${shown}px;height:${shown}px" src="${v.icons[n](count, size).toDataURL()}">`;

const bars = (v, size, shown) => BARS.map((color) => [0, 3].map((count) =>
  `<div class="bar" style="background:${color}">${NAMES.map((n) => img(v, n, count, size, shown)).join('')}</div>`).join('')).join('');

function column(v) {
  const mixed = (size, shown) => BARS.map((color) => `<div class="bar" style="background:${color}">${NAMES.map((n, i) =>
    img(v, n, i === 1 ? 0 : 3, size, shown)).join('')}</div>`).join('');
  const small = Object.entries(WINDOWS).map(([size, scale]) =>
    `<div class="row"><span>${scale}</span>${mixed(Number(size), Number(size))}</div>`).join('');
  return `<section><h2>${v.title}</h2><h3>In the bar</h3><div class="row">${bars(v, LINUX, 44)}</div>
    <h3>Close up: messages, voicemail, chat</h3>${mixed(LINUX, 112)}<h3>Windows tray, real size</h3>${small}</section>`;
}

const CSS = `body{margin:0;padding:28px 32px;font:16px Segoe UI,sans-serif;background:#fff;color:#111}h1{margin:0 0 18px;font-size:28px}
  main{display:flex;gap:20px}section{width:460px;border:1px solid #ccc;border-radius:12px;padding:16px 18px}h2{margin:0;font-size:22px}
  h3{margin:18px 0 8px;font-size:15px}.row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0}.row span{width:44px;font-size:13px}
  .bar{display:inline-flex;gap:12px;padding:10px 14px;border-radius:8px;border:1px solid #bbb;margin-bottom:6px}img{display:block}`;

async function picture(versions) {
  const width = versions.length * 518 + 44;
  const options = { width, height: 940, useContentSize: true, show: false, webPreferences: { offscreen: true } };
  const win = new BrowserWindow(options);
  const page = path.join(app.getPath('userData'), 'sheet.html');
  fs.writeFileSync(page, `<meta charset="utf8"><style>${CSS}</style><h1>Google Voice Tray icons</h1><main>${versions.map(column).join('')}</main>`);
  await win.loadFile(page);
  await new Promise((done) => setTimeout(done, 800));
  fs.writeFileSync(outFile, (await win.webContents.capturePage()).toPNG());
}

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'compare-icons-')));
app.whenReady().then(async () => {
  const versions = args.slice(1).map(load);
  const ok = versions.filter((v) => v.drawn).map(check).every(Boolean);
  console.log('this screen: tray picture', versions.filter((v) => v.drawn).map((v) => v.icons.pictureSize()).join(', '), 'px');
  await picture(versions);
  app.exit(ok ? 0 : 1);
}).catch((error) => { console.error(error); app.exit(2); });
