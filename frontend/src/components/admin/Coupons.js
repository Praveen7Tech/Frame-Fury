import { Heading } from '@/components/shared/Shell'
import { Pagination } from '@/components/admin/Management'
import { Action } from '@/components/shared/actions'
import EditForm from '@/components/shared/EditForm'
import { money } from '@/components/storefront/gallery'
function Form({ c }) {
  return (
    <EditForm
      path={c ? '/admin/coupon/' + c._id : '/admin/addCoupon'}
      method={c ? 'PATCH' : 'POST'}
      label={c ? 'Save changes' : 'Add coupon'}
      go="/admin/coupon"
    >
      <div className="fields">
        {!c && (
          <>
            <label>
              Code
              <input name="code" minLength={4} required />
            </label>
            <label>
              Status
              <select name="status">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </>
        )}
        <label>
          Discount in rupees
          <input
            name={c ? 'amount' : 'offerPrice'}
            required
            type="number"
            min="1"
            defaultValue={c?.offerPrice}
          />
        </label>
        <label>
          Minimum purchase
          <input name="minPurchase" required type="number" min="1" defaultValue={c?.minimumPrice} />
        </label>
        <label>
          Expiry
          <input
            type="date"
            name={c ? 'expiryDate' : 'expiry'}
            required
            defaultValue={c?.expireOn.slice(0, 10)}
          />
        </label>
        <label>
          Usage limit
          <input type="number" name="UsageLimit" min="1" max="5" required defaultValue={c?.UsageLimit} />
        </label>
      </div>
    </EditForm>
  )
}
export default function Coupons({ page }) {
  return (
    <>
      <Heading label="Promotions">Coupons</Heading>
      <section className="stack">
        <div className="panel">
          <Form />
        </div>
        {!page.data.coupon.length && <p>No coupons yet.</p>}
        {page.data.coupon.map((c) => (
          <article className="panel" key={c._id}>
            <div className="row">
              <strong>
                {c.name} · {c.isList ? 'Active' : 'Inactive'}
              </strong>
              <span>
                {money(c.offerPrice)} off {money(c.minimumPrice)}+ · {c.UsageLimit} remaining · Expires{' '}
                {c.expireOn.slice(0, 10)}
              </span>
              <Action path={'/admin/coupon/' + c._id} method="DELETE" confirmText="Delete this coupon?">
                Delete
              </Action>
            </div>
            <details>
              <summary className="underline">Edit coupon</summary>
              <Form c={c} />
            </details>
          </article>
        ))}
      </section>
      <Pagination page={page} />
    </>
  )
}
