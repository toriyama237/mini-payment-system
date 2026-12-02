"use client";

import { useEffect, useRef, useState } from "react";
import { api, describeError } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { Payment, User } from "@/lib/payments";
import { BalanceCard } from "./balance-card";
import { PayForm } from "./pay-form";
import { PaymentHistory } from "./payment-history";

function Skeleton() {
  const { t } = useI18n();
  const bar = "rounded-3xl bg-[linear-gradient(90deg,var(--color-slate-200),var(--color-slate-100),var(--color-slate-200))] bg-[length:200%_100%] animate-shimmer";
  return (
    <div className="space-y-6" aria-label={t("account.loading")}>
      <div className={`h-44 ${bar}`} />
      <div className={`h-52 ${bar}`} />
    </div>
  );
}

type Loaded = { user: User; payments: Payment[] } | { error: Error } | null;

export function Account({ userId, onChanged, onLeave }: { userId: number; onChanged: () => void; onLeave: () => void }) {
  const { t } = useI18n();
  const [data, setData] = useState<Loaded>(null);
  const [version, setVersion] = useState(0);
  const [debit, setDebit] = useState<{ id: number; amount: number } | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getUser(userId), api.listPayments(userId)])
      .then(([user, payments]) => !cancelled && setData({ user, payments }))
      .catch((problem: Error) => !cancelled && setData({ error: problem }));
    return () => {
      cancelled = true;
    };
    }, [userId, version]);

  if (data === null) return <Skeleton />;

  if ("error" in data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-6">
        <p className="text-red-700 dark:text-red-300">{describeError(data.error, t, data.error.message)}</p>
        <button onClick={onLeave} className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100">
          {t("account.startOver")}
        </button>
      </div>
    );
  }

  const { user, payments } = data;
  const afterPayment = (payment: Payment) => {
    if (payment.status === "SUCCEEDED") {
      setDebit({ id: Date.now(), amount: payment.amount });
      setHighlight(payment.reference);
      // The flash lasts two seconds. Dropping it afterwards stops it replaying when the list reorders.
      clearTimeout(highlightTimer.current);
      highlightTimer.current = setTimeout(() => setHighlight(null), 2500);
    }
    setVersion((current) => current + 1);
    onChanged();
  };

  return (
    <div className="space-y-6">
      <BalanceCard name={user.name} userId={user.id} balance={user.balance} debit={debit} onLeave={onLeave} />
      <PayForm userId={user.id} balance={user.balance} onDone={afterPayment} />
      <PaymentHistory user={user} payments={payments} highlight={highlight} />
    </div>
  );
}
