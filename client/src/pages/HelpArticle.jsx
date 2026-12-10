import { Link } from 'react-router-dom'
import AnnouncementBar from '../components/home/AnnouncementBar.jsx'
import Footer from '../components/home/Footer.jsx'
import Navbar from '../components/home/Navbar.jsx'
import Container from '../components/ui/Container.jsx'
import PageHero from '../components/ui/PageHero.jsx'
import Reveal from '../components/ui/Reveal.jsx'
import collectionWomen from '../assets/hero/collection-women.jpg'
import camelBlazer from '../assets/hero/camel-blazer.jpg'

const helpPages = {
  shipping: {
    eyebrow: 'Delivery information',
    title: 'Shipping',
    intro:
      'A few useful things to know about getting your ORLA finds delivered.',
    sections: [
      {
        title: 'Check the details at checkout',
        text: 'Review the delivery charge and any available delivery estimate in your order summary before placing your order.'
      },
      {
        title: 'Shopping across labels',
        text: 'ORLA brings independent labels together in one place. Product and delivery details can vary by label, so check the information shown for each item.'
      },
      {
        title: 'Need help with an order?',
        text: 'Keep your order number handy and visit our contact page for the available ways to get in touch.'
      }
    ]
  },
  returns: {
    eyebrow: 'After your order',
    title: 'Returns',
    intro:
      'We want you to feel confident about every piece you choose. Please check the item details before ordering.',
    sections: [
      {
        title: 'Check return eligibility',
        text: 'Return and exchange eligibility can vary by item and label. Review the product information and any terms shown with your order before making a purchase.'
      },
      {
        title: 'If something is not right',
        text: 'For an item that arrives damaged or different from what you ordered, keep the order details and contact us with your order number.'
      },
      {
        title: 'Before sending anything back',
        text: 'Please wait for return instructions before shipping an item. The label-specific process and destination should be confirmed first.'
      }
    ]
  },
  'size-guide': {
    eyebrow: 'Find your fit',
    title: 'Size guide',
    intro:
      'Sizing can differ between independent labels. Use each product page as the best guide for that piece.',
    sections: [
      {
        title: 'Start with the product page',
        text: 'Check the available sizes and any fit notes shown for the item. When garment measurements are provided, compare them with a similar piece you already own.'
      },
      {
        title: 'Taking your measurements',
        text: 'For a closer comparison, measure around your chest, waist and hips with the tape comfortably level. For trousers, measure your waist and inside leg.'
      },
      {
        title: 'Between sizes?',
        text: 'Fit preferences vary. Read the label’s fit notes and garment measurements where available, and choose the option that best matches how you like your clothes to fit.'
      }
    ]
  },
  'care-repair': {
    eyebrow: 'Make it last',
    title: 'Care & repair',
    intro:
      'Thoughtful care can help your favourite pieces stay in rotation for longer.',
    sections: [
      {
        title: 'Follow the garment label',
        text: 'Always follow the care instructions provided with the garment. Materials and finishes need different kinds of care.'
      },
      {
        title: 'Treat pieces gently',
        text: 'When care instructions allow, airing a garment between wears and storing it carefully can help reduce unnecessary washing and wear.'
      },
      {
        title: 'Considering a repair?',
        text: 'Repair options depend on the garment and label. Check the label’s guidance or contact us before arranging a repair.'
      }
    ]
  }
}

// Each help page gets its own photograph and crop so the four feel distinct
const helpVisuals = {
  shipping: { image: '/images/editorial/boutique-interior.jpg', position: 'center 60%', side: '/images/editorial/tailoring-flatlay.jpg', sideAlt: 'A considered outfit laid out, ready to be packed' },
  returns: { image: '/images/editorial/tailoring-flatlay.jpg', position: 'center 35%', side: '/images/editorial/boutique-interior.jpg', sideAlt: 'Folded knitwear on a travertine table' },
  'size-guide': { image: collectionWomen, position: 'center 30%', side: camelBlazer, sideAlt: 'A man wearing a camel blazer' },
  'care-repair': { image: '/images/editorial/boutique-interior.jpg', position: 'left 45%', side: collectionWomen, sideAlt: 'A woman in a cream wool coat' }
}

const helpLinks = [
  { key: 'shipping', to: '/shipping', label: 'Shipping' },
  { key: 'returns', to: '/returns', label: 'Returns' },
  { key: 'size-guide', to: '/size-guide', label: 'Size guide' },
  { key: 'care-repair', to: '/care-repair', label: 'Care & repair' }
]

const HelpArticle = ({ pageKey }) => {
  const page = helpPages[pageKey]
  const visual = helpVisuals[pageKey]

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main'>
        <PageHero
          compact
          eyebrow={page.eyebrow}
          crumb={page.title}
          title={page.title}
          intro={page.intro}
          image={visual.image}
          imageAlt=''
          position={visual.position}
        />

        <nav aria-label='Help topics' className='border-b border-line bg-white'>
          <Container className='flex gap-1 overflow-x-auto'>
            {helpLinks.map(link => (
              <Link
                key={link.key}
                to={link.to}
                aria-current={link.key === pageKey ? 'page' : undefined}
                className={`relative shrink-0 px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors after:absolute after:inset-x-4 after:bottom-0 after:h-px after:origin-left after:bg-clay after:transition-transform after:duration-500 ${
                  link.key === pageKey
                    ? 'text-ink after:scale-x-100'
                    : 'text-ink-soft after:scale-x-0 hover:text-clay hover:after:scale-x-100'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </Container>
        </nav>

        <Container className='grid gap-14 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-24'>
          <div>
            {page.sections.map((section, index) => (
              <Reveal
                as='section'
                key={section.title}
                className='group grid gap-4 border-b border-line py-9 first:border-t first:border-t-ink/80 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-8'
              >
                <span className='font-editorial text-5xl italic leading-none text-clay/70 transition-colors duration-500 group-hover:text-clay'>
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h2 className='font-display text-[clamp(24px,2.6vw,32px)] font-semibold tracking-[-0.035em]'>
                    {section.title}
                  </h2>
                  <p className='mt-4 max-w-[62ch] text-[15px] leading-7 text-ink-soft'>{section.text}</p>
                </div>
              </Reveal>
            ))}

            <Reveal className='mt-12 flex flex-wrap gap-4'>
              <Link
                to='/faq'
                className='group inline-flex min-h-12 items-center gap-5 border border-ink px-7 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors hover:bg-ink hover:text-ivory'
              >
                Read the FAQs
                <span aria-hidden='true' className='transition-transform duration-300 group-hover:translate-x-1.5'>→</span>
              </Link>
              <Link
                to='/contact'
                className='group inline-flex min-h-12 items-center gap-5 bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:bg-clay'
              >
                Contact ORLA
                <span aria-hidden='true' className='transition-transform duration-300 group-hover:translate-x-1.5'>→</span>
              </Link>
            </Reveal>
          </div>

          <Reveal delay={150} as='aside' className='hidden lg:block'>
            <div className='sticky top-28'>
              <div className='editorial-image aspect-[3/4] overflow-hidden bg-stone'>
                <img src={visual.side} alt={visual.sideAlt} loading='lazy' className='size-full object-cover' />
              </div>
              <p className='mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-soft'>
                ORLA · Winter 2026
              </p>
            </div>
          </Reveal>
        </Container>
      </main>
      <Footer />
    </>
  )
}

export default HelpArticle
