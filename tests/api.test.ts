import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as getAudit } from "@/app/api/audit/route";
import { GET as getPayment } from "@/app/api/payments/[reference]/route";
import { POST as postPayment } from "@/app/api/payments/route";
import { GET as getBalance } from "@/app/api/users/[id]/balance/route";
import { GET as getHistory } from "@/app/api/users/[id]/payments/route";
import { GET as getUser } from "@/app/api/users/[id]/route";
import { POST as postUser } from "@/app/api/users/route";

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const get = () => new Request("http://localhost/api");
const withId = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

async function newUser(balance: number) {
  const response = await postUser(post({ name: "Awa", balance }));
  return (await response.json()) as { id: number };
}

async function pay(userId: number, amount: number, key: string) {
  return postPayment(post({ userId, amount }, { "Idempotency-Key": key }));
}

describe("HTTP API", () => {
  it("creates a user and reads the balance back", async () => {
    const created = await postUser(post({ name: "Awa", balance: 100_000 }));
    const user = await created.json();

    expect(created.status).toBe(201);
    expect(user).toMatchObject({ name: "Awa", balance: 100_000 });
    expect(await (await getBalance(get(), withId(user.id))).json()).toEqual({ userId: user.id, balance: 100_000 });
    expect((await getUser(get(), withId(user.id))).status).toBe(200);
  });

  it("SCN-A: a payment answers 201 and updates the balance", async () => {
    const { id } = await newUser(100_000);

    const response = await pay(id, 30_000, "api-a");

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ status: "SUCCEEDED", amount: 30_000 });
    expect(await (await getBalance(get(), withId(id))).json()).toEqual({ userId: id, balance: 70_000 });
  });

  it("SCN-B: insufficient funds answers 422 and says why", async () => {
    const { id } = await newUser(20_000);

    const response = await pay(id, 35_000, "api-b");

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ status: "FAILED", failureReason: "INSUFFICIENT_FUNDS" });
  });

  it("SCN-C: the same request twice gives the same answer and one debit", async () => {
    const { id } = await newUser(100_000);

    const first = await pay(id, 30_000, "api-c");
    const second = await pay(id, 30_000, "api-c");

    expect(second.status).toBe(first.status);
    expect(await second.json()).toEqual(await first.json());
    expect(await (await getBalance(get(), withId(id))).json()).toEqual({ userId: id, balance: 70_000 });
  });

  it("SCN-C2: the same key with another amount answers 409", async () => {
    const { id } = await newUser(100_000);
    await pay(id, 10_000, "api-c2");

    const response = await pay(id, 20_000, "api-c2");

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: "IDEMPOTENCY_CONFLICT" });
  });

  it("FUN-05 and FUN-06: finds a payment and lists the history", async () => {
    const { id } = await newUser(10_000);
    const payment = await (await pay(id, 500, "api-h")).json();

    const found = await getPayment(get(), { params: Promise.resolve({ reference: payment.reference }) });
    const history = await (await getHistory(get(), withId(id))).json();

    expect(await found.json()).toEqual(payment);
    expect(history.payments).toEqual([payment]);
  });

  it("answers 404 for what does not exist", async () => {
    expect((await getBalance(get(), withId(99_999))).status).toBe(404);
    expect((await getHistory(get(), withId(99_999))).status).toBe(404);
    expect((await pay(99_999, 100, "api-404")).status).toBe(404);
    expect((await getPayment(get(), { params: Promise.resolve({ reference: "PAY-nope" }) })).status).toBe(404);
  });

  it.each([
    ["negative balance", { name: "Awa", balance: -5 }],
    ["fractional balance", { name: "Awa", balance: 1.5 }],
    ["missing name", { balance: 10 }],
    ["not JSON", "{oops"],
  ])("FUN-02: creating a user with %s answers 400", async (_label, body) => {
    const response = await postUser(post(body));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "VALIDATION_ERROR" });
  });

  it("FUN-07: bad payment input answers 400", async () => {
    const { id } = await newUser(10_000);

    expect((await pay(id, 0, "api-v1")).status).toBe(400);
    expect((await pay(id, 10.5, "api-v2")).status).toBe(400);
    expect((await postPayment(post({ userId: id, amount: 100 }))).status).toBe(400);
    expect((await getBalance(get(), withId("abc"))).status).toBe(400);
  });

  it("INT-02: the audit endpoint reports a coherent system", async () => {
    const response = await getAudit();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ coherent: true, mismatches: [] });
  });

  describe("crash simulation", () => {
    afterEach(() => vi.unstubAllEnvs());

    const crashing = (userId: number, key: string) =>
      postPayment(post({ userId, amount: 30_000 }, { "Idempotency-Key": key, "X-Simulate-Failure": "after_debit" }));

    it("is ignored unless it is switched on", async () => {
      const { id } = await newUser(100_000);

      const response = await crashing(id, "chaos-off");

      expect(response.status).toBe(201);
    });

    it("rolls everything back when it is switched on", async () => {
      vi.stubEnv("ENABLE_CHAOS", "1");
      const { id } = await newUser(100_000);

      const response = await crashing(id, "chaos-on");

      expect(response.status).toBe(500);
      expect(await response.json()).toMatchObject({ status: "FAILED", failureReason: "PROCESSING_ERROR" });
      expect(await (await getBalance(get(), withId(id))).json()).toEqual({ userId: id, balance: 100_000 });
    });
  });
});
