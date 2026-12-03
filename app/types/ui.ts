/** Een keuze in AppSelect. */
export interface SelectOption<V> {
  value: V
  label: string

  /** Optioneel kleurbolletje, bv. de kleur van een categorie. */
  color?: string
}

/** Wat je aan askConfirm meegeeft. */
export interface ConfirmRequest {
  title: string
  message?: string

  /** Tekst op de bevestigknop, bv. "Verwijderen". */
  confirm?: string
  cancel?: string

  /** "danger" kleurt de knop roze en toont een prullenbak. */
  tone?: 'danger' | 'default'
}
