import { z } from "zod";
import { handle, json } from "@/lib/http";
import { getService } from "@/lib/service";

const body = z.object({
  name: z.string().trim().min(1).max(100),
  balance: z.int().min(0).max(Number.MAX_SAFE_INTEGER),
});

export function POST(request: Request) {
  return handle(async () => {
    const input = body.parse(await request.json());
    return json(getService().createUser(input), 201);
  });
}
