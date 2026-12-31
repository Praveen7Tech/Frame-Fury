'use client'
import { useState } from 'react'
function Ranking({ items, title, field }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {!items.length && <p>No orders in this period.</p>}
      {items.map((x, i) => (
        <div className="py-3" key={x._id || i}>
          <div className="row">
            <strong>{x[field]}</strong>
            <span>{x.totalOrder}</span>
          </div>
          <div className="bg-slate-100 mt-2 rounded">
            <div
              className="h-2 bg-race rounded"
              style={{ width: (100 * x.totalOrder) / (items[0].totalOrder || 1) + '%' }}
            />
          </div>
        </div>
      ))}
    </section>
  )
}
export default function Dashboard({ page }) {
  const [d, set] = useState({ products: page.data.product, categories: page.data.category }),
    [error, fail] = useState('')
  async function change(e) {
    try {
      const r = await fetch('/api/admin/filterData?filterValue=' + e.target.value)
      if (!r.ok) throw Error()
      set(await r.json())
      fail('')
    } catch {
      fail('Could not refresh sales data.')
    }
  }
  return (
    <>
      <div className="row mb-8">
        <h1>Overview</h1>
        <label>
          Period
          <select onChange={change}>
            {['All time', 'daily', 'weekly', 'monthly', 'yearly'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="split !items-start">
        <Ranking title="Products by units" items={d.products} field="productName" />
        <Ranking title="Categories by units" items={d.categories} field="categoryName" />
      </div>
    </>
  )
}
