import { t } from './i18n'

/** Tegels die je per pagina kunt verbergen in de instellingen. Labels zijn Nederlandse sleutels voor t(). */
export type TilePage = 'inkomsten' | 'uitgaven' | 'logboek' | 'sparen'

export interface TileDef { id: string, label: string }

/** Een kaart op een pagina die je zelf schikt. */
export interface BoardTile {
  id: string
  label: string

  /** Kan de kaart hier nu verschijnen (los van verbergen)? Bv. enkel in de lopende maand. */
  available?: boolean
}

export const pageTiles: Record<TilePage, TileDef[]> = {
  inkomsten: [
    { id: 'verdeling', label: 'Verdeling' },
    { id: 'jaar', label: 'Inkomen per maand' },
    { id: 'veranderingen', label: 'Tegenover vorige maand' },
    { id: 'tot-nu', label: 'Dit jaar tot nu' },
    { id: 'loondag', label: 'Aftellen tot volgende maand' },
    { id: 'plant', label: 'Je plantje drinkt mee' },
    { id: 'vorig-jaar', label: 'Tegenover vorig jaar' },
    { id: 'later', label: 'Later ingepland' },
    { id: 'weer', label: 'Het weer van je maand' },
  ],
  uitgaven: [
    { id: 'categorie', label: 'Per categorie' },
    { id: 'wensen', label: 'Noodzakelijk of optioneel?' },
    { id: 'kredieten', label: 'Lopende kredieten' },
    { id: 'later', label: 'Later ingepland' },
  ],
  logboek: [
    { id: 'terugkerend', label: 'Komt elke maand terug' },
    { id: 'vaste-kosten', label: 'Vaste kosten' },
    { id: 'tempo', label: 'Deze week nog vrij' },
    { id: 'budgetten', label: 'Budget per categorie' },
  ],
  sparen: [
    { id: 'groei', label: 'Groei van je spaarpot' },
    { id: 'simulator', label: 'Wat als ik meer spaar?' },
    { id: 'opnames', label: 'Waar ging je spaargeld naartoe?' },
  ],
}

/** Jouw volgorde, aangevuld met kaarten die er later bij kwamen (achteraan). */
export function orderTiles(defaults: string[], saved: string[] | undefined): string[] {
  const known = (saved ?? []).filter(id => defaults.includes(id))

  return [...known, ...defaults.filter(id => !known.includes(id))]
}

/** Zet een kaart op een andere plek in de volgorde. */
export function moveTile(order: string[], id: string, toIndex: number): string[] {
  const rest = order.filter(other => other !== id)
  const index = Math.max(0, Math.min(rest.length, toIndex))

  return [...rest.slice(0, index), id, ...rest.slice(index)]
}

/** Tot zoveel kaarten zoeken we de best passende verdeling; daarboven de snelle manier. */
const EXACT_LIMIT = 12

/** Verschillen kleiner dan dit (px) tellen niet: dan wint de verdeling die het best jouw volgorde volgt. */
const SLACK = 24

/**
 * Verdeelt kaarten over kolommen zonder witte gaten (metselwerk). Binnen elke kolom blijft jouw
 * volgorde staan. We zoeken de verdeling waarbij de kolommen zo gelijk mogelijk eindigen, en bij
 * (bijna) gelijke stand die waarbij vroege kaarten zo hoog mogelijk staan. Bij veel kaarten gaat
 * elke kaart gewoon naar de kolom die op dat moment het kortst is.
 */
export function tileColumns(ids: string[], heights: Record<string, number>, columns: number, fallback = 300, gap = 16): string[][] {
  const count = Math.max(1, columns)
  const size = (id: string) => heights[id] ?? fallback

  // Een lege kaart (hoogte 0) staat niet op het scherm en neemt dus ook geen tussenruimte in.
  const step = (id: string, filled: number) => (size(id) === 0 ? 0 : size(id) + (filled > 0 ? gap : 0))

  if (count === 1 || ids.length > EXACT_LIMIT) return greedyColumns(ids, count, step)

  const greedy = greedyColumns(ids, count, step)

  /** Laagste "langste kolom" tot nu toe, en de gekozen verdeling met haar volgorde-kost. */
  let lowest = Math.max(...columnHeights(greedy, step))
  let bestOrder = orderCost(greedy, ids, step)
  let best = greedy

  const cols = Array.from({ length: count }, () => [] as string[])
  const filled = cols.map(() => 0)

  // Alle verdelingen aflopen, met snoeien: een tak die al hoger komt dan de beste, stopt.
  const place = (index: number) => {
    const tallest = Math.max(...filled)

    if (tallest > lowest + SLACK) return

    if (index === ids.length) {
      const order = orderCost(cols, ids, step)
      const clearlyLower = tallest < lowest - SLACK

      if (clearlyLower || order < bestOrder) {
        lowest = Math.min(lowest, tallest)
        bestOrder = order
        best = cols.map(column => [...column])
      }

      return
    }

    const id = ids[index]!
    let triedEmpty = false

    for (let c = 0; c < count; c++) {
      // Twee lege kolommen zijn inwisselbaar: één ervan proberen volstaat.
      if (filled[c] === 0) {
        if (triedEmpty) continue
        triedEmpty = true
      }

      const before = filled[c]!

      cols[c]!.push(id)
      filled[c] = before + step(id, before)
      place(index + 1)
      cols[c]!.pop()
      filled[c] = before
    }
  }

  place(0)

  return best
}

function greedyColumns(ids: string[], count: number, step: (id: string, filled: number) => number): string[][] {
  const cols = Array.from({ length: count }, () => [] as string[])
  const filled = cols.map(() => 0)

  for (const id of ids) {
    const shortest = filled.indexOf(Math.min(...filled))

    cols[shortest]!.push(id)
    filled[shortest]! += step(id, filled[shortest]!)
  }

  return cols
}

function columnHeights(cols: string[][], step: (id: string, filled: number) => number): number[] {
  return cols.map(column => column.reduce((sum, id) => sum + step(id, sum), 0))
}

/** Hoe ver vroege kaarten naar beneden zakken: lager is beter (jouw eerste kaarten bovenaan). */
function orderCost(cols: string[][], ids: string[], step: (id: string, filled: number) => number): number {
  let cost = 0

  for (const column of cols) {
    let top = 0

    for (const id of column) {
      cost += top * (ids.length - ids.indexOf(id))
      top += step(id, top)
    }
  }

  return cost
}

/** De kaarten van een pagina voor TileBoard, met per kaart wat afwijkt (bv. enkel in de lopende maand). */
export function boardTiles(page: TilePage, extra: Record<string, Partial<BoardTile>> = {}): BoardTile[] {
  return pageTiles[page].map(tile => ({ id: tile.id, label: t(tile.label), ...extra[tile.id] }))
}
