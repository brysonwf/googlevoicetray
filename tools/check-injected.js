// Checks that the scripts the app injects into the Voice page parse.
// Usage: node tools/check-injected.js
const { CHECK_UNREAD_SCRIPT, domPollerScript, navigateScript } = require('../page-scripts');
const scripts = { CHECK_UNREAD_SCRIPT, domPollerScript, 'navigateScript(messages)': navigateScript('messages') };
for (const [name, code] of Object.entries(scripts)) {
  new Function(code);               // throws on syntax error
  console.log(name, 'OK');
}
