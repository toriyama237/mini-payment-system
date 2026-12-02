"use client";

import { useI18n } from "@/lib/i18n/use-i18n";
import { useTheme } from "@/lib/use-theme";
import { MoonIcon, SunIcon } from "./icons";

export function ThemeSwitcher() {
  const { t } = useI18n();
  const { dark, toggle } = useTheme();
  const label = dark ? t("theme.toLight") : t("theme.toDark");

  return (
    <button
      onClick={toggle}
      aria-label={label}
      title={label}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white active:scale-90"
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
