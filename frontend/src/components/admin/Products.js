import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import { Pagination, Search } from '@/components/admin/Management'
import { Offer } from '@/components/admin/Categories'
import { Action } from '@/components/shared/actions'
import { file, money } from '@/components/storefront/gallery'
import EditForm from '@/components/shared/EditForm'
import Upload from '@/components/admin/Upload'

export default function Products({ page }) {
  const { cat, product: p, data: items } = page.data
  if (items)
    return (
      <>
        <div className="row">
          <Heading label="Catalogue">Products</Heading>
          <Link prefetch={false} href="/admin/addProducts" className="btn">
            Add product
          </Link>
        </div>
        <Search page={page} label="Search products" />
        <div className="stack">
          {!items.length && <p>No products found.</p>}
          {items.map((x) => (
            <article className="row panel" key={x._id}>
              {x.productImage[0] && (
                <img className="w-24" alt={x.productName} src={file(x.productImage[0])} />
              )}
              <div>
                <strong>{x.productName}</strong>
                <p>
                  {x.category?.name} · {money(x.salePrice)} · {x.quantity} in stock
                </p>
              </div>
              <Offer item={x} product />
              <Link prefetch={false} href={'/admin/editProduct?id=' + x._id}>
                Edit product
              </Link>
              <Action
                path={x.isBlocked ? '/admin/unblockProduct' : '/admin/blockProduct'}
                method="PATCH"
                data={{ id: x._id }}
                confirmText="Change product visibility?"
              >
                {x.isBlocked ? 'Unblock' : 'Block'}
              </Action>
            </article>
          ))}
        </div>
        <Pagination page={page} />
      </>
    )
  return (
    <>
      <Heading label="Catalogue">{p ? 'Edit product' : 'Add product'}</Heading>
      {p && (
        <div className="flex flex-wrap gap-4 mb-6">
          {p.productImage.map((name) => (
            <div key={name}>
              <img className="w-32 mb-2" src={file(name)} alt={p.productName} />
              <Action
                path="/admin/deleteImage"
                data={{ imageNameToServer: name, productIdToServer: p._id }}
                method="DELETE"
                confirmText="Delete this image?"
              >
                Delete image
              </Action>
            </div>
          ))}
        </div>
      )}
      <div className="panel">
        <EditForm
          path={p ? '/admin/editProduct/' + p._id : '/admin/addProducts'}
          upload
          label="Save product"
          go={p ? '/admin/products' : '/admin/addProducts'}
        >
          <div className="fields">
            <label>
              Product name
              <input name="productName" required defaultValue={p?.productName} />
            </label>
            <label>
              Category
              <select required name="category" defaultValue={p?.category?._id || ''}>
                <option value="">Choose a category</option>
                {cat.map((c) => (
                  <option key={c._id} value={p ? c._id : c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            {Object.entries({
              regularPrice: 'Regular price',
              salePrice: 'Sale price',
              quantity: 'Stock',
            }).map(([key, name]) => (
              <label key={key}>
                {name}
                <input
                  name={key}
                  required
                  type="number"
                  min="0"
                  step={key === 'quantity' ? 1 : 0.01}
                  defaultValue={p?.[key]}
                />
              </label>
            ))}
          </div>
          <label>
            Description
            <textarea required name="description" defaultValue={p?.description} />
          </label>
          <Upload required={!p?.productImage.length} />
        </EditForm>
      </div>
    </>
  )
}
