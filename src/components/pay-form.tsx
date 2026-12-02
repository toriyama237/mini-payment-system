"use client";

import { useRef, useState, type FormEvent } from "react";
import { api, ApiError, newIdempotencyKey } from "@/lib/api-client";
import { formatFcfa, parseWholeNumber } from "@/lib/format";
import type { Payment } from "@/lib/payments";

type Message = { kind: "success" | "error"; text: string };

function describe(payment: Payment, balance: number): Message {
  if (payment.status === "SUCCEEDED") {
    return { kind: "success", text: `${formatFcfa(payment.amount)} paid. Reference ${payment.reference}` };
  }
  if (payment.failureReason === "INSUFFICIENT_FUNDS") {
    return { kind: "error", text: `Not enough balance. You tried ${formatFcfa(payment.amount)} and have ${formatFcfa(balance)}.` };
  }
  return { kind: "error", text: "The payment failed and nothing was debited. You can try again." };
}

export function PayForm({ userId, balance, onDone }: { userId: number; balance: number; onDone: () => void }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  // Kept after a network error, so pressing Pay again can never debit twice.
  const attempt = useRef<{ key: string; amount: number } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = parseWholeNumber(amount);
    if (!value) return setMessage({ kind: "error", text: "Enter a whole amount greater than zero." });

    const key = attempt.current?.amount === value ? attempt.current.key : newIdempotencyKey();
    attempt.current = { key, amount: value };
    setBusy(true);
    try {
      const payment = await api.pay(userId, value, key);
      attempt.current = null;
      setMessage(describe(payment, balance));
      if (payment.status === "SUCCEEDED") setAmount("");
      onDone();
    } catch (problem) {
      if (problem instanceof ApiError) {
        attempt.current = null;
        setMessage({ kind: "error", text: problem.message });
      } else {
        setMessage({ kind: "error", text: "Could not reach the server. Press Pay again, it is safe to retry." });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold">Make a payment</h2>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex-1 text-sm font-medium">
          Amount (FCFA)
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="numeric"
            placeholder="30 000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </label>
        <button
          disabled={busy}
          className="rounded-lg bg-emerald-700 px-6 py-2.5 font-medium text-white hover:bg-emerald-800 disabled:opacity-60 sm:self-end"
        >
          {busy ? "Paying..." : "Pay"}
        </button>
      </div>
      <p role="status" aria-live="polite" className={`mt-4 min-h-5 text-sm ${message?.kind === "success" ? "text-emerald-700" : "text-red-700"}`}>
        {message?.text}
      </p>
    </form>
  );
}
