/** Tegels die je per pagina kunt verbergen in de instellingen. Labels zijn Nederlandse sleutels voor t(). */
export type TilePage = 'inkomsten' | 'uitgaven' | 'logboek' | 'sparen'

export interface TileDef { id: string, label: string }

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
