import { Grid, Categories } from './gallery'
import { Heading } from './Shell'
export function Pages({ page, href }) {
  const { currentPage, totalPages } = page.data
  const n = Number(currentPage),
    last = Math.ceil(totalPages)
  if (!(last > 1)) return null
  return (
    <nav aria-label="Pages" className="row mt-7">
      {n > 1 ? (
        <a className="outlineBtn" href={href(n - 1)}>
          Previous
        </a>
      ) : (
        <span />
      )}
      <span>
        {n} / {last}
      </span>
      {n < last ? (
        <a className="outlineBtn" href={href(n + 1)}>
          Next
        </a>
      ) : (
        <span />
      )}
    </nav>
  )
}
export default function Catalogue({ page }) {
  const d = page.data
  const href = (n) =>
    (d.search ? '/search' : '/' + page.view) +
    '?' +
    new URLSearchParams({ ...page.query, ...(d.search ? { query: d.search } : {}), page: n })
  return (
    <>
      <Heading label="FrameFury collection">The gallery</Heading>
      <div className="row">
        <form className="flex gap-2 w-full max-w-md" method="post" action="/search">
          <input type="hidden" name="_csrf" value={page.csrf} />
          <input
            name="query"
            type="search"
            aria-label="Search prints"
            placeholder="Search by car or print"
            defaultValue={d.search || ''}
            maxLength={100}
          />
          <button className="btn">Search</button>
        </form>
        <a href="/shoppingPage" className="underline">
          Clear filters
        </a>
      </div>
      <Categories items={d.category} selected={d.selectedCategory} />
      <div className="row mb-7">
        {[
          ['Featured', 'featured'],
          ['A to Z', 'aA-zZ'],
          ['Z to A', 'zZ-aA'],
          ['Price ↑', 'lowToHigh'],
          ['Price ↓', 'highToLow'],
        ].map(([name, key], i) => (
          <a
            key={key}
            aria-current={d.selectedOrder === key ? 'page' : undefined}
            href={(i < 3 ? '/filterByName' : '/filterPrice') + '?sort=' + key}
          >
            {name}
          </a>
        ))}
        <details className="relative">
          <summary className="outlineBtn">Price range</summary>
          <div className="popup">
            {[
              [0, 20000],
              [20000, 25000],
              [25000, 30000],
              [30000, 50000],
            ].map(([a, b]) => (
              <a key={a} href={'/filterPrice?gt=' + a + '&lt=' + b}>
                ₹{a} – ₹{b}
              </a>
            ))}
          </div>
        </details>
      </div>
      <Grid {...d} />
      <Pages page={page} href={(n) => href(n).replace('/shopping-page?', page.path + '?')} />
      {d.LEavailability && (
        <a className="panel block mt-8" href={'/productDetails?id=' + d.limitedEdition._id}>
          Limited edition · {d.limitedEdition.productName}
        </a>
      )}
    </>
  )
}
