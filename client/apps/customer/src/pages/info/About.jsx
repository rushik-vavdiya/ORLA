import { Link } from 'react-router-dom'
import { FiCompass, FiLayers, FiShoppingBag, FiHeart, FiUsers, FiFeather, FiEye, FiMessageCircle } from 'react-icons/fi'
import InfoPage, { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import Reveal from '../../components/common/Reveal.jsx'
import womenImage from '@shared/assets/images/collection-women.webp'
import menImage from '@shared/assets/images/camel-blazer.webp'
import boutiqueInteriorImage from '@shared/assets/images/boutique-interior.webp'
import tailoringImage from '@shared/assets/images/tailoring-flatlay.webp'
import campaignImage from '@shared/assets/images/auth-editorial-desktop.webp'
import collectionImage from '@shared/assets/images/collection-category-banner.webp'
import couplePortraitImage from '@shared/assets/images/orla-campaign-tablet.webp'

// Mosaic cells: four columns on desktop, two on mobile. Order matters for placement.
const collage = [
  { src: womenImage, alt: 'A woman in a cream coat walking through a stone arcade', cell: 'row-span-2', shape: 'rounded-t-full', position: 'object-center' },
  { src: campaignImage, alt: 'A woman and a man in long wool coats beneath a stone arcade', cell: 'col-span-2', shape: '', position: 'object-[center_20%]' },
  { src: menImage, alt: 'A man in a camel blazer', cell: 'row-span-2', shape: 'rounded-t-full', position: 'object-top' },
  { src: tailoringImage, alt: 'A camel blazer, cream shirt, tie and brown loafers laid flat', cell: '', shape: 'rounded-bl-[48px] sm:rounded-bl-[96px]', position: 'object-center' }
]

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

// Decorative pill-shaped photo that sits inside a line of large text.
const InlinePhoto = ({ src, position }) => (
  <img loading='lazy' src={src} alt='' className={`mx-[0.2em] inline-block h-[0.9em] w-[1.9em] rounded-full align-[-0.08em] object-cover ${position}`} />
)

const About = () => (
  <InfoPage
    eyebrow='Our story'
    crumb='About'
    title={<>The <Accent>ORLA</Accent> story</>}
    intro='A fashion marketplace that brings independent labels together in one considered place.'
  >
    {/* 1. Statement with inline photos */}
    <section className='home-section border-b border-line bg-white'>
      <Container>
        <Reveal className='mx-auto max-w-5xl text-center'>
          <div className='mb-4 flex justify-center'>
            <Eyebrow>What we believe</Eyebrow>
          </div>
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

    {/* 2. Point of view */}
    <section className='home-section overflow-hidden'>
      <Container>
        <Reveal className='grid gap-7 lg:grid-cols-2 lg:items-end lg:gap-24'>
          <div>
            <Eyebrow>Our point of view</Eyebrow>
            <h2 className='max-w-[16ch] font-display text-[clamp(34px,5vw,64px)] font-semibold leading-[1] tracking-[-0.05em]'>
              Good style starts with knowing <Accent>who made it.</Accent>
            </h2>
          </div>
          <div className='space-y-4 text-base leading-7 text-ink-soft'>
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

        <div className='mt-12 grid grid-flow-dense auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[260px] sm:gap-4 lg:mt-16 lg:auto-rows-[310px] lg:grid-cols-4'>
          {collage.map((item, index) => (
            <Reveal key={item.alt} delay={index * 100} className={item.cell}>
              <div className={`editorial-image size-full overflow-hidden bg-stone ${item.shape}`}>
                <img loading='lazy' src={item.src} alt={item.alt} className={`size-full object-cover ${item.position}`} />
              </div>
            </Reveal>
          ))}
          <Reveal delay={400}>
            <div className='flex size-full flex-col justify-end rounded-br-[48px] bg-clay p-5 text-white sm:rounded-br-[96px] sm:p-8'>
              <p className='font-editorial text-3xl italic leading-none sm:text-5xl'>One bag, many makers.</p>
              <Link to='/collection' className='mt-4 self-start border-b border-white pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] sm:mt-6'>
                Shop all →
              </Link>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>

    {/* 3. Highlights band */}
    <section className='bg-ink py-14 text-ivory sm:py-20'>
      <Container>
        <ul className='grid gap-px overflow-hidden bg-ivory/15 sm:grid-cols-2 lg:grid-cols-4'>
          {highlights.map(item => (
            <li key={item.title} className='bg-ink p-7 sm:p-9'>
              <item.icon aria-hidden='true' className='size-6 text-clay' />
              <h3 className='mt-6 font-display text-2xl font-semibold tracking-[-0.03em]'>{item.title}</h3>
              <p className='mt-2 text-sm leading-6 text-ivory/70'>{item.text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>

    {/* 4. Our values */}
    <section className='home-section'>
      <Container className='grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24'>
        <Reveal as='header' className='flex flex-col'>
          <Eyebrow>Our values</Eyebrow>
          <h2 className='max-w-[12ch] font-display text-[clamp(34px,5vw,64px)] font-semibold leading-[1] tracking-[-0.05em]'>
            What guides <Accent>every choice.</Accent>
          </h2>
          <p className='mt-7 max-w-[42ch] text-base leading-7 text-ink-soft'>
            Four simple principles shape how we bring labels and shoppers together.
          </p>
          {/* Grows to meet the bottom of the list, so the column never looks empty */}
          <div className='editorial-image relative mt-10 min-h-[280px] flex-1 overflow-hidden rounded-tr-[96px] bg-stone'>
            <img loading='lazy' src={collectionImage} alt='Coats, knitwear, bags and shoes arranged on a rail and stone plinths' className='absolute inset-0 size-full object-cover object-[72%_center]' />
          </div>
        </Reveal>
        <ul className='border-b border-line'>
          {values.map((value, index) => (
            <Reveal as='li' key={value.title} delay={index * 100} className='flex gap-5 border-t border-line py-8 sm:gap-8 sm:py-10'>
              <span className='flex size-12 shrink-0 items-center justify-center rounded-full border border-clay/40 text-clay'>
                <value.icon aria-hidden='true' className='size-5' />
              </span>
              <div>
                <h3 className='font-display text-2xl font-semibold tracking-[-0.03em]'>{value.title}</h3>
                <p className='mt-2 max-w-[52ch] text-sm leading-6 text-ink-soft'>{value.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>

    {/* 5. Call to action */}
    <section className='relative isolate overflow-hidden bg-ink py-20 text-ivory sm:py-28'>
      <img src={boutiqueInteriorImage} alt='' loading='lazy' className='absolute inset-0 -z-20 size-full object-cover' />
      <div className='absolute inset-0 -z-10 bg-ink/70' />
      <Container className='flex flex-col items-start justify-between gap-10 md:flex-row md:items-end'>
        <Reveal>
          <Eyebrow light>Join us</Eyebrow>
          <h2 className='max-w-[14ch] font-display text-[clamp(36px,5.6vw,72px)] font-semibold leading-[0.98] tracking-[-0.05em]'>
            Good things are better <Accent>when discovered.</Accent>
          </h2>
        </Reveal>
        <div className='flex flex-wrap gap-3'>
          <Link to='/collection' className='inline-flex min-h-14 items-center bg-ivory px-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-clay hover:text-white'>
            Shop all →
          </Link>
          <Link to='/become-a-seller' className='inline-flex min-h-14 items-center border border-ivory px-8 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors hover:bg-ivory hover:text-ink'>
            Sell on ORLA
          </Link>
        </div>
      </Container>
    </section>
  </InfoPage>
)

export default About
