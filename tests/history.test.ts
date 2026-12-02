import { describe, expect, it } from "vitest";
import { needsConfirmation } from "@/lib/confirm";
import { filterPayments, paginate } from "@/lib/history";
import type { Payment } from "@/lib/payments";

const make = (index: number, status: Payment["status"] = "SUCCEEDED", amount = 1_000 * index): Payment => ({
  reference: `PAY-abc${index}`,
  userId: 1,
  amount,
  status,
  failureReason: status === "FAILED" ? "INSUFFICIENT_FUNDS" : null,
  createdAt: "2026-12-02T10:00:00.000Z",
});

const list = [make(1), make(2, "FAILED"), make(3), make(25)];

describe("history filters and search", () => {
  it("filters by status", () => {
    expect(filterPayments(list, "paid", "")).toHaveLength(3);
    expect(filterPayments(list, "unpaid", "")).toHaveLength(1);
  });

  it("finds a payment by part of its reference, ignoring case", () => {
    expect(filterPayments(list, "all", "ABC3").map((p) => p.reference)).toEqual(["PAY-abc3"]);
  });

  it("treats a number as an amount, even with spaces", () => {
    expect(filterPayments(list, "all", "25 000").map((p) => p.amount)).toEqual([25_000]);
    expect(filterPayments(list, "all", "3000")).toHaveLength(1);
  });

  it("combines the filter and the search", () => {
    expect(filterPayments(list, "unpaid", "2000")).toHaveLength(1);
    expect(filterPayments(list, "paid", "2000")).toHaveLength(0);
  });
});

describe("pagination", () => {
  const items = Array.from({ length: 23 }, (_, index) => index);

  it("cuts the list into pages", () => {
    expect(paginate(items, 1, 10)).toMatchObject({ page: 1, pages: 3, items: items.slice(0, 10) });
    expect(paginate(items, 3, 10).items).toEqual([20, 21, 22]);
  });

  it("keeps the page inside the range", () => {
    expect(paginate(items, 9, 10).page).toBe(3);
    expect(paginate(items, 0, 10).page).toBe(1);
  });

  it("always has one page, even when empty", () => {
    expect(paginate([], 4)).toEqual({ items: [], page: 1, pages: 1 });
  });
});

describe("confirmation of big payments", () => {
  it("asks for a large amount", () => {
    expect(needsConfirmation(50_000, 1_000_000)).toBe(true);
  });

  it("asks when most of the balance goes", () => {
    expect(needsConfirmation(60_000, 100_000)).toBe(true);
    expect(needsConfirmation(5_000, 8_000)).toBe(true);
  });

  it("does not ask for a small everyday payment", () => {
    expect(needsConfirmation(5_000, 100_000)).toBe(false);
    expect(needsConfirmation(500, 600)).toBe(false);
  });

  it("does not ask when the payment will be refused anyway", () => {
    expect(needsConfirmation(500_000, 100_000)).toBe(false);
  });
});
