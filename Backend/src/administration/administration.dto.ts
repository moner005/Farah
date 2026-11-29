import { PublicAccount } from '../auth/account.dto';

export interface HallOwnerApplicationResponse {
  id: string;
  accountId: string;
  hallName: string;
  location: string;
  contactPhone: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface OwnHallOwnerApplicationResponse {
  application: HallOwnerApplicationResponse | null;
}

export function toApplicationResponse(application: {
  id: string;
  applicantId: string;
  hallName: string;
  location: string;
  contactPhone: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
}): HallOwnerApplicationResponse {
  return {
    id: application.id,
    accountId: application.applicantId,
    hallName: application.hallName,
    location: application.location,
    contactPhone: application.contactPhone,
    status: application.status,
    reason: application.reason,
    createdAt: application.createdAt.toISOString(),
    reviewedAt: application.reviewedAt?.toISOString() ?? null,
  };
}

export function toAccountResponse(account: PublicAccount): PublicAccount {
  return {
    id: account.id,
    email: account.email,
    name: account.name,
    phone: account.phone,
    role: account.role,
    status: account.status,
  };
}
