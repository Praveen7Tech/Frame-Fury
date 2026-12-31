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

test('Launcher waits for the API and keeps database and payment secrets out of Next', (t) => {
  const { EventEmitter } = require('node:events')
  const children = []
  t.mock.method(require('node:child_process'), 'spawn', (_, args, options) => {
    const child = Object.assign(new EventEmitter(), { args, options })
    children.push(child)
    return child
  })
  const signals = ['SIGINT', 'SIGTERM']
  const original = signals.map((signal) => process.listeners(signal))
  t.after(() => signals.forEach((signal, i) => {
    for (const handler of process.listeners(signal))
      if (!original[i].includes(handler)) process.removeListener(signal, handler)
  }))
  require('../scripts/start')
  assert.equal(children.length, 1)
  assert.deepEqual(children[0].args, ['server.js', '--sandbox'])
  children[0].emit('message', 'ready')
  assert.equal(children.length, 2)
  assert.ok(children[1].args.includes('start'))
  const env = children[1].options.env
  assert.equal(env.API_ORIGIN, 'http://127.0.0.1:5000')
  for (const key of ['SESSION_SECRET', 'MONGODB_URI', 'RAZORPAY_SECRET_KEY']) assert.ok(!(key in env))
})
