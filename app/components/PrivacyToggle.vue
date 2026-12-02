<template>
  <button
    type="button"
    class="privacy-toggle btn tactile btn-sm subtle btn-square"
    :aria-label="hidden ? t('Bedragen tonen') : t('Bedragen verbergen')"
    :aria-pressed="hidden"
    :title="hidden ? t('Bedragen tonen') : t('Bedragen verbergen')"
    @click="store.toggleHideAmounts()"
  >
    <EyeOff v-if="hidden" :size="17" aria-hidden="true" />
    <Eye v-else :size="17" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'

const store = useBudgetStore()
const hidden = computed(() => store.settings.hideAmounts)
</script>

<style scoped lang="scss">
.privacy-toggle.btn { width: 2.5rem; height: 2.5rem; min-height: 2.5rem; border-radius: $radius-small; }
</style>
