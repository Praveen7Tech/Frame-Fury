const { accountCoupons } = require('../../services/coupons')
exports.myCoupons = async (req, res) => res.page('my-coupons', await accountCoupons(req.user._id))
const { action, check } = require('../../services/payment')
const { lines, discount } = require('../../services/pricing')
exports.verifyCoupon = action(async (req) => {
  const userId = req.user._id
  const cart = await lines(userId)
  const total = cart.reduce((n, x) => n + x.totalPrice, 0)
  check(req.body.couponCode, 'Enter a code')
  return { success: true, discount: await discount(userId, req.body.couponCode, total) }
})
