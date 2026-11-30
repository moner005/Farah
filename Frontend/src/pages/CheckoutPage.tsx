import { useSearchParams } from 'react-router';
import { useAuth } from '@/features/auth/session';
import { CheckoutView } from '@/features/checkout/CheckoutView';
import { readCheckoutSelection } from '@/features/checkout/checkoutModel';

const unavailable = { status: 'unavailable' } as const;

export function CheckoutPage() {
  const { session } = useAuth();
  const [search] = useSearchParams();
  const selection = readCheckoutSelection(search);
  if (session.status !== 'authenticated') return null;

  return (
    <CheckoutView
      key={JSON.stringify([session.user.id, selection])}
      selection={selection}
      contact={session.user}
      eventState={unavailable}
      quoteState={unavailable}
    />
  );
}
