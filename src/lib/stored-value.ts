import { useSyncExternalStore } from "react";

// A string kept in localStorage that React components can read and react to.
// The value is undefined on the server, null when nothing is stored.
export function createStoredValue(key: string) {
  const listeners = new Set<() => void>();

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  };

  function set(value: string | null) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    listeners.forEach((listener) => listener());
  }

  function useValue() {
    return useSyncExternalStore<string | null | undefined>(
      subscribe,
      () => localStorage.getItem(key),
      () => undefined,
    );
  }

  return { useValue, set };
}
