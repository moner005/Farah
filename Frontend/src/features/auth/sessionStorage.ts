const storageKey = 'farah.session';

export type SavedSession = { accessToken: string; expiresAt: number };

export function readSession(): SavedSession | null {
  try {
    const stored = window.sessionStorage.getItem(storageKey);
    if (!stored) return null;
    const value: unknown = JSON.parse(stored);
    if (
      typeof value === 'object' &&
      value !== null &&
      'accessToken' in value &&
      typeof value.accessToken === 'string' &&
      /^[\w-]+\.[\w-]+\.[\w-]+$/.test(value.accessToken) &&
      'expiresAt' in value &&
      typeof value.expiresAt === 'number' &&
      Number.isFinite(value.expiresAt) &&
      value.expiresAt > Date.now() &&
      value.expiresAt <= Date.now() + 3_600_000
    )
      return { accessToken: value.accessToken, expiresAt: value.expiresAt };
  } catch {
    // Storage can be unavailable or contain stale data.
  }
  return null;
}

export function saveSession(session: SavedSession | null) {
  try {
    if (session)
      window.sessionStorage.setItem(storageKey, JSON.stringify(session));
    else window.sessionStorage.removeItem(storageKey);
  } catch {
    // The current tab can still use its in-memory session.
  }
}
