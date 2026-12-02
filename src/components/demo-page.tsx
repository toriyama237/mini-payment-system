"use client";

import Link from "next/link";
import { useState } from "react";
import { AuditBadge } from "./audit-badge";
import { ScenarioRunner } from "./scenario-runner";

export function DemoPage() {
  const [auditVersion, setAuditVersion] = useState(0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-sm text-emerald-800 hover:underline">
            Back to my account
          </Link>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Scenarios</h1>
        </div>
        <AuditBadge version={auditVersion} />
      </header>
      <ScenarioRunner onRan={() => setAuditVersion((current) => current + 1)} />
    </div>
  );
}
