import "server-only";
import { NextResponse } from "next/server";
import { ZodType } from "zod";
import { AppError, badRequest, toAppError, zodToFieldErrors } from "./errors";
import { logger } from "./logger";

export type ApiBody = { message?: string; fieldErrors?: Record<string, string> } & Record<string, unknown>;

export const ok = <T extends object>(data: T, status = 200) => NextResponse.json(data, { status });
export const created = <T extends object>(data: T) => NextResponse.json(data, { status: 201 });

export function errorResponse(e: unknown): NextResponse {
  const err = toAppError(e);
  if (err.status >= 500) logger.error("api.unhandled", e);
  const body: ApiBody = { message: err.message };
  if (err.fieldErrors) body.fieldErrors = err.fieldErrors;
  return NextResponse.json(body, { status: err.status });
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wraps a route handler: any thrown error becomes a Persian JSON response. */
export function handle<C>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

/** Reads a JSON body and validates it with a zod schema (400 with field errors on failure). */
export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw badRequest("بدنه‌ی درخواست معتبر نیست");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw badRequest("اطلاعات وارد شده معتبر نیست", zodToFieldErrors(parsed.error));
  return parsed.data;
}

export function parseQuery<T>(req: Request, schema: ZodType<T>): T {
  const params = Object.fromEntries(new URL(req.url).searchParams.entries());
  const parsed = schema.safeParse(params);
  if (!parsed.success) throw badRequest("پارامترهای درخواست معتبر نیست", zodToFieldErrors(parsed.error));
  return parsed.data;
}

export { AppError };
