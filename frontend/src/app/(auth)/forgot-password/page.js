import Auth from '@/features/account/Auth'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/forgot-password', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <Auth view={page.view} csrf={page.csrf} message={page.data.message} />
    </Screen>
  )
}
