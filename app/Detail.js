import Zoom from './Zoom'
import { Buy } from './actions'
import { Grid, Price, file } from './gallery'
import { Heading } from './Shell'
export default function Detail({ data: { product: p, wishList, relatedProducts } }) {
  return (
    <>
      <a className="text-metal" href="/shoppingPage">
        ← Gallery
      </a>
      <div className="split my-8">
        <Zoom images={p.productImage.map(file)} title={p.productName} />
        <section>
          <Heading label={p.category.name}>{p.productName}</Heading>
          <div className="text-2xl">
            <Price product={p} />
          </div>
          <p className="whitespace-pre-line">{p.description}</p>
          <p>{p.quantity} in stock</p>
          <Buy id={p._id} wide wished={wishList.includes(p._id)} available={p.quantity > 0} />
          <hr />
          <a href="/cart">View cart →</a>
        </section>
      </div>
      {relatedProducts.length > 0 && (
        <>
          <h2>More in {p.category.name}</h2>
          <Grid products={relatedProducts} wishList={wishList} />
        </>
      )}
    </>
  )
}
