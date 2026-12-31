import { Home } from './gallery'
import { pageData, Screen, metadata } from './route-data'
const load = (props) => pageData('/', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Home data={page.data} />
    </Screen>
  )
}
