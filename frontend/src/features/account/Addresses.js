import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import { Action } from '@/components/shared/actions'
export default function Addresses({ page }) {
  const { userAddress } = page.data
  return (
    <section>
      <Heading label="My account">Addresses</Heading>{' '}
      <Link prefetch={false} className="btn" href="/addAddress">
        Add address
      </Link>
      <div className="fields mt-6">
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
    </section>
  )
}
