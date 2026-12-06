/** Laat de vraag om meldingen aan te zetten meteen verschijnen (tijdelijke testknop in de instellingen). */
export function useNotifyPrompt() {
  return useState<boolean>('kuza-notify-prompt-force', () => false)
}
