import { computed, reactive, ref } from 'vue'
import type { BuiltinCategory, CategoryDef, CategoryOverride, ExpenseCategory } from '../types/budget'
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

/** Woorden (NL, FR, EN) die een categorie verraden. Kleine letters, zonder accenten. */
const CATEGORY_HINTS: Array<[BuiltinCategory, string[]]> = [
  ['wonen', ['huur', 'loyer', 'rent', 'woonkrediet', 'hypothe', 'mortgage', 'syndic', 'onroerende voorheffing', 'precompte']],
  ['nutsvoorzieningen', ['gas', 'elektric', 'stroom', 'electricit', 'energie', 'energy', 'water', 'eau', 'internet', 'telefoon', 'gsm', 'phone', 'telenet', 'proximus', 'orange', 'base', 'engie', 'luminus', 'fluvius']],
  ['abonnementen', ['netflix', 'spotify', 'disney', 'youtube', 'prime', 'apple', 'icloud', 'deezer', 'streamz', 'abonnement', 'subscription', 'krant', 'journal']],
  ['gezondheid', ['gym', 'fitness', 'sport', 'mutualiteit', 'mutuelle', 'ziekenfonds', 'apotheek', 'pharmacie', 'pharmacy', 'dokter', 'medecin', 'doctor', 'tandarts', 'dentist', 'kine']],
  ['vervoer', ['auto', 'car', 'voiture', 'brandstof', 'benzine', 'diesel', 'tank', 'tankbeurt', 'carburant', 'fuel', 'trein', 'train', 'nmbs', 'sncb', 'de lijn', 'stib', 'bus', 'parking', 'leasing']],
  ['verzekeringen', ['verzekering', 'assurance', 'insurance', 'familiale', 'brandverzekering']],
  ['vrije-tijd', ['restaurant', 'resto', 'cinema', 'bioscoop', 'concert', 'uitstap', 'vacances', 'vakantie', 'holiday', 'hobby']],
  ['boodschappen', ['colruyt', 'delhaize', 'aldi', 'lidl', 'carrefour', 'albert heijn', 'boodschappen', 'courses', 'groceries']],
]

/**
 * Raadt een categorie uit de naam ("Huur" → wonen, "Netflix" → abonnementen).
 * Geeft null als niets past; dan blijft de keuze bij jou.
 * "Autoverzekering" wordt een verzekering, geen vervoer: de langste treffer wint.
 */
export function guessCategory(name: string): BuiltinCategory | null {
  const text = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

  if (!text.trim()) return null
  let best: { category: BuiltinCategory, length: number } | null = null

  for (const [category, words] of CATEGORY_HINTS) {
    for (const word of words) {
      const found = word.length <= 4 ? new RegExp(`\\b${word}\\b`).test(text) : text.includes(word)

      if (found && (!best || word.length > best.length)) best = { category, length: word.length }
    }
  }

  return best?.category ?? null
}
