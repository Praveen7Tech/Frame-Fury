const express = require('express')
const { MongoStore } = require('connect-mongo')
const session = require('express-session')
const passport = require('./config/passport')
const userRouter = require('./routes/userRouter')
const adminRouter = require('./routes/adminRouter')

const app = express()

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1)
else
  app.use((req, res, next) => {
    delete req.headers['x-forwarded-for']
    next()
  })
app.use(
  session({
    name: process.env.SESSION_NAME || 'connect.sid',
    store: MongoStore.create({
      clientPromise: require('mongoose')
        .connection.asPromise()
        .then((db) => db.getClient()),
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      httpOnly: true,
      maxAge: 72 * 60 * 60 * 1000,
    },
  }),
)

require('./middlewares/security')(app)

// Restore the signed-in identity before resolving a page.
app.use(passport.initialize())
app.use(passport.session())

app.use('/uploads/re-image', express.static(require('./config/uploads'), { fallthrough: false }))
const pages = require('./services/pages')
pages.install(app)
app.use('/api/pages/admin', adminRouter)
app.use('/api/pages', userRouter)
app.use('/', userRouter)
app.use('/admin', adminRouter)

app.use((req, res) => res.status(404).page('page-404'))
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (process.env.NODE_ENV === 'test')
    process.stderr.write(String(err.name) + ' ' + String(err.message).slice(0, 160) + '\n')
  res.status(err.status || 500).json({ success: false, message: 'Unable to complete this request' })
})
module.exports = app
