<template>
  <div class="report-page">
    <PageHeader :eyebrow="t('Maandrapport')" :title="formatMonthTitle(store.selectedMonth)" :intro="t('Hoe ging je maand? Een kort overzicht om te bewaren of te delen.')">
      <template #actions>
        <MonthSwitcher class="no-print" />
        <button v-if="report.hasData" type="button" class="btn tactile mint no-print" @click="storyOpen = true">
          <Sparkles :size="16" aria-hidden="true" /> {{ t('Maandverhaal') }}
        </button>
        <button type="button" class="btn tactile subtle no-print" @click="share">
          <Share2 :size="16" aria-hidden="true" /> {{ copied ? t('Gekopieerd ✓') : t('Delen') }}
        </button>
        <button type="button" class="btn tactile lavender no-print" @click="printReport">
          <FileDown :size="16" aria-hidden="true" /> {{ t('PDF') }}
        </button>
      </template>
    </PageHeader>

    <section v-if="!report.hasData" class="surface empty">
      <p class="muted">{{ t('Voor {maand} zijn er nog geen gegevens.', { maand: formatMonth(store.selectedMonth) }) }}</p>
    </section>

    <template v-else>
      <section class="hero surface">
        <div class="hero-plant"><GamePlantAvatar :level="store.progress.level.level" /></div>
        <div class="hero-text">
          <span class="state-pill" :class="report.closed ? 'mint' : 'butter'">{{ report.closed ? t('Afgesloten') : t('Nog lopend') }}</span>
          <p class="hero-line">
            {{ t('{n} van {totaal} maandquests voltooid', { n: report.questsDone, totaal: report.questsTotal }) }}
            · <strong>+{{ report.questXp }} XP</strong>
          </p>
          <p class="muted small">{{ plannedRate > 0 ? t('Spaarquote {pct} van {gepland} gepland', { pct: formatPercent(report.savingsRate), gepland: formatPercent(plannedRate) }) : t('Spaarquote {pct}', { pct: formatPercent(report.savingsRate) }) }}<template v-if="report.topCategory"> · {{ t('grootste kostenpost: {categorie}', { categorie: report.topCategory.label.toLowerCase() }) }}</template></p>
        </div>
      </section>

      <section class="tiles">
        <button
          v-for="tile in tiles"
          :key="tile.kind"
          type="button"
          class="tile surface"
          :class="tile.tone"
          :aria-label="t('Berekening van {tegel}', { tegel: tile.label })"
          @click="openTile = tile.kind"
        >
          <ChevronRight class="go no-print" :size="16" aria-hidden="true" />
          <p class="tile-label">{{ tile.label }}</p>
          <p class="money tile-value">{{ formatEuro(tile.value) }}</p>
          <p v-if="tile.delta !== null" class="delta" :class="tile.deltaTone">
            {{ tile.delta > 0 ? '▲' : tile.delta < 0 ? '▼' : '=' }}
            {{ t('{bedrag} t.o.v. vorige maand', { bedrag: formatEuro(Math.abs(tile.delta)) }) }}
          </p>
          <p v-else-if="tile.note" class="delta neutral">{{ tile.note }}</p>
        </button>
      </section>

      <GameMonthStory v-model:open="storyOpen" :month="store.selectedMonth" @year="value => { storyYear = value; yearOpen = true }" />
      <GameYearStory v-if="storyYear" v-model:open="yearOpen" :year="storyYear" />

      <AppModal :open="openTile !== null" :title="openTitle" @update:open="value => { if (!value) openTile = null }">
        <ReportTileDetail v-if="openTile" :kind="openTile" :report="report" />
      </AppModal>

      <div class="columns">
        <section class="surface">
          <h2>{{ t('In het kort') }}</h2>
          <ul class="lines">
            <li v-for="line in report.lines" :key="line.text" :class="line.tone">
              <span class="line-icon">
                <Check v-if="line.tone === 'goed'" :size="14" aria-hidden="true" />
                <AlertTriangle v-else :size="14" aria-hidden="true" />
              </span>
              {{ line.text }}
            </li>
          </ul>
        </section>

        <section class="surface">
          <h2>{{ report.logged ? t('Uitgegeven per categorie') : t('Gepland per categorie') }}</h2>
          <LogbookCategoryBudgets v-if="report.logged" :items="store.budgets" :changes="store.changes" />
          <ChartsCategoryBars v-else :items="store.categories" />
        </section>
      </div>

      <p class="print-footer">Kuza · {{ t('maandrapport {maand}', { maand: formatMonth(store.selectedMonth) }) }} · {{ store.fullName }}</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { AlertTriangle, Check, ChevronRight, FileDown, Share2, Sparkles } from '@lucide/vue'
import type { ReportTileKind } from '~/components/ReportTileDetail.vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatMonth, formatMonthTitle, formatPercent } from '~/utils/format'
import { monthReport } from '~/utils/report'

useHead({ title: t('Maandrapport') })

const store = useBudgetStore()
const copied = ref(false)
const openTile = ref<ReportTileKind | null>(null)
const storyOpen = ref(false)
const yearOpen = ref(false)
const storyYear = ref<number | null>(null)

const report = computed(() => monthReport(store.state, store.selectedMonth, new Date()))

/** Wat je volgens je spaarpotten zou sparen, als deel van je inkomen. */
const plannedRate = computed(() => report.value.income > 0 ? Math.round((report.value.plannedSavings / report.value.income) * 1000) / 10 : 0)

const tiles = computed(() => {
  const r = report.value

  return [
    { kind: 'inkomen' as const, label: t('Inkomen'), value: r.income, tone: 'lavender', delta: r.previous?.income ?? null, deltaTone: (r.previous?.income ?? 0) >= 0 ? 'up' : 'down', note: '' },
    { kind: 'uitgegeven' as const, label: r.logged ? t('Uitgegeven') : t('Kosten (gepland)'), value: r.spent, tone: 'peach', delta: r.previous?.spent ?? null, deltaTone: (r.previous?.spent ?? 0) <= 0 ? 'up' : 'down', note: '' },
    { kind: 'gespaard' as const, label: t('Gespaard'), value: r.saved, tone: 'mint', delta: r.previous?.saved ?? null, deltaTone: (r.previous?.saved ?? 0) >= 0 ? 'up' : 'down', note: '' },
    { kind: 'over' as const, label: t('Over'), value: r.rest, tone: r.rest < 0 ? 'rose' : 'sky', delta: null, deltaTone: '', note: t('na wat je echt uitgaf en stortte') },
  ]
})

const openTitle = computed(() => tiles.value.find(tile => tile.kind === openTile.value)?.label ?? '')

/** Korte tekst om te delen, zonder rekeningnummers of andere persoonlijke details. */
function summaryText(): string {
  const r = report.value

  return [
    `Kuza · ${formatMonthTitle(r.month)}`,
    `${t('Inkomen')}: ${formatEuro(r.income)}`,
    `${r.logged ? t('Uitgegeven') : t('Kosten')}: ${formatEuro(r.spent)}`,
    `${t('Gespaard')}: ${formatEuro(r.saved)} (${formatPercent(r.savingsRate)})`,
    `${t('Over')}: ${formatEuro(r.rest)}`,
    '',
    ...r.lines.map(l => `${l.tone === 'goed' ? '✓' : '!'} ${l.text}`),
  ].join('\n').replace(/ /g, ' ')
}

async function share() {
  const text = summaryText()

  try {
    if (navigator.share) {
      await navigator.share({ title: t('Maandrapport {maand}', { maand: formatMonth(report.value.month) }), text })

      return
    }

    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  }
  catch {
    // Delen geannuleerd of niet toegestaan: niets aan de hand.
  }
}

/** De browser bewaart de pagina als PDF via "Afdrukken"; de printopmaak verbergt menu's en knoppen. */
function printReport() {
  window.print()
}
</script>

<style scoped lang="scss">
.empty { text-align: center; }

.hero {
  display: flex;
  align-items: center;
  gap: 1.2rem;
  margin-bottom: $gap;
  background: radial-gradient(ellipse at 0% 100%, var(--glow-mint), transparent 60%), var(--surface);
}

.hero-plant { flex: none; width: 6rem; }

.hero-text { display: grid; gap: .35rem; justify-items: start; }

.state-pill {
  padding: .15rem .6rem;
  border: 1px solid var(--edge);
  border-radius: 999px;
  background: var(--fill);
  font-size: .76rem;
  font-weight: 800;
}

.hero-line { font-size: 1.05rem; font-weight: 650; }

.small { font-size: .85rem; }

.tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: $gap;
  margin-bottom: $gap;

  @include compact { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  @include mobile { gap: .6rem; }
}

.tile {
  position: relative;
  display: grid;
  align-content: start;
  gap: .15rem;
  width: 100%;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: transform .15s ease;

  &:active { transform: translateY(1px); }

  .go { position: absolute; top: .9rem; right: .9rem; color: var(--ink-faint); }
  border-top: 5px solid var(--btn-fill, var(--fill));

  @include mobile { padding: .9rem; }
}

.tile-label { color: var(--ink-soft); font-size: .84rem; font-weight: 700; }

.tile-value { font-size: clamp(1.15rem, 2.2vw, 1.5rem); font-weight: 850; letter-spacing: -.03em; }

.delta {
  font-size: .74rem;
  font-weight: 700;

  &.up { color: var(--success-ink); }
  &.down { color: var(--danger-ink); }
  &.neutral { color: var(--ink-faint); }
}

.columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: $gap;
  align-items: start;

  @include tablet { grid-template-columns: minmax(0, 1fr); }

  h2 { margin-bottom: .9rem; font-size: 1.1rem; }
}

.lines {
  display: grid;
  gap: .55rem;

  li { display: flex; align-items: flex-start; gap: .55rem; font-size: .92rem; line-height: 1.4; }
}

.line-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.4rem;
  height: 1.4rem;
  border-radius: .45rem;

  .goed & { background: var(--mint); }
  .let-op & { background: var(--butter); }
}

.print-footer { display: none; }

@media print {
  .print-footer { display: block; margin-top: 1.5rem; color: #6f6d80; font-size: .8rem; text-align: center; }
}
</style>
