<template>
  <button
    type="button"
    class="theme-toggle btn tactile btn-sm subtle btn-square"
    :aria-label="isDark ? t('Lichte modus') : t('Donkere modus')"
    :title="isDark ? t('Lichte modus') : t('Donkere modus')"
    @click="toggle"
  >
    <Sun v-if="isDark" :size="17" aria-hidden="true" />
    <Moon v-else :size="17" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { Moon, Sun } from '@lucide/vue'

const { isDark, toggle } = useTheme()
</script>

<style scoped lang="scss">
.theme-toggle.btn { width: 2.5rem; height: 2.5rem; min-height: 2.5rem; border-radius: $radius-small; }
</style>
