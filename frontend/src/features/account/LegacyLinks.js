'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
export default function LegacyLinks() {
  const router = useRouter()
  useEffect(() => {
    function follow() {
      const target = { '#orders': 'orders', '#address': 'addresses', '#referral': 'referrals' }[
        location.hash.toLowerCase()
      ]
      if (target) router.replace('/userProfile/' + target + (target === 'orders' ? location.search : ''))
    }
    follow()
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [router])
  return null
}
