import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

// True on the server, so the first render never flashes an offline banner.
export function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
}
