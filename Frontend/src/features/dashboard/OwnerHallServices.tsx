import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, Dialog, Input, Select } from '@/components/ui';
import { syp } from '@/features/halls/hallDetails';
import {
  serviceLabels,
  type HallService,
  type HallServiceInput,
  type ServiceType,
} from './ownerHallData';

type Save = (data: HallServiceInput, id?: string) => Promise<boolean>;

function ServiceForm({
  service,
  busy,
  save,
}: {
  service?: HallService;
  busy: boolean;
  save: Save;
}) {
  const [pending, setPending] = useState<HallServiceInput | null>(null);
  const [validation, setValidation] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      name: String(data.get('name') ?? '').trim(),
      type: data.get('type') as ServiceType,
      price: Number(data.get('price')),
      active: data.get('status') === 'active',
    };
    if (!input.name) {
      setValidation('أدخل اسم الخدمة.');
      return;
    }
    setValidation('');
    if (service && input.active !== service.active) {
      setPending(input);
      return;
    }
    void save(input, service?.id).then((ok) => {
      if (ok && !service) form.reset();
    });
  }

  return (
    <div className="border-border min-w-0 rounded-card border p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-midnight text-xl font-bold wrap-anywhere">
          {service?.name ?? 'إضافة خدمة'}
        </h3>
        {service && (
          <Badge variant={service.active ? 'success' : 'neutral'}>
            {service.active ? 'مفعّلة' : 'موقوفة'}
          </Badge>
        )}
      </div>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
          <Input
            required
            name="name"
            label="اسم الخدمة"
            maxLength={100}
            defaultValue={service?.name}
            error={validation || undefined}
          />
          <Select
            name="type"
            label="نوع الخدمة"
            defaultValue={service?.type ?? 'OTHER'}
          >
            {Object.entries(serviceLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Input
            required
            type="number"
            min="0"
            max="100000000"
            step="1"
            name="price"
            label="السعر بالليرة السورية"
            defaultValue={service?.price}
          />
          <Select
            name="status"
            label="حالة الخدمة"
            defaultValue={service?.active === false ? 'inactive' : 'active'}
          >
            <option value="active">مفعّلة</option>
            <option value="inactive">موقوفة</option>
          </Select>
          <Button
            type="submit"
            variant={service ? 'outline' : 'primary'}
            className="w-fit"
          >
            {service ? 'حفظ الخدمة' : 'إضافة الخدمة'}
          </Button>
        </fieldset>
      </form>
      {pending && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setPending(null);
          }}
          title={pending.active ? 'تأكيد تفعيل الخدمة' : 'تأكيد إيقاف الخدمة'}
          description={
            pending.active
              ? 'ستصبح الخدمة متاحة للحجوزات الجديدة بعد نشر القاعة.'
              : 'لن تظهر الخدمة في الحجوزات الجديدة وتبقى الحجوزات السابقة محفوظة.'
          }
          footer={
            <>
              <Button variant="outline" onClick={() => setPending(null)}>
                إلغاء
              </Button>
              <Button
                variant="gold"
                disabled={busy}
                onClick={() => {
                  void save(pending, service?.id);
                  setPending(null);
                }}
              >
                تأكيد التغيير
              </Button>
            </>
          }
        >
          <p className="font-bold wrap-anywhere">
            {pending.name} · <bdi>{syp.format(pending.price)}</bdi>
          </p>
        </Dialog>
      )}
    </div>
  );
}

export function OwnerHallServices({
  services,
  busy,
  save,
}: {
  services: HallService[];
  busy: boolean;
  save: Save;
}) {
  return (
    <Card variant="outlined" className="dashboard-filters">
      <h2 className="text-midnight text-3xl font-bold">الخدمات الإضافية</h2>
      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        {services.map((service) => (
          <ServiceForm
            key={service.id}
            service={service}
            busy={busy}
            save={save}
          />
        ))}
        {!services.length && (
          <p className="text-muted xl:col-span-2">
            لم تُضف خدمات إضافية لهذه القاعة بعد.
          </p>
        )}
        <ServiceForm busy={busy} save={save} />
      </div>
    </Card>
  );
}
