import { ArrowLeft, ShieldCheck, Wallet } from 'lucide-react';
import { useId } from 'react';
import type {
  CheckoutOutcome,
  ReservationCheckout,
} from '@/api/reservationCheckout';
import { Button, Card, Select } from '@/components/ui';
import { formatCheckoutDate, formatSyp } from './checkoutModel';
import type { PaymentState } from './paymentModel';

const feedback = {
  failed: 'تعذّر إتمام الدفع. بقيت تفاصيل حجزك محفوظة ويمكنك المحاولة مجدداً.',
  cancelled: 'أُلغي الدفع. يمكنك المتابعة من تفاصيل حجزك الحالية.',
  conflict:
    'تغيّر التوافر أو عرض السعر. راجع الموعد وعرض السعر المحدّث قبل متابعة الدفع.',
  unavailable: 'الدفع عبر شام كاش غير متاح حالياً. بقيت تفاصيل حجزك محفوظة.',
  invalid:
    'تعذّر قبول طلب الدفع. تحقّق من بيانات التواصل والموعد ثم حاول مجدداً.',
  'storage-error':
    'تعذّر حفظ محاولة الدفع في هذا التبويب. فعّل تخزين الموقع ثم حاول مجدداً.',
  unresolved:
    'تعذّر التحقق من نتيجة الدفع. أعد المحاولة للتحقق من العملية نفسها.',
};

type Props = {
  formId: string;
  depositSyp?: number;
  state: PaymentState;
  selected: boolean;
  onSelect: () => void;
  outcome: CheckoutOutcome;
  onOutcome: (outcome: CheckoutOutcome) => void;
  canPay: boolean;
  pending: ReservationCheckout | null;
  onRetry: () => void;
  needsReview: boolean;
  onRefreshQuote?: () => void;
};

export function ShamCashPayment({
  formId,
  depositSyp,
  state,
  selected,
  onSelect,
  outcome,
  onOutcome,
  canPay,
  pending,
  onRetry,
  needsReview,
  onRefreshQuote,
}: Props) {
  const statusId = useId();
  const processing = state.status === 'processing';
  const feedbackText =
    state.status in feedback
      ? feedback[state.status as keyof typeof feedback]
      : null;

  return (
    <section
      id="checkout-payment"
      aria-labelledby="checkout-payment-title"
      className="scroll-reveal scroll-mt-24"
    >
      <Card variant="elevated" padding="none" className="overflow-hidden">
        <header className="checkout-payment-banner bg-midnight text-ivory flex items-center gap-4 px-card py-6 sm:py-8">
          <span className="border-gold-champagne/45 text-gold-champagne grid size-12 shrink-0 place-items-center rounded-full border">
            <Wallet aria-hidden="true" className="size-6" />
          </span>
          <h2
            id="checkout-payment-title"
            className="text-3xl leading-tight font-bold sm:text-4xl"
          >
            طريقة الدفع
          </h2>
        </header>
        <div className="grid gap-5 p-card md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.6fr)]">
          <fieldset
            disabled={depositSyp === undefined || pending !== null}
            className="min-w-0"
          >
            <legend className="text-midnight mb-3 font-bold">
              اختر طريقة الدفع
            </legend>
            <label className="border-gold/45 bg-ivory has-[:checked]:border-navy has-[:checked]:bg-navy/5 hover:border-gold-dark has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70 flex min-h-16 cursor-pointer items-center gap-3 rounded-control border px-4 transition-colors">
              <input
                type="radio"
                name="booking-payment-method"
                form={formId}
                checked={selected || pending !== null}
                onChange={onSelect}
                className="accent-navy size-5 shrink-0"
              />
              <span className="text-midnight text-lg font-bold">شام كاش</span>
            </label>
            <p className="text-navy mt-3 flex items-center gap-2 text-sm font-bold">
              <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
              لن يُخصم أي مبلغ حقيقي
            </p>
            {selected && !pending && (
              <Select
                className="mt-4"
                label="نتيجة عملية الدفع"
                value={outcome}
                onChange={(event) => {
                  const next = event.currentTarget.value;
                  if (
                    next === 'SUCCEEDED' ||
                    next === 'FAILED' ||
                    next === 'CANCELLED'
                  )
                    onOutcome(next);
                }}
              >
                <option value="SUCCEEDED">إتمام الدفع</option>
                <option value="FAILED">تعذّر الدفع</option>
                <option value="CANCELLED">إلغاء الدفع</option>
              </Select>
            )}
          </fieldset>
          <div className="border-gold/30 rounded-control border p-4">
            <dl className="checkout-amounts text-midnight font-bold">
              <div>
                <dt>العربون (٢٠٪)</dt>
                <dd>
                  {depositSyp === undefined ? (
                    <span className="text-muted font-normal">غير متاح</span>
                  ) : (
                    <bdi>{formatSyp(depositSyp)}</bdi>
                  )}
                </dd>
              </div>
            </dl>
            {pending && (
              <p className="text-muted mt-3 text-sm">
                موعد المحاولة الحالية {formatCheckoutDate(pending.eventDate)} ·{' '}
                <bdi>{pending.eventTime}</bdi>
              </p>
            )}
            <Button
              type={pending ? 'button' : 'submit'}
              form={pending ? undefined : formId}
              onClick={pending ? onRetry : undefined}
              variant="gold"
              size="lg"
              fullWidth
              disabled={pending ? processing : !canPay}
              loading={processing}
              aria-describedby={statusId}
              className="mt-4"
            >
              {processing
                ? 'جارٍ معالجة الدفع…'
                : pending
                  ? 'إعادة محاولة العملية نفسها'
                  : 'تأكيد الدفع'}
              {!processing && (
                <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
              )}
            </Button>
            <p
              id={statusId}
              role="status"
              className="text-muted mt-3 text-sm leading-6"
            >
              {processing
                ? 'جارٍ التحقق من الدفع وتأكيد الحجز.'
                : pending
                  ? ''
                  : needsReview
                    ? 'يلزم التحقق من الموعد والسعر قبل إعادة المحاولة.'
                    : depositSyp === undefined
                      ? 'يلزم عرض سعر مؤكد للمتابعة.'
                      : !selected
                        ? 'اختر شام كاش للمتابعة.'
                        : !canPay && !feedbackText
                          ? 'أكمل بيانات التواصل قبل المتابعة.'
                          : ''}
            </p>
          </div>
          {feedbackText && (
            <div
              role={state.status === 'cancelled' ? 'status' : 'alert'}
              className="bg-ivory border-gold/40 text-ink rounded-control border px-4 py-3 text-sm leading-7 md:col-span-2"
            >
              {feedbackText}
              {state.status === 'conflict' && (
                <a
                  href={
                    depositSyp === undefined
                      ? '#checkout-event'
                      : '#checkout-review'
                  }
                  className="text-navy ms-2 font-bold underline"
                >
                  {depositSyp === undefined ? 'مراجعة الموعد' : 'مراجعة السعر'}
                </a>
              )}
              {needsReview && onRefreshQuote && (
                <Button
                  variant="outline"
                  size="sm"
                  className="ms-3"
                  onClick={onRefreshQuote}
                >
                  تحديث التوافر والسعر
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
