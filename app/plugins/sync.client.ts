import { nextTick, watch } from 'vue'
import { auth } from '~/composables/useAuth'
import { STORAGE_KEY, useBudgetStore } from '~/stores/budget'
import type { BudgetState } from '~/types/budget'
import { askConfirm } from '~/utils/confirm'
import { t } from '~/utils/i18n'
import { parseBudget } from '~/utils/storage'
import { getSupabase } from '~/utils/supabase'
import { decideSync, readSyncMeta, type SyncMeta, writeSyncMeta } from '~/utils/sync'

/**
 * Houdt je budget gelijk met je Supabase-account.
 * localStorage blijft de snelle kopie (ook offline); je account is de back-up voor al je toestellen.
 */
export default defineNuxtPlugin({
  name: 'kuza-sync',
  dependsOn: ['kuza-persist'],
  setup() {
    const supabase = getSupabase()
    const store = useBudgetStore()
    const router = useRouter()

    let meta: SyncMeta = readSyncMeta()
    // Gegevens van vóór deze functie (al bewaard, maar nog nooit gesynchroniseerd) tellen als eigen gegevens.
    try {
      if (!meta.localAt && !meta.owner && localStorage.getItem(STORAGE_KEY)) {
        meta = { ...meta, localAt: new Date().toISOString() }
        writeSyncMeta(meta)
      }
    }
    catch { /* geen opslag */ }

    let applyingRemote = false
    let pushTimer: ReturnType<typeof setTimeout> | undefined
    let busy = false

    function save(next: Partial<SyncMeta>) {
      meta = { ...meta, ...next }
      writeSyncMeta(meta)
    }

    // Elke wijziging op dit toestel onthouden, en kort daarna naar je account sturen.
    watch(() => store.state, () => {
      if (applyingRemote) return
      save({ localAt: new Date().toISOString() })
      if (auth.user && meta.owner === auth.user.id) schedulePush()
    }, { deep: true })

    if (!supabase) {
      auth.ready = true
      return
    }

    function schedulePush(delay = 1500) {
      clearTimeout(pushTimer)
      pushTimer = setTimeout(() => void push(), delay)
    }

    function applyRemote(data: BudgetState) {
      applyingRemote = true
      store.load(data)
      store.selectMonth(store.today)
      // Na de volgende tick: de watcher heeft de wijziging dan al gezien.
      queueMicrotask(() => { applyingRemote = false })
    }

    async function push(): Promise<boolean> {
      const user = auth.user
      if (!user || !supabase) return false
      if (!navigator.onLine) { auth.status = 'offline'; return false }
      auth.status = 'syncing'
      const updatedAt = new Date().toISOString()
      const { error } = await supabase.from('budgets').upsert({ user_id: user.id, data: store.state, updated_at: updatedAt })
      if (error) { auth.status = 'error'; return false }
      save({ owner: user.id, syncedAt: updatedAt, localAt: updatedAt })
      auth.status = 'synced'
      auth.lastSync = updatedAt
      return true
    }

    async function pull(): Promise<boolean> {
      const user = auth.user
      if (!user || !supabase) return false
      auth.status = 'syncing'
      const { data, error } = await supabase.from('budgets').select('data, updated_at').eq('user_id', user.id).maybeSingle()
      if (error || !data) { auth.status = error ? 'error' : 'synced'; return false }
      const parsed = parseBudget(JSON.stringify(data.data))
      if (!parsed) { auth.status = 'error'; return false }
      applyRemote(parsed)
      save({ owner: user.id, syncedAt: data.updated_at, localAt: data.updated_at })
      auth.status = 'synced'
      auth.lastSync = data.updated_at
      return true
    }

    /** Vergelijkt dit toestel met je account en doet wat nodig is. */
    async function reconcile() {
      const user = auth.user
      if (!user || !supabase || busy) return
      if (!navigator.onLine) { auth.status = 'offline'; return }
      busy = true
      try {
        auth.status = 'syncing'
        const { data, error } = await supabase.from('budgets').select('updated_at').eq('user_id', user.id).maybeSingle()
        if (error) { auth.status = 'error'; return }
        const decision = decideSync(meta, user.id, data?.updated_at ?? null)
        if (decision === 'push') await push()
        else if (decision === 'pull') await pull()
        else if (decision === 'ask-upload') {
          const keep = await askConfirm({
            title: t('Je huidige budget meenemen naar je account?'),
            message: t('Dan staat alles wat je op dit toestel invulde veilig in je account.'),
            confirm: t('Meenemen'),
            cancel: t('Leeg beginnen'),
          })
          if (!keep) store.clearAll()
          await push()
        }
        else if (decision === 'ask-conflict') {
          // De veilige keuze (je account houden) is ook wat er gebeurt als je het venster wegtikt.
          const useDevice = await askConfirm({
            title: t('Welk budget wil je houden?'),
            message: t('Je account heeft al een budget, en op dit toestel staat er ook een. Kies je dit toestel, dan wordt het budget in je account vervangen.'),
            confirm: t('Dit toestel'),
            cancel: t('Mijn account'),
            tone: 'danger',
          })
          if (useDevice) await push()
          else await pull()
        }
        else {
          auth.status = 'synced'
          auth.lastSync = meta.syncedAt
        }
      }
      finally {
        busy = false
      }
    }

    supabase.auth.onAuthStateChange((event, session) => {
      auth.session = session
      auth.user = session?.user ?? null
      auth.ready = true
      if (event === 'PASSWORD_RECOVERY') {
        auth.recovering = true
        void router.push('/wachtwoord')
      }
      if (!session) { auth.status = 'off'; return }
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
        // Niet binnen de callback zelf wachten op Supabase: dat kan de client blokkeren.
        setTimeout(() => void reconcile(), 0)
      }
    })

    // Terug in de app of weer online: kijken of een ander toestel iets wijzigde.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void reconcile()
      else if (auth.user && meta.localAt && meta.localAt !== meta.syncedAt) void push()
    })
    window.addEventListener('online', () => void reconcile())

    return {
      provide: {
        /** Uitloggen: eerst alles doorsturen, daarna de demo terug op dit toestel. */
        signOut: async () => {
          clearTimeout(pushTimer)
          if (auth.user && meta.localAt !== meta.syncedAt) await push()
          await supabase.auth.signOut()
          applyingRemote = true
          store.resetToDemo()
          queueMicrotask(() => { applyingRemote = false })
          save({ owner: null, syncedAt: null, localAt: null })
          // Na de volgende render: de demo mag niet als "eigen gegevens" bewaard blijven.
          await nextTick()
          try { localStorage.removeItem(STORAGE_KEY) } catch { /* geen opslag */ }
          auth.status = 'off'
          auth.lastSync = null
        },
        syncNow: () => reconcile(),
      },
    }
  },
})
