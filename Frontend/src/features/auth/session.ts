import { createContext } from 'react';

// These are frontend access categories, not backend role values.
export type Role = 'hall-owner' | 'site-owner';

export type Session =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; roles: readonly Role[] };

export const SessionContext = createContext<Session>({ status: 'unavailable' });
