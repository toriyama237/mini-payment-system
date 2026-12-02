import { createStoredValue } from "./stored-value.ts";

const store = createStoredValue("mini-payment-system.hide-balance");

// Until we know the saved choice, the balance stays hidden, so it never flashes on screen.
export function useBalanceHidden() {
  const stored = store.useValue();
  return { hidden: stored === undefined || stored === "1", setHidden: (hidden: boolean) => store.set(hidden ? "1" : null) };
}
