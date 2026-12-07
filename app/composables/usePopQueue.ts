import { computed, onScopeDispose, reactive, ref, watch, type Ref } from 'vue'
import { nextPop, POP_GAP_MS, POP_OPENING_MS, type PopKind } from '~/utils/popQueue'

/** Eén gedeelde wachtrij voor de hele app (per keer dat je de app opent). */
const wanting = reactive(new Set<PopKind>())
const active = ref<PopKind | null>(null)
const shown: PopKind[] = []
const dialogOpen = ref(false)
let waiting = false
let gapTimer: ReturnType<typeof setTimeout> | undefined
let observer: MutationObserver | undefined
const openedAt = Date.now()
let pausedUntil = 0
let pauseTimer: ReturnType<typeof setTimeout> | undefined

function pick() {
  if (active.value || waiting || Date.now() < pausedUntil) return
  const kind = nextPop(wanting, { shown, dialogOpen: dialogOpen.value, opening: Date.now() - openedAt < POP_OPENING_MS })

  if (!kind) return
  active.value = kind
  shown.push(kind)
}

/** Na het sluiten even wachten, dan mag de volgende. */
function release(kind: PopKind) {
  if (active.value !== kind) return
  active.value = null
  waiting = true
  clearTimeout(gapTimer)

  gapTimer = setTimeout(() => {
    waiting = false
    pick()
  }, POP_GAP_MS)
}

/**
 * Even niets laten opduiken, bv. terwijl een animatie speelt die je moet kunnen zien
 * (een spaarpot die volloopt). Daarna komt wat wachtte gewoon aan de beurt.
 */
export function pausePops(ms: number) {
  pausedUntil = Math.max(pausedUntil, Date.now() + ms)
  clearTimeout(pauseTimer)
  pauseTimer = setTimeout(pick, pausedUntil - Date.now() + 10)
}

/** Kijkt mee of er een venster openstaat (formulieren, bevestigingen). */
function watchDialogs() {
  if (observer || typeof document === 'undefined') return

  const check = () => {
    dialogOpen.value = document.querySelector('dialog[open]') !== null
    pick()
  }

  observer = new MutationObserver(check)
  observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] })
  check()
}

/**
 * Meld je aan voor de wachtrij. `wants` zegt of je iets te tonen hebt; toon het enkel zolang
 * `isActive` waar is. Wordt `wants` onwaar terwijl je aan de beurt bent, dan schuift de rij door.
 */
export function usePop(kind: PopKind, wants: Ref<boolean>) {
  watchDialogs()

  watch(wants, (value) => {
    if (value) wanting.add(kind)
    else {
      wanting.delete(kind)
      release(kind)
    }

    pick()
  }, { immediate: true })

  onScopeDispose(() => {
    wanting.delete(kind)
    release(kind)
  })

  return {
    isActive: computed(() => active.value === kind),

    /** Klaar met dit ene item; heb je er nog meer (bv. een tweede badge), dan komt dat na de pauze. */
    next: () => release(kind),
  }
}
