<template>
  <article class="level-card surface" :class="{ compact }">
    <div class="plant-wrap">
      <GamePlantAvatar :level="progress.level.level" :mood="store.mood" :sleeping="sleeping" />
    </div>

    <div class="level-body">
      <p class="level-kicker">Level {{ progress.level.level }}</p>
      <h2>{{ progress.level.name }}</h2>

      <div class="xp">
        <div class="xp-track" role="progressbar" :aria-valuenow="progress.level.progress" aria-valuemin="0" aria-valuemax="100" :aria-label="t('Voortgang naar het volgende level')">
          <div class="xp-fill" :style="{ width: `${progress.level.progress}%` }" />
        </div>
        <p class="xp-text">
          <strong>{{ formatNumber(progress.xp, 0) }} XP</strong>
          <span v-if="progress.level.next !== null"> · {{ t('nog {xp} tot {level}', { xp: formatNumber(progress.level.next - progress.xp, 0), level: nextName }) }}</span>
          <span v-else> {{ t('· hoogste level bereikt') }}</span>
        </p>
      </div>

      <div class="chips">
        <span class="chip peach" :title="t('Beste reeks: {a} maanden', { a: progress.streak.best })">
          <Flame :size="15" aria-hidden="true" />
          {{ tn(progress.streak.current, '{n} maand op rij', '{n} maanden op rij') }}
        </span>
        <span class="chip butter">
          <Award :size="15" aria-hidden="true" />
          {{ progress.badges.length }} / {{ badgeDefinitions.length }} {{ t('badges') }}
        </span>
      </div>

      <NuxtLink v-if="compact" to="/groei" class="btn tactile btn-sm lavender more">
        {{ t('Bekijk je groei') }} <ArrowRight :size="15" aria-hidden="true" />
      </NuxtLink>
    </div>
  </article>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed } from 'vue'
import { ArrowRight, Award, Flame } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { sleeping } from '~/utils/season'
import { formatNumber } from '~/utils/format'
import { badgeDefinitions, levels, type GameProgress } from '~/utils/game'

const props = withDefaults(defineProps<{
  progress: GameProgress
  compact?: boolean
}>(), {
  compact: false,
})

const store = useBudgetStore()

const nextName = computed(() => t(levels[props.progress.level.level]?.name ?? ''))
</script>

<style scoped lang="scss">
.level-card {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  background: radial-gradient(ellipse at 0% 100%, var(--glow-mint), transparent 60%), linear-gradient(135deg, var(--surface), var(--glow-lavender));
}

.plant-wrap {
  flex: none;
  width: 8.5rem;
  padding: .4rem;
  border-radius: 1.1rem;
  background: color-mix(in srgb, var(--surface) 70%, transparent);
}

.compact .plant-wrap { width: 6.5rem; }

.level-body { display: grid; flex: 1; gap: .5rem; min-width: 0; }

.level-kicker { color: var(--ink-faint); font-size: .8rem; font-weight: 750; letter-spacing: .04em; text-transform: uppercase; }

h2 { font-size: 1.45rem; line-height: 1.1; }

.xp-track {
  height: .85rem;
  padding: 2px;
  border: 1px solid var(--lavender-edge);
  border-radius: 999px;
  background: var(--surface);
}

.xp-fill {
  height: 100%;
  min-width: .5rem;
  border-radius: inherit;
  background: linear-gradient(90deg, #cbb5f0, #9fdcbf);
  transition: width .6s ease;
}

.xp-text { margin-top: .3rem; color: var(--ink-soft); font-size: .84rem; }

.chips { display: flex; flex-wrap: wrap; gap: .4rem; }

.chip {
  display: inline-flex;
  align-items: center;
  gap: .3rem;
  padding: .2rem .6rem;
  border: 1px solid var(--edge);
  border-radius: 999px;
  background: var(--fill);
  font-size: .78rem;
  font-weight: 750;
}

.more { justify-self: start; }

@include mobile {
  .level-card { align-items: flex-start; gap: .9rem; }
  .plant-wrap, .compact .plant-wrap { width: 5.25rem; }
  h2 { font-size: 1.2rem; }
}
</style>
