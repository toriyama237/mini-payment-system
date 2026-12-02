import type { Translate } from "./i18n/index.ts";
import type { Payment, User } from "./payments.ts";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = "ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<{ status: number; body: T }> {
  const response = await fetch(path, init);
  const body = await response.json();
  return { status: response.status, body };
}

function fail(status: number, body: unknown): never {
  const { message = "Something went wrong", error = "ERROR" } = body as { message?: string; error?: string };
  throw new ApiError(status, message, error);
}

async function ok<T>(path: string, init?: RequestInit) {
  const { status, body } = await call<T>(path, init);
  if (status >= 400) fail(status, body);
  return body;
}

export const api = {
  createUser: (name: string, balance: number) =>
    ok<User>("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, balance }),
    }),

  getUser: (id: number) => ok<User>(`/api/users/${id}`),

  listPayments: async (id: number) => (await ok<{ payments: Payment[] }>(`/api/users/${id}/payments`)).payments,

  audit: () => ok<{ coherent: boolean }>("/api/audit"),

  // A refused payment (not enough money) still comes back as a payment, so it is returned, not thrown.
  async pay(userId: number, amount: number, idempotencyKey: string): Promise<Payment> {
    const { status, body } = await call<Payment | { message?: string }>("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ userId, amount }),
    });
    if ("reference" in body) return body;
    return fail(status, body);
  },
};

export function newIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// The server answers in English. The messages a person is likely to meet are translated here.
export function describeError(error: unknown, t: Translate, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  if (error.code === "NOT_FOUND") return t("error.notFound");
  if (error.code === "IDEMPOTENCY_CONFLICT") return t("error.conflict");
  return error.message;
}
