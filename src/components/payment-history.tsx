"use client";

import { useState } from "react";
import { explainPayment, type Explanation } from "@/lib/explain";
import { formatDate, formatDateLong, formatFcfa } from "@/lib/format";
import type { Payment } from "@/lib/payments";
import { Chevron, CopyIcon } from "./icons";
import { Tip } from "./tip";

type Filter = "all" | "paid" | "unpaid";

const tones: Record<Explanation["tone"], string> = {
  good: "bg-emerald-100 text-emerald-800",
  bad: "bg-red-100 text-red-800",
  warn: "bg-amber-100 text-amber-800",
};

function Status({ payment }: { payment: Payment }) {
  const { label, tone, headline } = explainPayment(payment);
  return (
    <span title={headline} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {label}
    </span>
  );
}

function CopyReference({ reference }: { reference: string }) {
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
      title="Copy the reference"
    >
      <span className="truncate">{reference}</span>
      <CopyIcon done={copied} className="h-3.5 w-3.5 shrink-0" />
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}

// What happened, in plain words, with the details a person may want to quote to support.
function Details({ payment }: { payment: Payment }) {
  const explanation = explainPayment(payment);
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
          <dt className="text-xs uppercase text-slate-500">Effect on your balance</dt>
          <dd className="font-medium">{paid ? `-${formatFcfa(payment.amount)}` : "No change"}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-slate-500">Date</dt>
          <dd className="font-medium">{formatDateLong(payment.createdAt)}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase text-slate-500">Reference</dt>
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

const filters: { id: Filter; label: string; keep: (payment: Payment) => boolean }[] = [
  { id: "all", label: "All", keep: () => true },
  { id: "paid", label: "Paid", keep: (payment) => payment.status === "SUCCEEDED" },
  { id: "unpaid", label: "Not paid", keep: (payment) => payment.status !== "SUCCEEDED" },
];

export function PaymentHistory({ payments, highlight }: { payments: Payment[]; highlight: string | null }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [openReference, setOpenReference] = useState<string | null>(null);

  const visible = payments.filter(filters.find((candidate) => candidate.id === filter)!.keep);
  const toggle = (reference: string) => setOpenReference((current) => (current === reference ? null : reference));

  return (
    <section className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm [animation-delay:240ms] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">History</h2>
        {payments.length > 0 && (
          <div className="flex gap-1.5" role="group" aria-label="Filter payments">
            {filters.map(({ id, label, keep }) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                aria-pressed={filter === id}
                className={`rounded-full px-3 py-1 text-xs font-medium transition active:scale-95 ${
                  filter === id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label} <span className="opacity-60">{payments.filter(keep).length}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {payments.length === 0 ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-slate-600">No payment yet. Your first one will show up here.</p>
          <Tip>Tap a payment in this list to see what happened to it, and to copy its reference.</Tip>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">Nothing in this filter yet.</p>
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
                    <p className="mt-1 text-xs text-slate-500">{formatDate(payment.createdAt)}</p>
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
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Reference</th>
                <th className="pb-2 text-right font-medium">Amount</th>
                <th className="pb-2 pl-6 font-medium">Status</th>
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
                    <td className="py-3 whitespace-nowrap text-slate-600">{formatDate(payment.createdAt)}</td>
                    <td className="max-w-48 truncate py-3 font-mono text-xs text-slate-500">{payment.reference}</td>
                    <td className="py-3 text-right font-medium tabular-nums">{formatFcfa(payment.amount)}</td>
                    <td className="py-3 pl-6">
                      <Status payment={payment} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        aria-expanded={open}
                        aria-controls={`details-wide-${payment.reference}`}
                        aria-label={open ? "Hide details" : "Show details"}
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
