import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "../src/lib/db.ts";
import { createPaymentService, type PaymentService } from "../src/lib/payments.ts";
import { runInParallel, type PayJob } from "./helpers/parallel.ts";

// These tests use real threads, each with its own connection to the same database file.
describe("concurrent payments", () => {
  let workDir: string;
  let dbPath: string;
  let service: PaymentService;

  beforeEach(() => {
    workDir = mkdtempSync(join(tmpdir(), "payment-test-"));
    dbPath = join(workDir, "payments.db");
    service = createPaymentService(openDatabase(dbPath));
  });

  afterEach(() => {
    rmSync(workDir, { recursive: true, force: true });
  });

  it("SCN-D: 80 000 and 50 000 against 100 000, only one can win", async () => {
    const user = service.createUser({ name: "Awa", balance: 100_000 });
    const job = (amount: number, key: string): PayJob => ({ userId: user.id, amount, idempotencyKey: key });

    const results = (await runInParallel(dbPath, [[job(80_000, "a")], [job(50_000, "b")]])).flat();

    const winners = results.filter((payment) => payment.status === "SUCCEEDED");
    const losers = results.filter((payment) => payment.status === "FAILED");
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);
    expect(losers[0]?.failureReason).toBe("INSUFFICIENT_FUNDS");
    expect(service.getBalance(user.id)).toBe(100_000 - (winners[0]?.amount ?? 0));
    expect(service.audit().coherent).toBe(true);
  });

  it("SCN-D2: 200 payments of 1 000 against 100 000, exactly 100 go through", async () => {
    const user = service.createUser({ name: "Awa", balance: 100_000 });
    const batches = Array.from({ length: 8 }, (_, worker) =>
      Array.from({ length: 25 }, (_, i) => ({
        userId: user.id,
        amount: 1_000,
        idempotencyKey: `w${worker}-p${i}`,
      })),
    );

    const results = (await runInParallel(dbPath, batches)).flat();

    expect(results).toHaveLength(200);
    expect(results.filter((payment) => payment.status === "SUCCEEDED")).toHaveLength(100);
    expect(results.filter((payment) => payment.status === "FAILED")).toHaveLength(100);
    expect(new Set(results.map((payment) => payment.reference)).size).toBe(200);
    expect(service.getBalance(user.id)).toBe(0);
    expect(service.audit().coherent).toBe(true);
  }, 60_000);

  it("SCN-D3: the same key sent 50 times at once is a single payment", async () => {
    const user = service.createUser({ name: "Awa", balance: 100_000 });
    const job = { userId: user.id, amount: 10_000, idempotencyKey: "same-key" };
    const batches = Array.from({ length: 10 }, () => Array.from({ length: 5 }, () => job));

    const results = (await runInParallel(dbPath, batches)).flat();

    expect(results).toHaveLength(50);
    for (const payment of results) expect(payment).toEqual(results[0]);
    expect(service.getBalance(user.id)).toBe(90_000);
    expect(service.getLedger(user.id)).toHaveLength(2);
  }, 60_000);
});
