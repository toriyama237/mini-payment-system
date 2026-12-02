"use client";

import { useRef, useState, type FormEvent } from "react";
import { api, ApiError, newIdempotencyKey } from "@/lib/api-client";
import { formatFcfa, formatNumber, parseWholeNumber } from "@/lib/format";
import type { Payment } from "@/lib/payments";
import { Confetti } from "./confetti";
import { CheckCircle, CrossCircle, Spinner } from "./icons";
import { Tip } from "./tip";

type Message = {
  id: number;
  kind: "success" | "error";
  text: string;
  confetti?: boolean;
  // Set when the payment was refused for lack of money, to explain by how much.
  shortfall?: { balance: number; requested: number };
};

function describe(payment: Payment, balance: number): Omit<Message, "id"> {
  if (payment.status === "SUCCEEDED") {
    return { kind: "success", confetti: true, text: `${formatFcfa(payment.amount)} paid. Reference ${payment.reference}` };
  }
  if (payment.failureReason === "INSUFFICIENT_FUNDS") {
    return {
      kind: "error",
      text: "This payment was refused because your balance is too low.",
      shortfall: { balance, requested: payment.amount },
    };
  }
  return { kind: "error", text: "The payment failed and nothing was debited. You can try again." };
}

const quickAmounts = [5_000, 10_000, 25_000];

export function PayForm({
  userId,
  balance,
  onDone,
}: {
  userId: number;
  balance: number;
  onDone: (payment: Payment) => void;
}) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  // Kept after a network error, so pressing Pay again can never debit twice.
  const attempt = useRef<{ key: string; amount: number } | null>(null);
  const counter = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  function show(next: Omit<Message, "id">) {
    counter.current += 1;
    setMessage({ ...next, id: counter.current });
    if (next.kind === "error") shake();
  }

  // A quick side to side shake when a payment is refused.
  function shake() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const offsets = [0, -8, 8, -6, 6, 0];
    formRef.current?.animate(
      offsets.map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 400, easing: "ease-in-out" },
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = parseWholeNumber(amount);
    if (!value) return show({ kind: "error", text: "Enter a whole amount greater than zero." });

    const key = attempt.current?.amount === value ? attempt.current.key : newIdempotencyKey();
    attempt.current = { key, amount: value };
    setBusy(true);
    try {
      const payment = await api.pay(userId, value, key);
      attempt.current = null;
      show(describe(payment, balance));
      if (payment.status === "SUCCEEDED") setAmount("");
      onDone(payment);
    } catch (problem) {
      if (problem instanceof ApiError) {
        attempt.current = null;
        show({ kind: "error", text: problem.message });
      } else {
        show({ kind: "error", text: "Could not reach the server. Press Pay again, it is safe to retry." });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      ref={formRef}
      className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm [animation-delay:120ms] sm:p-6"
    >
      <h2 className="text-lg font-semibold">Make a payment</h2>

      <label className="mt-4 block text-sm font-medium">
        Amount (FCFA)
        <input
          value={amount ? formatNumber(Number(amount)) : ""}
          onChange={(event) => setAmount(event.target.value.replace(/\D/g, "").slice(0, 15))}
          inputMode="numeric"
          placeholder="30 000"
          className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-lg tabular-nums outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/15"
        />
      </label>

      <div className="mt-3 flex flex-wrap gap-2">
        {quickAmounts.map((quick) => (
          <button
            type="button"
            key={quick}
            onClick={() => setAmount(String(quick))}
            className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 active:scale-95"
          >
            {formatFcfa(quick)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setAmount(String(balance))}
          disabled={balance === 0}
          className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 active:scale-95 disabled:opacity-40"
        >
          Everything
        </button>
      </div>

      <button
        disabled={busy}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-700/25 transition hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-70"
      >
        {busy && <Spinner />}
        {busy ? "Paying" : "Pay"}
      </button>

      <div role="status" aria-live="polite" className="relative mt-4 min-h-6">
        {message && (
          <div key={message.id} className="relative flex animate-fade-up items-start gap-3">
            <span className="relative mt-0.5 shrink-0">
              {message.kind === "success" ? <CheckCircle /> : <CrossCircle />}
              {message.confetti && <Confetti />}
            </span>
            <p className={`text-sm ${message.kind === "success" ? "text-emerald-800" : "text-red-700"}`}>{message.text}</p>
          </div>
        )}
        {message?.shortfall && (
          <div key={`why-${message.id}`} className="mt-3 animate-fade-up space-y-3 rounded-2xl bg-red-50 p-4 text-sm text-red-950 ring-1 ring-red-200/70">
            <p className="font-semibold">Why was it refused?</p>
            <dl className="grid grid-cols-2 gap-y-1.5 tabular-nums">
              <dt className="text-red-800/80">You asked for</dt>
              <dd className="text-right font-medium">{formatFcfa(message.shortfall.requested)}</dd>
              <dt className="text-red-800/80">Your balance</dt>
              <dd className="text-right font-medium">{formatFcfa(message.shortfall.balance)}</dd>
              <dt className="text-red-800/80">Missing</dt>
              <dd className="text-right font-semibold">{formatFcfa(message.shortfall.requested - message.shortfall.balance)}</dd>
            </dl>
            <p className="text-red-800/90">Nothing was debited.</p>
            {message.shortfall.balance > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(message.shortfall?.balance))}
                className="rounded-full bg-red-700 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800 active:scale-95"
              >
                Pay {formatFcfa(message.shortfall.balance)} instead
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-4">
        <Tip>Connection dropped? Press Pay again. A repeated request is recognised, so you are never charged twice.</Tip>
      </div>
    </form>
  );
}
