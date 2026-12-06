<template>
  <li class="entry" :class="{ pending }">
    <span class="dot" :style="{ background: color }" aria-hidden="true" />
    <div class="info">
      <p class="name">
        {{ name }}
        <span v-if="pending" class="pending-tag">{{ t('te bevestigen') }}</span>
      </p>
      <p class="meta">
        <span v-for="item in meta" :key="item">{{ item }}</span>
      </p>
    </div>
    <div class="amount">
      <p class="money main">{{ formatEuro(amount) }}</p>
      <p v-if="monthly !== amount" class="money sub">{{ t('{bedrag} deze maand', { bedrag: formatEuro(monthly) }) }}</p>
    </div>
    <div v-if="!locked" class="actions">
      <button
        v-if="pending"
        type="button"
        class="btn tactile btn-sm mint confirm"
        :aria-label="t('{a}: bedrag klopt, bevestigen', { a: name })"
        @click="emit('confirm')"
      >
        <Check :size="15" aria-hidden="true" /> <span class="confirm-label">{{ t('Klopt') }}</span>
      </button>
      <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('{a} bewerken', { a: name })" @click="emit('edit')">
        <Pencil :size="15" aria-hidden="true" />
      </button>
      <button type="button" class="btn tactile btn-sm rose btn-square" :aria-label="t('{a} verwijderen', { a: name })" @click="emit('remove')">
        <Trash2 :size="15" aria-hidden="true" />
      </button>
    </div>
  </li>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { Check, Pencil, Trash2 } from '@lucide/vue'
import { formatEuro } from '~/utils/format'

withDefaults(defineProps<{
  name: string
  amount: number
  monthly: number
  meta: string[]
  color: string
  pending?: boolean
  locked?: boolean
}>(), {
  pending: false,
  locked: false,
})

const emit = defineEmits<{
  confirm: []
  edit: []
  remove: []
}>()
</script>

<style scoped lang="scss">
.entry {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: .85rem;
  padding: .8rem .5rem;
  border-bottom: 1px solid var(--track);
  border-radius: .8rem;
  transition: background .2s ease;

  &:last-child { border-bottom: 0; }

  &.pending {
    background: repeating-linear-gradient(135deg, var(--stripe-a), var(--stripe-a) 10px, var(--stripe-b) 10px, var(--stripe-b) 20px);

    .main { color: var(--ink-soft); }
  }

  @include mobile {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: .4rem .7rem;

    .actions { grid-column: 2 / -1; justify-content: flex-end; }
  }
}

.dot { align-self: start; width: .85rem; height: .85rem; margin-top: .3rem; border-radius: .3rem; }

.name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: .4rem;
  font-weight: 750;
  overflow-wrap: anywhere;
}

.pending-tag {
  padding: .05rem .45rem;
  border: 1px solid var(--butter-edge);
  border-radius: 999px;
  background: var(--butter);
  font-size: .68rem;
  font-weight: 750;
}

.meta {
  display: flex;
  flex-direction: column;
  gap: .1rem;
  margin-top: .15rem;
  color: var(--ink-faint);
  font-size: .8rem;
  font-weight: 600;
}

.amount { align-self: start; text-align: right; }

.main { font-weight: 800; }

.sub { color: var(--ink-faint); font-size: .76rem; }

.actions { display: flex; gap: .4rem; }

.confirm { padding-inline: .7rem; }

@include tablet {
  .confirm-label { display: none; }
  .confirm { padding-inline: 0; width: 2.1rem; }
}

@include mobile {
  .confirm-label { display: inline; }
  .confirm { width: auto; padding-inline: .7rem; }
}
</style>
