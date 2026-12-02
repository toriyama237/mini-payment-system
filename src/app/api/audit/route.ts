import { handle, json } from "@/lib/http";
import { getService } from "@/lib/service";

export function GET() {
  return handle(() => json(getService().audit()));
}
