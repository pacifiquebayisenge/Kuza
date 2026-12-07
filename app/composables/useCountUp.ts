import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

/** Snelle start, zachte landing. */
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

/** Bedragen die deze sessie al optelden (zie `once`). */
const played = new Set<string>()

interface CountUpOptions {

  /**
   * Tel maar één keer op per keer dat je de app opent, onder deze naam.
   * Kom je later terug naar de pagina, of verandert het bedrag, dan staat het er meteen.
   */
  once?: string

  /** Begin bij het tonen meteen op het echte bedrag; tel enkel bij een wijziging. */
  fromValue?: boolean

  /** Wacht zoveel ms voor het optellen begint, enkel als het bedrag stijgt. */
  riseDelay?: number
}

/**
 * Telt een bedrag op naar zijn echte waarde: vanaf 0 bij het tonen, daarna bij elke wijziging
 * vanaf de vorige waarde (tenzij `once`). Wie minder beweging wil, ziet meteen het eindbedrag.
 */
export function useCountUp(source: () => number, duration = 700, options: CountUpOptions = {}) {
  const skip = options.fromValue || (options.once !== undefined && played.has(options.once))
  const shown = ref(skip ? source() : 0)
  let frame = 0
  let delayTimer: ReturnType<typeof setTimeout> | undefined

  const reducedMotion = () => typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  function animate(to: number) {
    cancelAnimationFrame(frame)
    clearTimeout(delayTimer)

    if (reducedMotion()) {
      shown.value = to

      return
    }

    if (options.riseDelay && to > shown.value) {
      delayTimer = setTimeout(() => run(to), options.riseDelay)

      return
    }

    run(to)
  }

  function run(to: number) {
    const from = shown.value
    const start = performance.now()

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)

      shown.value = progress < 1 ? from + (to - from) * easeOutCubic(progress) : to
      frame = progress < 1 ? requestAnimationFrame(step) : 0
    }

    frame = requestAnimationFrame(step)
  }

  onMounted(() => {
    if (skip) return
    if (options.once !== undefined) played.add(options.once)
    animate(source())
  })

  watch(source, (to) => {
    if (options.once === undefined) animate(to)
    else if (frame) animate(to)
    else shown.value = to
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    clearTimeout(delayTimer)
  })

  return shown
}
