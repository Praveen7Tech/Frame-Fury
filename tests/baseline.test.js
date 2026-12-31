const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const bcrypt = require('bcrypt')
const sharp = require('sharp')
const { start, wait } = require('./harness')

const buyer = { email: 'buyer@example.invalid', password: 'BuyerTest123' }
const admin = { ...buyer, email: 'admin@example.invalid' }
const address = {
  name: 'Alex Test',
  city: 'Kochi',
  landMark: 'Park',
  state: 'Kerala',
  addressType: 'Home',
  pincode: '682001',
  phone: '9000000000',
  altPhone: '9000000001',
}
const patch = { method: 'PATCH' },
  del = { method: 'DELETE' },
  put = { method: 'PUT' }
const form = { form: true }

test('FrameFury Express baseline', async (t) => {
  const {
    User,
    Product,
    Category,
    Address,
    Cart,
    Wallet,
    Order,
    Wishlist,
    Coupen,
    browser,
    uploads,
    mail,
    payments,
    gateway,
  } = await start(t)
  const password = await bcrypt.hash(buyer.password, 4)
  const product = {
    productName: 'Amber Road',
    description: 'Gallery print',
    regularPrice: 1200,
    salePrice: 1000,
    offer: 10,
    offerAmount: 100,
    quantity: 10,
    productImage: ['one.png', 'two.png'],
  }
  let user, item, category, selectedAddress, line, order, coupon, shop, staff
  const wallet = () => Wallet.findOne({ userId: user._id })
  const stock = async () => (await Product.findById(item._id)).quantity
  const cart = () => Cart.findOne({ userId: user._id })
  const otp = () => mail.at(-1).text.match(/\d{6}/)[0]
  async function eventually(read, expected) {
    for (let i = 0; i < 50; i++) {
      if ((await read()) === expected) return
      await wait(40)
    }
    assert.equal(await read(), expected)
  }

  t.beforeEach(async () => {
    for (const model of [User, Product, Category, Address, Cart, Wallet, Order, Wishlist, Coupen]) {
      await model.deleteMany({})
    }
    mail.length = payments.length = 0
    await require('mongoose').model('PaymentAttempt').deleteMany({})
    gateway.amount = undefined
    gateway.status = 'captured'
    user = await User.create({ name: 'Alex', email: buyer.email, password, phone: address.phone })
    await User.create({ name: 'Manager', email: admin.email, password, isAdmin: true })
    category = await Category.create({ name: 'Classics', description: 'Cars', categoryOffer: 20 })
    item = await Product.create({ ...product, category: category._id })
    line = { productId: item.id }
    const book = await Address.create({ userId: user._id, address: [address] })
    selectedAddress = book.address[0].id
    order = { paymentMethod: 'COD', deliveryMethod: 'regular', selectedAddress }
    coupon = await Coupen.create({
      name: 'SAVE',
      minimumPrice: 500,
      offerPrice: 50,
      expireOn: new Date(Date.now() + 86400000),
      UsageLimit: 3,
    })
    shop = browser()
    staff = browser()
    await shop('/login', buyer, '/', form)
    assert.equal((await staff('/admin/login', admin)).success, true)
  })

  await t.test('S2 isolate orders, address book, cart and payment retries by buyer', async () => {
    await shop('/addToCart', line)
    await shop('/placeOrder', order)
    const saved = await Order.findOne()
    const other = browser()
    const email = 'second@example.invalid'
    await User.create({ name: 'Second', email, password })
    await other('/login', { ...buyer, email }, '/')
    for (const route of ['/orderDetails/' + saved.id, '/editAddress?id=' + selectedAddress])
      await other(route, undefined, 404)
    await other('/deleteAddress?id=' + selectedAddress, undefined, 404, del)
    await other('/editAddress?id=' + selectedAddress, address, '/pageNotFound')
    await other('/orderCancel/' + saved.id, {}, 404)
    await other('/ReturnOrder/' + saved.id, {}, 404)
    await other('/verifyRazorPayOrder', { id: saved.id }, 404)
    await other('/addToCart', line)
    assert.equal((await cart()).items.length, 0)
    assert.equal((await Order.findById(saved.id)).orderStatus, 'Pending')
  })

  await t.test('U01 U12 A01 • guest guards, returnTo, blocked sessions and logout', async () => {
    const guest = browser()
    await guest('/admin/users', undefined, '/admin/login')
    await guest('/admin/login', buyer, 400)
    await guest('/login', buyer, 403, { noToken: true })
    await guest('/login', { email: { value: buyer.email } }, 400)
    const denied = await guest('/addToCart', line, 401)
    assert.equal(denied.redirectUrl, '/login')
    await guest('/cart', undefined, 401, { accept: 'application/json' })
    await guest('/shoppingPage?page=2', undefined, '/login')
    assert.match(await guest('/login', { ...buyer, password: 'wrong' }), /Incorrect password/)
    await guest('/login', buyer, '/shoppingPage?page=2', form)
    await guest('/login', undefined, '/')
    assert.equal((await wallet()).balance, 0)
    await guest('/logout', {}, '/login')
    await guest('/cart', undefined, '/login')
    await staff('/admin/blockCustomer', { id: user.id }, 200, patch)
    await shop('/userProfile', undefined, '/login')
    assert.match(await shop('/login', buyer), /blocked by admin/)
    await staff('/admin/unblockCustomer', { id: user.id }, 200, patch)
    await shop('/login', buyer, '/')
    await User.updateOne({ email: admin.email }, { isAdmin: false })
    await staff('/admin/users', undefined, '/admin/login')
    await staff('/admin/logout', {}, '/admin/login')
    await staff('/admin/', undefined, '/admin/login')
  })

  await t.test('U10 U11 • registration, referral, OTP resend, hash and wallet creation', async () => {
    const guest = browser()
    await Wallet.deleteMany({})
    const unrelated = await Wallet.create({
      userId: (await User.findOne({ isAdmin: true }))._id,
      balance: 7,
    })
    await Wallet.create({ userId: user.id, balance: 0 })
    const { referralCode } = await shop('/GenerateReferral', { name: 'Alex' })
    assert.match(referralCode, /^ALEX-\d{4}$/)
    const data = {
      ...buyer,
      name: 'Sam',
      email: 'new@example.invalid',
      phone: address.altPhone,
      cPassword: buyer.password,
      referalCode: referralCode,
    }
    assert.match(await guest('/signup', { ...data, email: buyer.email }), /already exist/)
    assert.match(await guest('/signup', data, 200, form), /verify-otp/)
    assert.equal(mail[0].to, data.email)
    await guest('/verify-otp', { otp: 'invalid' }, 400)
    await guest('/resend-otp', {})
    assert.equal(mail.length, 2)
    assert.equal((await guest('/verify-otp', { otp: otp() })).redirectUrl, '/login')
    const saved = await User.findOne({ email: data.email })
    assert.ok(await bcrypt.compare(data.password, saved.password))
    assert.equal(saved.refferedCode, referralCode)
    assert.equal((await User.findById(user.id)).referralPoint, 1000)
    assert.equal((await Wallet.findById(unrelated.id)).balance, 7)
    assert.equal((await wallet()).balance, 1000)
    await guest('/login', data, '/')
    assert.equal((await Wallet.findOne({ userId: saved.id })).balance, 0)
  })

  await t.test(
    'U13 • Google callback, returning user and local conflict (stubbed provider)',
    async (ctx) => {
      const google = require('passport')._strategy('google')
      ctx.mock.method(google._oauth2, 'getOAuthAccessToken', (code, params, done) => {
        done(null, code, 'fixture-refresh', {})
      })
      ctx.mock.method(google, 'userProfile', (token, done) => {
        done(null, {
          id: 'fixture-google',
          displayName: 'Test Google',
          emails: [{ value: token === 'conflict' ? buyer.email : 'google@example.invalid' }],
        })
      })
      const guest = browser()
      const grant = async (code, target) => {
        const state = await guest('/auth/google', undefined, 'oauth')
        assert.ok(state)
        await guest('/auth/google/callback?code=' + code + '&state=' + state, undefined, target)
      }
      await guest('/auth/google/callback?code=new', undefined, '/signup')
      await guest('/auth/google/callback?error=access_denied', undefined, '/signup')
      await grant('conflict', '/signup')
      await grant('new', '/')
      const account = await User.findOne({ googleId: 'fixture-google' })
      assert.equal((await Wallet.findOne({ userId: account.id })).balance, 0)
      assert.match(await guest('/userProfile'), /Test Google/)
      await guest('/logout', {}, '/login')
      await grant('return', '/')
      assert.equal(await User.countDocuments({ googleId: 'fixture-google' }), 1)
    },
  )

  await t.test('U14 • recovery and authenticated password change with captured email', async () => {
    const guest = browser()
    assert.match(await guest('/forgotPassword', { email: buyer.email }), /forgotPass-otpVerify/)
    assert.equal((await guest('/forgotPassword-otpVerify', { otp: 'wrong' })).success, false)
    await guest('/reset-password', { newPass: 'Invalid123', confirmPass: 'Invalid123' }, 403)
    await guest('/resend-forgot-otp', {})
    assert.equal(
      (await guest('/forgotPassword-otpVerify', { otp: otp() })).redirectUrl,
      '/reset-password',
    )
    const newPass = 'Changed987'
    await guest('/reset-password', { newPass, confirmPass: newPass }, '/login')
    await guest('/reset-password', { newPass, confirmPass: newPass }, 403)
    assert.match(await guest('/login', buyer), /Incorrect password/)
    await guest('/login', { ...buyer, password: newPass }, '/')
    assert.match(await guest('/changePassword', { email: buyer.email }), /verify-pass-otp/)
    assert.match(await guest('/verify-pass-otp', { otp: otp() }), /new-password/)
    await guest(
      '/updatePassword',
      { newPass: buyer.password, confirmPass: buyer.password },
      '/userProfile',
    )
    assert.ok(await bcrypt.compare(buyer.password, (await User.findById(user.id)).password))
  })

  await t.test('U01 U02 U03 U08 • public rendering, visibility, related items and errors', async () => {
    const guest = browser()
    const hidden = await Category.create({ name: 'Hidden', description: 'Hidden', isListed: false })
    const [blocked, unlisted] = await Product.create([
      { ...product, category: category.id, productName: 'Blocked Art', isBlocked: true },
      { ...product, category: hidden.id, productName: 'Unlisted Art' },
      { ...product, category: category.id, productName: 'Other Print' },
    ])
    const home = await guest('/')
    assert.match(home, /Amber Road/)
    assert.doesNotMatch(home, /Blocked Art|Unlisted Art/)
    const details = await guest('/productDetails?id=' + item.id)
    assert.match(details, /Gallery print/)
    assert.ok(
      details.includes('rel="canonical" href="http://localhost:0/productDetails?id=' + item.id + '"'),
    )
    const xml = (await guest('/sitemap.xml')).toString()
    assert.ok(xml.includes(item.id))
    assert.ok(!xml.includes(blocked.id) && !xml.includes(unlisted.id))
    assert.ok((await guest('/robots.txt')).includes('Sitemap: http://localhost:0/sitemap.xml'))
    const payload = await guest('/', undefined, 200, { accept: 'application/json' })
    assert.equal(payload.view, 'home')
    assert.equal((await guest('/api/pages/')).view, 'home')
    await guest('/api/pages/cart', undefined, 401)
    assert.ok(!JSON.stringify(payload).includes('Blocked Art'))
    assert.match(details, /Other Print/)
    for (const p of [blocked, unlisted]) await guest('/productDetails?id=' + p.id, undefined, '/')
    await guest('/pageNotFound')
    await guest('/admin/pageError')
    await guest('/unknown-route', undefined, 404)
    await guest('/about', undefined, 404)
    await shop('/api/pages/about', undefined, 404)
    assert.match(await shop('/contactPage'), /Connect with Us/)
  })

  await t.test('U04–07 U09 • listing pages, effective price, collation and scoped search', async () => {
    // The catalogue must render without the optional promotion.
    assert.match(await shop('/shoppingPage'), /Amber Road/)
    await Product.create({
      ...product,
      _id: '6790862368da509cc45c7ad6',
      category: category.id,
      isBlocked: true,
      productName: 'Limited Edition',
    })
    await Product.insertMany(
      Array.from({ length: 12 }, (_, i) => ({
        ...product,
        category: category.id,
        productName: 'Zinc ' + i,
        salePrice: 2000,
        createdOn: new Date(1500000000000 + i),
      })),
    )
    assert.match(await shop('/shoppingPage'), /Amber Road/)
    const second = await shop('/shoppingPage?page=2')
    assert.match(second, /Zinc 0/)
    assert.doesNotMatch(second, /Amber Road/)
    assert.match(await shop('/search', { query: 'zINc' }, 200, form), /Zinc 11/)
    assert.doesNotMatch(await shop('/search', { query: 'Amber.' }), /Amber Road/)
    const asc = await shop('/filterByName?sort=aA-zZ')
    assert.ok(asc.indexOf('Amber Road') >= 0 && asc.indexOf('Amber Road') < asc.indexOf('Zinc 0'))
    assert.doesNotMatch(await shop('/filterByName?sort=zZ-aA'), /Amber Road/)
    assert.doesNotMatch(await shop('/filter?category=' + category.id), /Zinc 0/)
    const price = await shop('/filterPrice?gt=800&lt=800&sort=lowToHigh')
    assert.match(price, /Amber Road/)
    assert.doesNotMatch(price, /Zinc 11/)
    assert.doesNotMatch(await shop('/search', { query: 'Zinc' }), /Zinc 11/)
    assert.equal((await User.findById(user.id)).searchHistory.length, 2)
  })

  await t.test('U15 U16 • profile and embedded address mutations', async () => {
    await shop('/profileUpdate', { name: 'Updated Alex', phone: address.altPhone }, '/userProfile')
    assert.match(await shop('/userProfile'), /Updated Alex/)
    for (const segment of ['orders', 'addresses', 'referrals']) {
      await browser()('/api/pages/userProfile/' + segment, undefined, 401)
      const response = await shop('/api/pages/userProfile/' + segment)
      assert.equal(response.view, segment)
      assert.equal('orders' in response.data, segment === 'orders')
      assert.equal('userAddress' in response.data, segment === 'addresses')
    }
    await shop('/addAddress', { ...address, city: 'Delhi', redirectTo: 'checkout' }, '/checkout', form)
    const book = await Address.findOne({ userId: user.id })
    assert.equal(book.address.length, 2)
    const suffix = '?id=' + book.address[1].id
    assert.match(await shop('/editAddress' + suffix), /Delhi/)
    await shop('/editAddress' + suffix, { ...address, city: 'Mumbai' }, '/userProfile/addresses', form)
    assert.match(await shop('/userProfile/addresses'), /Mumbai/)
    await shop('/deleteAddress' + suffix, undefined, 200, del)
    assert.equal((await Address.findOne({ userId: user.id })).address.length, 1)
  })

  await t.test('U17 C01–02 • wishlist, badges, cart reservation, limits and restoration', async () => {
    assert.equal((await shop('/addToWishlist', line)).wishListCount, 1)
    await shop('/addToWishlist', line, 400)
    assert.equal((await Wishlist.findOne()).products[0].price, 800)
    assert.match(await shop('/Wishlist'), /Amber Road/)
    assert.equal(
      (await shop('/removeFromWishList?productId=' + item.id, undefined, 200, del)).wishListCount,
      0,
    )
    for (let i = 0; i < 5; i++) assert.equal((await shop('/addToCart', line)).cartCount, 1)
    await shop('/addToCart', line, 400)
    await shop('/updateCartQuantity', { ...line, quantity: -1 }, 400)
    assert.equal(await stock(), 5)
    assert.match(await shop('/cart'), /Amber Road/)
    await shop('/updateCartQuantity', { ...line, quantity: 6 }, 400)
    const change = await shop('/updateCartQuantity', { ...line, quantity: 2 })
    assert.equal(change.totalPrice, 800) // legacy API returns unit price here
    assert.equal((await cart()).items[0].totalPrice, 1600)
    assert.equal(await stock(), 8)
    assert.equal((await shop('/removeFromCart/?productId=' + item.id, undefined, 200, del)).cartCount, 0)
    assert.equal(await stock(), 10)
    await shop('/checkOut', undefined, '/cart')
  })

  await t.test(
    'My Coupons isolates usage, excludes hidden offers and agrees with checkout',
    async () => {
      const url = '/api/pages/userProfile/coupons'
      await browser()(url, undefined, 401)
      const base = {
        offerPrice: 100,
        minimumPrice: 1200,
        UsageLimit: 1,
        expireOn: new Date(Date.now() + 86400000),
      }
      const another = (await User.findOne({ isAdmin: true }))._id
      await Coupen.create([
        { ...base, name: 'OTHER', userId: [another] },
        { ...base, name: 'MINE', userId: [user._id], UsageLimit: 0 },
        { ...base, name: 'BOTH', userId: [user._id], expireOn: new Date(0) },
        { ...base, name: 'PAST', expireOn: new Date(0) },
        { ...base, name: 'HIDDEN', isList: false },
        { ...base, name: 'EMPTY', UsageLimit: 0 },
      ])
      const { data } = await shop(url)
      const names = (offers) => offers.map((o) => o.name).sort()
      assert.deepEqual(names(data.available), ['OTHER', 'SAVE'])
      assert.deepEqual(names(data.used), ['BOTH', 'MINE'])
      assert.deepEqual(names(data.expired), ['PAST'])
      for (const c of Object.values(data).flat()) {
        assert.deepEqual(Object.keys(c).sort(), [
          '_id',
          'expireOn',
          'minimumPrice',
          'name',
          'offerPrice',
        ])
      }
      await shop('/addToCart', line)
      assert.deepEqual(names((await shop('/api/pages/checkOut')).data.coupon), names(data.available))
      for (const code of ['OTHER', 'PAST', 'MINE', 'EMPTY'])
        await shop('/verifyCoupon', { couponCode: code }, 400)
    },
  )

  await t.test('C03–05 C10–11 • COD, coupon, delivery, order history and cancellation', async () => {
    await shop('/addToCart', line)
    assert.match(await shop('/checkOut'), /SAVE/)
    await shop('/placeOrder', { ...order, selectedAddress: user.id }, 400)
    const preview = { couponCode: 'SAVE', subTotal: 800 }
    await shop('/verifyCoupon', { ...preview, couponCode: 'missing' }, 404)
    await shop('/verifyCoupon', { ...preview, subTotal: 499 })
    assert.equal((await shop('/verifyCoupon', preview)).discount, 50)
    assert.equal((await Coupen.findById(coupon.id)).UsageLimit, 3)
    const result = await shop('/placeOrder', { ...order, couponCode: 'SAVE', deliveryMethod: 'fast' })
    assert.match(result.orderId, /^ORD-\d+-\d+$/)
    const saved = await Order.findOne({ orderId: result.orderId })
    assert.deepEqual(
      [
        saved.subTotal,
        saved.deliveryCharge,
        saved.couponDiscount,
        saved.total,
        saved.productOfferTotal,
        saved.paymentStatus,
        saved.orderStatus,
      ],
      [800, 80, 50, 830, 200, 'Pending', 'Pending'],
    )
    assert.equal(saved.address.city, address.city)
    assert.equal(saved.items[0].productName, product.productName)
    assert.equal((await cart()).items.length, 0)
    assert.equal((await Coupen.findById(coupon.id)).UsageLimit, 2)
    const redeemed = (await shop('/api/pages/userProfile/coupons')).data
    assert.equal(redeemed.available.length, 0)
    assert.equal(redeemed.used[0].name, 'SAVE')
    await shop('/verifyCoupon', preview, 400)
    for (const route of [
      '/orderSuccess?orderId=' + result.orderId,
      '/userProfile/orders',
      '/orderDetails/' + saved.id,
    ]) {
      assert.ok((await shop(route)).includes(result.orderId), route)
    }
    await shop('/orderCancel/' + saved.id, { cancelReason: 'Changed mind' })
    const cancelled = await Order.findById(saved.id)
    await shop('/orderCancel/' + saved.id, {}, 400)
    assert.equal(cancelled.orderStatus, 'Cancelled')
    assert.equal(cancelled.cancelReason, 'Changed mind')
    assert.equal(await stock(), 10)
    assert.equal((await wallet()).balance, 0)
  })

  await t.test('C04–05 • COD rejects 15000 without consuming coupon, accepts 14999', async () => {
    await Product.updateOne({ _id: item.id }, { salePrice: 18812.5 })
    await shop('/addToCart', line)
    await shop('/placeOrder', { ...order, couponCode: 'SAVE' }, 400)
    assert.equal(await Order.countDocuments(), 0)
    assert.equal((await Coupen.findById(coupon.id)).UsageLimit, 3)
    await shop('/removeFromCart?productId=' + item.id, undefined, 200, del)
    await Product.updateOne({ _id: item.id }, { salePrice: 18749 })
    await shop('/addToCart', line)
    await shop('/placeOrder', order)
    assert.equal((await Order.findOne()).total, 14999)
  })

  const paymentId = 'pay_fixture',
    orderId = 'order_fixture'
  const signed = (orderId = 'order_fixture') => ({
    ...order,
    paymentMethod: 'Online',
    orderId,
    paymentId,
    razorpaySignature: createHmac('sha256', process.env.RAZORPAY_SECRET_KEY)
      .update(orderId + '|' + paymentId)
      .digest('hex'),
  })

  await t.test('C08–09 C11 • wallet credit, insufficient funds, debit and refund', async () => {
    await shop('/addToCart', line)
    const body = { ...order, paymentMethod: 'wallet', totalAmount: 800 }
    await shop('/placeOrderWallet', body, 400)
    await shop(
      '/addMoneyToWallet',
      { amount: 900, paymentMethod: 'paypal', additionalDetail: buyer.email },
      400,
    )
    await shop('/addMoneyToWallet', { amount: 900 })
    const proof = { orderId, paymentId, razorpaySignature: signed().razorpaySignature }
    await shop('/addMoneyToWallet', { ...proof, razorpaySignature: 'invalid' }, 400)
    gateway.amount = 100
    await shop('/addMoneyToWallet', proof, 400)
    assert.equal((await wallet()).balance, 0)
    gateway.amount = undefined
    await shop('/addMoneyToWallet', proof)
    await shop('/addMoneyToWallet', proof)
    assert.equal((await wallet()).balance, 900)
    assert.equal((await wallet()).transactions[0].amount, 900)
    assert.match(await shop('/wallet'), /900/)
    await shop('/placeOrderWallet', body)
    const saved = await Order.findOne()
    assert.equal(saved.paymentStatus, 'Paid')
    assert.equal((await wallet()).onlinePurchase[0].amount, 800)
    assert.equal((await wallet()).balance, 100)
    await shop('/orderCancel/' + saved.id, { cancelReason: 'Fixture' })
    await eventually(async () => (await wallet()).balance, 900)
    assert.equal((await wallet()).refundHistory[0].amount, 800)
  })

  await t.test(
    'C06 • Razorpay SDK request, signed capture and cart clear (stubbed network)',
    async () => {
      await shop('/addToCart', line)
      const remote = await shop('/placeOrderRazorPay', { ...order, totalAmount: 1 })
      assert.ok(remote.key === process.env.RAZORPAY_ID_KEY)
      assert.equal(remote.orderId, orderId)
      assert.deepEqual(payments[0], { amount: 80000, currency: 'INR' })
      const result = await shop('/verifyRazorPayOrder', signed())
      assert.equal((await shop('/verifyRazorPayOrder', signed())).orderId, result.orderId)
      assert.equal(await Order.countDocuments(), 1)
      assert.equal(result.success, true)
      assert.equal(payments[1], 'captured')
      const paid = await Order.findOne({ orderId: result.orderId })
      assert.equal(paid.paymentId, paymentId)
      assert.equal(paid.paymentStatus, 'Paid')
      assert.equal((await cart()).items.length, 0)
    },
  )

  await t.test('C06–07 • dismissed checkout and retry update one order (stubbed network)', async () => {
    await shop('/addToCart', line)
    await shop('/placeOrderRazorPay', { ...order, couponCode: 'SAVE' })
    const failed = await shop('/verifyRazorPayOrder', {
      ...order,
      paymentMethod: 'Online',
      orderId,
      paymentId: null,
      couponCode: 'SAVE',
    })
    assert.equal(failed.success, false)
    const saved = await Order.findOne()
    assert.equal(saved.paymentStatus, 'Failed')
    assert.equal((await cart()).items.length, 0)
    assert.equal((await Coupen.findOne()).UsageLimit, 3)
    await shop('/oderFailure?orderId=' + failed.orderId)
    assert.match(await shop('/userProfile/orders'), /RePay/)
    await shop('/placeOrderRazorPay', { id: saved.id })
    await shop(
      '/verifyRazorPayOrder',
      { ...signed('order_retry'), id: saved.id, razorpaySignature: 'invalid' },
      400,
    )
    const retry = await shop('/verifyRazorPayOrder', { ...signed('order_retry'), id: saved.id })
    assert.equal(retry.orderId, failed.orderId)
    assert.equal(await Order.countDocuments(), 1)
    assert.equal((await Order.findById(saved.id)).paymentStatus, 'Paid')
    assert.equal((await Coupen.findOne()).UsageLimit, 2)
  })

  await t.test('C06 • uncaptured gateway status persists Failed (stubbed network)', async () => {
    await shop('/addToCart', line)
    await shop('/placeOrderRazorPay', order)
    gateway.status = 'authorized'
    assert.equal((await shop('/verifyRazorPayOrder', signed())).success, false)
    assert.equal((await Order.findOne()).paymentStatus, 'Failed')
  })

  if (process.env.FF_SANDBOX_ORDER === '1') {
    await t.test('C06 • remote Razorpay test-mode INR 1 order only', async () => {
      gateway.online = true
      try {
        const remote = await shop('/addMoneyToWallet', { amount: 1 }).catch((error) => {
          if (gateway.failure) throw Error('Razorpay sandbox request failed (' + gateway.failure + ')')
          throw error
        })
        assert.ok(remote.key === process.env.RAZORPAY_ID_KEY)
        assert.ok(/^order_/.test(remote.orderId) && remote.orderId !== orderId)
        assert.equal(remote.amount, 100)
        assert.equal(remote.currency, 'INR')
      } finally {
        gateway.online = false
      }
    })
  }

  await t.test('A03–05 A10 • customer search, referrals, category listing and offers', async () => {
    assert.match(await staff('/admin/users?search=buyer'), /buyer@example.invalid/)
    assert.doesNotMatch(await staff('/admin/users?search=absent'), /buyer@example.invalid/)
    const { referralCode } = await shop('/GenerateReferral', { name: 'Alex' })
    assert.ok((await staff('/admin/Referals')).includes(referralCode))
    const data = { name: 'Track', description: 'Race frames' }
    await staff('/admin/addCategory', data)
    await staff('/admin/addCategory', data, 400)
    const { id } = await Category.findOne({ name: data.name })
    assert.match(await staff('/admin/editCategory?id=' + id), /Track/)
    await staff('/admin/editCategory/' + id, { categoryName: 'Racing', description: 'Renamed' })
    assert.match(await staff('/admin/category'), /Racing/)
    await staff('/admin/unlistCategory', { id }, 200, patch)
    assert.doesNotMatch(await shop('/'), /Racing/)
    await staff('/admin/listCategory', { id }, 200, patch)
    assert.match(await shop('/'), /Racing/)
    await staff('/admin/addOffer', { categoryId: id, amount: 101 }, 400)
    await staff('/admin/addOffer', { categoryId: id, amount: 25 })
    await eventually(async () => (await Category.findById(id)).categoryOffer, 25)
    await staff('/admin/editOffer', { categoryId: id, amount: 30 }, 200, put)
    await eventually(async () => (await Category.findById(id)).categoryOffer, 30)
    await staff('/admin/category/' + id + '/offer', undefined, 200, del)
    assert.equal((await Category.findById(id)).categoryOffer, 0)
  })

  await t.test(
    'A05–07 • multipart product create, resize, edit, visibility and image removal',
    async () => {
      const png = await sharp({ create: { width: 20, height: 30, channels: 3, background: 'black' } })
        .png()
        .toBuffer()
      function upload(name, cat) {
        const body = new FormData()
        for (const [k, v] of Object.entries({
          productName: name,
          category: cat,
          regularPrice: 1500,
          salePrice: 999,
          quantity: 3,
          description: 'Test print',
        }))
          body.append(k, v)
        body.append('images', new Blob([png], { type: 'image/png' }), 'fixture.png')
        return body
      }
      const invalid = new FormData()
      invalid.append('images', new Blob(['invalid']), 'invalid.png')
      await staff('/admin/addProducts', invalid, 400)
      await staff('/admin/addProducts', upload('Silver', category.name), '/admin/addProducts')
      const saved = await Product.findOne({ productName: 'Silver' })
      const id = saved.id,
        file = saved.productImage[0]
      const image = await sharp(path.join(uploads, file)).metadata()
      assert.deepEqual([image.width, image.height], [440, 440])
      assert.equal((await sharp(path.join(uploads, 'resized', file)).metadata()).width, 20)
      assert.match(await staff('/admin/products?search=Silv'), /Silver/)
      assert.match(await staff('/admin/editProduct?id=' + id), /Silver/)
      await staff('/admin/editProduct/' + id, upload('Silver Two', category.id), '/admin/products')
      assert.equal((await Product.findById(id)).productImage.length, 2)
      await staff('/admin/blockProduct', { id }, 200, patch)
      await shop('/productDetails?id=' + id, undefined, '/')
      await staff('/admin/unblockProduct', { id }, 200, patch)
      assert.match(await shop('/productDetails?id=' + id), /Silver Two/)
      await staff('/admin/addProOffer', { productId: id, amount: 10 })
      await eventually(async () => (await Product.findById(id)).offerAmount, 99)
      await staff('/admin/editProOffer', { productId: id, amount: 10 }, 200, put)
      await eventually(async () => (await Product.findById(id)).offerAmount, 100)
      await staff('/admin/products/' + id + '/offer', undefined, 200, del)
      assert.equal((await Product.findById(id)).offerAmount, 0)
      await staff('/admin/deleteImage', { imageNameToServer: file, productIdToServer: id }, 200, del)
      assert.equal(fs.existsSync(path.join(uploads, file)), false)
      assert.equal(fs.existsSync(path.join(uploads, 'resized', file)), false)
      assert.equal((await Product.findById(id)).productImage.length, 1)
    },
  )

  await t.test('A09 C04 • coupon admin validation, edit, expiry, consumption and deletion', async () => {
    const expiry = new Date(Date.now() + 7 * 86400000).toISOString()
    const data = {
      code: 'RACE',
      offerPrice: 100,
      minPurchase: 400,
      expiry,
      status: 'active',
      UsageLimit: 2,
    }
    await staff('/admin/addCoupon', { ...data, UsageLimit: 6 }, 400)
    await staff('/admin/addCoupon', { ...data, offerPrice: 400 }, 400)
    await staff('/admin/addCoupon', data, '/admin/coupon', form)
    await staff('/admin/addCoupon', { ...data, code: 'race' }, 400)
    const added = await Coupen.findOne({ name: 'RACE' })
    assert.match(await staff('/admin/coupon?page=99'), /RACE/)
    const route = '/admin/coupon/' + added.id
    await staff(route, { amount: 120, expiryDate: expiry, minPurchase: 500, UsageLimit: 1 }, 200, patch)
    await shop('/addToCart', line)
    const body = { couponCode: 'RACE', subTotal: 500 }
    assert.equal((await shop('/verifyCoupon', body)).discount, 120)
    await Coupen.findByIdAndUpdate(added.id, { UsageLimit: 0 })
    await shop('/verifyCoupon', body, 400)
    await Coupen.findByIdAndUpdate(added.id, { UsageLimit: 1, expireOn: new Date(0) })
    await shop('/verifyCoupon', body, 400)
    await staff(route, undefined, 200, del)
    await shop('/verifyCoupon', body, 404)
  })

  await t.test('A08 C11–12 • shipping, cancellation rejection, delivery and return window', async () => {
    await shop('/addToCart', line)
    const result = await shop('/placeOrder', order)
    const saved = await Order.findOne()
    const id = saved.id
    assert.ok((await staff('/admin/orderList?search=' + result.orderId)).includes(result.orderId))
    assert.ok((await staff('/admin/orderView/' + id)).includes(result.orderId))
    const route = '/admin/orderEdit/' + id
    for (const status of ['Confirmed', 'Shipped', 'Deliverd']) {
      assert.ok((await staff(route)).includes(status))
      await staff(route, { orderId: id, status }, '/admin/orderList', form)
      const current = await Order.findById(id)
      assert.equal(current.orderStatus, status)
      if (status === 'Shipped') {
        assert.equal(current.deleiverdDate, null)
        await shop('/orderCancel/' + id, { cancelReason: 'Too late' }, 400)
      }
    }
    await Order.findByIdAndUpdate(id, { deleiverdDate: new Date(Date.now() - 11 * 86400000) })
    await shop('/ReturnOrder/' + id, {}, 400)
    await Order.findByIdAndUpdate(id, { deleiverdDate: new Date() })
    await shop('/ReturnOrder/' + id, {})
    await eventually(async () => (await wallet()).balance, 800)
    assert.equal((await Order.findById(id)).orderStatus, 'Returned')
    await shop('/ReturnOrder/' + id, {}, 400)
    assert.equal((await wallet()).balance, 800)
    assert.equal(await stock(), 10)
  })

  await t.test('A02 A11 • dashboard quantities, sales totals and date filters', async () => {
    await shop('/addToCart', line)
    await shop('/placeOrder', order)
    assert.match(await staff('/admin/'), /Amber Road/)
    const metrics = await staff('/admin/filterData?filterValue=daily')
    assert.equal(metrics.products[0].totalOrder, 1)
    assert.equal(metrics.categories[0].categoryName, category.name)
    assert.match(await staff('/admin/saleReport'), /800/)
    const totals = await staff('/admin/filterOrder?filterType=daily&page=1&limit=10')
    assert.deepEqual([totals.orderCount, totals.orderTotal, totals.overallDiscount], [1, 800, 200])
    await staff('/admin/filterbyDate', undefined, 400)
    const day = (await Order.findOne()).createdAt.toISOString().slice(0, 10)
    const report = await staff('/admin/filterbyDate?startDate=' + day + '&endDate=' + day)
    assert.equal(report.saleTotal, 800)
  })

  await t.test('A12 • parse workbook and check PDF stream framing', async () => {
    await shop('/addToCart', line)
    await shop('/placeOrder', order)
    const data = { filterType: 'all' }
    const xlsx = await staff('/admin/downloadReport', data)
    const files = require('fflate').unzipSync(xlsx)
    const sheet = Buffer.from(files['xl/worksheets/sheet1.xml']).toString()
    assert.ok(sheet.includes('r="J2"><v>800</v>'))
    const index = +sheet.split('r="E2" t="s"><v>')[1].split('<')[0]
    assert.ok(
      Buffer.from(files['xl/sharedStrings.xml'])
        .toString()
        .split('<si>')
        [index + 1].includes('Amber Road'),
    )
    const pdf = await staff('/admin/saleReportDownloadPDF', data)
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
    assert.ok(pdf.toString('latin1').trimEnd().endsWith('%%EOF'))
  })
})

test('S1 OTP expiry, purpose, attempts and one-time consumption', () => {
  const codes = require('../backend/src/helpers/otp')
  const session = {}
  const issue = () => codes.issue(session, 'reset', buyer.email)
  const expired = issue()
  session.challenge.expires = 0
  assert.equal(codes.verify(session, 'reset', expired), false)
  const locked = issue()
  for (let i = 0; i < 5; i++) codes.verify(session, 'reset', 'invalid')
  assert.equal(codes.verify(session, 'reset', locked), false)
  const fresh = issue()
  assert.equal(codes.verify(session, 'change', fresh), false)
  assert.equal(codes.verify(session, 'reset', fresh), true)
  assert.equal(codes.consume(session, 'reset'), buyer.email)
  assert.equal(codes.consume(session, 'reset'), null)
})
