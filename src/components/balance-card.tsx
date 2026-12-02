"use client";

import { formatFcfa } from "@/lib/format";
import { useBalanceHidden } from "@/lib/use-balance-hidden";
import { useCountUp } from "@/lib/use-count-up";
import { EyeIcon } from "./icons";

type Props = {
  name: string;
  userId: number;
  balance: number;
  // Changes after each payment, so the "money leaving" chip plays again.
  debit: { id: number; amount: number } | null;
  onLeave: () => void;
};

export function BalanceCard({ name, userId, balance, debit, onLeave }: Props) {
  const shown = useCountUp(balance);
  const { hidden, setHidden } = useBalanceHidden();

  return (
    <section className="relative animate-fade-up overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 p-6 text-white shadow-xl shadow-emerald-900/20 sm:p-8">
      <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 animate-aurora rounded-full bg-emerald-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 animate-aurora rounded-full bg-teal-300/20 blur-3xl [animation-delay:-6s]" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-emerald-100">Hello {name}</p>
          <p className="mt-0.5 text-xs text-emerald-200/80">Account number {userId}</p>
        </div>
        <button
          onClick={onLeave}
          className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium backdrop-blur transition hover:bg-white/20 active:scale-95"
        >
          Switch account
        </button>
      </div>

      <div className="relative mt-8 flex items-center gap-2 text-sm text-emerald-100">
        Available balance
        <button
          onClick={() => setHidden(!hidden)}
          aria-pressed={hidden}
          aria-label={hidden ? "Show balance" : "Hide balance"}
          title={hidden ? "Show balance" : "Hide balance"}
          className="rounded-full p-1.5 text-emerald-100 transition hover:bg-white/15 active:scale-90"
        >
          <EyeIcon off={hidden} />
        </button>
        {debit && !hidden && (
          <span
            key={debit.id}
            className="ml-auto animate-float-away rounded-full bg-white/90 px-3 py-1 text-sm font-semibold text-emerald-900"
          >
            -{formatFcfa(debit.amount)}
          </span>
        )}
      </div>

      <div className="relative">
        <p
          className="text-4xl font-semibold tracking-tight tabular-nums transition-opacity duration-300 sm:text-5xl"
          data-testid="balance"
          aria-label={hidden ? "Balance hidden" : undefined}
        >
          {hidden ? "•••••• FCFA" : formatFcfa(shown)}
        </p>
      </div>
    </section>
  );
}
