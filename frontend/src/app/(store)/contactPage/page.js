import { Heading } from '@/components/shared/Shell'
import Image from 'next/image'
import Link from 'next/link'
import { pageData, Screen, metadata } from '@/lib/route-data'
const load = (props) => pageData('/contactPage', props)
export async function generateMetadata(props) {
  return metadata(await load(props))
}
export const dynamic = 'force-dynamic'
export default async function Page(props) {
  const page = await load(props)
  return (
    <Screen page={page}>
      <section className="split">
        <div>
          <Heading label="Contact">Connect with Us</Heading>
          <Link prefetch={false} href="/shoppingPage" className="btn">
            Explore gallery
          </Link>
        </div>
        <Image
          width={640}
          height={640}
          src="/assets/imgs/banner/login.webp"
          alt="Framed supercar print"
        />
      </section>
    </Screen>
  )
}
