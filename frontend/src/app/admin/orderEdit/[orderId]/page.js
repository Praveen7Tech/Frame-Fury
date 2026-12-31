import Order from '../../../Order'
import { current, Screen, generateMetadata } from '../../../route-data'
export { generateMetadata }
export const dynamic = 'force-dynamic'
export default function Page() {
  const page = current()
  return (
    <Screen>
      <Order page={page} />
    </Screen>
  )
}
