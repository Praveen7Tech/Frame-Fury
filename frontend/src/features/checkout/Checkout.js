'use client'
import Link from 'next/link'
import { toast } from 'sonner'
import { useState } from 'react'
import { request } from '@/components/shared/actions'
import { pay, resultPage } from '@/features/checkout/pay'
const format = (n) => '₹' + Number(n).toLocaleString('en-IN')
export default function Checkout({ page: { view, data } }) {
  if (view !== 'checkout')
    return (
      <>
        <p className="kicker">{data.orderId}</p>
        <h1 className="mb-8">{view === 'order-success' ? 'Order confirmed' : 'Payment failed'}</h1>
        <Link prefetch={false} className="btn" href="/userProfile#orders">
          View orders
        </Link>{' '}
        <Link prefetch={false} className="outlineBtn" href="/">
          Home
        </Link>
      </>
    )
  return (
    <>
      <h1 className="mb-8">Checkout</h1>
      <Form {...data} />
    </>
  )
}
function Form({ cart, addresses, coupon, subTotal }) {
  const [deliveryMethod, ship] = useState('regular'),
    [code, change] = useState(''),
    [discount, apply] = useState(0)
  const [busy, set] = useState(false),
    [error, fail] = useState('')
  const charge = deliveryMethod === 'fast' ? 80 : 0
  async function verify() {
    set(true)
    fail('')
    try {
      apply((await request('/verifyCoupon', { couponCode: code.trim() })).discount)
      toast.success('Coupon applied')
    } catch (err) {
      toast.error(err.message)
      fail(err.message)
    } finally {
      set(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    set(true)
    fail('')
    const data = Object.fromEntries(new FormData(e.currentTarget))
    data.couponCode = discount ? code.trim() : ''
    try {
      const result =
        data.paymentMethod === 'Online'
          ? await pay(data)
          : await request(data.paymentMethod === 'COD' ? '/placeOrder' : '/placeOrderWallet', data)
      resultPage(result)
    } catch (err) {
      toast.error(err.message)
      fail(err.message)
      set(false)
    }
  }
  return (
    <form className="split !items-start" onSubmit={submit}>
      <div className="stack">
        <fieldset className="panel stack">
          <legend>Ship to</legend>
          {!addresses.length && <p>Add an address to continue.</p>}
          {addresses.map((a, i) => (
            <label key={a._id}>
              <input type="radio" required defaultChecked={!i} name="selectedAddress" value={a._id} />
              {a.name} · {a.addressType}
              <br />
              {a.landMark}, {a.city}, {a.state} {a.pincode} · {a.phone}
            </label>
          ))}
          <Link prefetch={false} className="underline" href="/addAddress?redirectTo=checkout">
            Add address
          </Link>
        </fieldset>
        <fieldset className="panel stack">
          <legend>Delivery</legend>
          {['regular', 'fast'].map((v, i) => (
            <label key={v}>
              <input
                type="radio"
                name="deliveryMethod"
                value={v}
                checked={deliveryMethod === v}
                onChange={() => ship(v)}
              />
              {i ? 'Fast delivery · ₹80' : 'Regular delivery · Free'}
            </label>
          ))}
        </fieldset>
        <fieldset className="panel stack">
          <legend>Payment</legend>
          {['COD', 'Online', 'wallet'].map((v, i) => (
            <label key={v}>
              <input type="radio" name="paymentMethod" value={v} defaultChecked={!i} />
              {['Cash on delivery', 'Online with Razorpay', 'Wallet'][i]}
            </label>
          ))}
        </fieldset>
      </div>
      <section className="panel stack">
        <h2>Order summary</h2>
        {cart.map((x) => (
          <div key={x.productId._id} className="row">
            <span>
              {x.productId.productName} × {x.quantity}
            </span>
            {format(x.totalPrice)}
          </div>
        ))}
        <hr />
        <div className="row">
          Subtotal <strong>{format(subTotal)}</strong>
        </div>
        <div className="flex gap-2">
          <input
            aria-label="Coupon code"
            placeholder="Coupon code"
            value={code}
            disabled={!!discount || busy}
            onChange={(e) => change(e.target.value)}
          />
          <button
            type="button"
            className="outlineBtn"
            disabled={busy}
            onClick={
              discount
                ? () => {
                    apply(0)
                    change('')
                  }
                : verify
            }
          >
            {discount ? 'Remove' : 'Apply'}
          </button>
        </div>
        {!discount &&
          coupon.map((c) => (
            <div className="row" key={c._id}>
              <button type="button" className="text-race" onClick={() => change(c.name)}>
                {c.name} · {format(c.offerPrice)} off {format(c.minimumPrice)}+
              </button>
              <button type="button" onClick={() => navigator.clipboard.writeText(c.name)}>
                Copy
              </button>
            </div>
          ))}
        {!!discount && (
          <div className="row">
            Coupon <span>−{format(discount)}</span>
          </div>
        )}
        <div className="row">
          Delivery <span>{format(charge)}</span>
        </div>
        <div className="row text-xl">
          Total<strong>{format(Math.floor(subTotal - discount + charge))}</strong>
        </div>
        <button className="btn" disabled={busy || !addresses.length}>
          Place order
        </button>
        {error && <p role="alert">{error}</p>}
      </section>
    </form>
  )
}
