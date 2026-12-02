"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/use-i18n";
import { AuditBadge } from "./audit-badge";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeSwitcher } from "./theme-switcher";
import { ScenarioRunner } from "./scenario-runner";

export function DemoPage() {
  const { t } = useI18n();
  const [auditVersion, setAuditVersion] = useState(0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-sm text-emerald-800 hover:underline dark:text-emerald-300">
            {t("nav.back")}
          </Link>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t("demo.title")}</h1>
        </div>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <ThemeSwitcher />
          <AuditBadge version={auditVersion} />
        </div>
      </header>
      <ScenarioRunner onRan={() => setAuditVersion((current) => current + 1)} />
    </div>
  );
}
