// Starts the app and prints who it says it is, to Google Voice's page and in its requests, then checks that this agrees with this computer.
// Run on a desktop: npx electron tools/check-identity.js      (an empty profile of its own; nobody signs in)
const { app } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'gvt-identity-')));
const SYSTEM = { win32: ['Windows NT', 'Windows'], darwin: ['Macintosh', 'macOS'], linux: ['Linux', 'Linux'] }[process.platform];
const MAJOR = process.versions.chrome.split('.')[0];
const PAGE = `(async () => ({ text: navigator.userAgent, platform: navigator.platform, hints: navigator.userAgentData && {
  brands: navigator.userAgentData.brands, mobile: navigator.userAgentData.mobile,
  ...await navigator.userAgentData.getHighEntropyValues(['platform', 'architecture', 'fullVersionList']) } }))()`;

function verdict(headers, page) {
  const brands = page.hints ? page.hints.brands.map((b) => `${b.brand} ${b.version}`) : [];
  const sent = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]));
  return {
    'header and page say the same': sent['user-agent'] === page.text,
    'names this system': page.text.includes(SYSTEM[0]) && page.hints?.platform === SYSTEM[1],
    'real browser version': page.text.includes(`Chrome/${MAJOR}.`) && brands.includes(`Chromium ${MAJOR}`),
    'request hints agree': (sent['sec-ch-ua'] || '').includes(`"Chromium";v="${MAJOR}"`) && sent['sec-ch-ua-platform'] === `"${SYSTEM[1]}"`,
    'desktop, not phone': page.hints?.mobile === false && sent['sec-ch-ua-mobile'] === '?0'
  };
}

app.on('browser-window-created', (_event, window) => {
  let headers = {};
  window.webContents.session.webRequest.onSendHeaders({ urls: ['https://*/*'] }, (request) => {
    // Electron leaves the hints out when it opens a page and sends them with what the page loads: keep the first request that has them.
    const hinted = (sent) => Object.keys(sent).some((name) => name.toLowerCase() === 'sec-ch-ua');
    if (!headers['User-Agent'] || (!hinted(headers) && hinted(request.requestHeaders))) headers = request.requestHeaders;
  });
  window.webContents.once('did-finish-load', async () => {
    const page = await window.webContents.executeJavaScript(PAGE);
    const checks = verdict(headers, page);
    console.log(JSON.stringify({ computer: `${process.platform} ${process.arch}`, page, headers, checks }, null, 2));
    app.exit(Object.values(checks).every(Boolean) ? 0 : 1);
  });
});
setTimeout(() => { console.error('no page after 40 seconds'); app.exit(2); }, 40000);
require('../main.js');
