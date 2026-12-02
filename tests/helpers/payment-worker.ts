import { parentPort, workerData } from "node:worker_threads";
import { openDatabase } from "../../src/lib/db.ts";
import { createPaymentService } from "../../src/lib/payments.ts";
import type { PayJob } from "./parallel.ts";

const { dbPath, jobs, gate } = workerData as { dbPath: string; jobs: PayJob[]; gate: SharedArrayBuffer };
const service = createPaymentService(openDatabase(dbPath));

parentPort?.postMessage("ready");
// Wait here until every worker is ready, so the payments really start together.
Atomics.wait(new Int32Array(gate), 0, 0);
parentPort?.postMessage(jobs.map((job) => service.pay(job)));
