<template>
  <NuxtPwaManifest />
  <!-- Bij een taalwissel wordt alles opnieuw opgebouwd, zodat ook vaste lijsten (menu, keuzes) de nieuwe taal krijgen. -->
  <NuxtLayout :key="locale">
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import { watch } from 'vue'
import { locale, localeTag, t } from '~/utils/i18n'

useHead({
  titleTemplate: title => (title ? `${title} · Kuza` : t('Kuza – laat je budget groeien')),
  htmlAttrs: { lang: () => localeTag(locale.value) },
})

watch(locale, (value) => {
  document.documentElement.lang = localeTag(value)
})
</script>

<style scoped lang="scss">
</style>
