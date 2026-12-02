<template>
  <section class="surface theme-card">
    <h2><span class="icon sky"><Palette :size="18" aria-hidden="true" /></span> {{ t('Weergave') }}</h2>
    <div class="options" role="radiogroup" :aria-label="t('Thema')">
      <label v-for="option in options" :key="option.value" class="option" :class="{ on: preference === option.value }">
        <input type="radio" name="theme" class="sr-only" :value="option.value" :checked="preference === option.value" @change="setPreference(option.value)">
        <component :is="option.icon" :size="20" aria-hidden="true" />
        <span>{{ option.label }}</span>
      </label>
    </div>
    <p class="muted small">{{ t('"Systeem" volgt de instelling van je toestel.') }}</p>
  </section>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { Monitor, Moon, Palette, Sun } from '@lucide/vue'
import type { ThemePreference } from '~/utils/theme'

const { preference, setPreference } = useTheme()

const options: Array<{ value: ThemePreference, label: string, icon: typeof Sun }> = [
  { value: 'licht', label: t('Licht'), icon: Sun },
  { value: 'donker', label: t('Donker'), icon: Moon },
  { value: 'systeem', label: t('Systeem'), icon: Monitor },
]
</script>

<style scoped lang="scss">
.theme-card { display: grid; gap: .9rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .6rem;
}

.option {
  display: grid;
  justify-items: center;
  gap: .35rem;
  padding: .8rem .5rem;
  border: 1px solid var(--line-strong);
  border-radius: .9rem;
  background: var(--surface-soft);
  font-size: .86rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform .15s ease, box-shadow .15s ease;

  &:hover { transform: translateY(-1px); }

  &.on {
    border-color: var(--lavender-edge);
    background: var(--lavender);
    box-shadow: 0 3px 0 var(--lavender-edge);
  }

  &:has(input:focus-visible) { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}

.small { font-size: .82rem; }
</style>
