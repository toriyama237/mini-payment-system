import { useSyncExternalStore } from "react";
import { themeKey as key } from "./theme-script.ts";

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

// The class on <html> is the source of truth. A small script in the layout sets it before the first paint.
export function useTheme() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.classList.contains("dark"), () => false);

  function toggle() {
    document.documentElement.classList.toggle("dark", !dark);
    localStorage.setItem(key, dark ? "light" : "dark");
  }

  return { dark, toggle };
}
