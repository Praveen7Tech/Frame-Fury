const test = require('node:test')
const assert = require('node:assert/strict')
const price = require('@framefury/pricing')

test('The best offer applies once, whether on the print or its category', () => {
  for (const [offer, categoryOffer] of [
    [20, 10],
    [10, 20],
    [20, 20],
  ]) {
    assert.equal(price({ salePrice: 1000, offer, category: { categoryOffer } }), 800)
  }
})
test('The unit price rounds down before multiplication and accepts missing offers', () => {
  assert.equal(price({ salePrice: 999, offer: 15 }) * 2, 1698)
  assert.equal(price({ salePrice: 999 }), 999)
})
