// Riceve le notifiche push delle partite e, al tocco, apre il calendario.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* notifica senza testo */ }
  e.waitUntil(self.registration.showNotification(d.titolo || 'Quattropareti', { body: d.testo || '', icon: 'media/icona-192.png', badge: 'media/icona-192.png', data: { url: d.url || '/#prenota' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((aperte) => (aperte[0] ? aperte[0].focus() : clients.openWindow(e.notification.data.url))));
});
