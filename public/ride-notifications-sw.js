self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const appUrl = new URL('./', self.location.href).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const app = windows.find(client => client.url.startsWith(appUrl));
    if (app) return app.focus();
    return self.clients.openWindow(appUrl);
  })());
});
