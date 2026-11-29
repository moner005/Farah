export interface PublicAccount {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: 'CUSTOMER' | 'HALL_OWNER' | 'SITE_OWNER';
  status: 'ACTIVE' | 'SUSPENDED';
}

export interface SessionResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: 3600;
  user: PublicAccount;
}
