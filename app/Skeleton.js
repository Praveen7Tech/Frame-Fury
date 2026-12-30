export default function Skeleton({ title, count = 4 }) {
  return (
    <section className="wrap py-10" role="status">
      <span className="sr-only">{title}</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="h-10 w-1/3 bg-slate-200 rounded mb-8" />
        <div className="tiles">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="bg-slate-100 rounded-lg aspect-square" />
          ))}
        </div>
      </div>
    </section>
  )
}
