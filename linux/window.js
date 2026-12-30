// Run by KDE's window manager for one click on the dot: hides the Google Voice window when it is in front, else brings it up.
// Plasma 5 and 6 name these things differently.
var NAME = 'io.github.brysonwf.voicedot';
var windows = workspace.windowList ? workspace.windowList() : workspace.clientList();
var front = workspace.windowList ? workspace.activeWindow : workspace.activeClient;

var voice = windows.filter(function (w) {
  return /^chrome-voice\.google\.com__/.test(String(w.resourceClass)) || /^voice\.google\.com/.test(String(w.resourceName));
})[0];

if (voice && voice === front && !voice.minimized) {
  voice.minimized = true;
} else if (voice) {
  voice.minimized = false;
  if (workspace.windowList) workspace.activeWindow = voice;
  else workspace.activeClient = voice;
}
callDBus(NAME, '/', NAME, 'WindowFound', !!voice);
