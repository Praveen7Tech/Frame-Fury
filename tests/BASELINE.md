# Phase 2 baseline · FrameFury

Branch `migration/next-ui` against application code at `ddc3448`. The application and its dependencies were unchanged. This is a record of existing behavior, including known defects. Checklist IDs refer to [MIGRATION.md](../MIGRATION.md) and indicate partial coverage, not migration sign-off.

## How to repeat

Use Node 22 (tested on 22.18.0), installed project dependencies and a local `mongod` on PATH (tested on 8.0.1). The test process requires a paired Razorpay **test** ID and secret via `RAZORPAY_ID_KEY` and `RAZORPAY_SECRET_KEY` in the environment or the ignored root .env. Never supply live keys. Run from the project root in PowerShell.

```powershell
$env:FF_SANDBOX_ORDER = '0'
node --test --test-reporter=spec tests/baseline.test.js
```

For an optional network check, the following creates one unpaid ₹1 order in Razorpay test mode per run. No payment authorization or capture is requested.

```powershell
$env:FF_SANDBOX_ORDER = '1'
try { node --test --test-reporter=spec tests/baseline.test.js }
finally { $env:FF_SANDBOX_ORDER = '0' }
```

The [harness](harness.js) copies the Express source and templates to a unique temporary folder under node_modules so local dependencies resolve. It creates empty upload storage and a fresh loopback MongoDB server with an isolated data directory, checks its PID before starting Express, sets its own MONGODB_URI and session secret, and checks the database name and port before clearing synthetic fixtures. The test app listens on a separate loopback port. The harness removes its own directory and stops its own database on teardown. The normal app, .env database URI and real uploads are outside the fixture. Run as a dedicated process because it changes working directory and environment internally.

[Flow tests](baseline.test.js) use HTTP requests with independent cookies, real routers, EJS, models, password hashing, multipart handling and file generation. Email goes to memory. Google token/profile calls and default Razorpay HTTP calls use fixtures. The Razorpay SDK, request conversion and controller signature checks still run. No installed browser or app server is required.

## Local run · exit 0

20 flow tests plus one parent counted by Node. No skips. Output from the final local run follows.

```text
▶ FrameFury Express baseline
  ✔ U01 U12 A01 • guest guards, returnTo, blocked sessions and logout (283.3689ms)
  ✔ U10 U11 • registration, referral, OTP resend, hash and wallet creation (333.9793ms)
  ✔ U13 • Google callback, returning user and local conflict (stubbed provider) (153.553ms)
  ✔ U14 • recovery and authenticated password change with captured email (473.5484ms)
  ✔ U01 U02 U03 U08 • public rendering, visibility, related items and errors (160.6432ms)
  ✔ U04–07 U09 • listing pages, effective price, collation and scoped search (373.2253ms)
  ✔ U15 U16 • profile and embedded address mutations (175.506ms)
  ✔ U17 C01–02 • wishlist, badges, cart reservation, limits and restoration (276.9607ms)
  ✔ C03–05 C10–11 • COD, coupon, delivery, order history and cancellation (244.0547ms)
  ✔ C04–05 • COD rejects 15000 after consuming coupon, accepts 14999 (141.4693ms)
  ✔ C08–09 C11 • wallet credit, insufficient funds, debit and refund (227.6195ms)
  ✔ C06 • Razorpay SDK request, signed capture and cart clear (stubbed network) (143.4056ms)
  ✔ C06–07 • dismissed checkout and retry update one order (stubbed network) (121.0247ms)
  ✔ C06 • uncaptured gateway status persists Failed (stubbed network) (75.2627ms)
  ✔ A03–05 A10 • customer search, referrals, category listing and offers (211.946ms)
  ✔ A05–07 • multipart product create, resize, edit, visibility and image removal (229.5368ms)
  ✔ A09 C04 • coupon admin validation, edit, expiry, consumption and deletion (107.865ms)
  ✔ A08 C11–12 • shipping, cancellation rejection, delivery and return window (249.1005ms)
  ✔ A02 A11 • dashboard quantities, sales totals and date filters (219.0115ms)
  ✔ A12 • parse workbook and check PDF stream framing (181.9095ms)
✔ FrameFury Express baseline (10364.5039ms)
ℹ tests 21
ℹ suites 0
ℹ pass 21
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12533.0878
```

## Additional checks

- A separate network-enabled run passed the sandbox test after an initial HTTP 500 in the restricted environment. The Express route returned a non-fixture Razorpay order ID, the expected test key ID, INR and 100 paise. No identifiers or credentials are included. That earlier run included 13 local flows and the sandbox check, plus their parent. The final local run above includes the subsequently added Google and admin tests.
- Sandbox run excerpt from Node's spec reporter

```text
  ✔ C06 • remote Razorpay test-mode INR 1 order only (535.5961ms)
✔ FrameFury Express baseline (17775.5963ms)
ℹ tests 15
ℹ suites 0
ℹ pass 15
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 20552.9902
```

- An invalid placeholder key ID caused an expected nonzero exit before application startup. The guard checks the test ID prefix and presence of the secret. Only the remote check validates the pair with Razorpay.

## Observed behavior to review before migration

- Without the hard-coded limited-edition product, /shoppingPage redirects to /pageNotFound. The controller logs a property of the missing product. The suite tests absence, then supplies a blocked fixture so general listing can run.
- Stock is reserved on cart addition. Quantity updates return unit price under totalPrice while the stored line total includes quantity. Removing and cancelling restore inventory.
- A ₹15,000 COD total failed after the coupon usage counter decreased. ₹14,999 succeeded.
- Dismissed online checkout persisted a Failed order and cleared the cart. A simulated successful retry updated that order and consumed the coupon.
- The admin status update stamped deleiverdDate on Shipped. The tested return credited the wallet without restoring stock. Image deletion left the original in the resized directory.

## Limits

These checks do not execute browser JavaScript, inspect visual layout, test keyboard or responsive behavior, or validate real Google consent, inbox delivery, Razorpay Checkout UI or real gateway capture/refund. The PDF test checks stream framing, not visual correctness. No browser invoice download, concurrency testing, exhaustive authorization review, all boundary cases or full checklist certification. No Next.js migration or production build in this phase.
