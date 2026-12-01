import type { BudgetState } from '../types/budget'

/** Demogebruiker zodat de app meteen iets toont. */
export function createDemoState(): BudgetState {
  return {
    profile: { firstName: 'Elise', lastName: 'Vandenbroucke', bufferMonths: 3 },
    incomes: [
      { id: 'inc-loon', name: 'Nettoloon', amount: 2563.23, frequency: 'maandelijks' },
    ],
    expenses: [
      { id: 'exp-woonkrediet', name: 'Woonkrediet', amount: 1200.53, frequency: 'maandelijks', category: 'wonen', essential: true, dueDay: 1 },
      { id: 'exp-boodschappen', name: 'Boodschappen', amount: 300, frequency: 'maandelijks', category: 'boodschappen', essential: true },
      { id: 'exp-internet', name: 'Internet & telefoon', amount: 60, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true, dueDay: 12 },
      { id: 'exp-water', name: 'Water', amount: 15, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true, dueDay: 20 },
      { id: 'exp-energie', name: 'Gas en elektriciteit', amount: 90, frequency: 'maandelijks', category: 'nutsvoorzieningen', essential: true, dueDay: 8 },
      { id: 'exp-gym', name: 'Gym', amount: 15, frequency: 'maandelijks', category: 'gezondheid', essential: false, dueDay: 3 },
      { id: 'exp-netflix', name: 'Netflix', amount: 15, frequency: 'maandelijks', category: 'abonnementen', essential: false, dueDay: 17 },
      { id: 'exp-spotify', name: 'Spotify', amount: 15, frequency: 'maandelijks', category: 'abonnementen', essential: false, dueDay: 24 },
    ],
    goals: [
      { id: 'goal-buffer', name: 'Noodfonds', target: 5000, saved: 1850, monthly: 150, color: 'mint', emergency: true },
      { id: 'goal-portugal', name: 'Zomerreis Portugal', target: 1600, saved: 420, monthly: 170, deadline: '2027-07', color: 'peach' },
      { id: 'goal-laptop', name: 'Nieuwe laptop', target: 1200, saved: 310, monthly: 60, deadline: '2027-09', color: 'sky' },
    ],
  }
}
