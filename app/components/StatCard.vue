<template>
  <component
    :is="to ? NuxtLink : (clickable ? 'button' : 'article')"
    :to="to"
    :type="clickable && !to ? 'button' : undefined"
    class="stat-card surface"
    :class="[tone, { linked: to || clickable }]"
  >
    <!-- Binnenlaag: zo kan de tegel zijn schikking aanpassen aan zijn eigen breedte (container query). -->
    <span class="inner">
      <span class="icon"><slot name="icon" /></span>
      <span class="body">
        <span class="stat-label">{{ label }}</span>
        <span class="money value" :aria-label="formatEuro(value)"><span aria-hidden="true">{{ formatEuro(shown) }}</span></span>
        <span v-if="hint" class="hint">{{ hint }}</span>
      </span>
    </span>
    <ChevronRight v-if="to || clickable" class="go" :size="16" aria-hidden="true" />
  </component>
</template>

<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import { computed, resolveComponent } from 'vue'
import { useCountUp } from '~/composables/useCountUp'
import type { Pastel } from '~/types/budget'
import { formatEuro } from '~/utils/format'

const props = withDefaults(defineProps<{
  label: string
  value: number
  hint?: string
  tone?: Pastel

  /** Maakt van de tegel een link naar die pagina. */
  to?: string

  /** Maakt van de tegel een knop (bv. om een uitleg te openen); luister naar @click. */
  clickable?: boolean

  /** Telt het bedrag op wanneer je de app opent, één keer per sessie onder deze naam. */
  countUp?: string
}>(), {
  hint: '',
  tone: 'lavender',
})

const NuxtLink = resolveComponent('NuxtLink')

/** Op het overzicht telt het bedrag op wanneer je de app opent (zie `countUp`); elders staat het er meteen. */
const counter = props.countUp ? useCountUp(() => props.value, 1400, { once: props.countUp }) : null
const shown = computed(() => counter?.value ?? props.value)
</script>

<style scoped lang="scss">
.stat-card {
  position: relative;
  display: block;
  min-width: 0;

  // De tegel kijkt naar zijn eigen breedte, niet naar het scherm.
  container-type: inline-size;
}

// Een knop centreert zijn inhoud verticaal; deze tegel moet bovenaan beginnen zoals de rest.
button.stat-card {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
}

.inner {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: .9rem;
}

.icon { @include icon-tile(2.6rem); flex: none; }

.linked {
  width: 100%;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  text-decoration: none;
  transition: transform .15s ease, box-shadow .15s ease;

  &:hover { transform: translateY(-2px); }
  &:hover .go { color: var(--ink-soft); }
  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 3px; }
}

.go { position: absolute; top: .9rem; right: .8rem; color: var(--ink-faint); transition: color .15s ease; }

.body { display: grid; min-width: 0; }

.stat-label { color: var(--ink-soft); font-size: .85rem; font-weight: 700; }

.value {
  margin-top: .1rem;
  font-variant-numeric: tabular-nums;
  font-size: clamp(1.25rem, 2.2vw, 1.6rem);
  font-weight: 800;
  letter-spacing: -.035em;
}

.hint { margin-top: .15rem; color: var(--ink-faint); font-size: .8rem; font-weight: 600; }

@include mobile {
  .stat-card { padding: .9rem; }
  .icon { width: 2.1rem; height: 2.1rem; }
  .value { font-size: 1.15rem; }
  .hint { font-size: .74rem; }
}

// Smalle tegel (bv. twee naast elkaar op een gsm): icoon boven de tekst.
@container (max-width: 15rem) {
  .inner { flex-direction: column; gap: .6rem; }
}

// Brede tegel (bv. alleen op een rij op een gsm): icoon links, naam en uitleg in het midden,
// het bedrag groot rechts. Zo blijft er geen lege ruimte rechts over.
@container (min-width: 20rem) {
  .inner {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'icon label value'
      'icon hint value';
    grid-template-rows: auto auto;
    column-gap: .8rem;
    row-gap: .15rem;
    align-content: center;
    align-items: center;
  }

  .body { display: contents; }
  .icon { grid-area: icon; }
  .stat-label { grid-area: label; }
  .hint { grid-area: hint; margin-top: 0; }
  .value { grid-area: value; margin: 0; padding-right: .25rem; font-size: 1.45rem; text-align: right; }

  // Met een pijltje (link naar een pagina) wat plaats houden rechts.
  .linked .value { padding-right: 1.25rem; }
}
</style>
