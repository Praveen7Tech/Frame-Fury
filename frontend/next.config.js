module.exports = {
  outputFileTracingRoot: require('path').resolve(__dirname, '..'),
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        ],
      },
    ]
  },
  poweredByHeader: false,
  experimental: { cpus: 2 },
  images: { localPatterns: [{ pathname: '/assets/**' }, { pathname: '/uploads/re-image/**' }] },
}
