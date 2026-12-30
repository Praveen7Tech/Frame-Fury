const mongoose = require('mongoose')
const { randomInt, randomUUID } = require('node:crypto')
const Order = require('../../models/orderSchema')
const Cart = require('../../models/cartSchema')
const Address = require('../../models/addressSchema')
const Coupon = require('../../models/coupenSchema')
const Wallet = require('../../models/walletSchema')
const { lines, quote } = require('../../services/pricing')
const { check, action, create, settle } = require('../../services/payment')

async function checkOutPage(req, res, next) {
  try {
    const userId = req.user._id
    const cart = await lines(userId)
    if (!cart.length) return res.redirect('/cart')
    const addresses = (await Address.findOne({ userId }))?.address || []
    const coupon = await Coupon.find({
      isList: true,
      expireOn: { $gt: new Date() },
      UsageLimit: { $gt: 0 },
      userId: { $ne: userId },
    }).select('-userId')
    const subTotal = cart.reduce((n, x) => n + x.totalPrice, 0)
    res.page('checkout', { user: req.session.user, cart, addresses, coupon, subTotal, total: subTotal })
  } catch (err) {
    next(err)
  }
}

async function redeem(userId, order, session) {
  if (!order.couponCode) return
  const result = await Coupon.updateOne(
    {
      name: order.couponCode,
      isList: true,
      UsageLimit: { $gt: 0 },
      expireOn: { $gt: new Date() },
      userId: { $ne: userId },
      offerPrice: order.couponDiscount,
      minimumPrice: { $lte: order.subTotal },
    },
    { $inc: { UsageLimit: -1 }, $push: { userId } },
    { session },
  )
  check(result.modifiedCount === 1, 'Coupon no longer available')
}

async function saveOrder(req, data, paymentMethod, paymentStatus, session, paymentId) {
  const userId = req.user._id
  const orderId = 'ORD-' + Date.now() + '-' + randomInt(100000, 1000000)
  if (paymentStatus !== 'Failed') await redeem(userId, data, session)
  const order = new Order({ ...data, userId, orderId, paymentMethod, paymentStatus, paymentId })
  await order.save({ session })
  await Cart.updateOne(
    { userId },
    { $pull: { items: { productId: { $in: data.items.map((x) => x.productId) } } } },
    { session },
  )
  req.session.cartCount = (await Cart.findOne({ userId }).session(session)).items.length
  return { success: paymentStatus !== 'Failed', orderId, discount: data.couponDiscount }
}

const localOrder = (method) =>
  action((req) =>
    mongoose.connection.transaction(async (session) => {
      const userId = req.user._id
      const data = await quote(userId, req.body, session)
      if (method === 'COD') {
        check(data.total < 15000, 'Cash on delivery requires a total below ₹15,000')
        return saveOrder(req, data, method, 'Pending', session)
      }
      const debit = await Wallet.updateOne(
        { userId, balance: { $gte: data.total } },
        {
          $inc: { balance: -data.total },
          $push: { onlinePurchase: { paymentId: randomUUID(), amount: data.total } },
        },
        { session },
      )
      check(debit.matchedCount === 1, 'Insufficient wallet balance')
      return saveOrder(req, data, method, 'Paid', session)
    }),
  )

const razorPayOrder = action(async (req) => {
  const userId = req.user._id
  const { id, selectedAddress, deliveryMethod, couponCode } = req.body
  if (id) {
    const order = await Order.findOne({
      _id: id,
      userId,
      paymentStatus: 'Failed',
      paymentMethod: 'Online',
      orderStatus: 'Pending',
    })
    check(order, 'Failed order not found', 404)
    return create(userId, 'retry', order.total, { id: order.id })
  }
  const input = { selectedAddress, deliveryMethod, couponCode }
  const data = await quote(userId, input)
  return create(userId, 'order', data.total, { input, items: data.items })
})

const verifyRazorPayOrder = action(async (req) => {
  const userId = req.user._id
  if (req.body.id) check(await Order.exists({ _id: req.body.id, userId }), 'Order not found', 404)
  return settle(req, ['order', 'retry'], async (attempt, session, captured) => {
    if (attempt.purpose === 'retry') {
      const order = await Order.findOne({
        _id: attempt.snapshot.id,
        userId,
        paymentStatus: 'Failed',
        orderStatus: 'Pending',
      }).session(session)
      check(order && order.total * 100 === attempt.amount, 'Order unavailable')
      await redeem(userId, order, session)
      order.paymentId = attempt.paymentId
      order.paymentStatus = 'Paid'
      await order.save({ session })
      return { success: true, orderId: order.orderId }
    }
    const data = await quote(userId, attempt.snapshot.input, session)
    const same =
      data.items.length === attempt.snapshot.items.length &&
      data.items.every((item, i) => {
        const saved = attempt.snapshot.items[i]
        return (
          item.productId.equals(saved.productId) &&
          item.quantity === saved.quantity &&
          item.price === saved.price
        )
      })
    check(
      same && data.total * 100 === attempt.amount,
      'Your cart has changed. Review your orders before paying again.',
      409,
    )
    return saveOrder(req, data, 'Online', captured ? 'Paid' : 'Failed', session, attempt.paymentId)
  })
})
module.exports = {
  checkOutPage,
  placeOrder: localOrder('COD'),
  placeOrderWallet: localOrder('wallet'),
  razorPayOrder,
  verifyRazorPayOrder,
}
