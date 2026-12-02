import { describe, expect, it } from "vitest";
import { explainPayment } from "@/lib/explain";
import { createTranslator } from "@/lib/i18n";
import type { Payment } from "@/lib/payments";

const t = createTranslator("en");

const base: Payment = {
  reference: "PAY-1",
  userId: 1,
  amount: 35_000,
  status: "SUCCEEDED",
  failureReason: null,
  createdAt: "2026-12-02T10:00:00.000Z",
};

describe("explainPayment", () => {
  it("says a paid payment is completed", () => {
    const explanation = explainPayment(base, t);

    expect(explanation.tone).toBe("good");
    expect(explanation.label).toBe("Paid");
  });

  it("explains a refusal for lack of money, and says nothing was debited", () => {
    const explanation = explainPayment({ ...base, status: "FAILED", failureReason: "INSUFFICIENT_FUNDS" }, t);

    expect(explanation.label).toBe("Refused");
    expect(explanation.headline).toBe("Not enough balance");
    expect(explanation.details.join(" ")).toContain("Nothing was debited");
  });

  it("explains a technical error and says retrying is safe", () => {
    const explanation = explainPayment({ ...base, status: "FAILED", failureReason: "PROCESSING_ERROR" }, t);

    expect(explanation.tone).toBe("warn");
    expect(explanation.details.join(" ")).toContain("safe");
  });

  it("speaks French when asked to", () => {
    const explanation = explainPayment({ ...base, status: "FAILED", failureReason: "INSUFFICIENT_FUNDS" }, createTranslator("fr"));

    expect(explanation.label).toBe("Refusé");
    expect(explanation.details.join(" ")).toContain("Rien n'a été débité");
  });
});
