import { ArrowLeft, ArrowRight, ReceiptText } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, Card, ErrorState, LoadingSpinner } from '@/components/ui';
import {
  formatSyp,
  type CheckoutQuote,
  type CheckoutState,
} from './checkoutModel';
import { useLocale } from '@/i18n/useLocale';

function Amount({
  value,
  locale,
  unavailable,
}: {
  value?: number;
  locale: 'ar' | 'en';
  unavailable: string;
}) {
  return value === undefined ? (
    <span className="text-muted">{unavailable}</span>
  ) : (
    <bdi>{formatSyp(value, locale)}</bdi>
  );
}

export function BookingSummary({
  quote,
  state,
  children,
}: {
  quote: CheckoutQuote | null;
  state: CheckoutState<CheckoutQuote>;
  children?: ReactNode;
}) {
  const { locale, copy } = useLocale();
  const text = copy.checkout;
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
            className="text-heading text-3xl leading-tight font-bold"
          >
            {text.summary}
          </h2>
        </div>
        <dl aria-live="polite" className="checkout-amounts text-ink space-y-3">
          <div>
            <dt>{text.basePrice}</dt>
            <dd>
              <Amount
                value={quote?.basePriceSyp}
                locale={locale}
                unavailable={text.amountUnavailable}
              />
            </dd>
          </div>
          {quote?.extras.length ? (
            quote.extras.map((line) => (
              <div key={line.id}>
                <dt>
                  <bdi>{line.label}</bdi>
                </dt>
                <dd>
                  <Amount
                    value={line.priceSyp}
                    locale={locale}
                    unavailable={text.amountUnavailable}
                  />
                </dd>
              </div>
            ))
          ) : (
            <div>
              <dt>{text.services}</dt>
              <dd>
                {quote ? (
                  text.noServicesChosen
                ) : (
                  <Amount
                    locale={locale}
                    unavailable={text.amountUnavailable}
                  />
                )}
              </dd>
            </div>
          )}
          <div className="border-gold/35 text-heading border-t pt-3 font-bold">
            <dt>{text.total}</dt>
            <dd>
              <Amount
                value={quote?.totalSyp}
                locale={locale}
                unavailable={text.amountUnavailable}
              />
            </dd>
          </div>
          <div>
            <dt>{text.deposit}</dt>
            <dd>
              <Amount
                value={quote?.depositSyp}
                locale={locale}
                unavailable={text.amountUnavailable}
              />
            </dd>
          </div>
          <div>
            <dt>{text.balance}</dt>
            <dd>
              <Amount
                value={quote?.balanceSyp}
                locale={locale}
                unavailable={text.amountUnavailable}
              />
            </dd>
          </div>
        </dl>
        {state.status === 'loading' && (
          <div className="mt-4">
            <LoadingSpinner label={text.quoteLoading} className="text-action" />
          </div>
        )}
        {state.status === 'error' && (
          <ErrorState
            className="mt-4"
            title={state.conflict ? text.quoteConflict : text.quoteError}
            description={
              state.conflict ? text.quoteConflictDescription : undefined
            }
            action={
              <Button variant="outline" onClick={state.retry}>
                {state.conflict ? text.updateAvailabilityPrice : text.retry}
              </Button>
            }
          />
        )}
        {children}
        {quote ? (
          <a
            href="#checkout-payment"
            className="text-action hover:bg-canvas border-gold/45 mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control border px-3 text-center font-bold transition-colors"
          >
            {text.paymentMethodLink}
            {locale === 'ar' ? (
              <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
            ) : (
              <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            )}
          </a>
        ) : (
          <p className="text-muted mt-5 text-sm leading-6">
            {text.quoteRequired}
          </p>
        )}
      </Card>
    </aside>
  );
}
