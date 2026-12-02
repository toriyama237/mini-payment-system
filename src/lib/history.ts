import type { Payment } from "./payments.ts";

export type Filter = "all" | "paid" | "unpaid";

export const PAGE_SIZE = 10;

// A search made only of digits looks at amounts. Anything else looks at references.
export function filterPayments(payments: Payment[], filter: Filter, query: string): Payment[] {
  const text = query.trim().toLowerCase();
  const digits = text.replace(/\D/g, "");
  const byAmount = /^[\d\s  ]+$/.test(text);

  return payments.filter((payment) => {
    if (filter === "paid" && payment.status !== "SUCCEEDED") return false;
    if (filter === "unpaid" && payment.status === "SUCCEEDED") return false;
    if (!text) return true;
    return byAmount ? String(payment.amount).includes(digits) : payment.reference.toLowerCase().includes(text);
  });
}

// Returns one page and the page number actually used, so a stale page never shows nothing.
export function paginate<T>(items: T[], page: number, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  return { items: items.slice((current - 1) * size, current * size), page: current, pages };
}
