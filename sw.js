self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) { d = { title: "Al-Qur'an", body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || "Al-Qur'an", {
    body: d.body || '',
    tag: d.tag || 'adzan',
    renotify: true,
    icon: './icon.svg',
    badge: './icon.svg',
    vibrate: [300, 150, 300, 150, 300],
    requireInteraction: true,
    data: d.data || {}
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const data = e.notification.data || {};
  const url = data.url || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if ('focus' in c) { c.postMessage({ type: 'adzan', prayer: data.prayer }); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
