import { describe, expect, it } from "vitest";
import { createTestService, createUserWithBalance, nextKey } from "./helpers/service.ts";

describe("data integrity", () => {
  it("INT-01: ledger entries cannot be changed or deleted", () => {
    const { db, service } = createTestService();
    createUserWithBalance(service, 1_000);

    expect(() => db.exec("UPDATE ledger_entries SET delta = 5")).toThrow();
    expect(() => db.exec("DELETE FROM ledger_entries")).toThrow();
  });

  it("BR-03: the database itself refuses a negative balance", () => {
    const { db, service } = createTestService();
    const user = createUserWithBalance(service, 1_000);

    expect(() => db.exec(`UPDATE users SET balance = -1 WHERE id = ${user.id}`)).toThrow();
  });

  it("BR-04: the database itself refuses a duplicate reference", () => {
    const { db, service } = createTestService();
    const user = createUserWithBalance(service, 1_000);
    const payment = service.pay({ userId: user.id, amount: 100, idempotencyKey: nextKey() });

    expect(() =>
      db
        .prepare(
          "INSERT INTO payments (reference, user_id, amount, status, idempotency_key, request_hash) VALUES (?, ?, 1, 'PENDING', 'other-key', 'x')",
        )
        .run(payment.reference, user.id),
    ).toThrow();
  });

  it("BR-06: only PENDING can move to SUCCEEDED or FAILED, and no way back", () => {
    const { db, service } = createTestService();
    const user = createUserWithBalance(service, 1_000);
    const payment = service.pay({ userId: user.id, amount: 100, idempotencyKey: nextKey() });

    const change = (status: string) =>
      db.prepare("UPDATE payments SET status = ? WHERE reference = ?").run(status, payment.reference);

    expect(() => change("FAILED")).toThrow();
    expect(() => change("PENDING")).toThrow();
    expect(service.getPayment(payment.reference)?.status).toBe("SUCCEEDED");
  });

  it("INT-02: the audit passes after a mix of payments", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 10_000);
    service.pay({ userId: user.id, amount: 4_000, idempotencyKey: nextKey() });
    service.pay({ userId: user.id, amount: 9_000, idempotencyKey: nextKey() });
    service.pay({ userId: user.id, amount: 6_000, idempotencyKey: nextKey() });

    expect(service.audit()).toEqual({ coherent: true, mismatches: [] });
  });

  it("INT-03: the audit spots a balance that was tampered with", () => {
    const { db, service } = createTestService();
    const user = createUserWithBalance(service, 10_000);
    createUserWithBalance(service, 500);
    db.exec(`UPDATE users SET balance = balance + 1 WHERE id = ${user.id}`);

    const report = service.audit();

    expect(report.coherent).toBe(false);
    expect(report.mismatches).toEqual([{ userId: user.id, stored: 10_001, ledgerTotal: 10_000 }]);
  });

  it("INT-04: each successful payment has exactly one ledger entry, failed ones have none", () => {
    const { service } = createTestService();
    const user = createUserWithBalance(service, 10_000);
    const ok = service.pay({ userId: user.id, amount: 3_000, idempotencyKey: nextKey() });
    const failed = service.pay({ userId: user.id, amount: 50_000, idempotencyKey: nextKey() });

    const ledger = service.getLedger(user.id);

    expect(ledger.filter((entry) => entry.paymentReference === ok.reference)).toHaveLength(1);
    expect(ledger.filter((entry) => entry.paymentReference === failed.reference)).toHaveLength(0);
  });
});
