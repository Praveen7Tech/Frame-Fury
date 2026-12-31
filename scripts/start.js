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
    stdio: folder === 'backend' ? ['inherit', 'inherit', 'inherit', 'ipc'] : 'inherit',
    windowsHide: true,
  })
const api = run('backend', ['server.js', '--sandbox'])
let ui
api.once('message', (status) => {
  if (closing || status !== 'ready') return
  ui = run('frontend', [
    require.resolve('next/dist/bin/next'),
    ...(dev ? ['dev', '--webpack'] : ['start']),
    '-H',
    '127.0.0.1',
    '-p',
    '3000',
  ])
  ui.once('exit', stop)
})
let closing = false
function stop(code) {
  if (closing) return
  closing = true
  process.exitCode = code || 0
  for (const child of [api, ui]) if (child?.exitCode === null) child.kill()
}
api.once('exit', stop)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(0))
