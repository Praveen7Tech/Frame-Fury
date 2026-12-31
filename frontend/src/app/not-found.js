import Link from 'next/link'
export default function Missing() {
  return (
    <main className="p-12">
      <h1 className="text-4xl font-black">Page not found</h1>
      <Link prefetch={false} className="text-race" href="/">
        Return to the gallery
      </Link>
    </main>
  )
}
