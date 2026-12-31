module.exports = {
  outputFileTracingRoot: require('path').resolve(__dirname,'..'),
  poweredByHeader: false,
  experimental: { cpus: 2 },
  images: { localPatterns: [{pathname: '/assets/**'}, {pathname: '/uploads/re-image/**'}] }
}
