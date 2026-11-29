# Frontend workspace

This folder is owned by the frontend team. Build the React application here and keep its manifest, lockfile, configuration, assets, and source code inside `Frontend/`.

## Product requirements

- Build an Arabic, right-to-left experience with `lang="ar"` and `dir="rtl"`.
- The public home page has a hero, navigation, and footer. Signed-out visitors can browse halls and availability.
- The navigation includes Home, Halls, My Reservations, Check Your Order, Sign In or Sign Out, and Profile Management. Show role-specific dashboard access for authenticated users.
- Hall pages show details, services, and a calendar. A hall can have at most one reservation per date.
- Customers create an account or sign in before reserving. Provide profile management, My Reservations, and order details.
- Booking checkout itemizes hall and service prices. The required Sham Cash payment is a simulated 20% of the total. The simulation must not request real payment credentials or charge money. Represent processing, success, failure, and cancellation. Save a reservation only after simulated payment succeeds, then display the remaining 80% as the balance due.
- Lunch and dinner extras depend on the chosen event time. If the time changes, remove any meal selection that no longer applies and refresh the quote.
- Hall owners apply for access. After approval, they can register, edit, and publish their halls, manage availability and optional services, see reservations, and view monthly reports.
- The site owner manages accounts, hall-owner applications, all halls, and site-wide reservations.
- Do not show the words `demo`, `showcase`, `تجريبي`, or `عرض توضيحي` anywhere in the rendered frontend, including badges, payment screens, error states, and navigation. Keep simulated-payment implementation labels out of customer-facing text.

## Suggested source areas

- `src/app/` for routing and shared application layout.
- `src/pages/` for public pages and role dashboards.
- `src/features/` for accounts, halls, reservations, checkout, and reports.
- `src/components/` for shared interface components.
- `src/api/` for the API client and payment adapter.
- `public/` for static assets.

Coordinate API shapes with the backend team before relying on endpoints. Keep frontend dependencies and configuration in this folder.

## API and routing foundation

Copy `.env.example` to `.env.local` to configure the API client. In development, Vite forwards the example `/api` base URL to NestJS on port 3000. In production, configure a same origin reverse proxy for `/api` or set a full API base URL with the corresponding backend CORS configuration. Configure the frontend host to serve `index.html` for client routes.

`apiClient` supports health, customer registration, login, and account verification against the documented NestJS endpoints. It verifies response shapes and uses `ApiError.kind` to distinguish cancellation, network failures, validation errors, and access errors.

The frontend verifies signed-in sessions and current roles through `GET /api/auth/me`. It keeps the bearer session for the current browser tab, clears it on expiration or sign out, and routes customers back to their intended booking step after sign in. Live authentication requires backend PostgreSQL configuration, the account migration, and a configured JWT signing secret.

## Acceptance flow

On mobile, browse halls without signing in, choose a date and eligible services, then sign in when starting the reservation. Complete the simulated 20% Sham Cash payment and confirm the saved reservation and remaining balance. On desktop, verify the hall owner sees the reservation and monthly report, then verify the site owner can manage the hall and user accounts. A failed or cancelled payment must leave no saved reservation.
