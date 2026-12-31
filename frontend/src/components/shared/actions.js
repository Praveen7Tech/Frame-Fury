'use client'
import { toast } from 'sonner'
import * as Dialog from '@radix-ui/react-alert-dialog'
import { useRouter } from 'next/navigation'
import { useShop } from '@/stores/ShopState'
import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { Heart, ShoppingBag, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'

import { request } from '@/lib/request'
export { request }
export function Action({
  path,
  data,
  method,
  children,
  confirmText,
  go,
  className = 'outlineBtn',
  label,
  onDone,
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const router = useRouter()
  async function run() {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const result = await request(path, data, method)
      if (onDone) onDone(result)
      else {
        toast.success(result?.message || (method === 'DELETE' ? 'Removed' : 'Changes saved'))
        if (go) router.push(go)
        else router.refresh()
      }
    } catch (e) {
      setError(e.message)
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }
  const trigger = (
    <button
      type="button"
      className={className}
      aria-label={label}
      disabled={busy}
      onClick={confirmText ? undefined : run}
      aria-busy={busy}
    >
      {children}
    </button>
  )
  return (
    <>
      {confirmText ? (
        <Dialog.Root>
          <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="dialog-backdrop" />
            <Dialog.Content className="dialog-box">
              <Dialog.Title>{confirmText}</Dialog.Title>
              <Dialog.Description>
                {method === 'DELETE'
                  ? 'This will remove the selected item. Cancel to keep it.'
                  : 'Choose Continue to apply this change or Cancel to leave things as they are.'}
              </Dialog.Description>
              <div className="flex gap-3 justify-end">
                <Dialog.Cancel className="outlineBtn">Cancel</Dialog.Cancel>
                <Dialog.Action className={method === 'DELETE' ? 'btn danger' : 'btn'} onClick={run}>
                  {method === 'DELETE' ? 'Remove item' : 'Continue'}
                </Dialog.Action>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : (
        trigger
      )}
      {error && <span role="alert">{error}</span>}
    </>
  )
}

export function Buy({ id, wished, available = true, wide = false }) {
  const saved = useShop((state) => state.saved[id] ?? wished)
  const updateCount = useShop((state) => state.update)
  function update(name, value, message) {
    updateCount(name, value, id, !saved)
    toast.success(message)
  }
  return (
    <div className="purchase">
      <div className="flex gap-2 flex-wrap">
        <Action
          label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          path={saved ? '/removeFromWishList?productId=' + id : '/addToWishlist'}
          data={{ productId: id }}
          method={saved ? 'DELETE' : 'POST'}
          className={'round ' + (saved ? 'text-race' : '')}
          onDone={(r) => {
            update('wish', r.wishListCount, saved ? 'Removed' : 'Saved')
          }}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
        </Action>
        {available ? (
          <Action
            label="Add to cart"
            className={wide ? 'btn' : 'round'}
            path="/addToCart"
            data={{ productId: id }}
            onDone={(r) => update('cart', r.cartCount, 'Added to cart')}
          >
            <ShoppingBag size={18} />
            {wide && 'Add to cart'}
          </Action>
        ) : (
          <span>Out of stock</span>
        )}
      </div>
    </div>
  )
}
const slides = [
  ['banner-1.webp', 'Rev up the walls. Yellow supercar with matching framed print.'],
  ['banner-2.webp', 'The art of motion. White sports car with framed artwork.'],
  ['banner-3.webp', 'From concept to masterpiece. A framed concept car illustration.'],
]
export function Hero() {
  const [i, set] = useState(0)
  const [img, alt] = slides[i]
  const step = (delta) => set((current) => (current + delta + slides.length) % slides.length)
  return (
    <section className="hero" aria-label="Gallery highlights" aria-roledescription="carousel">
      <div key={i} className="car">
        <Image
          width={1920}
          height={719}
          priority={i === 0}
          unoptimized
          src={'/assets/imgs/banner/' + img}
          alt={alt}
        />
      </div>
      <div className="wrap hero-controls">
        <h1 className="hidden md:block">Automotive wall art</h1>
        <div className="flex gap-2 items-center">
          <button aria-label="Previous slide" className="round" onClick={() => step(-1)}>
            <ChevronLeft />
          </button>
          <span aria-live="polite" aria-atomic="true" className="font-mono text-xs">
            {i + 1} / {slides.length}
          </span>
          <button className="round" aria-label="Next slide" onClick={() => step(1)}>
            <ChevronRight />
          </button>
        </div>
        <Link prefetch={false} href="/shoppingPage" className="btn">
          Explore gallery <ArrowUpRight size={18} />
        </Link>
      </div>
    </section>
  )
}
