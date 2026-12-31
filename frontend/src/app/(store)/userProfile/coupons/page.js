import Account from '@/features/account/Account'
import MyCoupons from '@/features/account/MyCoupons'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/userProfile/coupons', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Account page={page}>
        <MyCoupons page={page} />
      </Account>
    </Screen>
  )
}
