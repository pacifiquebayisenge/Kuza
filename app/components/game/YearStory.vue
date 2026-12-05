<template>
  <GameStoryPlayer v-model:open="open" :slides="slides" :label="t('Jaarverhaal {jaar}', { jaar: year })" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { StorySlide } from '~/components/game/StoryPlayer.vue'
import { useBudgetStore } from '~/stores/budget'
import { formatMonthTitle } from '~/utils/format'
import { t, tn } from '~/utils/i18n'
import { yearReport } from '~/utils/yearStory'

/** Je jaar als verhaal: je tuin, wat binnenkwam, wat je spaarde, je beste maand en je stilste reeks. */
const props = defineProps<{ year: number }>()
const open = defineModel<boolean>('open', { default: false })

const store = useBudgetStore()
const report = computed(() => yearReport(store.state, props.year, new Date()))

const slides = computed<StorySlide[]>(() => {
  const r = report.value

  const list: StorySlide[] = [
    {
      id: 'intro',
      tone: 'lavender',
      kicker: t('Je jaarverhaal'),
      title: t('{jaar} zit erop!', { jaar: r.year }),
      body: tn(r.successfulMonths, '{n} geslaagde maand: kijk je tuin eens groeien.', '{n} geslaagde maanden: kijk je tuin eens groeien.'),
      visual: 'garden',
      gardenMonths: r.months,
    },
    { id: 'inkomen', tone: 'sky', kicker: t('Binnengekomen'), title: t('Zoveel verdiende je dit jaar'), amount: r.income, money: true },
    { id: 'gespaard', tone: 'mint', kicker: t('Gespaard'), title: t('{pct} % van je inkomen ging je spaarpot in', { pct: r.savingsRate }), amount: r.saved, money: true, visual: 'jar', jarPercent: r.savingsRate },
  ]

  if (r.bestMonth) {
    list.push({ id: 'beste', tone: 'butter', kicker: t('Je beste maand'), title: formatMonthTitle(r.bestMonth.month), body: t('Toen hield je het meeste over.'), amount: r.bestMonth.rest, money: true, visual: 'emoji', emoji: '🏆' })
  }

  if (r.topCategory) {
    list.push({ id: 'top', tone: 'peach', kicker: t('Grootste kostenpost'), title: r.topCategory.label, body: t('Daar ging dit jaar het meeste naartoe.'), amount: r.topCategory.amount, money: true })
  }

  if (r.quietDays > 0) {
    list.push({ id: 'stil', tone: 'sky', kicker: t('Stille dagen'), title: tn(r.quietDays, 'dag zonder uitgaves', 'dagen zonder uitgaves'), body: t('Je langste reeks: {n} dagen op rij.', { n: r.longestQuiet }), amount: r.quietDays, visual: 'emoji', emoji: '🌙' })
  }

  list.push(
    { id: 'xp', tone: 'lavender', kicker: t('Je plantje groeide'), title: t('XP verdiend met je quests'), body: t('Je bent nu {level}.', { level: store.progress.level.name }), amount: r.questXp, visual: 'plant' },
    { id: 'einde', tone: r.rest >= 0 ? 'mint' : 'rose', kicker: r.rest >= 0 ? t('Over gehouden') : t('Tekort'), title: t('Op naar {jaar}!', { jaar: r.year + 1 }), body: r.rest >= 0 ? t('Dit hield je dit jaar over na je uitgaves en sparen.') : t('Dit jaar gaf je meer uit dan er binnenkwam. Nieuw jaar, nieuwe kansen!'), amount: Math.abs(r.rest), money: true, visual: 'emoji', emoji: '🎆' },
  )

  return list
})
</script>
