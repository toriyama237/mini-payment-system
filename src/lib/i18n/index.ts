import { en, fr, type MessageKey } from "./messages.ts";

export type Lang = "en" | "fr";
export type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

export const languages: { code: Lang; name: string }[] = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
];

const tables: Record<Lang, Record<MessageKey, string>> = { en, fr };

export function createTranslator(lang: Lang): Translate {
  return (key, params = {}) =>
    tables[lang][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      name in params ? String(params[name]) : placeholder,
    );
}

export const dateLocale = (lang: Lang) => (lang === "fr" ? "fr-FR" : "en-GB");
export type { MessageKey };
