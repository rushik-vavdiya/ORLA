import { useSelector } from 'react-redux'
import { FiBox, FiPrinter, FiShoppingBag, FiShoppingCart, FiStar, FiTag } from 'react-icons/fi'
import PartnerLanding from '../../components/info/PartnerLanding.jsx'
import Button from '../../components/common/Button.jsx'
import { Accent } from '../../layouts/InfoPage.jsx'
import { siteImages } from '@shared/assets/cloudImages.js'

const quickPoints = ['Your own store page and link', 'You set the prices and keep your brand', 'Delivery partners collect your parcels']

const benefits = [
  { icon: FiShoppingBag, title: 'Your own storefront', text: 'A store page with your name, story, products, reviews and followers.' },
  { icon: FiTag, title: 'Your name, your prices', text: 'Every label keeps its identity. You decide what to sell and what to charge.' },
  { icon: FiShoppingCart, title: 'Shoppers already here', text: 'Your pieces sit next to other independent labels, with one shared checkout.' },
  { icon: FiBox, title: 'Colours, sizes and stock', text: 'Add options for every product. Stock is tracked per option, so you never oversell.' },
  { icon: FiPrinter, title: 'Live orders and labels', text: 'New orders appear as they happen. Print a shipping label when a parcel is ready.' },
  { icon: FiStar, title: 'Followers and reviews', text: 'Shoppers can follow and review your store, which builds trust for the next buyer.' }
]

const steps = [
  { title: 'Apply', text: 'Tell us about your label, your store and where you are based.' },
  { title: 'Get reviewed', text: 'Our team reviews every application before a store opens.' },
  { title: 'Add products', text: 'Add products with photos, prices, colours, sizes and stock.' },
  { title: 'Pack and ship', text: 'Confirm orders, print labels and hand parcels to a delivery partner.' }
]

const needs = [
  'A fashion label, brand or boutique with pieces to sell',
  'A store name and a short description of what makes it yours',
  'A store address in the city you ship from',
  'Clear photos and honest details for every product'
]

const faqs = [
  { question: 'Who can sell on ORLA?', answer: 'Independent labels, brands and boutiques. Create an account, then complete the seller application with your store details.' },
  { question: 'How long does the review take?', answer: 'Our team reviews every application. Once approved, your account opens the seller dashboard. If it is not approved, you can see the reason and apply again.' },
  { question: 'Why does my store address matter?', answer: 'Delivery partners are matched by your store’s city, state and country, so it has to be where you really ship from.' },
  { question: 'How do orders reach the customer?', answer: 'You print the label and a delivery partner in your city collects the parcel. You and the customer see every status change live.' },
  { question: 'Can I change products and prices later?', answer: 'Yes. Edit products, prices, photos and stock from your seller dashboard whenever you like.' }
]

// "Apply" for most people, a shortcut to the dashboard for approved sellers
const applyButton = type => <ApplyButton type={type} />

const ApplyButton = ({ type }) => {
  const user = useSelector(state => state.auth.user)

  if (user?.role === 'seller') {
    return (
      <a href='/seller' className='inline-flex h-14 w-fit items-center bg-clay px-8 text-[12.5px] font-semibold uppercase tracking-[.1em] text-ivory transition-colors hover:bg-ivory hover:text-ink'>
        Open seller dashboard
      </a>
    )
  }

  return <Button link='/become-a-seller' label='Apply to sell' type={type} height='h-14' />
}

const SellOnOrla = () => (
  <PartnerLanding
    crumb='Sell on ORLA'
    eyebrow='For independent labels'
    title={<>Sell on <Accent>ORLA.</Accent></>}
    intro='Open your own store, keep your name and prices, and reach shoppers who love independent fashion.'
    image={siteImages['collection-category-banner']}
    imageAlt='Coats, knitwear, bags and shoes arranged on a rail in a bright showroom'
    quickPoints={quickPoints}
    benefits={benefits}
    steps={steps}
    needsTitle={<>What you <Accent>will need.</Accent></>}
    needs={needs}
    faqs={faqs}
    apply={applyButton}
    ctaTitle={<>Open your store <Accent>on ORLA.</Accent></>}
    ctaText='The application has three short steps. Sign in, tell us about your label and our team will review it.'
  />
)

export default SellOnOrla
