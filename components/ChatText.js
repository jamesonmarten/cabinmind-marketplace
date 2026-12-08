import { isLocalLink, linkify } from '../lib/chatLinks';

/**
 * Renders a chat reply with clickable links. `siteOrigin` is the site the chat
 * lives on: links to it use `localTarget` (e.g. `_top` to leave an iframe),
 * everything else opens in a new tab.
 */
export default function ChatText({ text, siteOrigin, localTarget = '_self', linkStyle, linkClassName }) {
  return linkify(String(text ?? '')).map((segment, i) => {
    if (segment.type === 'text') return segment.text;
    const local = isLocalLink(segment.href, siteOrigin);
    return (
      <a
        key={i}
        href={segment.href}
        target={local ? localTarget : '_blank'}
        rel={local ? undefined : 'noopener noreferrer'}
        style={linkStyle}
        className={linkClassName}
      >
        {segment.text}
      </a>
    );
  });
}
