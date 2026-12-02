import { newIdempotencyKey } from "./api-client.ts";
import { formatFcfa } from "./format.ts";
import type { Translate } from "./i18n/index.ts";
import type { Payment } from "./payments.ts";

export type Outcome = "passed" | "failed" | "skipped";
export type ScenarioResult = { outcome: Outcome; steps: string[] };
export type ScenarioId = "A" | "B" | "C" | "D" | "E" | "F";
export type Scenario = { id: ScenarioId; run: (t: Translate) => Promise<ScenarioResult> };

const jsonHeaders = { "Content-Type": "application/json" };

async function createUser(balance: number) {
  const response = await fetch("/api/users", { method: "POST", headers: jsonHeaders, body: JSON.stringify({ name: "Demo", balance }) });
  return ((await response.json()) as { id: number }).id;
}

async function pay(userId: number, amount: number, key: string, extraHeaders: Record<string, string> = {}) {
  const response = await fetch("/api/payments", {
    method: "POST",
    headers: { ...jsonHeaders, "Idempotency-Key": key, ...extraHeaders },
    body: JSON.stringify({ userId, amount }),
  });
  return { status: response.status, payment: (await response.json()) as Payment };
}

async function balanceOf(userId: number) {
  return ((await (await fetch(`/api/users/${userId}`)).json()) as { balance: number }).balance;
}

async function ledgerIsConsistent() {
  return ((await (await fetch("/api/audit")).json()) as { coherent: boolean }).coherent;
}

// Collects the steps of a scenario and decides the outcome at the end.
function recorder(t: Translate) {
  const steps: string[] = [];
  let allGood = true;
  return {
    check(label: string, good: boolean) {
      steps.push(`${good ? "✓" : "✗"} ${label}`);
      if (!good) allGood = false;
    },
    async finish() {
      const consistent = await ledgerIsConsistent();
      steps.push(`${consistent ? "✓" : "✗"} ${t("demo.audit")}`);
      return { outcome: (allGood && consistent ? "passed" : "failed") as Outcome, steps };
    },
  };
}

export const scenarios: Scenario[] = [
  {
    id: "A",
    async run(t) {
      const r = recorder(t);
      const user = await createUser(100_000);
      const { status, payment } = await pay(user, 30_000, newIdempotencyKey());
      r.check(t("demo.A.paid", { status: payment.status, code: status }), status === 201 && payment.status === "SUCCEEDED");
      const balance = await balanceOf(user);
      r.check(t("demo.A.balance", { amount: formatFcfa(balance) }), balance === 70_000);
      return r.finish();
    },
  },
  {
    id: "B",
    async run(t) {
      const r = recorder(t);
      const user = await createUser(20_000);
      const { status, payment } = await pay(user, 35_000, newIdempotencyKey());
      r.check(t("demo.B.refused", { code: status, reason: String(payment.failureReason) }), status === 422 && payment.failureReason === "INSUFFICIENT_FUNDS");
      const balance = await balanceOf(user);
      r.check(t("demo.B.balance", { amount: formatFcfa(balance) }), balance === 20_000);
      return r.finish();
    },
  },
  {
    id: "C",
    async run(t) {
      const r = recorder(t);
      const user = await createUser(100_000);
      const key = newIdempotencyKey();
      const answers = [];
      for (let i = 0; i < 5; i++) answers.push(await pay(user, 30_000, key));
      const references = new Set(answers.map((answer) => answer.payment.reference));
      r.check(t("demo.C.once", { count: references.size }), references.size === 1);
      const balance = await balanceOf(user);
      r.check(t("demo.C.balance", { amount: formatFcfa(balance) }), balance === 70_000);
      const conflict = await pay(user, 99_000, key);
      r.check(t("demo.C.conflict", { code: conflict.status }), conflict.status === 409);
      return r.finish();
    },
  },
  {
    id: "D",
    async run(t) {
      const r = recorder(t);
      const user = await createUser(100_000);
      const answers = await Promise.all([80_000, 50_000].map((amount) => pay(user, amount, newIdempotencyKey())));
      const winners = answers.filter((answer) => answer.payment.status === "SUCCEEDED");
      r.check(t("demo.D.one", { count: winners.length }), winners.length === 1);
      const balance = await balanceOf(user);
      const expected = 100_000 - (winners[0]?.payment.amount ?? 0);
      r.check(t("demo.D.balance", { amount: formatFcfa(balance) }), balance === expected && balance >= 0);
      return r.finish();
    },
  },
  {
    id: "E",
    async run(t) {
      const config = (await (await fetch("/api/config")).json()) as { chaosEnabled: boolean };
      if (!config.chaosEnabled) return { outcome: "skipped", steps: [t("demo.E.skipped")] };

      const r = recorder(t);
      const user = await createUser(100_000);
      const key = newIdempotencyKey();
      const crashed = await pay(user, 30_000, key, { "X-Simulate-Failure": "after_debit" });
      r.check(t("demo.E.crashed", { reason: String(crashed.payment.failureReason) }), crashed.payment.failureReason === "PROCESSING_ERROR");
      const balance = await balanceOf(user);
      r.check(t("demo.E.rolledBack", { amount: formatFcfa(balance) }), balance === 100_000);
      const retry = await pay(user, 30_000, key);
      r.check(t("demo.E.retry"), retry.payment.reference === crashed.payment.reference && (await balanceOf(user)) === 100_000);
      return r.finish();
    },
  },
  {
    id: "F",
    async run(t) {
      const r = recorder(t);
      const user = await createUser(100_000);
      const answers = await Promise.all(Array.from({ length: 200 }, () => pay(user, 1_000, newIdempotencyKey())));
      const paid = answers.filter((answer) => answer.payment.status === "SUCCEEDED").length;
      r.check(t("demo.F.split", { paid, refused: 200 - paid }), paid === 100);
      const balance = await balanceOf(user);
      r.check(t("demo.F.balance", { amount: formatFcfa(balance) }), balance === 0);
      return r.finish();
    },
  },
];
