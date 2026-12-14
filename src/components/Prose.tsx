import { parseInline } from "@/lib/inline-text";

/** CMS text with its links to the site's own pages and bold words. */
export function Prose({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, index) =>
        part.kind === "link" ? (
          <a key={index} href={part.href} className="font-semibold text-foreground underline underline-offset-4 hover:text-logo-blue">{part.text}</a>
        ) : part.kind === "bold" ? (
          <strong key={index} className="font-semibold text-foreground">{part.text}</strong>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
