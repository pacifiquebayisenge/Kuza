import { shallowReactive } from 'vue'
import type { ConfirmRequest } from '../types/ui'

interface Pending extends ConfirmRequest {
  resolve: (ok: boolean) => void
}

/** De vraag die nu openstaat; ConfirmDialog in de layout toont ze. */
export const confirmState = shallowReactive<{ current: Pending | null }>({ current: null })

/**
 * Eigen versie van window.confirm in de stijl van Kuza.
 * Geeft true als je bevestigt, false als je annuleert of het venster sluit.
 */
export function askConfirm(request: ConfirmRequest): Promise<boolean> {
  // Een vorige vraag die nog openstaat, telt als geannuleerd.
  confirmState.current?.resolve(false)

  return new Promise((resolve) => {
    confirmState.current = { ...request, resolve }
  })
}

export function answerConfirm(ok: boolean) {
  const pending = confirmState.current

  if (!pending) return
  confirmState.current = null
  pending.resolve(ok)
}
