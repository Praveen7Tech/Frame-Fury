const { createHmac, timingSafeEqual } = require('node:crypto')
const mongoose = require('mongoose')
const axios = require('axios')
const Razorpay = require('razorpay')
const Attempt = require('../models/paymentAttempt')
const key = process.env.RAZORPAY_ID_KEY
const secret = process.env.RAZORPAY_SECRET_KEY
const gateway = new Razorpay({ key_id: key, key_secret: secret })

function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { publicStatus: status })
}
const action = (fn) => async (req, res) => {
  try {
    res.json(await fn(req))
  } catch (err) {
    res
      .status(err.publicStatus || 500)
      .json({
        success: false,
        message: err.publicStatus
          ? err.message
          : 'Could not complete this request. Check your order history before retrying.',
      })
  }
}
async function create(userId, purpose, rupees, snapshot) {
  const amount = rupees * 100
  check(Number.isSafeInteger(amount) && amount >= 100, 'Invalid amount')
  const data = await gateway.orders.create({ amount, currency: 'INR' })
  check(Number(data.amount) === amount && data.currency === 'INR', 'Payment order mismatch')
  await Attempt.create({ userId, purpose, amount, providerId: data.id, snapshot })
  return { success: true, key, orderId: data.id, amount, currency: 'INR' }
}
async function settle(req, purposes, apply) {
  const { orderId, paymentId, razorpaySignature } = req.body
  check(typeof orderId === 'string', 'Missing payment order')
  const attempt = await Attempt.findOne({
    userId: req.user._id,
    providerId: orderId,
    purpose: { $in: purposes },
  })
  check(attempt, 'Unknown payment order', 404)
  if (attempt.completed) return attempt.result
  let captured = false
  if (paymentId != null) {
    check(
      /^pay_[a-z0-9]+$/i.test(paymentId) &&
        typeof razorpaySignature === 'string' &&
        /^[a-f0-9]{64}$/i.test(razorpaySignature),
      'Invalid payment response',
    )
    const expected = createHmac('sha256', secret)
      .update(attempt.providerId + '|' + paymentId)
      .digest()
    check(timingSafeEqual(expected, Buffer.from(razorpaySignature, 'hex')), 'Invalid payment signature')
    const { data } = await axios.get('https://api.razorpay.com/v1/payments/' + paymentId, {
      auth: { username: key, password: secret },
      timeout: 10000,
      maxRedirects: 0,
    })
    check(
      data.id === paymentId &&
        data.order_id === orderId &&
        data.amount === attempt.amount &&
        data.currency === 'INR',
      'Payment details do not match',
    )
    captured = data.status === 'captured'
  }
  check(captured || attempt.purpose === 'order', 'Payment not captured')
  return mongoose.connection.transaction(async (session) => {
    const current = await Attempt.findById(attempt._id).session(session)
    if (current.completed) return current.result
    if (captured) current.paymentId = paymentId
    current.result = await apply(current, session, captured)
    current.completed = true
    await current.save({ session })
    return current.result
  })
}
module.exports = { action, check, create, settle }
