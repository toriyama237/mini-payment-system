import { z } from "zod";
import { IdempotencyConflictError, NotFoundError, ValidationError } from "./errors.ts";

export function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

// Turns what the service throws into a clean JSON answer. Unknown errors stay private.
export async function handle(work: () => Promise<Response> | Response) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof z.ZodError) {
      return json({ error: "VALIDATION_ERROR", message: "The request is not valid", issues: error.issues }, 400);
    }
    if (error instanceof ValidationError) return json({ error: "VALIDATION_ERROR", message: error.message }, 400);
    if (error instanceof NotFoundError) return json({ error: "NOT_FOUND", message: error.message }, 404);
    if (error instanceof IdempotencyConflictError) return json({ error: "IDEMPOTENCY_CONFLICT", message: error.message }, 409);
    if (error instanceof SyntaxError) return json({ error: "VALIDATION_ERROR", message: "The body must be valid JSON" }, 400);
    console.error("unexpected error", error);
    return json({ error: "INTERNAL_ERROR", message: "Something went wrong" }, 500);
  }
}

export const idParam = z.coerce.number().int().positive();
