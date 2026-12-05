<template>
  <section class="surface about-card">
    <div class="about-head">
      <span class="brand-icon lavender" aria-hidden="true"><Sprout :size="24" /></span>
      <div>
        <h2>Kuza</h2>
        <p class="muted small">{{ t('Versie {versie}', { versie: version }) }}</p>
      </div>
    </div>

    <p class="story">
      {{ t('Kuza betekent "laten groeien" in het Swahili. Net als je plantje laat Kuza je geld rustig groeien: je plant je maand, ziet waar je geld naartoe gaat en spaart voor wat jij belangrijk vindt.') }}
    </p>

    <button type="button" class="btn tactile btn-sm lavender news" @click="openNews">
      <ScrollText :size="15" aria-hidden="true" /> {{ t('Wat is er nieuw?') }}
      <span v-if="unseen" class="dot" :aria-label="t('Nieuw')" />
    </button>

    <AppModal v-model:open="newsOpen" :title="t('Wat is er nieuw?')">
      <ol class="releases">
        <li v-for="(release, index) in changelog" :key="release.version" class="release" :class="{ latest: index === 0 }">
          <div class="release-head">
            <span class="badge-version">{{ release.version }}</span>
            <strong>{{ t(release.title) }}</strong>
            <span class="muted small when">{{ dateLabel(release.date) }}</span>
          </div>
          <ul class="items">
            <li v-for="item in release.items" :key="item">{{ t(item) }}</li>
          </ul>
        </li>
      </ol>
    </AppModal>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ScrollText, Sprout } from '@lucide/vue'
import { changelog, hasSeen, markSeen } from '~/utils/changelog'
import { formatDayMonth } from '~/utils/format'
import { t } from '~/utils/i18n'

const version = useRuntimeConfig().public.appVersion
const newsOpen = ref(false)
const unseen = ref(false)

onMounted(() => {
  unseen.value = !hasSeen(version)
})

function openNews() {
  newsOpen.value = true
  unseen.value = false
  markSeen(version)
}

function dateLabel(iso: string) {
  return formatDayMonth(Number(iso.slice(8, 10)), Number(iso.slice(5, 7)) - 1)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.about-card { display: grid; gap: .9rem; align-content: start; grid-column: 1 / -1; }

.about-head { display: flex; align-items: center; gap: .8rem; }

.brand-icon { @include icon-tile(2.75rem); }

h2 { font-size: 1.25rem; }

.small { font-size: .82rem; }

.story { max-width: 42rem; line-height: 1.55; color: var(--ink-soft); }

.news { position: relative; justify-self: start; }

.dot {
  position: absolute;
  top: -.25rem;
  right: -.25rem;
  width: .7rem;
  height: .7rem;
  border: 2px solid var(--surface);
  border-radius: 50%;
  background: #e8789a;
}

.releases { display: grid; gap: 1.1rem; }

.release { display: grid; gap: .5rem; padding-bottom: 1rem; border-bottom: 1px dashed var(--line); }

.release:last-child { padding-bottom: 0; border-bottom: none; }

.release-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: .5rem; }

.when { margin-left: auto; }

.badge-version {
  padding: .1rem .45rem;
  font-size: .72rem;
  font-weight: 800;
  border-radius: .45rem;
  background: var(--surface-soft);
  color: var(--ink-soft);
}

.latest .badge-version { background: var(--lavender); color: var(--ink); }

.items { display: grid; gap: .35rem; font-size: .92rem; line-height: 1.45; }
</style>
