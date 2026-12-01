import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { BudgetState, Expense, Income, Profile, SavingsGoal } from '../types/budget'
import { ruleSplit, summarize, totalsByCategory } from '../utils/budget'
import { createDemoState } from '../utils/demo'
import { savingsProjection, totalSaved, totalTarget } from '../utils/goals'
import { buildInsights, upcomingPayments } from '../utils/insights'

export const STORAGE_KEY = 'kuza:budget:v1'

type Draft<T> = Omit<T, 'id'>

function newId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
  return `${prefix}-${random}`
}

function replaceById<T extends { id: string }>(list: T[], id: string, changes: Partial<Draft<T>>): void {
  const index = list.findIndex(item => item.id === id)
  if (index !== -1) list[index] = { ...list[index]!, ...changes }
}

export const useBudgetStore = defineStore('budget', () => {
  const initial = createDemoState()
  const profile = ref<Profile>(initial.profile)
  const incomes = ref<Income[]>(initial.incomes)
  const expenses = ref<Expense[]>(initial.expenses)
  const goals = ref<SavingsGoal[]>(initial.goals)

  const state = computed<BudgetState>(() => ({
    profile: profile.value,
    incomes: incomes.value,
    expenses: expenses.value,
    goals: goals.value,
  }))

  const fullName = computed(() => `${profile.value.firstName} ${profile.value.lastName}`.trim())
  const summary = computed(() => summarize(incomes.value, expenses.value, goals.value))
  const categories = computed(() => totalsByCategory(expenses.value))
  const rule = computed(() => ruleSplit(incomes.value, expenses.value, goals.value))
  const saved = computed(() => totalSaved(goals.value))
  const target = computed(() => totalTarget(goals.value))
  const projection = computed(() => savingsProjection(goals.value, 12))
  const insights = computed(() => buildInsights(state.value))
  const upcoming = computed(() => upcomingPayments(expenses.value))

  function addIncome(draft: Draft<Income>) { incomes.value.push({ ...draft, id: newId('inc') }) }
  function updateIncome(id: string, changes: Partial<Draft<Income>>) { replaceById(incomes.value, id, changes) }
  function removeIncome(id: string) { incomes.value = incomes.value.filter(i => i.id !== id) }

  function addExpense(draft: Draft<Expense>) { expenses.value.push({ ...draft, id: newId('exp') }) }
  function updateExpense(id: string, changes: Partial<Draft<Expense>>) { replaceById(expenses.value, id, changes) }
  function removeExpense(id: string) { expenses.value = expenses.value.filter(e => e.id !== id) }

  function addGoal(draft: Draft<SavingsGoal>) {
    if (draft.emergency) goals.value.forEach(g => (g.emergency = false))
    goals.value.push({ ...draft, id: newId('goal') })
  }
  function updateGoal(id: string, changes: Partial<Draft<SavingsGoal>>) {
    if (changes.emergency) goals.value.forEach(g => (g.emergency = g.id === id))
    replaceById(goals.value, id, changes)
  }
  function removeGoal(id: string) { goals.value = goals.value.filter(g => g.id !== id) }

  /** Zet geld in (positief) of haal geld uit (negatief) een spaarpot. */
  function deposit(id: string, amount: number) {
    const goal = goals.value.find(g => g.id === id)
    if (goal) goal.saved = Math.max(0, Math.round((goal.saved + amount) * 100) / 100)
  }

  function updateProfile(changes: Partial<Profile>) { profile.value = { ...profile.value, ...changes } }

  function load(data: BudgetState) {
    profile.value = { ...initial.profile, ...data.profile }
    incomes.value = data.incomes ?? []
    expenses.value = data.expenses ?? []
    goals.value = data.goals ?? []
  }

  function resetToDemo() { load(createDemoState()) }
  function clearAll() { load({ profile: profile.value, incomes: [], expenses: [], goals: [] }) }

  return {
    profile, incomes, expenses, goals,
    state, fullName, summary, categories, rule, saved, target, projection, insights, upcoming,
    addIncome, updateIncome, removeIncome,
    addExpense, updateExpense, removeExpense,
    addGoal, updateGoal, removeGoal, deposit,
    updateProfile, load, resetToDemo, clearAll,
  }
})
