<template>
  <section class="surface preview-card">
    <h2><span class="icon butter"><FlaskConical :size="18" aria-hidden="true" /></span> {{ t('Voorproefjes') }}</h2>
    <p class="muted small">{{ t('Bekijk nu al wat anders pas later komt. Dit verandert niets aan je budget.') }}</p>

    <div class="group">
      <span class="field-label">{{ t('Seizoen') }}</span>
      <div class="chips" role="radiogroup" :aria-label="t('Seizoen')">
        <button
          v-for="option in seasons"
          :key="option.id"
          type="button"
          role="radio"
          class="chip"
          :class="{ active: seasonOverride === option.id }"
          :aria-checked="seasonOverride === option.id"
          @click="previewSeason(option.id)"
        >
          {{ option.label }}
        </button>
      </div>
      <p class="muted small">{{ t('Standaard staat het seizoensthema uit: de app houdt haar gewone kleuren, je tuin volgt wel altijd het seizoen. Op "Volgens de kalender" kleurt de app mee met het seizoen. Je keuze geldt voor dit toestel.') }}</p>
    </div>

    <label class="switch-row">
      <span>
        <span class="field-label">{{ t('Slaapstand van je plantje') }}</span>
        <span class="muted small block">{{ t("Vanzelf tussen 23 u en 6 u. Zet aan om het nu te zien.") }}</span>
      </span>
      <input v-model="sleepPreview" type="checkbox" class="toggle toggle-success">
    </label>

    <div class="group">
      <span class="field-label">{{ t('Feestjes') }}</span>
      <div class="chips">
        <button v-for="effect in effectsList" :key="effect.id" type="button" class="btn tactile btn-sm subtle" @click="burst(effect.id)">
          {{ effect.label }}
        </button>
      </div>
      <p class="muted small">{{ t('Staat "beweging beperken" aan op je toestel, dan zie je geen feestjes.') }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { FlaskConical } from '@lucide/vue'
import { burst, type EffectKind } from '~/utils/effects'
import { t } from '~/utils/i18n'
import { previewSeason, type SeasonChoice, seasonOverride, sleepPreview } from '~/utils/season'

const seasons: { id: SeasonChoice, label: string }[] = [
  { id: 'uit', label: t('Uit') },
  { id: 'kalender', label: t('Volgens de kalender') },
  { id: 'winter', label: `❄️ ${t('Winter')}` },
  { id: 'lente', label: `🌸 ${t('Lente')}` },
  { id: 'zomer', label: `☀️ ${t('Zomer')}` },
  { id: 'herfst', label: `🍂 ${t('Herfst')}` },
]

const effectsList: { id: EffectKind, label: string }[] = [
  { id: 'munten', label: `🪙 ${t('Loon binnen')}` },
  { id: 'blaadjes', label: `🍃 ${t('Paaseitje (logo)')}` },
  { id: 'sneeuw', label: `❄️ ${t('Kerstmis')}` },
  { id: 'confetti', label: `🎉 ${t('Nieuwjaar')}` },
  { id: 'eitjes', label: `🥚 ${t('Pasen')}` },
]
</script>

<style scoped lang="scss">
.preview-card { display: grid; gap: .9rem; }

h2 { display: flex; align-items: center; gap: .5rem; font-size: 1.05rem; }

.icon { @include icon-tile(2rem); }

.group { display: grid; gap: .45rem; }

.chips { display: flex; flex-wrap: wrap; gap: .4rem; }

.chip {
  padding: .4rem .8rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink-soft);
  font-size: .84rem;
  font-weight: 750;
  cursor: pointer;

  &.active { border-color: var(--season-edge, var(--lavender-edge)); background: var(--season, var(--lavender)); color: var(--ink); }
}

.switch-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }

.small { font-size: .8rem; }
.block { display: block; }
</style>
