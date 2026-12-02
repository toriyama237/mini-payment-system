import { describe, expect, it } from "vitest";
import { IdempotencyConflictError, NotFoundError, ValidationError } from "../src/lib/errors.ts";
import { createTestService, createUserWithBalance, nextKey } from "./helpers/service.ts";

describe("payments", () => {
  it("SCN-A: a normal payment is recorded and the balance is updated", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 100_000);

    const payment = service.pay({ userId: user.id, amount: 30_000, idempotencyKey: nextKey() });

    expect(payment.status).toBe("SUCCEEDED");
    expect(payment.amount).toBe(30_000);
    expect(service.getBalance(user.id)).toBe(70_000);
    expect(service.getLedger(user.id).map((entry) => entry.delta)).toEqual([100_000, -30_000]);
  });

  it("SCN-B: insufficient funds fails cleanly and leaves the balance alone", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 20_000);

    const payment = service.pay({ userId: user.id, amount: 35_000, idempotencyKey: nextKey() });

    expect(payment.status).toBe("FAILED");
    expect(payment.failureReason).toBe("INSUFFICIENT_FUNDS");
    expect(service.getBalance(user.id)).toBe(20_000);
    expect(service.getLedger(user.id)).toHaveLength(1);
  });

  it("BR-02: the exact balance can be paid", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 5_000);

    const payment = service.pay({ userId: user.id, amount: 5_000, idempotencyKey: nextKey() });

    expect(payment.status).toBe("SUCCEEDED");
    expect(service.getBalance(user.id)).toBe(0);
  });

  it("SCN-C: repeating the same request debits once and returns the same answer", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 100_000);
    const request = { userId: user.id, amount: 30_000, idempotencyKey: "order-42" };

    const first = service.pay(request);
    const replays = Array.from({ length: 4 }, () => service.pay(request));

    for (const replay of replays) expect(replay).toEqual(first);
    expect(service.getBalance(user.id)).toBe(70_000);
    expect(service.getLedger(user.id)).toHaveLength(2);
  });

  it("SCN-C: repeating a failed request returns the same failure", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 1_000);
    const request = { userId: user.id, amount: 5_000, idempotencyKey: "order-43" };

    const first = service.pay(request);
    const second = service.pay(request);

    expect(second).toEqual(first);
    expect(second.status).toBe("FAILED");
  });

  it("SCN-C2: reusing a key with a different amount or user is a conflict", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 100_000);
    const other = createUserWithBalance(service, 100_000);
    service.pay({ userId: user.id, amount: 10_000, idempotencyKey: "order-44" });

    expect(() =>
      service.pay({ userId: user.id, amount: 20_000, idempotencyKey: "order-44" }),
    ).toThrow(IdempotencyConflictError);
    expect(() =>
      service.pay({ userId: other.id, amount: 10_000, idempotencyKey: "order-44" }),
    ).toThrow(IdempotencyConflictError);
    expect(service.getBalance(user.id)).toBe(90_000);
    expect(service.getBalance(other.id)).toBe(100_000);
  });

  it.each([
    ["zero amount", 0],
    ["negative amount", -500],
    ["fractional amount", 99.5],
    ["amount as text", "500"],
    ["infinite amount", Infinity],
    ["amount beyond the safe integer range", Number.MAX_SAFE_INTEGER + 1],
  ])("FUN-07: rejects %s without touching the balance", (_label, amount) => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 10_000);

    expect(() =>
      service.pay({ userId: user.id, amount: amount as number, idempotencyKey: nextKey() }),
    ).toThrow(ValidationError);
    expect(service.getBalance(user.id)).toBe(10_000);
    expect(service.listPayments(user.id)).toEqual([]);
  });

  it("FUN-07: rejects a missing idempotency key and an unknown user", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 10_000);

    expect(() => service.pay({ userId: user.id, amount: 100, idempotencyKey: "" })).toThrow(ValidationError);
    expect(() => service.pay({ userId: 999, amount: 100, idempotencyKey: nextKey() })).toThrow(NotFoundError);
  });

  it("FUN-05: finds a payment by reference", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 10_000);
    const payment = service.pay({ userId: user.id, amount: 2_500, idempotencyKey: nextKey() });

    expect(service.getPayment(payment.reference)).toEqual(payment);
    expect(service.getPayment("PAY-DOES-NOT-EXIST")).toBeNull();
  });

  it("FUN-06: lists a user's payments, newest first, and nobody else's", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 10_000);
    const other = createUserWithBalance(service, 10_000);
    const first = service.pay({ userId: user.id, amount: 100, idempotencyKey: nextKey() });
    const second = service.pay({ userId: user.id, amount: 200, idempotencyKey: nextKey() });
    service.pay({ userId: other.id, amount: 300, idempotencyKey: nextKey() });

    const history = service.listPayments(user.id);

    expect(history.map((payment) => payment.reference)).toEqual([second.reference, first.reference]);
    expect(service.listPayments(createUserWithBalance(service, 0).id)).toEqual([]);
    expect(() => service.listPayments(999)).toThrow(NotFoundError);
  });

  it("BR-04: every payment gets its own reference", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 100_000);

    const references = Array.from({ length: 50 }, () =>
      service.pay({ userId: user.id, amount: 10, idempotencyKey: nextKey() }).reference,
    );

    expect(new Set(references).size).toBe(50);
  });

  it("BR-07: many small payments add up exactly", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 1_000_000);

    for (let i = 0; i < 1_000; i++) {
      service.pay({ userId: user.id, amount: 1, idempotencyKey: nextKey() });
    }

    expect(service.getBalance(user.id)).toBe(999_000);
  });
});
