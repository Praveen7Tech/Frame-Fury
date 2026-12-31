# FrameFury

Automotive wall art, from the original Express storefront to a server-rendered Next.js shop and admin panel.

[Run both locally](#run-both-locally) · [Migration](#migration) · [Screenshots](#screenshots) · [Environment](#environment-variables) · [Verification](#verification)

![FrameFury Next.js storefront with the original yellow supercar carousel banner](docs/preview/next-home.png)

## Releases

| Tag | Commit | Application | Local storefront | Admin sign-in |
| --- | --- | --- | --- | --- |
| [v1.0](https://github.com/praveenscript/Frame-Fury/tree/v1.0) | `ddc3448` | Final EJS release | [Port 4000](http://127.0.0.1:4000/) | [EJS admin](http://127.0.0.1:4000/admin/login) |
| [v2.0](https://github.com/praveenscript/Frame-Fury/tree/v2.0) | `de7ffd6` | Next.js release | [Port 3000](http://127.0.0.1:3000/) | [Next.js admin](http://127.0.0.1:3000/admin/login) |

The final EJS commit is the parent of the consolidated v2.0 migration. Both tags are fixed snapshots. Development continues on `main`. The local Next.js launcher runs the build in the current checkout, which can move ahead of v2.0.

## Run both locally

**On the prepared Windows machine**, open PowerShell in the repository root. Start both versions with one command.

```powershell
powershell.exe -NoProfile -File .\.tools\Start-Both.ps1
```

To start just one version, choose the corresponding command.

```powershell
# Original EJS
powershell.exe -NoProfile -File .\.tools\Start-EJS.ps1

# Current Next.js production build and Express API
powershell.exe -NoProfile -File .\.tools\Start-NextJS.ps1
```

1. Wait for the launcher to print the storefront and admin links. Services run in the background, so closing the terminal leaves them running.
2. Open the two storefronts in separate tabs. Use **127.0.0.1** for both. EJS checks the host and port. Sign in separately with the credentials from each snapshot.
3. Run a launcher again to check a running app. It starts a missing local database, checks database access and test credentials, and checks the login pages. It does not reset data or refresh a snapshot.
4. Keep testing in these local copies. Cart, stock, order, account and admin changes persist independently. A code checkout or a browser refresh does not undo database writes.

> The launchers, database files, local credentials and copied EJS application live under the ignored `.tools/` directory. A fresh clone does not include this machine-specific setup. See [separate workspace setup](#running-each-workspace-separately) for a new installation. Never commit the sandbox folders, OTP files or a populated environment file.

### Isolation and test data

| Resource | EJS v1.0 | Next.js v2.0 |
| --- | --- | --- |
| Source | Private export of the local tag in `.tools/ejs-sandbox/site` | Current workspace in `frontend/` and `backend/` |
| HTTP | Express on 4000 | Next.js on 3000 and Express on 5000 |
| MongoDB | `framefury_v1` on 27028, authenticated standalone | `framefury_local` on 27027, authenticated replica set `ffLocal` |
| Uploads | `.tools/ejs-sandbox/site/public/uploads` | `.tools/store-sandbox/site/public/uploads` |
| Session cookie | `ff_local_4000` | `ff_local_3000` |
| Latest local OTP | `.tools/ejs-sandbox/last-otp.txt` | `.tools/store-sandbox/last-otp.txt` |
| Startup logs | `.tools/ejs-sandbox/app.log` and `app.err` | `.tools/split.log` and `split.err` |

The initial EJS snapshot came from the existing **local** Next.js sandbox. Verification matched 278 documents across nine collections, 12 indexes and 278 upload files. Sessions and payment attempts were excluded. The two stores do not synchronize. These counts describe the initial snapshot and will change with use.

- Both launchers select loopback databases explicitly. The local runtime uses Google and Razorpay settings from the root `.env` and ignores its database URI. Never start the historical `app.js` directly against a production environment.
- Razorpay requires an `rzp_test_` key ID and a corresponding test secret. Test mode can contact Razorpay. Use sandbox payment details only. Legacy wallet forms are historical functionality and should never receive real card data.
- OTP mail is captured locally. Use the matching file for the current version. Google sign-in requires a registered callback for each origin. Both apps generate fresh signing secrets on restart.
- The EJS preview uses its own installed dependencies and a private startup adapter for local binding, a dedicated cookie, mail capture and test credentials. Legacy install scripts were disabled. Its three authentication controllers use the installed bcrypt 6 binary for compatibility. The historical tag is unchanged.
- Keep both applications on loopback. The legacy app predates the newer validation, payment verification and access controls. Use it for comparison only.

### Troubleshooting

If startup reports a busy port, inspect its owner before stopping any process. Never stop an unrelated MongoDB service or remove database files to fix a port conflict.

```powershell
Get-NetTCPConnection -State Listen -LocalPort 3000,4000,5000,27027,27028 |
  Select-Object LocalAddress, LocalPort, OwningProcess
```

For a missing build, stop the local Next.js preview first, select the project's Node 26 tools and rebuild. The EJS preview can stay running.

```powershell
$env:Path = "$PWD\.tools\node_modules\node\bin;$PWD\.tools\node_modules\.bin;$env:Path"
npm.cmd run build
powershell.exe -NoProfile -File .\.tools\Start-NextJS.ps1
```

If a local key, verified snapshot or database directory is missing, the launcher stops. Restore that sandbox from a private backup. Do not point it at the original database. Each sandbox has a `mongo.log` for database startup errors.

## Migration

| Area | v1.0 | v2.0 |
| --- | --- | --- |
| Rendering | Express 4 controllers render EJS views | Next.js 16 App Router with React 19 Server Components and request-scoped data |
| UI | Bootstrap, jQuery and Slick | Tailwind CSS 4, white and cobalt design tokens, Sonner notifications and Radix confirmations |
| Navigation | Template links and full-page form posts | Next Link and Form, route layouts, loading and error states |
| Data and identity | Mongoose 8 and Express sessions | Express 5, Mongoose 9, Mongo-backed sessions and CSRF checks |
| Commerce | Legacy checkout and wallet controllers | Shared pricing, server-side totals, payment attempts and verified wallet credits |
| Client state | Page scripts and template values | Scoped Zustand stores for confirmed cart and wishlist updates |
| Delivery | One Express application | JavaScript npm workspaces with one root lockfile and separate UI and API processes |

### How a request travels

```mermaid
flowchart LR
  subgraph V1["v1.0 · EJS"]
    A["Browser · 4000"] --> B["Express + EJS"]
    B --> C[("framefury_v1 · 27028")]
  end
  subgraph V2["v2.0 · Next.js"]
    D["Browser · 3000"] --> E["Next.js App Router"]
    E -->|"SSR reads and API requests"| F["Express · 5000"]
    F --> G[("framefury_local · 27027")]
  end
```

The migration preserved the public catalogue URLs and original three carousel banners. The v2 account separates details, orders, addresses, wallet, referrals and My Coupons. Available coupons use the same eligibility checks as checkout. The former About page was retired. See [migration notes](MIGRATION.md) and the [dependency inventory](DEPENDENCIES.md).

## Screenshots

The homepage above uses the original EJS artwork. The screens below come from isolated browser tests with fixture accounts.

| Product detail | Admin dashboard |
| --- | --- |
| ![Framed artwork and product controls](docs/proof/1440-detail.png) | ![Admin dashboard for orders and sales](docs/proof/1440-admin.png) |

| Mobile checkout | My Coupons | Orders |
| --- | --- | --- |
| ![Checkout and delivery selection](docs/proof/390-checkout.png) | ![Coupon status filters and copy action](docs/proof/390-coupons.png) | ![Account order history](docs/proof/390-history.png) |

## Project structure

- `frontend/src/app` contains App Router pages and route layouts. `(store)` and `(auth)` group customer routes without changing public URLs. Admin routes stay under `admin/`.
- `frontend/src/components`, `features`, `styles` and `stores` contain the gallery UI, forms, Tailwind tokens and scoped Zustand cart and wishlist state. Sonner and Radix provide feedback and keyboard-accessible confirmations.
- `backend/src` contains Express routes, controllers, middleware, services and Mongoose models. `backend/server.js` connects to MongoDB before accepting requests. Express owns sessions, permissions, stock, uploads, checkout, wallet settlement and pricing.
- `shared` contains the pure price calculation used by both workspaces. Server calculations determine the amount charged.

## Running each workspace separately

Use Node 26.15.1 and npm 12.2.3 with `npm ci` at the repository root. For a fresh environment, provision an isolated MongoDB replica set and writable UPLOAD_ROOT containing your product files and its resized subdirectory. Supply environment variables directly to the API process and run `npm start --workspace backend`. In another terminal run `npm run build` and `npm start --workspace frontend -- -H 127.0.0.1`. Build and run the frontend with only frontend settings. API_ORIGIN defaults to http://127.0.0.1:5000. Keep the API private on loopback. Register the actual site callback with Google. Use HTTPS with production cookies and a trusted proxy that sets forwarding headers for deployment. Razorpay live keys are refused.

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

The local comparison checked both storefronts, a product detail page and customer and admin login pages in Chrome. The EJS preview still requests a missing wishlist-count endpoint, three review avatars and an admin favicon. External resources were blocked for this smoke test. Live OAuth, payments and authenticated legacy checkout were not tested.

The [latest v2 test report](docs/account-verification.txt) records 27 Node checks and Chrome journeys at 390, 820 and 1440 pixels. These are separate from the local comparison.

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
