<template>
  <GameStoryPlayer v-model:open="open" :slides="slides" :label="t('Maandverhaal van {maand}', { maand: formatMonth(month) })" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { StorySlide } from '~/components/game/StoryPlayer.vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatMonth, formatMonthTitle, formatPercent } from '~/utils/format'
import { spendCalendar } from '~/utils/game'
import { t, tn } from '~/utils/i18n'
import { shiftMonth } from '~/utils/months'
import { monthReport } from '~/utils/report'
import { isoDay } from '~/utils/transactions'

/**
 * Je maand als een kort verhaal in kaartjes: wat binnenkwam, wat je spaarde,
 * waar het meeste naartoe ging, je stille dagen en je XP.
 * In januari wijst het laatste kaartje naar je jaarverhaal.
 */
const props = defineProps<{ month: string }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ year: [year: number] }>()

const store = useBudgetStore()
const report = computed(() => monthReport(store.state, props.month, new Date()))
const quietDays = computed(() => spendCalendar(store.state, props.month, isoDay()).filter(d => d.state === 'vrij').length)

const slides = computed<StorySlide[]>(() => {
  const r = report.value

  const list: StorySlide[] = [
    { id: 'intro', tone: 'lavender', kicker: t('Je maandverhaal'), title: t('{maand} zit erop!', { maand: formatMonthTitle(props.month) }), body: t('Even terugkijken? Tik om verder te gaan.'), visual: 'plant' },
    { id: 'inkomen', tone: 'sky', kicker: t('Binnengekomen'), title: t('Zoveel verdiende je'), body: r.previous ? diffText(r.previous.income) : undefined, amount: r.income, money: true },
    { id: 'gespaard', tone: 'mint', kicker: t('Gespaard'), title: r.saved > 0 ? t('{pct} van je inkomen ging je spaarpot in', { pct: formatPercent(r.savingsRate) }) : t('Deze maand ging er niets naar je spaarpot'), body: r.saved >= r.plannedSavings && r.saved > 0 ? t('Je haalde je spaarplan. Knap!') : undefined, amount: r.saved, money: true, visual: 'jar', jarPercent: r.savingsRate },
  ]

  if (r.topCategory) {
    list.push({ id: 'top', tone: 'peach', kicker: t('Grootste kostenpost'), title: r.topCategory.label, body: t('Daar ging het meeste naartoe.'), amount: r.topCategory.amount, money: true })
  }

  if (r.logged) {
    list.push({ id: 'stil', tone: 'butter', kicker: t('Stille dagen'), title: tn(quietDays.value, 'dag zonder uitgaves', 'dagen zonder uitgaves'), body: quietDays.value >= 10 ? t('Je portemonnee had af en toe vakantie.') : t('Elke stille dag telt.'), amount: quietDays.value, visual: 'emoji', emoji: '🌙' })
  }

  const next = shiftMonth(props.month, 1)
  const yearDone = props.month.endsWith('-12')

  list.push(
    { id: 'xp', tone: 'lavender', kicker: t('Je plantje groeide'), title: t('XP verdiend met je quests'), body: t('{done} van {totaal} quests voltooid · nu {level}', { done: r.questsDone, totaal: r.questsTotal, level: store.progress.level.name }), amount: r.questXp, visual: 'plant' },
    {
      id: 'einde',
      tone: r.rest >= 0 ? 'mint' : 'rose',
      kicker: r.rest >= 0 ? t('Over gehouden') : t('Tekort'),
      title: t('Op naar {maand}!', { maand: formatMonth(next) }),
      body: r.rest >= 0 ? t('Dit hield je over na je uitgaves en sparen.') : t('Je gaf meer uit dan er binnenkwam. Volgende maand beter!'),
      amount: Math.abs(r.rest),
      money: true,
      visual: 'emoji',
      emoji: r.rest >= 0 ? '🌱' : '🌧️',
      action: yearDone ? { label: t('Bekijk je jaarverhaal {jaar}', { jaar: props.month.slice(0, 4) }), run: () => emit('year', Number(props.month.slice(0, 4))) } : undefined,
    },
  )

  return list
})

function diffText(diff: number): string {
  if (Math.abs(diff) < 0.5) return t('Net evenveel als vorige maand.')

  return diff > 0 ? t('{bedrag} meer dan vorige maand', { bedrag: formatEuro(diff) }) : t('{bedrag} minder dan vorige maand', { bedrag: formatEuro(-diff) })
}
</script>
