import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { monthPace, weekStartDate } from '~/utils/pace'
import { isoDay } from '~/utils/transactions'

/** Weekbudget voor vandaag: wat je deze week uitgeeft, gaat er volledig af. */
export function usePace() {
  const store = useBudgetStore()

  return computed(() => {
    const today = new Date()
    const before = store.outsidePlanBefore(isoDay(weekStartDate(today, store.settings.weekStart)))

    return monthPace(store.summary.free, store.outsidePlan, today, store.settings.weekStart, before)
  })
}
