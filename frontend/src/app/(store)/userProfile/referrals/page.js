import Account from '@/features/account/Account'
import Referrals from '@/features/account/Referrals'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/userProfile/referrals', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Account page={page}>
        <Referrals page={page} />
      </Account>
    </Screen>
  )
}
