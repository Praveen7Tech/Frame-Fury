import Categories from '../../Categories'
import { pageData, Screen, metadata } from '../../route-data'
const load = (props) => pageData('/admin/editCategory', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Categories page={page} />
    </Screen>
  )
}
