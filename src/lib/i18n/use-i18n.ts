import { useEffect } from "react";
import { createStoredValue } from "../stored-value.ts";
import { createTranslator, type Lang } from "./index.ts";

const store = createStoredValue("mini-payment-system.language");

function preferredLanguage(): Lang {
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en";
}

// The saved choice wins. Without one, follow the browser. The server always renders English.
export function useI18n() {
  const stored = store.useValue();
  const lang: Lang = stored === "fr" || stored === "en" ? stored : stored === undefined ? "en" : preferredLanguage();

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return { lang, t: createTranslator(lang), setLang: (next: Lang) => store.set(next) };
}
