<template>
  <article
    v-bind="$attrs"
    class="pace surface"
    role="button"
    tabindex="0"
    :aria-label="t('Uitleg bij deze week nog vrij')"
    @click="open = true"
    @keydown.enter.prevent="open = true"
    @keydown.space.prevent="open = true"
  >
    <ChevronRight class="go" :size="16" aria-hidden="true" />
    <div class="week">
      <span class="icon sky"><CalendarDays :size="18" aria-hidden="true" /></span>
      <div>
        <p class="label">{{ t('Deze week nog vrij') }}</p>
        <p class="money value">{{ formatEuro(pace.thisWeek) }}</p>
        <p class="sub">{{ t('{bedrag} per dag', { bedrag: formatEuro(pace.perDay) }) }} · {{ tn(pace.daysLeftInWeek, 'nog {n} dag', 'nog {n} dagen') }}</p>
      </div>
    </div>

    <p class="forecast" :class="tone">
      <component :is="tone === 'ok' ? TrendingUp : TrendingDown" :size="16" aria-hidden="true" />
      <span v-if="pace.hasTrend">
        <I18nStrong text="Aan dit tempo hou je op {datum} {bedrag} over." :values="{ datum: dayMonth, bedrag: formatEuro(pace.forecast) }" :plain="['datum']" />
      </span>
      <span v-else>
        <I18nStrong text="Geef je niets extra uit, dan hou je op {datum} {bedrag} over." :values="{ datum: dayMonth, bedrag: formatEuro(pace.forecast) }" :plain="['datum']" />
      </span>
    </p>
  </article>

  <AppModal v-model:open="open" :title="t('Deze week nog vrij')">
    <PaceDetail v-if="open" />
  </AppModal>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { CalendarDays, ChevronRight, TrendingDown, TrendingUp } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatDayMonth, formatEuro } from '~/utils/format'
import { monthPace } from '~/utils/pace'

defineOptions({ inheritAttrs: false })

const store = useBudgetStore()
const open = ref(false)

const pace = computed(() => monthPace(store.summary.free, store.outsidePlan, new Date(), store.settings.weekStart))
const dayMonth = computed(() => formatDayMonth(pace.value.lastDay, Number(store.today.split('-')[1]) - 1))

/** Rood als je in het rood dreigt te gaan, oranje als er minder dan 10 % overblijft. */
const tone = computed(() => {
  if (pace.value.forecast < 0) return 'bad'
  if (pace.value.forecast < store.summary.free * 0.1) return 'warn'

  return 'ok'
})
</script>

<style scoped lang="scss">
.pace {
  position: relative;
  display: grid;
  gap: .8rem;
  align-content: start;
  cursor: pointer;
  transition: transform .15s ease;

  &:hover { transform: translateY(-2px); }
  &:hover .go { color: var(--ink-soft); }
  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 3px; }
}

.go { position: absolute; top: 1rem; right: 1rem; color: var(--ink-faint); transition: color .15s ease; }

.week { display: flex; align-items: flex-start; gap: .8rem; }

.icon { @include icon-tile(2.4rem); }

.label { color: var(--ink-soft); font-size: .85rem; font-weight: 700; }

.value { font-size: 1.6rem; font-weight: 850; letter-spacing: -.035em; line-height: 1.15; }

.sub { color: var(--ink-faint); font-size: .8rem; font-weight: 600; }

.forecast {
  display: flex;
  align-items: flex-start;
  gap: .45rem;
  padding: .55rem .7rem;
  border-radius: .75rem;
  font-size: .84rem;
  line-height: 1.4;

  svg { flex: none; margin-top: .1rem; }

  &.ok { background: color-mix(in srgb, var(--mint) 45%, var(--surface)); }
  &.warn { background: color-mix(in srgb, var(--butter) 60%, var(--surface)); }
  &.bad { background: color-mix(in srgb, var(--rose) 60%, var(--surface)); }
}
</style>
