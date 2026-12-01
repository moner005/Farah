import { ArrowLeft, ArrowRight, ShieldCheck, Wallet } from 'lucide-react';
import { useId } from 'react';
import type {
  CheckoutOutcome,
  ReservationCheckout,
} from '@/api/reservationCheckout';
import { Button, Card, Select } from '@/components/ui';
import { formatCheckoutDate, formatSyp } from './checkoutModel';
import type { PaymentState } from './paymentModel';
import { useLocale } from '@/i18n/useLocale';

const feedback = {
  failed: 'failed',
  cancelled: 'cancelled',
  conflict: 'conflict',
  unavailable: 'unavailable',
  invalid: 'invalid',
  'storage-error': 'storageError',
  unresolved: 'unresolved',
} as const;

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
  const { locale, copy } = useLocale();
  const text = copy.checkout;
  const statusId = useId();
  const processing = state.status === 'processing';
  const feedbackText =
    state.status in feedback
      ? text.feedback[feedback[state.status as keyof typeof feedback]]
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
            {text.payment}
          </h2>
        </header>
        <div className="grid gap-5 p-card md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.6fr)]">
          <fieldset
            disabled={depositSyp === undefined || pending !== null}
            className="min-w-0"
          >
            <legend className="text-heading mb-3 font-bold">
              {text.choosePayment}
            </legend>
            <label className="border-gold/45 bg-canvas has-[:checked]:border-action has-[:checked]:bg-action/5 hover:border-gold-dark has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70 flex min-h-16 cursor-pointer items-center gap-3 rounded-control border px-4 transition-colors">
              <input
                type="radio"
                name="booking-payment-method"
                form={formId}
                checked={selected || pending !== null}
                onChange={onSelect}
                className="accent-action size-5 shrink-0"
              />
              <span className="text-heading text-lg font-bold">
                {text.shamCash}
              </span>
            </label>
            <p className="text-action mt-3 flex items-center gap-2 text-sm font-bold">
              <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
              {text.noRealCharge}
            </p>
            {selected && !pending && (
              <Select
                className="mt-4"
                label={text.paymentOutcome}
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
                <option value="SUCCEEDED">{text.outcomeSuccess}</option>
                <option value="FAILED">{text.outcomeFailed}</option>
                <option value="CANCELLED">{text.outcomeCancelled}</option>
              </Select>
            )}
          </fieldset>
          <div className="border-gold/30 rounded-control border p-4">
            <dl className="checkout-amounts text-heading font-bold">
              <div>
                <dt>{text.deposit}</dt>
                <dd>
                  {depositSyp === undefined ? (
                    <span className="text-muted font-normal">
                      {text.amountUnavailable}
                    </span>
                  ) : (
                    <bdi>{formatSyp(depositSyp, locale)}</bdi>
                  )}
                </dd>
              </div>
            </dl>
            {pending && (
              <p className="text-muted mt-3 text-sm">
                {text.currentAttempt}{' '}
                {formatCheckoutDate(pending.eventDate, locale)} ·{' '}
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
                ? text.processPayment
                : pending
                  ? text.retrySame
                  : text.confirmPayment}
              {!processing &&
                (locale === 'ar' ? (
                  <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
                ) : (
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                ))}
            </Button>
            <p
              id={statusId}
              role="status"
              className="text-muted mt-3 text-sm leading-6"
            >
              {processing
                ? text.checkingPayment
                : pending
                  ? ''
                  : needsReview
                    ? text.reviewRequired
                    : depositSyp === undefined
                      ? text.quoteRequiredForPayment
                      : !selected
                        ? text.selectPayment
                        : !canPay && !feedbackText
                          ? text.contactRequired
                          : ''}
            </p>
          </div>
          {feedbackText && (
            <div
              role={state.status === 'cancelled' ? 'status' : 'alert'}
              className="bg-canvas border-gold/40 text-ink rounded-control border px-4 py-3 text-sm leading-7 md:col-span-2"
            >
              {feedbackText}
              {state.status === 'conflict' && (
                <a
                  href={
                    depositSyp === undefined
                      ? '#checkout-event'
                      : '#checkout-review'
                  }
                  className="text-action ms-2 font-bold underline"
                >
                  {depositSyp === undefined
                    ? text.reviewDate
                    : text.reviewPrice}
                </a>
              )}
              {needsReview && onRefreshQuote && (
                <Button
                  variant="outline"
                  size="sm"
                  className="ms-3"
                  onClick={onRefreshQuote}
                >
                  {text.updateAvailabilityPrice}
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
