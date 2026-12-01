export type Frequency = 'maandelijks' | 'driemaandelijks' | 'jaarlijks'

export type ExpenseCategory =
  | 'wonen'
  | 'boodschappen'
  | 'nutsvoorzieningen'
  | 'abonnementen'
  | 'gezondheid'
  | 'vervoer'
  | 'verzekeringen'
  | 'vrije-tijd'
  | 'overig'

export type Pastel = 'lavender' | 'mint' | 'peach' | 'butter' | 'sky' | 'rose'

export interface Profile {
  firstName: string
  lastName: string
  /** Hoeveel maanden kosten je noodfonds moet dekken. */
  bufferMonths: number
}

export interface Income {
  id: string
  name: string
  amount: number
  frequency: Frequency
  /** Overgenomen van vorige maand en nog niet bevestigd voor deze maand. */
  pending?: boolean
}

export interface Expense {
  id: string
  name: string
  amount: number
  frequency: Frequency
  category: ExpenseCategory
  /** Noodzakelijke kost (behoefte) of eerder een wens. */
  essential: boolean
  /** Dag van de maand waarop de kost betaald wordt (1–31). */
  dueDay?: number
  /** Overgenomen van vorige maand en nog niet bevestigd voor deze maand. */
  pending?: boolean
}

export interface SavingsGoal {
  id: string
  name: string
  target: number
  saved: number
  monthly: number
  /** Gewenste einddatum als JJJJ-MM. */
  deadline?: string
  color: Pastel
  /** Dit doel is je noodfonds (buffer voor onverwachte kosten). */
  emergency?: boolean
}

/** JJJJ-MM, bv. "2026-12". */
export type MonthKey = string

/** Elke maand geef je opnieuw je inkomsten en kosten in. */
export interface MonthBudget {
  month: MonthKey
  incomes: Income[]
  expenses: Expense[]
  /** ISO-datum waarop de maand werd afgesloten. */
  closedAt?: string
}

/** Een storting in (positief) of opname uit (negatief) een spaarpot. */
export interface Deposit {
  id: string
  goalId: string
  amount: number
  month: MonthKey
  date: string
}

export interface GameState {
  /** Badges en levels waarvoor de felicitatie al getoond werd. */
  celebrated: string[]
}

export interface BudgetState {
  version: 2
  profile: Profile
  months: Record<MonthKey, MonthBudget>
  goals: SavingsGoal[]
  deposits: Deposit[]
  game: GameState
}

/**
 * Eén maand samen met je profiel en spaardoelen. Dit is ook het opslagformaat
 * van de eerste versie van Kuza (toen nog zonder maanden).
 */
export interface BudgetView {
  profile: Profile
  incomes: Income[]
  expenses: Expense[]
  goals: SavingsGoal[]
}
