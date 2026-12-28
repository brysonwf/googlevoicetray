// What the app puts into Google Voice's page: styles, the unread check and the click on a tab.
// tools/check-injected.js checks that the scripts parse.

// Custom CSS injected into Google Voice
const customCSS = `
  /* Hide promo banners */
  .gv-promo-banner { display: none !important; }

  /* Give the frameless window a compact Windows drawer edge */
  html,
  body {
    overflow: hidden !important;
  }

  body {
    border: 1px solid rgba(120, 128, 140, 0.7) !important;
    border-radius: 10px !important;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35) !important;
    box-sizing: border-box !important;
  }

  /* Snap unread conversations to the top of the list: the list becomes a flex column and unread
     threads get a negative order. Covers the thread-item component and plain list items, and the
     ways Voice marks a thread unread (an .unread class or an "Unread" aria-label). Only rows the list
     has rendered can move, which in practice is the recent ones. */
  :is(gv-conversation-list, [role="list"], [role="listbox"], .cdk-virtual-scroll-content-wrapper):has(
    > :is(gv-thread-item, [role="listitem"], [role="option"])) {
    display: flex !important;
    flex-direction: column !important;
  }
  :is(gv-thread-item, [role="listitem"], [role="option"]):has(.unread, [aria-label^="unread" i], [aria-label*=" unread" i]),
  :is(gv-thread-item, [role="listitem"], [role="option"]):is(.unread, [aria-label^="unread" i]) {
    order: -1 !important;
  }
`;

// The poller defines window.__gvtCheckUnread so a tray click can run a check
// immediately (CHECK_UNREAD_SCRIPT) instead of waiting for the next tick.
const CHECK_UNREAD_SCRIPT = 'window.__gvtCheckUnread && window.__gvtCheckUnread(); void 0;';


const domPollerScript = `
  window.__gvtCheckUnread = () => {
    // The number on a tab in Voice's side bar, 0 without one.
    const badgeCount = (tab) => {
      const badge = document.querySelector('[gv-test-id="sidenav-' + tab + '"] .mat-badge-content:not(.mat-badge-hidden)');
      return (badge && parseInt(badge.textContent.trim(), 10)) || 0;
    };

    if (window.electronAPI) {
      window.electronAPI.sendUnreadCounts(badgeCount('messages'), badgeCount('voicemail'), badgeCount('calls'));
    }
  };
  window.__gvtCheckUnread();
  setInterval(window.__gvtCheckUnread, 1000);
  void 0;
`;

const navigateScript = (tab) => `
  (() => {
    try {
      // Wait a bit for page to be ready if needed
      const tryClick = () => {
        // Try primary selector
        let nav = document.querySelector('[gv-test-id="sidenav-${tab}"]');
        
        // Try alternative selectors
        if (!nav) {
          const tabLabel = '${tab}' === 'messages' ? 'Messages' : 'Voicemail';
          nav = Array.from(document.querySelectorAll('[role="button"]'))
            .find(el => el.textContent.includes(tabLabel));
        }
        
        if (!nav) {
          nav = Array.from(document.querySelectorAll('a, button, [role="tab"]'))
            .find(el => el.textContent.includes('${tab}' === 'messages' ? 'Messages' : 'Voicemail'));
        }
        
        if (nav) {
          nav.click();
          return true;
        }
        return false;
      };
      
      if (!tryClick() && performance.now() < 5000) {
        setTimeout(tryClick, 500);
      }
    } catch (e) {
      console.error('Navigation error:', e);
    }
  })();
  void 0;
`;

module.exports = { customCSS, CHECK_UNREAD_SCRIPT, domPollerScript, navigateScript };
