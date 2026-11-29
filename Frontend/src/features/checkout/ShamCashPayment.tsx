import { ArrowLeft, ShieldCheck, Wallet } from 'lucide-react';
import { useId } from 'react';
import { Button, Card } from '@/components/ui';
import { formatSyp } from './checkoutModel';
import type { PaymentState } from './paymentModel';

const feedback = {
  failed: 'تعذّر إتمام الدفع. بقيت تفاصيل حجزك محفوظة ويمكنك المحاولة مجدداً.',
  cancelled: 'أُلغي الدفع. يمكنك المتابعة من تفاصيل حجزك الحالية.',
  'availability-conflict': 'تغيّر توافر الموعد. راجع الموعد قبل متابعة الدفع.',
  'quote-changed': 'تغيّر عرض السعر. راجع السعر المحدّث قبل متابعة الدفع.',
  unresolved:
    'تعذّر التحقق من نتيجة الدفع. لا تعد المحاولة حتى يتم التحقق من العملية.',
};

type Props = {
  formId: string;
  depositSyp?: number;
  state: PaymentState;
  selected: boolean;
  onSelect: () => void;
  canPay: boolean;
  paymentAvailable: boolean;
  needsReview: boolean;
  onRefreshQuote?: () => void;
};

export function ShamCashPayment({
  formId,
  depositSyp,
  state,
  selected,
  onSelect,
  canPay,
  paymentAvailable,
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
      className="checkout-reveal scroll-mt-24"
    >
      <Card variant="elevated" padding="none" className="overflow-hidden">
        <header className="checkout-payment-banner bg-emerald-dark text-ivory flex items-center gap-4 px-card py-6 sm:py-8">
          <span className="border-gold-light/45 text-gold-light grid size-12 shrink-0 place-items-center rounded-full border">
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
            disabled={processing || state.status === 'unresolved'}
            className="min-w-0"
          >
            <legend className="text-emerald-dark mb-3 font-bold">
              اختر طريقة الدفع
            </legend>
            <label className="border-gold/45 bg-ivory has-[:checked]:border-emerald has-[:checked]:bg-emerald/5 hover:border-gold-dark flex min-h-16 cursor-pointer items-center gap-3 rounded-control border px-4 transition-colors">
              <input
                type="radio"
                name="booking-payment-method"
                form={formId}
                checked={selected}
                onChange={onSelect}
                className="accent-emerald size-5 shrink-0"
              />
              <span className="text-emerald-dark text-lg font-bold">
                شام كاش
              </span>
            </label>
            {paymentAvailable && selected && (
              <p className="text-emerald mt-3 flex items-center gap-2 text-sm font-bold">
                <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
                لن يُخصم أي مبلغ
              </p>
            )}
          </fieldset>
          <div className="border-gold/30 rounded-control border p-4">
            <dl className="checkout-amounts text-emerald-dark font-bold">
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
            <Button
              type="submit"
              form={formId}
              variant="gold"
              size="lg"
              fullWidth
              disabled={!canPay}
              loading={processing}
              aria-describedby={statusId}
              className="mt-4"
            >
              {processing ? 'جارٍ معالجة الدفع…' : 'تأكيد الدفع'}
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
                : !paymentAvailable
                  ? 'الدفع عبر شام كاش غير متاح حالياً.'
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
              {state.status === 'availability-conflict' && (
                <a
                  href="#checkout-event"
                  className="text-emerald ms-2 font-bold underline"
                >
                  مراجعة الموعد
                </a>
              )}
              {state.status === 'quote-changed' && (
                <a
                  href="#checkout-review"
                  className="text-emerald ms-2 font-bold underline"
                >
                  مراجعة السعر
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
