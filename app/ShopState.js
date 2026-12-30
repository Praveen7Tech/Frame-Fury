'use client'
import { createContext, useContext, useState, useEffect } from 'react'
import { createStore, useStore } from 'zustand'
import { Heart, ShoppingBag } from 'lucide-react'
import Link from 'next/link'

const ShopContext = createContext(null)
// Create one store per rendered shell so concurrent sessions never share client data.
export function ShopProvider({ cart, wish, children }) {
  const [store] = useState(() =>
    createStore((set) => ({
      cart,
      wish,
      saved: {},
      update: (name, count, id, isSaved) =>
        set((state) =>
          name === 'wish' ? { wish: count, saved: { ...state.saved, [id]: isSaved } } : { cart: count },
        ),
    })),
  )
  useEffect(() => {
    store.setState({ cart, wish })
  }, [store, cart, wish])
  return <ShopContext.Provider value={store}>{children}</ShopContext.Provider>
}
export function useShop(selector) {
  return useStore(useContext(ShopContext), selector)
}
export function ShopBadges() {
  const wish = useShop((state) => state.wish)
  const cart = useShop((state) => state.cart)
  return (
    <>
      <Link prefetch={false} className="badge" href="/Wishlist" aria-label={'Wishlist ' + wish}>
        <Heart />
        <b>{wish || ''}</b>
      </Link>
      <Link prefetch={false} className="badge" href="/cart" aria-label={'Cart ' + cart}>
        <ShoppingBag />
        <b>{cart || ''}</b>
      </Link>
    </>
  )
}
