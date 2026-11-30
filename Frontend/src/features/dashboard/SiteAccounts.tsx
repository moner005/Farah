import { useCallback, useState, type FormEvent } from 'react';
import type { Account, Role } from '@/api/authContract';
import { Badge, Button, Card, Dialog, Input, Select } from '@/components/ui';
import { useHallResource } from '@/features/halls/useHallResource';
import {
  accountStatuses,
  decodeAccounts,
  matchesSearch,
  roleLabels,
} from './siteData';
import { SiteResourceFeedback } from './SiteResourceFeedback';
import type { SiteClient, SiteSave } from './siteResources';

export function SiteAccounts({
  client,
  save,
}: {
  client: SiteClient;
  save: SiteSave;
}) {
  const { accountId, request, revision, busy } = client;
  const [role, setRole] = useState<Role | ''>('');
  const [status, setStatus] = useState<Account['status'] | ''>('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Account | null>(null);
  const [confirming, setConfirming] = useState<Account | null>(null);
  const [formError, setFormError] = useState('');
  const load = useCallback(
    (signal: AbortSignal) => {
      const searchParams = new URLSearchParams();
      if (role) searchParams.set('role', role);
      if (status) searchParams.set('status', status);
      return request('site/accounts', decodeAccounts, { signal, searchParams });
    },
    [request, role, status],
  );
  const resource = useHallResource(
    accountId ? JSON.stringify([accountId, revision, role, status]) : null,
    load,
  );
  const accounts =
    resource.status === 'ready'
      ? resource.data.filter((account) =>
          matchesSearch(query, account.name, account.email, account.phone),
        )
      : [];

  async function edit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || busy) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const phone = String(data.get('phone') ?? '').trim();
    if (!name || [...phone].length < 5) {
      setFormError('أدخل الاسم ورقم هاتف من ٥ إلى ٣٠ محرفاً.');
      return;
    }
    setFormError('');
    if (
      await save(
        `site/accounts/${encodeURIComponent(editing.id)}`,
        'PATCH',
        { name, phone },
        'تم حفظ بيانات الحساب.',
      )
    )
      setEditing(null);
    else setFormError('تعذّر حفظ البيانات. راجعها وحاول مرة أخرى.');
  }

  function changeStatus() {
    if (!confirming || confirming.id === accountId || busy) return;
    const next = confirming.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    void save(
      `site/accounts/${encodeURIComponent(confirming.id)}`,
      'PATCH',
      { status: next },
      next === 'SUSPENDED' ? 'تم إيقاف الحساب.' : 'تم تفعيل الحساب.',
    );
    setConfirming(null);
  }

  return (
    <section aria-labelledby="site-accounts-title" className="space-y-4">
      <h2 id="site-accounts-title" className="text-midnight text-3xl font-bold">
        إدارة الحسابات
      </h2>
      <Card
        variant="outlined"
        className="dashboard-filters grid gap-4 sm:grid-cols-3"
      >
        <Input
          type="search"
          label="بحث في الحسابات"
          placeholder="الاسم أو البريد أو الهاتف"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        <Select
          name="account-role"
          label="الدور"
          value={role}
          onChange={(event) =>
            setRole(event.currentTarget.value as typeof role)
          }
        >
          <option value="">جميع الأدوار</option>
          {Object.entries(roleLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          name="account-status"
          label="الحالة"
          value={status}
          onChange={(event) =>
            setStatus(event.currentTarget.value as typeof status)
          }
        >
          <option value="">جميع الحالات</option>
          {Object.entries(accountStatuses).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Card>
      <SiteResourceFeedback
        state={resource}
        label="الحسابات"
        empty={accounts.length ? undefined : 'لا توجد حسابات مطابقة.'}
      />
      <ul className="grid gap-3 lg:grid-cols-2">
        {accounts.map((account) => (
          <li key={account.id} className="min-w-0">
            <Card variant="outlined" className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-midnight text-2xl font-bold wrap-anywhere">
                  {account.name}
                </h3>
                <Badge
                  variant={account.status === 'ACTIVE' ? 'success' : 'danger'}
                >
                  {accountStatuses[account.status]}
                </Badge>
              </div>
              <p className="text-muted text-sm wrap-anywhere">
                <bdi>{account.email}</bdi> · <bdi>{account.phone}</bdi>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="gold">{roleLabels[account.role]}</Badge>
                {account.id === accountId && <Badge>حسابك</Badge>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setEditing(account);
                    setFormError('');
                  }}
                >
                  تعديل البيانات
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy || account.id === accountId}
                  onClick={() => {
                    if (account.id !== accountId) setConfirming(account);
                  }}
                >
                  {account.status === 'ACTIVE'
                    ? 'إيقاف الحساب'
                    : 'تفعيل الحساب'}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {editing && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          title="تعديل بيانات الحساب"
        >
          <form onSubmit={(event) => void edit(event)} className="space-y-4">
            <fieldset disabled={busy} className="space-y-4">
              <Input
                required
                name="name"
                label="الاسم"
                maxLength={100}
                defaultValue={editing.name}
              />
              <Input
                required
                name="phone"
                label="رقم الهاتف"
                type="tel"
                dir="ltr"
                minLength={5}
                maxLength={30}
                defaultValue={editing.phone}
              />
              {formError && (
                <p role="alert" className="text-danger">
                  {formError}
                </p>
              )}
              <Button type="submit" variant="gold" loading={busy}>
                حفظ البيانات
              </Button>
            </fieldset>
          </form>
        </Dialog>
      )}
      {confirming && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setConfirming(null);
          }}
          title={
            confirming.status === 'ACTIVE'
              ? 'تأكيد إيقاف الحساب'
              : 'تأكيد تفعيل الحساب'
          }
          description={
            confirming.status === 'ACTIVE'
              ? 'سيفقد صاحب الحساب صلاحية الدخول حتى يُفعّل مجدداً.'
              : 'سيتمكّن صاحب الحساب من تسجيل الدخول مجدداً.'
          }
          footer={
            <>
              <Button variant="outline" onClick={() => setConfirming(null)}>
                إلغاء
              </Button>
              <Button variant="gold" disabled={busy} onClick={changeStatus}>
                تأكيد التغيير
              </Button>
            </>
          }
        >
          <p className="font-bold wrap-anywhere">
            {confirming.name} · <bdi>{confirming.email}</bdi>
          </p>
        </Dialog>
      )}
    </section>
  );
}
