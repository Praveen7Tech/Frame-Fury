import Form from 'next/form'
import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import { Pages } from '@/components/storefront/Catalogue'
import { OrderCard } from '@/components/shared/Order'
import { Action } from '@/components/shared/actions'

export function Search({ page, label }) {
  return (
    <Form prefetch={false} className="flex items-center gap-3 max-w-xl mb-6" action={page.path}>
      <input
        type="search"
        name="search"
        defaultValue={page.query.search}
        aria-label={label}
        placeholder={label}
      />
      <button className="btn">Search</button>
      <Link prefetch={false} href={page.path}>
        Clear
      </Link>
    </Form>
  )
}
export function Pagination({ page }) {
  return (
    <Pages page={page} href={(n) => page.path + '?' + new URLSearchParams({ ...page.query, page: n })} />
  )
}

export default function Management({ page }) {
  const { view, data: d } = page,
    orders = view === 'orderList',
    refs = view === 'referal-page'
  const rows = orders ? d.order : refs ? d.users : d.data
  return (
    <>
      <Heading label="Administration">{orders ? 'Orders' : refs ? 'Referrals' : 'Customers'}</Heading>
      {!refs && <Search page={page} label={orders ? 'Search order ID' : 'Search name or email'} />}
      <section className="stack">
        {!rows.length && <p>No records found.</p>}
        {rows.map((x) =>
          orders ? (
            <OrderCard key={x._id} order={x} admin />
          ) : (
            <article key={x._id} className="panel row">
              <div>
                <strong>{x.name}</strong>
                <p className="break-all">
                  {x.email} · {x.phone}
                </p>
              </div>
              {refs ? (
                <span>
                  {x.referralCode} · {x.referralPoint} points
                </span>
              ) : (
                <Action
                  path={x.isBlocked ? '/admin/unblockCustomer' : '/admin/blockCustomer'}
                  method="PATCH"
                  data={{ id: x._id }}
                  confirmText="Change this customer's access?"
                >
                  {x.isBlocked ? 'Unblock' : 'Block'}
                </Action>
              )}
            </article>
          ),
        )}
      </section>
      {!refs && <Pagination page={page} />}
    </>
  )
}
