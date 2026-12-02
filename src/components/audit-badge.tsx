"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";

type State = "checking" | "ok" | "broken" | "unavailable";

const looks: Record<State, { dot: string; text: string }> = {
  checking: { dot: "bg-slate-300", text: "Checking ledger" },
  ok: { dot: "bg-emerald-500", text: "Ledger verified" },
  broken: { dot: "bg-red-500", text: "Inconsistency found" },
  unavailable: { dot: "bg-amber-500", text: "Audit unavailable" },
};

// Re-checks every balance against the ledger whenever `version` changes.
export function AuditBadge({ version }: { version: number }) {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    let cancelled = false;
    api
      .audit()
      .then((report) => !cancelled && setState(report.coherent ? "ok" : "broken"))
      .catch(() => !cancelled && setState("unavailable"));
    return () => {
      cancelled = true;
    };
  }, [version]);

  const { dot, text } = looks[state];
  return (
    <span
      role="status"
      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700"
    >
      <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
      {text}
    </span>
  );
}
