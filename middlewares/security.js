const { randomBytes } = require('node:crypto')
const { rateLimit } = require('express-rate-limit')
const helmet = require('helmet')

function unsafe(input) {
  if (!input || typeof input !== 'object') return false
  return Object.entries(input).some(
    ([key, value]) =>
      key.startsWith('$') ||
      key.includes('.') ||
      ['__proto__', 'prototype', 'constructor'].includes(key) ||
      unsafe(value),
  )
}

module.exports = function protect(app) {
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      strictTransportSecurity: process.env.NODE_ENV === 'production',
    }),
  )
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (
      unsafe(req.body) ||
      unsafe(req.query) ||
      Object.values(req.query).some((x) => typeof x !== 'string') ||
      Object.entries(req.body || {}).some(([key, x]) => x !== null && typeof x === 'object')
    ) {
      return res.status(400).json({ message: 'Invalid input' })
    }
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
    const token = req.get('x-csrf-token') || req.body?._csrf
    if (!req.session.csrf || token !== req.session.csrf || req.get('sec-fetch-site') === 'cross-site') {
      return res.status(403).json({ message: 'Refresh this page and try again' })
    }
    if (req.body) delete req.body._csrf
    next()
  })
  app.get('/api/csrf', (req, res) => {
    req.session.csrf ||= randomBytes(32).toString('hex')
    res.json({ token: req.session.csrf })
  })
  app.use(
    [
      '/login',
      '/admin/login',
      '/signup',
      '/verify-otp',
      '/forgotPassword',
      '/forgotPassword-otpVerify',
      '/resend-forgot-otp',
      '/resend-otp',
      '/changePassword',
      '/verify-pass-otp',
      '/reset-password',
      '/updatePassword',
    ],
    rateLimit({
      windowMs: 900000,
      limit: process.env.NODE_ENV === 'test' ? 200 : 20,
      skipSuccessfulRequests: false,
      skip: (req) => req.method === 'GET',
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: 'Too many attempts. Try again later.' },
    }),
  )
}
