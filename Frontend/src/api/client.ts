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

async function get<T>(
  path: string,
  decode: (body: unknown) => T | undefined,
  signal?: AbortSignal,
): Promise<T> {
  const url = endpointUrl(path);
  try {
    const response = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    const rawBody = await response.text();
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      // HTTP status still determines the error for non-JSON error responses.
    }

    if (!response.ok) throw responseError(response.status, body);

    const result = decode(body);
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

export type HealthResponse = { status: 'ok' };

export const apiClient = {
  getHealth(signal?: AbortSignal): Promise<HealthResponse> {
    return get<HealthResponse>(
      'health',
      (body) => {
        if (
          typeof body === 'object' &&
          body !== null &&
          'status' in body &&
          body.status === 'ok'
        ) {
          return { status: body.status };
        }
      },
      signal,
    );
  },
};
