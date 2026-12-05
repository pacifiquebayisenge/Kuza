import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** Hoe ver je moet trekken (px) voor er ververst wordt. */
export const PULL_THRESHOLD = 70

/**
 * Trek-om-te-verversen voor een vak dat zelf scrollt: trek je naar beneden terwijl je bovenaan staat,
 * dan volgt de inhoud je vinger (met weerstand). Laat je los voorbij de drempel, dan wordt `refresh` uitgevoerd.
 */
export function usePullToRefresh(el: Ref<HTMLElement | null>, enabled: () => boolean, refresh: () => Promise<unknown>) {
  const pull = ref(0)
  const refreshing = ref(false)
  const dragging = ref(false)
  let startY: number | null = null

  function onStart(event: TouchEvent) {
    if (!enabled() || refreshing.value || (el.value?.scrollTop ?? 1) > 0) return
    startY = event.touches[0]?.clientY ?? null
    dragging.value = startY !== null
  }

  function onMove(event: TouchEvent) {
    if (startY === null) return
    const dy = (event.touches[0]?.clientY ?? startY) - startY

    if (dy <= 0) {
      pull.value = 0

      return
    }

    // Weerstand: hoe verder je trekt, hoe trager het meegaat.
    pull.value = Math.min(110, dy * 0.45)
    if (event.cancelable) event.preventDefault()
  }

  async function onEnd() {
    if (startY === null) return
    startY = null
    dragging.value = false

    if (pull.value < PULL_THRESHOLD) {
      pull.value = 0

      return
    }

    refreshing.value = true
    pull.value = PULL_THRESHOLD

    try {
      await Promise.all([refresh(), new Promise(resolve => setTimeout(resolve, 900))])
    }
    finally {
      refreshing.value = false
      pull.value = 0
    }
  }

  onMounted(() => {
    const node = el.value

    if (!node) return
    node.addEventListener('touchstart', onStart, { passive: true })
    node.addEventListener('touchmove', onMove, { passive: false })
    node.addEventListener('touchend', onEnd)
    node.addEventListener('touchcancel', onEnd)
  })

  onBeforeUnmount(() => {
    const node = el.value

    node?.removeEventListener('touchstart', onStart)
    node?.removeEventListener('touchmove', onMove)
    node?.removeEventListener('touchend', onEnd)
    node?.removeEventListener('touchcancel', onEnd)
  })

  return { pull, refreshing, dragging }
}
