const next = require('next')
const { randomBytes } = require('node:crypto')
const { AsyncLocalStorage } = require('node:async_hooks')
const store = (globalThis.frameFuryPages = new AsyncLocalStorage())
const frontend = next({
  dev: process.env.FRAME_DEV === '1',
  dir: process.env.FRAME_BUILD_DIR || process.cwd(),
  webpack: true,
})
let ready
function prepare() {
  return (ready ||= frontend.prepare())
}
const privateFields = new Set([
  'password',
  'hash',
  'googleId',
  'searchHistory',
  '__v',
  'additionalDetails',
  'userDataSecret',
])
function safeData(data) {
  return JSON.parse(
    JSON.stringify(data, (key, value) =>
      privateFields.has(key) || (key === 'userId' && Array.isArray(value)) ? undefined : value,
    ),
  )
}

function install(app) {
  const origin = new URL(process.env.SITE_URL || 'http://localhost:' + process.env.PORT).origin
  const Product = require('../models/productSchema')
  const Category = require('../models/categorySchema')
  app.get('/robots.txt', (req, res) =>
    res.type('text').send('User-agent: *\nDisallow: /admin\nSitemap: ' + origin + '/sitemap.xml\n'),
  )
  app.get('/sitemap.xml', async (req, res) => {
    const categories = await Category.distinct('_id', { isListed: true })
    const ids = await Product.distinct('_id', { isBlocked: false, category: { $in: categories } })
    const paths = ['/', ...ids.map((id) => '/productDetails?id=' + id)]
    res
      .type('application/xml')
      .send(
        '<?xml version="1.0" encoding="UTF-8"?>' +
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          paths.map((path) => '<url><loc>' + origin + path + '</loc></url>').join('') +
          '</urlset>',
      )
  })
  app.use((req, res, nextRoute) => {
    if (req.path.startsWith('/_next/'))
      return prepare()
        .then(() => frontend.getRequestHandler()(req, res))
        .catch(nextRoute)
    nextRoute()
  })
  app.use((req, res, nextRoute) => {
    res.page = async (view, data = {}) => {
      try {
        if (view === 'shopping-page')
          data.wishList =
            (await require('../models/wishListSchema').findOne({ userId: req.user._id }))?.products.map(
              (x) => String(x.productId),
            ) || []
        const page = {
          view,
          origin,
          path: req.originalUrl.split('?')[0],
          query: { ...req.query },
          admin: req.originalUrl.startsWith('/admin'),
          customer: req.session.user?.name,
          cartCount: req.session.cartCount || 0,
          wishListCount: req.session.wishListCount || 0,
          data: safeData(data),
        }
        if (req.get('accept')?.includes('application/json')) return res.json(page)
        page.csrf = req.session.csrf ||= randomBytes(32).toString('hex')
        await prepare()
        // Express has already authorized and read this request, including POST-rendered steps.
        req.method = 'GET'
        req.url = '/'
        for (const key of [
          'rsc',
          'next-router-state-tree',
          'next-router-prefetch',
          'next-url',
          'next-action',
          'x-middleware-subrequest',
        ])
          delete req.headers[key]
        await store.run(page, () => frontend.render(req, res, '/', {}))
      } catch (err) {
        nextRoute(err)
      }
    }
    nextRoute()
  })
}
module.exports = { install, frontend }
