import { useCallback } from 'react';
import { useHallResource } from '@/features/halls/useHallResource';
import { decodeManagedHalls } from './ownerHallData';
import { decodeAccounts } from './siteData';
import type { useDashboardRequests } from './useDashboardRequests';

export type SiteClient = ReturnType<typeof useDashboardRequests>;
export type SiteSave = (
  path: string,
  method: 'POST' | 'PATCH',
  body: object,
  success: string,
) => Promise<boolean>;

export function useSiteCatalog({ accountId, request, revision }: SiteClient) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [halls, accounts] = await Promise.all([
        request('owner/halls', decodeManagedHalls, { signal }),
        request('site/accounts', decodeAccounts, { signal }),
      ]);
      return { halls, accounts };
    },
    [request],
  );
  return useHallResource(
    accountId ? JSON.stringify([accountId, revision]) : null,
    load,
  );
}
