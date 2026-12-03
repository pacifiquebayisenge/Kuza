<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">{{ t('Naam van de spaarpot') }}</span>
      <input v-model.trim="name" class="input field" required maxlength="60" :placeholder="t('bv. Spaarrekening, nieuwe fiets')">
    </label>

    <div class="split">
      <FormsMoneyInput v-model="saved" :label="t('Staat er nu al op')" :required="false" />
      <FormsMoneyInput v-model="monthly" :label="t('Elke maand erbij')" :required="false" />
    </div>
    <p class="small muted">{{ t('Heb je al een spaarrekening of potje? Vul in hoeveel erop staat; Kuza telt vanaf daar verder.') }}</p>

    <label class="check">
      <input v-model="withTarget" type="checkbox" class="toggle toggle-success">
      {{ t('Ik spaar naar een bepaald bedrag') }}
    </label>

    <div v-if="withTarget" class="split">
      <FormsMoneyInput v-model="target" :label="t('Doelbedrag')" />
      <label class="row">
        <span class="field-label">{{ t('Tegen (optioneel)') }}</span>
        <input v-model="deadline" class="input field" type="month" :aria-invalid="pastDeadline">
      </label>
    </div>

    <p v-if="pastDeadline" class="past" role="alert">{{ t('Die maand is al voorbij. Kies {maand} of later.', { maand: formatMonth(thisMonth) }) }}</p>
    <p v-else-if="hint" class="hint">{{ hint }}</p>

    <fieldset class="row">
      <legend class="field-label">{{ t('Kleur') }}</legend>
      <div class="swatches">
        <label v-for="option in pastelOptions" :key="option.value" class="swatch" :title="t(option.label)">
          <input v-model="color" type="radio" name="goal-color" :value="option.value" class="sr-only">
          <span :style="{ background: pastelHex[option.value] }" :class="{ picked: color === option.value }" />
          <span class="sr-only">{{ t(option.label) }}</span>
        </label>
      </div>
    </fieldset>

    <label class="check">
      <input v-model="emergency" type="checkbox" class="toggle toggle-success">
      {{ t('Dit is mijn noodfonds') }}
    </label>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">{{ t('Annuleren') }}</button>
      <button type="submit" class="btn tactile mint" :disabled="!valid">{{ t('Bewaren') }}</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import type { Pastel, SavingsGoal } from '~/types/budget'
import { pastelHex, pastelOptions } from '~/utils/colors'
import { formatEuro, formatMonth } from '~/utils/format'
import { requiredMonthly } from '~/utils/goals'

const props = defineProps<{ initial?: SavingsGoal | null }>()

const emit = defineEmits<{
  save: [draft: Omit<SavingsGoal, 'id'>]
  cancel: []
}>()

const now = new Date()
const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

const name = ref(props.initial?.name ?? '')
const target = ref<number | null>(props.initial?.target ? props.initial.target : null)

// Nieuwe potten starten met een doelbedrag; een bestaande pot zonder doel blijft zo.
const withTarget = ref(props.initial ? props.initial.target > 0 : true)

// Een nieuwe pot start leeg, zodat je meteen kunt typen in plaats van achter "0,00".
const saved = ref<number | null>(props.initial ? props.initial.saved : null)
const monthly = ref<number | null>(props.initial ? props.initial.monthly : null)
const deadline = ref(props.initial?.deadline ?? '')
const color = ref<Pastel>(props.initial?.color ?? 'lavender')
const emergency = ref(props.initial?.emergency ?? false)

/** Een einddatum in het verleden kan niet, behalve een bestaande die je niet aanraakte. */
const pastDeadline = computed(() => withTarget.value && Boolean(deadline.value) && deadline.value < thisMonth && deadline.value !== props.initial?.deadline)

const valid = computed(() => name.value.length > 0 && !pastDeadline.value && (!withTarget.value || (target.value !== null && target.value > 0)))

const hint = computed(() => {
  if (!withTarget.value || !deadline.value || !target.value) return ''

  const needed = requiredMonthly({
    id: '', name: '', color: color.value, target: target.value, saved: saved.value ?? 0, monthly: 0, deadline: deadline.value,
  })

  return needed === null ? '' : t('Om dit te halen moet je {a} per maand opzijzetten.', { a: formatEuro(needed) })
})

function submit() {
  if (!valid.value) return

  emit('save', {
    name: name.value,

    // 0 = geen doelbedrag: gewoon een pot die groeit.
    target: withTarget.value ? target.value ?? 0 : 0,
    saved: saved.value ?? 0,
    monthly: monthly.value ?? 0,
    deadline: withTarget.value && deadline.value ? deadline.value : undefined,
    color: color.value,
    emergency: emergency.value,
  })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

fieldset { border: 0; padding: 0; margin: 0; }

.small { margin-top: -.4rem; font-size: .8rem; }

.swatches { display: flex; flex-wrap: wrap; gap: .5rem; }

.swatch span:first-of-type {
  display: block;
  width: 2rem;
  height: 2rem;
  border: 2px solid var(--surface);
  border-radius: .7rem;
  box-shadow: 0 0 0 1px var(--line);
  cursor: pointer;
  transition: transform .15s ease, box-shadow .15s ease;

  &.picked { transform: translateY(-2px); box-shadow: 0 0 0 2px var(--ink-soft); }
}

.swatch:has(input:focus-visible) span:first-of-type { outline: 3px solid #8e6cc0; outline-offset: 2px; }

.past { color: var(--danger-ink); font-size: .82rem; font-weight: 600; }

.hint {
  padding: .55rem .75rem;
  border-radius: .7rem;
  background: var(--track);
  color: var(--ink-soft);
  font-size: .86rem;
  font-weight: 600;
}
</style>
