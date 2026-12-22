import { Link } from 'react-router-dom'
import { FiArrowRight, FiArrowUpRight } from 'react-icons/fi'
import InfoPage, { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import Reveal from '../../components/common/Reveal.jsx'
import { siteImages } from '@shared/assets/cloudImages.js'

const womenImage = siteImages['collection-women']
const menImage = siteImages['camel-blazer']
const tailoringImage = siteImages['tailoring-flatlay']
const campaignImage = siteImages['auth-editorial-desktop']

const highlights = [
  ['Discover', 'Meet independent labels beyond the familiar high-street names.'],
  ['Curated', 'A focused edit rather than an endless catalogue.'],
  ['One bag', 'Shop several labels and check out once.'],
  ['Considered', 'Thoughtful design and pieces made to be worn often.']
]

const values = [
  ['Independent voices', 'Every label keeps its own name, style and story. We give each one room to be recognised.'],
  ['Thoughtful design', 'We favour pieces with lasting appeal, made to be worn well beyond one season.'],
  ['Clear information', 'Product details, prices and the delivery charge are shown before you place an order.'],
  ['Real support', 'From your first question to your order, our team is here to help.']
]

// Twelve-column grid with no gaps: tall | wide over two | (see classes)
const gallery = [
  { src: womenImage, alt: 'A woman in a cream coat walking through a stone arcade', className: 'lg:col-span-4 lg:row-span-2', position: 'object-center' },
  { src: campaignImage, alt: 'A woman and a man in long wool coats beneath a stone arcade', className: 'lg:col-span-8', position: 'object-[center_20%]' },
  { src: tailoringImage, alt: 'A camel blazer, cream shirt, tie and brown loafers laid flat', className: 'lg:col-span-4', position: 'object-center' },
  { src: menImage, alt: 'A man in a camel blazer', className: 'lg:col-span-4', position: 'object-top' }
]

const joinLinks = [
  ['/collection', 'Shop', 'Shop several labels and check out once.'],
  ['/sell-on-orla', 'Sell on ORLA', 'Every label keeps its own name, style and story.'],
  ['/deliver-with-orla', 'Deliver with ORLA', 'Keep the journey from browsing to ordering simple.'],
  ['/contact', 'Contact', 'From your first question to your order, our team is here to help.']
]

const h2 = 'font-display text-[clamp(34px,5vw,68px)] font-semibold leading-[1] tracking-[-0.05em]'

const About = () => (
  <InfoPage
    eyebrow='Our story'
    crumb='About'
    title={<>The <Accent>ORLA</Accent> story</>}
    intro='A fashion marketplace that brings independent labels together in one considered place.'
  >
    {/* 1. What ORLA is */}
    <section aria-labelledby='about-what-heading' className='bg-white'>
      <Container className='grid gap-12 py-16 sm:py-24 lg:grid-cols-12 lg:gap-8'>
        <Reveal className='lg:col-span-6'>
          <Eyebrow>What ORLA is</Eyebrow>
          <h2 id='about-what-heading' className={`${h2} max-w-[14ch]`}>
            A marketplace for <Accent>independent labels.</Accent>
          </h2>
          <div className='mt-8 max-w-[52ch] space-y-4 text-[15px] leading-7 text-ink-soft'>
            <p>ORLA is a fashion marketplace for independent labels. We bring womenswear and menswear from different makers together, so you can discover new names, explore at your own pace and shop across labels with one bag.</p>
            <p>Each seller runs their own store on ORLA. Our role is to review who joins, present their work clearly and keep the journey from browsing to ordering simple.</p>
          </div>
        </Reveal>
        <ol className='border-t border-ink lg:col-span-5 lg:col-start-8'>
          {highlights.map(([title, text], i) => (
            <Reveal as='li' key={title} delay={i * 70} className='grid grid-cols-[3rem_1fr] gap-4 border-b border-line py-6'>
              <span className='font-mono text-xs text-ink-soft'>{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className='font-display text-2xl font-semibold tracking-[-0.03em]'>{title}</h3>
                <p className='mt-1.5 text-sm leading-6 text-ink-soft'>{text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>

    {/* 2. Belief statement */}
    <section aria-labelledby='about-believe-heading' className='bg-ink text-ivory'>
      <Container className='py-20 sm:py-28'>
        <Reveal>
          <p id='about-believe-heading' className='mb-8 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-light'>
            <span className='h-px w-9 bg-clay-light' />What we believe
          </p>
          <p className='max-w-[22ch] font-display text-[clamp(34px,6.4vw,96px)] font-semibold leading-[1] tracking-[-0.05em] sm:max-w-[26ch]'>
            Clothes feel better when you know the people behind them.
          </p>
          <p className='mt-10 max-w-[56ch] text-lg leading-relaxed text-ivory/70'>
            So we bring independent labels together, give each one room to be seen, and keep the rest beautifully simple.
          </p>
        </Reveal>
      </Container>
    </section>

    {/* 3. Point of view + gallery */}
    <section aria-labelledby='about-pov-heading' className='bg-ivory'>
      <Container className='py-16 sm:py-24'>
        <Reveal className='mb-10 flex flex-wrap items-end justify-between gap-6 border-t border-ink pt-6'>
          <div>
            <Eyebrow>Our point of view</Eyebrow>
            <h2 id='about-pov-heading' className={`${h2} max-w-[16ch]`}>
              Good style starts with knowing <Accent>who made it.</Accent>
            </h2>
          </div>
          <Link to='/collection' className='group inline-flex items-center gap-3 bg-ink px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'>
            Shop all <FiArrowRight aria-hidden='true' className='size-4 transition-transform group-hover:translate-x-1' />
          </Link>
        </Reveal>

        <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12 lg:auto-rows-[300px]'>
          {gallery.map((item, i) => (
            <Reveal key={item.alt} delay={i * 80} className={`${item.className} aspect-[4/5] lg:aspect-auto ${i === 1 ? 'col-span-2 !aspect-[16/9] lg:!aspect-auto' : ''}`}>
              <div className='size-full overflow-hidden bg-stone'>
                <img loading='lazy' src={item.src} alt={item.alt} className={`size-full object-cover transition-transform duration-[1200ms] hover:scale-105 ${item.position}`} />
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>

    {/* 4. Values */}
    <section aria-labelledby='about-values-heading' className='bg-white'>
      <Container className='grid gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:gap-8'>
        <Reveal className='lg:col-span-4'>
          <div className='lg:sticky lg:top-28'>
            <Eyebrow>Our values</Eyebrow>
            <h2 id='about-values-heading' className={h2}>What guides <Accent>every choice.</Accent></h2>
            <p className='mt-6 max-w-[34ch] text-[15px] leading-7 text-ink-soft'>Four simple principles shape how we bring labels and shoppers together.</p>
          </div>
        </Reveal>
        <ul className='border-t border-ink lg:col-span-7 lg:col-start-6'>
          {values.map(([title, text], i) => (
            <Reveal as='li' key={title} delay={i * 70} className='grid gap-3 border-b border-line py-8 sm:grid-cols-[3rem_1fr_1.4fr] sm:gap-6'>
              <span className='font-mono text-xs text-ink-soft'>{String(i + 1).padStart(2, '0')}</span>
              <h3 className='font-display text-2xl font-semibold tracking-[-0.03em]'>{title}</h3>
              <p className='text-sm leading-6 text-ink-soft'>{text}</p>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>

    {/* 6. Join us */}
    <section aria-labelledby='about-join-heading' className='bg-ivory'>
      <Container className='py-16 sm:py-24'>
        <Reveal>
          <Eyebrow>Join us</Eyebrow>
          <h2 id='about-join-heading' className={`${h2} max-w-[16ch]`}>Good things are better <Accent>when discovered.</Accent></h2>
        </Reveal>
        <ul className='mt-12 border-t border-ink'>
          {joinLinks.map(([to, title, text], i) => (
            <Reveal as='li' key={to} delay={i * 60} className='border-b border-line'>
              <Link to={to} className='group grid items-center gap-2 py-7 transition-colors hover:bg-white sm:grid-cols-[1fr_1.2fr_auto] sm:gap-8 sm:px-4'>
                <span className='font-display text-[clamp(26px,3.4vw,44px)] font-semibold tracking-[-0.04em] transition-colors group-hover:text-clay'>{title}</span>
                <span className='text-sm leading-6 text-ink-soft'>{text}</span>
                <FiArrowUpRight aria-hidden='true' className='hidden size-6 text-ink-soft transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-clay sm:block' />
              </Link>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  </InfoPage>
)

export default About
