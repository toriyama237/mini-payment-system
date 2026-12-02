const amounts = new Intl.NumberFormat("fr-FR");
const dates = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export const formatNumber = (value: number) => amounts.format(value);

export const formatFcfa = (amount: number) => `${amounts.format(amount)} FCFA`;

const longDates = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "medium" });

export const formatDateLong = (iso: string) => longDates.format(new Date(iso));

export const formatDate = (iso: string) => dates.format(new Date(iso));

// Accepts "30000" and "30 000". Returns null for anything that is not a whole number.
export function parseWholeNumber(text: string): number | null {
  const digits = text.replace(/[\s  ]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return Number.isSafeInteger(value) ? value : null;
}
