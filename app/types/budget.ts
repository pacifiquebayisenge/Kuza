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

export interface BudgetState {
  profile: Profile
  incomes: Income[]
  expenses: Expense[]
  goals: SavingsGoal[]
}
