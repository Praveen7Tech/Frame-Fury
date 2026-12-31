const { randomBytes } = require('node:crypto')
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
  app.use('/api/pages', (req, res, next) => {
    if (req.path.startsWith('/auth/')) return res.sendStatus(404)
    if (req.method !== 'GET') return res.sendStatus(405)
    req.headers.accept = 'application/json'
    next()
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
          path: req.originalUrl.split('?')[0].replace(/^\/api\/pages/, '') || '/',
          query: Object.fromEntries(Object.entries(req.query).filter(([key]) => key !== '_rsc')),
          admin: /^\/(?:api\/pages\/)?admin(?:\/|$)/.test(req.originalUrl.split('?')[0]),
          customer: req.session.user?.name,
          cartCount: req.session.cartCount || 0,
          wishListCount: req.session.wishListCount || 0,
          data: safeData(data),
        }
        page.csrf = req.session.csrf ||= randomBytes(32).toString('hex')
        return res.json(page)
      } catch (err) {
        nextRoute(err)
      }
    }
    nextRoute()
  })
}
module.exports = { install }
