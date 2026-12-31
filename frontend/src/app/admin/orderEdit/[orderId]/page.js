import Order from '@/components/shared/Order'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/admin/orderEdit/[orderId]', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Order page={page} />
    </Screen>
  )
}
