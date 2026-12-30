const mongoose = require('mongoose')
const Product = require('../../models/productSchema')
const Cart = require('../../models/cartSchema')
const { check, action } = require('../../services/payment')
const { price, lines } = require('../../services/pricing')

exports.cartPage = async (req, res, next) => {
  try {
    const cart = await lines(req.user._id)
    res.page('cart', { user: req.session.user, cart, total: cart.reduce((n, x) => n + x.totalPrice, 0) })
  } catch (error) {
    next(error)
  }
}

function change(mode) {
  return action((req) =>
    mongoose.connection.transaction(async (session) => {
      const userId = req.user._id
      const productId = mode === 'remove' ? req.query.productId : req.body.productId
      check(
        typeof productId === 'string' && mongoose.isObjectIdOrHexString(productId),
        'Invalid product',
      )
      // Serialize first cart creation on the buyer without adding a unique index to existing carts.
      if (mode === 'add')
        await mongoose.model('User').updateOne({ _id: userId }, { $inc: { __v: 1 } }, { session })
      const cart = (await Cart.findOne({ userId }).session(session)) || new Cart({ userId, items: [] })
      const item = cart.items.find((x) => x.productId.equals(productId))
      check(item || mode === 'add', 'Item not found', 404)
      const previous = item?.quantity || 0
      const quantity = mode === 'remove' ? 0 : mode === 'add' ? previous + 1 : Number(req.body.quantity)
      check(
        Number.isInteger(quantity) && quantity >= (mode === 'remove' ? 0 : 1) && quantity <= 5,
        'Choose one to five prints',
      )
      const product = await Product.findById(productId).session(session).populate('category')
      check(
        product && (!quantity || (!product.isBlocked && product.category?.isListed)),
        'Product unavailable',
        404,
      )
      const difference = quantity - previous
      check(product.quantity >= difference, 'Insufficient stock')
      product.quantity -= difference
      await product.save({ session })
      const unit = price(product)
      if (!quantity) item.deleteOne()
      else if (item) Object.assign(item, { quantity, price: unit, totalPrice: unit * quantity })
      else cart.items.push({ productId, quantity, price: unit, totalPrice: unit * quantity })
      await cart.save({ session })
      req.session.cartCount = cart.items.length
      return { success: true, status: true, quantity, totalPrice: unit, cartCount: cart.items.length }
    }),
  )
}
exports.addToCart = change('add')
exports.removeProduct = change('remove')
exports.updateCartQuantity = change('update')
