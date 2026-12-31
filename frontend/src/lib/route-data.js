import 'server-only'
import { cache } from 'react'
import { headers } from 'next/headers'
import { apiOrigin } from '@/api-origin'
import { redirect, notFound } from 'next/navigation'
import Shell from '@/components/shared/Shell'

const load = cache(async (path) => {
  const cookie = (await headers()).get('cookie') || ''
  const result = await fetch(apiOrigin + path, {
    headers: { cookie, accept: 'text/html' },
    cache: 'no-store',
    redirect: 'manual',
  })
  const target = result.headers.get('location')
  if (result.status >= 300 && result.status < 400 && /^\/(?![\/\\])/.test(target)) redirect(target)
  if (result.status === 404) notFound()
  if (!result.ok) throw Error('Unable to load page (' + result.status + ')')
  return result.json()
})
export async function pageData(route, { params, searchParams }) {
  const values = await params
  const path = route.replace('[orderId]', () => encodeURIComponent(values.orderId))
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries((await searchParams) || {})) {
    if (key !== '_rsc' && typeof value === 'string') query.set(key, value)
  }
  return load(path + (query.size ? '?' + query : ''))
}
export function metadata(page) {
  const product = page.data.product
  const canonical =
    page.view === 'home'
      ? page.origin + '/'
      : page.view === 'product-details' && product
        ? page.origin + '/productDetails?id=' + product._id
        : undefined
  const name =
    product?.productName ||
    (page.view === 'home' ? 'Framed supercar and hypercar art' : page.view.replaceAll('-', ' '))
  return {
    title: name.charAt(0).toUpperCase() + name.slice(1) + ' | FrameFury',
    description:
      product?.description?.slice(0, 160) ||
      'Explore framed supercar and hypercar photography at FrameFury.',
    alternates: canonical ? { canonical } : undefined,
    robots: { index: ['home', 'product-details'].includes(page.view), follow: !page.admin },
  }
}
export function Screen({ page, children }) {
  return <Shell page={page}>{children}</Shell>
}
