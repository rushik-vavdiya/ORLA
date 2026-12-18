import { Link } from 'react-router-dom'
import {
  FiArrowRight,
  FiArrowUpRight,
  FiCompass,
  FiEye,
  FiFeather,
  FiHeart,
  FiLayers,
  FiMessageCircle,
  FiShoppingBag,
  FiTag,
  FiTruck,
  FiUsers
} from 'react-icons/fi'
import InfoPage, { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import Reveal from '../../components/common/Reveal.jsx'
import { siteImages } from '@shared/assets/cloudImages.js'

const womenImage = siteImages['collection-women']
const menImage = siteImages['camel-blazer']
const boutiqueInteriorImage = siteImages['boutique-interior']
const tailoringImage = siteImages['tailoring-flatlay']
const campaignImage = siteImages['auth-editorial-desktop']
const collectionImage = siteImages['collection-category-banner']
const couplePortraitImage = siteImages['orla-campaign-tablet']

const highlights = [
  { icon: FiCompass, title: 'Discover', text: 'Meet independent labels beyond the familiar high-street names.' },
  { icon: FiLayers, title: 'Curated', text: 'A focused edit rather than an endless catalogue.' },
  { icon: FiShoppingBag, title: 'One bag', text: 'Shop several labels and check out once.' },
  { icon: FiHeart, title: 'Considered', text: 'A focus on thoughtful design and pieces made to be worn often.' }
]

const values = [
  { icon: FiUsers, title: 'Independent voices', text: 'Every label keeps its own name, style and story. We give each one room to be recognised.' },
  { icon: FiFeather, title: 'Thoughtful design', text: 'We favour pieces with lasting appeal, made to be worn well beyond one season.' },
  { icon: FiEye, title: 'Clear information', text: 'Product details, prices and the delivery charge are shown before you place an order.' },
  { icon: FiMessageCircle, title: 'Real support', text: 'From your first question to your order, our team is here to help.' }
]

const editorial = [
  { src: womenImage, alt: 'A woman in a cream coat walking through a stone arcade', className: 'sm:row-span-2', position: 'object-center' },
  { src: campaignImage, alt: 'A woman and a man in long wool coats beneath a stone arcade', className: 'sm:col-span-2', position: 'object-[center_20%]' },
  { src: menImage, alt: 'A man in a camel blazer', className: 'sm:row-span-2', position: 'object-top' },
  { src: tailoringImage, alt: 'A camel blazer, cream shirt, tie and brown loafers laid flat', className: '', position: 'object-center' },
  { src: collectionImage, alt: 'Coats, knitwear, bags and shoes arranged on a rail and stone plinths', className: 'sm:col-span-2', position: 'object-[72%_center]' }
]

const joinCards = [
  {
    to: '/collection',
    icon: FiShoppingBag,
    title: 'Shop',
    text: 'Shop several labels and check out once.'
  },
  {
    to: '/sell-on-orla',
    icon: FiTag,
    title: 'Sell on ORLA',
    text: 'Every label keeps its own name, style and story.'
  },
  {
    to: '/deliver-with-orla',
    icon: FiTruck,
    title: 'Deliver with ORLA',
    text: 'Keep the journey from browsing to ordering simple.'
  },
  {
    to: '/contact',
    icon: FiMessageCircle,
    title: 'Contact',
    text: 'From your first question to your order, our team is here to help.'
  }
]

const heading = 'font-display text-[clamp(30px,4vw,48px)] font-semibold leading-[1.04] tracking-[-0.045em]'

// Decorative pill-shaped photo that sits inside a line of large text.
const InlinePhoto = ({ src, position }) => (
  <img
    loading='lazy'
    src={src}
    alt=''
    className={`mx-[0.2em] inline-block h-[0.9em] w-[1.9em] rounded-full align-[-0.08em] object-cover ${position}`}
  />
)

const About = () => (
  <InfoPage
    eyebrow='Our story'
    crumb='About'
    title={
      <>
        The <Accent>ORLA</Accent> story
      </>
    }
    intro='A fashion marketplace that brings independent labels together in one considered place.'
  >
    {/* 1. What ORLA is */}
    <section aria-labelledby='about-what-heading' className='border-b border-line bg-white'>
      <Container className='py-14 sm:py-20'>
        <Reveal className='grid items-end gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16'>
          <div>
            <Eyebrow>What ORLA is</Eyebrow>
            <h2 id='about-what-heading' className={`${heading} max-w-[18ch]`}>
              A marketplace for <Accent>independent labels.</Accent>
            </h2>
          </div>
          <div className='space-y-4 text-sm leading-7 text-ink-soft sm:text-[15px]'>
            <p>
              ORLA is a fashion marketplace for independent labels. We bring womenswear and menswear from different makers
              together, so you can discover new names, explore at your own pace and shop across labels with one bag.
            </p>
            <p>
              Each seller runs their own store on ORLA. Our role is to review who joins, present their work clearly and keep
              the journey from browsing to ordering simple.
            </p>
          </div>
        </Reveal>

        <ul className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {highlights.map(({ icon: Icon, title, text }, index) => (
            <Reveal as='li' key={title} delay={index * 80}>
              <div className='group relative h-full rounded-2xl border border-line bg-ivory/40 p-6 transition-colors hover:border-clay/40 sm:p-7'>
                <span
                  aria-hidden='true'
                  className='absolute right-6 top-6 font-editorial text-2xl italic leading-none text-ink/10 sm:right-7 sm:top-7'
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className='grid size-12 place-items-center rounded-full bg-clay/10 text-clay transition-colors group-hover:bg-clay group-hover:text-ivory'>
                  <Icon aria-hidden='true' className='size-5' />
                </span>
                <h3 className='mt-5 font-display text-xl font-semibold tracking-[-0.025em]'>{title}</h3>
                <p className='mt-2 text-sm leading-6 text-ink-soft'>{text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>

    {/* 2. What we believe */}
    <section aria-labelledby='about-believe-heading' className='border-b border-line bg-ivory'>
      <Container className='py-14 sm:py-20'>
        <Reveal className='mx-auto max-w-5xl text-center'>
          <div className='mb-4 flex justify-center'>
            <Eyebrow>What we believe</Eyebrow>
          </div>
          <h2 id='about-believe-heading' className='sr-only'>
            What we believe
          </h2>
          <p className='font-display text-[clamp(28px,4.4vw,58px)] font-semibold leading-[1.35] tracking-[-0.04em]'>
            Clothes feel better
            <InlinePhoto src={couplePortraitImage} position='object-[center_18%]' />
            when you know the people behind them. So we bring independent labels
            <InlinePhoto src={collectionImage} position='object-right' />
            together, give each one room to be <Accent>seen,</Accent> and keep the rest
            <InlinePhoto src={tailoringImage} position='object-center' />
            <Accent>beautifully simple.</Accent>
          </p>
        </Reveal>
      </Container>
    </section>

    {/* 3. Point of view + editorial images */}
    <section aria-labelledby='about-pov-heading' className='border-b border-line bg-white'>
      <Container className='py-14 sm:py-20'>
        <Reveal className='grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-16'>
          <div>
            <Eyebrow>Our point of view</Eyebrow>
            <h2 id='about-pov-heading' className={`${heading} max-w-[16ch]`}>
              Good style starts with knowing <Accent>who made it.</Accent>
            </h2>
          </div>
          <div className='rounded-2xl border border-line bg-ivory/50 p-6 sm:p-7'>
            <p className='font-editorial text-2xl italic leading-snug text-ink sm:text-3xl'>One bag, many makers.</p>
            <Link
              to='/collection'
              className='mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
            >
              Shop all
              <FiArrowRight aria-hidden='true' className='size-4' />
            </Link>
          </div>
        </Reveal>

        <div className='mt-10 grid auto-rows-[200px] grid-cols-1 gap-3 sm:auto-rows-[240px] sm:grid-cols-2 sm:gap-4 lg:auto-rows-[280px] lg:grid-cols-4'>
          {editorial.map((item, index) => (
            <Reveal key={item.alt} delay={index * 80} className={item.className}>
              <div className='editorial-image size-full overflow-hidden rounded-2xl border border-line bg-stone'>
                <img
                  loading='lazy'
                  src={item.src}
                  alt={item.alt}
                  className={`size-full object-cover ${item.position}`}
                />
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>

    {/* 4. Values */}
    <section aria-labelledby='about-values-heading' className='border-b border-line bg-ivory'>
      <Container className='py-14 sm:py-20'>
        <Reveal className='flex flex-wrap items-end justify-between gap-6'>
          <div className='max-w-2xl'>
            <Eyebrow>Our values</Eyebrow>
            <h2 id='about-values-heading' className={heading}>
              What guides <Accent>every choice.</Accent>
            </h2>
          </div>
          <p className='max-w-[38ch] text-sm leading-7 text-ink-soft sm:text-[15px]'>
            Four simple principles shape how we bring labels and shoppers together.
          </p>
        </Reveal>

        <ul className='mt-10 grid gap-4 sm:grid-cols-2'>
          {values.map(({ icon: Icon, title, text }, index) => (
            <Reveal as='li' key={title} delay={index * 80}>
              <div className='group relative h-full rounded-2xl border border-line bg-white p-6 transition-colors hover:border-clay/40 sm:p-7'>
                <span
                  aria-hidden='true'
                  className='absolute right-6 top-6 font-editorial text-2xl italic leading-none text-ink/10 sm:right-7 sm:top-7'
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className='grid size-12 place-items-center rounded-full bg-clay/10 text-clay transition-colors group-hover:bg-clay group-hover:text-ivory'>
                  <Icon aria-hidden='true' className='size-5' />
                </span>
                <h3 className='mt-5 font-display text-xl font-semibold tracking-[-0.025em]'>{title}</h3>
                <p className='mt-2 max-w-[52ch] text-sm leading-6 text-ink-soft'>{text}</p>
              </div>
            </Reveal>
          ))}
        </ul>

        <Reveal className='mt-10 overflow-hidden rounded-2xl border border-line bg-stone'>
          <div className='editorial-image relative aspect-[21/9] min-h-[200px] sm:aspect-[24/9] sm:min-h-[260px]'>
            <img
              loading='lazy'
              src={boutiqueInteriorImage}
              alt='Independent fashion boutique interior with rails of clothing and natural light'
              className='absolute inset-0 size-full object-cover object-center'
            />
          </div>
        </Reveal>
      </Container>
    </section>

    {/* 5. Join us */}
    <section aria-labelledby='about-join-heading' className='bg-white'>
      <Container className='py-14 sm:py-20'>
        <Reveal className='mx-auto max-w-2xl text-center'>
          <div className='mb-4 flex justify-center'>
            <Eyebrow>Join us</Eyebrow>
          </div>
          <h2 id='about-join-heading' className={heading}>
            Good things are better <Accent>when discovered.</Accent>
          </h2>
        </Reveal>

        <ul className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {joinCards.map(({ to, icon: Icon, title, text }, index) => (
            <Reveal as='li' key={to} delay={index * 80}>
              <Link
                to={to}
                className='group flex h-full flex-col rounded-2xl border border-line bg-ivory/40 p-6 transition-colors hover:border-clay/50 hover:bg-clay/[0.04] sm:p-7'
              >
                <span className='grid size-12 place-items-center rounded-full bg-white text-clay shadow-[0_1px_2px_rgba(var(--ink-rgb),0.06)] transition-colors group-hover:bg-clay group-hover:text-ivory'>
                  <Icon aria-hidden='true' className='size-5' />
                </span>
                <span className='mt-5 flex items-start justify-between gap-3'>
                  <span className='font-display text-xl font-semibold tracking-[-0.025em]'>{title}</span>
                  <FiArrowUpRight
                    aria-hidden='true'
                    className='mt-1 size-4 shrink-0 text-ink-soft transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-clay'
                  />
                </span>
                <span className='mt-2 text-sm leading-6 text-ink-soft'>{text}</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  </InfoPage>
)

export default About
