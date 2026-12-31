import Account from '@/features/account/Account'
import Addresses from '@/features/account/Addresses'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/userProfile/addresses', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Account page={page}>
        <Addresses page={page} />
      </Account>
    </Screen>
  )
}
