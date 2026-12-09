import { NextResponse } from "next/server";
import { statusFromKind, type AppError } from "@/lib/errors/app-error";
import type { ApiFailure, ApiSuccess } from "@/types/api";

export function apiSuccess<T>(data: T, message?: string, status = 200) {
  const body: ApiSuccess<T> = {
    success: true,
    data,
    ...(message ? { message } : {}),
  };
  return NextResponse.json(body, { status });
}

export function apiFailure(
  code: string,
  status: number,
  options: { message?: string; details?: unknown } = {},
) {
  const body: ApiFailure = {
    success: false,
    error: {
      code,
      ...(options.message ? { message: options.message } : {}),
      ...(options.details !== undefined ? { details: options.details } : {}),
    },
  };
  return NextResponse.json(body, { status });
}

/** Failure envelope from an `AppError`: stable code/kind only, no backend text. */
export function apiError(error: AppError) {
  const body: ApiFailure = { success: false, error: error.toJSON() };
  return NextResponse.json(body, {
    status: error.status || statusFromKind(error.kind),
  });
}
