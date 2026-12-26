self.addEventListener("push", event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: "FUTO Life", body: event.data?.text() || "You have an update." }; }
  event.waitUntil(self.registration.showNotification(data.title || "FUTO Life", {
    body: data.body || "You have an update.",
    icon: "/images/logo.webp",
    badge: "/images/logo.webp",
    tag: data.id || "futolife-update",
    data: { url: data.url || "/me/notifications" },
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const requested = event.notification.data?.url || "/me/notifications";
  const path = typeof requested === "string" && requested.startsWith("/") && !requested.startsWith("//") ? requested : "/me/notifications";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(windows => {
    const existing = windows.find(client => new URL(client.url).origin === self.location.origin);
    return existing ? existing.navigate(path).then(() => existing.focus()) : self.clients.openWindow(path);
  }));
});
