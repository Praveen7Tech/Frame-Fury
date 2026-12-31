import Link from 'next/link'
import unitPrice from '@framefury/pricing'
import Image from 'next/image'
import { Hero, Buy } from '@/components/shared/actions'
import { ArrowUpRight } from 'lucide-react'
export const file = (name) => '/uploads/re-image/' + encodeURIComponent(name)
export const money = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export function Price({ product: p }) {
  const discount = Math.max(p.category?.categoryOffer || 0, p.offer || 0)
  const price = unitPrice(p)
  const previous = discount ? p.salePrice : p.regularPrice
  return (
    <div className="flex gap-2 flex-wrap items-center">
      <strong>{money(price)}</strong>
      {previous > price && (
        <>
          <del className="text-metal text-sm">{money(previous)}</del>
          <small className="text-race">{Math.round((1 - price / previous) * 100)}% off</small>
        </>
      )}
    </div>
  )
}
export function Grid({ products, wishList = [] }) {
  if (!products?.length)
    return (
      <p>
        No prints found.{' '}
        <Link prefetch={false} className="underline" href="/shoppingPage">
          Browse all prints
        </Link>
      </p>
    )
  return (
    <div className="tiles">
      {products.map((p) => (
        <article className="print" key={p._id}>
          <Link prefetch={false} href={'/productDetails?id=' + p._id}>
            <div className="frame">
              {p.productImage.slice(0, 2).map((name, i) => (
                <Image
                  key={name + i}
                  src={file(name)}
                  width={440}
                  height={440}
                  sizes="(max-width:760px) 44vw, 24vw"
                  alt={i ? '' : p.productName}
                />
              ))}
            </div>
            <h3>{p.productName}</h3>
          </Link>
          <div className="row gap-3">
            <Price product={p} />
            <Buy id={p._id} wished={wishList.includes(p._id)} available={p.quantity > 0} />
          </div>
        </article>
      ))}
    </div>
  )
}
export function Categories({ items, selected }) {
  return (
    <nav className="flex gap-2 overflow-x-auto py-4 mb-5" aria-label="Categories">
      <Link
        prefetch={false}
        href="/shoppingPage"
        className="chip"
        aria-current={!selected ? 'page' : undefined}
      >
        All prints
      </Link>
      {items.map((c) => (
        <Link
          prefetch={false}
          className="chip"
          href={'/filter?category=' + c._id}
          key={c._id}
          aria-current={selected === c._id ? 'page' : undefined}
        >
          {c.name}
        </Link>
      ))}
    </nav>
  )
}
export function Home({ data }) {
  return (
    <>
      <Hero />
      <section className="wrap pt-4">
        <div className="row">
          <h2>Featured prints</h2>
          <Link prefetch={false} className="flex gap-2" href="/shoppingPage">
            View all <ArrowUpRight />
          </Link>
        </div>
        <Categories items={data.category} />
        <Grid {...data} />
      </section>
    </>
  )
}
