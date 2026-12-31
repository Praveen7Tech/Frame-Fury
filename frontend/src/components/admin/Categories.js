import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import { Pagination } from '@/components/admin/Management'
import { Action } from '@/components/shared/actions'
import EditForm from '@/components/shared/EditForm'

export function Offer({ item, product = false }) {
  const amount = product ? item.offer : item.categoryOffer
  const id = item._id
  const scope = product ? 'products' : 'category'
  return (
    <details className="min-w-40">
      <summary className="underline">{amount ? amount + '% off · Edit' : 'Add offer'}</summary>
      <EditForm
        method={amount ? 'PUT' : 'POST'}
        path={'/admin/' + (amount ? 'edit' : 'add') + (product ? 'Pro' : '') + 'Offer'}
      >
        <input type="hidden" name={product ? 'productId' : 'categoryId'} value={id} />
        <label>
          Discount %
          <input required type="number" name="amount" min="1" max="100" defaultValue={amount || ''} />
        </label>
      </EditForm>
      {!!amount && (
        <Action
          className="underline mt-3"
          path={'/admin/' + scope + '/' + id + '/offer'}
          method="DELETE"
          confirmText="Remove this offer?"
        >
          Remove offer
        </Action>
      )}
    </details>
  )
}
export default function Categories({ page }) {
  const { cat, category } = page.data
  return (
    <>
      <Heading label="Catalogue">{category ? 'Edit category' : 'Categories'}</Heading>
      <section className="panel mb-6">
        <EditForm
          label={category ? 'Save category' : 'Add category'}
          path={category ? '/admin/editCategory/' + category._id : '/admin/addCategory'}
          go="/admin/category"
        >
          <div className="fields">
            <label>
              Category name
              <input name={category ? 'categoryName' : 'name'} required defaultValue={category?.name} />
            </label>
            <label>
              Description
              <input name="description" required defaultValue={category?.description} />
            </label>
          </div>
        </EditForm>
      </section>
      {cat && (
        <div className="stack">
          {!cat.length && <p>No categories yet.</p>}
          {cat.map((item) => (
            <article className="panel row" key={item._id}>
              <div>
                <strong>{item.name}</strong>
                <p>{item.description}</p>
              </div>
              <Offer item={item} />
              <Link prefetch={false} href={'/admin/editCategory?id=' + item._id}>
                Edit category
              </Link>
              <Action
                path={item.isListed ? '/admin/unlistCategory' : '/admin/listCategory'}
                method="PATCH"
                data={{ id: item._id }}
                confirmText="Change category visibility?"
              >
                {item.isListed ? 'Unlist' : 'List'}
              </Action>
            </article>
          ))}
          <Pagination page={page} />
        </div>
      )}
    </>
  )
}
