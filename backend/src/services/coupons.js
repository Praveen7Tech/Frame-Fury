const Coupon = require('../models/coupenSchema')

function availableFilter(userId, now = new Date()) {
  return { isList: true, expireOn: { $gt: now }, UsageLimit: { $gt: 0 }, userId: { $ne: userId } }
}

// Project only the public offer terms. Never send redemption lists to the browser.
function offers(filter, direction) {
  return Coupon.find(filter)
    .select('name offerPrice minimumPrice expireOn')
    .sort({ expireOn: direction, _id: 1 })
    .lean()
}

function availableCoupons(userId, now) {
  return offers(availableFilter(userId, now), 1)
}

async function accountCoupons(userId) {
  const now = new Date()
  const [available, used, expired] = await Promise.all([
    availableCoupons(userId, now),
    offers({ isList: true, userId }, -1),
    offers({ isList: true, userId: { $ne: userId }, expireOn: { $lte: now } }, -1),
  ])
  return { available, used, expired }
}
module.exports = { availableFilter, availableCoupons, accountCoupons }
