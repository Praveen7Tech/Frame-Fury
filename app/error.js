'use client'
export default function ErrorView({ reset }) {
  return (
    <section className="wrap py-20">
      <h1>Something went wrong</h1>
      <button className="btn mt-6" onClick={reset}>
        Try again
      </button>
    </section>
  )
}
