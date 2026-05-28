import { CORS_HEADERS } from './cors.ts';

/** JSON response with CORS headers. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'content-type': 'application/json' },
  });
}

/** Reply to a CORS preflight (OPTIONS) request. */
export function corsPreflight(): Response {
  return new Response('ok', { headers: CORS_HEADERS });
}
