import { expect, test } from "bun:test";
import { llmsText } from "../scripts/split-content";

test("llms.txt har rubrik, sammanfattning och en rad per artikel", () => {
  const text = llmsText([{ slug: "vad-ar-rcs", title: "Vad är RCS?", description: "En standard för meddelanden." }]);
  expect(text.startsWith("# rcsdirekt.se\n\n> ")).toBe(true);
  expect(text).toContain("- [Vad är RCS?](https://rcsdirekt.se/blogg/vad-ar-rcs): En standard för meddelanden.");
  expect(text).toContain("## Artiklar");
});
