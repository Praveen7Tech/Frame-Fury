import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import LegacyLinks from './LegacyLinks'
export default function Profile({ page }) {
  const u = page.data.userData
  return (
    <section>
      <LegacyLinks />
      <Heading label="My account">User details</Heading>{' '}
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
        <label>
          Email
          <input type="email" readOnly value={u.email} />
        </label>
        <button className="btn">Save changes</button>
        <Link prefetch={false} href="/changePassword">
          Change password
        </Link>
      </form>
    </section>
  )
}
