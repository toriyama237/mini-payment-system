import { createStoredValue } from "./stored-value.ts";

const store = createStoredValue("mini-payment-system.user-id");

// undefined while rendering on the server, null when nobody is signed in.
export function useStoredUserId() {
  const stored = store.useValue();
  const userId = stored === undefined ? undefined : stored === null ? null : Number(stored);
  return { userId, setUserId: (id: number | null) => store.set(id === null ? null : String(id)) };
}
