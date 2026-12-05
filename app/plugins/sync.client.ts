import { nextTick, watch } from 'vue'
import { AppwriteException, Permission, Query, Role } from 'appwrite'
import { auth, refreshUser, setAuthReady, setGuest } from '~/composables/useAuth'
import { STORAGE_KEY, useBudgetStore } from '~/stores/budget'
import type { BudgetState } from '~/types/budget'
import { getAppwrite } from '~/utils/appwrite'
import { askConfirm } from '~/utils/confirm'
import { t, takePickedLanguage } from '~/utils/i18n'
import { parseBudget, serializeBudget } from '~/utils/storage'
import { decideSync, readSyncMeta, type SyncMeta, writeSyncMeta } from '~/utils/sync'

/**
 * Houdt je budget gelijk met je Appwrite-account.
 * localStorage blijft de snelle kopie (ook offline); je account is de back-up voor al je toestellen.
 * In Appwrite staat per gebruiker één rij in de tabel "budgets", met de gebruikers-id als rij-id.
 */
export default defineNuxtPlugin({
  name: 'kuza-sync',
  dependsOn: ['kuza-persist'],
  setup() {
    const appwrite = getAppwrite()
    const store = useBudgetStore()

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

    if (!appwrite) {
      setAuthReady()

      return
    }

    const kit = appwrite

    function schedulePush(delay = 1500) {
      clearTimeout(pushTimer)
      pushTimer = setTimeout(() => void push(), delay)
    }

    async function applyRemote(data: BudgetState) {
      applyingRemote = true
      store.load(data)
      store.selectMonth(store.today)

      // Pas na de volgende render: de watcher mag deze wijziging niet als eigen wijziging zien.
      await nextTick()
      applyingRemote = false

      // Taal gekozen op de loginpagina: die neem je mee in je account (en wordt dus ook bewaard).
      const picked = takePickedLanguage()

      if (picked && picked !== store.settings.language) store.updateSettings({ language: picked })
    }

    const where = (userId: string) => ({ databaseId: kit.databaseId, tableId: kit.tableId, rowId: userId })

    /** updated_at van je account, of null als er nog niets staat. */
    async function remoteUpdatedAt(userId: string): Promise<string | null> {
      try {
        const row = await kit.tables.getRow({ ...where(userId), queries: [Query.select(['$id', '$updatedAt'])] })

        return row.$updatedAt
      }
      catch (error) {
        if (error instanceof AppwriteException && error.code === 404) return null
        throw error
      }
    }

    async function push(): Promise<boolean> {
      const user = auth.user

      if (!user) return false

      if (!navigator.onLine) {
        auth.status = 'offline'

        return false
      }

      auth.status = 'syncing'

      try {
        const row = await kit.tables.upsertRow({
          ...where(user.id),
          data: { data: serializeBudget(store.state) },

          // Enkel jij mag je eigen budget lezen, wijzigen of verwijderen.
          permissions: [Permission.read(Role.user(user.id)), Permission.update(Role.user(user.id)), Permission.delete(Role.user(user.id))],
        })

        save({ owner: user.id, syncedAt: row.$updatedAt, localAt: row.$updatedAt })
        auth.status = 'synced'
        auth.lastSync = row.$updatedAt

        return true
      }
      catch {
        auth.status = 'error'

        return false
      }
    }

    async function pull(): Promise<boolean> {
      const user = auth.user

      if (!user) return false
      auth.status = 'syncing'

      try {
        const row = await kit.tables.getRow(where(user.id))
        const parsed = parseBudget(String(row.data ?? ''))

        if (!parsed) {
          auth.status = 'error'

          return false
        }

        await applyRemote(parsed)
        save({ owner: user.id, syncedAt: row.$updatedAt, localAt: row.$updatedAt })
        auth.status = 'synced'
        auth.lastSync = row.$updatedAt

        return true
      }
      catch {
        auth.status = 'error'

        return false
      }
    }

    /** Vergelijkt dit toestel met je account en doet wat nodig is. */
    async function reconcile() {
      const user = auth.user

      if (!user || busy) return

      if (!navigator.onLine) {
        auth.status = 'offline'

        return
      }

      busy = true

      try {
        auth.status = 'syncing'
        let remoteAt: string | null

        try {
          remoteAt = await remoteUpdatedAt(user.id)
        }
        catch {
          auth.status = 'error'

          return
        }

        const decision = decideSync(meta, user.id, remoteAt)

        if (decision === 'push') await push()
        else if (decision === 'pull') await pull()
        else if (decision === 'ask-upload') {
          const keep = await askConfirm({
            title: t('Je huidige budget meenemen naar je account?'),
            message: t('Dan staat alles wat je op dit toestel invulde veilig in je account.'),
            confirm: t('Meenemen'),
            cancel: t('Leeg beginnen'),
          })

          if (!keep) {
            store.clearAll()
            await nextTick()
          }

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

    // Inloggen (of bij het opstarten al ingelogd): meteen vergelijken.
    watch(() => auth.user?.id, (id) => {
      if (id) setGuest(false)
      if (id) void reconcile()
      else auth.status = 'off'
    })

    void refreshUser().finally(setAuthReady)

    // Terug in de app of weer online: kijken of een ander toestel iets wijzigde.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void reconcile()
      else if (auth.user && meta.localAt && meta.localAt !== meta.syncedAt) void push()
    })

    window.addEventListener('online', () => void reconcile())

    return {
      provide: {
        /** Opnieuw vergelijken met je account (trek-om-te-verversen). */
        refreshSync: () => reconcile(),

        /** Uitloggen: eerst alles doorsturen, daarna de demo terug op dit toestel. */
        signOut: async () => {
          clearTimeout(pushTimer)
          if (auth.user && meta.localAt !== meta.syncedAt) await push()

          try { await kit.account.deleteSession({ sessionId: 'current' }) }
          catch { /* sessie was al weg */ }

          applyingRemote = true
          store.resetToDemo()
          save({ owner: null, syncedAt: null, localAt: null })
          auth.user = null
          auth.status = 'off'
          auth.lastSync = null

          // Na de volgende render: de demo mag niet als "eigen gegevens" bewaard blijven.
          await nextTick()
          applyingRemote = false
          try { localStorage.removeItem(STORAGE_KEY) } catch { /* geen opslag */ }
          // Uitgelogd: de volgende keer begint Kuza weer bij het welkomstscherm.
          setGuest(false)
        },
        syncNow: () => reconcile(),
      },
    }
  },
})
