export class ValidationError extends Error {
  name = "ValidationError";
}

export class NotFoundError extends Error {
  name = "NotFoundError";
}

export class IdempotencyConflictError extends Error {
  name = "IdempotencyConflictError";
}
