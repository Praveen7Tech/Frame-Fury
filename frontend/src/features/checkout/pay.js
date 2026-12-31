'use client'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { request } from '@/components/shared/actions'
let script
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve()
  return (script ||= new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    tag.src = 'https://checkout.razorpay.com/v1/checkout.js'
    tag.onload = resolve
    tag.onerror = () => {
      script = null
      reject(Error('Could not load Razorpay. Check your connection.'))
    }
    document.head.appendChild(tag)
  }))
}
export async function pay(data, wallet = false) {
  await loadCheckout()
  const topUp = '/addMoneyToWallet'
  const remote = await request(wallet ? topUp : '/placeOrderRazorPay', data)
  return new Promise((resolve, reject) => {
    let started = false
    async function finish(response) {
      if (started) return
      started = true
      if (!response && (wallet || data.id)) {
        reject(Error('Payment cancelled'))
        return
      }
      try {
        resolve(
          await request(wallet ? topUp : '/verifyRazorPayOrder', {
            orderId: remote.orderId,
            paymentId: response?.razorpay_payment_id || null,
            razorpaySignature: response?.razorpay_signature,
            id: data.id,
          }),
        )
      } catch (e) {
        reject(e)
      }
    }
    new window.Razorpay({
      key: remote.key,
      amount: remote.amount,
      currency: remote.currency,
      name: 'FrameFury',
      order_id: remote.orderId,
      handler: finish,
      modal: { ondismiss: () => finish() },
      theme: { color: '#204fc6' },
    }).open()
  })
}
export function resultPage(result) {
  location.assign(
    (result.success ? '/orderSuccess' : '/oderFailure') +
      '?orderId=' +
      encodeURIComponent(result.orderId),
  )
}
export function PayButton({ id }) {
  const router = useRouter()
  const [busy, set] = useState(false),
    [error, fail] = useState('')
  async function submit(e) {
    e.preventDefault()
    const amount = Number(e.currentTarget.elements.amount?.value)
    set(true)
    fail('')
    try {
      const result = await pay(id ? { id } : { amount }, !id)
      if (id) resultPage(result)
      else {
        toast.success('Wallet credited')
        router.refresh()
        set(false)
      }
    } catch (err) {
      toast.error(err.message)
      fail(err.message)
      set(false)
    }
  }
  return (
    <form onSubmit={submit} className="stack">
      {!id && (
        <label>
          Amount in rupees
          <input required type="number" min="1" name="amount" />
        </label>
      )}
      <button className="btn" disabled={busy}>
        {id ? 'RePay' : 'Add funds with Razorpay'}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
