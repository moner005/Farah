import { ArrowLeft, CalendarDays, ShieldCheck } from 'lucide-react';
import { useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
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
import type { PaymentState, SubmitPayment } from './paymentModel';
import {
  formatCheckoutDate,
  matchesQuote,
  type CheckoutContact,
  type CheckoutEvent,
  type CheckoutQuote,
  type CheckoutSelection,
  type CheckoutState,
  type QuoteSelection,
} from './checkoutModel';
import './checkout.css';

const steps = [
  { id: 'checkout-event', number: '١', label: 'الموعد والخدمات' },
  { id: 'checkout-contact', number: '٢', label: 'بيانات التواصل' },
  { id: 'checkout-review', number: '٣', label: 'مراجعة الحجز' },
  { id: 'checkout-payment', number: '٤', label: 'طريقة الدفع' },
];

type Props = {
  selection: CheckoutSelection | null;
  contact: CheckoutContact;
  eventState: CheckoutState<CheckoutEvent>;
  quoteState: CheckoutState<CheckoutQuote>;
  onSelectionChange?: (selection: QuoteSelection) => void;
  submitPayment?: SubmitPayment;
};

export function CheckoutView({
  selection,
  contact,
  eventState,
  quoteState,
  onSelectionChange,
  submitPayment,
}: Props) {
  const formId = useId();
  const inFlight = useRef(false);
  const [payment, setPayment] = useState<PaymentState>({ status: 'idle' });
  const [selectedPayment, setSelectedPayment] = useState(false);
  const [blockedQuote, setBlockedQuote] = useState<CheckoutQuote | null>(null);
  const [draft, setDraft] = useState(() => contact);
  const [timeId, setTimeId] = useState(selection?.time ?? '');
  const [selectedServices, setSelectedServices] = useState<readonly string[]>(
    [],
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
  const quote =
    quoteState.status === 'ready' &&
    quoteSelection &&
    matchesQuote(quoteState.data, quoteSelection)
      ? quoteState.data
      : null;
  const needsReview =
    blockedQuote !== null && (!quote || blockedQuote === quote);
  const displayQuote = needsReview ? null : quote;
  const processing = payment.status === 'processing';
  const editingLocked = processing || payment.status === 'unresolved';
  const canPay = Boolean(
    quote &&
    submitPayment &&
    selectedPayment &&
    !needsReview &&
    !processing &&
    draft.name.trim() &&
    draft.email.trim() &&
    draft.phone.trim(),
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
    onSelectionChange?.({ ...selection, time: next.id, serviceIds: remaining });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !canPay || !quote || !submitPayment) return;

    inFlight.current = true;
    setPayment({ status: 'processing' });
    try {
      const outcome = await submitPayment({
        method: 'sham-cash',
        quote,
        contact: {
          name: draft.name.trim(),
          email: draft.email.trim(),
          phone: draft.phone.trim(),
        },
      });
      if (
        outcome.status === 'availability-conflict' ||
        outcome.status === 'quote-changed'
      ) {
        setBlockedQuote(quote);
      }
      setPayment(
        outcome.status === 'confirmed' &&
          !outcome.reservation.reservationId.trim()
          ? { status: 'unresolved' }
          : outcome,
      );
    } catch {
      // A lost response does not establish whether the server accepted the payment.
      setPayment({ status: 'unresolved' });
    } finally {
      inFlight.current = false;
    }
  }

  if (payment.status === 'confirmed')
    return <BookingConfirmation reservation={payment.reservation} />;

  return (
    <div className="checkout-page space-y-7 sm:space-y-9">
      <header className="checkout-banner bg-emerald-dark text-ivory relative isolate overflow-hidden rounded-dialog px-card py-9 sm:px-10 sm:py-12">
        <div className="bg-gold-light mb-5 h-px w-14" aria-hidden="true" />
        <h1 className="text-4xl leading-tight font-bold sm:text-6xl">
          إتمام الحجز
        </h1>
        <p className="text-ivory/90 mt-3 max-w-lg leading-7">
          راجع موعدك وخدماتك وبيانات التواصل قبل الانتقال إلى الدفع.
        </p>
      </header>

      <nav aria-label="خطوات الحجز">
        <ol className="checkout-steps border-gold/35 bg-surface grid gap-px overflow-hidden rounded-card border sm:grid-cols-4">
          {steps.map(({ id, number, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="text-emerald-dark hover:bg-gold-light/20 focus-visible:outline-offset-[-3px] flex min-h-12 items-center gap-3 px-4 py-3 font-bold transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="bg-gold-light/45 text-emerald-dark grid size-7 shrink-0 place-items-center rounded-full"
                >
                  {number}
                </span>
                {label}
              </a>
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
                  className="text-emerald-dark text-3xl leading-tight font-bold"
                >
                  الموعد والخدمات
                </h2>
              </div>
              {selection ? (
                <dl className="checkout-amounts border-border my-4 space-y-3 border-b pb-4">
                  <div>
                    <dt>{event ? 'القاعة' : 'مرجع القاعة'}</dt>
                    <dd>
                      <bdi>{event?.hallName ?? selection.hallId}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt>التاريخ المطلوب</dt>
                    <dd>{formatCheckoutDate(selection.date)}</dd>
                  </div>
                  {!event?.times.length && (
                    <div>
                      <dt>مرجع وقت البدء</dt>
                      <dd>
                        <bdi>{timeId}</bdi>
                      </dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="text-muted mt-4 leading-7">
                  اختر قاعة وتاريخاً ووقت بدء من صفحة القاعة لبدء الحجز.
                </p>
              )}

              {selection && eventState.status === 'loading' && (
                <LoadingSpinner
                  label="جارٍ التحقق من التوافر"
                  className="text-emerald mt-4"
                />
              )}
              {selection && eventState.status === 'error' && (
                <ErrorState
                  title="تعذّر التحقق من التوافر"
                  action={
                    <Button variant="outline" onClick={eventState.retry}>
                      إعادة المحاولة
                    </Button>
                  }
                />
              )}
              {selection &&
                (eventState.status === 'unavailable' ||
                  (eventState.status === 'ready' && !event)) && (
                  <p className="bg-ivory text-muted border-gold/30 rounded-control border px-3 py-2.5 text-sm leading-6">
                    التوافر والخدمات لهذا الموعد غير مؤكدة حالياً.
                  </p>
                )}
              {event &&
                (event.times.length ? (
                  <>
                    <Select
                      label="وقت بدء المناسبة"
                      disabled={editingLocked}
                      value={time?.id ?? ''}
                      onChange={(e) =>
                        changeOptions(e.currentTarget.value, validServices)
                      }
                    >
                      {!time && (
                        <option value="" disabled>
                          اختر وقت بدء متاحاً
                        </option>
                      )}
                      {event.times.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                    {time && (
                      <fieldset
                        disabled={editingLocked}
                        className="mt-5 space-y-2"
                      >
                        <legend className="text-emerald-dark mb-2 font-bold">
                          الخدمات الإضافية
                        </legend>
                        {eligibleServices.length ? (
                          eligibleServices.map((service) => (
                            <div
                              key={service.id}
                              className="border-border has-[:checked]:border-emerald has-[:checked]:bg-emerald/5 hover:bg-ivory rounded-control border p-3 transition-colors"
                            >
                              <Checkbox
                                label={service.label}
                                checked={validServices.includes(service.id)}
                                onChange={(e) =>
                                  changeOptions(
                                    time.id,
                                    e.currentTarget.checked
                                      ? [...validServices, service.id]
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
                            لا توجد خدمات إضافية متاحة لهذا الوقت.
                          </p>
                        )}
                      </fieldset>
                    )}
                  </>
                ) : (
                  <p className="text-muted">
                    لا توجد أوقات بدء متاحة لهذا اليوم.
                  </p>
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
                className="text-emerald mt-3 inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
              >
                {selection ? 'العودة إلى صفحة القاعة' : 'تصفّح القاعات'}
                <ArrowLeft aria-hidden="true" className="size-4" />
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
                  className="text-emerald-dark text-3xl leading-tight font-bold"
                >
                  بيانات التواصل
                </h2>
              </div>
              <fieldset
                disabled={editingLocked}
                className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <Input
                    label="الاسم الكامل"
                    autoComplete="name"
                    value={draft.name}
                    required
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.currentTarget.value })
                    }
                  />
                </div>
                <Input
                  label="البريد الإلكتروني"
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
                  label="رقم الهاتف"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  value={draft.phone}
                  required
                  onChange={(e) =>
                    setDraft({ ...draft, phone: e.currentTarget.value })
                  }
                />
              </fieldset>
            </Card>
          </section>
        </form>
        <BookingSummary quote={displayQuote} state={quoteState} />
      </div>
      <ShamCashPayment
        formId={formId}
        depositSyp={displayQuote?.depositSyp}
        state={payment}
        selected={selectedPayment}
        onSelect={() => setSelectedPayment(true)}
        canPay={canPay}
        paymentAvailable={Boolean(submitPayment)}
        needsReview={needsReview}
        onRefreshQuote={
          onSelectionChange && quoteSelection
            ? () => onSelectionChange(quoteSelection)
            : undefined
        }
      />
    </div>
  );
}
