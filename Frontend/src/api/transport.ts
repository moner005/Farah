export type ApiErrorKind =
  | 'configuration'
  | 'cancelled'
  | 'network'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'http'
  | 'invalid-response';

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status?: number,
    readonly details: readonly string[] = [],
    options?: ErrorOptions,
  ) {
    super(kind, options);
    this.name = 'ApiError';
  }
}

function responseError(status: number, body: unknown) {
  const kind =
    status === 400 || status === 422
      ? 'validation'
      : status === 401
        ? 'unauthorized'
        : status === 403
          ? 'forbidden'
          : 'http';

  const message =
    typeof body === 'object' && body !== null && 'message' in body
      ? body.message
      : undefined;
  const details =
    kind !== 'validation'
      ? []
      : Array.isArray(message)
        ? message.filter((item): item is string => typeof item === 'string')
        : typeof message === 'string'
          ? [message]
          : [];

  return new ApiError(kind, status, details);
}

function endpointUrl(path: string): URL {
  const base = import.meta.env.VITE_API_BASE_URL?.trim();
  if (!base) throw new ApiError('configuration');

  try {
    const url = new URL(base, window.location.origin);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      throw new ApiError('configuration');
    }
    url.pathname = `${url.pathname.replace(/\/+$/, '')}/${path}`;
    return url;
  } catch (cause) {
    if (cause instanceof ApiError) throw cause;
    throw new ApiError('configuration', undefined, [], { cause });
  }
}

type RequestOptions = {
  signal?: AbortSignal;
  accessToken?: string;
  idempotencyKey?: string;
  searchParams?: URLSearchParams;
} & (
  | { method?: 'GET'; body?: never }
  | { method: 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: object }
);

export async function requestJson<T>(
  path: string,
  decode: (body: unknown) => T | undefined,
  {
    signal,
    body,
    accessToken,
    idempotencyKey,
    searchParams,
    method = 'GET',
  }: RequestOptions,
): Promise<T> {
  const url = endpointUrl(path);
  if (searchParams) url.search = searchParams.toString();
  try {
    const headers = new Headers({ Accept: 'application/json' });
    if (body) headers.set('Content-Type', 'application/json');
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
    const response = await fetch(url, {
      method,
      body: body ? JSON.stringify(body) : undefined,
      signal,
      headers,
      cache: 'no-store',
      redirect: 'error',
    });
    const rawBody = await response.text();
    let responseBody: unknown;
    try {
      responseBody = JSON.parse(rawBody);
    } catch {
      // HTTP status still determines the error for non-JSON error responses.
    }

    if (!response.ok) throw responseError(response.status, responseBody);

    const result = decode(responseBody);
    if (result === undefined)
      throw new ApiError('invalid-response', response.status);
    return result;
  } catch (cause) {
    if (signal?.aborted)
      throw new ApiError('cancelled', undefined, [], { cause });
    if (cause instanceof ApiError) throw cause;
    throw new ApiError('network', undefined, [], { cause });
  }
}
