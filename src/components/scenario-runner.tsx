"use client";

import { useState } from "react";
import { CheckCircle, CrossCircle, Spinner } from "./icons";
import { useI18n } from "@/lib/i18n/use-i18n";
import { scenarios, type Outcome, type Scenario, type ScenarioResult } from "@/lib/scenarios";

type State = { running: true } | ({ running: false } & ScenarioResult);

const pill: Record<Outcome, string> = {
  passed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  skipped: "bg-slate-100 text-slate-700",
};

export function ScenarioRunner({ onRan }: { onRan: () => void }) {
  const { t } = useI18n();
  const [states, setStates] = useState<Record<string, State>>({});
  const busy = Object.values(states).some((state) => state.running);

  async function run(scenario: Scenario) {
    setStates((current) => ({ ...current, [scenario.id]: { running: true } }));
    const result = await scenario
      .run(t)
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
        <p className="text-sm text-slate-600">{t("demo.intro")}</p>
        <button
          onClick={runAll}
          disabled={busy}
          className="shrink-0 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-700/20 transition hover:brightness-110 active:scale-95 disabled:opacity-60"
        >
          {t("demo.runAll")}
        </button>
      </div>

      {scenarios.map((scenario) => {
        const state = states[scenario.id];
        return (
          <section key={scenario.id} className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm" style={{ animationDelay: `${scenarios.indexOf(scenario) * 70}ms` }}>
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 dark:bg-emerald-600 text-sm font-semibold text-white">
                {scenario.id}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{t(`demo.${scenario.id}.title`)}</h2>
                  {state && !state.running && (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${pill[state.outcome]}`}>{t(`demo.${state.outcome}`)}</span>
                  )}
                  {state?.running && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Spinner className="h-3.5 w-3.5" /> {t("demo.running")}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">{t(`demo.${scenario.id}.description`)}</p>
              </div>
              <button
                onClick={() => run(scenario)}
                disabled={busy}
                className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 disabled:opacity-60"
              >
                {t("demo.run")}
              </button>
            </div>
            {state && !state.running && (
              <ul className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-700">
                {state.steps.map((step, index) => (
                  <li key={step} className="flex animate-fade-up items-center gap-2" style={{ animationDelay: `${index * 140}ms` }}>
                    {step.startsWith("✓") ? <CheckCircle className="h-4 w-4 shrink-0" /> : step.startsWith("✗") ? <CrossCircle className="h-4 w-4 shrink-0" /> : null}
                    {step.replace(/^[✓✗] /, "")}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
