const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
module.exports = function sandbox() {
  const root = path.resolve(__dirname, '../../..')
  const base = path.join(root, '.tools/store-sandbox')
  const keys = require('dotenv').parse(fs.readFileSync(path.join(root, '.env')))
  if (!fs.existsSync(path.join(base, 'verified.json'))) throw Error('Local copy missing')
  const key = fs.readFileSync(path.join(base, 'local.key'), 'utf8').trim()
  Object.assign(process.env, {
    NODE_ENV: 'development',
    SESSION_NAME: 'ff_local_3000',
    SESSION_SECRET: randomUUID(),
    SITE_URL: 'http://127.0.0.1:3000',
    TRUST_PROXY: '0',
    PORT: '5000',
    MONGODB_URI:
      'mongodb://framefury:' +
      encodeURIComponent(key) +
      '@127.0.0.1:27027/framefury_local?replicaSet=ffLocal&authSource=admin&directConnection=true',
    UPLOAD_ROOT: path.join(base, 'site/public/uploads/re-image'),
    GOOGLE_CLIEND_ID: keys.GOOGLE_CLIEND_ID,
    GOOGLE_CLIEND_SECRET: keys.GOOGLE_CLIEND_SECRET,
    GOOGLE_AUTH_CALLBACK_URL: 'http://127.0.0.1:3000/auth/google/callback',
    RAZORPAY_ID_KEY: keys.RAZORPAY_ID_KEY || '',
    RAZORPAY_SECRET_KEY: keys.RAZORPAY_SECRET_KEY || '',
    NODEMAILER_EMAIL: 'local@example.invalid',
    LOCAL_MAIL_FILE: path.join(base, 'last-otp.txt'),
  })
}
