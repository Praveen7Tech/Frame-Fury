import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import { Pagination } from '@/components/admin/Management'
import { money } from '@/components/storefront/gallery'
export default function Reports({ page }) {
  const { data: d, query: q } = page
  return (
    <>
      <Heading label="Administration">Sales report</Heading>
      <nav className="flex gap-3 flex-wrap">
        {['all', 'daily', 'weekly', 'monthly', 'yearly'].map((key) => (
          <Link
            prefetch={false}
            key={key}
            className="chip capitalize"
            aria-current={!q.startDate && (q.filterType || 'all') === key ? 'page' : undefined}
            href={'/admin/saleReport?filterType=' + key}
          >
            {key}
          </Link>
        ))}
      </nav>
      <form action="/admin/saleReport" className="flex flex-wrap items-end gap-4 my-5">
        <label>
          From
          <input type="date" name="startDate" defaultValue={q.startDate} required />
        </label>
        <label>
          To
          <input type="date" name="endDate" defaultValue={q.endDate} required />
        </label>
        <button className="btn">Apply dates</button>
      </form>
      <div className="fields">
        {[
          ['Orders', d.saleCount],
          ['Sales', money(d.totalSale)],
          ['Offer discounts', money(d.overallDiscount)],
          ['Coupons', money(d.couponDiscount)],
        ].map(([label, value]) => (
          <article key={label} className="panel">
            {label}
            <h3>{value}</h3>
          </article>
        ))}
      </div>
      <form className="flex gap-3 my-6" method="post">
        <input type="hidden" name="_csrf" value={page.csrf} />
        {['filterType', 'startDate', 'endDate'].map((key) => (
          <input key={key} type="hidden" name={key} value={q[key] || ''} />
        ))}
        <button className="outlineBtn" formAction="/admin/downloadReport">
          Download Excel
        </button>
        <button className="outlineBtn" formAction="/admin/saleReportDownloadPDF">
          Download PDF
        </button>
      </form>
      {!d.order.length ? (
        <p>No sales in this period.</p>
      ) : (
        <div className="overflow-auto">
          <table>
            <thead>
              <tr>
                {[
                  'Order',
                  'Date',
                  'Customer',
                  'Payment',
                  'Items',
                  'Coupon',
                  'Offers',
                  'Subtotal',
                  'Total',
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.order.map((o) => (
                <tr key={o._id}>
                  <td>
                    <Link prefetch={false} href={'/admin/orderView/' + o._id}>
                      {o.orderId}
                    </Link>
                  </td>
                  <td>{o.createdAt.slice(0, 10)}</td>
                  <td>{o.userId?.name || o.address.name}</td>
                  <td>
                    {o.paymentMethod} · {o.paymentStatus}
                  </td>
                  <td>{o.items.map((i) => i.productName + ' × ' + i.quantity).join(', ')}</td>
                  <td>{money(o.couponDiscount || 0)}</td>
                  <td>{money(o.productOfferTotal || 0)}</td>
                  <td>{money(o.subTotal)}</td>
                  <td>{money(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} />
    </>
  )
}
