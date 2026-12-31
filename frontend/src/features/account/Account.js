import Link from 'next/link'
import { UserRound, Package, MapPin, Wallet, Gift, TicketPercent } from 'lucide-react'
const sections = [
  ['/userProfile', 'User details', UserRound],
  ['/userProfile/orders', 'Orders', Package],
  ['/userProfile/addresses', 'Addresses', MapPin],
  ['/wallet', 'Wallet', Wallet],
  ['/userProfile/coupons', 'My Coupons', TicketPercent],
  ['/userProfile/referrals', 'Referrals', Gift],
]
export default function Account({ page, children }) {
  return (
    <div className="account-layout">
      <aside>
        <p className="kicker mb-3 break-words">{page.customer}</p>
        <nav aria-label="Account sections">
          {sections.map(([href, title, Icon]) => (
            <Link
              prefetch={false}
              key={href}
              href={href}
              aria-current={page.path === href ? 'page' : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              {title}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
