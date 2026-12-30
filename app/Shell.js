import Link from 'next/link'
import { Heart, ShoppingBag, Wallet, UserRound, Menu, ArrowUpRight } from 'lucide-react'
export function Heading({ label, children }) {
  return (
    <div className="heading">
      <p className="kicker">{label}</p>
      <h1>{children}</h1>
    </div>
  )
}
export function Logo() {
  return (
    <Link prefetch={false} className="wordmark" href="/" aria-label="FrameFury home">
      <i />
      FRAME<span>FURY</span>
    </Link>
  )
}
const nav = [
  ['/', 'Home'],
  ['/shoppingPage', 'Gallery'],
  ['/about', 'About'],
  ['/contactPage', 'Contact'],
]
const management = [
  ['/admin', 'Overview'],
  ['/admin/saleReport', 'Sales'],
  ['/admin/users', 'Customers'],
  ['/admin/category', 'Categories'],
  ['/admin/products', 'Products'],
  ['/admin/addProducts', 'Add product'],
  ['/admin/orderList', 'Orders'],
  ['/admin/coupon', 'Coupons'],
  ['/admin/Referals', 'Referrals'],
]
function Links({ page }) {
  return (page.admin ? management : nav).map(([href, title]) => (
    <Link
      prefetch={false}
      key={href}
      href={href}
      aria-current={(page.path.replace(/\/$/, '') || '/') === href ? 'page' : undefined}
    >
      {title}
    </Link>
  ))
}
function Exit({ page }) {
  return (
    <form action={page.admin ? '/admin/logout' : '/logout'} method="post">
      <input type="hidden" name="_csrf" value={page.csrf} />
      <button>Sign out</button>
    </form>
  )
}
export default function Shell({ page, children }) {
  const { customer, cartCount, wishListCount, admin } = page
  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <header>
        <div className="wrap bar">
          <Logo />
          {!admin && (
            <nav className="hidden lg:flex gap-9">
              <Links page={page} />
            </nav>
          )}
          <div className="flex items-center gap-4 sm:gap-6">
            {admin ? (
              <>
                <span className="kicker">Admin</span>
                {page.view !== 'admin-login' && <Exit page={page} />}
              </>
            ) : (
              <>
                {customer && (
                  <Link prefetch={false} aria-label="Wallet" href="/wallet">
                    <Wallet />
                  </Link>
                )}
                <Link
                  prefetch={false}
                  className="badge"
                  href="/Wishlist"
                  aria-label={'Wishlist ' + wishListCount}
                >
                  <Heart />
                  <b data-count="wish">{wishListCount || ''}</b>
                </Link>
                <Link prefetch={false} className="badge" href="/cart" aria-label={'Cart ' + cartCount}>
                  <ShoppingBag />
                  <b data-count="cart">{cartCount || ''}</b>
                </Link>
                {customer ? (
                  <details className="relative">
                    <summary aria-label="Account">
                      <UserRound />
                    </summary>
                    <div className="popup">
                      <Link prefetch={false} href="/userProfile">
                        {customer}
                      </Link>
                      <Link prefetch={false} href="/userProfile#orders">
                        Orders
                      </Link>
                      <Exit page={page} />
                    </div>
                  </details>
                ) : (
                  <Link prefetch={false} className="signin" href="/login">
                    <UserRound />
                    <span className="hidden sm:inline">Sign in</span>
                    <span className="sr-only sm:hidden">Sign in</span>
                  </Link>
                )}
                <details className="lg:hidden relative">
                  <summary aria-label="Menu">
                    <Menu />
                  </summary>
                  <nav className="popup">
                    <Links page={page} />
                  </nav>
                </details>
              </>
            )}
          </div>
        </div>
      </header>
      {admin && page.view !== 'admin-login' && (
        <nav className="wrap admin-nav">
          <Links page={page} />
        </nav>
      )}
      <main id="content" className={page.view === 'home' ? '' : 'wrap py-10'}>
        {children}
      </main>
      <footer>
        <div className="wrap flex gap-6 flex-wrap items-center justify-between">
          <Logo />
          <nav className="flex gap-5 flex-wrap">
            <Links page={page} />
          </nav>
          {!admin && (
            <Link prefetch={false} className="flex gap-2" href={customer ? '/userProfile' : '/signup'}>
              {customer ? 'My account' : 'Create account'} <ArrowUpRight size={19} />
            </Link>
          )}
        </div>
      </footer>
    </>
  )
}
