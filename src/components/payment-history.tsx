"use client";

import { useState } from "react";
import { explainPayment, type Explanation } from "@/lib/explain";
import { formatDate, formatDateLong, formatFcfa } from "@/lib/format";
import type { MessageKey } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { Payment, User } from "@/lib/payments";
import { Chevron, CheckCircle, CopyIcon, DownloadIcon, Spinner } from "./icons";
import { Tip } from "./tip";

type Filter = "all" | "paid" | "unpaid";
type Export = "idle" | "working" | "done" | "error";

const tones: Record<Explanation["tone"], string> = {
  good: "bg-emerald-100 text-emerald-800",
  bad: "bg-red-100 text-red-800",
  warn: "bg-amber-100 text-amber-800",
};

function Status({ payment }: { payment: Payment }) {
  const { t } = useI18n();
  const { label, tone, headline } = explainPayment(payment, t);
  return (
    <span title={headline} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {label}
    </span>
  );
}

function CopyReference({ reference }: { reference: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      onClick={copy}
      className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs text-slate-700 transition hover:bg-slate-200 active:scale-95"
      title={t("details.copy")}
    >
      <span className="truncate">{reference}</span>
      <CopyIcon done={copied} className="h-3.5 w-3.5 shrink-0" />
      <span className="sr-only" aria-live="polite">
        {copied ? t("details.copied") : ""}
      </span>
    </button>
  );
}

// What happened, in plain words, with the details a person may want to quote to support.
function Details({ payment }: { payment: Payment }) {
  const { t, lang } = useI18n();
  const explanation = explainPayment(payment, t);
  const paid = payment.status === "SUCCEEDED";

  return (
    <div className="space-y-4 rounded-2xl bg-slate-50 p-4 text-sm ring-1 ring-slate-200/70">
      <div>
        <p className="font-semibold text-slate-900">{explanation.headline}</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-600">
          {explanation.details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase text-slate-500">{t("details.effect")}</dt>
          <dd className="font-medium">{paid ? `-${formatFcfa(payment.amount)}` : t("details.noChange")}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-slate-500">{t("details.date")}</dt>
          <dd className="font-medium">{formatDateLong(payment.createdAt, lang)}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase text-slate-500">{t("details.reference")}</dt>
          <dd className="mt-1">
            <CopyReference reference={payment.reference} />
          </dd>
        </div>
      </dl>
    </div>
  );
}

// Opens and closes smoothly by animating the height of a grid row.
function Collapse({ open, id, children }: { open: boolean; id: string; children: React.ReactNode }) {
  return (
    <div id={id} className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
      <div className="overflow-hidden">
        <div className="pt-3 pb-1">{children}</div>
      </div>
    </div>
  );
}

const filters: { id: Filter; label: MessageKey; keep: (payment: Payment) => boolean }[] = [
  { id: "all", label: "history.all", keep: () => true },
  { id: "paid", label: "history.paid", keep: (payment) => payment.status === "SUCCEEDED" },
  { id: "unpaid", label: "history.unpaid", keep: (payment) => payment.status !== "SUCCEEDED" },
];

export function PaymentHistory({ user, payments, highlight }: { user: User; payments: Payment[]; highlight: string | null }) {
  const { t, lang } = useI18n();
  const [filter, setFilter] = useState<Filter>("all");
  const [openReference, setOpenReference] = useState<string | null>(null);
  const [exporting, setExporting] = useState<Export>("idle");

  const current = filters.find((candidate) => candidate.id === filter)!;
  const visible = payments.filter(current.keep);
  const toggle = (reference: string) => setOpenReference((value) => (value === reference ? null : reference));

  // The PDF library is only downloaded when someone asks for a statement.
  async function exportPdf() {
    setExporting("working");
    try {
      const { buildStatement, statementFileName } = await import("@/lib/statement");
      const generatedAt = new Date();
      buildStatement({ user, payments: visible, filterLabel: t(current.label), generatedAt, lang, t }).save(
        statementFileName(user, generatedAt),
      );
      setExporting("done");
    } catch {
      setExporting("error");
    }
    setTimeout(() => setExporting("idle"), 2500);
  }

  return (
    <section className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm [animation-delay:240ms] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t("history.title")}</h2>
        {payments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5" role="group" aria-label={t("history.filterGroup")}>
              {filters.map(({ id, label, keep }) => (
                <button
                  key={id}
                  onClick={() => setFilter(id)}
                  aria-pressed={filter === id}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition active:scale-95 ${
                    filter === id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t(label)} <span className="opacity-60">{payments.filter(keep).length}</span>
                </button>
              ))}
            </div>
            <button
              onClick={exportPdf}
              disabled={exporting === "working" || visible.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-700 to-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-emerald-800/20 transition hover:brightness-110 active:scale-95 disabled:opacity-60"
            >
              {exporting === "working" ? <Spinner className="h-3.5 w-3.5" /> : exporting === "done" ? <CheckCircle className="h-3.5 w-3.5" /> : <DownloadIcon className="h-3.5 w-3.5" />}
              {exporting === "working" ? t("export.working") : exporting === "done" ? t("export.done") : t("export.pdf")}
            </button>
          </div>
        )}
      </div>
      {exporting === "error" && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {t("export.error")}
        </p>
      )}

      {payments.length === 0 ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-slate-600">{t("history.empty")}</p>
          <Tip>{t("history.tip")}</Tip>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">{t("history.nothing")}</p>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-slate-100 md:hidden">
            {visible.map((payment) => {
              const open = openReference === payment.reference;
              return (
                <li key={payment.reference} className={`py-3 ${payment.reference === highlight ? "animate-arrive rounded-xl px-2" : ""}`}>
                  <button
                    onClick={() => toggle(payment.reference)}
                    aria-expanded={open}
                    aria-controls={`details-${payment.reference}`}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium tabular-nums">{formatFcfa(payment.amount)}</span>
                      <span className="flex items-center gap-2">
                        <Status payment={payment} />
                        <Chevron open={open} className="h-4 w-4 text-slate-400" />
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{formatDate(payment.createdAt, lang)}</p>
                  </button>
                  <Collapse open={open} id={`details-${payment.reference}`}>
                    <Details payment={payment} />
                  </Collapse>
                </li>
              );
            })}
          </ul>

          <table className="mt-4 hidden w-full text-left text-sm md:table">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="pb-2 font-medium">{t("history.date")}</th>
                <th className="pb-2 font-medium">{t("history.reference")}</th>
                <th className="pb-2 text-right font-medium">{t("history.amount")}</th>
                <th className="pb-2 pl-6 font-medium">{t("history.status")}</th>
                <th className="w-8 pb-2" />
              </tr>
            </thead>
            {visible.map((payment) => {
              const open = openReference === payment.reference;
              return (
                <tbody key={payment.reference} className="border-t border-slate-100">
                  <tr
                    onClick={() => toggle(payment.reference)}
                    className={`cursor-pointer transition hover:bg-slate-50 ${payment.reference === highlight ? "animate-arrive" : ""}`}
                  >
                    <td className="py-3 whitespace-nowrap text-slate-600">{formatDate(payment.createdAt, lang)}</td>
                    <td className="max-w-48 truncate py-3 font-mono text-xs text-slate-500">{payment.reference}</td>
                    <td className="py-3 text-right font-medium tabular-nums">{formatFcfa(payment.amount)}</td>
                    <td className="py-3 pl-6">
                      <Status payment={payment} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        aria-expanded={open}
                        aria-controls={`details-wide-${payment.reference}`}
                        aria-label={open ? t("history.hideDetails") : t("history.showDetails")}
                        className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
                      >
                        <Chevron open={open} />
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="p-0">
                      <Collapse open={open} id={`details-wide-${payment.reference}`}>
                        <div className="pb-3">
                          <Details payment={payment} />
                        </div>
                      </Collapse>
                    </td>
                  </tr>
                </tbody>
              );
            })}
          </table>
        </>
      )}
    </section>
  );
}
