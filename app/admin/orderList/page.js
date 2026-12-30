import Management from '../../Management'
import { current, Screen, generateMetadata } from '../../route-data'
export { generateMetadata }
export const dynamic = 'force-dynamic'
export default function Page() {
  const page = current()
  return (
    <Screen>
      <Management page={page} />
    </Screen>
  )
}
