import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import { Pages } from '@/components/storefront/Catalogue'
import { OrderCard } from '@/components/shared/Order'
export default function Orders({ page }) {
  const { orders } = page.data
  return (
    <section id="orders">
      <Heading label="My account">Order history</Heading>{' '}
      <div className="stack">
        {orders.length ? (
          orders.map((o) => <OrderCard order={o} key={o._id} />)
        ) : (
          <Link prefetch={false} href="/shoppingPage">
            No orders yet. Explore the gallery →
          </Link>
        )}
      </div>
      <Pages page={page} href={(n) => '/userProfile/orders?page=' + n} />
    </section>
  )
}
