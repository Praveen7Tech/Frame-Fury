import Link from 'next/link'
import { money, file } from '@/components/storefront/gallery'
import { Heading } from '@/components/shared/Shell'
import { Action } from '@/components/shared/actions'
import { PayButton } from '@/features/checkout/pay'
import { Cancel, Invoice } from '@/components/shared/OrderTools'

export function OrderCard({ order: o, admin = false }) {
  const url = (admin ? '/admin/orderView/' : '/orderDetails/') + o._id
  return (
    <article className="panel row">
      <div>
        <Link prefetch={false} className="underline break-all" href={url}>
          {o.orderId}
        </Link>
        <p>
          {new Date(o.createdAt).toLocaleDateString('en-IN')} · {o.orderStatus} · {o.paymentStatus} ·{' '}
          {money(o.total)}
        </p>
        {admin && o.userId?.name}
      </div>
      <Link prefetch={false} className="outlineBtn" href={url}>
        View order
      </Link>
      {admin ? (
        <Link prefetch={false} className="btn" href={'/admin/orderEdit/' + o._id}>
          Edit status
        </Link>
      ) : (
        o.paymentStatus === 'Failed' && o.orderStatus === 'Pending' && <PayButton id={o._id} />
      )}
    </article>
  )
}

export default function Order({ page }) {
  const { order: o, orderStatuses } = page.data
  if (!o) return <p>Order unavailable</p>
  const a = o.address,
    options = orderStatuses?.[o.orderStatus] || []
  return (
    <>
      <Link prefetch={false} href={page.admin ? '/admin/orderList' : '/userProfile#orders'}>
        ← Orders
      </Link>
      <article id="invoice" className="panel my-6">
        <Heading label={o.orderId}>Order details</Heading>
        <div className="row">
          <strong>{o.orderStatus}</strong>
          <span>
            {new Date(o.createdAt).toLocaleDateString('en-IN')} · {o.paymentMethod} · {o.paymentStatus}
          </span>
        </div>
        {o.cancelReason && <p>{o.cancelReason}</p>}
        {page.admin && (
          <p>
            {o.userId?.name} {o.userId?.email}
          </p>
        )}
        <p>
          {a.name} · {a.addressType} · {a.landMark}, {a.city}, {a.state} {a.pincode} · {a.phone} /{' '}
          {a.altPhone}
        </p>
        {o.items.map((x) => (
          <div key={x._id} className="row border-t border-white/20 py-3">
            <img width="72" src={file(x.productImage)} alt="" />
            <strong>{x.productName}</strong>
            <span>
              {x.quantity} × {money(x.price)}
            </span>
          </div>
        ))}
        <hr />
        <div className="row">
          Subtotal <span>{money(o.subTotal)}</span>
        </div>
        {o.couponCode && (
          <div className="row">
            {o.couponCode}
            <span>−{money(o.couponDiscount)}</span>
          </div>
        )}
        <div className="row">
          {o.deliveryMethod} delivery <span>{money(o.deliveryCharge)}</span>
        </div>
        <div className="row text-xl">
          Total <strong>{money(o.total)}</strong>
        </div>
      </article>
      <div className="flex gap-4 items-center flex-wrap">
        {page.admin ? (
          orderStatuses ? (
            options.length ? (
              <form className="flex gap-2" method="post" action={'/admin/orderEdit/' + o._id}>
                <input type="hidden" name="_csrf" value={page.csrf} />
                <input type="hidden" name="orderId" value={o._id} />
                <select name="status" aria-label="Order status">
                  {options.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button className="btn">Update</button>
              </form>
            ) : (
              <p>No further changes available.</p>
            )
          ) : (
            <Link prefetch={false} className="btn" href={'/admin/orderEdit/' + o._id}>
              Edit status
            </Link>
          )
        ) : (
          <>
            <Invoice order={o} />
            {o.paymentStatus === 'Failed' && o.orderStatus === 'Pending' && <PayButton id={o._id} />}
            {['Pending', 'Confirmed'].includes(o.orderStatus) && <Cancel id={o._id} />}
            {o.orderStatus === 'Deliverd' && (
              <Action path={'/ReturnOrder/' + o._id} confirmText="Return this order?">
                Return order
              </Action>
            )}
          </>
        )}
      </div>
    </>
  )
}
