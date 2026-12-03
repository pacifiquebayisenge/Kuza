import { computed, reactive } from 'vue'
import { AppwriteException, ID, type Models } from 'appwrite'
import { getAppwrite } from '~/utils/appwrite'

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline' | 'error'

export interface AuthUser {
  id: string
  email: string
  name: string
}

/** Gedeelde toestand van je account en de synchronisatie. */
export const auth = reactive<{
  ready: boolean
  user: AuthUser | null
  status: SyncStatus
  lastSync: string | null
}>({
  ready: false,
  user: null,
  status: 'off',
  lastSync: null,
})

let markReady: () => void = () => {}

/** Wordt vervuld zodra we weten of je ingelogd bent (of als er geen account-koppeling is). */
export const authReady = new Promise<void>((resolve) => {
  markReady = resolve
})

export function setAuthReady() {
  auth.ready = true
  markReady()
}

/** Onthoudt op dit toestel dat je bewust zonder account verder gaat (demo of je eigen lokale budget). */
export const GUEST_KEY = 'kuza:guest'

export function isGuest(): boolean {
  try {
    return localStorage.getItem(GUEST_KEY) === '1'
  }
  catch {
    return false
  }
}

export function setGuest(on: boolean) {
  try {
    if (on) localStorage.setItem(GUEST_KEY, '1')
    else localStorage.removeItem(GUEST_KEY)
  }
  catch { /* geen opslag */ }
}

const GENERIC = 'Er ging iets mis. Probeer het opnieuw.'

/** Vertaalt een Appwrite-fout naar een korte zin (een vertaalsleutel). */
export function authErrorKey(error: unknown): string {
  const type = error instanceof AppwriteException ? error.type : ''
  const message = error instanceof Error ? error.message.toLowerCase() : ''

  if (type === 'user_invalid_credentials' || type === 'user_not_found') return 'Dat e-mailadres of wachtwoord klopt niet.'
  if (type === 'user_already_exists' || type === 'user_email_already_exists') return 'Er bestaat al een account met dit e-mailadres. Log in.'
  if (type === 'general_rate_limit_exceeded') return 'Even te veel pogingen. Probeer het over een paar minuten opnieuw.'
  if (type === 'user_invalid_token') return 'Deze link is verlopen of al gebruikt. Vraag een nieuwe aan.'
  if (type.startsWith('password_') || message.includes('password')) return 'Kies een sterker wachtwoord: minstens 8 tekens.'
  if (message.includes('fetch') || message.includes('network')) return 'Geen verbinding. Probeer het opnieuw zodra je online bent.'

  return GENERIC
}

export function toAuthUser(user: Models.User<Models.Preferences>): AuthUser {
  return { id: user.$id, email: user.email, name: user.name }
}

/** Haalt de ingelogde gebruiker op (of null) en zet hem in `auth`. */
export async function refreshUser(): Promise<AuthUser | null> {
  const appwrite = getAppwrite()

  if (!appwrite) return null

  try {
    auth.user = toAuthUser(await appwrite.account.get())
  }
  catch {
    auth.user = null
  }

  return auth.user
}

export function useAuth() {
  const appwrite = getAppwrite()
  const enabled = !!appwrite
  const loggedIn = computed(() => !!auth.user)

  async function signIn(email: string, password: string) {
    if (!appwrite) return { error: GENERIC }

    try {
      await appwrite.account.createEmailPasswordSession({ email, password })
    }
    catch (error) {
      // Nog ingelogd van eerder? Dan is dat goed.
      if (!(error instanceof AppwriteException && error.type === 'user_session_already_exists')) return { error: authErrorKey(error) }
    }

    await refreshUser()

    return { error: auth.user ? null : GENERIC }
  }

  /** Maakt je account en logt je meteen in. */
  async function signUp(email: string, password: string, firstName: string) {
    if (!appwrite) return { error: GENERIC }

    try {
      await appwrite.account.create({ userId: ID.unique(), email, password, name: firstName })
    }
    catch (error) {
      return { error: authErrorKey(error) }
    }

    return signIn(email, password)
  }

  async function sendReset(email: string) {
    if (!appwrite) return { error: GENERIC }

    try {
      await appwrite.account.createRecovery({ email, url: `${location.origin}/wachtwoord` })

      return { error: null }
    }
    catch (error) {
      // Om niet te verraden welke adressen een account hebben, tonen we "niet gevonden" als gelukt.
      if (error instanceof AppwriteException && error.type === 'user_not_found') return { error: null }

      return { error: authErrorKey(error) }
    }
  }

  /** Het nieuwe wachtwoord uit de herstellink (userId en secret staan in de URL). */
  async function resetPassword(userId: string, secret: string, password: string) {
    if (!appwrite) return { error: GENERIC }

    try {
      await appwrite.account.updateRecovery({ userId, secret, password })

      return { error: null }
    }
    catch (error) {
      return { error: authErrorKey(error) }
    }
  }

  return { auth, enabled, loggedIn, signIn, signUp, sendReset, resetPassword }
}
