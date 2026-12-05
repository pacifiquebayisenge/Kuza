import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

/** Snelle start, zachte landing. */
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

/**
 * Telt een bedrag snel op naar zijn echte waarde: bij het openen van de pagina vanaf 0,
 * daarna bij elke wijziging vanaf de vorige waarde. Wie minder beweging wil, ziet meteen het eindbedrag.
 */
export function useCountUp(source: () => number, duration = 700) {
  const shown = ref(0)
  let frame = 0

  const reducedMotion = () => typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  function animate(to: number) {
    cancelAnimationFrame(frame)

    if (reducedMotion()) {
      shown.value = to

      return
    }

    const from = shown.value
    const start = performance.now()

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)

      shown.value = progress < 1 ? from + (to - from) * easeOutCubic(progress) : to
      if (progress < 1) frame = requestAnimationFrame(step)
    }

    frame = requestAnimationFrame(step)
  }

  onMounted(() => animate(source()))
  watch(source, to => animate(to))
  onBeforeUnmount(() => cancelAnimationFrame(frame))

  return shown
}
