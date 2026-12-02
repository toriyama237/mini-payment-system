import { openDatabase } from "../../src/lib/db.ts";
import {
  createPaymentService,
  type PaymentService,
  type ServiceOptions,
} from "../../src/lib/payments.ts";

export function createTestService(options?: ServiceOptions) {
  const db = openDatabase();
  return { db, service: createPaymentService(db, options) };
}

export function createUserWithBalance(service: PaymentService, balance: number) {
  return service.createUser({ name: "Awa", balance });
}

let counter = 0;
export function nextKey() {
  counter += 1;
  return `key-${counter}`;
}
