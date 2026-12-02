"use client";

import { useState } from "react";
import { scenarios, type Outcome, type Scenario, type ScenarioResult } from "@/lib/scenarios";

type State = { running: true } | ({ running: false } & ScenarioResult);

const pill: Record<Outcome, string> = {
  passed: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
  skipped: "bg-slate-100 text-slate-700",
};

export function ScenarioRunner({ onRan }: { onRan: () => void }) {
  const [states, setStates] = useState<Record<string, State>>({});
  const busy = Object.values(states).some((state) => state.running);

  async function run(scenario: Scenario) {
    setStates((current) => ({ ...current, [scenario.id]: { running: true } }));
    const result = await scenario
      .run()
      .catch((problem: Error): ScenarioResult => ({ outcome: "failed", steps: [`✗ ${problem.message}`] }));
    setStates((current) => ({ ...current, [scenario.id]: { running: false, ...result } }));
    onRan();
  }

  async function runAll() {
    for (const scenario of scenarios) await run(scenario);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600">Each scenario creates its own demo account, so your account is never touched.</p>
        <button
          onClick={runAll}
          disabled={busy}
          className="shrink-0 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          Run all
        </button>
      </div>

      {scenarios.map((scenario) => {
        const state = states[scenario.id];
        return (
          <section key={scenario.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                {scenario.id}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{scenario.title}</h2>
                  {state && !state.running && (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${pill[state.outcome]}`}>{state.outcome}</span>
                  )}
                  {state?.running && <span className="text-xs text-slate-500">Running...</span>}
                </div>
                <p className="mt-1 text-sm text-slate-600">{scenario.description}</p>
              </div>
              <button
                onClick={() => run(scenario)}
                disabled={busy}
                className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 disabled:opacity-60"
              >
                Run
              </button>
            </div>
            {state && !state.running && (
              <ul className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-700">
                {state.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
