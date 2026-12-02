import { dateLocale, type Lang } from "./i18n/index.ts";

const amounts = new Intl.NumberFormat("fr-FR");

export const formatNumber = (value: number) => amounts.format(value);

export const formatFcfa = (amount: number) => `${amounts.format(amount)} FCFA`;

const shortDates = new Map<Lang, Intl.DateTimeFormat>();
const longDates = new Map<Lang, Intl.DateTimeFormat>();

function formatterFor(cache: Map<Lang, Intl.DateTimeFormat>, lang: Lang, options: Intl.DateTimeFormatOptions) {
  let formatter = cache.get(lang);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(dateLocale(lang), options);
    cache.set(lang, formatter);
  }
  return formatter;
}

export const formatDate = (iso: string, lang: Lang = "en") =>
  formatterFor(shortDates, lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

export const formatDateLong = (iso: string, lang: Lang = "en") =>
  formatterFor(longDates, lang, { dateStyle: "full", timeStyle: "medium" }).format(new Date(iso));

// Accepts "30000" and "30 000". Returns null for anything that is not a whole number.
export function parseWholeNumber(text: string): number | null {
  const digits = text.replace(/[\s  ]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return Number.isSafeInteger(value) ? value : null;
}
