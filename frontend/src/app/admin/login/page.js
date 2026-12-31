import Auth from '../../Auth'
import { pageData, Screen, metadata } from '../../route-data'
const load = (props) => pageData('/admin/login', props)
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
