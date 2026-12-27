# A pretend tray bar for Linux (StatusNotifierWatcher): prints the size and colors of every icon the app sends to it.
# Usage, on Linux: dbus-run-session -- bash -c "python3 tools/fake-tray-bar.py & sleep 1; timeout 22 xvfb-run -a npx electron . --no-sandbox"
# Set HOME to an empty folder and XDG_CURRENT_DESKTOP=KDE first, so no real profile is used. It stops by itself after 25 seconds.
import gi
from gi.repository import Gio, GLib
X = '''<node><interface name="org.kde.StatusNotifierWatcher"><method name="RegisterStatusNotifierItem"><arg type="s" direction="in"/></method>
<method name="RegisterStatusNotifierHost"><arg type="s" direction="in"/></method><property name="RegisteredStatusNotifierItems" type="as" access="read"/>
<property name="IsStatusNotifierHostRegistered" type="b" access="read"/><property name="ProtocolVersion" type="i" access="read"/></interface></node>'''
def look(c, sender, svc):
    path = svc if svc.startswith('/') else '/StatusNotifierItem'
    name = sender if svc.startswith('/') else svc
    def done(o, r):
        try: v = o.call_finish(r).unpack()[0]
        except Exception as e: print('error', e, flush=True); return
        pics = v.get('IconPixmap') or []
        for w, h, b in pics:
            b = bytes(b); m = (h // 2 * w + w // 2) * 4
            print('item', v.get('Id'), 'tooltip', (v.get('ToolTip') or ('',) * 4)[2], '| picture', w, 'x', h, '| corner alpha', b[0], '| middle ARGB', list(b[m:m+4]), flush=True)
        if not pics: print('item', v.get('Id'), 'no pixmap; IconName', v.get('IconName'), flush=True)
    c.call(name, path, 'org.freedesktop.DBus.Properties', 'GetAll', GLib.Variant('(s)', ('org.kde.StatusNotifierItem',)), None, 0, 5000, None, done)
def call(c, sender, p, i, m, a, inv):
    inv.return_value(None)
    if m == 'RegisterStatusNotifierItem': GLib.timeout_add(3000, lambda: look(c, sender, a.unpack()[0]))
def get(c, s, p, i, n): return {'RegisteredStatusNotifierItems': GLib.Variant('as', []), 'IsStatusNotifierHostRegistered': GLib.Variant('b', True), 'ProtocolVersion': GLib.Variant('i', 0)}[n]
def bus(c, n): c.register_object('/StatusNotifierWatcher', Gio.DBusNodeInfo.new_for_xml(X).interfaces[0], call, get, None)
Gio.bus_own_name(Gio.BusType.SESSION, 'org.kde.StatusNotifierWatcher', 0, bus, None, None)
l = GLib.MainLoop(); GLib.timeout_add_seconds(25, l.quit); l.run()
