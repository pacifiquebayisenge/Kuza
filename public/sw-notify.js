/* Kuza: tik op een melding opent (of toont) de app op de juiste pagina. Wordt ingeladen door de gegenereerde service worker. */
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = windows.find(client => client.url.startsWith(self.location.origin))

    if (open) {
      await open.focus()
      if ('navigate' in open) await open.navigate(url)
      return
    }

    await self.clients.openWindow(url)
  })())
})

/* Klaar voor later: een melding die van de server komt (Web Push). */
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {}

  event.waitUntil(self.registration.showNotification(data.title || 'Kuza', {
    body: data.body,
    icon: '/kuza-mark-192.png',
    badge: '/kuza-mark-64.png',
    tag: data.tag,
    data: { url: data.url || '/' },
  }))
})
