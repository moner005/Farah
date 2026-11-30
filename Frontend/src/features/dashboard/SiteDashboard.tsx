import { useState } from 'react';
import {
  Building2,
  CalendarDays,
  ClipboardList,
  UsersRound,
} from 'lucide-react';
import { ApiError } from '@/api/transport';
import { ErrorState, LoadingSpinner } from '@/components/ui';
import { ForbiddenPage } from '@/pages/RoutePages';
import { DashboardLayout } from './DashboardLayout';
import { SiteAccounts } from './SiteAccounts';
import { SiteApplications } from './SiteApplications';
import { SiteHalls } from './SiteHalls';
import { SiteReservations } from './SiteReservations';
import type { SiteSave } from './siteResources';
import {
  isDashboardForbidden,
  useDashboardRequests,
} from './useDashboardRequests';

const sections = [
  { id: 'applications', label: 'الطلبات', icon: ClipboardList },
  { id: 'accounts', label: 'الحسابات', icon: UsersRound },
  { id: 'halls', label: 'القاعات', icon: Building2 },
  { id: 'reservations', label: 'الحجوزات', icon: CalendarDays },
] as const;
type Section = (typeof sections)[number]['id'];

export function SiteDashboard() {
  const client = useDashboardRequests();
  const [section, setSection] = useState<Section>('applications');
  const [saved, setSaved] = useState('');
  const [failedSection, setFailedSection] = useState<Section | null>(null);

  const save: SiteSave = async (path, method, body, message) => {
    setSaved('');
    setFailedSection(null);
    const ok = await client.mutate(path, method, body);
    if (ok) setSaved(message);
    else setFailedSection(section);
    return ok;
  };

  if (isDashboardForbidden(client.mutationError)) return <ForbiddenPage />;

  return (
    <DashboardLayout
      title="لوحة إدارة الموقع"
      navigationLabel="أقسام إدارة الموقع"
      items={sections.map((item) => ({ ...item, disabled: client.busy }))}
      active={section}
      onSelect={(next) => {
        if (next === section) return;
        setSection(next);
        setSaved('');
        setFailedSection(null);
      }}
    >
      {client.busy && <LoadingSpinner label="جارٍ حفظ التغييرات" />}
      {saved && (
        <p
          role="status"
          className="bg-success/10 text-success-strong rounded-control px-4 py-3 font-bold"
        >
          {saved}
        </p>
      )}
      {failedSection === section && client.mutationError != null && (
        <ErrorState
          title="تعذّر حفظ التغييرات"
          description={
            client.mutationError instanceof ApiError &&
            client.mutationError.status === 409
              ? 'تغيّرت حالة البيانات. حدّث الصفحة وراجع الحالة الحالية قبل المحاولة مجدداً.'
              : 'راجع البيانات وحاول مجدداً.'
          }
        />
      )}
      <div key={section} className="dashboard-panel min-w-0">
        {section === 'applications' && (
          <SiteApplications client={client} save={save} />
        )}
        {section === 'accounts' && <SiteAccounts client={client} save={save} />}
        {section === 'halls' && <SiteHalls client={client} save={save} />}
        {section === 'reservations' && <SiteReservations client={client} />}
      </div>
    </DashboardLayout>
  );
}
