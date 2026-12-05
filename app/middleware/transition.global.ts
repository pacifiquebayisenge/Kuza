/**
 * Pagina's schuiven in zoals in een app: naar rechts in het menu schuift de nieuwe pagina
 * van rechts binnen, naar links van links. Andere pagina's (instellingen, rapport…) faden in.
 */
const order = ['/', '/inkomsten', '/uitgaven', '/logboek', '/sparen']

export default defineNuxtRouteMiddleware((to, from) => {
  if (to.path === from.path) return
  const a = order.indexOf(from.path)
  const b = order.indexOf(to.path)
  const name = a >= 0 && b >= 0 ? (b > a ? 'slide-left' : 'slide-right') : 'page-fade'

  to.meta.pageTransition = { name, mode: 'out-in' }
})
