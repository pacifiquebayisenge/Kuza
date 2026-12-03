<template>
  <Transition name="slide">
    <div v-if="note" :key="spendToast.key" class="spend-toast" role="status" aria-live="polite">
      <button type="button" class="toast-card" :class="{ over: isOver }" :aria-label="t('Sluiten')" @click="hideSpendNote">
        <span class="dot" :style="{ background: note.color }" aria-hidden="true" />
        <span class="text">
          <strong>{{ note.title }}</strong>
          <span class="detail money">{{ note.detail }}</span>
          <span v-if="note.percent !== null" class="bar" aria-hidden="true">
            <span class="fill" :style="{ width: `${note.percent}%`, background: note.color }" />
          </span>
        </span>
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, onBeforeUnmount, watch } from 'vue'
import { hideSpendNote, spendToast } from '~/utils/spendNote'

const note = computed(() => spendToast.note)
const isOver = computed(() => note.value?.source === 'budget-over' || note.value?.source === 'free-over')

let timer: ReturnType<typeof setTimeout> | undefined

watch(() => spendToast.key, () => {
  clearTimeout(timer)
  timer = setTimeout(hideSpendNote, 5000)
})

onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped lang="scss">
.spend-toast {
  position: fixed;
  // Boven het zwevende menu.
  bottom: calc(6rem + env(safe-area-inset-bottom));
  left: 50%;
  z-index: 55;
  width: min(24rem, calc(100vw - 2rem));
  translate: -50% 0;

  @include narrow { bottom: calc(5.6rem + env(safe-area-inset-bottom)); width: calc(100vw - 6.5rem); left: calc(50% - 2.4rem); }
}

.toast-card {
  display: flex;
  align-items: flex-start;
  gap: .65rem;
  width: 100%;
  padding: .75rem .9rem;
  border: 1px solid var(--mint-edge);
  border-radius: 1rem;
  background: var(--surface);
  box-shadow: 0 4px 0 var(--mint-edge), 0 14px 32px var(--shadow);
  color: var(--ink);
  text-align: left;
  cursor: pointer;

  &.over { border-color: var(--rose-edge); box-shadow: 0 4px 0 var(--rose-edge), 0 14px 32px var(--shadow); }
}

.dot { flex: none; width: .7rem; height: .7rem; margin-top: .3rem; border-radius: .25rem; }

.text { display: grid; flex: 1; gap: .15rem; min-width: 0; }

strong { font-size: .9rem; font-weight: 800; }

.detail { color: var(--ink-soft); font-size: .82rem; }

.bar {
  display: block;
  height: .4rem;
  margin-top: .3rem;
  border-radius: 999px;
  background: var(--surface-soft);
  overflow: hidden;
}

.fill { display: block; height: 100%; border-radius: inherit; transition: width .4s ease; }

.slide-enter-active, .slide-leave-active { transition: opacity .25s ease, transform .25s ease; }
.slide-enter-from, .slide-leave-to { opacity: 0; transform: translateY(10px); }
</style>
