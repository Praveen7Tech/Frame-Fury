const mongoose = require('mongoose')
const { randomUUID } = require('node:crypto')
const Order = require('../models/orderSchema')
const Product = require('../models/productSchema')
const Wallet = require('../models/walletSchema')
const { check } = require('./payment')

const transitions = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Shipped', 'Cancelled'],
  Shipped: ['Deliverd'],
  Deliverd: [],
  Cancelled: [],
  Returned: [],
}
function changeStatus(filter, status, reason) {
  return mongoose.connection.transaction(async (session) => {
    const order = await Order.findOne(filter).session(session)
    check(order, 'Order not found', 404)
    const returning = status === 'Returned'
    if (returning) {
      check(
        order.orderStatus === 'Deliverd' &&
          order.deleiverdDate &&
          Date.now() <= order.deleiverdDate.getTime() + 864000000,
        'Return period unavailable',
      )
    } else check(transitions[order.orderStatus]?.includes(status), 'Status change unavailable')
    if (status === 'Cancelled') order.cancelReason = String(reason || '').slice(0, 500)
    if (status === 'Deliverd') {
      order.deleiverdDate = new Date()
      if (order.paymentMethod === 'COD') order.paymentStatus = 'Paid'
    }
    if (status === 'Cancelled' || returning) {
      for (const item of order.items) {
        await Product.updateOne(
          { _id: item.productId },
          { $inc: { quantity: item.quantity } },
          { session },
        )
      }
      if (
        (returning && order.paymentMethod === 'COD') ||
        (order.paymentStatus === 'Paid' && order.paymentMethod !== 'COD')
      ) {
        await Wallet.updateOne(
          { userId: order.userId },
          {
            $inc: { balance: order.total },
            $push: { refundHistory: { refundId: randomUUID(), orderId: order.id, amount: order.total } },
          },
          { session, upsert: true },
        )
      }
    }
    order.orderStatus = status
    await order.save({ session })
    return { success: true, message: status }
  })
}
module.exports = { changeStatus, transitions }
