const { randomInt, createHmac } = require('node:crypto')
const digest = (code) => createHmac('sha256', process.env.SESSION_SECRET).update(code).digest('hex')
const validPassword = (s) =>
  typeof s === 'string' &&
  s.length >= 8 &&
  Buffer.byteLength(s) <= 72 &&
  /[a-z]/i.test(s) &&
  /[0-9]/.test(s)

function issue(session, purpose, email) {
  const code = String(randomInt(100000, 1000000))
  session.challenge = { purpose, email, digest: digest(code), expires: Date.now() + 300000, attempts: 5 }
  delete session.grant
  return code
}

function verify(session, purpose, code) {
  const c = session.challenge
  if (!c || c.purpose !== purpose || c.expires <= Date.now() || c.attempts-- <= 0) return false
  if (typeof code !== 'string' || digest(code) !== c.digest) return false
  delete session.challenge
  if (purpose !== 'signup') session.grant = { purpose, email: c.email, expires: Date.now() + 300000 }
  return true
}

function consume(session, purpose) {
  const g = session.grant
  if (!g || g.purpose !== purpose || g.expires <= Date.now()) return null
  delete session.grant
  return g.email
}
module.exports = { issue, verify, consume, validPassword }
