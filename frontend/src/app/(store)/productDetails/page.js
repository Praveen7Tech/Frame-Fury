import Detail from '@/components/storefront/Detail'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/productDetails', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Detail data={page.data} />
    </Screen>
  )
}
