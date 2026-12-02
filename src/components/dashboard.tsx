"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/use-i18n";
import { useStoredUserId } from "@/lib/use-stored-user";
import { Account } from "./account";
import { AuditBadge } from "./audit-badge";
import { CreateAccount } from "./create-account";
import { LanguageSwitcher } from "./language-switcher";

export function Dashboard() {
  const { userId, setUserId } = useStoredUserId();
  const { t } = useI18n();
  const [auditVersion, setAuditVersion] = useState(0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="animate-fade-up text-xl font-semibold tracking-tight sm:text-2xl">{t("app.title")}</h1>
        <div className="flex items-center gap-3">
          <Link href="/demo" className="text-sm font-medium text-emerald-800 hover:underline">
            {t("nav.scenarios")}
          </Link>
          <LanguageSwitcher />
          <AuditBadge version={auditVersion} />
        </div>
      </header>

      {userId === undefined ? (
        <div
          className="h-44 animate-shimmer rounded-3xl bg-[linear-gradient(90deg,#e2e8f0,#f1f5f9,#e2e8f0)] bg-[length:200%_100%]"
          aria-label={t("account.loading")}
        />
      ) : userId === null ? (
        <CreateAccount
          onOpen={(id) => {
            setUserId(id);
            setAuditVersion((current) => current + 1);
          }}
        />
      ) : (
        <Account
          key={userId}
          userId={userId}
          onChanged={() => setAuditVersion((current) => current + 1)}
          onLeave={() => setUserId(null)}
        />
      )}
    </div>
  );
}
