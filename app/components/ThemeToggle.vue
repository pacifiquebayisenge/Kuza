<template>
  <button
    type="button"
    class="theme-toggle btn tactile btn-sm subtle btn-square"
    :aria-label="isDark ? 'Lichte modus' : 'Donkere modus'"
    :title="isDark ? 'Lichte modus' : 'Donkere modus'"
    @click="toggle"
  >
    <Sun v-if="isDark" :size="17" aria-hidden="true" />
    <Moon v-else :size="17" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { Moon, Sun } from '@lucide/vue'

const { isDark, toggle } = useTheme()
</script>

<style scoped lang="scss">
.theme-toggle.btn { width: 2.4rem; height: 2.4rem; min-height: 2.4rem; border-radius: 50%; }
</style>
