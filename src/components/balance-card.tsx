"use client";

import { formatFcfa } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";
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

// A small payment-card style chip, drawn in gold.
function Chip() {
  return (
    <svg className="h-8 w-11" viewBox="0 0 44 32" fill="none" aria-hidden>
      <rect x="1" y="1" width="42" height="30" rx="6" fill="url(#gold)" stroke="rgb(253 230 138 / 0.6)" />
      <path d="M1 11h14M1 21h14M29 11h14M29 21h14M15 1v30M29 1v30" stroke="rgb(120 53 15 / 0.35)" />
      <rect x="15" y="9" width="14" height="14" rx="3" stroke="rgb(120 53 15 / 0.35)" />
      <defs>
        <linearGradient id="gold" x1="0" y1="0" x2="44" y2="32">
          <stop stopColor="#fde68a" />
          <stop offset="0.5" stopColor="#f59e0b" />
          <stop offset="1" stopColor="#fcd34d" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function BalanceCard({ name, userId, balance, debit, onLeave }: Props) {
  const { t } = useI18n();
  const shown = useCountUp(balance);
  const { hidden, setHidden } = useBalanceHidden();

  return (
    // The outer layer is a thin gold-to-emerald border, the inner one is the card itself.
    <section className="animate-fade-up rounded-[1.75rem] bg-gradient-to-br from-amber-200/80 via-emerald-200/20 to-emerald-400/50 p-px shadow-2xl shadow-emerald-950/30">
      <div className="relative overflow-hidden rounded-[calc(1.75rem-1px)] bg-[linear-gradient(135deg,#059669_0%,#047857_28%,#064e3b_62%,#022c22_100%)] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,rgb(255_255_255/0.22),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_0%_100%,rgb(251_191_36/0.18),transparent_60%)]" />
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 animate-aurora rounded-full bg-emerald-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-12 h-64 w-64 animate-aurora rounded-full bg-amber-300/15 blur-3xl [animation-delay:-7s]" />
        {/* A soft band of light that glides over the card every few seconds. */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/4 animate-shine bg-gradient-to-r from-transparent via-white/20 to-transparent" />

        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Chip />
            <div>
              <p className="text-sm font-medium text-emerald-50">{t("balance.hello", { name })}</p>
              <p className="mt-0.5 text-xs tracking-wide text-emerald-200/80">{t("balance.accountNumber", { id: userId })}</p>
            </div>
          </div>
          <button
            onClick={onLeave}
            className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20 active:scale-95"
          >
            {t("balance.switch")}
          </button>
        </div>

        <div className="relative mt-9 flex items-center gap-2 text-sm text-emerald-100/90">
          {t("balance.available")}
          <button
            onClick={() => setHidden(!hidden)}
            aria-pressed={hidden}
            aria-label={hidden ? t("balance.show") : t("balance.hide")}
            title={hidden ? t("balance.show") : t("balance.hide")}
            className="rounded-full bg-white/10 p-1.5 ring-1 ring-white/15 transition hover:bg-white/20 active:scale-90"
          >
            <EyeIcon off={hidden} className="h-4 w-4" />
          </button>
          {debit && !hidden && (
            <span
              key={debit.id}
              className="ml-auto animate-float-away rounded-full bg-gradient-to-r from-amber-200 to-amber-300 px-3 py-1 text-sm font-semibold text-amber-950 shadow-lg"
            >
              -{formatFcfa(debit.amount)}
            </span>
          )}
        </div>

        <p
          className="relative mt-1 bg-gradient-to-b from-white via-white to-emerald-200 bg-clip-text text-4xl font-semibold tracking-tight text-transparent tabular-nums drop-shadow-sm transition-opacity duration-300 sm:text-5xl"
          data-testid="balance"
          aria-label={hidden ? t("balance.hiddenLabel") : undefined}
        >
          {hidden ? "•••••• FCFA" : formatFcfa(shown)}
        </p>
      </div>
    </section>
  );
}
