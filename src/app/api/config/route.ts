import { json } from "@/lib/http";

export function GET() {
  return json({ chaosEnabled: process.env.ENABLE_CHAOS === "1" });
}
