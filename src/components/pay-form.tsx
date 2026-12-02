"use client";

import { useRef, useState, type FormEvent } from "react";
import { api, ApiError, describeError, newIdempotencyKey } from "@/lib/api-client";
import { needsConfirmation } from "@/lib/confirm";
import { formatFcfa, formatNumber, parseWholeNumber } from "@/lib/format";
import type { MessageKey } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { Payment } from "@/lib/payments";
import { useOnline } from "@/lib/use-online";
import { Confetti } from "./confetti";
import { CheckCircle, CrossCircle, Spinner } from "./icons";

type Message = {
  id: number;
  kind: "success" | "error";
  // Either a key to translate, or a text the server already wrote.
  text: MessageKey | { raw: string };
  params?: Record<string, string | number>;
  confetti?: boolean;
  // Set when the payment was refused for lack of money, to explain by how much.
  shortfall?: { balance: number; requested: number };
};

function describe(payment: Payment, balance: number): Omit<Message, "id"> {
  if (payment.status === "SUCCEEDED") {
    return {
      kind: "success",
      confetti: true,
      text: "pay.paid",
      params: { amount: formatFcfa(payment.amount), reference: payment.reference },
    };
  }
  if (payment.failureReason === "INSUFFICIENT_FUNDS") {
    return { kind: "error", text: "pay.refused", shortfall: { balance, requested: payment.amount } };
  }
  return { kind: "error", text: "pay.failed" };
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
  const { t } = useI18n();
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  // An amount waiting for the person to confirm it.
  const [pending, setPending] = useState<number | null>(null);
  const online = useOnline();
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
    if (!value) return show({ kind: "error", text: "pay.enterAmount" });
    if (needsConfirmation(value, balance)) {
      setMessage(null);
      return setPending(value);
    }
    await send(value);
  }

  async function send(value: number) {
    setPending(null);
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
        show({ kind: "error", text: { raw: describeError(problem, t, problem.message) } });
      } else {
        show({ kind: "error", text: "pay.network" });
      }
    } finally {
      setBusy(false);
    }
  }

  const text = message ? (typeof message.text === "string" ? t(message.text, message.params) : message.text.raw) : "";

  return (
    <form
      onSubmit={submit}
      ref={formRef}
      className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm [animation-delay:120ms] sm:p-6"
    >
      <h2 className="text-lg font-semibold">{t("pay.title")}</h2>

      <label className="mt-4 block text-sm font-medium">
        {t("pay.amount")}
        <input
          value={amount ? formatNumber(Number(amount)) : ""}
          onChange={(event) => {
            setAmount(event.target.value.replace(/\D/g, "").slice(0, 15));
            setPending(null);
          }}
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
          {t("pay.everything")}
        </button>
      </div>

      <button
        disabled={busy || !online}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-700/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-70"
      >
        {busy && <Spinner />}
        {busy ? t("pay.submitting") : online ? t("pay.submit") : t("pay.offline")}
      </button>

      {pending !== null && (
        <div role="group" aria-label={t("pay.confirmTitle")} className="mt-4 animate-fade-up space-y-3 rounded-2xl bg-slate-100 p-4 text-sm ring-1 ring-slate-200">
          <p className="font-semibold">{t("pay.confirmTitle")}</p>
          <p className="text-slate-600">
            {t("pay.confirmText", { amount: formatFcfa(pending), before: formatFcfa(balance), after: formatFcfa(balance - pending) })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => send(pending)}
              disabled={busy || !online}
              className="rounded-full bg-gradient-to-r from-emerald-700 to-teal-700 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-emerald-800/20 transition hover:brightness-110 active:scale-95 disabled:opacity-60"
            >
              {t("pay.confirm")}
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 active:scale-95"
            >
              {t("pay.cancel")}
            </button>
          </div>
        </div>
      )}

      <div role="status" aria-live="polite" className="relative mt-4 min-h-6">
        {message && (
          <div key={message.id} className="relative flex animate-fade-up items-start gap-3">
            <span className="relative mt-0.5 shrink-0">
              {message.kind === "success" ? <CheckCircle /> : <CrossCircle />}
              {message.confetti && <Confetti />}
            </span>
            <p className={`text-sm ${message.kind === "success" ? "text-emerald-800 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}>{text}</p>
          </div>
        )}
        {message?.shortfall && (
          <div key={`why-${message.id}`} className="mt-3 animate-fade-up space-y-3 rounded-2xl bg-red-50 p-4 text-sm text-red-950 ring-1 ring-red-200/70 dark:bg-red-950/50 dark:text-red-100 dark:ring-red-900">
            <p className="font-semibold">{t("pay.whyTitle")}</p>
            <dl className="grid grid-cols-2 gap-y-1.5 tabular-nums">
              <dt className="text-red-800/80 dark:text-red-200/80">{t("pay.whyAsked")}</dt>
              <dd className="text-right font-medium">{formatFcfa(message.shortfall.requested)}</dd>
              <dt className="text-red-800/80 dark:text-red-200/80">{t("pay.whyBalance")}</dt>
              <dd className="text-right font-medium">{formatFcfa(message.shortfall.balance)}</dd>
              <dt className="text-red-800/80 dark:text-red-200/80">{t("pay.whyMissing")}</dt>
              <dd className="text-right font-semibold">{formatFcfa(message.shortfall.requested - message.shortfall.balance)}</dd>
            </dl>
            <p className="text-red-800/90 dark:text-red-200/90">{t("pay.whyNothing")}</p>
            {message.shortfall.balance > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(message.shortfall?.balance))}
                className="rounded-full bg-red-700 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800 active:scale-95"
              >
                {t("pay.payInstead", { amount: formatFcfa(message.shortfall.balance) })}
              </button>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
