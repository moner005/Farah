# Railway test fixtures

Use these fictional accounts and venue records on a separate Railway test database. The seed is a manual operation and expects an empty, migrated database whose name includes test, stage, preview, or qa.

1. Install and build the backend with `npm --prefix Backend ci` and `npm --prefix Backend run build`.
2. Set `DATABASE_URL` to the dedicated test database and apply migrations with `npm --prefix Backend run migrate:deploy`.
3. Set `FARAH_STAGE_CONFIRM` to that database's exact name and `FARAH_ASSET_URL` to the HTTPS frontend base URL with a trailing slash. Venue photos are served at `/photos/venue-01.jpg` through `/photos/venue-10.jpg`.
4. From the repository root, run `node fixtures/railway-test/seed-test-database.mjs`. It generates fresh passwords for one site administrator, one hall owner, and one customer. Store the generated `.env.mock-logins` in a private secret store. Use `FARAH_TEST_LOGIN_FILE` to choose another private destination.
5. If needed for test checkout, set `SHAM_CASH_SIMULATION=true` on the test backend. The dates and prices are synthetic. Move expired availability dates before replaying the booking flow.

The fixture script does not run in the build, deploy, or startup pipeline. It refuses to seed a populated database.
