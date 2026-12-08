/**
 * Splits chat replies into plain text and safe links so the chat UIs can
 * render clickable links without injecting HTML. Handles markdown links,
 * bare http(s) URLs and email addresses; any other scheme stays plain text.
 */

export type ChatSegment =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string; href: string };

const PATTERN =
  /\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:|tel:)[^\s)]+)\)|(https?:\/\/[^\s<>"'()]*[^\s<>"'().,;:!?])|([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;

export function linkify(text: string): ChatSegment[] {
  const segments: ChatSegment[] = [];
  let last = 0;

  for (const match of text.matchAll(PATTERN)) {
    const [whole, label, markdownHref, bareUrl, email] = match;
    const start = match.index ?? 0;
    if (start > last) segments.push({ type: 'text', text: text.slice(last, start) });

    if (markdownHref) segments.push({ type: 'link', text: label, href: markdownHref });
    else if (bareUrl) segments.push({ type: 'link', text: bareUrl, href: bareUrl });
    else segments.push({ type: 'link', text: email, href: `mailto:${email}` });

    last = start + whole.length;
  }

  if (last < text.length) segments.push({ type: 'text', text: text.slice(last) });
  return segments;
}

/** True when the link should stay in the current site rather than open a new tab. */
export function isLocalLink(href: string, siteOrigin: string | null | undefined): boolean {
  if (href.startsWith('mailto:') || href.startsWith('tel:')) return true;
  if (!siteOrigin) return false;
  try {
    return new URL(href).origin === new URL(siteOrigin).origin;
  } catch {
    return false;
  }
}
