const LINK_EXP = /(https?:\/\/([a-z.]*)[a-zA-Z0-9./?\-=_]*)/g;

/**
 * Replaces each http and https URL in the text with a link that shows the URL host.
 */
export function linkDescription(description: string): string {
   return description.replace(
      LINK_EXP,
      (link, _, name) => `<a href="${link}" target="_blank">${name}</a>`
   );
}
