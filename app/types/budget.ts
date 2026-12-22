/**
 * Hoe vaak iets terugkomt. Het volledige bedrag telt telkens mee in de maand waarin het valt:
 * niets wordt over het jaar verdeeld. Wekelijks telt 4 of 5 keer, afhankelijk van de maand.
 */
export type Frequency = 'eenmalig' | 'wekelijks' | 'maandelijks' | 'jaarlijks'

/** De standaardcategorieën; eigen categorieën krijgen een id als "eigen-…". */
export type BuiltinCategory =
  | 'wonen'
  | 'boodschappen'
  | 'nutsvoorzieningen'
  | 'abonnementen'
  | 'gezondheid'
  | 'vervoer'
  | 'verzekeringen'
  | 'vrije-tijd'
  | 'overig'
 
export type ExpenseCategory = BuiltinCategory | (string & {})

export interface CategoryDef {
  id: ExpenseCategory
  label: string

  /** Kleur in grafieken (hex). */
  color: string

  /** Verborgen categorieën verschijnen niet meer in de keuzelijsten. */
  hidden?: boolean

  /** Zelf toegevoegd (en dus ook te verwijderen). */
  custom?: boolean
}

/** Een aanpassing aan een categorie. Zonder `label` volgt een standaardcategorie de gekozen taal. */
export type CategoryOverride = Partial<Omit<CategoryDef, 'id'>> & { id: ExpenseCategory }

export interface RuleTargets {
  needs: number
  wants: number
  savings: number
}

export type WeekStart = 'maandag' | 'zondag'

export interface Settings {

  /** Verdeling van je inkomen, standaard 50/30/20. */
  rule: RuleTargets
  weekStart: WeekStart

  /** Toon "€ •••" in plaats van bedragen. */
  hideAmounts: boolean

  /** Taal van de app. */
  language: 'nl' | 'fr' | 'en'

  /** Voorstellen voor vaste kosten die je wegklikte. */
  dismissedRecurring: string[]

  /** Weggetikte meldingen over opvallende veranderingen. */
  dismissedChanges: string[]

  /** Korte trilling bij bevestigen, afsluiten en vieren. */
  haptics: boolean

  /** Zachte geluidjes bij dezelfde momenten. */
  sound: boolean

  /** Alleen wat afwijkt van de standaard: hernoemd, andere kleur, verborgen of zelf toegevoegd. */
  categories: CategoryOverride[]

  /** Welke kaarten je op het overzicht ziet. */
  overview: OverviewCards

  /** Verborgen tegels op de andere pagina's, als "pagina:tegel". */
  hiddenTiles: string[]

  /** Eenvoudige modus: zonder Uitgaves, enkel inkomsten, kosten en sparen. */
  simple: boolean

  /** Je eigen volgorde van de kaarten, per pagina (zelf versleept). */
  tileOrder: Record<string, string[]>

  /** Aan het begin van de maand vragen wat je doet met het overschot van vorige maand. */
  carryOver: boolean
}

export type OverviewCardId = 'pace' | 'checkin' | 'groceries' | 'cash' | 'history' | 'level' | 'budget' | 'donut' | 'rule' | 'projection' | 'upcoming' | 'insights'

export type OverviewCards = Record<OverviewCardId, boolean>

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

  /** Bij wekelijks: de dag van de eerste keer in de maand (bepaalt 4 of 5 keer). */
  dueDay?: number

  /** Laatste maand (JJJJ-MM) waarin dit nog meetelt; daarna komt het niet meer terug. */
  until?: MonthKey

  /** Eigen notitie, bv. "contract loopt af in juni". */
  note?: string

  /** Overgenomen van vorige maand en nog niet bevestigd voor deze maand. */
  pending?: boolean

  /** Berekend uit een extra (niet zelf opgeslagen in de maand). */
  extraId?: string
}

export interface Expense {
  id: string
  name: string
  amount: number
  frequency: Frequency
  category: ExpenseCategory

  /** Noodzakelijke kost (behoefte) of eerder een wens. */
  essential: boolean

  /** Enkel bij wekelijks: de dag van de eerste keer in de maand (bepaalt 4 of 5 keer). */
  dueDay?: number

  /** Laatste maand (JJJJ-MM) waarin dit nog meetelt; daarna komt het niet meer terug. */
  until?: MonthKey

  /** Eigen notitie. */
  note?: string

  /** Ingevuld als deze kost de afbetaling van een krediet is. */
  credit?: CreditInfo

  /** Overgenomen van vorige maand en nog niet bevestigd voor deze maand. */
  pending?: boolean

  /** Berekend uit een extra (niet zelf opgeslagen in de maand). */
  extraId?: string

  /** In de eenvoudige modus van Uitgaves naar Kosten verhuisd; gaat terug als je de modus uitzet. */
  fromLog?: { id: string, date: string }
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

  /** Wat je echt uitgaf deze maand. */
  transactions?: Transaction[]

  /** ISO-datum waarop de maand werd afgesloten. Gebeurt vanzelf zodra de maand voorbij is. */
  closedAt?: string

  /** Een voorbije maand die je heropende om iets recht te zetten: die wordt niet vanzelf opnieuw afgesloten. */
  reopened?: boolean

  /** Vaste kosten die je uitvinkte: die worden niet meer vanzelf als betaald genoteerd. */
  notPaid?: string[]

  /** Wat je deed met het overschot van deze maand (gevraagd aan het begin van de volgende maand). */
  carry?: CarryDecision
}

/** Je keuze voor het geld dat op het einde van een maand overbleef. */
export interface CarryDecision {
  choice: 'meenemen' | 'sparen' | 'nee'

  /** Het bedrag dat je meenam of spaarde (je kunt het aanpassen aan wat echt op je rekening stond). */
  amount: number

  /** Bij sparen: de spaarpot en de storting die Kuza daarvoor deed (om ze bij een andere keuze terug te draaien). */
  goalId?: string
  depositId?: string
}

/** Een echte uitgave, zoals een kasticket of een betaalde factuur. */
export interface Transaction {
  id: string

  /** JJJJ-MM-DD */
  date: string
  amount: number
  description: string
  category: ExpenseCategory

  /** Ingevuld als dit de betaling van een vaste kost is. */
  expenseId?: string

  /** Vanzelf toegevoegd op de betaaldag van een vaste kost (tot je ze zelf aanpast). */
  auto?: boolean

  /** Een korte notitie, bv. voor wie het cadeau was. */
  note?: string
}

export type Repeat = Frequency

/** Een krediet met vaste maandlast (annuïteit), zoals een woon- of autokrediet. */
export interface CreditInfo {

  /** Het volledige geleende bedrag. */
  principal: number

  /** Jaarlijkse rentevoet in procent, bv. 2.95. */
  annualRate: number

  /** Looptijd in maanden. */
  termMonths: number

  /** Maand van de eerste afbetaling (JJJJ-MM). */
  start: MonthKey

  /** Hypothecair krediet (voor een woning). */
  mortgage?: boolean

  /** Maandlast zoals je bank ze aanrekent; Kuza leidt daar de exacte maandrente uit af. */
  payment?: number
}

/**
 * Een extra inkomen of extra uitgave op een gekozen datum. Bij herhaling telt het
 * volledige bedrag elke keer opnieuw mee (niet verdeeld over het jaar).
 */
export interface ExtraItem {
  id: string
  kind: 'inkomen' | 'uitgave'
  name: string
  amount: number

  /** Eerste keer, JJJJ-MM-DD. */
  date: string
  repeat: Repeat

  /** Laatste maand (JJJJ-MM) waarin het nog meetelt. Leeg = blijft doorlopen. */
  until?: MonthKey

  /** Alleen voor uitgaven. */
  category?: ExpenseCategory
  essential?: boolean

  /** Eigen notitie. */
  note?: string
}

/** Wat het kosten- of inkomensformulier oplevert: een bron in de gekozen maand, of iets dat ingepland wordt. */
export type EntryResult<T> =
  | { target: 'maand', draft: Omit<T, 'id'> }
  | { target: 'ingepland', draft: Omit<ExtraItem, 'id'> }

/** Een lening die je afbetaalt, zoals een woonkrediet. */
export interface Loan {
  id: string
  name: string

  /** Openstaand kapitaal vandaag. */
  balance: number

  /** Jaarlijkse rentevoet in procent, bv. 2.95. */
  annualRate: number
  monthlyPayment: number

  /** Hypothecair krediet: vervroegd terugbetalen kost max. 3 maanden intrest. */
  mortgage: boolean
  color: Pastel
}

/** Een storting in (positief) of opname uit (negatief) een spaarpot. */
export interface Deposit {
  id: string
  goalId: string
  amount: number
  month: MonthKey
  date: string

  /** Waarom je geld uit de spaarpot haalde (optioneel). */
  note?: string
}

export interface GameState {

  /** Badges en levels waarvoor de felicitatie al getoond werd. */
  celebrated: string[]

  /** Dagen (JJJJ-MM-DD) waarop je je plantje water gaf. */
  watered?: string[]
}

export interface BudgetState {
  version: 2
  profile: Profile
  months: Record<MonthKey, MonthBudget>
  goals: SavingsGoal[]
  deposits: Deposit[]
  loans: Loan[]
  extras: ExtraItem[]
  game: GameState

  /** Ontbreekt in oudere back-ups; dan gelden de standaardinstellingen. */
  settings?: Settings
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
  transactions?: Transaction[]

  /** Wat je die maand echt opzijzet (plan of meer, zie savingsInMonth). Leeg → je geplande maandbedragen. */
  savings?: number
}
