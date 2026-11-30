import { CalendarDays, Search } from 'lucide-react';
import { useCallback, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { hallsApi } from '@/api/halls';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingSpinner,
  Skeleton,
} from '@/components/ui';
import { HallCard } from '@/features/halls/HallCard';
import { hallCardProps } from '@/features/halls/hallPresentation';
import { numbers } from '@/features/halls/hallDetails';
import { useHallResource } from '@/features/halls/useHallResource';

function filterNumber(value: string) {
  if (!value.trim()) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

export function HallsPage() {
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') ?? '').trim().slice(0, 200);
  const [price, setPrice] = useState('');
  const [capacity, setCapacity] = useState('');
  const load = useCallback(
    (signal: AbortSignal) => hallsApi.list(query, signal),
    [query],
  );
  const halls = useHallResource(query, load);
  const maxPrice = filterNumber(price);
  const minCapacity = filterNumber(capacity);
  const results =
    halls.status === 'ready'
      ? halls.data.filter(
          (hall) =>
            (maxPrice === null || hall.basePrice <= maxPrice) &&
            (minCapacity === null || hall.capacity >= minCapacity),
        )
      : [];

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = String(
      new FormData(event.currentTarget).get('q') ?? '',
    ).trim();
    setParams(term ? { q: term } : {}, { preventScrollReset: true });
  }

  function reset() {
    setPrice('');
    setCapacity('');
    setParams({}, { preventScrollReset: true });
  }

  return (
    <div className="space-y-7 sm:space-y-9">
      <Card className="route-notice border-gold/35">
        <span className="border-gold/45 bg-ivory text-gold-dark mb-5 grid size-12 place-items-center rounded-full">
          <CalendarDays aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-midnight text-4xl leading-tight font-bold sm:text-5xl">
          قاعات الأفراح
        </h1>
        <Card variant="outlined" className="mt-5">
          <form
            onSubmit={search}
            className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
          >
            <Input
              key={query}
              type="search"
              name="q"
              label="ابحث باسم القاعة أو الموقع"
              defaultValue={query}
              maxLength={200}
            />
            <Button type="submit" size="lg">
              <Search aria-hidden="true" className="size-4 shrink-0" /> بحث
            </Button>
          </form>
          <fieldset className="border-border mt-5 grid min-w-0 items-end gap-3 border-t pt-4 sm:grid-cols-[repeat(2,minmax(0,1fr))_auto]">
            <legend className="sr-only">تصفية القاعات</legend>
            <Input
              label="أعلى سعر بالليرة السورية"
              type="number"
              min={0}
              step={1}
              value={price}
              onChange={(event) => setPrice(event.currentTarget.value)}
            />
            <Input
              label="أقل سعة للضيوف"
              type="number"
              min={0}
              step={1}
              value={capacity}
              onChange={(event) => setCapacity(event.currentTarget.value)}
            />
            <Button
              variant="outline"
              onClick={reset}
              disabled={!price && !capacity && !query}
            >
              مسح البحث والتصفية
            </Button>
          </fieldset>
        </Card>
      </Card>

      <section
        aria-label="نتائج البحث عن القاعات"
        aria-busy={halls.status === 'loading'}
      >
        {halls.status === 'loading' && (
          <>
            <LoadingSpinner
              label="جارٍ تحميل القاعات"
              className="text-navy mb-4"
            />
            <div
              aria-hidden="true"
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {[1, 2, 3].map((index) => (
                <Skeleton key={index} className="aspect-[4/3]" />
              ))}
            </div>
          </>
        )}
        {halls.status === 'error' && (
          <ErrorState
            title="تعذّر تحميل القاعات"
            action={
              <Button variant="outline" onClick={halls.retry}>
                إعادة المحاولة
              </Button>
            }
          />
        )}
        {halls.status === 'ready' &&
          (results.length ? (
            <>
              <p role="status" className="text-muted mb-4">
                {numbers.format(results.length)} من القاعات
              </p>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((hall) => (
                  <div key={hall.id} className="scroll-reveal min-w-0">
                    <HallCard {...hallCardProps(hall)} />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title={
                query || price || capacity
                  ? 'لا توجد قاعات تطابق بحثك'
                  : 'لا توجد قاعات منشورة حالياً'
              }
              action={
                query || price || capacity ? (
                  <Button variant="outline" onClick={reset}>
                    مسح البحث والتصفية
                  </Button>
                ) : undefined
              }
            />
          ))}
      </section>
    </div>
  );
}
