import { describe, expect, it } from "vitest";
import { createTranslator } from "@/lib/i18n";
import { en, fr } from "@/lib/i18n/messages";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe("translations", () => {
  it("French has every English key and nothing more", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });

  it("French keeps the same placeholders as English", () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(fr[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it("fills in the placeholders", () => {
    expect(createTranslator("en")("balance.hello", { name: "Awa" })).toBe("Hello Awa");
    expect(createTranslator("fr")("balance.hello", { name: "Awa" })).toBe("Bonjour Awa");
  });

  it("leaves an unknown placeholder visible rather than hiding the problem", () => {
    expect(createTranslator("en")("balance.hello")).toBe("Hello {name}");
  });

  it("uses no long dashes, in either language", () => {
    for (const text of [...Object.values(en), ...Object.values(fr)]) expect(text).not.toMatch(/[–—]/);
  });
});
