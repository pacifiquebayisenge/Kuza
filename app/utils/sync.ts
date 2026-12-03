/** Wat Kuza per toestel onthoudt over het synchroniseren met je account. */
export interface SyncMeta {

  /** Het account waarmee dit toestel gekoppeld is. */
  owner: string | null

  /** updated_at van de versie in je account bij de laatste sync. */
  syncedAt: string | null

  /** Wanneer je op dit toestel voor het laatst iets wijzigde. */
  localAt: string | null
}

export type SyncDecision =
  | 'push' // dit toestel is nieuwer: naar je account sturen
  | 'pull' // je account is nieuwer: ophalen
  | 'none' // alles is gelijk
  | 'ask-upload' // nieuw account, er staat al iets op dit toestel: meenemen?
  | 'ask-conflict' // je account én dit toestel hebben elk eigen gegevens

const time = (value: string | null | undefined) => (value ? new Date(value).getTime() : 0)

/**
 * Beslist wat er moet gebeuren bij het inloggen of terugkomen in de app.
 * `remoteAt` is updated_at van je account, of null als er nog niets staat.
 */
export function decideSync(meta: SyncMeta, userId: string, remoteAt: string | null): SyncDecision {
  const linked = meta.owner === userId

  if (!remoteAt) {
    // Nog niets in je account.
    if (linked) return 'push'

    return meta.localAt ? 'ask-upload' : 'push'
  }

  if (!linked) {
    // Eerste keer op dit toestel met dit account. Niets eigens gewijzigd? Gewoon ophalen.
    return meta.localAt ? 'ask-conflict' : 'pull'
  }

  const remote = time(remoteAt)
  const synced = time(meta.syncedAt)
  const local = time(meta.localAt)
  const remoteChanged = remote > synced
  const localChanged = local > synced

  if (remoteChanged && localChanged) return remote >= local ? 'pull' : 'push'
  if (remoteChanged) return 'pull'
  if (localChanged) return 'push'

  return 'none'
}

export const SYNC_KEY = 'kuza:sync'

export function readSyncMeta(): SyncMeta {
  try {
    const raw = JSON.parse(localStorage.getItem(SYNC_KEY) ?? '{}') as Partial<SyncMeta>

    return { owner: raw.owner ?? null, syncedAt: raw.syncedAt ?? null, localAt: raw.localAt ?? null }
  }
  catch {
    return { owner: null, syncedAt: null, localAt: null }
  }
}

export function writeSyncMeta(meta: SyncMeta) {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify(meta))
  }
  catch {
    // Geen opslag: de volgende keer vragen we het gewoon opnieuw.
  }
}
