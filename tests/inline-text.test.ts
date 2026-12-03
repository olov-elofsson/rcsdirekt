import { expect, test } from "bun:test";
import { parseInline, plainText } from "../src/lib/inline-text";

test("interna länkar och fetstil tolkas, externa adresser lämnas som text", () => {
  expect(parseInline("Läs [reglerna](/regler) och **Mobilnummer** först.")).toEqual([
    { kind: "text", text: "Läs " },
    { kind: "link", text: "reglerna", href: "/regler" },
    { kind: "text", text: " och " },
    { kind: "bold", text: "Mobilnummer" },
    { kind: "text", text: " först." },
  ]);
  expect(parseInline("[ut](https://example.com)")).toEqual([{ kind: "text", text: "[ut](https://example.com)" }]);
  expect(plainText("Se [priser](/priser).")).toBe("Se priser.");
});
