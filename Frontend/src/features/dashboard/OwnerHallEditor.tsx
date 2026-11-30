import { ArrowDown, ArrowUp, Eye, Plus, X } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import { numbers, syp } from '@/features/halls/hallDetails';
import {
  isPhotoUrl,
  mealLabels,
  readHallFields,
  type EventTime,
  type HallFields,
  type HallStatus,
  type ManagedHall,
  type MealPeriod,
} from './ownerHallData';

export type HallDraft = HallFields & {
  status: HallStatus;
  eventTimes: EventTime[];
  photoUrls: string[];
};

const statuses = { DRAFT: 'مسودة', PUBLISHED: 'منشورة' };

export function HallFieldsInputs({ hall }: { hall?: HallFields }) {
  return (
    <>
      <Input
        required
        name="name"
        label="اسم القاعة"
        maxLength={100}
        defaultValue={hall?.name}
      />
      <Input
        required
        name="location"
        label="الموقع"
        maxLength={200}
        defaultValue={hall?.location}
      />
      <Input
        required
        name="contactPhone"
        label="هاتف التواصل"
        type="tel"
        dir="ltr"
        minLength={5}
        maxLength={30}
        defaultValue={hall?.contactPhone}
      />
      <Input
        required
        name="capacity"
        label="السعة"
        type="number"
        min="1"
        max="2147483647"
        step="1"
        defaultValue={hall?.capacity}
      />
      <Input
        required
        name="basePrice"
        label="السعر الأساسي بالليرة السورية"
        type="number"
        min="1"
        max="100000000"
        step="1"
        defaultValue={hall?.basePrice}
      />
      <div className="sm:col-span-2">
        <Textarea
          required
          name="description"
          label="الوصف"
          maxLength={5000}
          defaultValue={hall?.description}
        />
      </div>
    </>
  );
}

function HallPreview({ draft, hall }: { draft: HallDraft; hall: ManagedHall }) {
  return (
    <article className="border-gold/40 overflow-hidden rounded-card border">
      <header className="bg-midnight text-ivory p-card">
        <h3 className="text-3xl font-bold wrap-anywhere">{draft.name}</h3>
        <p className="mt-1 text-ivory/85 wrap-anywhere">{draft.location}</p>
      </header>
      {draft.photoUrls.length > 0 && (
        <div className="bg-ivory grid grid-cols-3 gap-1">
          {draft.photoUrls.map((url, index) => (
            <img
              key={index}
              src={url}
              alt={`صورة القاعة ${numbers.format(index + 1)}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className={
                index === 0
                  ? 'col-span-3 aspect-video w-full object-cover'
                  : 'aspect-square w-full object-cover'
              }
            />
          ))}
        </div>
      )}
      <div className="space-y-3 p-card">
        <p className="whitespace-pre-wrap wrap-anywhere">{draft.description}</p>
        <p className="text-navy font-bold">
          {numbers.format(draft.capacity)} ضيف ·{' '}
          <bdi>{syp.format(draft.basePrice)}</bdi>
        </p>
        <p className="text-muted">
          هاتف التواصل <bdi>{draft.contactPhone}</bdi>
        </p>
        {draft.eventTimes.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {draft.eventTimes.map(({ time, mealPeriod }) => (
              <li key={time}>
                <Badge variant="gold">
                  <bdi>{time}</bdi> · {mealLabels[mealPeriod]}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        {hall.services.some(({ active }) => active) && (
          <ul className="text-muted space-y-1">
            {hall.services
              .filter(({ active }) => active)
              .map(({ id, name, price }) => (
                <li key={id} className="wrap-anywhere">
                  {name} · <bdi>{syp.format(price)}</bdi>
                </li>
              ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export function OwnerHallEditor({
  hall,
  busy,
  onSave,
}: {
  hall: ManagedHall;
  busy: boolean;
  onSave: (draft: HallDraft) => void;
}) {
  const [times, setTimes] = useState(() =>
    hall.eventTimes.map((item, id) => ({ ...item, id })),
  );
  const [photos, setPhotos] = useState(() =>
    hall.photoUrls.map((url, id) => ({ url, id })),
  );
  const nextTime = useRef(times.length);
  const nextPhoto = useRef(photos.length);
  const form = useRef<HTMLFormElement>(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState<{
    draft: HallDraft;
    confirm: boolean;
  } | null>(null);

  function draftFrom(element: HTMLFormElement, saving: boolean) {
    const data = new FormData(element);
    const fields = readHallFields(data);
    const status = data.get('status') === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const eventTimes = times.map(({ time, mealPeriod }) => ({
      time,
      mealPeriod,
    }));
    const photoUrls = photos.map(({ url }) => url.trim());
    if (
      !fields.name ||
      !fields.location ||
      !fields.description ||
      fields.contactPhone.length < 5
    ) {
      setError('أكمل بيانات القاعة ورقم التواصل.');
      return;
    }
    if (
      new Set(eventTimes.map(({ time }) => time)).size !== eventTimes.length
    ) {
      setError('أوقات البدء يجب أن تكون مختلفة.');
      return;
    }
    if (photoUrls.some((url) => !isPhotoUrl(url))) {
      setError('أدخل روابط صور صالحة تبدأ بـ https:// أو http://.');
      return;
    }
    if (saving && status === 'PUBLISHED' && !eventTimes.length) {
      setError('أضف وقت بدء واحداً على الأقل قبل نشر القاعة.');
      return;
    }
    setError('');
    return { ...fields, status, eventTimes, photoUrls } satisfies HallDraft;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const draft = draftFrom(event.currentTarget, true);
    if (!draft) return;
    if (draft.status !== hall.status) setDialog({ draft, confirm: true });
    else onSave(draft);
  }

  function movePhoto(index: number, direction: -1 | 1) {
    const other = photos[index + direction];
    const photo = photos[index];
    if (!photo || !other) return;
    const reordered = photos.slice();
    reordered[index] = other;
    reordered[index + direction] = photo;
    setPhotos(reordered);
  }

  return (
    <Card variant="elevated">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-midnight text-3xl font-bold">
          بيانات القاعة ونشرها
        </h2>
        <Badge variant={hall.status === 'PUBLISHED' ? 'success' : 'neutral'}>
          {statuses[hall.status]}
        </Badge>
      </div>
      <form ref={form} onSubmit={submit} className="mt-5 space-y-6">
        <fieldset disabled={busy} className="min-w-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <HallFieldsInputs hall={hall} />
          </div>
          <section
            aria-labelledby="owner-times-title"
            className="border-border space-y-3 border-t pt-5"
          >
            <h3
              id="owner-times-title"
              className="text-midnight text-2xl font-bold"
            >
              أوقات بدء المناسبات
            </h3>
            {!times.length && (
              <p className="text-muted">لم تُضف أوقات بدء بعد.</p>
            )}
            {times.map((row, index) => (
              <div
                key={row.id}
                className="border-border grid min-w-0 items-end gap-3 rounded-control border p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <Input
                  required
                  type="time"
                  dir="ltr"
                  label={`وقت البدء ${numbers.format(index + 1)}`}
                  value={row.time}
                  onChange={(event) => {
                    const time = event.currentTarget.value;
                    setTimes((rows) =>
                      rows.map((item) =>
                        item.id === row.id ? { ...item, time } : item,
                      ),
                    );
                  }}
                />
                <Select
                  label="نوع الوجبة"
                  value={row.mealPeriod}
                  onChange={(event) => {
                    const mealPeriod = event.currentTarget.value as MealPeriod;
                    setTimes((rows) =>
                      rows.map((item) =>
                        item.id === row.id ? { ...item, mealPeriod } : item,
                      ),
                    );
                  }}
                >
                  {Object.entries(mealLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <Button
                  variant="ghost"
                  onClick={() =>
                    setTimes((rows) =>
                      rows.filter((item) => item.id !== row.id),
                    )
                  }
                  aria-label={`إزالة وقت البدء ${numbers.format(index + 1)}`}
                >
                  <X aria-hidden="true" className="size-4" /> إزالة
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              disabled={times.length >= 1440}
              onClick={() => {
                const id = nextTime.current++;
                setTimes((rows) => [
                  ...rows,
                  { id, time: '', mealPeriod: 'NONE' },
                ]);
              }}
            >
              <Plus aria-hidden="true" className="size-4" /> إضافة وقت
            </Button>
          </section>
          <section
            aria-labelledby="owner-photos-title"
            className="border-border space-y-3 border-t pt-5"
          >
            <h3
              id="owner-photos-title"
              className="text-midnight text-2xl font-bold"
            >
              صور القاعة
            </h3>
            <p className="text-muted text-sm">
              {photos.length
                ? 'تظهر الصورة الأولى غلافاً للقاعة.'
                : 'لم تُضف صور للقاعة بعد.'}
            </p>
            {photos.map((row, index) => (
              <div
                key={row.id}
                className="border-border grid min-w-0 items-end gap-3 rounded-control border p-3 lg:grid-cols-[1fr_auto]"
              >
                <Input
                  required
                  type="url"
                  dir="ltr"
                  label={`رابط الصورة ${numbers.format(index + 1)}`}
                  value={row.url}
                  onChange={(event) => {
                    const url = event.currentTarget.value;
                    setPhotos((rows) =>
                      rows.map((item) =>
                        item.id === row.id ? { ...item, url } : item,
                      ),
                    );
                  }}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    disabled={index === 0}
                    onClick={() => movePhoto(index, -1)}
                    aria-label={`تقديم الصورة ${numbers.format(index + 1)}`}
                  >
                    <ArrowUp aria-hidden="true" className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    disabled={index === photos.length - 1}
                    onClick={() => movePhoto(index, 1)}
                    aria-label={`تأخير الصورة ${numbers.format(index + 1)}`}
                  >
                    <ArrowDown aria-hidden="true" className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setPhotos((rows) =>
                        rows.filter((item) => item.id !== row.id),
                      )
                    }
                    aria-label={`إزالة الصورة ${numbers.format(index + 1)}`}
                  >
                    <X aria-hidden="true" className="size-4" /> إزالة
                  </Button>
                </div>
              </div>
            ))}
            <Button
              variant="outline"
              disabled={photos.length >= 20}
              onClick={() => {
                const id = nextPhoto.current++;
                setPhotos((rows) => [...rows, { id, url: '' }]);
              }}
            >
              <Plus aria-hidden="true" className="size-4" /> إضافة رابط صورة
            </Button>
          </section>
          <Select name="status" label="حالة القاعة" defaultValue={hall.status}>
            <option value="DRAFT">مسودة</option>
            <option value="PUBLISHED">منشورة</option>
          </Select>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="gold">
              حفظ بيانات القاعة
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const element = form.current;
                if (!element?.reportValidity()) return;
                const draft = draftFrom(element, false);
                if (draft) setDialog({ draft, confirm: false });
              }}
            >
              <Eye aria-hidden="true" className="size-4" /> معاينة القاعة
            </Button>
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </form>
      {dialog && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setDialog(null);
          }}
          title={
            dialog.confirm
              ? dialog.draft.status === 'PUBLISHED'
                ? 'معاينة وتأكيد النشر'
                : 'تأكيد إلغاء النشر'
              : 'معاينة القاعة'
          }
          description={
            dialog.confirm
              ? dialog.draft.status === 'PUBLISHED'
                ? 'ستظهر القاعة في دليل القاعات بعد النشر.'
                : 'ستُخفى القاعة من دليل القاعات وتبقى الحجوزات محفوظة.'
              : 'هذه معاينة للتغييرات الحالية قبل حفظها.'
          }
          footer={
            <>
              <Button variant="outline" onClick={() => setDialog(null)}>
                {dialog.confirm ? 'إلغاء' : 'إغلاق المعاينة'}
              </Button>
              {dialog.confirm && (
                <Button
                  variant="gold"
                  disabled={busy}
                  onClick={() => {
                    onSave(dialog.draft);
                    setDialog(null);
                  }}
                >
                  {dialog.draft.status === 'PUBLISHED'
                    ? 'نشر القاعة'
                    : 'إلغاء نشر القاعة'}
                </Button>
              )}
            </>
          }
        >
          <HallPreview draft={dialog.draft} hall={hall} />
        </Dialog>
      )}
    </Card>
  );
}
