import { describe, expect, it } from "vitest";
import { easeOutCubic } from "@/lib/use-count-up";

describe("count up easing", () => {
  it("starts at zero and ends at one", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
  });

  it("moves fast first and slows down", () => {
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
    expect(easeOutCubic(0.9) - easeOutCubic(0.8)).toBeLessThan(easeOutCubic(0.2) - easeOutCubic(0.1));
  });
});
