const local = process.argv.includes('--sandbox')
async function start() {
  if (local) require('./src/config/sandbox')()
  const env = process.env
  if (!/^rzp_test_[A-Za-z0-9]+$/.test(env.RAZORPAY_ID_KEY) || !env.RAZORPAY_SECRET_KEY)
    throw Error('Razorpay sandbox keys required')
  for (const name of [
    'MONGODB_URI',
    'SITE_URL',
    'SESSION_SECRET',
    'UPLOAD_ROOT',
    'GOOGLE_CLIEND_ID',
    'GOOGLE_CLIEND_SECRET',
    'GOOGLE_AUTH_CALLBACK_URL',
  ]) {
    if (!env[name]) throw Error('Missing ' + name)
  }
  const db = await require('./src/config/db')()
  if (
    local &&
    (db.connection.name !== 'framefury_local' ||
      (await db.connection.db.command({ hello: 1 })).setName !== 'ffLocal')
  )
    throw Error('Unexpected database')
  const app = require('./src/app')
  const port = Number(env.PORT || 5000)
  app.listen(port, '127.0.0.1', () => {
    process.send?.('ready')
    console.log(
      'FrameFury API ready on ' + port + ' | Razorpay test mode' + (local ? ' | framefury_local' : ''),
    )
  })
}
start().catch((error) => {
  console.error(
    'API startup failed',
    error.name,
    error.code || '',
    /^(Missing |Razorpay |Local copy|Unexpected database)/.test(error.message)
      ? error.message
      : 'Check server configuration and MongoDB',
  )
  process.exit(1)
})
