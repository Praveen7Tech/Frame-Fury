# FrameFury migration report

## Current architecture on refactor/frontend-backend-separation

Started from main at `3fe2e5a`. Only the current implementation lives in the working tree. The local Git tag `legacy/ejs-express` points to the original EJS code at `ddc3448`. Inspect it with `git show legacy/ejs-express:app.js`. Use a separate checkout and disposable database for historical comparisons. The tag contains code history, not a data backup.

1. W1 moved application code and dependencies to npm workspaces. The first Chrome run exposed missing optimized images. Adding explicit upload handling restored them.
2. W2 removed the shared-process Express renderer. Next serves pages, forwards same-origin requests, and reads authorized JSON over HTTP. Express keeps session storage, auth, MongoDB access and payments. No database migration or existing record conversion is required.
3. W3 grouped routes, UI, features, state and request helpers. The upload route streams files from the backend and Chrome tests now include an uncached optimizer request.
4. W4 fixed the startup race found when the local API took longer than Next to launch. The launcher waits for the Express listening callback. The startup test checks the process order and private environment boundary.

The clean copy of W3 passed npm ci, production build, 25 Node checks, Chrome journeys at 390, 820 and 1440 pixels, and npm audit with zero known vulnerabilities. npm blocked install scripts for bcrypt and core-js. Authentication passed on this Windows host. W4 changed startup only and added one passing Node test. [Verification log](docs/verification.txt) and [screenshots](docs/proof) use isolated fixtures. The separate local-copy smoke check covered the homepage, product image, login screens and guest cart redirect. Live Google, SMTP and Razorpay transactions remain unverified.

The current homepage uses the three original banner WebPs in EJS order. About and its API were removed. The account pages are /userProfile, /userProfile/orders, /userProfile/addresses, /wallet, /userProfile/coupons and /userProfile/referrals. My Coupons shares checkout eligibility rules. Only listed coupons appear. Redeemed codes stay under Used after expiry. Expiry is shown in IST. See [account verification](docs/account-verification.txt) and [screen captures](docs/proof).

Use [the runbook](README.md) for current commands. Earlier reports below describe historical revisions, including their paths, screenshots and startup instructions.

## Historical native App Router and white gallery update

Branch `migration/native-app-router` continues from `610d63f`. The application revision for this verification is `39a406e`. Six code and test checkpoints are listed at the bottom of this file. The previous design and its original screenshots remain in Git.

| Area | Implementation and evidence |
|---|---|
| Routing | 43 page files, segment-specific loading placeholders and an admin layout. The build route list shows the separate routes. Express keeps same-origin sessions, form POST handling and permissions. Page data is also available under GET /api/pages. Tests check the home JSON response and protected cart. |
| Navigation | Next Link and Form handle internal navigation and search. Chrome verifies the home to gallery transition preserves the browser document and waits for filtered admin results. Existing URLs, including /oderFailure, are retained. |
| Gallery | White surfaces, navy typography and cobalt actions. Three existing upload assets are copied to static gallery paths so editing products cannot delete the hero. The responsive management sidebar becomes wrapping links at narrow widths. |
| Feedback | Radix Alert Dialog 1.2.8 manages modal focus and dismissal. Sonner 2.0.8 shows transient notifications. Chrome fails on browser dialogs, checks cart removal cancellation with Escape and focus restoration, then confirms an admin category change and checks its database result. |
| Shared state | Zustand 5.1.1 tracks session-derived badge counts and saved print state. Tests toggle a product in the wishlist, check both counts and verify the cart badge after adding it. Financial state and authorization stay on the server. |

Clean checkout results at 39a406e included a successful npm ci, production build, 25 passing Node checks, three passing browser journeys plus their parent, 18 screenshots and zero known npm vulnerabilities. npm blocked the bcrypt and core-js install scripts. Hashing and sign-in passed using the prebuilt binary on Windows. See [test output](docs/verification.txt) and [screenshots](docs/proof).

The clean run uses a local replica set, Chrome and test-mode credentials. Network fixtures replace mail, Google and payment responses. External services, alternate browsers, production proxy configuration and the full manual test matrix remain outside this run. This remains a single-process Express custom server with a request-scoped data bridge. Use npm start instead of next start. The browser preview uses disposable records and your existing artwork.

## Earlier migration record

Branch `migration/next-ui` carries the Express and Next integration, the Midnight Garage Gallery redesign and security updates. All 44 EJS files are retired. The baseline below describes the original source, including unsafe behavior deliberately superseded with approval. Use [README](README.md) for current configuration, [original test results](tests/BASELINE.md) for historical behavior, and [the registry comparison](DEPENDENCIES.md) for all direct and indirect packages.

## Phase 3 verification and remaining work

- [x] G04 Clean Windows checkout of application revision 470e4ab. npm ci, production build, 25 Node checks, three Chrome journeys plus their parent and npm audit all exited successfully. Audit found zero known vulnerabilities. The original run included fifteen screenshots. npm 12 blocked bcrypt and core-js install scripts by default. The prebuilt bcrypt binary worked on Windows x64, including password hash and login checks. Verify native support before deploying on another platform.

The latest [clean verification transcript](docs/verification.txt) records the install, webpack production build, tests and npm audit. [Browser screenshots](docs/proof) show synthetic accounts and records on a disposable replica set. Node counts include parent tests. Reference IDs in the output point to the original test design. The checked implementation entries at the end of this file record the gates actually run. The original unchecked items are the broader manual test plan. Coverage of one scenario does not establish all permutations in its row.

| IDs | Evidence and boundaries |
|---|---|
| U01–U09 | Server HTML, public JSON, canonical metadata, sitemap visibility, guest guards, search, sort, filter and pricing tests. Browser screenshots show the hero and detail page. Zoom, every carousel frame, page boundary and filter combination lack exhaustive visual checks. |
| U10–U17 | Registration, referral, hashed login, purpose-bound OTP, reset, Google callback fixtures, profile, address and wishlist operations. Google consent, real SMTP delivery and all resend timing boundaries remain unverified externally. |
| C01–C05 | API coverage of reservations, restoration, coupons, delivery and COD limit. Chrome adds an address and submits COD. No concurrent load test. |
| C06–C09 | Separate sandbox run at 470e4ab passed 26 checks including remote ₹1 order creation without capture. Test keys, signed capture fixtures, invalid signatures, dismissal, retry, wallet debit, verified credit and refunds. No actual capture, refund through Razorpay or browser payment modal tested. |
| C10–C12 | History, invoice download, order ownership, cancellation, shipping and return eligibility. No exhaustive timezone matrix or pixel comparison of PDFs. |
| A01–A07, A10 | Admin sessions, ranking, customer search, referrals, categories, offers, products and image processing. Chrome creates a category. Interactive drag/crop and all upload limit boundaries need manual validation. |
| A08–A12 | Browser order confirmation, API transitions, coupons, date filters, workbook contents and PDF framing. Multi-page print layout and every report range remain unchecked. |
| G01–G04 | Built production bundle served by the actual Express entry point on a loopback port with test configuration. Chrome checks signup through admin at 390, 820 and 1440 px, the skip link, reduced motion and overflow on captured pages. No Safari, Firefox, physical device, screen reader, full contrast audit, production HTTPS proxy or exhaustive network-failure testing. |

### Approved differences and operational limits

- The configured MongoDB version-only check reported 8.0.40-patch-1d3ae863dea before the driver upgrade. Test mongod was 8.0.1. No database upgrade, production data migration or legacy record cleanup was performed. New payment attempts and sessions are created on use. Transactions need a replica set.
- CSRF-protected mutations, login rotation, OTP expiry, buyer and admin checks, bounded re-encoded files, server totals, conditional stock updates, payment verification and transaction-backed retries replace the corresponding unsafe baseline behavior. The old top-up form no longer collects card details. Review historical wallet data and legacy logs under restricted access. Invalidate any previously logged OTPs and rotate any credentials found exposed.
- The same-origin app has no webhook route. Capture after a missing browser callback, simultaneous distinct payment attempts and a changed cart at settlement require operator reconciliation. Replaying a completed attempt returns its saved result. There is no automatic recovery worker. Helmet CSP remains disabled. Rate limits are per process. A deployment with multiple instances needs shared rate limiting and shared upload storage.
- Express calls a shared App Router renderer. Page JSON is available by content negotiation. Legacy form redirects remain. Shared loading, error and missing-page components cover the React tree. Some Express errors still return JSON or redirect before rendering. Browser tests ran at integration checkpoints and final verification. The per-feature gates were builds and Node tests.

### Package decisions

Next, React and React DOM provide server rendering and hydration. Tailwind, PostCSS and @tailwindcss/postcss compile the theme. Lucide React supplies interface icons. @fontsource-variable/archivo supplies local variable font files for next/font. Helmet, express-rate-limit and connect-mongo provide security headers, throttling and persistent sessions. @playwright/test drives Chrome. write-excel-file replaces ExcelJS for workbook export and fflate reads the resulting archive in tests. React and CSS replaced Chart.js usage. Node crypto, development tooling and inline status messages replace the direct uuid, nodemon and connect-flash dependencies. EJS and the direct html2canvas dependency are gone. Some removed direct dependencies may still be required transitively.

---

# Historical Phase 1 inventory

Static inventory of main at `ddc3448`. No branch, code edits, installs, database queries, service calls, app tests or builds in this phase. The VS Code process was left alone. Two pre-existing untracked copies of `1791182026384-batman.jpg` under the upload directories are outside this change.

| Scope | Found |
|---|---|
| Express | 100 explicit method/path registrations, 57 storefront and 43 admin |
| Application | 10 storefront and 8 admin controller files, 9 Mongoose models |
| EJS | 25 storefront pages, 15 admin pages, 4 shared partials |
| Verification | All behavior below is inferred from source. All checkboxes are pending. |

**Decisions before rollout.** The current app has no explicit CSRF middleware or form tokens in the inspected source. Wallet funding credits submitted amounts without a gateway and stores payment details. Some account and order operations lack ownership checks. Treat these as gaps requiring explicit decisions and separate regression tests. Do not silently change money, stock or access rules in a styling commit.

## What handles a request today

- `package.json` starts `nodemon app.js` via `npm start`. The manifest's main points to absent `index.js`. No test or build script, Next, React or Tailwind setup. Lockfile v3. VS Code Live Server setting 5501 is separate from Express.
- `app.js` uses CommonJS, loads Passport and dotenv, calls `config/db.js` (Mongoose connect, exits on connection failure) and starts listening without awaiting connection. Middleware in order follows.
  1. Express JSON and URL-encoded parsers with extended forms.
  2. express-session with default memory store and cookie name, no resave, saveUninitialized true, HTTP-only, secure false, 72-hour max age. No explicit SameSite setting. Restart loses sessions. User and admin share the same session and either logout destroys it.
  3. Inline middleware exposes session cartCount and wishListCount to EJS locals, default zero.
  4. Passport initialize and session. `config/passport.js` serializes user ID and deserializes by ID. Google matches email and Google ID, rejects local-only email conflicts and creates a zero-balance wallet for a new Google user. Callback stores the user object and goes home. Local login stores _id, name and email, loads counts, ensures a wallet and honors returnTo. These paths differ.
  5. Inline Cache-Control no-store, EJS lookup in user then admin, static files from `public/` at root, user router then admin router. No custom final catch-all or global error handler. Named error pages are explicit routes.
- `middlewares/auth.js` defines getUserId (string or object _id/id), **U** userAuth and **A** adminAuth. U reloads the user into req.user. Guests get JSON 401 with /login for XHR, JSON Accept or JSON content type, otherwise returnTo is saved and the browser redirects. Missing or blocked records redirect, blocked sessions are destroyed. A checks session.admin and existence of an admin record, otherwise redirects to /admin/login even for API calls. Lookup failures send 500 text. **–** means neither guard. Passport still controls OAuth.
- `helpers/multer.js` supplies disk storage for both admin product POSTs after A. Field images, at most four per request. See upload checks below.
- `constants/messages.js` and `constants/statuscode.js` supply shared strings and HTTP codes alongside inline responses. Preserve differing success/status fields, plain strings, status codes and redirects. `cartController.cartCount` is exported without a route. The user router destructures an unused cartCount from auth, which does not export it. Flash is installed but inactive.

## Configuration and integrations

Only variable names are recorded. Keep secrets server-side, out of props, logs, test evidence and the client bundle.

| Environment keys as spelled | Use |
|---|---|
| `PORT`, `NODE_ENV` | Listener and production OAuth callback selection |
| `MONGODB_URI` | MongoDB via Mongoose |
| `SESSION_SECRET` | Express cookie signing |
| `GOOGLE_CLIEND_ID`, `GOOGLE_CLIEND_SECRET`, `GOOGLE_AUTH_CALLBACK_URL` | Passport Google OAuth 2.0. Keep CLIEND spelling. Production uses configured URL, otherwise /auth/google/callback |
| `NODEMAILER_EMAIL`, `NODEMAILER_PASSWORD` | Nodemailer Gmail transport, port 587 and TLS required, signup and password OTPs only |
| `RAZORPAY_ID_KEY`, `RAZORPAY_SECRET_KEY` | Razorpay SDK order creation, browser Checkout key ID, server HMAC and Axios payment lookup |

Browser templates reference Razorpay Checkout, Google Fonts, Font Awesome, Bootstrap/icons, Popper, jQuery, SweetAlert2, Swiper, Cropper.js, Chart.js, html2canvas and jsPDF via jsDelivr, cdnjs, code.jquery.com, MaxCDN, unpkg and provider hosts. Local `public/assets` and `public/backend` hold theme styles, fonts and images. Storefront main.js and shop.js use jQuery plugins for sliders, mobile menus, sticky UI, zoom, scrolling and effects. Admin footer references local backend JS paths absent from this checkout. Check actual loaded dependencies before retiring scripts. Sharp, bcrypt, UUID, ExcelJS and PDFKit run locally. No separate payment integration for the wallet form's card, bank or PayPal labels, contact submission, review persistence, order email or Razorpay webhook route found.

## Persistence contract

Each file is under `models/`. Preserve exact casing, spellings, references, embedded IDs, defaults and existing data. No schema migration or backfill planned.

| File | Model | Stored data |
|---|---|---|
| userSchema.js | User (users) | name, unique email, phone, optional password/googleId, isBlocked, isAdmin, referralCode, refferedCode, referralPoint, wallet, createdon, searchHistory with category/searchOn |
| addressSchema.js | Address | userId, address array with addressType, name, city, landMark, state, numeric pincode, phone, altPhone |
| categorySchema.js | Category | name, description, isListed, categoryOffer, createdAt |
| productSchema.js | Product | productName, description, category, regularPrice, salePrice, quantity, productImage filenames, offer, offerAmount, isBlocked, status (Available, Out of Stock, Discountinued), createdOn |
| cartSchema.js | Cart | userId, items with productId, quantity, price, totalPrice |
| wishListSchema.js | Wishlist | userId, products with productId, price, stockCount, stockStatus, addedOn |
| coupenSchema.js | Coupen | unique name, createon, expireOn, offerPrice, minimumPrice, isList, UsageLimit, userId array |
| orderSchema.js | Order | orderId, userId, address snapshot, items with productId, productName, description, productImage, category, quantity and price. productOfferTotal, subTotal, total, deliveryCharge, deliveryMethod, couponDiscount, couponCode, createdAt, cancelReason, deleiverdDate, orderStatus, paymentMethod, paymentId, paymentStatus |
| walletSchema.js | Wallet | userId, balance, dated transactions (transactionId, transactionType, amount, additionalDetails), onlinePurchase (paymentId, amount), refundHistory (refundId, orderId, amount) |

Order status values are Pending, Confirmed, Shipped, Deliverd, Cancelled and Returned. Payment methods are COD, Online and wallet. Payment states are Pending, Paid and Failed. MongoDB _id is distinct from the public ORD-… identifier and Razorpay order ID.

## Route, controller and view inventory

Rows follow router order. File stems take .js and view names take .ejs. Inputs following • are query keys unless otherwise indicated or used by an action body. Responses describe primary paths, not every error branch. The two Google handlers live in the router. Shared views are `views/partials/user/header.ejs`, `views/partials/user/footer.ejs`, `views/partials/admin/header.ejs` and `views/partials/admin/footer.ejs`. They supply navigation, account actions, badges, active admin menu, footer links, styles and script loading.

### Storefront · 57 registrations

Source `routes/userRouter.js` with handlers in `controllers/user/` and templates in `views/user/`.

| Method and mounted URL | Guard | File stem.handler | Main response and selected inputs |
|---|---|---|---|
| `GET /pageNotFound` | – | `userController.pageNotFound` | page-404 |
| `GET /` | – | `userController.loadHomepage` | home |
| `GET /shoppingPage` | U | `userController.shoppingPage` | shopping-page • page |
| `GET /filter` | U | `userController.filterProduct` | shopping-page • category, page |
| `GET /filterPrice` | U | `userController.filterByPrice` | shopping-page • gt, lt, sort, page |
| `POST /search` | U | `userController.SearchProducts` | shopping-page • body query, URL page |
| `GET /filterByName` | U | `userController.filterByName` | shopping-page • sort, page |
| `GET /signup` | – | `userController.loadSignup` | signup |
| `POST /signup` | – | `userController.signup` | verify-otp or signup • mail error JSON |
| `POST /verify-otp` | – | `userController.verifyOtp` | JSON • login target |
| `POST /resend-otp` | – | `userController.resendOtp` | JSON |
| `GET /auth/google` | – | `Passport Google` | Google consent • profile, email |
| `GET /auth/google/callback` | – | `Passport Google + callback` | Redirect / or /signup |
| `GET /login` | – | `userController.loadLogin` | login or redirect / |
| `POST /login` | – | `userController.login` | Redirect returnTo or /, login on error |
| `POST /logout` | – | `userController.logout` | Redirect /login |
| `GET /forgot-password` | – | `profileController.forgetPassPage` | forget-pass-emailVerify |
| `POST /forgotPassword` | – | `profileController.forgotPassEmailVerify` | forgotPass-otpVerify or forget-pass-emailVerify, mail error JSON |
| `POST /forgotPassword-otpVerify` | – | `profileController.forgotPasswordOTPverify` | JSON • reset target |
| `GET /reset-password` | – | `profileController.resetPasswordPage` | reset-password |
| `POST /resend-forgot-otp` | – | `profileController.forgotPassResendOtp` | JSON |
| `POST /reset-password` | – | `profileController.resetPassword` | Redirect /login or reset-password |
| `GET /productDetails` | – | `productController.productDetails` | product-details • id, redirect / if unavailable |
| `GET /userProfile` | U | `profileController.profile` | profile • page |
| `POST /profileUpdate` | U | `profileController.profileUpdate` | Redirect /userProfile |
| `GET /changePassword` | U | `profileController.changePassword` | change-password |
| `POST /changePassword` | U | `profileController.changePasswordVerify` | verify-pass-otp or change-password, mail error JSON |
| `POST /verify-pass-otp` | U | `profileController.verifyPassOtp` | new-password or verify-pass-otp |
| `POST /updatePassword` | U | `profileController.updatePassword` | Redirect /userProfile or new-password |
| `GET /addAddress` | U | `profileController.addressPage` | add-address • redirectTo |
| `POST /addAddress` | U | `profileController.addAddress` | Redirect /checkout or /userProfile |
| `GET /editAddress` | U | `profileController.editAddress` | edit-address • id |
| `POST /editAddress` | U | `profileController.updateAddress` | Redirect /userProfile • id |
| `DELETE /deleteAddress` | U | `profileController.deleteAddress` | JSON • id |
| `GET /cart` | U | `cartController.cartPage` | cart |
| `POST /addToCart` | U | `cartController.addToCart` | JSON |
| `DELETE /removeFromCart` | U | `cartController.removeProduct` | JSON • productId, missing cart redirect |
| `POST /updateCartQuantity` | U | `cartController.updateCartQuantity` | JSON |
| `GET /checkOut` | U | `checkoutcontroller.checkOutPage` | checkout or redirect /cart |
| `POST /placeOrder` | U | `checkoutcontroller.placeOrder` | JSON • COD |
| `POST /placeOrderRazorPay` | U | `checkoutcontroller.razorPayOrder` | JSON • provider order |
| `POST /verifyRazorPayOrder` | U | `checkoutcontroller.verifyRazorPayOrder` | JSON • verify or retry |
| `POST /placeOrderWallet` | U | `checkoutcontroller.placeOrderWallet` | JSON • wallet |
| `GET /orderSuccess` | U | `orderController.orderSuccess` | order-success • orderId |
| `GET /oderFailure` | U | `orderController.orderFailure` | order-failure • orderId |
| `GET /orderDetails/:orderId` | U | `orderController.orderDetails` | order-details |
| `POST /orderCancel/:orderId` | U | `orderController.orderCancel` | JSON • cancelReason |
| `POST /ReturnOrder/:orderId` | U | `orderController.ReturnOrder` | JSON |
| `GET /Wishlist` | U | `wishListController.wishListPage` | wishList |
| `POST /addToWishlist` | U | `wishListController.addToWishList` | JSON |
| `DELETE /removeFromWishList` | U | `wishListController.removeFromWishList` | JSON • productId |
| `POST /verifyCoupon` | U | `couponController.verifyCoupon` | JSON • couponCode, subTotal |
| `GET /wallet` | U | `walletController.walletPage` | wallet |
| `POST /addMoneyToWallet` | U | `walletController.AddMoneyToWallet` | JSON |
| `POST /GenerateReferral` | U | `referralController.GenerateReferral` | JSON |
| `GET /contactPage` | U | `profileController.contactPage` | contact |
| `GET /about` | U | `profileController.aboutUs` | about |

### Admin · 43 registrations

Source `routes/adminRouter.js` with handlers in `controllers/admin/` and templates in `views/admin/`.

| Method and mounted URL | Guard | File stem.handler | Main response and selected inputs |
|---|---|---|---|
| `GET /admin/pageError` | – | `adminController.pageError` | admin-error |
| `GET /admin/` | A | `adminController.dashBoard` | adminDashboard |
| `GET /admin/filterData` | A | `adminController.filterData` | JSON • filterValue |
| `GET /admin/saleReport` | A | `adminController.loadDashboard` | dashboard • page |
| `GET /admin/login` | – | `adminController.loadLogin` | admin-login or redirect /admin |
| `POST /admin/login` | – | `adminController.login` | JSON |
| `POST /admin/logout` | – | `adminController.logout` | Redirect /admin/login |
| `GET /admin/users` | A | `customerController.customerInfo` | customers • search, page |
| `PATCH /admin/blockCustomer` | A | `customerController.customerBlocked` | JSON |
| `PATCH /admin/unblockCustomer` | A | `customerController.customerunBlocked` | JSON |
| `GET /admin/category` | A | `categoryController.categoryInfo` | category • page |
| `POST /admin/addCategory` | A | `categoryController.addCategory` | JSON |
| `POST /admin/addOffer` | A | `categoryController.addOffer` | Text |
| `PUT /admin/editOffer` | A | `categoryController.editOffer` | Text |
| `DELETE /admin/category/:categoryId/offer` | A | `categoryController.removeOffer` | JSON |
| `PATCH /admin/listCategory` | A | `categoryController.listCategory` | JSON |
| `PATCH /admin/unlistCategory` | A | `categoryController.unlistCategory` | JSON |
| `GET /admin/editCategory` | A | `categoryController.editCategory` | edit-category • id |
| `POST /admin/editCategory/:id` | A | `categoryController.updateCategory` | JSON |
| `GET /admin/addProducts` | A | `productController.productAddpage` | product-add |
| `POST /admin/addProducts` | A | `productController.addProducts` | Multipart → /admin/addProducts or JSON |
| `GET /admin/products` | A | `productController.getAllProducts` | products • search, page or user/page-404 |
| `POST /admin/addProOffer` | A | `productController.addOffer` | Text |
| `PUT /admin/editProOffer` | A | `productController.editOffer` | Text |
| `DELETE /admin/products/:id/offer` | A | `productController.removeOffer` | JSON |
| `PATCH /admin/blockProduct` | A | `productController.blockProduct` | JSON |
| `PATCH /admin/unblockProduct` | A | `productController.unblockProduct` | JSON |
| `GET /admin/editProduct` | A | `productController.editProduct` | edit-product • id |
| `POST /admin/editProduct/:id` | A | `productController.updateProduct` | Multipart → /admin/products or JSON |
| `DELETE /admin/deleteImage` | A | `productController.deleteImage` | JSON |
| `GET /admin/orderList` | A | `orderController.orderList` | orderList • search, page |
| `GET /admin/orderView/:orderId` | A | `orderController.orderView` | order-view |
| `GET /admin/orderEdit/:orderId` | A | `orderController.EditStatusPage` | order-statusEdit |
| `POST /admin/orderEdit/:orderId` | A | `orderController.EditStatus` | Redirect /admin/orderList or text |
| `GET /admin/coupon` | A | `coupenController.CoupenPage` | couponPage • page |
| `POST /admin/addCoupon` | A | `coupenController.addCopen` | Redirect /admin/coupon or text |
| `DELETE /admin/coupon/:couponId` | A | `coupenController.deleteCoupon` | HTTP status |
| `PATCH /admin/coupon/:couponId` | A | `coupenController.editCoupon` | Text |
| `GET /admin/filterOrder` | A | `saleReportControllers.saleFilter` | JSON • filterType, page, limit |
| `GET /admin/filterbyDate` | A | `saleReportControllers.saleFilterByDate` | JSON • startDate, endDate |
| `POST /admin/downloadReport` | A | `saleReportControllers.downloadReport` | XLSX stream |
| `POST /admin/saleReportDownloadPDF` | A | `saleReportControllers.downloadPdfFormat` | PDF stream |
| `GET /admin/Referals` | A | `referralController.ReferralPage` | referal-page |

## Feature checklist and test design

Run against disposable fixtures only after approval. For each ID record baseline and replacement results, HTTP method/path, status, content type, redirects, relevant session and database changes, plus a redacted test log or screenshot and commit. Capture existing failures separately. An unchecked item makes no claim that the current app succeeds.

### Storefront and account

- [ ] U01 Open desktop and mobile headers and footers signed out and in. Check menus, account links, logout POST, wallet, cart and wishlist badges after refresh and mutations. Compare missing links separately. Follow About ↔ Contact and verify the guest gate.
- [ ] U02 Request /pageNotFound, /admin/pageError and an unknown path. Record actual status, navigation and template vs Express fallback.
- [ ] U03 Seed 21+ visible products plus blocked and hidden-category examples. Check home hero slides, calls to action, listed category links, newest 20, hover images, offer badges, wishlist state, add buttons and guest login prompt.
- [ ] U04 Visit /shoppingPage with and without login. Verify newest first, 12 per page, empty and last pages, listed categories only. Exercise limited edition banner with fixture ID 6790862368da509cc45c7ad6 visible, blocked and absent. Inspect its link for stray template text.
- [ ] U05 Filter by category and clear it. Check newest first, 10 per page, category history write and session filterProduct. Compare direct unlisted IDs and next-page links to the default listing.
- [ ] U06 Test inclusive gt/lt bounds at 0, 20000, 25000, 30000 and 50000, lowToHigh/highToLow and 12 per page. Check discounted prices, selected label, history and session page. Compare aA-zZ, zZ-aA (English collation), featured and fallback newest order, including page count with hidden categories.
- [ ] U07 POST query to /search with partial mixed-case names, empty and missing matches. Compare fresh-session regex search with search after filtering, which uses only the nonempty cached page. Check newest order, 10 per page, back/refresh and pagination. Links using GET /search have no GET handler.
- [ ] U08 Open /productDetails?id=… as guest and member. Check thumbnail swap, hover zoom/reset, description, stock, offer/regular price, wishlist, cart and up to four same-category related items excluding self. Compare unavailable redirect home and malformed ID error. Distinguish static review content from working actions.
- [ ] U09 Compare sale price with neither offer, product only, category only, equal and competing offers. Verify higher percentage wins, displayed discounted value floors, percentage labels and stored prices across listing, details, wishlist, cart, checkout, order and reports. Include fractional results.
- [ ] U10 Register with valid and invalid name/email, 10-digit phone, password length 8 with letters and digits, mismatched confirmation, existing email, optional valid/invalid referalCode. Inspect mail sink for six-digit OTP, failure handling, 299-second UI timer, resend, wrong and correct OTP. Confirm bcrypt hash, one user, login target and timing of wallet creation. Mail is sent before referral validation.
- [ ] U11 Generate and copy uppercase name plus four-digit referral code in profile. Register a referred account, verify refferedCode and +1000 referrer points. Compare every synthetic wallet before/after to identify the actual credit recipient.
- [ ] U12 Try local login for missing, admin, blocked, wrong-password and valid users. Check returnTo with query, already-signed-in redirect, initial counts and wallet initialization. Exercise U with browser, XHR and JSON, block an existing session, log out and revisit protected pages.
- [ ] U13 Simulate Google consent, refusal, first and returning identities and local email conflict. Check callback, wallet, Passport restore, profile and badge differences, and blocked-account behavior. Use test identities only for any live sandbox check.
- [ ] U14 Exercise forgot email known/unknown, mail failure, OTP timer/resend, wrong and valid code, mismatch and matching reset, then old/new login. In profile test change-password email mismatch, matching email, 60-second timer, resend via /resend-otp, wrong and valid OTP, confirmation and redirect. Check server authorization independently of timers.
- [ ] U15 Open profile tabs and hashes for orders, addresses, account details and Referral. Edit name and phone, check validation, persistence, header freshness and Google account controls. Verify newest orders five per page.
- [ ] U16 Add first and additional Home/Office addresses from profile and checkout. Validate required fields, six-digit PIN and both phones, edit/delete by embedded id, confirm/cancel, reload. Compare hidden redirectTo=checkout with checkout modal submission and missing IDs.
- [ ] U17 Add wishlist items from home, shop and detail, repeat, remove, reload and add to cart from wishlist. Check empty state, saved offer price, current stock label, blocked/unlisted filtering and counts.

### Cart, checkout and after-sales

- [ ] C01 Start with no cart. Add one item repeatedly up to five, then exceed the limit, try missing/out-of-stock items and add a second line. Compare distinct line badge, stored price, totals and immediate inventory decrement on each accepted add.
- [ ] C02 Increase/decrease quantity, test last unit and insufficient stock, remove a line and verify stock restoration, badge and empty state. Compare missing cart/item and hidden products. Check response status vs success and totalPrice vs displayed line total.
- [ ] C03 Open checkout for absent, empty, fully hidden and mixed carts. Compare redirect, subtotal and eligible lines. Select saved address, try no/invalid address, change regular (free) ↔ fast (₹80) before and after discounts.
- [ ] C04 List, copy, apply and remove coupon. Try unknown, inactive, expired, exact/below minimum, exhausted, previously used and valid. Check fixed discount preview without consumption. Compare UsageLimit and userId changes for each payment outcome including failed and retried payments.
- [ ] C05 Place COD at ₹14,999, ₹15,000 and above after delivery and discount. Controller rejects totals ≥ ₹15,000 despite wording. Inspect coupon use on rejection. Check ORD identifier, address/item snapshots, floored subtotal/total, offer totals, Pending defaults, cleared cart/count and success URL.
- [ ] C06 Create Razorpay test order in INR (amount ×100), open Checkout and simulate captured, uncaptured, missing/invalid signature, provider error and dismissal. Verify server HMAC and payment lookup, Paid vs Failed, paymentId, coupon, cart and success/failure pages with query orderId. New failed orders also clear the cart. Check /oderFailure spelling and return links.
- [ ] C07 Retry Failed orders from both profile and detail with test payments. Confirm same MongoDB record and public ID on success, Paid status, coupon accounting and unchanged unrelated cart. Record rejected retry, uncaptured response and repeat submission behavior.
- [ ] C08 Pay by wallet with missing, insufficient, exact and surplus balance. Check Paid order, floored debit, UUID onlinePurchase entry, coupon and cart state. Compare server total with displayed amount.
- [ ] C09 Open wallet, check balance, referral points and descending transactions, purchases and refunds. Test add-money modal validations with synthetic fixtures only (positive amount, card/bank/PayPal choices and conditional detail). Verify local credit, transaction and reload. No external settlement is implemented.
- [ ] C10 Open history and order details by MongoDB ID, compare snapshot, products, address, payment, totals, status and available actions. Download browser-generated Invoice.pdf and inspect readability and totals.
- [ ] C11 Cancel Pending and Confirmed with reason, check status, restored quantities and wallet refund history for Online/wallet vs COD. Try Shipped rejection and terminal states with a timeout. Check persisted state after response.
- [ ] C12 Return a Deliverd order before, at and after ten days from deleiverdDate using a fixed clock. Check Returned, wallet credit for all three methods, history and unchanged stock. Check repeat actions and refund uniqueness in isolation.

### Admin

- [ ] A01 Open protected pages and actions without A. Check login errors, non-admin credentials, valid JSON login, menu highlighting, signed-in login redirect and logout including simultaneous storefront session.
- [ ] A02 Compare initial top ten products and categories by summed item quantity, images and charts with seeded orders. Check daily, weekly, monthly, yearly and all-time filterValue, empty intervals and more than ten results. Filter aggregations lack the initial limit.
- [ ] A03 Search non-admin customers by partial name/email, clear, paginate newest ten, block/unblock with confirmation and check existing sessions and subsequent login.
- [ ] A04 Page newest categories ten at a time. Create/edit name and description, test case-insensitive substring duplicate check and unchanged name. List/unlist and compare storefront, cart, wishlist and product selector.
- [ ] A05 Add, edit and remove category and product offers. Test UI bounds above zero through 100, cancellation, displayed percentages and persisted values. Product offerAmount floors on add and rounds up on edit, resets with offer on removal.
- [ ] A06 Search product names, clear, paginate newest ten, block/unblock. Create with listed category by name, validate required image, name, description, stock and prices, duplicate and invalid category. Edit by ID, change category, compare zero/nonzero quantity status and duplicate handling.
- [ ] A07 In isolated upload storage preview, crop, save and submit one through four images, test fifth-file rejection. Verify Multer timestamp-originalname files in public/uploads/re-image/resized, Sharp 440×440 copies in parent on create, filenames and order in MongoDB. Append on edit and delete one, inspect both directories and displayed URLs. Edit skips Sharp and delete targets only parent.
- [ ] A08 Search orderId, clear, page newest ten and view buyer, items, payment and totals. Check edit options Pending → Confirmed/Cancelled, Confirmed → Shipped/Cancelled, Shipped → Deliverd, then terminal and Returned cases. Verify body orderId, saved status, date and effects on payment, stock and wallet separately from customer cancellation.
- [ ] A09 Page coupons newest five with clamped page numbers. Create active/inactive, test trimmed code length ≥4, case-insensitive duplicate, positive discount below positive minimum, usage >0 through 5 and today/past expiry. Edit amount, minimum, usage and expiry, delete and check missing ID and checkout visibility. Edit validation differs.
- [ ] A10 Visit /admin/Referals and compare users with non-null referral codes and displayed referral data to fixtures.
- [ ] A11 Check sales report ten per page, totals across all orders including failed/cancelled/returned, count, coupon and product discounts. Compare filterType daily/weekly/monthly/yearly/default, page/limit and custom startDate/endDate with missing dates, empty results and timezone boundaries.
- [ ] A12 Download Sales_Report.xlsx and Sales_Report.pdf from initial and filtered tables. Verify attachment headers, stream completion, row scope, buyer/address, products, quantities, payment, discounts, subtotal, net and summary with multiple pages. Exports consume different browser-built payloads.

## Risks and decisions to track

| Priority | Evidence and impact | Migration treatment |
|---|---|---|
| Critical | wallet.ejs sends raw card/account details or email to walletController, which saves additionalDetails and credits the submitted amount directly. Checkout trusts client totalAmount for gateway creation and wallet sufficiency. Verification checks signature and capture but lacks explicit amount and currency reconciliation against the cart. | Never use real financial data. Keep sensitive fields out of SSR, logs and evidence. Agree a verified funding flow and server amount checks before live use. |
| Critical | No explicit CSRF check found. Address edit/delete, customer order reads/actions and failed-payment retry use identifiers without consistent owner scope. Admin flag checks any admin. Password writes use session.email without a verified-OTP marker. OTP is shared across flows, logged and lacks a server expiry check. Signup temporarily stores plaintext password in session. | Record gaps privately with synthetic isolation tests. Agree fixes separately before release. Require server owner/role checks, purpose-bound OTP verification and CSRF enforcement on mutations including multipart. Keep OAuth callback handling distinct. |
| High | Referral credit uses Wallet.findOne({}) without referrer ID. Cancellation checks method rather than paid status. Return checks date without an explicit status or prior-refund guard. Both can respond before wallet persistence. Admin sets deleiverdDate on Shipped, checks status map existence rather than membership and directly changes status without customer refund/restock logic. | Reconcile order, wallet and stock together. Decide correct recipient, refund eligibility, duplicate protection and return clock before changing logic. |
| High | Cart reserves stock before checkout. No reservation expiry found. Quantity update rejects a resulting zero stock while add can take the last unit. Repeat add and quantity update round differently. Clearing the whole cart can drop hidden lines. Order, coupon, inventory and wallet writes are separate. COD can consume coupon before limit rejection. Coupon preview uses _id but placement compares session object strings. | Snapshot each write and failure path. Test concurrent tabs and interrupted requests on isolated data. Do not consolidate paths until differences are understood. |
| High | Session object shapes differ. Login badge checks category.isBlocked instead of isListed. Filter GETs persist history and cached pages. Search, OTP and password steps render HTML from POST. | Disable prefetch on side-effecting links. Preserve browser navigation and request semantics. Never cache or serialize whole user/session documents. Avoid duplicate SSR requests. |
| Medium | Category filter does not consistently enforce listing. Name-sort count includes hidden categories. History writes searchedOn while schema has searchOn. Pagination can drop filters. Admin edit duplicate query uses producName. Product create passes brand/size/material outside schema. | Compare current fixtures and note discrepancies separately from migration regressions. Keep exact schema. |
| Medium | Express tolerates case and trailing slash variations such as /wishList, /checkout, /reset-Password and /admin/editcategory. Footer requests unregistered /wishlistCount. /conatctPage, /home, root /pageerror and template HTML links have no matching application routes. Some admin scripts and relative assets may be missing. | Inventory actual browser requests, preserve working aliases and distinguish broken links from existing functionality. Keep public asset URLs and persistent writable upload storage. Review file type, size and safe deletion scope. |
| Medium | Date filtering mixes local time and UTC, preset end times differ. Initial report divides count by ten without rounding. XLSX handler references res.end without calling it. Some error branches only log. | Freeze clock/timezone, include boundary orders and partial last pages, use timeouts and open actual files. |

## Proposed migration after approval

### Phase 2 · Establish the baseline first

1. Create a new branch from the approved baseline, e.g. `migration/next-ui`. Preserve unrelated files. Record Node, lockfile and browser versions. Make the first implementation work characterization tests against unchanged Express/EJS. No Next setup before baseline capture.
2. Start the existing process on a separate test port with explicit test-only environment **before** dotenv or controller imports. Fail closed unless the MongoDB database is disposable and allowlisted and payment credentials are sandbox-only. Use isolated temporary upload copies, mail sink, mocked Google and Razorpay responses, then documented sandbox checks. Never reuse the running app's database or credentials. Block unintended outbound requests.
3. Use JavaScript HTTP tests with a cookie jar and browser journeys for forms, scripts, files and redirects. Seed synthetic admin, blocked/local/Google users, two independent buyers and wallets, visible/hidden inventory, fractional offers, coupons, addresses and orders spanning all statuses and date boundaries. Reset only test fixtures. Capture before/after DB state, session behavior, screenshots, response contracts and baseline failures. Record missing sandbox access as untested.

### Phase 3 · One feature per commit

Keep Express as the single public origin and session owner. Mount an explicit allowlist of migrated page GETs behind their original guards and dispatch to the Next App Router handler. Route Next assets separately. Keep existing static/upload paths, Passport, POSTs, JSON actions, multipart and binary downloads in Express. Unmigrated routes continue to use EJS. Never let a Next catch-all swallow Express endpoints. Test both development and production startup.

Extract existing queries and business rules incrementally into server-only JavaScript services. Let guarded Express JSON endpoints expose minimal page data with stable IDs, dates, errors and safe user fields. Server Components request these through a configured trusted internal origin with the incoming session cookie and no shared cache. Keep session writes, Set-Cookie and returnTo on the outer Express request. For mutating page reads use a single service call on the outer request with request-scoped data passed to SSR, avoiding a second session writer. Preserve legacy form URLs via Express adapters for POST-rendered steps including /search and OTP screens. Prove form refresh, validation, history, redirects and JavaScript-disabled behavior before retiring adapters. Do not put passwords or OTPs in URLs.

| Sequence | Deliverable | Baseline IDs |
|---|---|---|
| 1 Layout | Tailwind tokens, shared navigation, badges, footer, errors, About and Contact | U01–02 |
| 2 Home | SSR hero, categories, gallery and guest actions | U03, U09 |
| 3 Product list | Authenticated SSR listing, filters, search and paging | U04–07, U09 |
| 4 Product page | Public SSR product, related art and interactive zoom | U08–09 |
| 5 Auth | Local, Google, OTP, recovery, shared session behavior | U10–14 |
| 6 Cart | Wishlist, inventory, quantities and badges | U17, C01–02 |
| 7 Checkout | Address selection, coupons, delivery, three payment paths and result pages | U16, C03–08 |
| 8 Orders | History, detail, invoice, retry, cancellation and return | U15, C07, C10–12 |
| 9 Profile | Account, password, addresses, referral and wallet | U11, U14–16, C09 |
| 10 Admin | Login, dashboard, management, uploads, referrals and reports in small slices | A01–12 |

Use **Midnight garage gallery** throughout. Define near-black carbon, off-white and one red-orange accent as Tailwind design tokens. Use wide bold headings, legible body text, large hero, spotlighted framed artwork and restrained transitions. Use existing local images only, no new car logos or downloaded photos. Keep admin tables and forms simple. Use Server Components by default, small client components for interactions such as menus, zoom, form feedback, checkout, charts and cropping.

### Gates for every slice and final handoff

- [ ] G01 Compare legacy and new HTTP/browser tests, including access, validation, cookies, route aliases, errors, DB effects and cross-feature flows. Test separate sessions for isolation. Check initial catalogue/product HTML before hydration and no sensitive payloads.
- [ ] G02 Check mobile, tablet and desktop, keyboard order, visible focus, labels, dialogs, contrast, meaningful image alternatives, reduced motion, loading/empty/error states, network failures and console errors. Save redacted screenshots.
- [ ] G03 Run the full regression suite and production build after each slice. Fix regressions, attach evidence and update this checklist. Remove an old view only once the replacement passes, rerun gates after removal, then commit. Keep per-route fallback until cutover and revert the affected commit if needed. Avoid broad staging of uploads.
- [ ] G04 Smoke-test the built app on the same origin. Update README with installation, development, test, build/start, environment names, callbacks and upload storage. Provide final proof by ID, changes, known failures and untested items. No release sign-off until all required checks pass.

Phase 1 and Phase 2 approved. See [baseline results](tests/BASELINE.md). Original checklist remains a specification. Individual checks below record implementation evidence.

## ISSUES · pre-migration review, 26 December 2026

Source review against 15165ab. Priorities reflect impact. No production data inspection or active probes. The original inventory above records prior behavior, including defects. Approved exceptions include authorization, OTP, CSRF, validation, link, checkout, pricing and refund fixes, Razorpay-only top-ups, and two new collections for sessions and payment attempts. Test with synthetic data only.

| ID | Severity | File | Impact and proposed correction |
|---|---|---|---|
| S1 | Critical | controllers/user/profileController.js, userController.js | Password writes depend on session email without proof of verification. OTPs are shared and logged. Bcrypt cost 10 is used but the signup session contains a plaintext password. Hash before storing, bind random codes to purpose, identity and expiry, limit attempts and require single-use authorization. Remove sensitive logging. |
| S2 | Critical | controllers/user/orderController.js, profileController.js, checkoutcontroller.js | Address mutations, orders and retries are inconsistently scoped. Require session ownership at every lookup and mutation, including refund recipient. Cart and wishlist use session IDs. Add cross-account regression coverage. |
| S3 | Critical | controllers/user/walletController.js, views/user/wallet.ejs | Unsettled amounts credit balances and sensitive payment details are stored. Replace with captured, server-bound Razorpay top-ups. Do not display old details. Existing records need separate owner-led review before any cleanup. |
| S4 | Critical | controllers/user/checkoutcontroller.js | Browser amounts influence gateway orders and wallet checks. HMAC alone lacks user, amount and replay binding. Price on server, bind to provider ID, verify captured amount/currency/status, use durable uniqueness and transactions. No existing webhook endpoint. Never accept an unsigned callback as settlement. |
| S5 | High | controllers/user/cartController.js, orderController.js, controllers/admin/orderController.js | Stock is reserved in multiple writes. Refunds can repeat or use failed payments. Enforce quantity bounds, conditional reservations, valid transitions and idempotent stock and balance changes. |
| S6 | High | app.js, config/passport.js, middlewares/auth.js | Memory sessions, no explicit SameSite, secure false, role flag and unsafe returnTo. Rotate on login, persist sessions, use secure production cookies, verify admin ID, allow local destinations only. No JWT implementation. |
| S7 | High | app.js, routes, views | No explicit CSRF or login throttling, missing defensive headers. No permissive CORS middleware found. Require session tokens, same-origin checks, OAuth state, rate limits and security headers. |
| S8 | High | helpers/multer.js, controllers/admin/productController.js | Original names and unconstrained uploads, inconsistent image copies and deletion paths. Bound size and count, validate decoded image, randomize names and constrain deletions to product files. |
| S9 | High | controllers/user/userController.js, controllers/admin/*.js, views/admin/dashboard.ejs | Query type confusion, unescaped regex searches and dynamic HTML can expose records or execute unwanted markup. Validate primitive inputs, escape search, render text through React and avoid raw HTML. |
| S10 | High | controllers/user/userController.js | Referral wallet query lacks recipient. Credit only the referrer and avoid repeat grants. |
| S11 | Critical | package-lock.json | Initial npm audit after Next installation reported 29 entries including 6 critical, 15 high, 6 moderate and 2 low. Upgrade affected dependency groups, remove obsolete packages, rerun clean audit. |
| S12 | Medium | controllers/user/userController.js, views/partials, routes, app.js | Missing limited-edition lookup can break catalogue, links use wrong paths, templates include inert controls and some errors hang. Use null-safe rendering, canonical links and explicit error responses. |
| S13 | Medium | app.js, controllers, .gitignore | Secrets and OTPs must stay out of logs. Limited history checks for tracked .env and common credential patterns returned no matches. This is not proof of absence. Rotate credentials if exposed, and invalidate logged OTPs. |

### Dependency inventory

Baseline direct versions from the committed lockfile. Target versions queried from the npm registry latest endpoint. A dash indicates a candidate or newly added package. The original lockfile also lists the exact transitive tree. Node 22.18.0 → 26.15.1 per the [Node release index](https://nodejs.org/dist/index.json), npm target 12.2.3. Local disposable MongoDB 8.0.1. Configured server reported 8.0.40-patch-1d3ae863dea via version-only buildInfo. No database upgrade.

| Package | Baseline | Registry stable |
|---|---|---|
| [@playwright/test](https://registry.npmjs.org/@playwright/test/latest) | - | 1.66.1 |
| [@tailwindcss/postcss](https://registry.npmjs.org/@tailwindcss/postcss/latest) | - | 4.3.5 |
| [autoprefixer](https://registry.npmjs.org/autoprefixer/latest) | - | 10.7.1 |
| [axios](https://registry.npmjs.org/axios/latest) | 1.7.9 | 1.23.0 |
| [bcrypt](https://registry.npmjs.org/bcrypt/latest) | 5.1.1 | 6.0.0 |
| [chart.js](https://registry.npmjs.org/chart.js/latest) | 4.4.7 | 4.6.4 |
| [connect-flash](https://registry.npmjs.org/connect-flash/latest) | 0.1.1 | 0.1.1 |
| [connect-mongo](https://registry.npmjs.org/connect-mongo/latest) | - | 6.0.0 |
| [dotenv](https://registry.npmjs.org/dotenv/latest) | 16.4.5 | 18.0.10 |
| [ejs](https://registry.npmjs.org/ejs/latest) | 3.1.10 | 7.0.2 |
| [exceljs](https://registry.npmjs.org/exceljs/latest) | 4.4.0 | 4.4.0 |
| [express-rate-limit](https://registry.npmjs.org/express-rate-limit/latest) | - | 8.7.6 |
| [express-session](https://registry.npmjs.org/express-session/latest) | 1.18.1 | 1.19.0 |
| [express](https://registry.npmjs.org/express/latest) | 4.21.1 | 5.3.0 |
| [helmet](https://registry.npmjs.org/helmet/latest) | - | 9.0.0 |
| [html2canvas](https://registry.npmjs.org/html2canvas/latest) | 1.4.1 | 1.4.1 |
| [jspdf](https://registry.npmjs.org/jspdf/latest) | 2.5.2 | 4.2.1 |
| [lucide-react](https://registry.npmjs.org/lucide-react/latest) | - | 1.96.0 |
| [mongodb](https://registry.npmjs.org/mongodb/latest) | 6.11.0 | 8.0.0 |
| [mongoose](https://registry.npmjs.org/mongoose/latest) | 8.8.3 | 9.13.6 |
| [multer](https://registry.npmjs.org/multer/latest) | 1.4.5-lts.1 | 2.5.0 |
| [next](https://registry.npmjs.org/next/latest) | - | 16.5.3 |
| [nodemailer](https://registry.npmjs.org/nodemailer/latest) | 6.9.16 | 11.4.0 |
| [nodemon](https://registry.npmjs.org/nodemon/latest) | 3.1.7 | 3.1.14 |
| [passport-google-oauth20](https://registry.npmjs.org/passport-google-oauth20/latest) | 2.0.0 | 2.0.0 |
| [passport](https://registry.npmjs.org/passport/latest) | 0.7.0 | 0.7.0 |
| [pdfkit](https://registry.npmjs.org/pdfkit/latest) | 0.16.0 | 0.21.0 |
| [postcss](https://registry.npmjs.org/postcss/latest) | - | 8.5.35 |
| [razorpay](https://registry.npmjs.org/razorpay/latest) | 2.9.5 | 2.9.9 |
| [react-dom](https://registry.npmjs.org/react-dom/latest) | - | 19.3.1 |
| [react](https://registry.npmjs.org/react/latest) | - | 19.3.1 |
| [sharp](https://registry.npmjs.org/sharp/latest) | 0.33.5 | 0.35.6 |
| [tailwindcss](https://registry.npmjs.org/tailwindcss/latest) | - | 4.3.5 |
| [uuid](https://registry.npmjs.org/uuid/latest) | 11.0.3 | 14.0.3 |

Use [Next custom server](https://nextjs.org/docs/app/guides/custom-server) with React and React DOM for SSR and hydration. [Tailwind and its PostCSS adapter](https://tailwindcss.com/docs/installation/framework-guides/nextjs) compile tokens and utilities. Autoprefixer is unnecessary with Tailwind 4. Lucide React supplies interface icons. Playwright Test drives browser journeys. Helmet supplies response headers, express-rate-limit limits abuse and connect-mongo persists sessions. Review [Express 5 changes](https://expressjs.com/en/guide/migrating-5/), [Mongoose 9 migration](https://mongoosejs.com/docs/migrating_to_9.html) and [server compatibility](https://mongoosejs.com/docs/compatibility.html) before cutover. Remove unused packages rather than shipping dormant integrations.
- [x] Set up Node LTS and stable Next React Tailwind build · production build passed, all Node tests passed including parent.
- [x] S1 Remove sensitive logging and require purpose-bound password verification · production build passed, 22 Node tests passed including parent.
- [x] S2 Enforce buyer ownership on addresses orders and retries · production build passed, 23 Node tests passed including parent.
- [x] S11 Upgrade MongoDB client group and isolate replica set tests · production build passed, 23 Node tests passed including parent.
- [x] S3 Verify Razorpay wallet credits and deduplicate settlements · production build passed, 23 Node tests passed including parent.
- [x] S4 Price checkout on the server and bind captured payments to orders · production build passed, 23 Node tests passed including parent.
- [x] S5 Guard stock reservation order transitions and refunds atomically · production build passed, 23 Node tests passed including parent.
- [x] S11 Upgrade Express sessions upload and HTTP security packages · production build passed, 23 Node tests passed including parent.
- [x] S6 Rotate sessions verify admin identity and require OAuth state · production build passed, 23 Node tests passed including parent.
- [x] S7 Enforce CSRF request limits headers and primitive input checks · production build passed, 23 Node tests passed including parent.
- [x] S8 Bound validate and re-encode product images before storage · production build passed, 23 Node tests passed including parent.
- [x] S10 Direct referral credits to the referrer wallet · production build passed, 23 Node tests passed including parent.
- [x] S11 Upgrade authentication mail and payment dependencies and drop unused packages · production build passed, 23 Node tests passed including parent.
- [x] S11 Upgrade charts invoices and PDF reports · production build passed, 23 Node tests passed including parent.
- [x] Install stable Playwright browser test runner · production build passed, 23 Node tests passed including parent.
- [x] S9 Treat product customer and order queries as literal text · production build passed, 23 Node tests passed including parent.
- [x] U01 U02 Render gallery layout navigation information and errors with Next · production build passed, 23 Node tests passed including parent.
- [x] U03 U09 Build Midnight Garage hero and server-rendered featured gallery · production build passed, 23 Node tests passed including parent.
- [x] U04 through U07 Migrate catalogue filters search and paging · production build passed, 23 Node tests passed including parent.
- [x] U08 Migrate framed artwork detail zoom and related prints · production build passed, 23 Node tests passed including parent.
- [x] U10 U12 U13 U14 Move sign in registration and password forms to React · production build passed, 23 Node tests passed including parent.
- [x] U17 C01 C02 Migrate cart and wishlist controls · production build passed, 23 Node tests passed including parent.
- [x] C03 through C08 Migrate delivery coupons and verified checkout · production build passed, 23 Node tests passed including parent.
- [x] C10 C11 C12 A08 Migrate invoices order detail returns and status changes · production build passed, 23 Node tests passed including parent.
- [x] U11 U15 U16 C09 Migrate order history profile addresses referrals and wallet · production build passed, 23 Node tests passed including parent.
- [x] A03 A08 A10 Migrate customer access order search and referral lists · production build passed, 23 Node tests passed including parent.
- [x] A04 A05 Migrate category visibility editing and offers · production build passed, 23 Node tests passed including parent.
- [x] A05 A06 A07 Migrate product inventory crop preview and image controls · production build passed, 23 Node tests passed including parent.
- [x] A09 Migrate coupon creation validation editing and deletion · production build passed, 23 Node tests passed including parent.
- [x] S11 Replace ExcelJS with write-excel-file and verify cell values with fflate · production build passed, 23 Node tests passed including parent.
- [x] A02 Migrate quantity rankings and time filters to accessible charts · production build passed, 23 Node tests passed including parent.
- [x] A11 A12 Migrate sales reports and export server-calculated filtered rows · production build passed, 23 Node tests passed including parent.
- [x] G01 G02 Exercise real Chrome flows and serialize Express queries for React · production build passed, 23 Node tests passed including parent. Playwright passed at 390 and 1440 px.
- [x] G03 Retire all 44 EJS files and legacy rendering dependencies · production build passed, 23 Node tests passed including parent. Playwright passed at 390 and 1440 px.
- [x] Refresh mongoose@9.14.2 on the verified runtime · production build passed, 23 Node tests passed including parent.
- [x] Refresh nodemailer@11.4.1 on the verified runtime · production build passed, 23 Node tests passed including parent.
- [x] Self-host Archivo with Next font and tune hero spacing with stable Lucide · production build passed, 23 Node tests passed including parent. Playwright passed at 390 and 1440 px.
- [x] Publish canonical product metadata and a visibility-filtered sitemap · production build passed, 23 Node tests passed including parent.
- [x] Share gallery and checkout pricing with unit tests for offer precedence and rounding · production build passed, 25 Node tests passed including parent.
- [x] S13 Limit error logging and verify keyboard navigation reduced motion and tablet checkout · production build passed, 25 Node tests passed including parent. Playwright passed at 390, 820 and 1440 px.
- [x] Format React pages services and regression suites for maintenance · production build passed, 25 Node tests passed including parent.

## Native route checkpoints

- [x] P01 Capture navigation and reject unexpected browser dialogs | production build, Node suite and Chrome journeys at 390, 820 and 1440 passed.
- [x] P02 Route storefront and admin through native Next pages and expose guarded JSON reads | production build, Node suite and Chrome journeys at 390, 820 and 1440 passed.
- [x] P03 Navigate with Next Link and searchable URL forms | production build, Node suite and Chrome journeys at 390, 820 and 1440 passed.
- [x] P04 Introduce white gallery and cobalt theme admin workspace and loading skeletons | production build, Node suite and Chrome journeys at 390, 820 and 1440 passed.
- [x] P05 Replace browser confirmations with Radix dialogs and Sonner notifications | production build, Node suite and Chrome journeys at 390, 820 and 1440 passed.
- [x] P06 Synchronize cart and wishlist controls with scoped Zustand state | production build, Node suite and Chrome journeys at 390, 820 and 1440 passed.
## Workspace checkpoints

- [x] W1 Split frontend backend and shared price workspaces | Build, Node and Chrome tests passed.
- [x] W2 Serve App Router and Express independently over a same-origin API | Build, Node and Chrome tests passed.
- [x] W3 Group routes by audience and isolate UI features, state and data access | Build, Node and Chrome tests passed.
- [x] W4 Startup synchronization | 26 Node checks passed. Chrome returned 200 for home, a product with loaded artwork, login and admin login. Guest cart redirected to login.
- [x] Restore original carousel banners and retire About and unused EJS assets | Production build, Node tests and Chrome journeys at 390, 820 and 1440 passed.
- [x] Separate account details orders addresses wallet and referrals | Production build, Node tests and Chrome journeys at 390, 820 and 1440 passed.
- [x] Add My Coupons and share checkout eligibility rules | Production build, Node tests and Chrome journeys at 390, 820 and 1440 passed.
