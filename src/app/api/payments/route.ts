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

export function POST(request: Request) {
  return handle(async () => {
    const input = body.parse(await request.json());
    const idempotencyKey = request.headers.get("Idempotency-Key") ?? "";
    const payment = getService().pay({ ...input, idempotencyKey });
    return json(payment, statusFor(payment));
  });
}
