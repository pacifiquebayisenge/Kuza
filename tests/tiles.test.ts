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
