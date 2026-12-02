import { Bulb } from "./icons";

// A small, friendly hint. Used sparingly, so it stays useful.
export function Tip({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200/70">
      <Bulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <span>{children}</span>
    </p>
  );
}
