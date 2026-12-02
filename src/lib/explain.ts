import { formatFcfa } from "./format.ts";
import type { Payment } from "./payments.ts";

export type Explanation = {
  label: string;
  tone: "good" | "bad" | "warn";
  headline: string;
  details: string[];
};

// Says in plain words what happened to a payment, and what it means for the money.
export function explainPayment(payment: Payment): Explanation {
  const amount = formatFcfa(payment.amount);

  if (payment.status === "SUCCEEDED") {
    return {
      label: "Paid",
      tone: "good",
      headline: "Payment completed",
      details: [`${amount} left your account.`, "The movement is written in the ledger, so it can always be checked."],
    };
  }

  if (payment.failureReason === "INSUFFICIENT_FUNDS") {
    return {
      label: "Refused",
      tone: "bad",
      headline: "Not enough balance",
      details: [
        `Your balance was lower than the ${amount} asked for at that moment.`,
        "Nothing was debited.",
        "Pay up to your available balance, or add money first.",
      ],
    };
  }

  if (payment.status === "FAILED") {
    return {
      label: "Technical error",
      tone: "warn",
      headline: "Something went wrong on our side",
      details: ["The debit was cancelled, nothing left your account.", "Sending the payment again is safe."],
    };
  }

  return { label: "Pending", tone: "warn", headline: "Payment in progress", details: ["It will be completed in a moment."] };
}
