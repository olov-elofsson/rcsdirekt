import { expect, test } from "bun:test";
import { llmsText } from "../scripts/split-content";

test("llms.txt har rubrik, sammanfattning och en rad per artikel", () => {
  const text = llmsText([{ slug: "vad-ar-rcs", title: "Vad är RCS?", description: "En standard för meddelanden." }]);
  expect(text.startsWith("# rcsdirekt.se\n\n> ")).toBe(true);
  expect(text).toContain("- [Vad är RCS?](https://rcsdirekt.se/blogg/vad-ar-rcs): En standard för meddelanden.");
  expect(text).toContain("## Artiklar");
});

test("sajtkartan har sidorna och en rad per artikel med datum", async () => {
  const { sitemapXml } = await import("../scripts/split-content");
  const xml = sitemapXml([{ slug: "vad-ar-rcs", published: "2026-12-05" }]);
  expect(xml).toContain("<loc>https://rcsdirekt.se/priser</loc>");
  expect(xml).toContain("<loc>https://rcsdirekt.se/blogg/vad-ar-rcs</loc><lastmod>2026-12-05</lastmod>");
  expect(xml).not.toContain("/uppstart");
});
