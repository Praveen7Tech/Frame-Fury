const Cart = require('../models/cartSchema')
const Coupon = require('../models/coupenSchema')
const Address = require('../models/addressSchema')
const { check } = require('./payment')

const price = require('@framefury/pricing')
async function lines(userId, session = null) {
  const cart = await Cart.findOne({ userId })
    .session(session)
    .populate({
      path: 'items.productId',
      populate: { path: 'category' },
    })
  return (cart?.items || []).flatMap(({ productId: p, quantity }) => {
    if (!p || p.isBlocked || !p.category?.isListed) return []
    const unit = price(p)
    check(
      Number.isInteger(quantity) && quantity >= 1 && quantity <= 5 && unit >= 0,
      'Review cart quantities',
    )
    return [{ productId: p, quantity, price: unit, totalPrice: unit * quantity }]
  })
}
async function discount(userId, code, subTotal, session = null) {
  if (!code) return 0
  check(typeof code === 'string', 'Invalid coupon')
  const coupon = await Coupon.findOne({ name: code, isList: true }).session(session)
  check(coupon, 'Coupon not found', 404)
  check(coupon.expireOn > new Date(), 'Coupon expired')
  check(
    coupon.minimumPrice <= subTotal && coupon.offerPrice <= subTotal && coupon.offerPrice > 0,
    'Minimum purchase not met',
  )
  check(coupon.UsageLimit > 0 && !coupon.userId.some((id) => id.equals(userId)), 'Coupon limit reached')
  return coupon.offerPrice
}
async function quote(userId, input, session) {
  const { selectedAddress, deliveryMethod, couponCode } = input
  check(['regular', 'fast'].includes(deliveryMethod), 'Choose delivery')
  check(
    typeof selectedAddress === 'string' && /^[a-f0-9]{24}$/i.test(selectedAddress),
    'Invalid address',
  )
  const address = (await Address.findOne({ userId }).session(session))?.address.id(selectedAddress)
  check(address, 'Invalid address')
  const cart = await lines(userId, session)
  check(cart.length, 'Cart is empty')
  const subTotal = cart.reduce((n, x) => n + x.totalPrice, 0)
  const couponDiscount = await discount(userId, couponCode, subTotal, session)
  const deliveryCharge = deliveryMethod === 'fast' ? 80 : 0
  const total = Math.floor(subTotal - couponDiscount + deliveryCharge)
  check(Number.isSafeInteger(total) && total >= 0, 'Invalid total')
  return {
    address: address.toObject(),
    deliveryMethod,
    deliveryCharge,
    subTotal,
    total,
    couponCode: couponCode || null,
    couponDiscount,
    productOfferTotal: cart.reduce((n, x) => n + (x.productId.salePrice - x.price) * x.quantity, 0),
    items: cart.map(({ productId: p, quantity, price }) => ({
      productId: p._id,
      productName: p.productName,
      description: p.description,
      productImage: p.productImage[0],
      category: p.category.name,
      quantity,
      price,
    })),
  }
}
module.exports = { price, lines, discount, quote }
