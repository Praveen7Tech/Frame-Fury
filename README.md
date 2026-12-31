# FrameFury

The JavaScript project uses npm workspaces with one root lockfile.

- `frontend/src/app` contains App Router pages and route layouts. `(store)` and `(auth)` group customer routes without changing public URLs. Admin routes stay under `admin/`.
- `frontend/src/components`, `features`, `styles` and `stores` contain the gallery UI, forms, Tailwind tokens and scoped Zustand cart and wishlist state. Sonner and Radix provide feedback and keyboard-accessible confirmations.
- `backend/src` contains Express routes, controllers, middleware, services and Mongoose models. `backend/server.js` connects to MongoDB before accepting requests. Express owns sessions, permissions, stock, uploads, checkout, wallet settlement and pricing.
- `shared` contains the pure price calculation used by both workspaces. Server calculations determine the amount charged.

## Running the local copy

Use Node 26.15.1 and npm 12.2.3 from the repository root. Run `npm ci`, then `npm run build` and `npm start`. For development run `npm run dev` instead. Open [the shop](http://127.0.0.1:3000/) or [admin login](http://127.0.0.1:3000/admin/login). Stop the launcher with Ctrl+C before rebuilding.

The root launcher requires the existing private sandbox under `.tools/store-sandbox` and its running MongoDB replica set `ffLocal` on 127.0.0.1 port 27027. It selects only `framefury_local`, uses sandbox copies of uploads and reads only Google and Razorpay keys from the ignored root .env. The last OTP is captured in `.tools/store-sandbox/last-otp.txt`. The sandbox generates a new session secret at launch. Changes persist in the copy. Keep that directory private. A fresh clone excludes it.

## Running each workspace separately

For a fresh environment, provision an isolated MongoDB replica set and writable UPLOAD_ROOT containing your product files and its resized subdirectory. Supply environment variables directly to the API process and run `npm start --workspace backend`. In another terminal run `npm run build` and `npm start --workspace frontend -- -H 127.0.0.1`. Build and run the frontend with only frontend settings. API_ORIGIN defaults to http://127.0.0.1:5000. Keep the API private on loopback. Register the actual site callback with Google. Use HTTPS with production cookies and a trusted proxy that sets forwarding headers for deployment. Razorpay live keys are refused.

## Request flow

Next serves the browser. Its proxy forwards same-origin /api requests, OAuth callbacks and legacy form submissions to Express. It establishes the Mongo-backed session before rendering a page. Server Components use the incoming session cookie for private, uncached HTTP reads. React shares a read between the page and its metadata for that request. The public JSON endpoints include /api/pages/productDetails?id=... and /api/csrf. Client mutations attach a CSRF token. Express validates requests and the UI updates badges after server confirmation. Uploaded image bytes come from the API. Next optimizes them for display.

## Environment variables

| Variable | Value |
|---|---|
| PORT | Express port, defaults to 5000 |
| SITE_URL | Required public frontend origin for metadata and sitemap |
| MONGODB_URI | MongoDB connection string including database name. Allow transactions, indexes and session TTL expiry |
| SESSION_SECRET | Private random signing secret shared by application instances |
| NODE_ENV | development locally. Set production behind HTTPS to enable Secure cookies and HSTS |
| TRUST_PROXY | Set to 1 only behind one trusted proxy that overwrites forwarded headers |
| GOOGLE_CLIEND_ID, GOOGLE_CLIEND_SECRET | Google OAuth web credentials. Keep the existing CLIEND spelling |
| GOOGLE_AUTH_CALLBACK_URL | Full callback ending in /auth/google/callback. Register the same URL with Google. |
| NODEMAILER_EMAIL, NODEMAILER_PASSWORD | SMTP sender and application password for OTP mail |
| RAZORPAY_ID_KEY, RAZORPAY_SECRET_KEY | Matched Razorpay test credentials. Only the key ID goes to Checkout |
| PW_CHANNEL | Optional Playwright browser channel, defaults to installed chrome |
| FF_SANDBOX_ORDER | Leave unset for local fixtures. Set to 1 only to explicitly request the remote test-mode ₹1 order check |
| API_ORIGIN | Private API origin for Next only |
| UPLOAD_ROOT | Absolute path to writable product image directory |
| SESSION_NAME | Optional cookie name, defaults to connect.sid |
| LOCAL_MAIL_FILE | Development-only local OTP capture file |
| NEXT_TELEMETRY_DISABLED | Optional 1 to opt out of Next telemetry |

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
