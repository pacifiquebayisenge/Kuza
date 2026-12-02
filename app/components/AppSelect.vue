<template>
  <div class="app-select">
    <button
      ref="trigger"
      type="button"
      class="trigger"
      :class="{ open }"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-label="label ? `${label}: ${current?.label ?? ''}` : undefined"
      @click="show"
      @keydown.down.prevent="show"
      @keydown.up.prevent="show"
    >
      <span v-if="current?.color" class="dot" :style="{ background: current.color }" aria-hidden="true" />
      <span class="value">{{ current?.label ?? placeholder }}</span>
      <ChevronDown :size="17" class="chevron" aria-hidden="true" />
    </button>

    <dialog ref="dialog" class="menu" :class="{ sheet: asSheet, up: openUp }" :style="menuStyle" @close="open = false" @click="onBackdrop">
      <p v-if="asSheet && label" class="menu-title">{{ label }}</p>
      <ul ref="list" role="listbox" :aria-label="label" @keydown="onKey">
        <li v-for="(option, index) in options" :key="String(option.value)">
          <button
            type="button"
            role="option"
            class="option"
            :class="{ on: option.value === model }"
            :aria-selected="option.value === model"
            :data-index="index"
            @click="choose(option.value)"
          >
            <span v-if="option.color" class="dot" :style="{ background: option.color }" aria-hidden="true" />
            <span class="option-label">{{ option.label }}</span>
            <Check v-if="option.value === model" :size="16" class="tick" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </dialog>
  </div>
</template>

<script setup lang="ts" generic="T extends string | number">
import { computed, nextTick, ref } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'
import type { SelectOption } from '~/types/ui'
import { feedback } from '~/utils/feedback'

const props = withDefaults(defineProps<{
  options: SelectOption<T>[]
  /** Voor schermlezers en als titel van het menu op een telefoon. */
  label?: string
  placeholder?: string
}>(), {
  label: '',
  placeholder: '—',
})

const model = defineModel<T>({ required: true })

const trigger = ref<HTMLButtonElement | null>(null)
const dialog = ref<HTMLDialogElement | null>(null)
const list = ref<HTMLUListElement | null>(null)
const open = ref(false)
const asSheet = ref(false)
const openUp = ref(false)
const menuStyle = ref<Record<string, string>>({})

const current = computed(() => props.options.find(o => o.value === model.value))

/**
 * Op een telefoon schuift het menu van onderen in, zoals de andere vensters.
 * Op een groter scherm hangt het onder (of boven) de knop.
 * Een <dialog> ligt altijd bovenop, ook in een ander venster, dus niets wordt afgeknipt.
 */
async function show() {
  const element = dialog.value
  const button = trigger.value
  if (!element || !button || open.value) return
  asSheet.value = window.matchMedia('(max-width: 639px)').matches
  if (asSheet.value) {
    menuStyle.value = {}
  }
  else {
    const rect = button.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom - 12
    const height = Math.min(320, props.options.length * 44 + 12)
    openUp.value = below < height && rect.top > below
    menuStyle.value = {
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      maxHeight: `${Math.max(160, Math.min(320, openUp.value ? rect.top - 12 : below))}px`,
      ...(openUp.value ? { bottom: `${window.innerHeight - rect.top + 6}px` } : { top: `${rect.bottom + 6}px` }),
    }
  }
  element.showModal()
  open.value = true
  feedback('tap')
  await nextTick()
  const selected = list.value?.querySelector<HTMLButtonElement>('.option.on') ?? list.value?.querySelector<HTMLButtonElement>('.option')
  selected?.focus()
  selected?.scrollIntoView({ block: 'nearest' })
}

function close() {
  dialog.value?.close()
  open.value = false
  trigger.value?.focus()
}

function choose(value: T) {
  model.value = value
  close()
}

/** Een tik naast het menu sluit het. */
function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) close()
}

/** Pijltjes, Home en End springen tussen de opties. */
function onKey(event: KeyboardEvent) {
  const buttons = [...(list.value?.querySelectorAll<HTMLButtonElement>('.option') ?? [])]
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
  let next = -1
  if (event.key === 'ArrowDown') next = Math.min(buttons.length - 1, index + 1)
  else if (event.key === 'ArrowUp') next = Math.max(0, index - 1)
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = buttons.length - 1
  else if (event.key === 'Tab') { event.preventDefault(); close(); return }
  if (next >= 0) {
    event.preventDefault()
    buttons[next]?.focus()
  }
}
</script>

<style scoped lang="scss">
.app-select { position: relative; min-width: 0; }

.trigger {
  display: flex;
  align-items: center;
  gap: .55rem;
  width: 100%;
  min-height: 2.75rem;
  padding: .55rem .8rem;
  border: 1px solid var(--line-strong);
  border-radius: .8rem;
  background: var(--surface-soft);
  box-shadow: 0 2px 0 var(--line-strong);
  color: var(--ink);
  font: inherit;
  font-weight: 650;
  text-align: left;
  cursor: pointer;
  transition: border-color .15s ease, transform .1s ease;

  &:hover { border-color: var(--lavender-edge); }
  &:active { transform: translateY(1px); box-shadow: 0 1px 0 var(--line-strong); }
  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 2px; }
  &.open { border-color: var(--lavender-edge); }
  &.open .chevron { transform: rotate(180deg); }
}

.value { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.chevron { flex: none; color: var(--ink-soft); transition: transform .2s ease; }

.dot { flex: none; width: .7rem; height: .7rem; border-radius: .25rem; }

.menu {
  position: fixed;
  inset: auto;
  margin: 0;
  padding: .35rem;
  overflow-y: auto;
  border: 1px solid var(--line-strong);
  border-radius: 1rem;
  background: var(--surface);
  box-shadow: 0 4px 0 var(--line-strong), 0 18px 40px var(--shadow);
  color: var(--ink);

  &::backdrop { background: transparent; }

  &[open] { animation: drop .16s ease-out; }
  &.up[open] { animation-name: rise; }

  // Telefoon: een blad dat van onderen inschuift.
  &.sheet {
    inset: auto 0 0;
    width: 100%;
    max-width: none;
    max-height: 70dvh;
    padding: .9rem .9rem calc(1rem + env(safe-area-inset-bottom));
    border-radius: 1.4rem 1.4rem 0 0;
    box-shadow: 0 -10px 40px var(--shadow);

    &::backdrop { background: rgb(40 38 54 / 35%); }
    &[open] { animation: slide-up .22s ease-out; }

    &::before {
      content: '';
      display: block;
      width: 2.5rem;
      height: .3rem;
      margin: 0 auto .7rem;
      border-radius: 999px;
      background: var(--line-strong);
    }
  }
}

.menu-title { margin: 0 .4rem .5rem; color: var(--ink-soft); font-size: .82rem; font-weight: 800; letter-spacing: .03em; text-transform: uppercase; }

ul { display: grid; gap: .15rem; }

.option {
  display: flex;
  align-items: center;
  gap: .6rem;
  width: 100%;
  padding: .6rem .7rem;
  border-radius: .7rem;
  color: var(--ink);
  font: inherit;
  font-weight: 650;
  text-align: left;
  cursor: pointer;

  &:hover, &:focus-visible { background: var(--surface-soft); outline: none; }
  &.on { background: var(--lavender); color: var(--btn-ink, var(--ink)); }

  .sheet & { padding: .8rem .8rem; font-size: 1rem; }
}

.option-label { flex: 1; min-width: 0; }

.tick { flex: none; color: var(--ink-soft); }

@keyframes drop { from { opacity: 0; transform: translateY(-6px); } }
@keyframes rise { from { opacity: 0; transform: translateY(6px); } }
@keyframes slide-up { from { transform: translateY(100%); } }
</style>
