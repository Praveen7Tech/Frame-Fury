import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import { Pages } from '@/components/storefront/Catalogue'
import { Action } from '@/components/shared/actions'
import { OrderCard } from '@/components/shared/Order'
import { money } from '@/components/storefront/gallery'
import { PayButton } from '@/features/checkout/pay'
import Copy from '@/components/shared/Copy'

function Address({
  page: {
    data: { address: a = {}, redirectTo },
    csrf,
  },
}) {
  const fields = {
    name: 'Full name',
    city: 'City',
    landMark: 'Landmark',
    state: 'State',
    pincode: 'PIN code',
    phone: 'Phone',
    altPhone: 'Alternate phone',
  }
  return (
    <>
      <Heading label="Address book">{a._id ? 'Edit address' : 'Add address'}</Heading>
      <form
        className="panel stack"
        action={a._id ? '/editAddress?id=' + a._id : '/addAddress'}
        method="post"
      >
        <input type="hidden" name="_csrf" value={csrf} />
        <input type="hidden" name="redirectTo" value={redirectTo || 'userProfile'} />
        <div className="fields">
          <label>
            Address type
            <select name="addressType" defaultValue={a.addressType}>
              <option>Home</option>
              <option>Office</option>
            </select>
          </label>
          {Object.entries(fields).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                required
                name={key}
                defaultValue={a[key]}
                pattern={key === 'pincode' ? '[0-9]{6}' : /phone/i.test(key) ? '[0-9]{10}' : undefined}
              />
            </label>
          ))}
        </div>
        <button className="btn">Save address</button>
      </form>
    </>
  )
}
function Wallet({ data: { wallet: w, userData } }) {
  return (
    <>
      <Heading label="Wallet balance">{money(w?.balance || 0)}</Heading>
      <div className="split">
        <div className="panel">
          <PayButton />
        </div>
        <p>Referral points · {userData.referralPoint}</p>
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
export default function Profile({ page }) {
  if (page.view === 'wallet') return <Wallet data={page.data} />
  if (page.view !== 'profile') return <Address page={page} />
  const { orders, userAddress, userData: u } = page.data
  return (
    <>
      <Heading label="My account">{u.name}</Heading>
      <nav className="flex gap-4 flex-wrap">
        {[
          ['#orders', 'Orders'],
          ['#address', 'Addresses'],
          ['#account-detail', 'Profile'],
          ['#Referral', 'Referrals'],
          ['/wallet', 'Wallet'],
        ].map(([href, text]) => (
          <Link prefetch={false} key={href} className="chip" href={href}>
            {text}
          </Link>
        ))}
      </nav>
      <h2 id="orders">Order history</h2>
      <div className="stack">
        {orders.length ? (
          orders.map((o) => <OrderCard order={o} key={o._id} />)
        ) : (
          <Link prefetch={false} href="/shoppingPage">
            No orders yet. Explore the gallery →
          </Link>
        )}
      </div>
      <Pages page={page} href={(n) => '/userProfile?page=' + n + '#orders'} />
      <div className="row">
        <h2 id="address">Addresses</h2>
        <Link prefetch={false} className="btn" href="/addAddress">
          Add address
        </Link>
      </div>
      <div className="fields">
        {userAddress?.address?.map((a) => (
          <article className="panel" key={a._id}>
            <strong>
              {a.name} · {a.addressType}
            </strong>
            <p>
              {a.landMark}, {a.city}, {a.state} {a.pincode}
              <br />
              {a.phone} / {a.altPhone}
            </p>
            <div className="row">
              <Link prefetch={false} href={'/editAddress?id=' + a._id}>
                Edit address
              </Link>
              <Action
                path={'/deleteAddress?id=' + a._id}
                method="DELETE"
                confirmText="Delete this address?"
              >
                Delete
              </Action>
            </div>
          </article>
        ))}
        {!userAddress?.address?.length && <p>No saved addresses.</p>}
      </div>
      <div className="split !items-start">
        <section>
          <h2 id="account-detail">Profile</h2>
          <form action="/profileUpdate" method="post" className="panel stack">
            <input type="hidden" name="_csrf" value={page.csrf} />
            <label>
              Name
              <input required name="name" defaultValue={u.name} />
            </label>
            <label>
              Phone
              <input name="phone" required pattern="[0-9]{10}" defaultValue={u.phone || ''} />
            </label>
            <span>{u.email}</span>
            <button className="btn">Save changes</button>
            <Link prefetch={false} href="/changePassword">
              Change password
            </Link>
          </form>
        </section>
        <section>
          <h2 id="Referral">Referrals</h2>
          <div className="panel">
            <p>{u.referralPoint} referral points</p>
            {u.referralCode ? (
              <Copy value={u.referralCode} />
            ) : (
              <Action path="/GenerateReferral" data={{ name: u.name }}>
                Generate referral code
              </Action>
            )}
          </div>
        </section>
      </div>
    </>
  )
}
