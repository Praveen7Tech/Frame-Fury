'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { Heart, ShoppingBag, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'

export async function request(path, data = {}, method = 'POST') {
  const { token } = await (await fetch('/api/csrf', { cache: 'no-store' })).json()
  const multipart = data instanceof FormData
  const response = await fetch(path, {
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
  async function run() {
    if (confirmText && !confirm(confirmText)) return
    setBusy(true)
    try {
      const result = await request(path, data, method)
      if (onDone) onDone(result)
      else if (go) location.assign(go)
      else location.reload()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button type="button" className={className} aria-label={label} disabled={busy} onClick={run}>
        {children}
      </button>
      {error && <span role="alert">{error}</span>}
    </>
  )
}

export function Buy({ id, wished, available = true, wide = false }) {
  const [saved, setSaved] = useState(wished),
    [status, setStatus] = useState('')
  function update(name, value, message) {
    document.querySelectorAll('[data-count="' + name + '"]').forEach((el) => {
      el.textContent = value || ''
    })
    setStatus(message)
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
            setSaved(!saved)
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
      <small role="status">{status}</small>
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
