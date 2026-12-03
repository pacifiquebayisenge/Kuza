import { computed, reactive } from 'vue'
import type { Session, User } from '@supabase/supabase-js'
import { getSupabase } from '~/utils/supabase'

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline' | 'error'

/** Gedeelde toestand van je account en de synchronisatie. */
export const auth = reactive<{
  ready: boolean
  session: Session | null
  user: User | null
  status: SyncStatus
  lastSync: string | null
  /** True tussen het klikken op de herstellink en het kiezen van een nieuw wachtwoord. */
  recovering: boolean
}>({
  ready: false,
  session: null,
  user: null,
  status: 'off',
  lastSync: null,
  recovering: false,
})

/** Vertaalt een Supabase-fout naar een korte zin in de taal van de app. */
export function authErrorKey(message: string | undefined): string {
  const text = (message ?? '').toLowerCase()
  if (text.includes('invalid login')) return 'Dat e-mailadres of wachtwoord klopt niet.'
  if (text.includes('email not confirmed')) return 'Bevestig eerst je e-mailadres via de link in je mailbox.'
  if (text.includes('already registered') || text.includes('already been registered')) return 'Er bestaat al een account met dit e-mailadres. Log in.'
  if (text.includes('password should be') || text.includes('weak')) return 'Kies een sterker wachtwoord: minstens 8 tekens.'
  if (text.includes('rate limit') || text.includes('too many')) return 'Even te veel pogingen. Probeer het over een paar minuten opnieuw.'
  if (text.includes('fetch') || text.includes('network')) return 'Geen verbinding. Probeer het opnieuw zodra je online bent.'
  return 'Er ging iets mis. Probeer het opnieuw.'
}

export function useAuth() {
  const supabase = getSupabase()
  const enabled = !!supabase
  const loggedIn = computed(() => !!auth.user)

  async function signIn(email: string, password: string) {
    if (!supabase) return { error: 'Er ging iets mis. Probeer het opnieuw.' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? authErrorKey(error.message) : null }
  }

  /** Geeft `confirm: true` terug als je eerst je e-mailadres moet bevestigen. */
  async function signUp(email: string, password: string, firstName: string) {
    if (!supabase) return { error: 'Er ging iets mis. Probeer het opnieuw.', confirm: false }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${location.origin}/`, data: { first_name: firstName } },
    })
    if (error) return { error: authErrorKey(error.message), confirm: false }
    // Supabase geeft geen fout bij een bestaand adres, maar wel een gebruiker zonder identiteiten.
    if (data.user && data.user.identities?.length === 0) return { error: authErrorKey('already registered'), confirm: false }
    return { error: null, confirm: !data.session }
  }

  async function sendReset(email: string) {
    if (!supabase) return { error: 'Er ging iets mis. Probeer het opnieuw.' }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/wachtwoord` })
    return { error: error ? authErrorKey(error.message) : null }
  }

  async function updatePassword(password: string) {
    if (!supabase) return { error: 'Er ging iets mis. Probeer het opnieuw.' }
    const { error } = await supabase.auth.updateUser({ password })
    if (!error) auth.recovering = false
    return { error: error ? authErrorKey(error.message) : null }
  }

  return { auth, enabled, loggedIn, signIn, signUp, sendReset, updatePassword }
}
