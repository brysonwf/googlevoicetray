#!/usr/bin/python3
"""A dot by the clock for Google Voice in Chrome. Green: something unread. Grey: nothing unread. Hollow: not known.

The numbers come from the small extension beside this file, through chrome-host.py. A click shows or hides the window.
"""
import os
import sys

from PyQt5.QtCore import Q_CLASSINFO, QObject, QProcess, QRectF, Qt, QTimer, pyqtSlot
from PyQt5.QtDBus import QDBusConnection, QDBusInterface, QDBusServiceWatcher
from PyQt5.QtGui import QColor, QIcon, QPainter, QPen, QPixmap
from PyQt5.QtWidgets import QApplication, QMenu, QSystemTrayIcon

NAME = "io.github.brysonwf.voicedot"
PAGE = "https://voice.google.com/"
WINDOW_SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "window.js")
GREY, GREEN = "#808080", "#00C853"
SILENCE = 150_000         # no word for this long (the page repeats itself every 20 to 60 seconds): the numbers are not known
SIZE = 128


def dot(state):
    """A full dot, or a ring when the numbers are not known."""
    pixmap = QPixmap(SIZE, SIZE)
    pixmap.fill(Qt.transparent)
    painter = QPainter(pixmap)
    painter.setRenderHint(QPainter.Antialiasing)
    if state == "unknown":
        width = SIZE / 8
        painter.setPen(QPen(QColor(GREY), width))
        painter.drawEllipse(QRectF(width / 2, width / 2, SIZE - width, SIZE - width))
    else:
        painter.setPen(Qt.NoPen)
        painter.setBrush(QColor(GREEN if state == "unread" else GREY))
        painter.drawEllipse(QRectF(0, 0, SIZE, SIZE))
    painter.end()
    return QIcon(pixmap)


def judge(numbers):
    """The state and the tooltip for texts, missed calls and voicemails; -1 is a number the page did not show."""
    names = ("unread texts", "missed calls", "voicemails")
    if max(numbers) < 0:
        return "unknown", "Not known: Google Voice is closed, signed out or loading"
    lines = [f"{name.capitalize()}: {number if number >= 0 else 'not known'}" for name, number in zip(names, numbers)]
    state = "unread" if max(numbers) > 0 else "unknown" if min(numbers) < 0 else "read"
    return state, "\n".join(lines)


class Dot(QObject):
    Q_CLASSINFO("D-Bus Interface", NAME)

    def __init__(self):
        super().__init__()
        self.bus = QDBusConnection.sessionBus()
        self.numbers = {}                                 # per Chrome profile that reports
        self.state = None
        self.icons = {state: dot(state) for state in ("unread", "read", "unknown")}
        self.tray = QSystemTrayIcon(self.icons["unknown"])
        self.tray.activated.connect(lambda why: why == QSystemTrayIcon.Trigger and self.Toggle())
        self.menu = QMenu()
        self.menu.addAction("Show or hide Google Voice", self.Toggle)
        self.menu.addAction("Quit", QApplication.quit)
        self.tray.setContextMenu(self.menu)
        self.watcher = QDBusServiceWatcher()
        self.watcher.setConnection(self.bus)
        self.watcher.setWatchMode(QDBusServiceWatcher.WatchForUnregistration)
        self.watcher.serviceUnregistered.connect(self.gone)
        self.silence = QTimer(self, singleShot=True, interval=SILENCE)
        self.silence.timeout.connect(self.forget)
        self.show()
        self.tray.show()

    @pyqtSlot(str, int, int, int)
    def Counts(self, sender, texts, calls, voicemails):
        if sender not in self.numbers:
            self.watcher.addWatchedService(sender)
        self.numbers[sender] = (texts, calls, voicemails)
        self.silence.start()
        self.show()

    @pyqtSlot(result=str)
    def State(self):
        return self.state

    @pyqtSlot(bool)
    def WindowFound(self, found):
        """The answer of window.js."""
        self.scripting().call("unloadScript", NAME)
        if not found:
            platform = ["--ozone-platform=wayland"] if os.environ.get("WAYLAND_DISPLAY") else []
            QProcess.startDetached("google-chrome", [*platform, f"--app={PAGE}"])

    def gone(self, sender):
        self.watcher.removeWatchedService(sender)
        self.numbers.pop(sender, None)
        self.show()

    def forget(self):
        self.numbers = {sender: (-1, -1, -1) for sender in self.numbers}
        self.show()

    def show(self):
        numbers = [max(column) for column in zip(*self.numbers.values())] or [-1, -1, -1]
        state, text = judge(numbers)
        if state != self.state:
            self.state = state
            self.tray.setIcon(self.icons[state])
        self.tray.setToolTip("Google Voice\n" + text)

    def scripting(self):
        return QDBusInterface("org.kde.KWin", "/Scripting", "org.kde.kwin.Scripting", self.bus)

    @pyqtSlot()
    def Toggle(self):
        """Only the desktop may show or hide another program's window, so KDE's window manager runs window.js."""
        scripting = self.scripting()
        scripting.call("unloadScript", NAME)
        scripting.call("loadScript", WINDOW_SCRIPT, NAME)
        scripting.call("start")


def main():
    app = QApplication(sys.argv)
    app.setApplicationName("Google Voice dot")
    app.setQuitOnLastWindowClosed(False)
    bus = QDBusConnection.sessionBus()
    if not bus.registerService(NAME):
        sys.exit("already running")
    voice = Dot()
    bus.registerObject("/", voice, QDBusConnection.ExportAllSlots)
    app.exec_()


if __name__ == "__main__":
    main()
