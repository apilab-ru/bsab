import DOMPurify from 'dompurify';

const LINK_EXP = /(https?:\/\/([a-z.]*)[a-zA-Z0-9./?\-=_]*)/g;

// Map descriptions come from BeatSaver users. Keep only text formatting, links and images.
const SANITIZE_CONFIG = {
   ALLOWED_TAGS: [
      'a',
      'img',
      'br',
      'p',
      'b',
      'strong',
      'i',
      'em',
      'u',
      'ul',
      'ol',
      'li',
   ],
   ALLOWED_ATTR: ['href', 'src', 'alt', 'title'],
   ALLOWED_URI_REGEXP: /^https?:\/\//i,
};

/**
 * Makes a link that opens in a new tab without access to this page.
 */
function createLink(href: string, text: string): HTMLAnchorElement {
   const link = document.createElement('a');

   link.href = href;
   link.textContent = text;
   setExternalLinkAttributes(link);

   return link;
}

/**
 * Opens the link in a new tab and removes its access to this page.
 */
function setExternalLinkAttributes(link: HTMLAnchorElement): void {
   link.target = '_blank';
   link.rel = 'noopener noreferrer';
}

/**
 * Replaces each http and https URL in the text node with a link that shows the URL host.
 */
function linkifyTextNode(node: Text): void {
   const text = node.data;
   const parts: Node[] = [];
   let lastIndex = 0;

   for (const match of text.matchAll(LINK_EXP)) {
      const index = match.index ?? 0;

      parts.push(document.createTextNode(text.slice(lastIndex, index)));
      parts.push(createLink(match[1], match[2]));
      lastIndex = index + match[0].length;
   }

   if (parts.length === 0) return;

   parts.push(document.createTextNode(text.slice(lastIndex)));
   node.replaceWith(...parts);
}

/**
 * Sanitizes a map description and turns its plain URLs into links.
 * Removes scripts, styles, event attributes and URLs that are not http or https.
 */
export function prepareDescription(description: string): string {
   const fragment = DOMPurify.sanitize(description, {
      ...SANITIZE_CONFIG,
      RETURN_DOM_FRAGMENT: true,
   });
   const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
   const textNodes: Text[] = [];

   while (walker.nextNode()) {
      const node = walker.currentNode as Text;

      if (!node.parentElement?.closest('a')) textNodes.push(node);
   }

   textNodes.forEach(linkifyTextNode);
   fragment.querySelectorAll('a').forEach(setExternalLinkAttributes);

   const container = document.createElement('div');

   container.append(fragment);

   return container.innerHTML;
}
