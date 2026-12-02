import { newIdempotencyKey } from "./api-client.ts";
import type { Payment } from "./payments.ts";

export type Outcome = "passed" | "failed" | "skipped";
export type ScenarioResult = { outcome: Outcome; steps: string[] };
export type Scenario = { id: string; title: string; description: string; run: () => Promise<ScenarioResult> };

const jsonHeaders = { "Content-Type": "application/json" };
const fcfa = (amount: number) => `${amount.toLocaleString("fr-FR")} FCFA`;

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
function recorder() {
  const steps: string[] = [];
  let allGood = true;
  return {
    check(label: string, good: boolean) {
      steps.push(`${good ? "✓" : "✗"} ${label}`);
      if (!good) allGood = false;
    },
    async finish() {
      const consistent = await ledgerIsConsistent();
      steps.push(`${consistent ? "✓" : "✗"} The audit finds the ledger consistent`);
      return { outcome: (allGood && consistent ? "passed" : "failed") as Outcome, steps };
    },
  };
}

export const scenarios: Scenario[] = [
  {
    id: "A",
    title: "Normal payment",
    description: "A user with 100 000 FCFA pays 30 000 FCFA.",
    async run() {
      const r = recorder();
      const user = await createUser(100_000);
      const { status, payment } = await pay(user, 30_000, newIdempotencyKey());
      r.check(`Payment ${payment.status} with HTTP ${status}`, status === 201 && payment.status === "SUCCEEDED");
      const balance = await balanceOf(user);
      r.check(`Balance is now ${fcfa(balance)}`, balance === 70_000);
      return r.finish();
    },
  },
  {
    id: "B",
    title: "Insufficient funds",
    description: "A user with 20 000 FCFA tries to pay 35 000 FCFA.",
    async run() {
      const r = recorder();
      const user = await createUser(20_000);
      const { status, payment } = await pay(user, 35_000, newIdempotencyKey());
      r.check(`Refused with HTTP ${status}: ${payment.failureReason}`, status === 422 && payment.failureReason === "INSUFFICIENT_FUNDS");
      const balance = await balanceOf(user);
      r.check(`Balance untouched: ${fcfa(balance)}`, balance === 20_000);
      return r.finish();
    },
  },
  {
    id: "C",
    title: "Repeated request",
    description: "The same payment request is sent 5 times.",
    async run() {
      const r = recorder();
      const user = await createUser(100_000);
      const key = newIdempotencyKey();
      const answers = [];
      for (let i = 0; i < 5; i++) answers.push(await pay(user, 30_000, key));
      const references = new Set(answers.map((answer) => answer.payment.reference));
      r.check(`5 requests, ${references.size} payment`, references.size === 1);
      const balance = await balanceOf(user);
      r.check(`Debited once: balance is ${fcfa(balance)}`, balance === 70_000);
      const conflict = await pay(user, 99_000, key);
      r.check(`Same key with another amount is refused (HTTP ${conflict.status})`, conflict.status === 409);
      return r.finish();
    },
  },
  {
    id: "D",
    title: "Simultaneous requests",
    description: "A user with 100 000 FCFA receives 80 000 and 50 000 FCFA at the same moment.",
    async run() {
      const r = recorder();
      const user = await createUser(100_000);
      const answers = await Promise.all([80_000, 50_000].map((amount) => pay(user, amount, newIdempotencyKey())));
      const winners = answers.filter((answer) => answer.payment.status === "SUCCEEDED");
      r.check(`Exactly one payment went through (${winners.length})`, winners.length === 1);
      const balance = await balanceOf(user);
      const expected = 100_000 - (winners[0]?.payment.amount ?? 0);
      r.check(`Balance is ${fcfa(balance)}, never negative`, balance === expected && balance >= 0);
      return r.finish();
    },
  },
  {
    id: "E",
    title: "Crash during processing",
    description: "The server fails right after the debit. Nothing may be left half done.",
    async run() {
      const config = (await (await fetch("/api/config")).json()) as { chaosEnabled: boolean };
      if (!config.chaosEnabled) {
        return { outcome: "skipped", steps: ["This scenario needs development mode. Start the app with npm run dev."] };
      }
      const r = recorder();
      const user = await createUser(100_000);
      const key = newIdempotencyKey();
      const crashed = await pay(user, 30_000, key, { "X-Simulate-Failure": "after_debit" });
      r.check(`The payment failed on purpose: ${crashed.payment.failureReason}`, crashed.payment.failureReason === "PROCESSING_ERROR");
      const balance = await balanceOf(user);
      r.check(`The debit was rolled back: balance is ${fcfa(balance)}`, balance === 100_000);
      const retry = await pay(user, 30_000, key);
      r.check("Retrying the same request does not debit again", retry.payment.reference === crashed.payment.reference && (await balanceOf(user)) === 100_000);
      return r.finish();
    },
  },
  {
    id: "F",
    title: "200 payments at once",
    description: "200 payments of 1 000 FCFA hit an account holding 100 000 FCFA.",
    async run() {
      const r = recorder();
      const user = await createUser(100_000);
      const answers = await Promise.all(Array.from({ length: 200 }, () => pay(user, 1_000, newIdempotencyKey())));
      const paid = answers.filter((answer) => answer.payment.status === "SUCCEEDED").length;
      r.check(`${paid} succeeded, ${200 - paid} refused`, paid === 100);
      const balance = await balanceOf(user);
      r.check(`Balance is exactly ${fcfa(balance)}`, balance === 0);
      return r.finish();
    },
  },
];
