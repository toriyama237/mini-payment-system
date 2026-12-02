"use client";

import { useEffect, useRef, useState } from "react";
import { languages } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { GlobeIcon } from "./icons";

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Close on a click elsewhere or on Escape.
  useEffect(() => {
    if (!open) return;
    const onPress = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onPress);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("lang.label")}
        title={t("lang.label")}
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-semibold uppercase text-slate-700 shadow-sm backdrop-blur transition hover:bg-white active:scale-95"
      >
        <GlobeIcon />
        {lang}
      </button>
      {open && (
        <ul
          role="menu"
          className="absolute right-0 z-20 mt-2 w-40 origin-top-right animate-pop overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 shadow-xl shadow-slate-900/10"
        >
          {languages.map(({ code, name }) => (
            <li key={code} role="none">
              <button
                role="menuitemradio"
                aria-checked={code === lang}
                onClick={() => {
                  setLang(code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition hover:bg-slate-100 ${
                  code === lang ? "font-semibold text-emerald-800 dark:text-emerald-300" : "text-slate-700"
                }`}
              >
                {name}
                {code === lang && <span aria-hidden>✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
