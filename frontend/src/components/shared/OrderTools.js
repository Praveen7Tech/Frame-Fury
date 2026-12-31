'use client'
import { useState } from 'react'
import { Action } from '@/components/shared/actions'
export function Cancel({ id }) {
  const [reason, set] = useState('')
  return (
    <details>
      <summary className="outlineBtn">Cancel order</summary>
      <label>
        Reason
        <input maxLength={500} value={reason} onChange={(e) => set(e.target.value)} />
      </label>
      <Action
        path={'/orderCancel/' + id}
        data={{ cancelReason: reason }}
        confirmText="Confirm cancellation?"
      >
        Confirm cancellation
      </Action>
    </details>
  )
}
export function Invoice({ order: o }) {
  const [error, set] = useState('')
  async function download() {
    try {
      const { jsPDF } = await import('jspdf')
      const doc = new jsPDF()
      let y = 22
      function line(value) {
        for (const text of doc.splitTextToSize(String(value), 175)) {
          if (y > 276) {
            doc.addPage()
            y = 20
          }
          doc.text(text, 16, y)
          y += 8
        }
      }
      line('FRAMEFURY   /   Invoice')
      doc.setFontSize(11)
      const a = o.address
      line(o.orderId + '   ' + new Date(o.createdAt).toLocaleDateString())
      line([a.name, a.landMark, a.city, a.state, a.pincode, a.phone].join(', '))
      line(o.paymentMethod + '   ' + o.paymentStatus)
      for (const item of o.items) line(item.productName + '   ' + item.quantity + ' x INR ' + item.price)
      line(
        'Subtotal INR ' +
          o.subTotal +
          '   Delivery INR ' +
          o.deliveryCharge +
          '   Coupon INR ' +
          (o.couponDiscount || 0),
      )
      line('Total INR ' + o.total)
      doc.save('Invoice.pdf')
    } catch {
      set('Invoice download failed. Try again.')
    }
  }
  return (
    <>
      <button className="btn" onClick={download}>
        Download invoice
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
