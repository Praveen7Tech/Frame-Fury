import Link from 'next/link'
import { Heading } from '@/components/shared/Shell'
import Missing from '@/app/not-found'
export default function Info({ view }) {
  if (view === 'contact')
    return (
      <section className="split">
        <div>
          <Heading label="Contact">Connect with Us</Heading>
          <p>Explore the collection and meet the people behind FrameFury.</p>
          <Link prefetch={false} href="/about" className="btn">
            About us
          </Link>
        </div>
        <img src="/assets/imgs/banner/login.webp" alt="Framed supercar print" />
      </section>
    )
  if (view === 'about')
    return (
      <>
        <section className="split">
          <div>
            <Heading label="About FrameFury">Built for car enthusiasts.</Heading>
            <p>
              We bring supercar and hypercar photography to your walls. Our team pairs the lines of each
              car with a frame that fits your space.
            </p>
            <Link prefetch={false} className="btn" href="/contactPage">
              Contact us
            </Link>
          </div>
          <img src="/assets/imgs/banner/banner-1.webp" alt="FrameFury collection" />
        </section>
        <h2>Our team</h2>
        <div className="tiles">
          {[
            ['me.jpg', 'Praveen Melethil', 'Founder & Head Photographer'],
            ['lewis.webp', 'Lewis Hamilton', 'Marketing Strategist'],
            ['max.jpg', 'Max Verstappen', 'Interior Design Consultant'],
            ['Ken_Block.jpg', 'Ken Block', 'Customer Experience Manager'],
          ].map(([file, name, title]) => (
            <article key={name}>
              <img
                className="aspect-square object-cover w-full"
                src={'/assets/imgs/blog/' + file}
                alt=""
              />
              <h3>{name}</h3>
              <p>{title}</p>
            </article>
          ))}
        </div>
        <h2>Customer stories</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            [
              'Felwin Shaji',
              'The Bugatti Chiron frame from FrameFury is the centerpiece of my home office. The quality and detail are simply stunning.',
            ],
            [
              'Rohith Krishna',
              "FrameFury's collection has been a game-changer for my clients who love cars. The frames add a touch of luxury to any room.",
            ],
            [
              'Stebin P',
              "The attention to detail in FrameFury's images is incredible. They capture the essence of these hyper cars perfectly.",
            ],
          ].map(([name, quote]) => (
            <blockquote key={name} className="panel">
              <p>“{quote}”</p>
              {name}
            </blockquote>
          ))}
        </div>
      </>
    )
  return <Missing />
}
