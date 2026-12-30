import Reports from './Reports'
import Dashboard from './Dashboard'
import Coupons from './Coupons'
import Products from './Products'
import Categories from './Categories'
import Management from './Management'
import Profile from './Profile'
import Order from './Order'
import Checkout from './Checkout'
import Cart from './Cart'
import Auth from './Auth'
import Detail from './Detail'
import Catalogue from './Catalogue'
import { Home } from './gallery'
import Shell, { Heading } from './Shell'
import Missing from './not-found'
export const dynamic = 'force-dynamic'
function current() {
  return globalThis.frameFuryPages?.getStore()
}
export function generateMetadata() {
  const page = current()
  if (!page) return {}
  const product = page.data.product
  const canonical =
    page.view === 'home'
      ? page.origin + '/'
      : page.view === 'product-details' && product
        ? page.origin + '/productDetails?id=' + product._id
        : undefined
  const name =
    product?.productName ||
    (page.view === 'home' ? 'Framed supercar and hypercar art' : page.view.replaceAll('-', ' '))
  return {
    title: name.charAt(0).toUpperCase() + name.slice(1) + ' | FrameFury',
    description:
      product?.description?.slice(0, 160) ||
      'Explore framed supercar and hypercar photography at FrameFury.',
    alternates: canonical ? { canonical } : undefined,
    robots: { index: ['home', 'product-details'].includes(page.view), follow: !page.admin },
  }
}
function Info({ view }) {
  if (view === 'contact')
    return (
      <section className="split">
        <div>
          <Heading label="Contact">Connect with Us</Heading>
          <p>Explore the collection and meet the people behind FrameFury.</p>
          <a href="/about" className="btn">
            About us
          </a>
        </div>
        <img src="/assets/imgs/banner/login.webp" alt="Framed supercar print" />
      </section>
    )
  if (view === 'about')
    return (
      <>
        <section className="split">
          <div>
            <Heading label="About FrameFury">Built for car enthusiasts.</Heading>
            <p>
              We bring supercar and hypercar photography to your walls. Our team pairs the lines of each
              car with a frame that fits your space.
            </p>
            <a className="btn" href="/contactPage">
              Contact us
            </a>
          </div>
          <img src="/assets/imgs/banner/banner-1.webp" alt="FrameFury collection" />
        </section>
        <h2>Our team</h2>
        <div className="tiles">
          {[
            ['me.jpg', 'Praveen Melethil', 'Founder & Head Photographer'],
            ['lewis.webp', 'Lewis Hamilton', 'Marketing Strategist'],
            ['max.jpg', 'Max Verstappen', 'Interior Design Consultant'],
            ['Ken_Block.jpg', 'Ken Block', 'Customer Experience Manager'],
          ].map(([file, name, title]) => (
            <article key={name}>
              <img
                className="aspect-square object-cover w-full"
                src={'/assets/imgs/blog/' + file}
                alt=""
              />
              <h3>{name}</h3>
              <p>{title}</p>
            </article>
          ))}
        </div>
        <h2>Customer stories</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            [
              'Felwin Shaji',
              'The Bugatti Chiron frame from FrameFury is the centerpiece of my home office. The quality and detail are simply stunning.',
            ],
            [
              'Rohith Krishna',
              "FrameFury's collection has been a game-changer for my clients who love cars. The frames add a touch of luxury to any room.",
            ],
            [
              'Stebin P',
              "The attention to detail in FrameFury's images is incredible. They capture the essence of these hyper cars perfectly.",
            ],
          ].map(([name, quote]) => (
            <blockquote key={name} className="panel">
              <p>“{quote}”</p>
              {name}
            </blockquote>
          ))}
        </div>
      </>
    )
  return <Missing />
}
function Screen({ page }) {
  if (['dashboard'].includes(page.view)) return <Reports page={page} />
  if (['adminDashboard'].includes(page.view)) return <Dashboard page={page} />
  if (['couponPage'].includes(page.view)) return <Coupons page={page} />
  if (['products', 'product-add', 'edit-product'].includes(page.view)) return <Products page={page} />
  if (['category', 'edit-category'].includes(page.view)) return <Categories page={page} />
  if (['customers', 'orderList', 'referal-page'].includes(page.view)) return <Management page={page} />
  if (['profile', 'wallet', 'add-address', 'edit-address'].includes(page.view))
    return <Profile page={page} />
  if (['order-details', 'order-view', 'order-statusEdit'].includes(page.view))
    return <Order page={page} />
  if (['checkout', 'order-success', 'order-failure'].includes(page.view)) return <Checkout page={page} />
  if (['cart', 'wishList'].includes(page.view)) return <Cart page={page} />
  if (
    [
      'login',
      'signup',
      'verify-otp',
      'forget-pass-emailVerify',
      'forgotPass-otpVerify',
      'reset-password',
      'change-password',
      'verify-pass-otp',
      'new-password',
      'admin-login',
    ].includes(page.view)
  )
    return <Auth view={page.view} csrf={page.csrf} message={page.data.message} />
  if (['product-details'].includes(page.view)) return <Detail data={page.data} />
  if (['shopping-page'].includes(page.view)) return <Catalogue page={page} />
  if (['home'].includes(page.view)) return <Home data={page.data} />
  return <Info view={page.view} />
}
export default function Page() {
  const page = current()
  if (!page) return <Missing />
  return (
    <Shell page={page}>
      <Screen page={page} />
    </Shell>
  )
}
