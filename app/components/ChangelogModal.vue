<template>
  <AppModal v-model:open="open" :title="t('Wat is er nieuw?')">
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
</template>

<script setup lang="ts">
import { changelog } from '~/utils/changelog'
import { formatDayMonth } from '~/utils/format'
import { t } from '~/utils/i18n'

const open = defineModel<boolean>('open', { required: true })

function dateLabel(iso: string) {
  return formatDayMonth(Number(iso.slice(8, 10)), Number(iso.slice(5, 7)) - 1)
}
</script>

<style scoped lang="scss">
.small { font-size: .82rem; }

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
