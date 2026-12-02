import { handle, json } from "@/lib/http";
import { getService } from "@/lib/service";

export function GET(_request: Request, context: { params: Promise<{ reference: string }> }) {
  return handle(async () => {
    const { reference } = await context.params;
    const payment = getService().getPayment(reference);
    if (!payment) return json({ error: "NOT_FOUND", message: `Payment ${reference} does not exist` }, 404);
    return json(payment);
  });
}
