import { describe, expect, it } from 'vitest'
import { moveTile, orderTiles, tileColumns } from '../app/utils/tiles'

describe('kaarten schikken', () => {
  it('volgt jouw volgorde en zet nieuwe kaarten achteraan', () => {
    expect(orderTiles(['a', 'b', 'c', 'd'], ['c', 'a', 'weg'])).toEqual(['c', 'a', 'b', 'd'])
    expect(orderTiles(['a', 'b'], undefined)).toEqual(['a', 'b'])
  })

  it('verplaatst een kaart', () => {
    expect(moveTile(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a'])
    expect(moveTile(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b'])
  })

  it('zet elke kaart in de kortste kolom: geen lege plekken', () => {
    expect(tileColumns(['a', 'b', 'c', 'd'], { a: 500, b: 100, c: 100, d: 100 }, 2)).toEqual([['a'], ['b', 'c', 'd']])
    expect(tileColumns(['a', 'b', 'c'], {}, 1)).toEqual([['a', 'b', 'c']])
  })
})

describe('kolommen gelijk laten eindigen', () => {
  it('kiest een verdeling waarbij de kolommen zo gelijk mogelijk eindigen', () => {
    const heights = { a: 200, b: 300, c: 250, d: 600, e: 450, f: 200, g: 450 }
    const cols = tileColumns(Object.keys(heights), heights, 3, 300, 0)
    const ends = cols.map(column => column.reduce((sum, id) => sum + heights[id as keyof typeof heights], 0))

    expect(Math.max(...ends) - Math.min(...ends)).toBeLessThanOrEqual(150)
    expect(cols.flat().sort()).toEqual(Object.keys(heights).sort())
  })

  it('houdt jouw volgorde binnen elke kolom', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f']
    const cols = tileColumns(ids, { a: 100, b: 400, c: 120, d: 300, e: 90, f: 200 }, 2)

    for (const column of cols) expect(column).toEqual([...column].sort((x, y) => ids.indexOf(x) - ids.indexOf(y)))
  })

  it('telt geen tussenruimte voor een lege kaart', () => {
    expect(tileColumns(['leeg', 'a', 'b'], { leeg: 0, a: 100, b: 100 }, 2)).toEqual([['leeg', 'a'], ['b']])
  })
})
