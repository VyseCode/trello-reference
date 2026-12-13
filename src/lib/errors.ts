import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
export const badRequest = (m = "Validation failed", d?: unknown) => new ApiError(400, "VALIDATION", m, d);
export const unauthorized = (m = "Authentication required") => new ApiError(401, "UNAUTHORIZED", m);
export const forbidden = (m = "Forbidden") => new ApiError(403, "FORBIDDEN", m);
export const notFound = (m = "Not found") => new ApiError(404, "NOT_FOUND", m);
export const conflict = (m = "Conflict") => new ApiError(409, "CONFLICT", m);

export function errorResponse(err: unknown) {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { ok: false, error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) } },
      { status: err.status }
    );
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION", message: "Validation failed", details: err.issues } },
      { status: 400 }
    );
  }
  const e = err as { code?: number; name?: string; message?: string };
  if (e?.code === 11000) {
    return NextResponse.json({ ok: false, error: { code: "CONFLICT", message: "Duplicate resource" } }, { status: 409 });
  }
  if (e?.name === "CastError") {
    return NextResponse.json({ ok: false, error: { code: "VALIDATION", message: "Invalid id" } }, { status: 400 });
  }
  console.error("[api]", err);
  return NextResponse.json({ ok: false, error: { code: "INTERNAL", message: "Internal server error" } }, { status: 500 });
}

export function ok(data: unknown, status = 200, meta?: Record<string, unknown>) {
  return NextResponse.json({ ok: true, data, ...(meta ? { meta } : {}) }, { status });
}
