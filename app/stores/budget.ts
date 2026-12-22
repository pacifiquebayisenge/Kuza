import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { CarryDecision, OverviewCardId,
  BudgetState, BudgetView, CategoryDef, CategoryOverride, Deposit, Expense, ExpenseCategory, ExtraItem, GameState, Income, Loan, MonthBudget, MonthKey, Profile, SavingsGoal, Settings, Transaction,
} from '../types/budget'
import { roundCents, ruleSplit, savingsInMonth, summarize, totalsByCategory } from '../utils/budget'
import { createDemoState, DEMO_PROFILE, localizeDemo } from '../utils/demo'
import { dropGroceryCosts } from '../utils/groceries'
import { depositedIn, gameProgress, monthQuests, plantMood, uncelebrated } from '../utils/game'
import { addedInMonth, savingsProjection, totalSaved, totalTarget } from '../utils/goals'
import { monthHistory } from '../utils/history'
import { buildInsights } from '../utils/insights'
import { burst } from '../utils/effects'
import { categoryBudgets, fixedPayments, isoDay, quickPicks, spentTotal } from '../utils/transactions'
import { effectiveMonth, extraSources, extrasInMonth } from '../utils/extras'
import { syncAutoPayments } from '../utils/autopay'
import { carriedInto, leftAtEnd, pendingCarry } from '~/utils/carryOver'
import { creditAsLoan } from '../utils/credit'
import { costsToLogs, logsToCosts } from '../utils/simpleMode'
import { applyCategories, builtinCategories, categoryPalette, FALLBACK_CATEGORY, mergeCategories, newCategoryId } from '../utils/categories'
import { feedback, feedbackPrefs } from '../utils/feedback'
import { privacy } from '../utils/format'
import { locale, t } from '../utils/i18n'
import { normalizeSettings, validRule } from '../utils/settings'
import { categoryChanges } from '../utils/changes'
import { newRecordIds, personalRecords } from '../utils/records'
import { recurringSuggestions, type RecurringSuggestion } from '../utils/recurring'
import { confirmationProgress, monthKey, previousFilledMonth, shiftMonth, startMonth as buildMonth } from '../utils/months'

export const STORAGE_KEY = 'kuza:budget:v2'

export const LEGACY_STORAGE_KEY = 'kuza:budget:v1'

type Draft<T> = Omit<T, 'id' | 'pending'>

function newId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)

  return `${prefix}-${random}`
}

function replaceById<T extends { id: string }>(list: T[], id: string, changes: Partial<NoInfer<T>>): void {
  const index = list.findIndex(item => item.id === id)

  if (index !== -1) list[index] = { ...list[index]!, ...changes }
}

export const useBudgetStore = defineStore('budget', () => {
  const initial = createDemoState()
  const today = ref<MonthKey>(monthKey(new Date()))
  const selectedMonth = ref<MonthKey>(today.value)

  const profile = ref<Profile>(initial.profile)
  const months = ref<Record<MonthKey, MonthBudget>>(initial.months)
  const goals = ref<SavingsGoal[]>(initial.goals)
  const deposits = ref<Deposit[]>(initial.deposits)
  const loans = ref<Loan[]>(initial.loans)
  const extras = ref<ExtraItem[]>(initial.extras)
  const game = ref<GameState>(initial.game)

  /** Telt hoe vaak er gegevens geladen werden: een sprong in XP door laden is geen nieuwe beloning. */
  const loadCount = ref(0)
  const settings = ref<Settings>(normalizeSettings(initial.settings))

  // Categorieën en privacystand gelden app-breed; ze volgen meteen elke wijziging.
  watch(() => settings.value.language, (language) => {
    locale.value = language
  }, { immediate: true, flush: 'sync' })

  function isDemoProfile(): boolean {
    return profile.value.firstName === DEMO_PROFILE.firstName && profile.value.lastName === DEMO_PROFILE.lastName
  }

  /** Staat de demo er nog? */
  const isDemo = computed(() => isDemoProfile())

  // Staat de demo er nog, dan volgen ook de demonamen een taalwissel ("Salaire net" ↔ "Nettoloon").
  watch(locale, () => {
    if (!isDemoProfile()) return
    localizeDemo([months.value, goals.value, deposits.value, extras.value])
  }, { flush: 'sync' })

  // Standaardcategorieën volgen de taal, dus ook bij een taalwissel opnieuw opbouwen.
  watch([() => settings.value.categories, locale], ([list]) => applyCategories(list), { immediate: true, deep: true, flush: 'sync' })
  watch(() => settings.value.hideAmounts, hidden => (privacy.hidden = hidden), { immediate: true, flush: 'sync' })
  watch(() => [settings.value.haptics, settings.value.sound] as const, ([haptics, sound]) => Object.assign(feedbackPrefs, { haptics, sound }), { immediate: true, flush: 'sync' })

  const state = computed<BudgetState>(() => ({
    version: 2,
    profile: profile.value,
    months: months.value,
    goals: goals.value,
    deposits: deposits.value,
    loans: loans.value,
    extras: extras.value,
    game: game.value,
    settings: settings.value,
  }))

  /* ---------- Geselecteerde maand ---------- */

  const month = computed<MonthBudget | undefined>(() => months.value[selectedMonth.value])
  const started = computed(() => Boolean(month.value))
  const isClosed = computed(() => Boolean(month.value?.closedAt))
  const isCurrent = computed(() => selectedMonth.value === today.value)

  // Je eigen bronnen (om te bewerken) …
  const incomes = computed(() => month.value?.incomes ?? [])
  const expenses = computed(() => month.value?.expenses ?? [])

  // … en alles samen met de extra's van deze maand (om mee te rekenen).
  const withExtras = computed(() => effectiveMonth(state.value, selectedMonth.value))
  const allIncomes = computed(() => withExtras.value?.incomes ?? [])
  const allExpenses = computed(() => withExtras.value?.expenses ?? [])
  const monthExtras = computed(() => extrasInMonth(extras.value, selectedMonth.value))

  /** Kosten die de afbetaling van een krediet zijn, in de gekozen maand. */
  const credits = computed(() => allExpenses.value.filter(e => e.credit))

  /** Lopende kredieten van vandaag, als leningen (voor de leningenpagina). */
  const creditLoans = computed(() => (effectiveMonth(state.value, today.value)?.expenses ?? [])
    .map(e => creditAsLoan(e, today.value))
    .filter(loan => loan !== null))

  const template = computed(() => previousFilledMonth(months.value, selectedMonth.value))
  const confirmation = computed(() => confirmationProgress(month.value))
  const canGoForward = computed(() => selectedMonth.value < shiftMonth(today.value, 1))

  const transactions = computed(() => month.value?.transactions ?? [])
  const budgets = computed(() => categoryBudgets(withExtras.value))
  const spent = computed(() => spentTotal(transactions.value))

  // Enkel je eigen vaste kosten (geen extra's): die gaan vanzelf van je rekening.
  const payments = computed(() => fixedPayments(month.value, extraSources(extras.value, selectedMonth.value).expenses))

  /** Wat je uitgaf bovenop je plan: in categorieën zonder budget of boven het budget. */
  /** Vaak genoteerde uitgaven, voor de snelkeuze. */
  const picks = computed(() => quickPicks(Object.values(months.value)))
  const outsidePlan = computed(() => settings.value.simple ? 0 : roundCents(budgets.value.reduce((sum, b) => sum + Math.max(0, b.spent - b.budget), 0)))

  /** Wat je buiten je plan uitgaf vóór een dag (JJJJ-MM-DD), bv. vóór het begin van deze week. */
  function outsidePlanBefore(day: string): number {
    if (settings.value.simple || !withExtras.value) return 0
    const earlier = { ...withExtras.value, transactions: (withExtras.value.transactions ?? []).filter(tx => tx.date < day) }

    return roundCents(categoryBudgets(earlier).reduce((sum, b) => sum + Math.max(0, b.spent - b.budget), 0))
  }

  const view = computed<BudgetView>(() => ({
    profile: profile.value,
    incomes: allIncomes.value,
    expenses: allExpenses.value,
    goals: goals.value,
    transactions: transactions.value,
    savings: monthSavings.value,
  }))

  const fullName = computed(() => `${profile.value.firstName} ${profile.value.lastName}`.trim())

  /** Wat je in de gekozen maand echt opzijzet: je plan, of meer als je al extra stortte. */
  const monthSavings = computed(() => savingsInMonth(goals.value, deposits.value, selectedMonth.value))

  /** Overschot van vorige maand dat je meenam of spaarde: komt bij je vrij te besteden geld (niet bij je inkomen). */
  const carried = computed(() => carriedInto(state.value, selectedMonth.value, today.value))

  /** Overschot van vorige maand waarover je nog niets koos (dan vraagt Kuza het). */
  const carryPending = computed(() => pendingCarry(state.value, today.value))

  /** Wat je eerder koos voor het overschot van vorige maand (om je keuze aan te passen). */
  const carryDecision = computed(() => months.value[shiftMonth(today.value, -1)]?.carry ?? null)

  const summary = computed(() => {
    const base = summarize(allIncomes.value, allExpenses.value, goals.value, monthSavings.value)

    return carried.value > 0 ? { ...base, carried: carried.value, free: roundCents(base.free + carried.value) } : base
  })

  /** Vrij te besteden min wat je al uitgaf buiten je plan. */
  const freeLeft = computed(() => roundCents(summary.value.free - outsidePlan.value))

  /** Hoe je plantje erbij staat (slap, gewoon of fier). */
  const mood = computed(() => plantMood(state.value, summary.value.free, freeLeft.value))
  const categories = computed(() => totalsByCategory(allExpenses.value))
  const rule = computed(() => ruleSplit(allIncomes.value, allExpenses.value, goals.value, settings.value.rule, monthSavings.value))
  const insights = computed(() => buildInsights(view.value, new Date(), settings.value.rule))
  const history = computed(() => monthHistory(state.value, selectedMonth.value, 6))
  const depositedThisMonth = computed(() => depositedIn(state.value, selectedMonth.value))

  /* ---------- Sparen ---------- */

  const saved = computed(() => totalSaved(goals.value))
  const target = computed(() => totalTarget(goals.value))

  /** Per spaarpot: wat je deze (echte) maand al stortte. Zo telt een storting van deze maand niet dubbel mee. */
  const addedThisMonth = computed(() => Object.fromEntries(goals.value.map(goal => [goal.id, addedInMonth(goal.id, deposits.value, today.value)])))
  const projection = computed(() => savingsProjection(goals.value, 12, addedThisMonth.value))

  /* ---------- Gamification ---------- */

  const progress = computed(() => gameProgress(state.value, today.value))
  const quests = computed(() => monthQuests(state.value, selectedMonth.value))

  /** Persoonlijke records over alle afgeronde maanden. */
  const records = computed(() => personalRecords(state.value, today.value, progress.value.streak.best))
  const toCelebrate = computed(() => uncelebrated(progress.value, game.value.celebrated, goals.value, newRecordIds(records.value)))

  /** Je plantje water geven: één keer per dag, voor een paar XP. */
  const wateredToday = computed(() => (game.value.watered ?? []).includes(isoDay()))

  function waterPlant() {
    if (wateredToday.value) return
    game.value = { ...game.value, watered: [...(game.value.watered ?? []), isoDay()] }
    feedback('water')
  }

  function markCelebrated(ids: string[]) {
    game.value = { ...game.value, celebrated: [...new Set([...game.value.celebrated, ...ids])] }
  }

  /* ---------- Maanden ---------- */

  function selectMonth(key: MonthKey) {
    if (key <= shiftMonth(today.value, 1)) selectedMonth.value = key
  }

  /** Begin de geselecteerde maand: leeg of met de bronnen van vorige maand als voorstel. */
  function startMonth(copyPrevious: boolean) {
    if (month.value) return

    months.value = {
      ...months.value,
      [selectedMonth.value]: buildMonth(
        selectedMonth.value,
        copyPrevious ? template.value : null,
        copyPrevious ? months.value[shiftMonth(selectedMonth.value, -12)] ?? null : null,
      ),
    }
  }

  function editable(): MonthBudget | null {
    const current = month.value

    return current && !current.closedAt ? current : null
  }

  /** Sluit een heropende maand opnieuw af. Gewone maanden sluiten vanzelf (zie syncAuto). */
  function closeMonth() {
    const current = month.value

    if (current) {
      current.closedAt = new Date().toISOString()
      current.reopened = undefined
      feedback('close')
    }
  }

  function reopenMonth() {
    if (!month.value) return

    // Eerst markeren, anders sluit de watcher een voorbije maand meteen weer af.
    if (month.value.month < today.value) month.value.reopened = true
    month.value.closedAt = undefined
  }

  /* ---------- Inkomsten en kosten ---------- */

  function addIncome(draft: Draft<Income>) {
    if (!month.value) startMonth(false)
    editable()?.incomes.push({ ...draft, id: newId('inc') })
  }

  function updateIncome(id: string, changes: Partial<Draft<Income>>) {
    const current = editable()

    if (current) replaceById(current.incomes, id, { ...changes, pending: false })
  }

  function confirmIncome(id: string) {
    updateIncome(id, {})

    // Je loon is binnen: het regent even muntjes, met een tingel.
    feedback('munten')
    burst('munten')
  }

  function removeIncome(id: string) {
    const current = editable()

    if (current) current.incomes = current.incomes.filter(i => i.id !== id)
  }

  function addExpense(draft: Draft<Expense>): string | undefined {
    if (!month.value) startMonth(false)
    const target = editable()

    if (!target) return undefined
    const id = newId('exp')

    target.expenses.push({ ...draft, id })

    return id
  }

  function updateExpense(id: string, changes: Partial<Draft<Expense>>) {
    const current = editable()

    if (current) replaceById(current.expenses, id, { ...changes, pending: false })
  }

  function confirmExpense(id: string) {
    updateExpense(id, {})
    feedback('confirm')
  }

  function removeExpense(id: string) {
    const current = editable()

    if (current) current.expenses = current.expenses.filter(e => e.id !== id)
  }

  function confirmAll() {
    const current = editable()

    if (!current) return
    const incomeArrived = current.incomes.some(i => i.pending)

    current.incomes.forEach(i => (i.pending = false))
    current.expenses.forEach(e => (e.pending = false))
    feedback(incomeArrived ? 'munten' : 'confirm')
    if (incomeArrived) burst('munten')
  }

  /* ---------- Logboek ---------- */

  function addTransaction(draft: Omit<Transaction, 'id'>) {
    if (!month.value) startMonth(false)
    const current = editable()

    if (!current) return
    current.transactions = [...(current.transactions ?? []), { ...draft, id: newId('tx') }]
    feedback('confirm')
  }

  function updateTransaction(id: string, changes: Partial<Omit<Transaction, 'id'>>) {
    const current = editable()

    // Zelf aangepast: Kuza laat deze betaling voortaan met rust.
    if (current?.transactions) replaceById(current.transactions, id, { ...changes, auto: undefined })
  }

  function removeTransaction(id: string) {
    const current = editable()

    if (!current?.transactions) return
    const tx = current.transactions.find(t => t.id === id)

    // Een vaste kost die je wist, komt niet vanzelf terug.
    if (tx?.expenseId) current.notPaid = [...new Set([...(current.notPaid ?? []), tx.expenseId])]
    current.transactions = current.transactions.filter(t => t.id !== id)
  }

  /** Vaste kost als betaald aanduiden: maakt een uitgave van precies dat bedrag. */
  function markPaid(expenseId: string) {
    const current = editable()
    const expense = allExpenses.value.find(e => e.id === expenseId)

    if (!current || !expense) return
    current.notPaid = (current.notPaid ?? []).filter(id => id !== expenseId)
    syncAuto()
    if (transactions.value.some(t => t.expenseId === expenseId)) return

    // Geen automatische kost (of nog niet bevestigd), maar wel betaald: vandaag noteren.
    const date = isCurrent.value ? isoDay() : `${selectedMonth.value}-01`

    addTransaction({ date, amount: expense.amount, description: expense.name, category: expense.category, expenseId })
  }

  /** Uitvinken: de betaling verdwijnt en wordt ook niet vanzelf opnieuw genoteerd. */
  function unmarkPaid(expenseId: string) {
    const current = editable()

    if (!current) return
    current.transactions = (current.transactions ?? []).filter(t => t.expenseId !== expenseId)
    current.notPaid = [...new Set([...(current.notPaid ?? []), expenseId])]
  }

  /* ---------- Vaste kosten vanzelf als betaald ---------- */

  /**
   * Noteert bevestigde kosten (en ingeplande extra's) als uitgegeven, in elke open maand tot vandaag.
   * Een voorbije maand wordt daarna vanzelf afgesloten, tenzij je ze zelf heropende.
   */
  function syncAuto(now = new Date()) {
    const today = isoDay(now)
    const thisMonth = today.slice(0, 7)

    for (const m of Object.values(months.value)) {
      if (m.month > thisMonth || m.closedAt) continue
      const next = syncAutoPayments(m, today, extraSources(extras.value, m.month).expenses)

      if (next) m.transactions = next
      if (m.month < thisMonth && !m.reopened) m.closedAt = `${shiftMonth(m.month, 1)}-01T00:00:00.000Z`
    }
  }

  // Elke wijziging aan je kosten (nieuw, bevestigd, ander bedrag of andere dag) meteen doortrekken.
  watch([months, extras], () => syncAuto(), { deep: true, immediate: true, flush: 'sync' })

  /* ---------- Extra inkomsten en uitgaven ---------- */

  function addExtra(draft: Omit<ExtraItem, 'id'>) { extras.value.push({ ...draft, id: newId('extra') }) }

  function updateExtra(id: string, changes: Partial<Omit<ExtraItem, 'id'>>) { replaceById(extras.value, id, changes) }

  function removeExtra(id: string) { extras.value = extras.value.filter(e => e.id !== id) }

  /** Een herhaling stoppen vanaf de gekozen maand; vroegere maanden blijven ongewijzigd. */
  function stopExtra(id: string) {
    const item = extras.value.find(e => e.id === id)

    if (!item) return
    const until = shiftMonth(selectedMonth.value, -1)

    if (until < item.date.slice(0, 7)) removeExtra(id)
    else updateExtra(id, { until })
  }

  /* ---------- Leningen ---------- */

  function addLoan(draft: Omit<Loan, 'id'>) { loans.value.push({ ...draft, id: newId('loan') }) }

  function updateLoan(id: string, changes: Partial<Omit<Loan, 'id'>>) { replaceById(loans.value, id, changes) }

  function removeLoan(id: string) { loans.value = loans.value.filter(l => l.id !== id) }

  /* ---------- Spaardoelen ---------- */

  function addGoal(draft: Omit<SavingsGoal, 'id'>) {
    if (draft.emergency) goals.value.forEach(g => (g.emergency = false))
    goals.value.push({ ...draft, id: newId('goal') })
  }

  function updateGoal(id: string, changes: Partial<Omit<SavingsGoal, 'id'>>) {
    if (changes.emergency) goals.value.forEach(g => (g.emergency = g.id === id))
    replaceById(goals.value, id, changes)
  }

  function removeGoal(id: string) {
    goals.value = goals.value.filter(g => g.id !== id)
    deposits.value = deposits.value.filter(d => d.goalId !== id)
  }

  /** Zet geld in (positief) of haal geld uit (negatief) een spaarpot. Wordt bewaard bij de huidige maand. */
  function deposit(id: string, amount: number, note?: string) {
    const goal = goals.value.find(g => g.id === id)

    if (!goal || amount === 0) return
    const actual = roundCents(Math.max(amount, -goal.saved))

    if (actual === 0) return
    goal.saved = roundCents(goal.saved + actual)
    const text = note?.trim()

    feedback(actual > 0 ? 'confirm' : 'tap')
    deposits.value.push({ id: newId('dep'), goalId: id, amount: actual, month: today.value, date: new Date().toISOString(), ...(text ? { note: text } : {}) })
  }

  /**
   * Past een storting achteraf aan (bedrag en notitie). Het saldo van de spaarpot verandert mee,
   * maar zakt nooit onder nul. Een bedrag van 0 verwijdert de storting.
   */
  function updateDeposit(id: string, amount: number, note?: string) {
    const entry = deposits.value.find(d => d.id === id)

    if (!entry) return
    const goal = goals.value.find(g => g.id === entry.goalId)
    const lowest = goal ? roundCents(entry.amount - goal.saved) : amount
    const next = roundCents(Math.max(amount, lowest))

    if (next === 0) {
      removeDeposit(id)

      return
    }

    if (goal) goal.saved = roundCents(goal.saved + next - entry.amount)
    const text = note?.trim()

    deposits.value = deposits.value.map(d => (d.id === id ? { ...d, amount: next, note: text || undefined } : d))
  }

  /** Verwijdert een storting en draait ze terug op het saldo van de spaarpot. */
  /**
   * Je keuze voor het overschot van vorige maand. Bij sparen stort Kuza het bedrag meteen in
   * de spaarpot; kies je later iets anders, dan wordt die storting teruggedraaid.
   */
  function decideCarry(choice: CarryDecision['choice'], amount: number, goalId?: string, note?: string) {
    const previous = shiftMonth(today.value, -1)
    const month = months.value[previous]

    if (!month) return
    if (month.carry?.depositId) removeDeposit(month.carry.depositId)

    const value = roundCents(Math.max(0, amount))
    let depositId: string | undefined

    if (choice === 'sparen' && goalId && value > 0) {
      deposit(goalId, value, note)
      depositId = deposits.value.at(-1)?.id
    }

    months.value = { ...months.value, [previous]: { ...month, carry: { choice, amount: value, ...(choice === 'sparen' ? { goalId, depositId } : {}) } } }
  }

  /** Wat er eind vorige maand overbleef (om het voor te stellen als je je keuze aanpast). */
  function leftLastMonth() {
    return Math.max(0, leftAtEnd(state.value, shiftMonth(today.value, -1), today.value))
  }

  function removeDeposit(id: string) {
    const entry = deposits.value.find(d => d.id === id)

    if (!entry) return
    const goal = goals.value.find(g => g.id === entry.goalId)

    if (goal) goal.saved = roundCents(Math.max(0, goal.saved - entry.amount))
    deposits.value = deposits.value.filter(d => d.id !== id)
  }

  /* ---------- Profiel en opslag ---------- */

  function updateProfile(changes: Partial<Profile>) { profile.value = { ...profile.value, ...changes } }

  /* ---------- Instellingen ---------- */

  const categoryDefs = computed(() => mergeCategories(settings.value.categories))

  function updateSettings(changes: Partial<Omit<Settings, 'categories'>>) {
    if (changes.rule && !validRule(changes.rule)) return
    settings.value = { ...settings.value, ...changes }
  }

  function setOverviewCard(id: OverviewCardId, on: boolean) {
    settings.value = { ...settings.value, overview: { ...settings.value.overview, [id]: on } }
  }

  /** Eenvoudige modus: uitgaves verhuizen naar je kosten, en terug als je hem weer uitzet. */
  function setSimple(on: boolean) {
    if (settings.value.simple === on) return
    months.value = on ? logsToCosts(months.value) : costsToLogs(months.value)
    settings.value = { ...settings.value, simple: on }
  }

  /** Tegels die je per pagina kunt verbergen; die van het overzicht staan in settings.overview. */
  function tileShown(page: string, id: string): boolean {
    return !settings.value.hiddenTiles.includes(`${page}:${id}`)
  }

  function setTileShown(page: string, id: string, on: boolean) {
    const key = `${page}:${id}`
    const rest = settings.value.hiddenTiles.filter(k => k !== key)

    settings.value = { ...settings.value, hiddenTiles: on ? rest : [...rest, key] }
  }

  /** Overzicht of een andere pagina: staat deze kaart aan? */
  function cardShown(page: string, id: string): boolean {
    return page === 'overzicht' ? settings.value.overview[id as OverviewCardId] !== false : tileShown(page, id)
  }

  function setCardShown(page: string, id: string, on: boolean) {
    if (page === 'overzicht') setOverviewCard(id as OverviewCardId, on)
    else setTileShown(page, id, on)
  }

  /** Je eigen volgorde van de kaarten op een pagina; leeg = de standaardvolgorde. */
  function setTileOrder(page: string, ids: string[]) {
    const rest = Object.fromEntries(Object.entries(settings.value.tileOrder).filter(([key]) => key !== page))

    settings.value = { ...settings.value, tileOrder: ids.length ? { ...rest, [page]: ids } : rest }
  }

  function toggleHideAmounts() {
    settings.value = { ...settings.value, hideAmounts: !settings.value.hideAmounts }
  }

  /** Bewaart enkel wat afwijkt van de standaard (of zelf toegevoegd is). */
  function saveCategory(def: CategoryOverride) {
    const others = settings.value.categories.filter(c => c.id !== def.id)

    settings.value = { ...settings.value, categories: [...others, def] }
  }

  function addCategory(label: string, color?: string): ExpenseCategory | null {
    const name = label.trim()

    if (!name) return null
    const all = categoryDefs.value
    const id = newCategoryId(name, all.map(c => c.id))
    const used = new Set(all.map(c => c.color))

    saveCategory({ id, label: name, color: color ?? categoryPalette.find(c => !used.has(c)) ?? categoryPalette[all.length % categoryPalette.length]!, custom: true })

    return id
  }

  function updateCategory(id: ExpenseCategory, changes: Partial<Pick<CategoryDef, 'label' | 'color' | 'hidden'>>) {
    const current = categoryDefs.value.find(c => c.id === id)

    if (!current) return
    const override = settings.value.categories.find(c => c.id === id) ?? { id }
    const builtin = builtinCategories.find(c => c.id === id)
    const next: CategoryOverride = { ...override, ...changes }
    const label = changes.label?.trim()

    if (changes.label !== undefined) {
      if (!label) next.label = override.label

      // Een standaardcategorie die haar standaardnaam terugkrijgt, volgt opnieuw de taal.
      else if (builtin && label === t(builtin.label)) delete next.label
      else next.label = label
    }

    if (current.custom) next.custom = true
    saveCategory(next)
  }

  /** Eigen categorie weg; alles wat erin zat gaat naar "Overig". Standaardcategorieën kun je enkel verbergen. */
  function removeCategory(id: ExpenseCategory) {
    const def = categoryDefs.value.find(c => c.id === id)

    if (!def?.custom) return

    for (const m of Object.values(months.value)) {
      m.expenses.forEach(e => e.category === id && (e.category = FALLBACK_CATEGORY))
      m.transactions?.forEach(t => t.category === id && (t.category = FALLBACK_CATEGORY))
    }

    extras.value.forEach(x => x.category === id && (x.category = FALLBACK_CATEGORY))
    settings.value = { ...settings.value, categories: settings.value.categories.filter(c => c.id !== id) }
  }

  /* ---------- Opvallende veranderingen ---------- */

  const changes = computed(() => categoryChanges(months.value, selectedMonth.value, new Date()))

  /** Wat nog niet weggetikt is, voor het overzicht. */
  const openChanges = computed(() => changes.value.filter(c => !settings.value.dismissedChanges.includes(c.id)))

  function dismissChange(id: string) {
    // Oude ids opruimen: enkel de laatste 50 bewaren.
    settings.value = { ...settings.value, dismissedChanges: [...new Set([...settings.value.dismissedChanges, id])].slice(-50) }
  }

  /* ---------- Terugkerende uitgaven ---------- */

  const recurring = computed(() => (isCurrent.value && !isClosed.value)
    ? recurringSuggestions(months.value, selectedMonth.value, settings.value.dismissedRecurring)
    : [])

  /** Maakt van een terugkerende uitgave een vaste maandelijkse kost; wat je deze maand al betaalde telt als betaald. */
  function acceptRecurring(suggestion: RecurringSuggestion) {
    const id = addExpense({ name: suggestion.description, amount: suggestion.amount, frequency: 'maandelijks', category: suggestion.category, essential: false })

    if (!id) return
    const key = suggestion.key

    for (const t of month.value?.transactions ?? []) {
      if (!t.expenseId && t.description.trim().toLowerCase().replace(/\s+/g, ' ') === key) t.expenseId = id
    }
  }

  function dismissRecurring(key: string) {
    settings.value = { ...settings.value, dismissedRecurring: [...new Set([...settings.value.dismissedRecurring, key])] }
  }

  /** Standaardcategorieën terug zoals nieuw (zichtbaar, oorspronkelijke naam en kleur). Eigen categorieën blijven. */
  function restoreCategories() {
    settings.value = { ...settings.value, categories: settings.value.categories.filter(c => c.custom) }
  }

  const builtinsChanged = computed(() => settings.value.categories.some(c => !c.custom))

  /** Hoeveel kosten, extra's en uitgaven een categorie gebruiken (over alle maanden). */
  function categoryUsage(id: ExpenseCategory): number {
    let count = extras.value.filter(x => x.category === id).length

    for (const m of Object.values(months.value)) {
      count += m.expenses.filter(e => e.category === id).length + (m.transactions?.filter(t => t.category === id).length ?? 0)
    }

    return count
  }

  function load(data: BudgetState, keepSettings = false) {
    loadCount.value++
    profile.value = { ...initial.profile, ...data.profile }
    const nextSettings = keepSettings ? settings.value : normalizeSettings(data.settings)

    // In de eenvoudige modus horen boodschappen juist bij je kosten.
    months.value = nextSettings.simple ? data.months ?? {} : dropGroceryCosts(data.months ?? {})
    goals.value = data.goals ?? []
    deposits.value = data.deposits ?? []
    loans.value = data.loans ?? []
    extras.value = data.extras ?? []
    game.value = { celebrated: data.game?.celebrated ?? [], watered: data.game?.watered ?? [] }
    if (!keepSettings) settings.value = nextSettings

    // Geladen demo (bv. bewaard in een andere taal, of in een oudere versie): altijd in de huidige taal tonen.
    // De taalwissel hierboven vangt dat niet op als de taal toevallig dezelfde bleef.
    if (isDemoProfile()) localizeDemo([months.value, goals.value, deposits.value, extras.value])
  }

  function resetToDemo() {
    load(createDemoState(), true)
    selectedMonth.value = today.value
  }

  /** Alles wissen. Je eigen naam blijft; de naam uit de demo niet. */
  function clearAll() {
    const keep = isDemoProfile() ? { firstName: '', lastName: '', bufferMonths: profile.value.bufferMonths } : profile.value

    load({ version: 2, profile: keep, months: {}, goals: [], deposits: [], loans: [], extras: [], game: { celebrated: [] } }, true)
    selectedMonth.value = today.value
  }

  return {
    today, selectedMonth, profile, months, goals, deposits, loans, extras, game, settings,
    categoryDefs, updateSettings, setOverviewCard, tileShown, setTileShown, cardShown, setCardShown, setTileOrder, setSimple, toggleHideAmounts, addCategory, updateCategory, removeCategory, categoryUsage, restoreCategories, builtinsChanged, recurring, acceptRecurring, dismissRecurring, changes, openChanges, dismissChange,
    allIncomes, allExpenses, monthExtras, credits, creditLoans,
    transactions, budgets, spent, payments, outsidePlan, outsidePlanBefore, freeLeft, picks, carried, carryPending, carryDecision, decideCarry, leftLastMonth,
    state, month, started, isClosed, isCurrent, incomes, expenses, template, confirmation, canGoForward,
    fullName, summary, categories, rule, insights, history, depositedThisMonth,
    saved, target, projection, addedThisMonth, monthSavings,
    progress, quests, records, toCelebrate, markCelebrated, loadCount, isDemo, wateredToday, waterPlant, mood,
    selectMonth, startMonth, closeMonth, reopenMonth,
    addIncome, updateIncome, confirmIncome, removeIncome,
    addExpense, updateExpense, confirmExpense, removeExpense, confirmAll,
    addTransaction, updateTransaction, removeTransaction, markPaid, unmarkPaid, syncAuto,
    addLoan, updateLoan, removeLoan,
    addExtra, updateExtra, removeExtra, stopExtra,
    addGoal, updateGoal, removeGoal, deposit, updateDeposit, removeDeposit,
    updateProfile, load, resetToDemo, clearAll,
  }
})
