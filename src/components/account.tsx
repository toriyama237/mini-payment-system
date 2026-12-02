"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { formatFcfa } from "@/lib/format";
import type { Payment, User } from "@/lib/payments";
import { PayForm } from "./pay-form";
import { PaymentHistory } from "./payment-history";

type Loaded = { user: User; payments: Payment[] } | { error: string } | null;

export function Account({ userId, onChanged, onLeave }: { userId: number; onChanged: () => void; onLeave: () => void }) {
  const [data, setData] = useState<Loaded>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getUser(userId), api.listPayments(userId)])
      .then(([user, payments]) => !cancelled && setData({ user, payments }))
      .catch((problem: Error) => !cancelled && setData({ error: problem.message }));
    return () => {
      cancelled = true;
    };
  }, [userId, version]);

  if (data === null) return <div className="h-40 animate-pulse rounded-2xl bg-slate-200" aria-label="Loading" />;

  if ("error" in data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-6">
        <p className="text-red-700">{data.error}</p>
        <button onClick={onLeave} className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100">
          Start over
        </button>
      </div>
    );
  }

  const { user, payments } = data;
  const refresh = () => {
    setVersion((current) => current + 1);
    onChanged();
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-emerald-800 p-5 text-white shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-emerald-100">Hello {user.name}</p>
            <p className="mt-1 text-xs text-emerald-200">Account number {user.id}</p>
          </div>
          <button onClick={onLeave} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20">
            Switch account
          </button>
        </div>
        <p className="mt-6 text-sm text-emerald-100">Available balance</p>
        <p className="text-3xl font-semibold tracking-tight sm:text-4xl" data-testid="balance">
          {formatFcfa(user.balance)}
        </p>
      </section>
      <PayForm userId={user.id} balance={user.balance} onDone={refresh} />
      <PaymentHistory payments={payments} />
    </div>
  );
}
