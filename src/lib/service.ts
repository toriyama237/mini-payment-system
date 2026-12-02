import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { openDatabase } from "./db.ts";
import { createPaymentService, type PaymentService } from "./payments.ts";

// Keep one service per process, even when the dev server reloads modules.
const globalForService = globalThis as { paymentService?: PaymentService };

export function getService(): PaymentService {
  if (!globalForService.paymentService) {
    const path = process.env.DATABASE_PATH ?? "data/payments.db";
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    globalForService.paymentService = createPaymentService(openDatabase(path));
  }
  return globalForService.paymentService;
}
