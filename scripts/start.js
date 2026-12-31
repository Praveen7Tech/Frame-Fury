const path = require('node:path')
const { spawn } = require('node:child_process')
const root = path.resolve(__dirname, '..')
const dev = process.argv.includes('--dev')
const env = { API_ORIGIN: 'http://127.0.0.1:5000', NEXT_TELEMETRY_DISABLED: '1' }
for (const name of [
  'Path',
  'PATH',
  'HOME',
  'SystemRoot',
  'USERPROFILE',
  'APPDATA',
  'LOCALAPPDATA',
  'TEMP',
  'TMP',
  'ComSpec',
  'PATHEXT',
])
  if (process.env[name]) env[name] = process.env[name]
const run = (folder, args) =>
  spawn(process.execPath, args, {
    env,
    cwd: path.join(root, folder),
    stdio: 'inherit',
    windowsHide: true,
  })
const api = run('backend', ['server.js', '--sandbox'])
const ui = run('frontend', [
  require.resolve('next/dist/bin/next'),
  ...(dev ? ['dev', '--webpack'] : ['start']),
  '-H',
  '127.0.0.1',
  '-p',
  '3000',
])
let closing = false
function stop(code) {
  if (closing) return
  closing = true
  process.exitCode = code || 0
  for (const child of [api, ui]) if (child.exitCode === null) child.kill()
}
for (const child of [api, ui]) child.once('exit', stop)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(0))
