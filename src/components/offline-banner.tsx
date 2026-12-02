"use client";

import { useI18n } from "@/lib/i18n/use-i18n";
import { useOnline } from "@/lib/use-online";
import { WifiOffIcon } from "./icons";

export function OfflineBanner() {
  const { t } = useI18n();
  if (useOnline()) return null;

  return (
    <div
      role="alert"
      className="mb-4 flex animate-fade-up items-center gap-2.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-100 dark:ring-amber-400/20"
    >
      <WifiOffIcon className="h-4 w-4 shrink-0" />
      {t("offline.banner")}
    </div>
  );
}
