'use client'
import { toast } from 'sonner'
import * as Dialog from '@radix-ui/react-alert-dialog'
import { useRouter } from 'next/navigation'
import { useShop } from './ShopState'
import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { Heart, ShoppingBag, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'

export async function request(path, data = {}, method = 'POST') {
  const { token } = await (await fetch('/api/csrf', { cache: 'no-store' })).json()
  const multipart = data instanceof FormData
  const response = await fetch('/api' + path, {
    method,
    headers: {
      Accept: 'application/json',
      'X-CSRF-Token': token,
      ...(!multipart && { 'Content-Type': 'application/json' }),
    },
    body: multipart ? data : JSON.stringify(data),
  })
  if (response.redirected) {
    location.assign(response.url)
    return new Promise(() => {})
  }
  const result = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : await response.text()
  if (response.status === 401) location.assign('/login')
  if (!response.ok || (result?.success === false && !result.orderId))
    throw Error(
      result.message || result.error || (typeof result === 'string' ? result : 'Please try again'),
    )
  return result
}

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
  ['1737784818029-cropped-img-1737784783635-1.png', 'Frame', 'the rush.'],
  ['1737786901944-cropped-img-1737786879628-1.png', 'Art in', 'motion.'],
  ['1737787310125-cropped-img-1737787299620-2.png', 'Racing', 'icons.'],
]
export function Hero() {
  const [i, set] = useState(0)
  const [img, line, end] = slides[i]
  return (
    <section className="hero" aria-label="Gallery highlights">
      <div key={i} className="car">
        <Image
          fill
          priority={i === 0}
          sizes="(max-width:760px) 100vw, 50vw"
          src={'/assets/imgs/gallery/' + img}
          alt="Framed automotive print in a studio interior"
        />
      </div>
      <div className="wrap relative">
        <p className="kicker flex items-center gap-3">
          <span className="w-9 h-px bg-race" />
          Automotive wall art
        </p>
        <h1>
          {line}
          <br />
          <em>{end}</em>
        </h1>
        <p className="max-w-sm">Supercars and hypercars, framed for your walls.</p>
        <Link prefetch={false} href="/shoppingPage" className="btn">
          Explore gallery <ArrowUpRight size={20} />
        </Link>
      </div>
      <div className="wrap row hero-controls">
        <span className="font-mono tracking-widest text-xs">
          0{i + 1} <span className="text-metal">/ 03</span>
        </span>
        <div className="flex gap-2">
          <button aria-label="Previous slide" className="round" onClick={() => set((i + 2) % 3)}>
            <ChevronLeft />
          </button>
          <button className="round" aria-label="Next slide" onClick={() => set((i + 1) % 3)}>
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  )
}
