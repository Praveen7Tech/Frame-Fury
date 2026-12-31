// Run in a dedicated Node test process. Never import app.js in the developer's cwd.
const fs = require('node:fs')
const path = require('node:path')
const net = require('node:net')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { setTimeout: wait } = require('node:timers/promises')
const { randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const axios = require('axios')
const nodemailer = require('nodemailer')
const root = path.resolve(__dirname, '..')
const host = '127.0.0.1'

async function freePort() {
  const probe = net.createServer().listen(0, host)
  await once(probe, 'listening')
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  return port
}

async function start(t) {
  const keys = fs.existsSync(path.join(root, '.env'))
    ? require('dotenv').parse(fs.readFileSync(path.join(root, '.env')))
    : {}
  const key = process.env.RAZORPAY_ID_KEY ?? keys.RAZORPAY_ID_KEY
  const secret = process.env.RAZORPAY_SECRET_KEY ?? keys.RAZORPAY_SECRET_KEY
  if (!/^rzp_test_[A-Za-z0-9]+$/.test(key) || !secret) {
    throw Error('Supply a Razorpay test key pair. Live or missing credentials refused.')
  }
  // A private directory below node_modules resolves the same installed packages.
  // No .env, customer files, or upload directories are copied.
  const cwd = process.cwd()
  const tmp = fs.mkdtempSync(path.join(root, 'node_modules', '.ff-baseline-'))
  const uploads = path.join(tmp, 'public/uploads/re-image')
  const db = path.join(tmp, 'db')
  let mongo, server, stopped, frontend
  t.after(async () => {
    if (server) {
      server.closeAllConnections()
      await new Promise((resolve) => server.close(resolve))
    }
    if (frontend && frontend.exitCode === null) {
      const closed = once(frontend, 'close')
      frontend.kill()
      await closed
    }
    await mongoose.disconnect()
    if (mongo?.pid && mongo.exitCode === null && !mongo.signalCode) {
      mongo.kill()
      await stopped
    }
    process.chdir(cwd)
    if (
      path.dirname(tmp) === path.join(root, 'node_modules') &&
      path.basename(tmp).startsWith('.ff-baseline-')
    ) {
      fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 })
    }
  })
  for (const file of [
    'app.js',
    'config',
    'constants',
    'controllers',
    'helpers',
    'services',
    'middlewares',
    'models',
    'routes',
  ]) {
    fs.cpSync(path.join(root, 'backend/src', file), path.join(tmp, file), { recursive: true })
  }
  fs.mkdirSync(path.join(uploads, 'resized'), { recursive: true })
  fs.mkdirSync(db)
  process.chdir(tmp)
  const port = await freePort()
  const uri = 'mongodb://' + host + ':' + port + '/framefury_baseline'
  Object.assign(process.env, {
    NODE_ENV: 'test',
    SITE_URL: 'http://localhost:0',
    PORT: '0',
    MONGODB_URI: uri,
    SESSION_SECRET: randomUUID(),
    NODEMAILER_EMAIL: 'sink@example.invalid',
    NODEMAILER_PASSWORD: 'unused',
    GOOGLE_CLIEND_ID: 'test-client',
    GOOGLE_CLIEND_SECRET: 'unused',
    GOOGLE_AUTH_CALLBACK_URL: '/auth/google/callback',
    RAZORPAY_ID_KEY: key,
    RAZORPAY_SECRET_KEY: secret,
  })
  mongo = spawn(
    'mongod',
    [
      '--dbpath',
      db,
      '--replSet',
      'fftest',
      '--bind_ip',
      host,
      '--port',
      String(port),
      '--wiredTigerCacheSizeGB',
      '0.25',
      '--logpath',
      path.join(tmp, 'mongo.log'),
    ],
    { windowsHide: true, stdio: 'ignore' },
  )
  stopped = new Promise((resolve) => mongo.once('close', resolve))
  await once(mongo, 'spawn')
  const client = new mongoose.mongo.MongoClient(uri + '?directConnection=true', {
    serverSelectionTimeoutMS: 20000,
  })
  try {
    const status = await client.db('admin').command({ serverStatus: 1 })
    assert.equal(status.pid, mongo.pid, 'Refusing to seed an unrelated MongoDB process')
    const admin = client.db('admin')
    await admin.command({
      replSetInitiate: { _id: 'fftest', members: [{ _id: 0, host: host + ':' + port }] },
    })
    for (let attempt = 0; attempt < 100; attempt++) {
      if ((await admin.command({ hello: 1 })).isWritablePrimary) break
      await wait(100)
    }
    assert.equal((await admin.command({ hello: 1 })).isWritablePrimary, true)
  } finally {
    await client.close()
  }

  const mail = [],
    payments = []
  const gateway = { status: 'captured', online: false }
  t.mock.method(nodemailer, 'createTransport', () => ({
    async sendMail(message) {
      mail.push(message)
      return { accepted: [message.to] }
    },
  }))
  // Intercept SDK order creation and controller payment lookups at the HTTP boundary.
  // Only the explicitly enabled sandbox smoke test can create a remote INR 1 order.
  const transport = axios.getAdapter('http')
  axios.defaults.adapter = async (config) => {
    const url = axios.getUri(config)
    if (config.auth?.username !== key || config.auth.password !== secret)
      throw Error('Wrong test credentials')
    if (url === 'https://api.razorpay.com/v1/orders' && config.method === 'post') {
      const { amount, currency } = JSON.parse(config.data)
      if (gateway.online && amount === 100 && currency === 'INR') {
        try {
          return await transport({ ...config, timeout: 10000, maxRedirects: 0 })
        } catch (error) {
          gateway.failure = error.response?.status || error.code || 'transport error'
          throw error
        }
      }
      payments.push({ amount, currency })
      gateway.providerId = payments.filter((x) => x.amount).length > 1 ? 'order_retry' : 'order_fixture'
      return { status: 200, data: { id: gateway.providerId, amount, currency } }
    }
    if (url === 'https://api.razorpay.com/v1/payments/pay_fixture' && config.method === 'get') {
      payments.push(gateway.status)
      return {
        status: 200,
        data: {
          status: gateway.status,
          id: 'pay_fixture',
          order_id: gateway.providerId || 'order_fixture',
          amount: gateway.amount ?? payments.findLast((x) => x.amount)?.amount,
          currency: 'INR',
        },
      }
    }
    throw Error('Unexpected external request')
  }
  // The legacy controllers log OTPs, session data and payment responses.
  for (const level of ['log', 'error', 'warn']) t.mock.method(console, level, () => {})
  await mongoose.connect(uri)
  server = require(path.join(tmp, 'app.js')).listen(0, host)
  await once(server, 'listening')
  assert.equal(mongoose.connection.name, 'framefury_baseline')
  assert.equal(mongoose.connection.port, port)
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))

  const api = 'http://' + host + ':' + server.address().port
  const uiPort = await freePort()
  const origin = 'http://' + host + ':' + uiPort
  const env = { NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1', API_ORIGIN: api }
  for (const key of ['Path', 'SystemRoot', 'TEMP', 'TMP', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA'])
    if (process.env[key]) env[key] = process.env[key]
  frontend = spawn(
    process.execPath,
    [require.resolve('next/dist/bin/next'), 'start', '-H', host, '-p', String(uiPort)],
    { env, cwd: path.join(root, 'frontend'), windowsHide: true, stdio: ['ignore', 'ignore', 'inherit'] },
  )
  for (let i = 0; i < 150; i++) {
    if (frontend.exitCode !== null) throw Error('Next exited before ready')
    if (
      await fetch(origin + '/api/csrf')
        .then((r) => r.ok)
        .catch(() => false)
    )
      break
    await wait(200)
  }
  assert.ok((await fetch(origin + '/api/csrf')).ok)
  return {
    ...mongoose.models,
    origin,
    mail,
    gateway,
    payments,
    uploads,
    browser: () => browser(api, origin),
  }
}

function browser(api, ui) {
  let cookie = ''
  return async function request(route, data, expected = 200, options = {}) {
    const method = options.method || (data === undefined ? 'GET' : 'POST')
    const headers = { cookie, accept: options.accept || 'text/html' }
    if (method !== 'GET' && !options.noToken)
      headers['x-csrf-token'] = (await request('/api/csrf')).token
    headers.cookie = cookie
    let body = data
    if (data !== undefined && !(data instanceof FormData)) {
      if (options.form) body = new URLSearchParams(data)
      else {
        headers['content-type'] = 'application/json'
        body = JSON.stringify(data)
      }
    }

    const render =
      method === 'GET' &&
      expected === 200 &&
      !options.accept &&
      !/^\/(api\/|auth\/|admin\/filter|robots|sitemap)/.test(route)
    const origin = render ? ui : api
    if (render && route === '/admin/') route = '/admin'
    const res = await fetch(origin + route, {
      method,
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(30000),
    })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    const bytes = Buffer.from(await res.arrayBuffer())
    const label = method + ' ' + route
    if (expected === 'oauth') return new URL(res.headers.get('location')).searchParams.get('state')
    if (typeof expected === 'string') {
      assert.equal(res.status, 302, label)
      assert.equal(res.headers.get('location'), expected, label)
    } else assert.equal(res.status, expected, label)
    const type = res.headers.get('content-type') || ''
    if (type.includes('application/json')) {
      const value = JSON.parse(bytes)
      return method === 'POST' && value.view ? bytes.toString() : value
    }
    if (type.startsWith('application/')) return bytes
    return bytes.toString()
  }
}

module.exports = { start, wait }
