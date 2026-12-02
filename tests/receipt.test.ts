import { describe, expect, it } from "vitest";
import { createTranslator } from "@/lib/i18n";
import type { Payment, User } from "@/lib/payments";
import { buildReceipt, receiptFileName } from "@/lib/receipt";

const user: User = { id: 7, name: "Awa Diallo", balance: 70_000, createdAt: "2026-12-02T10:00:00.000Z" };
const payment: Payment = {
  reference: "PAY-1234abcd",
  userId: 7,
  amount: 30_000,
  status: "SUCCEEDED",
  failureReason: null,
  createdAt: "2026-12-02T10:00:00.000Z",
};
const generatedAt = new Date("2026-12-02T12:30:00.000Z");
const raw = (lang: "en" | "fr") =>
  Buffer.from(buildReceipt({ user, payment, generatedAt, lang, t: createTranslator(lang) }).output("arraybuffer")).toString("latin1");

describe("PDF receipt", () => {
  it("is a real PDF with one page", () => {
    const file = raw("en");
    expect(file.startsWith("%PDF-")).toBe(true);
    expect((file.match(/\/Type\s*\/Page\b/g) ?? []).length).toBe(1);
  });

  it("shows the holder, the reference and the amount", () => {
    const file = raw("en");
    expect(file).toContain("Awa Diallo");
    expect(file).toContain("PAY-1234abcd");
    expect(file).toContain("30 000 FCFA");
    expect(file).not.toMatch(/[  ]/);
  });

  it("follows the language", () => {
    expect(raw("fr")).toContain("Re\xe7u de paiement");
  });

  it("is named after the reference", () => {
    expect(receiptFileName(payment)).toBe("receipt-PAY-1234abcd.pdf");
  });
});
