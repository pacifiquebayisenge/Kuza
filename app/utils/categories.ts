import { computed, reactive, ref } from 'vue'
import type { CategoryDef, CategoryOverride, ExpenseCategory } from '../types/budget'
import { t } from './i18n'

export const builtinCategories: CategoryDef[] = [
  { id: 'wonen', label: 'Wonen', color: '#cbb5f0' },
  { id: 'boodschappen', label: 'Boodschappen', color: '#9fdcbf' },
  { id: 'nutsvoorzieningen', label: 'Energie & nutsvoorzieningen', color: '#a9cdf2' },
  { id: 'abonnementen', label: 'Abonnementen', color: '#ffc2ab' },
  { id: 'gezondheid', label: 'Gezondheid & sport', color: '#f3b0b8' },
  { id: 'vervoer', label: 'Vervoer', color: '#f2d88a' },
  { id: 'verzekeringen', label: 'Verzekeringen', color: '#c5d9a8' },
  { id: 'vrije-tijd', label: 'Vrije tijd', color: '#e3c2ea' },
  { id: 'overig', label: 'Overig', color: '#e2d4c3' },
]

/** Pastelkleuren om uit te kiezen voor een categorie. */
export const categoryPalette = [
  '#cbb5f0', '#9fdcbf', '#a9cdf2', '#ffc2ab', '#f3b0b8', '#f2d88a',
  '#c5d9a8', '#e3c2ea', '#e2d4c3', '#b5e3e0', '#f5c6e0', '#d6d0f5',
]

/** Waar een verwijderde of onbekende categorie naartoe gaat. */
export const FALLBACK_CATEGORY: ExpenseCategory = 'overig'

/*
 * Eén gedeeld, reactief register: alle schermen en berekeningen lezen labels en kleuren hier,
 * zodat een hernoemde categorie meteen overal verandert.
 */
export const categoryLabels = reactive<Record<string, string>>({})

export const categoryColors = reactive<Record<string, string>>({})

export const categoryList = ref<CategoryDef[]>([])

/** Standaardcategorieën (in de gekozen taal) met jouw aanpassingen erover, gevolgd door je eigen categorieën. */
export function mergeCategories(overrides: CategoryOverride[] = []): CategoryDef[] {
  const byId = new Map(overrides.map(c => [c.id, c]))

  const builtins = builtinCategories.map((c) => {
    const own = byId.get(c.id)

    return { ...c, ...own, id: c.id, label: own?.label || t(c.label), custom: false }
  })

  const own = overrides
    .filter(c => c.custom && !builtinCategories.some(b => b.id === c.id))
    .map(c => ({ ...c, label: c.label || t('Categorie'), color: c.color ?? '#e2d4c3' }))

  return [...builtins, ...own]
}

export function applyCategories(overrides: CategoryOverride[] = []): void {
  const all = mergeCategories(overrides)

  for (const key of Object.keys(categoryLabels)) delete categoryLabels[key]
  for (const key of Object.keys(categoryColors)) delete categoryColors[key]

  for (const c of all) {
    categoryLabels[c.id] = c.label
    categoryColors[c.id] = c.color
  }

  categoryList.value = all
}

applyCategories()

export function categoryLabel(id: ExpenseCategory): string {
  return categoryLabels[id] ?? categoryLabels[FALLBACK_CATEGORY] ?? t('Overig')
}

export function categoryColor(id: ExpenseCategory): string {
  return categoryColors[id] ?? categoryColors[FALLBACK_CATEGORY] ?? '#e2d4c3'
}

/** Keuzes voor een formulier: zichtbare categorieën, plus de huidige als die verborgen is. */
export function categoryChoices(current?: ExpenseCategory, exclude: ExpenseCategory[] = []): Array<{ value: ExpenseCategory, label: string }> {
  return categoryList.value
    .filter(c => (!c.hidden && !exclude.includes(c.id)) || c.id === current)
    .map(c => ({ value: c.id, label: c.label }))
}

export const categoryOptions = computed(() => categoryChoices())

/** Id voor een nieuwe categorie, uniek en leesbaar: "Huisdieren" → "eigen-huisdieren". */
export function newCategoryId(label: string, existing: ExpenseCategory[]): ExpenseCategory {
  const slug = label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'categorie'
  let id = `eigen-${slug}`
  let n = 2

  while (existing.includes(id)) id = `eigen-${slug}-${n++}`

  return id
}

/** Categorieën die meestal een behoefte zijn; de rest is standaard een wens. Je kunt het per kost aanpassen. */
const ESSENTIAL: ExpenseCategory[] = ['wonen', 'boodschappen', 'nutsvoorzieningen', 'gezondheid', 'verzekeringen', 'vervoer']

export function defaultEssential(category: ExpenseCategory): boolean {
  return ESSENTIAL.includes(category)
}
