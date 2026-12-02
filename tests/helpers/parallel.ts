import { Worker } from "node:worker_threads";
import type { Payment } from "../../src/lib/payments.ts";

export type PayJob = { userId: number; amount: number; idempotencyKey: string };

// Each batch runs in its own thread with its own database connection.
// All threads are released at the same moment.
export async function runInParallel(dbPath: string, batches: PayJob[][]): Promise<Payment[][]> {
  const gate = new SharedArrayBuffer(4);
  let ready = 0;

  const runs = batches.map(
    (jobs) =>
      new Promise<Payment[]>((resolve, reject) => {
        const worker = new Worker(new URL("./payment-worker.ts", import.meta.url), {
          workerData: { dbPath, jobs, gate },
        });
        worker.on("message", (message: "ready" | Payment[]) => {
          if (message === "ready") {
            ready += 1;
            if (ready === batches.length) {
              Atomics.store(new Int32Array(gate), 0, 1);
              Atomics.notify(new Int32Array(gate), 0);
            }
          } else {
            resolve(message);
          }
        });
        worker.on("error", reject);
      }),
  );

  return Promise.all(runs);
}
