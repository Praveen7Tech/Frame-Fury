import Account from '@/features/account/Account'
import Profile from '@/features/account/Profile'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/userProfile', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Account page={page}>
        <Profile page={page} />
      </Account>
    </Screen>
  )
}
