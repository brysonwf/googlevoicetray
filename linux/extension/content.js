// Runs in Google Voice's page. Reads the three unread numbers in its side bar and nothing else.
const TABS = ['messages', 'calls', 'voicemail'];
const REPEAT = 20000;     // say the numbers again this often, so the dot knows the page is still alive
let port = null;
let last = '';
let waiting = false;

// The number on one tab: 0 without a badge, null when it cannot be told (signed out, still loading).
function unread(tab) {
  const button = document.querySelector(`[gv-test-id="sidenav-${tab}"]`);
  if (!button) return null;
  const badge = button.querySelector('.mat-badge-content:not(.mat-badge-hidden)');
  const text = badge ? badge.textContent.trim() : '';
  if (!text) return 0;
  const number = parseInt(text, 10);
  return Number.isNaN(number) ? null : number;
}

function send(again) {
  waiting = false;
  const counts = Object.fromEntries(TABS.map((tab) => [tab, navigator.onLine ? unread(tab) : null]));
  const now = JSON.stringify(counts);
  if (now === last && !again) return;
  try {
    if (!port) {
      port = chrome.runtime.connect();
      port.onDisconnect.addListener(() => { port = null; last = ''; });
    }
    port.postMessage(counts);
    last = now;
  } catch {
    port = null;          // the extension was reloaded or removed: this page needs a reload
  }
}

// The page changes in bursts; look once per burst.
new MutationObserver(() => {
  if (waiting) return;
  waiting = true;
  setTimeout(send, 300);
}).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });

setInterval(() => send(true), REPEAT);
addEventListener('online', () => send());
addEventListener('offline', () => send());
send();
