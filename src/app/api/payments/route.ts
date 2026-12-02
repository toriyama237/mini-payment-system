import { z } from "zod";
import { handle, json } from "@/lib/http";
import { getService } from "@/lib/service";

const body = z.object({
  userId: z.int().positive(),
  amount: z.int().positive().max(Number.MAX_SAFE_INTEGER),
});

// The outcome decides the status code, so a repeated request gets the same code as the first one.
function statusFor(payment: { status: string; failureReason: string | null }) {
  if (payment.status === "SUCCEEDED") return 201;
  return payment.failureReason === "INSUFFICIENT_FUNDS" ? 422 : 500;
}

// Off unless ENABLE_CHAOS=1. Lets the demo crash a payment on purpose to show nothing is left half done.
function requestedFailure(request: Request) {
  const asked = request.headers.get("X-Simulate-Failure") === "after_debit";
  return asked && process.env.ENABLE_CHAOS === "1" ? ("after_debit" as const) : undefined;
}

export function POST(request: Request) {
  return handle(async () => {
    const input = body.parse(await request.json());
    const idempotencyKey = request.headers.get("Idempotency-Key") ?? "";
    const payment = getService().pay({ ...input, idempotencyKey }, { failAt: requestedFailure(request) });
    return json(payment, statusFor(payment));
  });
}
