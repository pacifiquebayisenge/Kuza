<template>
  <div ref="root" class="tile-board" :class="{ editing: isEditing }">
    <!--
      Metselwerk: elke kolom stapelt los, zodat er nooit een lege plek tussen kaarten valt.
      De onderste kaart van een kortere kolom rekt mee tot de langste, zodat alles onderaan gelijk eindigt.
    -->
    <div class="tile-columns" :style="{ gridTemplateColumns: `repeat(${laidOut.length}, minmax(0, 1fr))` }">
      <div v-for="(column, columnIndex) in laidOut" :key="columnIndex" class="tile-column">
        <div v-for="id in column" :key="id" :ref="el => track(id, el)" v-bind="tileAttrs(id)" @pointerdown="onDown($event, id)" @click.capture="onClickCapture" @contextmenu="onContextMenu">
          <span v-if="isEditing" class="tile-name">{{ labelOf(id) }}</span>
          <slot :name="id" />
          <TileControls v-if="isEditing" :label="labelOf(id)" :first="isFirst(id)" :last="isLast(id)" @hide="hide(id)" @up="step(id, -1)" @down="step(id, 1)" />
        </div>
      </div>
    </div>

    <!-- In de bewerkmodus: verborgen kaarten met één tik terugzetten. -->
    <div v-if="isEditing && hiddenTiles.length" class="hidden-tiles">
      <p class="field-label">{{ t('Verborgen kaarten') }}</p>
      <div class="hidden-list">
        <button v-for="tile in hiddenTiles" :key="tile.id" type="button" class="add-chip" :aria-label="t('{naam} weer tonen', { naam: tile.label })" @click="show(tile.id)">
          <Plus :size="14" aria-hidden="true" /> {{ tile.label }}
        </button>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="edit-bar">
        <div v-if="isEditing" class="edit-bar" role="toolbar" :aria-label="t('Kaarten aanpassen')">
          <p class="edit-title">{{ t('Kaarten aanpassen') }}</p>
          <div class="edit-actions">
            <button type="button" class="btn tactile btn-sm subtle" :disabled="!customOrder" @click="resetOrder">{{ t('Standaardvolgorde') }}</button>
            <button type="button" class="btn tactile btn-sm mint" @click="stopEditing">{{ t('Klaar') }}</button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch, type ComponentPublicInstance } from 'vue'
import { Plus } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { feedback } from '~/utils/feedback'
import { t } from '~/utils/i18n'
import { moveTile, orderTiles, tileColumns, type BoardTile } from '~/utils/tiles'

/**
 * Kaarten die je zelf schikt. Druk lang op een kaart: alles begint te wiebelen,
 * je sleept kaarten naar een andere plek of verbergt ze met het kruisje.
 * Elke kaart is een slot met dezelfde naam als haar id.
 */
const props = withDefaults(defineProps<{
  page: string
  tiles: BoardTile[]

  /** Minimale breedte (px) van een kolom: zoveel kolommen als er passen, tot `maxColumns`. */
  columnWidth?: number
  maxColumns?: number
}>(), { columnWidth: 340, maxColumns: 3 })

const store = useBudgetStore()
const editing = useTileEditing()
const isEditing = computed(() => editing.value === props.page)

const defaults = computed(() => props.tiles.map(tile => tile.id))
const savedOrder = computed(() => orderTiles(defaults.value, store.settings.tileOrder[props.page]))
const customOrder = computed(() => (store.settings.tileOrder[props.page]?.length ?? 0) > 0)

/** Tijdens het slepen schuift de volgorde live mee; pas bij loslaten wordt ze bewaard. */
const draft = ref<string[] | null>(null)
const order = computed(() => draft.value ?? savedOrder.value)

const byId = computed(() => new Map(props.tiles.map(tile => [tile.id, tile])))
const available = (id: string) => byId.value.get(id)?.available !== false
const visible = computed(() => order.value.filter(id => available(id) && store.cardShown(props.page, id)))
const hiddenTiles = computed(() => props.tiles.filter(tile => tile.available !== false && !store.cardShown(props.page, tile.id)))
const labelOf = (id: string) => byId.value.get(id)?.label ?? id
const isFirst = (id: string) => visible.value[0] === id
const isLast = (id: string) => visible.value.at(-1) === id

/* ---------- Kolommen ---------- */

const root = ref<HTMLElement | null>(null)
const columns = ref(1)
let resizeObserver: ResizeObserver | undefined

/** Gemeten hoogte per kaart: zo weet het metselwerk welke kolom het kortst is. */
const heights = reactive<Record<string, number>>({})
const tracked = new Map<string, Element>()
let heightObserver: ResizeObserver | undefined

function track(id: string, el: Element | ComponentPublicInstance | null) {
  const node = el instanceof Element ? el : null
  const previous = tracked.get(id)

  if (previous === node) return
  if (previous) heightObserver?.unobserve(previous)
  if (node) {
    tracked.set(id, node)
    heightObserver?.observe(node)
  }
  else tracked.delete(id)
}

/**
 * Tijdens het slepen houden we de kolommen vast op de hoogtes van vóór het slepen,
 * anders springen kaarten heen en weer tussen kolommen terwijl je beweegt.
 */
const frozen = ref<Record<string, number> | null>(null)

/** Laatst gemeten breedte per kaart: verandert die, dan ook de hoogte van een uitgerekte kaart. */
const widths: Record<string, number> = {}
let measureFrame = 0

/** Meet alle kaarten even zonder uitrekken. Gebeurt vóór het tekenen, dus je ziet niets verspringen. */
async function measureAll() {
  measuring.value = true
  await nextTick()
  tracked.forEach((el, id) => (heights[id] = Math.round(el.getBoundingClientRect().height)))
  measuring.value = false
}

function scheduleMeasure() {
  cancelAnimationFrame(measureFrame)
  measureFrame = requestAnimationFrame(() => void measureAll())
}

const laidOut = computed(() => tileColumns(visible.value, frozen.value ?? heights, columns.value, 300, gapPx.value))

/** Ruimte tussen twee kaarten in een kolom (px), gemeten uit de stijl. */
const gapPx = ref(16)

/** Even niets uitrekken, om de echte hoogte van elke kaart te meten. */
const measuring = ref(false)

/** Per onderste kaart van een kortere kolom: hoeveel px ze meerekt. Niet tijdens het schikken of meten. */
const stretch = computed(() => {
  const extra: Record<string, number> = {}

  if (laidOut.value.length < 2 || isEditing.value || frozen.value || measuring.value) return extra
  if (visible.value.some(id => heights[id] === undefined)) return extra

  // Een lege kaart (hoogte 0) staat niet op het scherm en heeft dus ook geen tussenruimte.
  const totals = laidOut.value.map((column) => {
    const shown = column.filter(id => heights[id]! > 0)

    return shown.reduce((sum, id) => sum + heights[id]!, 0) + gapPx.value * Math.max(0, shown.length - 1)
  })

  const tallest = Math.max(...totals)

  laidOut.value.forEach((column, index) => {
    const last = column.at(-1)
    const missing = tallest - totals[index]!

    if (last && missing > 1) extra[last] = Math.round(missing)
  })

  return extra
})

function tileAttrs(id: string) {
  const index = visible.value.indexOf(id)
  const extra = stretch.value[id]

  return {
    'class': ['tile', { dragging: dragId.value === id, odd: index % 2 === 1, stretched: extra !== undefined }],
    'style': extra !== undefined ? { minHeight: `${heights[id]! + extra}px` } : undefined,
    'data-tile': id,
  }
}

/* ---------- Bewerkmodus ---------- */

function startEditing() {
  editing.value = props.page
  feedback('tap')
}

function stopEditing() {
  editing.value = null
}

function commit(ids: string[]) {
  store.setTileOrder(props.page, ids.join() === defaults.value.join() ? [] : ids)
}

function resetOrder() {
  store.setTileOrder(props.page, [])
}

function hide(id: string) {
  store.setCardShown(props.page, id, false)
}

function show(id: string) {
  store.setCardShown(props.page, id, true)
}

/** Pijltjes: een plek omhoog of omlaag tussen de zichtbare kaarten. */
function step(id: string, direction: -1 | 1) {
  const neighbour = visible.value[visible.value.indexOf(id) + direction]

  if (!neighbour) return
  const rest = order.value.filter(other => other !== id)
  const at = rest.indexOf(neighbour) + (direction === 1 ? 1 : 0)

  commit(moveTile(order.value, id, at))
}

/* ---------- Lang drukken en slepen ---------- */

const LONG_PRESS_MS = 500
const DRAG_ARM_MS = 120
const MOVE_TOLERANCE = 10

const dragId = ref<string | null>(null)
let pressTimer: ReturnType<typeof setTimeout> | undefined
let pressId: string | null = null
let startX = 0
let startY = 0
let lastX = 0
let lastY = 0
let swallowClick = false
let lastSwap: string | null = null
let scrollTimer: ReturnType<typeof setInterval> | undefined

function onDown(event: PointerEvent, id: string) {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  if ((event.target as HTMLElement).closest('.tile-controls')) return
  pressId = id
  startX = lastX = event.clientX
  startY = lastY = event.clientY
  clearTimeout(pressTimer)

  if (!isEditing.value) {
    pressTimer = setTimeout(() => {
      pressTimer = undefined
      swallowClick = true
      startEditing()
    }, LONG_PRESS_MS)
  }
  else if (event.pointerType === 'mouse') {
    // Met een muis begint slepen zodra je beweegt (zie onMove).
  }
  else {
    pressTimer = setTimeout(() => {
      pressTimer = undefined
      beginDrag(id)
    }, DRAG_ARM_MS)
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onCancel)
}

function beginDrag(id: string) {
  frozen.value = { ...heights }
  dragId.value = id
  draft.value = [...order.value]
  lastSwap = null
  feedback('tap')
  scrollTimer = setInterval(autoScroll, 16)
}

function onMove(event: PointerEvent) {
  lastX = event.clientX
  lastY = event.clientY
  const moved = Math.hypot(lastX - startX, lastY - startY)

  if (!dragId.value) {
    if (isEditing.value && event.pointerType === 'mouse' && pressId && moved > 4) beginDrag(pressId)
    else if (moved > MOVE_TOLERANCE) {
      // Je scrolt: geen lang drukken of slepen.
      clearTimeout(pressTimer)
      pressTimer = undefined
    }

    return
  }

  const target = (document.elementFromPoint(lastX, lastY) as HTMLElement | null)?.closest<HTMLElement>('[data-tile]')
  const targetId = target && root.value?.contains(target) ? target.dataset.tile ?? null : null

  if (!targetId || targetId === dragId.value) {
    lastSwap = null

    return
  }

  if (targetId === lastSwap || !draft.value) return
  const current = draft.value
  const down = current.indexOf(targetId) > current.indexOf(dragId.value)
  const rest = current.filter(other => other !== dragId.value)

  draft.value = moveTile(current, dragId.value, rest.indexOf(targetId) + (down ? 1 : 0))
  lastSwap = targetId
  feedback('tap')
}

/** Sleep je tegen de rand van het scherm, dan schuift de pagina mee. */
function autoScroll() {
  const scroller = root.value?.closest('.scroller') ?? document.scrollingElement

  if (!scroller) return
  const edge = 90

  if (lastY < edge + 40) scroller.scrollBy(0, -10)
  else if (lastY > window.innerHeight - edge - 60) scroller.scrollBy(0, 10)
}

function endPress() {
  clearTimeout(pressTimer)
  pressTimer = undefined
  pressId = null
  clearInterval(scrollTimer)
  window.removeEventListener('pointermove', onMove)
  window.removeEventListener('pointerup', onUp)
  window.removeEventListener('pointercancel', onCancel)
}

function unfreeze() {
  frozen.value = null
}

function onUp() {
  if (dragId.value && draft.value) {
    commit(draft.value)
    swallowClick = true
  }

  unfreeze()
  dragId.value = null
  draft.value = null
  endPress()
}

function onCancel() {
  unfreeze()
  dragId.value = null
  draft.value = null
  endPress()
}

/** In de bewerkmodus openen kaarten niets (geen uitleg, geen pagina): je bent aan het schikken. */
function onClickCapture(event: MouseEvent) {
  const control = (event.target as HTMLElement).closest('.tile-controls')

  if (control) return

  if (isEditing.value || swallowClick) {
    event.preventDefault()
    event.stopPropagation()
  }

  swallowClick = false
}

function onContextMenu(event: Event) {
  if (isEditing.value || pressId) event.preventDefault()
}

/** Tijdens het slepen mag de pagina niet mee scrollen (iOS respecteert enkel preventDefault op touchmove). */
function onTouchMove(event: TouchEvent) {
  if (dragId.value && event.cancelable) event.preventDefault()
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && isEditing.value) stopEditing()
}

const route = useRoute()

watch(() => route.path, () => {
  if (isEditing.value) stopEditing()
})

onMounted(() => {
  const measure = () => {
    const width = root.value?.clientWidth ?? 0

    const column = root.value?.querySelector('.tile-column')

    gapPx.value = column ? Number.parseFloat(getComputedStyle(column).rowGap) || 16 : 16
    columns.value = Math.min(props.maxColumns, Math.max(1, Math.floor((width + gapPx.value) / (props.columnWidth + gapPx.value))))
    scheduleMeasure()
  }

  heightObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const id = (entry.target as HTMLElement).dataset.tile

      if (!id) continue
      const height = Math.round(entry.contentRect.height)
      const width = Math.round(entry.contentRect.width)
      const extra = stretch.value[id]
      const widthChanged = widths[id] !== undefined && widths[id] !== width

      widths[id] = width

      // Een uitgerekte kaart toont niet haar eigen hoogte: wijkt ze af, of werd de kaart smaller of breder, dan alles opnieuw meten.
      if (extra !== undefined || widthChanged) {
        if (widthChanged || Math.abs(height - (heights[id]! + extra!)) > 1) scheduleMeasure()
        continue
      }

      heights[id] = height
    }
  })

  tracked.forEach(el => heightObserver?.observe(el))

  resizeObserver = new ResizeObserver(measure)
  if (root.value) resizeObserver.observe(root.value)
  measure()
  document.addEventListener('touchmove', onTouchMove, { passive: false })
  document.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  heightObserver?.disconnect()
  cancelAnimationFrame(measureFrame)
  endPress()
  document.removeEventListener('touchmove', onTouchMove)
  document.removeEventListener('keydown', onKey)
  if (isEditing.value) stopEditing()
})
</script>

<style scoped lang="scss">
.tile-board { display: grid; gap: $gap; min-width: 0; }

.tile-columns { display: grid; gap: $gap; align-items: start; }

.tile-column { display: grid; gap: $gap; align-content: start; min-width: 0; }

.tile {
  position: relative;
  min-width: 0;

  // Lang drukken mag geen linkvoorbeeld of tekstselectie openen.
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;

  &:empty { display: none; }

  // Onderste kaart van een kortere kolom: de kaart zelf rekt mee, dus geen gat onderaan.
  &.stretched {
    display: flex;
    flex-direction: column;

    > :deep(*) { flex: 1 1 auto; }
  }
}

.editing .tile {
  touch-action: manipulation;
  cursor: grab;
  border-radius: 1.25rem;
  outline: 2px dashed color-mix(in srgb, var(--lavender-edge) 80%, transparent);
  outline-offset: 3px;

  &.dragging {
    z-index: 2;
    cursor: grabbing;
    opacity: .85;
    transform: scale(1.02);
    outline-style: solid;
    box-shadow: 0 18px 40px var(--shadow);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .editing .tile:not(.dragging) {
    animation: wiggle .32s ease-in-out infinite alternate;
    outline-color: transparent;

    &.odd { animation-delay: -.16s; }
  }
}

@keyframes wiggle {
  from { transform: rotate(-.6deg); }
  to { transform: rotate(.6deg); }
}

.tile-name {
  position: absolute;
  top: -.7rem;
  left: 2.4rem;
  z-index: 3;
  max-width: calc(100% - 7rem);
  overflow: hidden;
  padding: .1rem .55rem;
  border: 1px solid var(--lavender-edge);
  border-radius: 999px;
  background: var(--lavender);
  color: var(--ink);
  font-size: .72rem;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hidden-tiles {
  display: grid;
  gap: .5rem;
  padding: .9rem;
  border: 2px dashed var(--line);
  border-radius: 1.25rem;
}

.hidden-list { display: flex; flex-wrap: wrap; gap: .5rem; }

.add-chip {
  display: inline-flex;
  align-items: center;
  gap: .3rem;
  min-height: 2.25rem;
  padding: .3rem .8rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface-soft);
  color: var(--ink);
  font-size: .84rem;
  font-weight: 700;
  cursor: pointer;

  &:hover { background: var(--lavender); }
}

.edit-bar {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .75rem;
  padding: calc(env(safe-area-inset-top) + .7rem) 1rem .7rem;
  border-bottom: 1px solid var(--lavender-edge);
  background: var(--surface);
  box-shadow: 0 8px 24px var(--shadow);
}

.edit-title { font-weight: 800; }

.edit-actions { display: flex; gap: .5rem; }

.edit-bar-enter-active, .edit-bar-leave-active { transition: transform .2s ease, opacity .2s ease; }
.edit-bar-enter-from, .edit-bar-leave-to { opacity: 0; transform: translateY(-100%); }
</style>
