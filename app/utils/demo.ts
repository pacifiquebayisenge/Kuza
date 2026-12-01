import type { BudgetState, Deposit, Expense, Income, MonthBudget, SavingsGoal } from '../types/budget'
import { gameProgress, uncelebrated } from './game'
import { monthKey, shiftMonth } from './months'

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
  extra?: Omit<Expense, 'id'>
  closed: boolean
  /** Deel van het geplande spaarbedrag dat echt gestort werd. */
  depositShare: number
}

/** Kleine verschillen per maand, zodat de geschiedenis echt aanvoelt. Index 0 = vijf maanden geleden. */
const history: Variation[] = [
  { groceries: 318.4, energy: 82, closed: false, depositShare: 0.5 },
  { groceries: 289.9, energy: 84, closed: true, depositShare: 1, extra: { name: 'Verjaardagscadeau', amount: 45, frequency: 'maandelijks', category: 'vrije-tijd', essential: false } },
  { groceries: 305.15, energy: 88, closed: true, depositShare: 1 },
  { groceries: 296.7, energy: 92, closed: true, depositShare: 1, extra: { name: 'Winterbanden', amount: 140, frequency: 'maandelijks', category: 'vervoer', essential: true } },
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

  // Deze maand: loon en woonkrediet zijn al bevestigd, de rest wacht nog op een check.
  const thisMonth = buildMonth(current, { groceries: 300, energy: 90, closed: false, depositShare: 0 })
  thisMonth.expenses.forEach(expense => (expense.pending = expense.name !== 'Woonkrediet'))
  months[current] = thisMonth
  deposits.push({ id: `dep-${current}-goal-buffer`, goalId: 'goal-buffer', amount: 150, month: current, date: today.toISOString() })

  const state: BudgetState = {
    version: 2,
    profile: { firstName: 'Elise', lastName: 'Vandenbroucke', bufferMonths: 3 },
    months,
    goals,
    deposits,
    game: { celebrated: [] },
  }

  // De demo start zonder een stapel felicitaties voor wat al behaald is.
  state.game.celebrated = uncelebrated(gameProgress(state, current), [])
  return state
}
