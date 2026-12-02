import { describe, expect, it } from "vitest";
import { formatFcfa, parseWholeNumber } from "@/lib/format";

describe("format", () => {
  it("writes amounts in FCFA with grouped thousands", () => {
    expect(formatFcfa(100_000).replace(/\s/g, " ")).toBe("100 000 FCFA");
    expect(formatFcfa(0)).toBe("0 FCFA");
  });

  it.each([
    ["30000", 30_000],
    ["30 000", 30_000],
    [" 5 ", 5],
    ["0", 0],
  ])("reads %j as %d", (text, expected) => {
    expect(parseWholeNumber(text)).toBe(expected);
  });

  it.each(["", "abc", "12.5", "-3", "1e3", "9007199254740993"])("rejects %j", (text) => {
    expect(parseWholeNumber(text)).toBeNull();
  });
});
