import type { BudgetState, Deposit, Expense, Income, MonthBudget, SavingsGoal, Transaction } from '../types/budget'
import { gameProgress, uncelebrated } from './game'
import { syncAutoPayments } from './autopay'
import { extraSources } from './extras'
import { isoDay } from './transactions'
import { newRecordIds, personalRecords } from './records'
import { monthKey, shiftMonth } from './months'
import { defaultSettings } from './settings'
import { inAllLanguages, t } from './i18n'

/** De naam van de demogebruiker; zo herkent de app dat de demo nog geladen is. */
export const DEMO_PROFILE = { firstName: 'Elise', lastName: 'Vandenbroucke' } as const

const baseIncomes: Omit<Income, 'id'>[] = [
  { name: 'Nettoloon', amount: 2563.23, frequency: 'maandelijks', payDay: 27 },
]

const baseExpenses: Omit<Expense, 'id'>[] = [
  { name: 'Woonkrediet', amount: 1200.53, frequency: 'maandelijks', category: 'wonen', essential: true },
  { name: 'Internet & telefoon', amount: 60, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true },
  { name: 'Water', amount: 15, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true },
  { name: 'Gas en elektriciteit', amount: 90, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true },
  { name: 'Gym', amount: 15, frequency: 'maandelijks', category: 'gezondheid', essential: false },
  { name: 'Netflix', amount: 15, frequency: 'maandelijks', category: 'abonnementen', essential: false },
  { name: 'Spotify', amount: 15, frequency: 'maandelijks', category: 'abonnementen', essential: false },
]

interface Variation {
  groceries: number
  energy: number

  /** Hoeveel er meer of minder dan gewoonlijk aan boodschappen ging (1 = gewoon). */
  groceriesSpent?: number

  /** Een uitgave die niet gepland was. */
  unplanned?: Omit<Transaction, 'id' | 'date'> & { day: number }
  extra?: Omit<Expense, 'id'>
  closed: boolean

  /** Deel van het geplande spaarbedrag dat echt gestort werd. */
  depositShare: number
}

/** Kleine verschillen per maand, zodat de geschiedenis echt aanvoelt. Index 0 = vijf maanden geleden. */
const history: Variation[] = [
  { groceries: 318.4, energy: 82, closed: false, depositShare: 0.5 },
  { groceries: 289.9, energy: 84, closed: true, depositShare: 1, extra: { name: 'Verjaardagscadeau', amount: 45, frequency: 'maandelijks', category: 'vrije-tijd', essential: false } },
  { groceries: 305.15, energy: 88, closed: true, depositShare: 1, unplanned: { day: 21, amount: 38.5, description: 'Etentje met vrienden', category: 'vrije-tijd' } },
  { groceries: 296.7, energy: 92, closed: true, depositShare: 1, groceriesSpent: 1.08, extra: { name: 'Winterbanden', amount: 140, frequency: 'maandelijks', category: 'vervoer', essential: true } },
  { groceries: 311.25, energy: 95, closed: true, depositShare: 1 },
]

function buildMonth(month: string, variation: Variation): MonthBudget {
  const expenses: Expense[] = baseExpenses.map((expense, index) => {
    let amount = expense.amount

    if (expense.name === 'Gas en elektriciteit') amount = variation.energy

    return { ...expense, amount, id: `exp-${month}-${index}` }
  })

  if (variation.extra) expenses.push({ ...variation.extra, id: `exp-${month}-extra` })

  return {
    month,
    incomes: baseIncomes.map((income, index) => ({ ...income, id: `inc-${month}-${index}` })),
    expenses,
    closedAt: variation.closed ? `${month}-28T18:00:00.000Z` : undefined,
  }
}

const groceryDays = [3, 8, 12, 17, 22, 27]
const groceryShares = [0.22, 0.15, 0.18, 0.14, 0.2, 0.11]
const shops = ['Colruyt', 'Delhaize', 'Aldi', 'Colruyt', 'Bakker en slager', 'Lidl']

/** Echte uitgaven van een maand, tot en met `untilDay`. */
function buildTransactions(month: MonthBudget, variation: Variation, untilDay: number): Transaction[] {
  const day = (d: number) => `${month.month}-${String(d).padStart(2, '0')}`
  const list: Transaction[] = []

  // Boodschappen zijn uitgaven: ze gaan van het vrij te besteden geld af.
  {
    const total = variation.groceries * (variation.groceriesSpent ?? 1)

    groceryDays.forEach((d, i) => {
      if (d > untilDay) return

      const amount = i === groceryDays.length - 1
        ? Math.round((total - groceryShares.slice(0, -1).reduce((s, share) => s + Math.round(total * share * 100) / 100, 0)) * 100) / 100
        : Math.round(total * groceryShares[i]! * 100) / 100

      list.push({ id: `tx-${month.month}-g${i}`, date: day(d), amount, description: shops[i]!, category: 'boodschappen' })
    })
  }

  for (const extra of month.expenses.filter(e => e.id.endsWith('-extra'))) {
    if (untilDay >= 15) list.push({ id: `tx-${extra.id}`, date: day(15), amount: extra.amount, description: extra.name, category: extra.category, expenseId: extra.id })
  }

  if (variation.unplanned && variation.unplanned.day <= untilDay) {
    const { day: d, ...rest } = variation.unplanned

    list.push({ ...rest, id: `tx-${month.month}-extra`, date: day(d) })
  }

  return list.sort((a, b) => a.date.localeCompare(b.date))
}

/** Demogebruiker zodat de app meteen iets toont, met vijf maanden geschiedenis. */
export function createDemoState(today = new Date()): BudgetState {
  const current = monthKey(today)

  const goals: SavingsGoal[] = [
    { id: 'goal-buffer', name: 'Noodfonds', target: 5000, saved: 1850, monthly: 150, color: 'mint', emergency: true },
    { id: 'goal-portugal', name: 'Zomerreis Portugal', target: 1600, saved: 420, monthly: 170, deadline: shiftMonth(current, 7), color: 'peach' },
    { id: 'goal-laptop', name: 'Nieuwe laptop', target: 1200, saved: 310, monthly: 60, deadline: shiftMonth(current, 9), color: 'sky' },
  ]

  const months: Record<string, MonthBudget> = {}
  const deposits: Deposit[] = []

  history.forEach((variation, index) => {
    const key = shiftMonth(current, index - history.length)

    months[key] = buildMonth(key, variation)
    months[key]!.transactions = buildTransactions(months[key]!, variation, 31)

    // Een abonnement dat Elise elke maand zelf noteert: Kuza stelt voor er een vaste kost van te maken.
    if (index >= history.length - 3) {
      months[key]!.transactions!.push({ id: `tx-${key}-disney`, date: `${key}-06`, amount: 8.99, description: 'Disney+', category: 'abonnementen' })
    }

    for (const goal of goals) {
      deposits.push({
        id: `dep-${key}-${goal.id}`,
        goalId: goal.id,
        amount: Math.round(goal.monthly * variation.depositShare * 100) / 100,
        month: key,
        date: `${key}-02T08:00:00.000Z`,
      })
    }
  })

  // Het woonkrediet: € 254 557 over 25 jaar aan 2,95 %, eerste afbetaling ruim 9 jaar geleden.
  const mortgage = { principal: 254557, annualRate: 2.95, termMonths: 300, start: shiftMonth(current, -109), mortgage: true, payment: 1200.53 }

  const withCredit = (month: MonthBudget) => month.expenses.forEach((e) => {
    if (e.name === 'Woonkrediet') e.credit = { ...mortgage }
  })

  Object.values(months).forEach(withCredit)

  // Deze maand: loon en woonkrediet zijn al bevestigd, de rest wacht nog op een check.
  const thisVariation: Variation = { groceries: 300, energy: 90, closed: false, depositShare: 0 }
  const thisMonth = buildMonth(current, thisVariation)

  thisMonth.transactions = buildTransactions(thisMonth, thisVariation, today.getDate())
  thisMonth.expenses.forEach(expense => (expense.pending = expense.name !== 'Woonkrediet'))
  withCredit(thisMonth)
  months[current] = thisMonth
  deposits.push({ id: `dep-${current}-goal-buffer`, goalId: 'goal-buffer', amount: 150, month: current, date: today.toISOString() })

  // Ooit een greep uit het noodfonds, met een reden.
  const repair = shiftMonth(current, -5)

  deposits.push({ id: `dep-${repair}-repair`, goalId: 'goal-buffer', amount: -280, month: repair, date: `${repair}-19T17:30:00.000Z`, note: 'Autopech' })

  const state: BudgetState = {
    version: 2,
    profile: { ...DEMO_PROFILE, bufferMonths: 3 },
    months,
    goals,
    deposits,

    // Het woonkrediet staat bij de kosten (met kredietgegevens); hier komen andere leningen.
    loans: [],
    extras: [
      // Elke week € 25: in een maand met 5 zaterdagen telt het 5 keer.
      { id: 'extra-bijles', kind: 'inkomen', name: 'Bijles wiskunde', amount: 25, date: `${shiftMonth(current, -2)}-07`, repeat: 'wekelijks' },
      { id: 'extra-tandarts', kind: 'uitgave', name: 'Tandarts', amount: 85, date: `${shiftMonth(current, 1)}-14`, repeat: 'eenmalig', category: 'gezondheid', essential: true },
      { id: 'extra-autoverzekering', kind: 'uitgave', name: 'Autoverzekering', amount: 540, date: `${shiftMonth(current, 2)}-05`, repeat: 'jaarlijks', category: 'verzekeringen', essential: true },
    ],
    game: { celebrated: [] },
    settings: defaultSettings(),
  }

  // De demo start zonder een stapel felicitaties voor wat al behaald is.
  // Vaste kosten die vanzelf afgaan staan bij Uitgegeven, ook in de demo.
  for (const m of Object.values(state.months)) {
    if (m.month > current) continue

    // Ook in de al afgesloten demomaanden: die werden "betaald" voor ze afgesloten werden.
    const next = syncAutoPayments({ ...m, closedAt: undefined }, `${m.month < current ? `${m.month}-31` : isoDay(today)}`, extraSources(state.extras, m.month).expenses)

    if (next) m.transactions = next
  }

  localizeDemo(state)

  const progress = gameProgress(state, current, isoDay(today))

  state.game.celebrated = uncelebrated(progress, [], state.goals, newRecordIds(personalRecords(state, current, progress.streak.best)))

  return state
}

/** De namen in de demo, zodat ze in het Frans of Engels ook Frans of Engels zijn. */
const DEMO_TEXTS = new Set([
  'Nettoloon', 'Woonkrediet', 'Internet & telefoon', 'Water', 'Gas en elektriciteit', 'Gym', 'Verjaardagscadeau', 'Etentje met vrienden',
  'Winterbanden', 'Nieuwe laptop', 'Noodfonds', 'Zomerreis Portugal', 'Bijles wiskunde', 'Tandarts', 'Autoverzekering', 'Autopech', 'Bakker en slager',
])

/** Elke demonaam in elke taal → de Nederlandse sleutel. */
let variants: Map<string, string> | undefined

function demoKey(text: string): string | undefined {
  variants ??= new Map([...DEMO_TEXTS].flatMap(key => inAllLanguages(key).map(v => [v, key] as [string, string])))

  return variants.get(text)
}

/**
 * Vertaalt de demonamen (naam, omschrijving, notitie) in de huidige taal, ook als ze al in een andere taal stonden.
 * Je eigen namen blijven altijd zoals je ze schreef.
 */
export function localizeDemo(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(localizeDemo)

    return
  }

  if (!value || typeof value !== 'object') return
  const record = value as Record<string, unknown>

  for (const [key, field] of Object.entries(record)) {
    const demo = (key === 'name' || key === 'description' || key === 'note') && typeof field === 'string' ? demoKey(field) : undefined

    if (demo) record[key] = t(demo)
    else if (field && typeof field === 'object') localizeDemo(field)
  }
}
