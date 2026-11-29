import { ArrowLeft, ReceiptText } from 'lucide-react';
import { Button, Card, ErrorState, LoadingSpinner } from '@/components/ui';
import {
  formatSyp,
  type CheckoutQuote,
  type CheckoutState,
} from './checkoutModel';

function Amount({ value }: { value?: number }) {
  return value === undefined ? (
    <span className="text-muted">غير متاح</span>
  ) : (
    <bdi>{formatSyp(value)}</bdi>
  );
}

export function BookingSummary({
  quote,
  state,
}: {
  quote: CheckoutQuote | null;
  state: CheckoutState<CheckoutQuote>;
}) {
  return (
    <aside
      id="checkout-review"
      aria-labelledby="checkout-summary-title"
      className="scroll-mt-24 lg:sticky lg:top-24"
    >
      <Card variant="elevated" className="overflow-hidden">
        <div className="mb-5 flex items-center gap-3">
          <ReceiptText
            aria-hidden="true"
            className="text-gold-dark size-6 shrink-0"
          />
          <h2
            id="checkout-summary-title"
            className="text-emerald-dark text-3xl leading-tight font-bold"
          >
            ملخص الحجز
          </h2>
        </div>
        <dl aria-live="polite" className="checkout-amounts text-ink space-y-3">
          <div>
            <dt>السعر الأساسي</dt>
            <dd>
              <Amount value={quote?.basePriceSyp} />
            </dd>
          </div>
          {quote?.extras.length ? (
            quote.extras.map((line) => (
              <div key={line.id}>
                <dt>{line.label}</dt>
                <dd>
                  <Amount value={line.priceSyp} />
                </dd>
              </div>
            ))
          ) : (
            <div>
              <dt>الخدمات الإضافية</dt>
              <dd>{quote ? 'لا توجد خدمات مختارة' : <Amount />}</dd>
            </div>
          )}
          <div className="border-gold/35 text-emerald-dark border-t pt-3 font-bold">
            <dt>الإجمالي</dt>
            <dd>
              <Amount value={quote?.totalSyp} />
            </dd>
          </div>
          <div>
            <dt>العربون (٢٠٪)</dt>
            <dd>
              <Amount value={quote?.depositSyp} />
            </dd>
          </div>
          <div>
            <dt>المبلغ المتبقي</dt>
            <dd>
              <Amount value={quote?.balanceSyp} />
            </dd>
          </div>
        </dl>
        {state.status === 'loading' && (
          <div className="mt-4">
            <LoadingSpinner
              label="جارٍ تحديث عرض السعر"
              className="text-emerald"
            />
          </div>
        )}
        {state.status === 'error' && (
          <ErrorState
            className="mt-4"
            title="تعذّر تحميل عرض السعر"
            action={
              <Button variant="outline" onClick={state.retry}>
                إعادة المحاولة
              </Button>
            }
          />
        )}
        <a
          href="#checkout-payment"
          className="text-emerald hover:bg-ivory border-gold/45 mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control border px-3 text-center font-bold transition-colors"
        >
          عرض طريقة الدفع
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
        </a>
      </Card>
    </aside>
  );
}
