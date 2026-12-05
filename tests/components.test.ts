import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import CashflowBar from '../app/components/charts/CashflowBar.vue'
import DonutChart from '../app/components/charts/DonutChart.vue'
import ProgressRing from '../app/components/charts/ProgressRing.vue'
import MoneyInput from '../app/components/forms/MoneyInput.vue'
import StatCard from '../app/components/StatCard.vue'
import { plain } from './helpers'

describe('StatCard', () => {
  it('toont het bedrag met spaties als duizendtalscheiding', () => {
    const wrapper = mount(StatCard, { props: { label: 'Inkomen', value: 2563.23 } })

    // Het zichtbare bedrag telt nog op; schermlezers krijgen meteen het eindbedrag.
    const value = plain(wrapper.find('.value').attributes('aria-label') ?? '')

    expect(value).toContain('€ 2 563,23')
    expect(value).not.toContain('2.563')
  })
})

describe('DonutChart', () => {
  const segments = [
    { label: 'Wonen', value: 1200, color: '#cbb5f0' },
    { label: 'Eten', value: 300, color: '#9fdcbf' },
    { label: 'Leeg', value: 0, color: '#eee' },
  ]

  it('tekent een boog per segment met een waarde', () => {
    const wrapper = mount(DonutChart, { props: { segments } })

    expect(wrapper.findAll('circle.arc')).toHaveLength(2)
    expect(plain(wrapper.text())).toContain('€ 1 500,00')
  })

  it('toont details van het segment onder de muis', async () => {
    const wrapper = mount(DonutChart, { props: { segments } })

    await wrapper.findAll('circle.arc')[1]!.trigger('mouseenter')
    expect(plain(wrapper.text())).toContain('Eten')
    expect(plain(wrapper.text())).toContain('20 %')
  })
})

describe('CashflowBar', () => {
  it('verdeelt het inkomen over kosten, sparen en vrij', () => {
    const wrapper = mount(CashflowBar, { props: { income: 2000, expenses: 1000, savings: 500 } })

    expect(plain(wrapper.text())).toContain('€ 500,00')
    expect(wrapper.find('.overspent').exists()).toBe(false)
  })

  it('waarschuwt bij een tekort', () => {
    const wrapper = mount(CashflowBar, { props: { income: 1000, expenses: 1100, savings: 100 } })

    expect(plain(wrapper.find('.overspent').text())).toContain('€ 200,00')
  })
})

describe('ProgressRing', () => {
  it('begrenst de waarde tussen 0 en 100', () => {
    expect(plain(mount(ProgressRing, { props: { value: 140 } }).text())).toBe('100 %')
    expect(plain(mount(ProgressRing, { props: { value: -5 } }).text())).toBe('0 %')
  })
})

describe('MoneyInput', () => {
  it('leest Belgische notatie in', async () => {
    const wrapper = mount(MoneyInput, { props: { label: 'Bedrag', modelValue: null } })

    await wrapper.find('input').setValue('1 200,53')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([1200.53])
  })

  it('toont een fout bij een ongeldig bedrag', async () => {
    const wrapper = mount(MoneyInput, { props: { label: 'Bedrag', modelValue: null } })

    await wrapper.find('input').setValue('abc')
    expect(wrapper.find('.error').exists()).toBe(true)
  })

  it('toont een bestaande waarde netjes', () => {
    const wrapper = mount(MoneyInput, { props: { label: 'Bedrag', modelValue: 2563.23 } })

    expect(plain((wrapper.find('input').element as HTMLInputElement).value)).toBe('2 563,23')
  })
})
