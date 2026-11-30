export type Role = 'CUSTOMER' | 'HALL_OWNER' | 'SITE_OWNER';

export type Account = {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED';
};

export type Credentials = { email: string; password: string };
export type Registration = Credentials & { name: string; phone: string };
export type ProfileUpdate =
  { name: string; phone?: string } | { name?: string; phone: string };

type SessionResponse = {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: 3600;
  user: Account;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function decodeAccount(value: unknown): Account | undefined {
  if (!isRecord(value)) return;
  const { id, email, name, phone, role, status } = value;
  if (
    typeof id === 'string' &&
    typeof email === 'string' &&
    typeof name === 'string' &&
    typeof phone === 'string' &&
    (role === 'CUSTOMER' || role === 'HALL_OWNER' || role === 'SITE_OWNER') &&
    (status === 'ACTIVE' || status === 'SUSPENDED')
  )
    return { id, email, name, phone, role, status };
}

export function decodeSession(value: unknown): SessionResponse | undefined {
  if (!isRecord(value)) return;
  const { accessToken, tokenType, expiresIn } = value;
  const user = decodeAccount(value.user);
  if (
    typeof accessToken === 'string' &&
    /^[\w-]+\.[\w-]+\.[\w-]+$/.test(accessToken) &&
    tokenType === 'Bearer' &&
    expiresIn === 3600 &&
    user
  )
    return { accessToken, tokenType, expiresIn, user };
}
