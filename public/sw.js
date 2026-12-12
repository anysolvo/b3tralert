self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));

self.addEventListener("push", (e) => {
  let d = { title: "B3TR Alert", body: "", tag: "b3tr" };
  try { if (e.data) d = { ...d, ...e.data.json() }; } catch {}
  e.waitUntil(
    self.registration.showNotification(d.title, {
      body: d.body || "",
      tag: d.tag || "b3tr",
      renotify: true,
      requireInteraction: true,
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      vibrate: [180, 80, 180, 80, 320],
      data: { url: "/" }
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.includes(self.location.origin) && "focus" in c) return c.focus();
      }
      return clients.openWindow(url);
    })
  );
});

self.addEventListener("fetch", () => {});
