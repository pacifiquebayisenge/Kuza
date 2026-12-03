<template>
  <ul v-if="records.length" class="records">
    <li v-for="record in records" :key="record.id" class="record" :class="record.pastel">
      <span class="trophy"><Trophy :size="18" aria-hidden="true" /></span>
      <div class="body">
        <p class="title">
          {{ record.title }}
          <span v-if="record.isNew" class="new">{{ t('Nieuw!') }}</span>
        </p>
        <p class="value money">{{ record.value }}</p>
        <p class="when muted">{{ record.month ? formatMonth(record.month) : t('tot nu toe') }}</p>
      </div>
    </li>
  </ul>
  <p v-else class="muted empty">{{ t('Je eerste records verschijnen na {n} afgeronde maanden met genoteerde uitgaven.', { n: MIN_MONTHS }) }}</p>
</template>

<script setup lang="ts">
import { Trophy } from '@lucide/vue'
import { formatMonth } from '~/utils/format'
import { t } from '~/utils/i18n'
import { MIN_MONTHS, type PersonalRecord } from '~/utils/records'

defineProps<{ records: PersonalRecord[] }>()
</script>

<style scoped lang="scss">
.records {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: .75rem;

  @include mobile {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: .55rem;

    // Een oneven laatste tegel staat niet alleen op een halve rij, maar neemt de volle breedte.
    > :last-child:nth-child(odd) { grid-column: 1 / -1; }
  }
}

.record {
  display: flex;
  align-items: flex-start;
  gap: .7rem;
  padding: .85rem;
  border: 1px solid var(--edge);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--fill) 40%, var(--surface));

  // Op de gsm: beker boven de tekst, zodat twee kaartjes naast elkaar passen.
  @include mobile {
    flex-direction: column;
    gap: .45rem;
    padding: .7rem;
  }
}

.trophy {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.2rem;
  height: 2.2rem;
  border: 1px solid var(--btn-edge, var(--edge));
  border-radius: .75rem;
  background: var(--btn-fill, var(--fill));
  box-shadow: 0 3px 0 var(--btn-edge, var(--edge));
  color: var(--btn-ink, var(--ink));
}

.body { display: grid; gap: .1rem; min-width: 0; }

.title { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem; font-size: .84rem; font-weight: 700; }

.new {
  padding: .05rem .45rem;
  border-radius: 999px;
  background: var(--butter);
  box-shadow: 0 2px 0 var(--butter-edge);
  font-size: .68rem;
  font-weight: 850;
}

.value { font-size: clamp(1rem, 4.4vw, 1.2rem); font-weight: 850; letter-spacing: -.02em; }

.when { font-size: .76rem; }

.empty { font-size: .9rem; }
</style>
