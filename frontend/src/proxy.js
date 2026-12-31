import { NextResponse } from 'next/server'
import { apiOrigin } from './api-origin'

export async function proxy(request) {
  const { pathname, search } = request.nextUrl
  const api = pathname.startsWith('/api/')
  if (
    api ||
    !['GET', 'HEAD'].includes(request.method) ||
    /^\/(auth\/|uploads\/|robots\.txt$|sitemap\.xml$|admin\/(filterData|filterOrder|filterbyDate)$)/.test(
      pathname,
    ) ||
    request.headers.get('accept')?.includes('application/json')
  ) {
    const path = api && !/^\/api\/(csrf$|pages(?:\/|$))/.test(pathname) ? pathname.slice(4) : pathname
    return NextResponse.rewrite(apiOrigin + path + search)
  }
  if (pathname === '/checkout') return NextResponse.redirect(new URL('/checkOut' + search, request.url))
  // Server components cannot set browser cookies. Establish the signed session before SSR.
  const response = await fetch(apiOrigin + '/api/csrf', {
    headers: { cookie: request.headers.get('cookie') || '' },
    cache: 'no-store',
  })
  if (!response.ok) return new NextResponse('Session unavailable', { status: 503 })
  const session = response.headers.get('set-cookie')
  if (!session) return NextResponse.next()
  const headers = new Headers(request.headers)
  headers.set('cookie', session.split(';')[0])
  const out = NextResponse.next({ request: { headers } })
  out.headers.append('set-cookie', session)
  return out
}
export const config = { matcher: ['/((?!_next/|assets/|backend/|favicon.ico).*)'] }
