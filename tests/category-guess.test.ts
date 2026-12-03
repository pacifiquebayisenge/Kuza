import { describe, expect, it } from 'vitest'
import { guessCategory } from '../app/utils/categories'

describe('categorie raden uit de naam', () => {
  it.each([
    ['Huur', 'wonen'],
    ['Loyer', 'wonen'],
    ['Woonkrediet', 'wonen'],
    ['Gas en elektriciteit', 'nutsvoorzieningen'],
    ['Internet & telefoon', 'nutsvoorzieningen'],
    ['Netflix', 'abonnementen'],
    ['Gym', 'gezondheid'],
    ['Autoverzekering', 'verzekeringen'],
    ['Tankbeurt', 'vervoer'],
    ['Électricité', 'nutsvoorzieningen'],
  ])('%s → %s', (name, category) => {
    expect(guessCategory(name)).toBe(category)
  })

  it('raadt niets als het niet duidelijk is', () => {
    expect(guessCategory('Cadeau mama')).toBeNull()
    expect(guessCategory('')).toBeNull()
    expect(guessCategory('Bureau')).toBeNull()
  })
})
