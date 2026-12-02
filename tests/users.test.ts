import { describe, expect, it } from "vitest";
import { NotFoundError, ValidationError } from "../src/lib/errors.ts";
import { createTestService } from "./helpers/service.ts";

describe("users", () => {
  it("FUN-01: creates a user with an initial balance", () => {
    const { service } = createTestService();
    const user = service.createUser({ name: "Awa", balance: 100_000 });

    expect(user.name).toBe("Awa");
    expect(service.getBalance(user.id)).toBe(100_000);
  });

  it("FUN-01: allows an opening balance of zero", () => {
    const { service } = createTestService();
    const user = service.createUser({ name: "Awa", balance: 0 });

    expect(service.getBalance(user.id)).toBe(0);
  });

  it.each([
    ["negative balance", { name: "Awa", balance: -1 }],
    ["fractional balance", { name: "Awa", balance: 10.5 }],
    ["balance as text", { name: "Awa", balance: "100" }],
    ["missing balance", { name: "Awa" }],
    ["balance beyond the safe integer range", { name: "Awa", balance: Number.MAX_SAFE_INTEGER + 1 }],
    ["empty name", { name: "  ", balance: 100 }],
  ])("FUN-02: rejects %s", (_label, input) => {
    const { service, db } = createTestService();

    expect(() => service.createUser(input as never)).toThrow(ValidationError);
    expect(db.prepare("SELECT COUNT(*) AS total FROM users").get()).toEqual({ total: 0 });
  });

  it("FUN-03: reports an unknown user", () => {
    const { service } = createTestService();

    expect(() => service.getBalance(999)).toThrow(NotFoundError);
  });
});
