# Frontend workspace

This folder is owned by the frontend team. Build the React application here and keep its manifest, lockfile, configuration, assets, and source code inside `Frontend/`.

## Product requirements

- Default to Arabic (`lang="ar"`, `dir="rtl"`). The first English localization covers the public shell and public pages, sign-in and registration, and the customer flow from hall browsing through checkout, confirmation, and reservation history. English uses `lang="en"` and `dir="ltr"`. Owner and site administration dashboards remain Arabic for this phase.
- Keep the language preference independent of authentication, routing, checkout state, and the color theme. Localize interface text and display formats. Render hall names, descriptions, and other venue data as provided by the API.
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

## Dashboard integration

### Route and session behavior

The app mounts one `AuthProvider` and one router in `src/app/App.tsx`. `RequireAccess` waits for session verification, sends guests to `/login`, and shows the localized forbidden page when a signed-in account lacks the required role. Dashboard route prefixes and login destinations come from `src/app/dashboardRoutes.ts`.

| Verified role | Dashboard access and navbar link | After sign-in |
| --- | --- | --- |
| `CUSTOMER` | No dashboard link or dashboard access | Resume a permitted customer flow such as checkout, or open `/` |
| `HALL_OWNER` | `/owner/*` only | Open `/owner` |
| `SITE_OWNER` | `/admin/*` only | Open `/admin` |

The dashboard guards require an exact role match. Customer account routes remain available to authenticated accounts as before. The guard preserves the attempted location for sign-in, but owner roles land at their dashboard roots. Keep the customer checkout URL and its hall, date, and start-time parameters intact through sign-in.

### Shared utilities and backend requirements

- Read the verified account and bearer token through `useAuth()` in `src/features/auth/session.ts`. The provider verifies accounts through `GET /api/auth/me` at sign-in and session restoration. Reuse its sign-out and expiry handling. Use `syncAccount` only with a backend-verified update for the current account and token.
- Add feature-specific API modules backed by `requestJson` from `src/api/transport.ts`. It uses the configured API base URL, bearer authorization, request cancellation, structured query parameters, response decoders, and typed errors. Keep the existing auth/profile methods in `src/api/client.ts`. Use documented paths and encode dynamic path segments. Handle a rejected or expired session separately from a valid session that receives `403 Forbidden`.
- Before wiring dashboard data, agree on the contracts for hall ownership and publication, availability, services, reservations and reports, and site-wide account and application management. The backend must enforce both role and resource permissions on each request. The route guard and navbar control frontend access and visibility.
- Current OpenAPI documents health, authentication, and profile operations. The owner and admin routes still render guarded placeholders. Live dashboard verification needs the dashboard API contracts and real accounts for the three roles in a configured backend environment.

### Branch integration

- Mount each dashboard beneath its existing guard in `src/app/App.tsx`. Keep the route prefixes and shared navigation definitions. Use relative links for dashboard child routes and verify direct links and refreshes under both prefixes.
- Keep dashboard code in its feature area. Reuse the app's layout, shared components, and visual tokens. Coordinate edits to `App.tsx`, `dashboardRoutes.ts`, `PublicNavbar.tsx`, and shared auth, API, and styles before combining branches. These are the main overlap points even when the dashboards have separate feature folders.
- Check anonymous access, mismatched roles, correct dashboard links, expiry, and one complete customer sign-in return flow before integration. Re-run typecheck, lint, format check, and build.

## Acceptance flow

On mobile, browse halls without signing in, choose a date and eligible services, then sign in when starting the reservation. Complete the simulated 20% Sham Cash payment and confirm the saved reservation and remaining balance. On desktop, verify the hall owner sees the reservation and monthly report, then verify the site owner can manage the hall and user accounts. A failed or cancelled payment must leave no saved reservation.
