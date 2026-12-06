// Tamam service worker: shows alerts and opens the right task when one is clicked. It caches nothing,
// so a new release is never hidden behind an old copy.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = (e.notification.data && e.notification.data.id) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const c = list[0];
    if (c) { c.postMessage({ open: id }); return c.focus(); }
    return self.clients.openWindow('./' + (id ? '?open=' + encodeURIComponent(id) : '') + '#today');
  }));
});
