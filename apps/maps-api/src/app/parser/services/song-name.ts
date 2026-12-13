/**
 * Makes the stored form of a song name or a band: no spaces at the ends, no accents and lower case.
 * Returns `null` for an empty value.
 */
export function prepareSongName(name?: string | null): string | null {
   if (!name || !name.trim()) {
      return null;
   }

   return name
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC')
      .toLocaleLowerCase();
}
