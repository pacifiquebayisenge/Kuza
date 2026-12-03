import { auth, authReady, isGuest } from '~/composables/useAuth'
import { getAppwrite } from '~/utils/appwrite'
import { readSyncMeta } from '~/utils/sync'

/** Pagina's die je altijd mag openen, ook zonder keuze. */
const OPEN = new Set(['/login', '/wachtwoord'])

/**
 * Wie niet ingelogd is en nog niet koos om zonder account verder te gaan, begint bij het welkomstscherm.
 * Zo landt iemand met een account niet verward in de demo.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (OPEN.has(to.path) || !getAppwrite()) return
  await authReady
  if (auth.user || isGuest()) return

  // Dit toestel is aan een account gekoppeld maar je bent offline: gewoon verder met je lokale kopie.
  if (readSyncMeta().owner && !navigator.onLine) return

  return navigateTo({ path: '/login', query: to.fullPath !== '/' ? { terug: to.fullPath } : undefined }, { replace: true })
})
