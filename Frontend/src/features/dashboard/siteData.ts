import { decodeAccount } from '@/api/authContract';
import { decodeApplication } from '@/api/hallOwnerApplications';

export const roleLabels = {
  CUSTOMER: 'عميل',
  HALL_OWNER: 'صاحب قاعة',
  SITE_OWNER: 'مالك الموقع',
};
export const accountStatuses = { ACTIVE: 'نشط', SUSPENDED: 'موقوف' };
export const applicationStatuses = {
  PENDING: { label: 'قيد المراجعة', variant: 'warning' },
  APPROVED: { label: 'مقبول', variant: 'success' },
  REJECTED: { label: 'مرفوض', variant: 'danger' },
} as const;

function decodeList<T>(
  body: unknown,
  decode: (item: unknown) => T | undefined,
): T[] | undefined {
  if (!Array.isArray(body)) return;
  const result: T[] = [];
  for (const item of body) {
    const decoded = decode(item);
    if (!decoded) return;
    result.push(decoded);
  }
  return result;
}

export const decodeAccounts = (body: unknown) =>
  decodeList(body, decodeAccount);
export const decodeApplications = (body: unknown) =>
  decodeList(body, decodeApplication);

export function matchesSearch(query: string, ...fields: string[]) {
  const term = query.trim().toLocaleLowerCase();
  return fields.some((field) => field.toLocaleLowerCase().includes(term));
}
