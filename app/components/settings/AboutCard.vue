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
      {{ t('Kuza is Kinyarwanda voor "laat groeien". Net als je plantje laat Kuza je geld rustig groeien: je plant je maand, ziet waar je geld naartoe gaat en spaart voor wat jij belangrijk vindt.') }}
    </p>

    <button type="button" class="btn tactile btn-sm lavender news" @click="openNews">
      <ScrollText :size="15" aria-hidden="true" /> {{ t('Wat is er nieuw?') }}
      <span v-if="unseen" class="dot" :aria-label="t('Nieuw')" />
    </button>

    <ChangelogModal v-model:open="newsOpen" />
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ScrollText, Sprout } from '@lucide/vue'
import { hasSeen, markSeen } from '~/utils/changelog'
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

</style>
