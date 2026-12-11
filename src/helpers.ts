import { z } from 'zod';

const PROTO = Symbol('__proto__');

/** An input map that keeps a `__proto__` key, which a zod record drops, so the API can refuse it. */
export function inputMap<T extends z.ZodTypeAny>(value: T) {
  return z
    .record(
      z.string().transform((key) => (key === '__proto__' ? PROTO : key)),
      value,
    )
    .transform(({ [PROTO]: proto, ...map }) => (proto === undefined ? map : { ...map, ['__proto__']: proto }));
}

export function formatResult(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

/**
 * Builds a CallToolResult with both a textual `content` block (for MCP
 * clients that don't validate against `outputSchema`) and a
 * `structuredContent` payload that the MCP server validates against the
 * tool's `outputSchema`. The cast is safe by construction: every caller
 * passes a value the SDK already typed as a plain JSON object.
 */
export function formatStructuredResult(data: unknown) {
  return { ...formatResult(data), structuredContent: data as Record<string, unknown> };
}

/**
 * Structural narrowing helper for the shape `APIError` exposes from
 * `@nuntly/sdk`. We avoid `instanceof APIError` to keep `helpers.ts`
 * free of a runtime import (this file is bundled by tsup and a value
 * import would force the whole SDK into the MCP bundle even when only
 * the error formatter is reached).
 */
interface ApiErrorShape {
  status?: number;
  message?: string;
  code?: string;
  details?: unknown;
  requestId?: string | null;
  retryAfter?: number | null;
}

function isApiErrorShape(e: unknown): e is ApiErrorShape {
  return typeof e === 'object' && e !== null;
}

export function formatError(error: unknown) {
  const e: ApiErrorShape = isApiErrorShape(error) ? error : {};
  const parts: string[] = [e.message ?? String(error)];
  if (e.status) parts.unshift(`HTTP ${e.status}`);
  // `unknown` is the code of a body that is not the API error JSON: it tells the agent nothing.
  if (e.code && e.code !== 'unknown') parts.push(`code: ${e.code}`);
  if (e.details !== undefined) parts.push(`details: ${JSON.stringify(e.details)}`);
  if (e.requestId) parts.push(`(request: ${e.requestId})`);
  if (e.status === 429 && typeof e.retryAfter === 'number') {
    const seconds = Math.max(1, Math.ceil(e.retryAfter / 1000));
    parts.push(`Retry after ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`);
  }
  return { content: [{ type: 'text' as const, text: parts.join(' - ') }], isError: true };
}
