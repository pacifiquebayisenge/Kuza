<template>
  <dialog ref="dialog" class="confirm" :aria-labelledby="titleId" :aria-describedby="request?.message ? messageId : undefined" @cancel.prevent="answerConfirm(false)" @click="onBackdrop">
    <div v-if="request" ref="card" class="card" tabindex="-1">
      <span class="icon" :class="danger ? 'rose' : 'lavender'" aria-hidden="true">
        <Trash2 v-if="danger" :size="22" />
        <CircleHelp v-else :size="22" />
      </span>
      <h2 :id="titleId">{{ request.title }}</h2>
      <p v-if="request.message" :id="messageId" class="message">{{ request.message }}</p>
      <footer class="actions">
        <button type="button" class="btn tactile subtle" @click="answerConfirm(false)">{{ request.cancel ?? t('Annuleren') }}</button>
        <button type="button" class="btn tactile" :class="danger ? 'rose' : 'mint'" @click="answerConfirm(true)">
          {{ request.confirm ?? t('Bevestigen') }}
        </button>
      </footer>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import { CircleHelp, Trash2 } from '@lucide/vue'
import { answerConfirm, confirmState } from '~/utils/confirm'
import { feedback } from '~/utils/feedback'
import { t } from '~/utils/i18n'

const dialog = ref<HTMLDialogElement | null>(null)
const card = ref<HTMLDivElement | null>(null)
const titleId = useId()
const messageId = useId()

const request = computed(() => confirmState.current)
const danger = computed(() => request.value?.tone === 'danger')

async function sync(value: typeof request.value) {
  const element = dialog.value

  if (!element) return

  if (value && !element.open) {
    // Ook boven een ander open venster: showModal legt het bovenop.
    element.showModal()
    feedback('tap')
    await nextTick()

    // De focus op het venster zelf, niet op een knop: anders tekent Safari er een rand rond.
    // Met Tab kom je daarna gewoon bij Annuleren en Bevestigen.
    card.value?.focus({ preventScroll: true })
  }

  if (!value && element.open) element.close()
}

watch(request, sync, { flush: 'post' })

// Een vraag die al openstond (bv. net na een wissel van layout) verschijnt ook meteen.
onMounted(() => sync(request.value))

function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) answerConfirm(false)
}
</script>

<style scoped lang="scss">
.confirm {
  width: min(24rem, calc(100vw - 2rem));
  max-width: none;
  margin: auto;
  padding: 0;
  border: 0;
  background: transparent;
  overflow: visible;

  &::backdrop { background: rgb(40 38 54 / 40%); }
  &[open] { animation: pop .18s ease-out; }
}

.card {
  display: grid;
  justify-items: center;
  gap: .6rem;
  padding: 1.4rem 1.3rem 1.2rem;
  border: 1px solid var(--line);
  border-radius: $radius-card;
  background: var(--surface);
  box-shadow: 0 6px 0 var(--line-strong), 0 24px 60px var(--shadow);
  color: var(--ink);
  text-align: center;

  &:focus { outline: none; }
}

.icon { @include icon-tile(3rem); margin-bottom: .2rem; }

h2 { font-size: 1.15rem; font-weight: 800; line-height: 1.3; }

.message { color: var(--ink-soft); font-size: .9rem; line-height: 1.45; }

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: .6rem;
  width: 100%;
  margin-top: .6rem;
}

@keyframes pop {
  from { opacity: 0; transform: scale(.94); }
}
</style>
