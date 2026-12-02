import { describe, expect, it } from "vitest";
import { createPaymentService } from "../src/lib/payments.ts";
import { createTestService, createUserWithBalance } from "./helpers/service.ts";

describe("failure during processing", () => {
  it("SCN-E: a crash after the debit is rolled back completely", () => {
    const { service } = createTestService({ failAt: "after_debit" });
    const user = createUserWithBalance(service, 100_000);

    const payment = service.pay({ userId: user.id, amount: 30_000, idempotencyKey: "order-50" });

    expect(payment.status).toBe("FAILED");
    expect(payment.failureReason).toBe("PROCESSING_ERROR");
    expect(service.getBalance(user.id)).toBe(100_000);
    expect(service.getLedger(user.id)).toHaveLength(1);
    expect(service.audit().coherent).toBe(true);
    expect(service.getPayment(payment.reference)).toEqual(payment);
  });

  it("SCN-E2: retrying after the crash never debits twice", () => {
    const { db, service } = createTestService({ failAt: "after_debit" });
    const user = createUserWithBalance(service, 100_000);
    const request = { userId: user.id, amount: 30_000, idempotencyKey: "order-51" };
    const failed = service.pay(request);

    const healthy = createPaymentService(db);
    const retry = healthy.pay(request);

    expect(retry).toEqual(failed);
    expect(healthy.getBalance(user.id)).toBe(100_000);

    // A new key is a new payment, and it goes through.
    const fresh = healthy.pay({ ...request, idempotencyKey: "order-51-retry" });
    expect(fresh.status).toBe("SUCCEEDED");
    expect(healthy.getBalance(user.id)).toBe(70_000);
  });
});
