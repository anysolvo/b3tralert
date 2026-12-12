self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
self.addEventListener("push", (e) => {
  const d = e.data ? e.data.json() : { title: "B3TR Alert", body: "" };
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, tag: d.tag, renotify: true, requireInteraction: true, icon: "/icon-192.png", badge: "/icon-192.png", vibrate: [200, 100, 200, 100, 400] }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window" }).then((l) => (l[0] ? l[0].focus() : clients.openWindow("/"))));
});
self.addEventListener("fetch", () => {});
