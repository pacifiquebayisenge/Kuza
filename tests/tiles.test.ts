import { describe, expect, it } from 'vitest'
import { moveTile, orderTiles, tileRows } from '../app/utils/tiles'

describe('kaarten schikken', () => {
  it('volgt jouw volgorde en zet nieuwe kaarten achteraan', () => {
    expect(orderTiles(['a', 'b', 'c', 'd'], ['c', 'a', 'weg'])).toEqual(['c', 'a', 'b', 'd'])
    expect(orderTiles(['a', 'b'], undefined)).toEqual(['a', 'b'])
  })

  it('verplaatst een kaart', () => {
    expect(moveTile(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a'])
    expect(moveTile(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b'])
  })

  it('verdeelt over kolommen, brede kaarten krijgen een eigen rij', () => {
    expect(tileRows(['a', 'b', 'c', 'w', 'd'], new Set(['w']), 2)).toEqual([
      { columns: [['a', 'c'], ['b']] },
      { wide: 'w' },
      { columns: [['d'], []] },
    ])

    expect(tileRows(['a', 'w', 'b'], new Set(['w']), 1)).toEqual([{ columns: [['a', 'w', 'b']] }])
  })
})
