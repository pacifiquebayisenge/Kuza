<template>
  <dialog ref="dialog" class="modal modal-bottom sm:modal-middle" :aria-labelledby="titleId" @close="onClose">
    <div class="modal-box sheet" :class="{ wide }">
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

watch(open, sync)
onMounted(() => sync(open.value))
</script>

<style scoped lang="scss">
.sheet {
  max-width: 32rem;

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
