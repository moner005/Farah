import {
  decodeAccount,
  decodeSession,
  type Credentials,
  type ProfileUpdate,
  type Registration,
} from './authContract';
import { requestJson } from './transport';

export { ApiError, type ApiErrorKind } from './transport';

export type HealthResponse = { status: 'ok' };

export const apiClient = {
  getHealth(signal?: AbortSignal): Promise<HealthResponse> {
    return requestJson<HealthResponse>(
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
      { signal },
    );
  },
  login(credentials: Credentials, signal?: AbortSignal) {
    return requestJson('auth/login', decodeSession, {
      method: 'POST',
      body: credentials,
      signal,
    });
  },
  register(registration: Registration, signal?: AbortSignal) {
    return requestJson('auth/register', decodeSession, {
      method: 'POST',
      body: registration,
      signal,
    });
  },
  getCurrentAccount(accessToken: string, signal?: AbortSignal) {
    return requestJson('auth/me', decodeAccount, { accessToken, signal });
  },
  updateCurrentAccount(
    accessToken: string,
    body: ProfileUpdate,
    signal?: AbortSignal,
  ) {
    return requestJson('auth/me', decodeAccount, {
      method: 'PATCH',
      body,
      accessToken,
      signal,
    });
  },
};
