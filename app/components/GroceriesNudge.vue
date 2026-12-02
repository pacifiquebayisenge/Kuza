<template>
  <aside v-if="visible" class="nudge" role="note">
    <span class="cart" aria-hidden="true">🛒</span>
    <p>
      <strong>{{ t('Nog geen boodschappen deze maand.') }}</strong>
      <span class="muted">{{ t('Al naar de winkel geweest? Noteer het bij Uitgaves.') }}</span>
    </p>
    <NuxtLink to="/logboek?nieuw=1" class="btn tactile btn-sm mint">{{ t('Noteren') }}</NuxtLink>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { hasGroceries } from '~/utils/groceries'
import { t } from '~/utils/i18n'

const store = useBudgetStore()
const visible = computed(() => store.isCurrent && !store.isClosed && !hasGroceries(store.month))
</script>

<style scoped lang="scss">
.nudge {
  display: flex;
  align-items: center;
  gap: .75rem;
  margin-bottom: $gap;
  padding: .7rem .9rem;
  border: 1px dashed var(--mint-edge);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--mint) 35%, var(--surface));
  font-size: .86rem;
  line-height: 1.35;

  p { flex: 1; min-width: 0; }
  strong { display: block; }
  .btn { flex: none; }
}

.cart {
  display: inline-block;
  font-size: 1.4rem;
  animation: wiggle 2.8s ease-in-out infinite;
}

@keyframes wiggle {
  0%, 80%, 100% { transform: rotate(0); }
  85% { transform: rotate(-12deg); }
  90% { transform: rotate(10deg); }
  95% { transform: rotate(-6deg); }
}

@media (prefers-reduced-motion: reduce) {
  .cart { animation: none; }
}
</style>
