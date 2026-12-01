<template>
  <NuxtPwaManifest />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
useHead({ titleTemplate: title => (title ? `${title} · Kuza` : 'Kuza – laat je budget groeien') })
</script>

<style scoped lang="scss">
</style>
