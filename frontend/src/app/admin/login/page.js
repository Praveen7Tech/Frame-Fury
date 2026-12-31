import Auth from '../../Auth'
import { current, Screen, generateMetadata } from '../../route-data'
export { generateMetadata }
export const dynamic = 'force-dynamic'
export default function Page() {
  const page = current()
  return (
    <Screen>
      <Auth view={page.view} csrf={page.csrf} message={page.data.message} />
    </Screen>
  )
}
