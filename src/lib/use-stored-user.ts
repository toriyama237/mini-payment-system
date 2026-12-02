import { useSyncExternalStore } from "react";

const STORAGE_KEY = "mini-payment-system.user-id";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function setStoredUserId(id: number | null) {
  if (id === null) localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, String(id));
  listeners.forEach((listener) => listener());
}

// undefined while rendering on the server, null when nobody is signed in.
export function useStoredUserId() {
  const stored = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(STORAGE_KEY),
    () => undefined,
  );
  const userId = stored === undefined ? undefined : stored === null ? null : Number(stored);
  return { userId, setUserId: setStoredUserId };
}
