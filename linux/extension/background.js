// Hands the numbers from the Google Voice page to the dot program on this computer (chrome-host.py). No network.
const HOST = 'io.github.brysonwf.voicedot';
const UNKNOWN = { messages: null, calls: null, voicemail: null };
const pages = new Map();  // each open Google Voice page and its latest numbers
let host = null;

function tell() {
  const counts = [...pages.values()].pop() || UNKNOWN;
  if (!host) {
    if (!pages.size) return;
    host = chrome.runtime.connectNative(HOST);
    host.onDisconnect.addListener(() => {
      void chrome.runtime.lastError;      // the dot is not installed; the next numbers try again
      host = null;
    });
  }
  host.postMessage(counts);
  if (!pages.size) {      // the last page closed: let the helper end
    host.disconnect();
    host = null;
  }
}

chrome.runtime.onConnect.addListener((page) => {
  page.onMessage.addListener((counts) => {
    pages.delete(page);   // the page that spoke last counts
    pages.set(page, counts);
    tell();
  });
  page.onDisconnect.addListener(() => {
    pages.delete(page);
    tell();
  });
});
