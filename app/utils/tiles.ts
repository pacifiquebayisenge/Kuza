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

/**
 * Verdeelt kaarten over kolommen zonder witte gaten (metselwerk): elke kaart gaat, in jouw
 * volgorde, naar de kolom die op dat moment het kortst is. Elke kolom stapelt los, dus er
 * ontstaat nooit een lege plek tussen twee kaarten.
 */
export function tileColumns(ids: string[], heights: Record<string, number>, columns: number, fallback = 300): string[][] {
  const cols = Array.from({ length: Math.max(1, columns) }, () => [] as string[])
  const filled = cols.map(() => 0)

  for (const id of ids) {
    const shortest = filled.indexOf(Math.min(...filled))

    cols[shortest]!.push(id)
    filled[shortest]! += heights[id] ?? fallback
  }

  return cols
}

/** De kaarten van een pagina voor TileBoard, met per kaart wat afwijkt (bv. enkel in de lopende maand). */
export function boardTiles(page: TilePage, extra: Record<string, Partial<BoardTile>> = {}): BoardTile[] {
  return pageTiles[page].map(tile => ({ id: tile.id, label: t(tile.label), ...extra[tile.id] }))
}
