import Checkout from '@/features/checkout/Checkout'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/orderSuccess', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Checkout page={page} />
    </Screen>
  )
}
