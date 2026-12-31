const express = require('express')
const path = require('path')
const dotenv = require('dotenv')
const { MongoStore } = require('connect-mongo')
const session = require('express-session')
const passport = require('./config/passport')
dotenv.config()
const db = require('./config/db')
const userRoter = require('./routes/userRouter')
const adminRouter = require('./routes/adminRouter')

db()

const app = express()

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1)
app.use(
  session({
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

app.use(express.static(path.resolve('public')))

app.use(express.static(path.resolve('frontend/public')))
const pages = require('./services/pages')
pages.install(app)
app.use('/api/pages/admin', adminRouter)
app.use('/api/pages', userRoter)
app.use('/', userRoter)
app.use('/admin', adminRouter)

app.use((req, res) => res.status(404).page('page-404'))
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (process.env.NODE_ENV === 'test')
    process.stderr.write(String(err.name) + ' ' + String(err.message).slice(0, 160) + '\n')
  res.status(err.status || 500).json({ success: false, message: 'Unable to complete this request' })
})
module.exports = pages.frontend
const PORT = process.env.PORT
app.listen(PORT, () => {
  console.log(`User : http://localhost:${PORT}`)
  console.log(`admin : http://localhost:${PORT}/admin/login`)
})
