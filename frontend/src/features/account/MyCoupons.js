import Link from 'next/link'
import { TicketPercent } from 'lucide-react'
import { Heading } from '@/components/shared/Shell'
import Copy from '@/components/shared/Copy'
import { money } from '@/components/storefront/gallery'

const sections = {
  available: ['Available', 'No coupons are available right now.'],
  used: ['Used', 'You haven’t redeemed any coupons yet.'],
  expired: ['Expired', 'No expired coupons.'],
}
const expiry = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})

export default function MyCoupons({ page: { query, data } }) {
  const active = Object.hasOwn(sections, query.status) ? query.status : 'available'
  const coupons = data[active]
  return (
    <section>
      <Heading label="My account">My Coupons</Heading>
      <nav aria-label="Coupon status" className="flex flex-wrap gap-2 mb-6">
        {Object.entries(sections).map(([key, [label]]) => (
          <Link
            key={key}
            prefetch={false}
            className="chip"
            aria-current={key === active ? 'page' : undefined}
            href={'/userProfile/coupons?status=' + key}
          >
            {label} ({data[key].length})
          </Link>
        ))}
      </nav>
      {active === 'available' && coupons.length > 0 && (
        <p className="mb-4">
          Copy a code and apply it at checkout. Minimum purchases exclude delivery fees.
        </p>
      )}
      <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))]">
        {coupons.map((c) => (
          <article className="panel flex flex-col gap-4" key={c._id}>
            <div className="flex items-center gap-2">
              <TicketPercent
                aria-hidden="true"
                className={active === 'available' ? 'text-race' : 'text-metal'}
              />
              <h2 className="!m-0 !text-2xl">{money(c.offerPrice)} off</h2>
            </div>
            <dl className="text-sm grid gap-2">
              <div className="row">
                <dt>Minimum purchase</dt>
                <dd className="font-bold">{money(c.minimumPrice)}</dd>
              </div>
              <div className="row">
                <dt>Expiry date</dt>
                <dd>
                  <time dateTime={c.expireOn}>{expiry.format(new Date(c.expireOn))} IST</time>
                </dd>
              </div>
            </dl>
            <div className="border-t border-dashed border-slate-300 pt-4 mt-auto">
              {active === 'available' ? (
                <Copy value={c.name} />
              ) : (
                <div className="row">
                  <code>{c.name}</code>
                  <span className="text-metal">{sections[active][0]}</span>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      {!coupons.length && <p className="panel">{sections[active][1]}</p>}
    </section>
  )
}
