import { requestJson } from './transport';

export type HallOwnerApplicationInput = {
  hallName: string;
  location: string;
  contactPhone: string;
};

export type HallOwnerApplication = HallOwnerApplicationInput & {
  id: string;
  accountId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

export function decodeApplication(
  value: unknown,
  expectedAccountId?: string,
): HallOwnerApplication | undefined {
  if (!isRecord(value)) return;
  const {
    id,
    accountId,
    hallName,
    location,
    contactPhone,
    status,
    reason,
    createdAt,
    reviewedAt,
  } = value;
  if (
    typeof id === 'string' &&
    id.length > 0 &&
    typeof accountId === 'string' &&
    (expectedAccountId === undefined || accountId === expectedAccountId) &&
    typeof hallName === 'string' &&
    typeof location === 'string' &&
    typeof contactPhone === 'string' &&
    (status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED') &&
    (reason === null || typeof reason === 'string') &&
    isTimestamp(createdAt) &&
    (reviewedAt === null || isTimestamp(reviewedAt))
  ) {
    return {
      id,
      accountId,
      hallName,
      location,
      contactPhone,
      status,
      reason,
      createdAt,
      reviewedAt,
    };
  }
}

export const hallOwnerApplicationsApi = {
  getMine(accountId: string, accessToken: string, signal: AbortSignal) {
    return requestJson(
      'hall-owner/applications/me',
      (body) => {
        if (!isRecord(body)) return;
        if (body.application === null) return { application: null };
        const application = decodeApplication(body.application, accountId);
        if (application) return { application };
      },
      { accessToken, signal },
    );
  },
  submit(
    input: HallOwnerApplicationInput,
    accountId: string,
    accessToken: string,
    signal: AbortSignal,
  ) {
    return requestJson(
      'hall-owner/applications',
      (body) => decodeApplication(body, accountId),
      {
        method: 'POST',
        body: input,
        accessToken,
        signal,
      },
    );
  },
};
