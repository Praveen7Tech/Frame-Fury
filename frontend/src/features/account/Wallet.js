import { Heading } from '@/components/shared/Shell'
import { money } from '@/components/storefront/gallery'
import { PayButton } from '@/features/checkout/pay'
import Link from 'next/link'
export default function Wallet({ page }) {
  const { wallet: w, userData } = page.data
  return (
    <>
      <Heading label="Wallet balance">{money(w?.balance || 0)}</Heading>
      <div className="fields items-start">
        <div className="panel">
          <PayButton />
        </div>
        <Link className="panel" prefetch={false} href="/userProfile/referrals">
          Referral points · {userData.referralPoint || 0} →
        </Link>
      </div>
      {Object.entries({
        transactions: 'Top-ups',
        onlinePurchase: 'Purchases',
        refundHistory: 'Refunds',
      }).map(([k, label]) => (
        <section key={k}>
          <h2>{label}</h2>
          {w?.[k]?.length ? (
            w[k].map((row) => (
              <article className="panel row mb-2" key={row._id}>
                <span>
                  {new Date(row.date).toLocaleDateString('en-IN')} · {row.transactionType || label}
                </span>
                <span className="break-all">{row.transactionId || row.paymentId || row.refundId}</span>
                <strong>{money(row.amount)}</strong>
              </article>
            ))
          ) : (
            <p>No {label.toLowerCase()} yet.</p>
          )}
        </section>
      ))}
    </>
  )
}
