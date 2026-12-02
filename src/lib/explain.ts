import { formatFcfa } from "./format.ts";
import type { Translate } from "./i18n/index.ts";
import type { Payment } from "./payments.ts";

export type Explanation = {
  label: string;
  tone: "good" | "bad" | "warn";
  headline: string;
  details: string[];
};

// Says in plain words what happened to a payment, and what it means for the money.
export function explainPayment(payment: Payment, t: Translate): Explanation {
  const amount = formatFcfa(payment.amount);

  if (payment.status === "SUCCEEDED") {
    return {
      label: t("explain.paid.label"),
      tone: "good",
      headline: t("explain.paid.headline"),
      details: [t("explain.paid.left", { amount }), t("explain.paid.ledger")],
    };
  }

  if (payment.failureReason === "INSUFFICIENT_FUNDS") {
    return {
      label: t("explain.refused.label"),
      tone: "bad",
      headline: t("explain.refused.headline"),
      details: [t("explain.refused.low", { amount }), t("explain.refused.nothing"), t("explain.refused.advice")],
    };
  }

  if (payment.status === "FAILED") {
    return {
      label: t("explain.error.label"),
      tone: "warn",
      headline: t("explain.error.headline"),
      details: [t("explain.error.cancelled"), t("explain.error.retry")],
    };
  }

  return {
    label: t("explain.pending.label"),
    tone: "warn",
    headline: t("explain.pending.headline"),
    details: [t("explain.pending.soon")],
  };
}
