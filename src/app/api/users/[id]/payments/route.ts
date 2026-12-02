import { handle, idParam, json } from "@/lib/http";
import { getService } from "@/lib/service";

export function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const userId = idParam.parse((await context.params).id);
    return json({ userId, payments: getService().listPayments(userId) });
  });
}
