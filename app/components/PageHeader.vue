<template>
  <header class="page-header">
    <div>
      <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
      <h1>{{ title }}</h1>
      <p v-if="intro" class="intro">{{ intro }}</p>
    </div>
    <div v-if="$slots.actions" class="actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  eyebrow?: string
  intro?: string
}>(), {
  eyebrow: '',
  intro: '',
})
</script>

<style scoped lang="scss">
.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: $gap;
  margin-bottom: 1.5rem;
}

.eyebrow {
  color: var(--ink-faint);
  font-size: .85rem;
  font-weight: 700;

  &::first-letter { text-transform: uppercase; }
}

h1 { font-size: clamp(1.9rem, 4vw, 2.8rem); }

.intro { max-width: 46ch; margin-top: .4rem; color: var(--ink-soft); }

.actions { display: flex; align-items: center; flex-wrap: wrap; gap: .6rem; }

@include narrow {
  .page-header { align-items: stretch; flex-direction: column; margin-bottom: 1.1rem; }
  .actions { width: 100%; }
  .actions > :deep(.btn) { flex: 1; }
}
</style>
