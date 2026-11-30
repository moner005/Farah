import { useState } from 'react';
import { Badge, Button, Card, Input } from '@/components/ui';
import { OwnerHallEditor } from './OwnerHallEditor';
import { OwnerHallServices } from './OwnerHallServices';
import {
  hallPatch,
  type HallDraft,
  type HallServiceInput,
  type ManagedHall,
} from './ownerHallData';
import { matchesSearch } from './siteData';
import { SiteResourceFeedback } from './SiteResourceFeedback';
import {
  useSiteCatalog,
  type SiteClient,
  type SiteSave,
} from './siteResources';

export function SiteHalls({
  client,
  save,
}: {
  client: SiteClient;
  save: SiteSave;
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<ManagedHall | null>(null);
  const resource = useSiteCatalog(client);
  const catalog = resource.status === 'ready' ? resource.data : null;
  const owners = new Map(
    catalog?.accounts.map((account) => [account.id, account]),
  );
  const halls =
    catalog?.halls.filter((hall) => {
      const owner = owners.get(hall.ownerId ?? '');
      return matchesSearch(
        query,
        hall.name,
        hall.location,
        owner?.name ?? '',
        owner?.email ?? '',
      );
    }) ?? [];
  const hall = catalog
    ? catalog.halls.find(({ id }) => id === editing?.id)
    : editing;
  const disabled = client.busy || resource.status !== 'ready';
  const path = hall ? `owner/halls/${encodeURIComponent(hall.id)}` : '';

  function saveHall(draft: HallDraft) {
    if (!hall || disabled) return;
    const message =
      draft.status === hall.status
        ? 'تم حفظ بيانات القاعة.'
        : draft.status === 'PUBLISHED'
          ? 'تم نشر القاعة.'
          : 'تم إلغاء نشر القاعة.';
    void save(path, 'PATCH', hallPatch(hall, draft), message);
  }

  function saveService(input: HallServiceInput, id?: string) {
    if (!hall || disabled) return Promise.resolve(false);
    return id
      ? save(
          `${path}/services/${encodeURIComponent(id)}`,
          'PATCH',
          input,
          'تم حفظ الخدمة.',
        )
      : save(`${path}/services`, 'POST', input, 'تمت إضافة الخدمة.');
  }

  return (
    <section aria-labelledby="site-halls-title" className="space-y-5">
      <h2 id="site-halls-title" className="text-midnight text-3xl font-bold">
        إدارة القاعات
      </h2>
      <Card variant="outlined" className="dashboard-filters">
        <Input
          type="search"
          label="بحث في القاعات"
          placeholder="اسم القاعة أو الموقع أو صاحب القاعة"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </Card>
      <SiteResourceFeedback
        state={resource}
        label="القاعات وأصحابها"
        empty={halls.length ? undefined : 'لا توجد قاعات مطابقة.'}
      />
      {halls.length > 0 && (
        <ul className="grid gap-3 lg:grid-cols-2">
          {halls.map((item) => {
            const owner = owners.get(item.ownerId ?? '');
            return (
              <li key={item.id}>
                <Card variant="outlined" className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-midnight text-2xl font-bold wrap-anywhere">
                      {item.name}
                    </h3>
                    <Badge
                      variant={
                        item.status === 'PUBLISHED' ? 'success' : 'neutral'
                      }
                    >
                      {item.status === 'PUBLISHED' ? 'منشورة' : 'مسودة'}
                    </Badge>
                  </div>
                  <p className="text-muted wrap-anywhere">{item.location}</p>
                  <dl className="text-sm">
                    <dt className="font-bold">صاحب القاعة</dt>
                    <dd className="text-muted wrap-anywhere">
                      {owner ? (
                        <>
                          {owner.name} · <bdi>{owner.email}</bdi> ·{' '}
                          <bdi>{owner.phone}</bdi>
                        </>
                      ) : (
                        'بيانات المالك غير متاحة.'
                      )}
                    </dd>
                  </dl>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={client.busy}
                    aria-pressed={hall?.id === item.id}
                    onClick={() => setEditing(item)}
                  >
                    إدارة القاعة
                  </Button>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      {hall && (
        <div className="space-y-4">
          <h3 className="text-midnight text-2xl font-bold wrap-anywhere">
            {hall.name}
          </h3>
          <OwnerHallEditor
            key={hall.id}
            hall={hall}
            busy={disabled}
            onSave={saveHall}
          />
          <OwnerHallServices
            key={`services:${hall.id}`}
            services={hall.services}
            busy={disabled}
            save={saveService}
          />
        </div>
      )}
    </section>
  );
}
