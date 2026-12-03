// Article prose from the CMS is plain text with two marks: [text](/path) for a link to a page on
// this site and **text** for bold. External addresses stay plain text; sources hold those.
export type Inline = { kind: "text" | "bold"; text: string } | { kind: "link"; text: string; href: string };

const MARK = /\[([^\]]+)\]\((\/[^)\s]*)\)|\*\*([^*]+)\*\*/g;

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(MARK)) {
    if (match.index > last) parts.push({ kind: "text", text: text.slice(last, match.index) });
    if (match[1] && match[2]) parts.push({ kind: "link", text: match[1], href: match[2] });
    else parts.push({ kind: "bold", text: match[3] ?? "" });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ kind: "text", text: text.slice(last) });
  return parts;
}

/** The text without marks, for summaries, search and reading time. */
export const plainText = (text: string) => parseInline(text).map((part) => part.text).join("");
