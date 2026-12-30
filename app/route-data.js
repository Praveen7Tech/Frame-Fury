import 'server-only'
import { notFound } from 'next/navigation'
import Shell from './Shell'
export function current() {
  const page = globalThis.frameFuryPages?.getStore()
  if (!page) notFound()
  return page
}
export function generateMetadata() {
  const page = current()
  if (!page) return {}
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
export function Screen({ children }) {
  return <Shell page={current()}>{children}</Shell>
}
