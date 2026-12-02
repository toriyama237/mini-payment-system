import { createHash, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { IdempotencyConflictError, NotFoundError, ValidationError } from "./errors.ts";

export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED";

export type Payment = {
  reference: string;
  userId: number;
  amount: number;
  status: PaymentStatus;
  failureReason: string | null;
  createdAt: string;
};

export type User = { id: number; name: string; balance: number; createdAt: string };

export type ServiceOptions = {
  // Test hook: crash in the middle of a payment to prove nothing is left half done.
  failAt?: "after_debit";
};

type PaymentRow = {
  id: number;
  reference: string;
  user_id: number;
  amount: number;
  status: PaymentStatus;
  failure_reason: string | null;
  request_hash: string;
  created_at: string;
};

type UserRow = { id: number; name: string; balance: number; created_at: string };

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function toPayment(row: PaymentRow): Payment {
  return {
    reference: row.reference,
    userId: row.user_id,
    amount: row.amount,
    status: row.status,
    failureReason: row.failure_reason,
    createdAt: row.created_at,
  };
}

export function createPaymentService(db: DatabaseSync, options: ServiceOptions = {}) {
  // BEGIN IMMEDIATE takes the write lock up front, so two payments never interleave.
  function inTransaction<T>(work: () => T): T {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = work();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  function findUser(userId: number) {
    const row = db.prepare("SELECT id, name, balance, created_at FROM users WHERE id = ?").get(userId);
    return row as UserRow | undefined;
  }

  function requireUser(userId: number) {
    const user = findUser(userId);
    if (!user) throw new NotFoundError(`User ${userId} does not exist`);
    return user;
  }

  function createUser(input: { name: string; balance: number }): User {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (name === "" || name.length > 100) throw new ValidationError("name must be 1 to 100 characters");
    if (!Number.isSafeInteger(input.balance) || input.balance < 0) {
      throw new ValidationError("balance must be a whole number of FCFA, zero or more");
    }

    return inTransaction(() => {
      const { lastInsertRowid } = db
        .prepare("INSERT INTO users (name, balance) VALUES (?, ?)")
        .run(name, input.balance);
      const id = Number(lastInsertRowid);
      if (input.balance > 0) {
        db.prepare("INSERT INTO ledger_entries (user_id, delta) VALUES (?, ?)").run(id, input.balance);
      }
      return getUser(id);
    });
  }

  function getUser(userId: number): User {
    const row = requireUser(userId);
    return { id: row.id, name: row.name, balance: row.balance, createdAt: row.created_at };
  }

  function getBalance(userId: number): number {
    return requireUser(userId).balance;
  }

  function pay(
    input: { userId: number; amount: number; idempotencyKey: string },
    hooks: Pick<ServiceOptions, "failAt"> = {},
  ): Payment {
    const { userId, amount, idempotencyKey } = input;
    if (!isPositiveSafeInteger(userId)) throw new ValidationError("userId must be a positive whole number");
    if (!isPositiveSafeInteger(amount)) throw new ValidationError("amount must be a positive whole number of FCFA");
    if (typeof idempotencyKey !== "string" || idempotencyKey === "" || idempotencyKey.length > 255) {
      throw new ValidationError("idempotencyKey must be 1 to 255 characters");
    }

    const requestHash = createHash("sha256").update(`${userId}:${amount}`).digest("hex");

    return inTransaction(() => {
      const previous = db
        .prepare("SELECT * FROM payments WHERE idempotency_key = ?")
        .get(idempotencyKey) as PaymentRow | undefined;
      if (previous) {
        if (previous.request_hash !== requestHash) {
          throw new IdempotencyConflictError("this idempotency key was already used for a different request");
        }
        return toPayment(previous);
      }

      requireUser(userId);

      const { lastInsertRowid } = db
        .prepare(
          "INSERT INTO payments (reference, user_id, amount, status, idempotency_key, request_hash) VALUES (?, ?, ?, 'PENDING', ?, ?)",
        )
        .run(`PAY-${randomUUID()}`, userId, amount, idempotencyKey, requestHash);
      const paymentId = Number(lastInsertRowid);

      const setOutcome = (status: PaymentStatus, reason: string | null) =>
        db.prepare("UPDATE payments SET status = ?, failure_reason = ? WHERE id = ?").run(status, reason, paymentId);

      // Everything between the savepoint and the outcome is undone if anything goes wrong.
      db.exec("SAVEPOINT processing");
      try {
        // The balance check and the debit are a single statement, so there is no gap to slip into.
        const debit = db
          .prepare("UPDATE users SET balance = balance - ? WHERE id = ? AND balance >= ?")
          .run(amount, userId, amount);

        if (Number(debit.changes) === 0) {
          setOutcome("FAILED", "INSUFFICIENT_FUNDS");
        } else {
          db.prepare("INSERT INTO ledger_entries (user_id, payment_id, delta) VALUES (?, ?, ?)").run(
            userId,
            paymentId,
            -amount,
          );
          if ((hooks.failAt ?? options.failAt) === "after_debit") throw new Error("simulated failure after the debit");
          setOutcome("SUCCEEDED", null);
        }
        db.exec("RELEASE processing");
      } catch (error) {
        console.error("payment processing failed, rolling back", error);
        db.exec("ROLLBACK TO processing");
        db.exec("RELEASE processing");
        setOutcome("FAILED", "PROCESSING_ERROR");
      }

      return toPayment(db.prepare("SELECT * FROM payments WHERE id = ?").get(paymentId) as PaymentRow);
    });
  }

  function getPayment(reference: string): Payment | null {
    const row = db.prepare("SELECT * FROM payments WHERE reference = ?").get(reference) as PaymentRow | undefined;
    return row ? toPayment(row) : null;
  }

  function listPayments(userId: number): Payment[] {
    requireUser(userId);
    const rows = db.prepare("SELECT * FROM payments WHERE user_id = ? ORDER BY id DESC").all(userId);
    return (rows as PaymentRow[]).map(toPayment);
  }

  function getLedger(userId: number) {
    requireUser(userId);
    const rows = db
      .prepare(
        `SELECT l.delta AS delta, p.reference AS reference
           FROM ledger_entries l LEFT JOIN payments p ON p.id = l.payment_id
          WHERE l.user_id = ? ORDER BY l.id`,
      )
      .all(userId) as { delta: number; reference: string | null }[];
    return rows.map((row) => ({ delta: row.delta, paymentReference: row.reference }));
  }

  // Every stored balance must equal the sum of that user's ledger entries.
  function audit() {
    const rows = db
      .prepare(
        `SELECT u.id AS userId, u.balance AS stored, COALESCE(SUM(l.delta), 0) AS ledgerTotal
           FROM users u LEFT JOIN ledger_entries l ON l.user_id = u.id
          GROUP BY u.id HAVING u.balance <> COALESCE(SUM(l.delta), 0)
          ORDER BY u.id`,
      )
      .all() as { userId: number; stored: number; ledgerTotal: number }[];
    return { coherent: rows.length === 0, mismatches: rows };
  }

  return { createUser, getUser, getBalance, pay, getPayment, listPayments, getLedger, audit };
}

export type PaymentService = ReturnType<typeof createPaymentService>;
