<template>
  <button
    type="button"
    class="privacy-toggle btn tactile btn-sm subtle btn-square"
    :aria-label="hidden ? 'Bedragen tonen' : 'Bedragen verbergen'"
    :aria-pressed="hidden"
    :title="hidden ? 'Bedragen tonen' : 'Bedragen verbergen'"
    @click="store.toggleHideAmounts()"
  >
    <EyeOff v-if="hidden" :size="17" aria-hidden="true" />
    <Eye v-else :size="17" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'

const store = useBudgetStore()
const hidden = computed(() => store.settings.hideAmounts)
</script>

<style scoped lang="scss">
.privacy-toggle.btn { width: 2.4rem; height: 2.4rem; min-height: 2.4rem; border-radius: 50%; }
</style>
