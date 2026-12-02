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
      className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm backdrop-blur"
    >
      <span className="relative flex h-2 w-2" aria-hidden>
        {state === "ok" && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${dot}`} />}
        <span className={`relative inline-flex h-2 w-2 rounded-full transition-colors duration-500 ${dot} ${state === "checking" ? "animate-pulse" : ""}`} />
      </span>
      {text}
    </span>
  );
}
