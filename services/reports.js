const Order = require('../models/orderSchema')
function period({ filterType, startDate, endDate }) {
  const start = new Date(),
    end = new Date()
  start.setHours(0, 0, 0, 0)
  end.setHours(23, 59, 59, 999)
  if (startDate || endDate) {
    const a = new Date(startDate),
      b = new Date(endDate)
    if (!(a <= b)) throw Object.assign(new Error('Invalid date range'), { status: 400 })
    b.setUTCHours(23, 59, 59, 999)
    return { createdAt: { $gte: a, $lte: b } }
  }
  switch (filterType) {
    case 'daily':
      break
    case 'weekly':
      start.setDate(start.getDate() - start.getDay())
      end.setDate(end.getDate() + 6 - end.getDay())
      break
    case 'monthly':
      start.setDate(1)
      end.setMonth(end.getMonth() + 1, 0)
      break
    case 'yearly':
      start.setMonth(0, 1)
      end.setMonth(11, 31)
      break
    default:
      return {}
  }
  return { createdAt: { $gte: start, $lte: end } }
}
async function sales(query, all = false) {
  const matched = period(query)
  const page = Math.max(1, parseInt(query.page) || 1),
    limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10))
  const [stats] = await Order.aggregate([
    { $match: matched },
    {
      $group: {
        _id: null,
        saleCount: { $sum: 1 },
        totalSale: { $sum: '$total' },
        overallDiscount: { $sum: '$productOfferTotal' },
        couponDiscount: { $sum: '$couponDiscount' },
      },
    },
  ])
  const find = Order.find(matched).populate('userId', 'name email').sort({ createdAt: -1 })
  const order = await (all ? find : find.skip((page - 1) * limit).limit(limit)).lean()
  return {
    saleCount: 0,
    totalSale: 0,
    overallDiscount: 0,
    couponDiscount: 0,
    ...stats,
    order,
    currentPage: page,
    totalPages: Math.ceil((stats?.saleCount || 0) / limit),
  }
}
async function exportRows(query) {
  const results = await sales(query, true)
  const orders = results.order.map((o) => ({
    date: o.createdAt.toISOString().slice(0, 10),
    userName: o.userId?.name || o.address.name,
    userEmail: o.userId?.email || '',
    ...o.address,
    items: o.items,
    paymentMethod: o.paymentMethod,
    couponDiscount: o.couponDiscount || 0,
    productDiscount: o.productOfferTotal || 0,
    subTotal: o.subTotal,
    netTotal: o.total,
  }))
  return { ...results, orders, productDiscount: results.overallDiscount }
}
module.exports = { sales, exportRows, period }
