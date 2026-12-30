// Plays the user for run.sh: opens the made-up page through the dot, changes the numbers, clicks, closes, and checks the dot each time.
const { spawn, execFileSync } = require('child_process');
const NAME = 'io.github.brysonwf.voicedot';
const { WORK, HERE } = process.env;
const TAB = (tab) => `<div gv-test-id="sidenav-${tab}">${tab}<span class="mat-badge-content mat-badge-hidden"></span></div>`;
const PAGE = `<!doctype html><title>Pretend Voice</title><body><h1>Made-up page</h1>${['messages', 'calls', 'voicemail'].map(TAB).join('')}`;

const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });
const call = (method, ...args) => execFileSync('gdbus', ['call', '--session', '-d', NAME, '-o', '/', '-m', `${NAME}.${method}`, ...args]).toString();
const state = () => call('State').match(/'(.*)'/)[1];

const chrome = spawn('google-chrome', ['--remote-debugging-pipe', '--enable-unsafe-extension-debugging', '--no-startup-window',
  '--ozone-platform=wayland', '--password-store=basic', '--disable-gpu',
  '--host-resolver-rules=MAP * ~NOTFOUND'],
{ stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let id = 0;
let page = null;
let failed = 0;
const answers = new Map();
function cdp(method, params = {}, sessionId = undefined) {
  chrome.stdio[3].write(`${JSON.stringify({ id: ++id, method, params, sessionId })}\0`);
  return new Promise((done, fail) => { answers.set(id, (m) => (m.error ? fail(new Error(`${method}: ${m.error.message}`)) : done(m.result))); });
}

// Chrome has no network here (host-resolver-rules). Once a page is caught, load it again: the made-up page is served.
function event({ method, params, sessionId }) {
  if (method === 'Target.attachedToTarget') {
    const isPage = params.targetInfo.type === 'page';
    if (isPage) page = params.sessionId;
    cdp('Runtime.runIfWaitingForDebugger', {}, params.sessionId).catch(() => {});
    if (isPage) {
      cdp('Fetch.enable', {}, params.sessionId);
      setTimeout(() => cdp('Page.navigate', { url: 'https://voice.google.com/' }, params.sessionId), 1000);
    }
  } else if (method === 'Fetch.requestPaused') {
    const own = params.request.url === 'https://voice.google.com/';
    cdp('Fetch.fulfillRequest', { requestId: params.requestId, responseCode: own ? 200 : 404,
      responseHeaders: [{ name: 'content-type', value: 'text/html' }], body: Buffer.from(own ? PAGE : '').toString('base64') }, sessionId);
  }
}
let rest = '';
chrome.stdio[4].on('data', (chunk) => {
  const parts = (rest + chunk).split('\0');
  rest = parts.pop();
  parts.map((part) => JSON.parse(part)).forEach((m) => { if (m.id) { answers.get(m.id)(m); answers.delete(m.id); } else event(m); });
});

const evaluate = async (expression) => (await cdp('Runtime.evaluate', { expression, returnByValue: true }, page)).result.value;
const badge = (tab, text) => evaluate(`(() => { const b = document.querySelector('[gv-test-id="sidenav-${tab}"] span');
  b.textContent = '${text}'; b.classList.toggle('mat-badge-hidden', !'${text}'); })()`);
function check(what, found, wanted) {
  if (found !== wanted) failed++;
  console.log(found === wanted ? 'ok  ' : 'FAIL', what, '->', found);
}
// Chrome is not told when KDE hides its window, so ask the window manager.
function hidden() {
  const gdbus = (path, method, arg) => execFileSync('gdbus', ['call', '--session', '-d', 'org.kde.KWin', '-o', path, '-m', method, arg]).toString();
  const window = gdbus('/WindowsRunner', 'org.kde.krunner1.Match', 'Pretend Voice').match(/{[0-9a-f-]+}/)[0];
  return /'minimized': <true>/.test(gdbus('/KWin', 'org.kde.KWin.getWindowInfo', window));
}
// A left click on the dot, sent the way KDE's bar sends it.
function click() {
  const gdbus = (where, path, method, ...args) => execFileSync('gdbus',
    ['call', '--session', '-d', where, '-o', path, '-m', method, ...args]).toString();
  const items = gdbus('org.kde.StatusNotifierWatcher', '/StatusNotifierWatcher', 'org.freedesktop.DBus.Properties.Get',
    'org.kde.StatusNotifierWatcher', 'RegisteredStatusNotifierItems');
  const pid = (where) => gdbus('org.freedesktop.DBus', '/', 'org.freedesktop.DBus.GetConnectionUnixProcessID', where).match(/uint32 (\d+)/)[1];
  const [where] = [...items.matchAll(/'([^'/]+)\/StatusNotifierItem'/g)].map((m) => m[1]).filter((name) => pid(name) === process.env.DOT_PID);
  if (!where) throw new Error(`the dot is not in the bar: ${items}`);
  gdbus(where, '/StatusNotifierItem', 'org.kde.StatusNotifierItem.Activate', '0', '0');
}

async function main() {
  await cdp('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
  await cdp('Extensions.loadUnpacked', { path: `${HERE}/../extension` });
  check('no window', state(), 'unknown');
  click(); await sleep(6000);
  check('click with no window opens it', Boolean(page), true);
  check('nothing unread', state(), 'read');
  await badge('messages', '2'); await sleep(1500);
  check('two unread texts', state(), 'unread');
  click(); await sleep(2000);
  check('click hides the window', hidden(), true);
  await badge('messages', ''); await sleep(2500);
  check('read while hidden', state(), 'read');
  await badge('calls', '1'); await sleep(2500);
  check('missed call while hidden', state(), 'unread');
  click(); await sleep(2000);
  check('click shows it again', hidden(), false);
  await badge('calls', ''); await sleep(1500);
  check('call seen', state(), 'read');
  await evaluate(`document.querySelector('[gv-test-id="sidenav-calls"]').remove()`); await sleep(1500);
  check('one number missing', state(), 'unknown');
  await badge('voicemail', '1'); await sleep(1500);
  check('one missing, one voicemail', state(), 'unread');
  await cdp('Page.close', {}, page); await sleep(2000);
  check('window closed', state(), 'unknown');
  click(); await sleep(5000);
  check('click opens it again', state(), 'read');
  chrome.kill('SIGKILL'); await sleep(2000);
  check('Chrome crashed', state(), 'unknown');
}
main().catch((error) => { failed++; console.error('FAIL', error.message, WORK); })
  .finally(() => { chrome.kill('SIGKILL'); process.exit(failed ? 1 : 0); });
