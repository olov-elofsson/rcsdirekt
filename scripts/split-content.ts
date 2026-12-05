// Splits src/content/content.json into one file per part (src/content/parts/<part>.json), so each
// page only loads the parts it shows: the 150+ articles stay on the blog pages instead of being
// sent with every page. Runs after fetch-content.ts, and on its own with `bun scripts/split-content.ts`.
// The parts are generated: change content in the CMS, never in these files.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const source = new URL("../src/content/content.json", import.meta.url);
const folder = new URL("../src/content/parts/", import.meta.url);

export async function splitContent() {
  const content = JSON.parse(readFileSync(source, "utf8")) as Record<string, unknown>;
  mkdirSync(folder, { recursive: true });
  const parts = Object.keys(content).filter((key) => key !== "version");
  for (const part of parts) writeFileSync(new URL(`${part}.json`, folder), JSON.stringify(content[part] ?? null) + "\n");
  // Parts that older content does not have yet, so every import resolves.
  for (const part of ["webinarer", "juridiskt"]) if (!parts.includes(part)) writeFileSync(new URL(`${part}.json`, folder), "null\n");
  // The article module reads these through src/content/index.ts, so they must exist before it loads.
  writeFileSync(new URL("sources.json", folder), JSON.stringify((content.kunskap as { sources?: unknown[] } | undefined)?.sources ?? []) + "\n");
  if (!existsSync(new URL("article-list.json", folder))) writeFileSync(new URL("article-list.json", folder), "[]\n");
  // A light list of every article for the start page and the blog list: what a card shows, and the
  // reading time worked out here from the full article, so those pages never load the full texts.
  const { articles, readingMinutes } = await import("../src/data/blog-articles");
  const list = articles.map((article) => ({
    slug: article.slug,
    title: article.title,
    description: article.description,
    category: article.category,
    keywords: article.keywords,
    published: article.published,
    minutes: readingMinutes(article),
  }));
  writeFileSync(new URL("article-list.json", folder), JSON.stringify(list) + "\n");
  // llms.txt for AI search tools: what the site is and every visible article, rebuilt with the content.
  writeFileSync(new URL("../public/llms.txt", import.meta.url), llmsText(list));
  // The sitemap follows the same list, so new articles reach Google without a hand edit.
  writeFileSync(new URL("../public/sitemap.xml", import.meta.url), sitemapXml(list));

  return [...parts, "article-list", "sources"];
}

/** The site and its articles as llms.txt (llmstxt.org): a title, a summary and lists of links. */
export function llmsText(list: { slug: string; title: string; description: string }[]) {
  const site = "https://rcsdirekt.se";
  const line = (title: string, path: string, description: string) => `- [${title}](${site}${path}): ${description}`;
  return [
    "# rcsdirekt.se",
    "",
    "> rcsdirekt.se skickar RCS för svenska företag, från webben eller via API, med bilder, knappar och verifierad avsändare. Priset är per meddelande, utan månadsavgift. Sajten är på svenska.",
    "",
    "## Sidor",
    "",
    line("Priser", "/priser", "Listpris per meddelande för RCS Basic, Single och Conversation, per svensk operatör."),
    line("För utvecklare", "/utvecklare", "API och webhooks för att skicka RCS och ta emot status och svar."),
    line("Vanliga frågor", "/vanliga-fragor", "Korta svar om RCS för företag, med länkar till artiklarna."),
    line("Regler för RCS-utskick", "/regler", "Samtycke, marknadsföringslagen och GDPR för den som skickar RCS."),
    line("Om oss", "/om-oss", "Företaget bakom rcsdirekt.se."),
    "",
    "## Artiklar",
    "",
    ...list.map((article) => line(article.title, `/blogg/${article.slug}`, article.description)),
    "",
  ].join("\n");
}

// Public pages besides the articles; /uppstart is noindex and stays out.
const PAGES = ["/", "/priser", "/video-generator", "/skapa-konto", "/om-oss", "/kontakt", "/utvecklare", "/integritetspolicy", "/villkor", "/blogg", "/regler", "/vanliga-fragor"];

/** sitemap.xml with the public pages and every visible article, with its publication date. */
export function sitemapXml(list: { slug: string; published?: string }[]) {
  const url = (path: string, lastmod?: string) => `  <url><loc>https://rcsdirekt.se${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...PAGES.map((path) => url(path)),
    ...list.map((article) => url(`/blogg/${article.slug}`, article.published)),
    "</urlset>",
    "",
  ].join("\n");
}

if (import.meta.main) console.log(`[content] Split into ${(await splitContent()).join(", ")}.`);
