import type { BudgetState, Deposit, Expense, Income, MonthBudget, SavingsGoal, Transaction } from '../types/budget'
import { gameProgress, uncelebrated } from './game'
import { syncAutoPayments } from './autopay'
import { newRecordIds, personalRecords } from './records'
import { monthKey, shiftMonth } from './months'
import { defaultSettings } from './settings'
import { isoDay } from './transactions'

const baseIncomes: Omit<Income, 'id'>[] = [
  { name: 'Nettoloon', amount: 2563.23, frequency: 'maandelijks' },
]

const baseExpenses: Omit<Expense, 'id'>[] = [
  { name: 'Woonkrediet', amount: 1200.53, frequency: 'maandelijks', category: 'wonen', essential: true, dueDay: 1 },
  { name: 'Boodschappen', amount: 300, frequency: 'maandelijks', category: 'boodschappen', essential: true },
  { name: 'Internet & telefoon', amount: 60, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true, dueDay: 12 },
  { name: 'Water', amount: 15, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true, dueDay: 20 },
  { name: 'Gas en elektriciteit', amount: 90, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true, dueDay: 8 },
  { name: 'Gym', amount: 15, frequency: 'maandelijks', category: 'gezondheid', essential: false, dueDay: 3 },
  { name: 'Netflix', amount: 15, frequency: 'maandelijks', category: 'abonnementen', essential: false, dueDay: 17 },
  { name: 'Spotify', amount: 15, frequency: 'maandelijks', category: 'abonnementen', essential: false, dueDay: 24 },
]

interface Variation {
  groceries: number
  energy: number
  /** Hoeveel van het boodschappenbudget echt uitgegeven werd (1 = precies). */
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
    if (expense.name === 'Boodschappen') amount = variation.groceries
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

  for (const expense of month.expenses) {
    if (expense.dueDay && expense.dueDay <= untilDay) {
      list.push({ id: `tx-${expense.id}`, date: day(expense.dueDay), amount: expense.amount, description: expense.name, category: expense.category, expenseId: expense.id })
    }
  }

  const groceries = month.expenses.find(e => e.name === 'Boodschappen')
  if (groceries) {
    const total = groceries.amount * (variation.groceriesSpent ?? 1)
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
    profile: { firstName: 'Elise', lastName: 'Vandenbroucke', bufferMonths: 3 },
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
  // Vaste kosten met een betaaldag staan vanzelf bij Uitgegeven, ook in de demo.
  for (const m of Object.values(state.months)) {
    const next = syncAutoPayments(m, isoDay(today))
    if (next) m.transactions = next
  }
  const progress = gameProgress(state, current)
  state.game.celebrated = uncelebrated(progress, [], state.goals, newRecordIds(personalRecords(state, current, progress.streak.best)))
  return state
}
