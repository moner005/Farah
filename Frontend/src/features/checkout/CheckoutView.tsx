import { ArrowLeft, ArrowRight, CalendarDays, ShieldCheck } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import type { CheckoutOutcome } from '@/api/reservationCheckout';
import {
  Button,
  Card,
  Checkbox,
  ErrorState,
  Input,
  LoadingSpinner,
  Select,
} from '@/components/ui';
import { BookingSummary } from './BookingSummary';
import { BookingConfirmation } from './BookingConfirmation';
import { ShamCashPayment } from './ShamCashPayment';
import {
  formatCheckoutDate,
  matchesQuote,
  type CheckoutContact,
  type CheckoutEvent,
  type CheckoutQuote,
  type CheckoutSelection,
  type CheckoutState,
} from './checkoutModel';
import { useCheckoutQuote } from './useCheckoutQuote';
import { useCheckoutPayment } from './useCheckoutPayment';
import { useLocale } from '@/i18n/useLocale';
import './checkout.css';

type Props = {
  selection: CheckoutSelection | null;
  contact: CheckoutContact;
  eventState: CheckoutState<CheckoutEvent>;
  accessToken: string;
  customerId: string;
  onUnauthorized: () => void;
  refreshAvailability: () => void;
};

export function CheckoutView({
  selection,
  contact,
  eventState,
  accessToken,
  customerId,
  onUnauthorized,
  refreshAvailability,
}: Props) {
  const { locale, copy } = useLocale();
  const text = copy.checkout;
  const steps = [
    {
      id: 'checkout-event',
      number: locale === 'ar' ? '١' : '1',
      label: text.steps[0],
    },
    {
      id: 'checkout-contact',
      number: locale === 'ar' ? '٢' : '2',
      label: text.steps[1],
    },
    {
      id: 'checkout-review',
      number: locale === 'ar' ? '٣' : '3',
      label: text.steps[2],
    },
    {
      id: 'checkout-payment',
      number: locale === 'ar' ? '٤' : '4',
      label: text.steps[3],
    },
  ];
  const formId = useId();
  const [selectedPayment, setSelectedPayment] = useState(false);
  const [outcome, setOutcome] = useState<CheckoutOutcome>('SUCCEEDED');
  const [reviewRequired, setReviewRequired] = useState(false);
  const [reviewedQuote, setReviewedQuote] = useState<CheckoutQuote | null>(
    null,
  );
  const {
    state: payment,
    pending,
    send,
  } = useCheckoutPayment(customerId, accessToken, onUnauthorized, () => {
    setReviewRequired(true);
    setReviewedQuote(null);
    refreshAvailability();
  });
  const [draft, setDraft] = useState(() =>
    pending
      ? { ...contact, name: pending.customerName, phone: pending.customerPhone }
      : contact,
  );
  const [timeId, setTimeId] = useState(() => {
    if (
      selection &&
      pending?.hallId === selection.hallId &&
      pending.eventDate === selection.date
    )
      return pending.eventTime;
    return selection?.time ?? '';
  });
  const [selectedServices, setSelectedServices] = useState<readonly string[]>(
    () =>
      pending?.hallId === selection?.hallId &&
      pending?.eventDate === selection?.date
        ? (pending?.serviceIds ?? [])
        : [],
  );
  const event =
    eventState.status === 'ready' &&
    eventState.data.hallId === selection?.hallId &&
    eventState.data.date === selection.date
      ? eventState.data
      : null;
  const time = event?.times.find((option) => option.id === timeId);
  const eligibleServices = time?.eligibleServices ?? [];
  const validServices = selectedServices.filter((id) =>
    eligibleServices.some((service) => service.id === id),
  );
  const quoteSelection =
    selection && time
      ? { ...selection, time: time.id, serviceIds: validServices }
      : null;
  const { state: quoteState, refresh: refreshQuote } = useCheckoutQuote(
    quoteSelection,
    accessToken,
    onUnauthorized,
    refreshAvailability,
  );
  const quote =
    quoteState.status === 'ready' &&
    quoteSelection &&
    matchesQuote(quoteState.data, quoteSelection)
      ? quoteState.data
      : null;
  const needsReview =
    reviewRequired && (quote === null || reviewedQuote !== quote);
  const displayQuote =
    pending && pending.quoteVersion !== quote?.quoteVersion ? null : quote;
  const locked = pending !== null;
  const mealSelected = eligibleServices.some(
    (service) => service.isMeal && validServices.includes(service.id),
  );
  const canPay = Boolean(
    quote &&
    selectedPayment &&
    !needsReview &&
    !locked &&
    draft.name.trim().length >= 1 &&
    draft.name.trim().length <= 100 &&
    draft.email.trim() &&
    draft.phone.trim().length >= 5 &&
    draft.phone.trim().length <= 30,
  );

  function changeOptions(nextTime: string, serviceIds: readonly string[]) {
    if (!selection) return;
    const next = event?.times.find((option) => option.id === nextTime);
    if (!next) return;
    const remaining = serviceIds.filter((id) =>
      next.eligibleServices.some((service) => service.id === id),
    );
    setTimeId(next.id);
    setSelectedServices(remaining);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canPay || !quote) return;
    void send({
      hallId: quote.selection.hallId,
      eventDate: quote.selection.date,
      eventTime: quote.selection.time,
      serviceIds: quote.selection.serviceIds,
      quoteVersion: quote.quoteVersion,
      outcome,
      customerName: draft.name.trim(),
      customerPhone: draft.phone.trim(),
    });
  }

  if (payment.status === 'confirmed')
    return <BookingConfirmation reservation={payment.reservation} />;

  return (
    <div className="checkout-page space-y-7 sm:space-y-9">
      <header className="checkout-banner bg-midnight text-ivory relative isolate overflow-hidden rounded-dialog px-card py-9 sm:px-10 sm:py-12">
        <div className="bg-gold-champagne mb-5 h-px w-14" aria-hidden="true" />
        <h1 className="text-4xl leading-tight font-bold sm:text-6xl">
          {text.title}
        </h1>
        <p className="text-ivory/90 mt-3 max-w-lg leading-7">{text.intro}</p>
      </header>

      <nav aria-label={text.stepNav}>
        <ol className="checkout-steps border-gold/35 bg-surface grid gap-px overflow-hidden rounded-card border sm:grid-cols-4">
          {steps.map(({ id, number, label }) => (
            <li key={id}>
              {id === 'checkout-payment' && !displayQuote && !pending ? (
                <span
                  aria-disabled="true"
                  className="text-muted flex min-h-12 items-center gap-3 px-4 py-3 font-bold"
                >
                  <span
                    aria-hidden="true"
                    className="bg-canvas grid size-7 shrink-0 place-items-center rounded-full"
                  >
                    {number}
                  </span>
                  {label}
                </span>
              ) : (
                <a
                  href={`#${id}`}
                  className="text-heading hover:bg-gold-champagne/20 focus-visible:outline-offset-[-3px] flex min-h-12 items-center gap-3 px-4 py-3 font-bold transition-colors"
                >
                  <span
                    aria-hidden="true"
                    className="bg-gold-champagne/45 text-heading grid size-7 shrink-0 place-items-center rounded-full"
                  >
                    {number}
                  </span>
                  {label}
                </a>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.49fr)]">
        <form id={formId} onSubmit={submit} className="min-w-0 space-y-6">
          <section
            id="checkout-event"
            aria-labelledby="checkout-event-title"
            className="scroll-reveal scroll-mt-24"
          >
            <Card variant="outlined">
              <div className="flex items-center gap-3">
                <CalendarDays
                  aria-hidden="true"
                  className="text-gold-dark size-6 shrink-0"
                />
                <h2
                  id="checkout-event-title"
                  className="text-heading text-3xl leading-tight font-bold"
                >
                  {text.steps[0]}
                </h2>
              </div>
              {selection ? (
                <dl className="checkout-amounts border-border my-4 space-y-3 border-b pb-4">
                  <div>
                    <dt>{event ? text.hall : text.hallReference}</dt>
                    <dd>
                      <bdi>{event?.hallName ?? selection.hallId}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt>{text.date}</dt>
                    <dd>{formatCheckoutDate(selection.date, locale)}</dd>
                  </div>
                  {!event?.times.length && (
                    <div>
                      <dt>{text.timeReference}</dt>
                      <dd>
                        <bdi>{timeId}</bdi>
                      </dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="text-muted mt-4 leading-7">
                  {text.startFromHall}
                </p>
              )}

              {selection && eventState.status === 'loading' && (
                <LoadingSpinner
                  label={text.checkingAvailability}
                  className="text-action mt-4"
                />
              )}
              {selection && eventState.status === 'error' && (
                <ErrorState
                  title={text.availabilityError}
                  action={
                    <Button variant="outline" onClick={eventState.retry}>
                      {text.retry}
                    </Button>
                  }
                />
              )}
              {selection &&
                (eventState.status === 'unavailable' ||
                  (eventState.status === 'ready' && !event)) && (
                  <p className="bg-canvas text-muted border-gold/30 rounded-control border px-3 py-2.5 text-sm leading-6">
                    {text.unconfirmed}
                  </p>
                )}
              {event &&
                (event.times.length ? (
                  <>
                    <Select
                      label={text.startTime}
                      disabled={locked}
                      value={time?.id ?? ''}
                      onChange={(e) =>
                        changeOptions(e.currentTarget.value, validServices)
                      }
                    >
                      {!time && (
                        <option value="" disabled>
                          {text.chooseTime}
                        </option>
                      )}
                      {event.times.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                    {time && (
                      <fieldset disabled={locked} className="mt-5 space-y-2">
                        <legend className="text-heading mb-2 font-bold">
                          {text.services}
                        </legend>
                        {eligibleServices.length ? (
                          eligibleServices.map((service) => (
                            <div
                              key={service.id}
                              className="border-border has-[:checked]:border-action has-[:checked]:bg-action/5 hover:bg-canvas rounded-control border p-3 transition-colors"
                            >
                              <Checkbox
                                label={<bdi>{service.label}</bdi>}
                                checked={validServices.includes(service.id)}
                                disabled={
                                  validServices.length >= 15 &&
                                  !validServices.includes(service.id) &&
                                  !(service.isMeal && mealSelected)
                                }
                                onChange={(e) =>
                                  changeOptions(
                                    time.id,
                                    e.currentTarget.checked
                                      ? [
                                          ...validServices.filter(
                                            (id) =>
                                              !service.isMeal ||
                                              !eligibleServices.some(
                                                (option) =>
                                                  option.id === id &&
                                                  option.isMeal,
                                              ),
                                          ),
                                          service.id,
                                        ]
                                      : validServices.filter(
                                          (id) => id !== service.id,
                                        ),
                                  )
                                }
                              />
                            </div>
                          ))
                        ) : (
                          <p className="text-muted text-sm">
                            {text.noServices}
                          </p>
                        )}
                        {validServices.length >= 15 && (
                          <p className="text-muted text-sm">
                            {text.serviceLimit}
                          </p>
                        )}
                      </fieldset>
                    )}
                  </>
                ) : (
                  <p className="text-muted">{text.noTimes}</p>
                ))}
              <Link
                to={
                  selection
                    ? {
                        pathname: `/halls/${encodeURIComponent(selection.hallId)}`,
                        search:
                          '?' +
                          new URLSearchParams({
                            date: selection.date,
                            time: timeId,
                          }),
                      }
                    : '/halls'
                }
                className="text-action mt-3 inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
              >
                {selection ? text.returnHall : text.browseHalls}
                {locale === 'ar' ? (
                  <ArrowLeft aria-hidden="true" className="size-4" />
                ) : (
                  <ArrowRight aria-hidden="true" className="size-4" />
                )}
              </Link>
            </Card>
          </section>

          <section
            id="checkout-contact"
            aria-labelledby="checkout-contact-title"
            className="scroll-reveal scroll-mt-24"
          >
            <Card variant="outlined">
              <div className="flex items-center gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="text-gold-dark size-6 shrink-0"
                />
                <h2
                  id="checkout-contact-title"
                  className="text-heading text-3xl leading-tight font-bold"
                >
                  {text.contact}
                </h2>
              </div>
              <fieldset
                disabled={locked}
                className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <Input
                    label={text.fullName}
                    dir="auto"
                    autoComplete="name"
                    value={draft.name}
                    required
                    maxLength={100}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.currentTarget.value })
                    }
                  />
                </div>
                <Input
                  label={text.email}
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  value={draft.email}
                  required
                  onChange={(e) =>
                    setDraft({ ...draft, email: e.currentTarget.value })
                  }
                />
                <Input
                  label={text.phone}
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  value={draft.phone}
                  required
                  minLength={5}
                  maxLength={30}
                  onChange={(e) =>
                    setDraft({ ...draft, phone: e.currentTarget.value })
                  }
                />
              </fieldset>
            </Card>
          </section>
        </form>
        <BookingSummary quote={displayQuote} state={quoteState}>
          {reviewRequired && quote && !locked && (
            <Checkbox
              className="mt-4"
              label={text.reviewQuote}
              checked={reviewedQuote === quote}
              onChange={(event) =>
                setReviewedQuote(event.currentTarget.checked ? quote : null)
              }
            />
          )}
        </BookingSummary>
      </div>
      <ShamCashPayment
        formId={formId}
        depositSyp={displayQuote?.depositSyp}
        state={payment}
        selected={selectedPayment}
        onSelect={() => setSelectedPayment(true)}
        outcome={outcome}
        onOutcome={setOutcome}
        canPay={canPay}
        pending={pending}
        onRetry={() => void send(null)}
        needsReview={needsReview}
        onRefreshQuote={quoteSelection ? refreshQuote : undefined}
      />
    </div>
  );
}
