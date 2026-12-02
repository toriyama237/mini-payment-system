import { handle, idParam, json } from "@/lib/http";
import { getService } from "@/lib/service";

export function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await context.params;
    return json(getService().getUser(idParam.parse(id)));
  });
}
