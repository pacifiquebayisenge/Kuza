/** Bedragen gebruiken een vaste spatie; voor leesbare tests maken we er een gewone spatie van. */
export function plain(text: string): string {
  return text.replace(/ /g, ' ')
}
