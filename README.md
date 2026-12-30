# FrameFury

Midnight Garage Gallery is a JavaScript Next.js App Router storefront and admin console with an Express server. Express owns the original URLs, session checks, controllers and mutations. Pages can return JSON with `Accept: application/json`. For HTML, the server passes the same filtered data to a dynamic React Server Component using request-local storage. The Next build lists one dynamic page because Express dispatches the individual URLs. Run the custom server for both modes.

## Local setup

Use Node 26.15.1 LTS and npm 12.2.3 as tested. The runtime is pinned in .nvmrc. From the project root, run `npm ci`. Create an ignored .env file with the settings below. Use a separate development MongoDB replica set and Razorpay test credentials. A standalone mongod cannot execute the checkout transactions. No database upgrade is needed for the tested versions. Use writable persistent storage at public/uploads/re-image and its resized subdirectory. Back up uploads separately from MongoDB.

| Variable | Value |
|---|---|
| PORT | Express port, for example 3000 |
| SITE_URL | Public origin for metadata and sitemap, defaults to http://localhost with PORT |
| MONGODB_URI | MongoDB connection string including database name. Allow transactions, indexes and session TTL expiry |
| SESSION_SECRET | Private random signing secret shared by application instances |
| NODE_ENV | development locally. Set production behind HTTPS to enable Secure cookies and HSTS |
| TRUST_PROXY | Set to 1 only behind one trusted proxy that overwrites forwarded headers |
| GOOGLE_CLIEND_ID, GOOGLE_CLIEND_SECRET | Google OAuth web credentials. Keep the existing CLIEND spelling |
| GOOGLE_AUTH_CALLBACK_URL | Full production callback ending in /auth/google/callback. Register the same URL with Google. Local mode uses that relative path |
| NODEMAILER_EMAIL, NODEMAILER_PASSWORD | SMTP sender and application password for OTP mail |
| RAZORPAY_ID_KEY, RAZORPAY_SECRET_KEY | Matched Razorpay test credentials. Only the key ID goes to Checkout |
| PW_CHANNEL | Optional Playwright browser channel, defaults to installed chrome |
| FF_SANDBOX_ORDER | Leave unset for local fixtures. Set to 1 only to explicitly request the remote test-mode ₹1 order check |
| FRAME_DEV, FRAME_BUILD_DIR | Internal development and harness switches. Leave unset for normal use |
| NEXT_TELEMETRY_DISABLED | Optional 1 to opt out of Next telemetry |

Run `npm run dev` for development. For the production bundle run `npm run build`, then `npm start`. Visit the configured origin and /admin/login. Use an existing authorized admin account. HTTPS and NODE_ENV=production are required for deployment. Restart old processes after switching branches. Do not run development and production builds against the same output directory concurrently.

## Verification

Install mongod on PATH and Google Chrome. The test harness starts a disposable single-node replica set on loopback, verifies its process identity and supplies temporary database, session, upload and mail settings. Both suites require Razorpay sandbox keys and reject live key IDs. They run the built app on an ephemeral HTTP port. The normal suite substitutes gateway responses, Google and SMTP. No checkout funds move.

```sh
npm ci
npm run build
npm test
npm run test:e2e
npm audit
```

Screenshots go to test-results. See [verification output](docs/verification.txt), [migration and limitations](MIGRATION.md) and [registry comparison](DEPENDENCIES.md).

## Operations

The new collections store sessions and payment attempts. Keep the unique payment indexes and TTL index enabled. A verified capture is required for wallet credit. The checkout callback requires a matching account, order, payment signature, currency, amount and captured status. There is no webhook receiver. Reconcile captured payments against attempts before retrying an interrupted settlement. Existing wallet records have not been scrubbed. Restrict access to historical payment details and review retention separately.

Forms use session-bound CSRF tokens. For API clients retain the session cookie, get /api/csrf, then send the token as X-CSRF-Token on mutations. Refresh after login. The sitemap lists only the public home page and visible product details. Protected gallery, profile and admin pages require their original sessions.
