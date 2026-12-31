import Link from 'next/link'
import { Action } from '@/components/shared/actions'
import { file, money } from '@/components/storefront/gallery'
import { Heading } from '@/components/shared/Shell'
export default function Cart({ page }) {
  const { cart, wishlist, total } = page.data
  const wish = page.view === 'wishList'
  const items = wish ? wishlist?.products || [] : cart
  return (
    <>
      <Heading label={items.length + ' prints'}>{wish ? 'Wishlist' : 'Your cart'}</Heading>
      <section className="stack">
        {items.map(({ productId: p, quantity, price, totalPrice }) => {
          const id = p._id,
            url = '/productDetails?id=' + id
          return (
            <article key={id} className="row panel">
              <div className="flex gap-4 items-center">
                <Link prefetch={false} href={url}>
                  <img src={file(p.productImage[0])} className="w-24" alt={p.productName} />
                </Link>
                <div>
                  <h3>
                    <Link prefetch={false} href={url}>
                      {p.productName}
                    </Link>
                  </h3>
                  <span>
                    {money(price)} {wish && p.stockStatus}
                  </span>
                </div>
              </div>
              {wish ? (
                p.quantity > 0 && (
                  <Action path="/addToCart" data={{ productId: id }} className="btn">
                    Add to cart
                  </Action>
                )
              ) : (
                <>
                  <div className="flex items-center gap-4">
                    {[-1, 0, 1].map((n) =>
                      n === 0 ? (
                        <span key={0}>{quantity}</span>
                      ) : quantity + n >= 1 && quantity + n <= 5 ? (
                        <Action
                          key={n}
                          label={n > 0 ? 'Increase quantity' : 'Decrease quantity'}
                          className="round"
                          path="/updateCartQuantity"
                          data={{ productId: id, quantity: quantity + n }}
                        >
                          {n > 0 ? '+' : '−'}
                        </Action>
                      ) : null,
                    )}
                  </div>
                  <strong>{money(totalPrice)}</strong>
                </>
              )}
              <Action
                path={(wish ? '/removeFromWishList' : '/removeFromCart') + '?productId=' + id}
                method="DELETE"
                confirmText="Remove this print?"
                className="text-metal underline"
              >
                Remove
              </Action>
            </article>
          )
        })}
        {!items.length && <p>{wish ? 'Save a print to see it here.' : 'Your cart is empty.'}</p>}
        <div className="row">
          <Link prefetch={false} className="underline" href="/shoppingPage">
            Continue shopping
          </Link>
          {!wish && items.length > 0 && (
            <div className="flex gap-5 items-center">
              <strong>Total {money(total)}</strong>
              <Link prefetch={false} className="btn" href="/checkOut">
                Checkout
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
