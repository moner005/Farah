import { createContext, useContext } from 'react';
import type {
  Account,
  Credentials,
  Registration,
  Role,
} from '@/api/authContract';

export type Session =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'anonymous' }
  | {
      status: 'authenticated';
      user: Account;
      accessToken: string;
      expiresAt: number;
    };

export type AuthContext = {
  session: Session;
  login: (credentials: Credentials, signal: AbortSignal) => Promise<Account>;
  register: (
    registration: Registration,
    signal: AbortSignal,
  ) => Promise<Account>;
  logout: () => void;
  syncAccount: (accessToken: string, user: Account) => void;
};

export const SessionContext = createContext<AuthContext | null>(null);

export function canAccessRole(actual: Role, required?: Role) {
  return required === undefined || actual === required;
}

export function useAuth() {
  const auth = useContext(SessionContext);
  if (!auth) throw new Error('AuthProvider is missing');
  return auth;
}
