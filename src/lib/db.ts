import { DatabaseSync } from "node:sqlite";

// The rules that must always hold live here, in the database, so no code path can break them.
const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    balance    INTEGER NOT NULL CHECK (balance >= 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS payments (
    id              INTEGER PRIMARY KEY,
    reference       TEXT NOT NULL UNIQUE,
    user_id         INTEGER NOT NULL REFERENCES users (id),
    amount          INTEGER NOT NULL CHECK (amount > 0),
    status          TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED')),
    failure_reason  TEXT,
    idempotency_key TEXT NOT NULL UNIQUE,
    request_hash    TEXT NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS ledger_entries (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users (id),
    payment_id INTEGER REFERENCES payments (id),
    delta      INTEGER NOT NULL CHECK (delta <> 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE UNIQUE INDEX IF NOT EXISTS ledger_one_entry_per_payment
    ON ledger_entries (payment_id) WHERE payment_id IS NOT NULL;

  CREATE TRIGGER IF NOT EXISTS ledger_no_update BEFORE UPDATE ON ledger_entries
  BEGIN SELECT RAISE(ABORT, 'ledger entries are append-only'); END;

  CREATE TRIGGER IF NOT EXISTS ledger_no_delete BEFORE DELETE ON ledger_entries
  BEGIN SELECT RAISE(ABORT, 'ledger entries are append-only'); END;

  CREATE TRIGGER IF NOT EXISTS payment_status_flow BEFORE UPDATE OF status ON payments
  WHEN NOT (OLD.status = 'PENDING' AND NEW.status IN ('SUCCEEDED', 'FAILED'))
  BEGIN SELECT RAISE(ABORT, 'a payment can only move from PENDING to SUCCEEDED or FAILED'); END;
`;

export function openDatabase(path = ":memory:") {
  const db = new DatabaseSync(path);
  // Set first, so a connection that has to wait for another one does not give up at once.
  db.exec("PRAGMA busy_timeout = 5000");
  db.exec("PRAGMA foreign_keys = ON");
  if (path !== ":memory:") db.exec("PRAGMA journal_mode = WAL");
  db.exec(schema);
  return db;
}
