import { describe, expect, it } from "vitest";
import { createTranslator, type Lang } from "@/lib/i18n";
import type { Payment, User } from "@/lib/payments";
import { buildStatement, statementFileName } from "@/lib/statement";

const user: User = { id: 7, name: "Awa Diallo", balance: 70_000, createdAt: "2026-12-02T10:00:00.000Z" };

function payment(index: number, overrides: Partial<Payment> = {}): Payment {
  return {
    reference: `PAY-0000000${index}`,
    userId: 7,
    amount: 1_000 * (index + 1),
    status: "SUCCEEDED",
    failureReason: null,
    createdAt: "2026-12-02T10:00:00.000Z",
    ...overrides,
  };
}

const generatedAt = new Date("2026-12-02T12:30:00.000Z");
const text = (payments: Payment[], lang: Lang = "en") => {
  const doc = buildStatement({ user, payments, filterLabel: "All", generatedAt, lang, t: createTranslator(lang) });
  return { doc, raw: Buffer.from(doc.output("arraybuffer")).toString("latin1") };
};

describe("PDF statement", () => {
  it("produces a real PDF file", () => {
    const { raw } = text([payment(1)]);

    expect(raw.startsWith("%PDF-")).toBe(true);
  });

  it("shows the holder, the balance and every reference", () => {
    const { raw } = text([payment(1), payment(2, { status: "FAILED", failureReason: "INSUFFICIENT_FUNDS" })]);

    expect(raw).toContain("Awa Diallo");
    expect(raw).toContain("70 000 FCFA");
    expect(raw).toContain("PAY-00000001");
    expect(raw).toContain("PAY-00000002");
    expect(raw).toContain("Refused");
  });

  it("totals only the payments that went through", () => {
    const { raw } = text([payment(1), payment(2, { status: "FAILED", failureReason: "INSUFFICIENT_FUNDS" })]);

    expect(raw).toContain("1 paid, 1 not paid. Total paid: 2 000 FCFA");
  });

  it("never writes the narrow spaces the standard fonts cannot draw", () => {
    const { raw } = text([payment(1_000)]);

    expect(raw).not.toMatch(/ | /);
  });

  it("spills onto more pages when there are many payments", () => {
    const { doc } = text(Array.from({ length: 80 }, (_, index) => payment(index)));

    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
  });

  it("still works with no payment at all", () => {
    const { doc } = text([]);

    expect(doc.getNumberOfPages()).toBe(1);
  });

  it("names the file after the account and the day", () => {
    expect(statementFileName(user, generatedAt)).toBe("statement-account-7-2026-12-02.pdf");
  });

  it("can be written in French, accents included", () => {
    const { raw } = text([payment(1)], "fr");

    expect(raw).toContain("Titulaire du compte");
    expect(raw).toContain("Relev\xe9 de compte");
  });
});
