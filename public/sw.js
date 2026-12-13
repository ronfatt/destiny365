self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open("assets-v2").then((c) => c.addAll(["/icon.svg", "/moon.webp"])),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    ["/icon.svg", "/moon.webp"].includes(new URL(e.request.url).pathname)
  )
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("命运365", {
      body: e.data?.text() || "今天的生肖提醒已更新。",
      icon: "/icon.png",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow("/"));
});
