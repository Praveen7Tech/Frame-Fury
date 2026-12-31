function price(product) {
  const percent = Math.max(product.offer || 0, product.category?.categoryOffer || 0)
  return Math.floor((product.salePrice * (100 - percent)) / 100)
}
module.exports = price
