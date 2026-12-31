import { Heading } from '@/components/shared/Shell'
export default function Address({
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
