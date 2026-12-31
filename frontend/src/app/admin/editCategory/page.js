import Categories from '../../Categories'
import { current, Screen, generateMetadata } from '../../route-data'
export { generateMetadata }
export const dynamic = 'force-dynamic'
export default function Page() {
  const page = current()
  return (
    <Screen>
      <Categories page={page} />
    </Screen>
  )
}
