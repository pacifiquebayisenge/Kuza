/** Op welke pagina je nu kaarten aan het schikken bent (of null). */
export function useTileEditing() {
  return useState<string | null>('kuza-tile-edit', () => null)
}
