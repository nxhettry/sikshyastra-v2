import "server-only";
import { ZodError, type ZodType } from "zod";
import { assertSameOrigin } from "./csrf";
import { isForeignKeyViolation, isUniqueViolation } from "./db-errors";
import { AppError, badRequest, type ErrorCode, payloadTooLarge } from "./errors";
import { logger } from "./logger";
import { type RequestMeta, requestIdFrom, requestMeta } from "./request";

export interface ErrorBody {
  error: { code: ErrorCode; message: string; details?: unknown; requestId: string };
}

const errorJson = (status: number, error: ErrorBody["error"], headers?: Record<string, string>) =>
  Response.json({ error } satisfies ErrorBody, { status, headers });

/** Any thrown value → the API error shape. Unknown errors are logged and never leak internals. */
export const errorResponse = (err: unknown, requestId: string): Response => {
  if (err instanceof AppError) {
    return errorJson(err.status, { code: err.code, message: err.message, details: err.details, requestId }, err.headers);
  }
  if (err instanceof ZodError) {
    return errorJson(422, {
      code: "VALIDATION",
      message: "Some fields are invalid",
      details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      requestId,
    });
  }
  // Database backstops for rules services normally check first.
  if (isUniqueViolation(err)) {
    return errorJson(409, { code: "CONFLICT", message: "This record already exists", requestId });
  }
  if (isForeignKeyViolation(err)) {
    return errorJson(409, { code: "CONFLICT", message: "A linked record is missing or still in use", requestId });
  }
  logger.error({ err, requestId }, "unhandled error");
  return errorJson(500, { code: "INTERNAL", message: "Something went wrong", requestId });
};

export interface HandlerArgs<P> {
  req: Request;
  params: P;
  meta: RequestMeta;
}

export interface HandlerOptions {
  /** Origin check on state-changing requests. Off only for machine clients with their own secret (biometric agent). */
  csrf?: boolean;
}

type RouteParams = Record<string, string | string[]>;

/**
 * The base of every route: request id, CSRF, error mapping and timing. Tenant, session,
 * permission and module checks are layered on top of this as they are built (sections 1.7, 4.x).
 */
export const handler =
  <P extends RouteParams = Record<string, string>>(
    fn: (args: HandlerArgs<P>) => Promise<Response>,
    { csrf = true }: HandlerOptions = {},
  ) =>
  async (req: Request, ctx?: { params: Promise<P> }): Promise<Response> => {
    const requestId = requestIdFrom(req.headers);
    const started = performance.now();
    let res: Response;
    try {
      if (csrf) assertSameOrigin(req);
      const params = ctx ? await ctx.params : ({} as P);
      res = await fn({ req, params, meta: requestMeta(req, requestId) });
    } catch (err) {
      res = errorResponse(err, requestId);
    }
    res.headers.set("x-request-id", requestId);
    logger.debug(
      { requestId, method: req.method, path: new URL(req.url).pathname, status: res.status, ms: Math.round(performance.now() - started) },
      "request",
    );
    return res;
  };

export const DEFAULT_MAX_JSON_BYTES = 1024 * 1024;

/** JSON body against a schema: too large → 413, not JSON → 400, wrong shape → 422. */
export const parseJson = async <T>(req: Request, schema: ZodType<T>, maxBytes = DEFAULT_MAX_JSON_BYTES): Promise<T> => {
  const declared = Number(req.headers.get("content-length"));
  if (declared > maxBytes) throw payloadTooLarge(maxBytes);
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) throw payloadTooLarge(maxBytes);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw badRequest("Request body must be JSON");
  }
  return schema.parse(raw);
};

/** Query string against a schema; repeated keys arrive as arrays. */
export const parseQuery = <T>(req: Request, schema: ZodType<T>): T => {
  const params = new URL(req.url).searchParams;
  const raw: Record<string, string | string[]> = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    raw[key] = values.length > 1 ? values : (values[0] as string);
  }
  return schema.parse(raw);
};

export const json = <T>(data: T, init?: ResponseInit): Response => Response.json(data, init);

export const noContent = (): Response => new Response(null, { status: 204 });
