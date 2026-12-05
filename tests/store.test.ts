import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBudgetStore } from '../app/stores/budget'
import { TODAY } from './helpers'

describe('budget store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(TODAY)
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('start met de demogebruiker in de huidige maand', () => {
    const store = useBudgetStore()

    expect(store.fullName).toBe('Elise Vandenbroucke')
    expect(store.selectedMonth).toBe('2026-12')

    // Nettoloon + 5 zaterdagen bijles (extra, elke week € 25)
    expect(store.summary.income).toBe(2688.23)
    expect(store.incomes).toHaveLength(1)
    expect(store.allIncomes).toHaveLength(2)
    expect(store.confirmation).toMatchObject({ total: 8, pending: 6 })
  })

  it('bevestigt bronnen één voor één of allemaal tegelijk', () => {
    const store = useBudgetStore()

    store.confirmExpense(store.expenses[1]!.id)
    expect(store.confirmation.pending).toBe(5)
    store.confirmAll()
    expect(store.confirmation.pending).toBe(0)
  })

  it('bevestigt een bron ook als je ze bewerkt', () => {
    const store = useBudgetStore()
    const water = store.expenses.find(e => e.name === 'Water')!

    store.updateExpense(water.id, { amount: 17.5 })
    const updated = store.expenses.find(e => e.id === water.id)!

    expect(updated.amount).toBe(17.5)
    expect(updated.pending).toBe(false)
  })

  it('sluit voorbije maanden vanzelf af, de lopende maand niet', () => {
    const store = useBudgetStore()

    expect(store.isClosed).toBe(false)
    expect(Object.values(store.months).filter(m => m.month < '2026-12').every(m => m.closedAt)).toBe(true)
  })

  it('laat een heropende voorbije maand open tot je klaar bent', () => {
    const store = useBudgetStore()

    store.selectMonth('2026-11')
    store.reopenMonth()
    store.addExpense({ name: 'Extra', amount: 10, frequency: 'maandelijks', category: 'overig', essential: false })
    expect(store.isClosed).toBe(false)
    expect(store.month?.reopened).toBe(true)

    store.closeMonth()
    expect(store.isClosed).toBe(true)
    expect(store.month?.reopened).toBeUndefined()
  })

  it('blokkeert wijzigingen in een afgesloten maand tot je ze heropent', () => {
    const store = useBudgetStore()

    store.selectMonth('2026-11')
    const count = store.expenses.length

    store.addExpense({ name: 'Extra', amount: 10, frequency: 'maandelijks', category: 'overig', essential: false })
    expect(store.expenses).toHaveLength(count)

    store.reopenMonth()
    store.addExpense({ name: 'Extra', amount: 10, frequency: 'maandelijks', category: 'overig', essential: false })
    expect(store.expenses).toHaveLength(count + 1)
  })

  it('laat een nieuwe maand starten vanuit de vorige', () => {
    const store = useBudgetStore()

    store.selectMonth('2027-01')
    expect(store.started).toBe(false)
    expect(store.template?.month).toBe('2026-12')

    store.startMonth(true)
    expect(store.started).toBe(true)
    expect(store.confirmation).toMatchObject({ total: 8, pending: 8 })
  })

  it('kan een nieuwe maand ook leeg beginnen', () => {
    const store = useBudgetStore()

    store.selectMonth('2027-01')
    store.startMonth(false)
    expect(store.incomes).toHaveLength(0)
    store.addIncome({ name: 'Loon', amount: 2600, frequency: 'maandelijks' })

    // + 4 keer bijles in januari 2027
    expect(store.summary.income).toBe(2700)
    expect(store.incomes[0]!.pending).toBeUndefined()
  })

  it('kan niet verder dan volgende maand vooruit plannen', () => {
    const store = useBudgetStore()

    store.selectMonth('2027-01')
    expect(store.canGoForward).toBe(false)
    store.selectMonth('2027-02')
    expect(store.selectedMonth).toBe('2027-01')
  })

  it('logt stortingen en haalt nooit meer uit een pot dan erin zit', () => {
    const store = useBudgetStore()
    const goal = store.goals[1]!

    store.deposit(goal.id, 80.5)
    expect(store.goals[1]!.saved).toBe(500.5)
    expect(store.depositedThisMonth).toBe(230.5)

    store.deposit(goal.id, -10_000)
    expect(store.goals[1]!.saved).toBe(0)
    expect(store.deposits.at(-1)!.amount).toBe(-500.5)
  })

  it('geeft XP en een felicitatie bij een nieuwe badge', () => {
    const store = useBudgetStore()
    const before = store.progress.xp

    expect(store.toCelebrate).toEqual([])

    store.deposit(store.goals[0]!.id, 700)
    expect(store.progress.badges).toContain('buffer-half')
    expect(store.progress.xp).toBeGreaterThan(before)
    expect(store.toCelebrate).toContain('badge:buffer-half')

    store.markCelebrated(store.toCelebrate)
    expect(store.toCelebrate).toEqual([])
  })

  it('logt uitgaven en toont wat er per categorie overblijft', () => {
    const store = useBudgetStore()
    const before = store.budgets.find(b => b.category === 'boodschappen')!

    store.addTransaction({ date: '2026-12-10', amount: 42.3, description: 'Aldi', category: 'boodschappen' })
    const after = store.budgets.find(b => b.category === 'boodschappen')!

    expect(after.spent).toBe(Math.round((before.spent + 42.3) * 100) / 100)
    expect(store.spent).toBeGreaterThan(0)

    const added = store.transactions.at(-1)!

    store.updateTransaction(added.id, { amount: 50 })
    expect(store.transactions.at(-1)!.amount).toBe(50)
    store.removeTransaction(added.id)
    expect(store.transactions.some(t => t.id === added.id)).toBe(false)
  })

  it('trekt uitgaven buiten je plan af van vrij te besteden', () => {
    const store = useBudgetStore()

    // De demo noteerde al wat boodschappen deze maand.
    const free = store.freeLeft
    const outside = store.outsidePlan

    // Boodschappen zijn geen kost: ze gaan van vrij te besteden af.
    store.addTransaction({ date: '2026-12-10', amount: 50, description: 'Colruyt', category: 'boodschappen' })
    expect(store.freeLeft).toBe(Math.round((free - 50) * 100) / 100)

    // Een etentje ook.
    store.addTransaction({ date: '2026-12-10', amount: 45, description: 'Restaurant', category: 'vrije-tijd' })
    expect(store.outsidePlan).toBe(Math.round((outside + 95) * 100) / 100)
    expect(store.freeLeft).toBe(Math.round((free - 95) * 100) / 100)
  })

  it('bewaart een bestaande spaarpot zonder doelbedrag', () => {
    const store = useBudgetStore()

    store.addGoal({ name: 'Spaarrekening', target: 0, saved: 4250, monthly: 0, color: 'sky' })
    const pot = store.goals.at(-1)!

    expect(pot).toMatchObject({ target: 0, saved: 4250 })
    expect(store.saved).toBe(1850 + 420 + 310 + 4250)
    store.deposit(pot.id, 100)
    expect(store.goals.at(-1)!.saved).toBe(4350)
  })

  it('duidt vaste kosten aan als betaald en weer niet', () => {
    const store = useBudgetStore()
    const internet = store.payments.find(p => p.expense.name === 'Internet & telefoon')!

    expect(internet.paid).toBe(false)

    store.markPaid(internet.expense.id)
    store.markPaid(internet.expense.id)
    expect(store.transactions.filter(t => t.expenseId === internet.expense.id)).toHaveLength(1)
    expect(store.payments.find(p => p.expense.id === internet.expense.id)!.paid).toBe(true)

    store.unmarkPaid(internet.expense.id)
    expect(store.payments.find(p => p.expense.id === internet.expense.id)!.paid).toBe(false)
  })

  it('logt niets in een afgesloten maand', () => {
    const store = useBudgetStore()

    store.selectMonth('2026-11')
    const count = store.transactions.length

    store.addTransaction({ date: '2026-11-20', amount: 10, description: 'Koffie', category: 'vrije-tijd' })
    expect(store.transactions).toHaveLength(count)
  })

  it('telt gewone wekelijkse en jaarlijkse bronnen volledig mee', () => {
    const store = useBudgetStore()

    store.confirmAll()
    const before = store.summary.expenses

    store.addExpense({ name: 'Poetshulp', amount: 40, frequency: 'wekelijks', category: 'wonen', essential: false, dueDay: 2 })
    store.addExpense({ name: 'Brandverzekering', amount: 320, frequency: 'jaarlijks', category: 'verzekeringen', essential: true, dueDay: 15 })

    // poetshulp 2, 9, 16, 23 en 30 december = 5 × € 40; verzekering volledig € 320
    expect(store.summary.expenses).toBe(Math.round((before + 200 + 320) * 100) / 100)
    expect(store.payments.some(p => p.expense.name === 'Brandverzekering')).toBe(true)
    expect(store.payments.some(p => p.expense.name === 'Poetshulp')).toBe(false)

    // Volgende maand: poetshulp komt mee als voorstel, de jaarlijkse verzekering niet.
    store.selectMonth('2027-01')
    store.startMonth(true)
    expect(store.expenses.some(e => e.name === 'Poetshulp')).toBe(true)
    expect(store.expenses.some(e => e.name === 'Brandverzekering')).toBe(false)
  })

  it('telt extra uitgaven volledig mee in de gekozen maand', () => {
    const store = useBudgetStore()
    const before = store.summary.expenses

    store.addExtra({ kind: 'uitgave', name: 'Verjaardag', amount: 120, date: '2026-12-20', repeat: 'eenmalig', category: 'vrije-tijd', essential: false })
    expect(store.summary.expenses).toBe(Math.round((before + 120) * 100) / 100)
    expect(store.budgets.find(b => b.category === 'vrije-tijd')?.budget).toBe(120)

    // Een extra uitgave noteer je zelf; ze staat niet bij de vaste afschrijvingen.
    expect(store.payments.some(p => p.expense.name === 'Verjaardag')).toBe(false)

    store.selectMonth('2027-01')
    expect(store.monthExtras.some(e => e.item.name === 'Verjaardag')).toBe(false)
  })

  it('stopt een herhaling vanaf de gekozen maand zonder het verleden te wijzigen', () => {
    const store = useBudgetStore()

    store.selectMonth('2027-01')
    store.stopExtra('extra-bijles')
    expect(store.extras.find(e => e.id === 'extra-bijles')?.until).toBe('2026-12')
    expect(store.monthExtras.some(e => e.item.id === 'extra-bijles')).toBe(false)
    store.selectMonth('2026-12')
    expect(store.monthExtras.find(e => e.item.id === 'extra-bijles')?.total).toBe(125)
  })

  it('verwijdert een extra die stopt vóór zijn eerste keer', () => {
    const store = useBudgetStore()

    store.selectMonth('2027-01')
    store.stopExtra('extra-tandarts')
    expect(store.extras.some(e => e.id === 'extra-tandarts')).toBe(false)
  })

  it('beheert leningen', () => {
    const store = useBudgetStore()

    expect(store.loans).toHaveLength(0)
    store.addLoan({ name: 'Autolening', balance: 8000, annualRate: 4.5, monthlyPayment: 250, mortgage: false, color: 'sky' })
    expect(store.loans).toHaveLength(1)
    store.updateLoan(store.loans[0]!.id, { balance: 7750 })
    expect(store.loans[0]!.balance).toBe(7750)
    store.removeLoan(store.loans[0]!.id)
    expect(store.loans).toHaveLength(0)
  })

  it('toont kredieten uit je kosten, ook op de leningenpagina', () => {
    const store = useBudgetStore()

    expect(store.credits.map(c => c.name)).toEqual(['Woonkrediet'])
    expect(store.creditLoans).toHaveLength(1)
    expect(store.creditLoans[0]).toMatchObject({ name: 'Woonkrediet', monthlyPayment: 1200.53, mortgage: true })
  })

  it('bewaart een kost als krediet', () => {
    const store = useBudgetStore()

    store.addExpense({
      name: 'Autolening', amount: 300.24, frequency: 'maandelijks', category: 'vervoer', essential: true,
      credit: { principal: 15000, annualRate: 4.5, termMonths: 60, start: '2025-06' },
    })

    expect(store.credits.map(c => c.name)).toContain('Autolening')
    expect(store.creditLoans.map(l => l.name)).toContain('Autolening')
  })

  it('houdt maar één noodfonds', () => {
    const store = useBudgetStore()

    store.addGoal({ name: 'Nieuwe buffer', target: 3000, saved: 0, monthly: 50, color: 'sky', emergency: true })
    expect(store.goals.filter(g => g.emergency).map(g => g.name)).toEqual(['Nieuwe buffer'])
  })

  it('verwijdert ook de stortingen van een verwijderd doel', () => {
    const store = useBudgetStore()

    store.removeGoal('goal-laptop')
    expect(store.deposits.some(d => d.goalId === 'goal-laptop')).toBe(false)
  })

  it('maakt alles leeg en zet de demo terug', () => {
    const store = useBudgetStore()

    store.clearAll()
    expect(store.started).toBe(false)
    expect(store.goals).toHaveLength(0)
    expect(store.loans).toHaveLength(0)
    expect(store.progress.xp).toBe(0)

    // De naam uit de demo hoort bij de demo.
    expect(store.fullName).toBe('')

    store.resetToDemo()
    expect(store.goals).toHaveLength(3)
    expect(Object.keys(store.months)).toHaveLength(6)
  })

  it('houdt je eigen naam bij alles leegmaken', () => {
    const store = useBudgetStore()

    store.updateProfile({ firstName: 'Pacifique', lastName: 'Honore', bufferMonths: 3 })
    store.clearAll()
    expect(store.fullName).toBe('Pacifique Honore')
  })
})

describe('demo en taal', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('vertaalt de demonamen mee bij een taalwissel, maar niet je eigen namen', async () => {
    // Ruime tijd: de demo opbouwen is zwaar als alle testbestanden tegelijk lopen.
    const { nextTick } = await import('vue')
    const store = useBudgetStore()
    const names = () => store.goals.map(g => g.name)

    store.updateSettings({ language: 'fr' })
    await nextTick()
    expect(names()).toContain('Fonds d\'urgence')

    store.updateSettings({ language: 'en' })
    await nextTick()
    expect(names()).toContain('Emergency fund')

    store.updateProfile({ firstName: 'Pacifique', lastName: 'Honore', bufferMonths: 3 })
    store.updateSettings({ language: 'nl' })
    await nextTick()
    expect(names()).toContain('Emergency fund')
  }, 20_000)

  it('verbergt tegels per pagina en toont ze weer', () => {
    const store = useBudgetStore()

    expect(store.tileShown('inkomsten', 'plant')).toBe(true)
    store.setTileShown('inkomsten', 'plant', false)
    expect(store.tileShown('inkomsten', 'plant')).toBe(false)
    expect(store.tileShown('sparen', 'groei')).toBe(true)
    store.setTileShown('inkomsten', 'plant', true)
    expect(store.settings.hiddenTiles).toEqual([])
  })

  it('verhuist uitgaves naar kosten in de eenvoudige modus en zet ze terug', () => {
    const store = useBudgetStore()

    store.addTransaction({ date: '2026-12-10', amount: 45, description: 'Restaurant', category: 'vrije-tijd', note: 'verjaardag' })
    const logs = store.transactions.length
    const fixedPayments = store.transactions.filter(tx => tx.expenseId).length
    const costs = store.summary.expenses

    store.setSimple(true)
    expect(store.settings.simple).toBe(true)
    expect(store.transactions).toHaveLength(fixedPayments)
    const moved = store.expenses.find(e => e.name === 'Restaurant')

    expect(moved).toMatchObject({ amount: 45, frequency: 'eenmalig', category: 'vrije-tijd', note: 'verjaardag' })
    expect(store.summary.expenses).toBeGreaterThan(costs)
    expect(store.freeLeft).toBe(store.summary.free)

    // Intussen aangepast als kost: de wijziging gaat mee terug.
    store.updateExpense(moved!.id, { amount: 50 })
    store.setSimple(false)
    expect(store.transactions).toHaveLength(logs)
    expect(store.transactions.find(tx => tx.description === 'Restaurant')).toMatchObject({ amount: 50, date: '2026-12-10', note: 'verjaardag' })
    expect(store.expenses.some(e => e.fromLog)).toBe(false)
    expect(store.summary.expenses).toBe(costs)
  })
})

describe('water geven in de store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('geeft één keer per dag water en behoudt dat bij een felicitatie', () => {
    const store = useBudgetStore()
    const before = store.progress.xp

    store.waterPlant()
    store.waterPlant()
    expect(store.wateredToday).toBe(true)
    expect(store.game.watered).toHaveLength(1)
    store.markCelebrated(['badge:test'])
    expect(store.game.watered).toHaveLength(1)
    expect(store.progress.xp).toBe(before + 5)
  })
})
