<template>
  <dialog ref="dialog" class="modal modal-bottom sm:modal-middle" :aria-labelledby="titleId" @close="onClose">
    <div ref="box" class="modal-box sheet" :class="{ wide }">
      <header class="sheet-head">
        <h2 :id="titleId">{{ title }}</h2>
        <button type="button" class="btn tactile subtle btn-sm btn-square" :aria-label="t('Sluiten')" @click="open = false">
          <X :size="16" aria-hidden="true" />
        </button>
      </header>
      <slot />
    </div>
    <form method="dialog" class="modal-backdrop">
      <button type="submit" :aria-label="t('Sluiten')">{{ t('sluiten') }}</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { X } from '@lucide/vue'

withDefaults(defineProps<{ title: string, wide?: boolean }>(), { wide: false })

const open = defineModel<boolean>('open', { default: false })
const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

function sync(value: boolean) {
  const element = dialog.value

  if (!element) return
  if (value && !element.open) element.showModal()
  if (!value && element.open) element.close()
}

/**
 * Na het sluiten zet de browser de focus terug op de tegel die de popup opende. Met de vinger
 * of muis toont Safari daar dan een dikke focusrand; die is enkel nuttig voor wie met het toetsenbord werkt.
 */
let pointerUsed = false

function onClose() {
  open.value = false
  if (pointerUsed) setTimeout(() => (document.activeElement as HTMLElement | null)?.blur?.(), 0)
}

function trackPointer() {
  pointerUsed = true
}

function trackKeyboard(event: KeyboardEvent) {
  if (event.key === 'Tab' || event.key === 'Enter' || event.key === ' ') pointerUsed = false
}

onMounted(() => {
  window.addEventListener('pointerdown', trackPointer, true)
  window.addEventListener('keydown', trackKeyboard, true)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', trackPointer, true)
  window.removeEventListener('keydown', trackKeyboard, true)
})

/*
 * Als een echte gsm-popup: sta je bovenaan en trek je naar beneden, dan schuift de popup mee
 * en gaat hij dicht als je ver of snel genoeg trekt. Anders veert hij terug.
 */
const box = ref<HTMLElement | null>(null)
let startY = 0
let startTime = 0
let pulled = 0
let canPull = false
let pulling = false

/** Enkel als onderblad (gsm), niet als venster in het midden. */
const isSheet = () => window.matchMedia('(max-width: 639px)').matches

function onTouchStart(event: TouchEvent) {
  const element = box.value
  const target = event.target as HTMLElement | null

  canPull = Boolean(element && isSheet() && element.scrollTop <= 0 && !target?.closest('input[type="range"], [data-no-pull]'))
  pulling = false
  pulled = 0
  startY = event.touches[0]!.clientY
  startTime = Date.now()
}

function onTouchMove(event: TouchEvent) {
  const element = box.value

  if (!canPull || !element) return
  const distance = event.touches[0]!.clientY - startY

  if (!pulling) {
    // Naar boven vegen = gewoon scrollen in de popup.
    if (distance < -4) {
      canPull = false

      return
    }

    if (distance < 6 || element.scrollTop > 0) return
    pulling = true
  }

  event.preventDefault()
  pulled = Math.max(0, distance)
  element.style.transition = 'none'
  element.style.transform = `translateY(${pulled}px)`
}

function resetPull() {
  const element = box.value

  if (!element) return
  element.style.transition = ''
  element.style.transform = ''
}

function onTouchEnd() {
  const element = box.value

  if (!pulling || !element) return
  pulling = false
  const fast = pulled / Math.max(1, Date.now() - startTime) > 0.6

  element.style.transition = 'transform .2s ease'

  if (pulled > 120 || (fast && pulled > 40)) {
    element.style.transform = 'translateY(100%)'

    setTimeout(() => {
      open.value = false
      setTimeout(resetPull, 50)
    }, 180)
  }
  else {
    element.style.transform = 'translateY(0)'
    setTimeout(resetPull, 220)
  }
}

onMounted(() => {
  const element = box.value

  element?.addEventListener('touchstart', onTouchStart, { passive: true })
  element?.addEventListener('touchmove', onTouchMove, { passive: false })
  element?.addEventListener('touchend', onTouchEnd)
  element?.addEventListener('touchcancel', onTouchEnd)
})

onBeforeUnmount(() => {
  const element = box.value

  element?.removeEventListener('touchstart', onTouchStart)
  element?.removeEventListener('touchmove', onTouchMove)
  element?.removeEventListener('touchend', onTouchEnd)
  element?.removeEventListener('touchcancel', onTouchEnd)
})

watch(open, (value) => {
  if (value) resetPull()
  sync(value)
})

onMounted(() => sync(open.value))
</script>

<style scoped lang="scss">
// Geen elastisch "bounce"-effect binnen een popup, en niet doorscrollen naar de pagina erachter.
.modal { overscroll-behavior: none; }

.sheet {
  max-width: 32rem;
  overscroll-behavior: none;

  &.wide { max-width: 50rem; }

  max-height: calc(100dvh - 2rem);
  border: 1px solid var(--line);
  border-radius: $radius-card;
  background: var(--surface);
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $gap;
  margin-bottom: 1rem;

  h2 { font-size: 1.3rem; }
}

.modal-backdrop { background: rgb(40 38 54 / 35%); }

@media (max-width: 639px) {
  .sheet {
    max-width: none;
    padding-bottom: calc(1.5rem + env(safe-area-inset-bottom));
    border-radius: $radius-card $radius-card 0 0;
  }

  .sheet::before {
    content: '';
    display: block;
    width: 2.5rem;
    height: .3rem;
    margin: -.6rem auto .8rem;
    border-radius: 999px;
    background: var(--line-strong);
  }
}
</style>
