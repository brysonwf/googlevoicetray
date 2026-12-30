#!/usr/bin/python3
"""Chrome starts this with the extension. It passes the three unread numbers on to voice-dot.py and ends when Chrome lets go."""
import json
import os
import struct
import sys

from PyQt5.QtCore import QCoreApplication, QSocketNotifier
from PyQt5.QtDBus import QDBusConnection, QDBusMessage, QDBusServiceWatcher

DOT = "io.github.brysonwf.voicedot"
TABS = ("messages", "calls", "voicemail")
UNKNOWN = -1


def as_number(value):
    return value if type(value) is int and 0 <= value < 100000 else UNKNOWN


class Relay:
    def __init__(self, app):
        self.app, self.data, self.numbers = app, b"", None
        self.bus = QDBusConnection.sessionBus()
        self.reader = QSocketNotifier(0, QSocketNotifier.Read)
        self.reader.activated.connect(lambda *_: self.read())
        self.watcher = QDBusServiceWatcher(DOT, self.bus, QDBusServiceWatcher.WatchForRegistration)
        self.watcher.serviceRegistered.connect(lambda _: self.send())     # the dot started after Chrome

    def read(self):
        """Chrome's messages: four bytes with the length, then JSON."""
        chunk = os.read(0, 65536)
        if not chunk:
            self.reader.setEnabled(False)
            self.app.quit()
            return
        self.data += chunk
        while len(self.data) >= 4:
            size = struct.unpack("=I", self.data[:4])[0]
            if len(self.data) < 4 + size:
                return
            message, self.data = json.loads(self.data[4:4 + size]), self.data[4 + size:]
            self.numbers = [as_number(message.get(tab)) for tab in TABS]
            self.send()

    def send(self):
        if self.numbers is None:
            return
        message = QDBusMessage.createMethodCall(DOT, "/", DOT, "Counts")
        message.setAutoStartService(False)
        message.setArguments([self.bus.baseService(), *self.numbers])
        self.bus.send(message)


def main():
    app = QCoreApplication(sys.argv)
    relay = Relay(app)                                                    # noqa: F841 (kept alive)
    app.exec_()


if __name__ == "__main__":
    main()
