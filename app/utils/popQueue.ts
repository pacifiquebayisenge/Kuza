/**
 * Alles wat vanzelf opduikt (verhalen, felicitaties, vragen) gaat door één wachtrij:
 * er staat er altijd maar één tegelijk op het scherm, in een vaste volgorde.
 */
export type PopKind = 'versie' | 'verhaal' | 'overschot' | 'level' | 'badge' | 'nieuw' | 'meldingen' | 'installeren' | 'offline'

/** Voorrang: wat eerst in de lijst staat, komt eerst. */
export const POP_ORDER: PopKind[] = ['versie', 'verhaal', 'overschot', 'level', 'badge', 'nieuw', 'meldingen', 'installeren', 'offline']

/** Zoveel dingen per keer dat je de app opent; de rest wacht op de volgende keer. */
export const POP_MAX_PER_SESSION = 3

/** Pauze tussen twee dingen, zodat ze niet op elkaar plakken. */
export const POP_GAP_MS = 700

/** Feestmomenten: na zo'n moment komt er geen vraag (installeren, meldingen) meer in dezelfde sessie. */
const FEEST: PopKind[] = ['verhaal', 'level', 'badge']
const VRAGEN: PopKind[] = ['meldingen', 'installeren']

/** Een nieuwe versie en de vraag over je overschot mogen altijd door, ook na de limiet. */
const ALTIJD: PopKind[] = ['versie', 'overschot']

export interface PopContext {

  /** Wat er deze sessie al getoond werd, in volgorde. */
  shown: PopKind[]

  /** Staat er een venster open (formulier, bevestiging)? Dan wacht alles. */
  dialogOpen: boolean

  /**
   * Zijn we nog in de eerste halve minuut na het openen? De limiet per sessie geldt voor wat
   * opduikt bij het openen. Een felicitatie die je daarna verdient (je spaarpot raakt vol),
   * komt altijd meteen, want die hoort bij wat je net deed.
   */
  opening: boolean
}

/** Hoelang na het openen we nog "aan het openen" zijn. */
export const POP_OPENING_MS = 30_000

/** Felicitaties voor iets wat je net deed. */
const REACTIE: PopKind[] = ['level', 'badge']

/** Wat er nu mag verschijnen, of niets. */
export function nextPop(wanting: Iterable<PopKind>, context: PopContext): PopKind | null {
  if (context.dialogOpen) return null
  const wanted = new Set(wanting)
  const hadFeest = context.shown.some(kind => FEEST.includes(kind))

  for (const kind of POP_ORDER) {
    if (!wanted.has(kind)) continue
    if (ALTIJD.includes(kind)) return kind
    if (!context.opening && REACTIE.includes(kind)) return kind
    if (context.shown.length >= POP_MAX_PER_SESSION) continue
    if (VRAGEN.includes(kind) && hadFeest) continue

    return kind
  }

  return null
}
