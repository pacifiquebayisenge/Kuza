<template>
  <ul class="badges">
    <li v-for="badge in badgeDefinitions" :key="badge.id" class="badge-item" :class="[badge.pastel, { locked: !earned.includes(badge.id) }]">
      <span class="medal">
        <component :is="icons[badge.id]" :size="24" aria-hidden="true" />
      </span>
      <p class="badge-title">{{ t(badge.title) }}</p>
      <p class="badge-text">{{ t(badge.description) }}</p>
      <span class="badge-xp">{{ earned.includes(badge.id) ? t('Behaald') : `+${badge.xp} XP` }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import type { Component } from 'vue'
import {
  Milestone,
  CalendarCheck, Crown, Flame, Footprints, Gem, HandCoins, Leaf, NotebookPen, Ruler, Shield, ShieldCheck, Sparkles, Target,
} from '@lucide/vue'
import { badgeDefinitions, type BadgeId } from '~/utils/game'

defineProps<{ earned: BadgeId[] }>()

const icons: Record<BadgeId, Component> = {
  'eerste-maand': Footprints,
  'eerste-storting': HandCoins,
  'drie-doelen': Sparkles,
  'buffer-half': Shield,
  'buffer-vol': ShieldCheck,
  'halfweg': Milestone,
  'doel-bereikt': Target,
  'reeks-3': Flame,
  'reeks-6': Crown,
  'spaarquote-20': Gem,
  'zuinig': Leaf,
  'perfecte-maand': CalendarCheck,
  'boekhouder': NotebookPen,
  'binnen-de-lijntjes': Ruler,
}
</script>

<style scoped lang="scss">
.badges {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
  gap: .8rem;

  @include mobile { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem; }
}

.badge-item {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: .3rem;
  padding: 1rem .75rem;
  border: 1px solid var(--edge);
  border-radius: 1.1rem;
  background: color-mix(in srgb, var(--fill) 35%, var(--surface));
  text-align: center;
  transition: transform .18s ease;

  &:hover { transform: translateY(-2px); }

  &.locked {
    border-style: dashed;
    border-color: var(--line-strong);
    background: var(--surface-soft);

    .medal { color: var(--ink-faint); background: var(--track); box-shadow: 0 3px 0 var(--line-strong); filter: grayscale(1); }
    .badge-title { color: var(--ink-soft); }
  }
}

.medal {
  @include icon-tile(3.2rem);
  margin-bottom: .2rem;
  border-radius: 50%;
}

.badge-title { font-size: .92rem; font-weight: 800; }

.badge-text { color: var(--ink-faint); font-size: .76rem; line-height: 1.35; }

.badge-xp {
  margin-top: .2rem;
  padding: .1rem .5rem;
  border-radius: 999px;
  background: var(--surface);
  font-size: .7rem;
  font-weight: 800;
}
</style>
