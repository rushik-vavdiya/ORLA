import { useSelector } from 'react-redux'
import { FiBell, FiCamera, FiClock, FiList, FiMapPin, FiShield } from 'react-icons/fi'
import { Bike, Clock3, MapPinned, Navigation, Phone, ScanLine, Smartphone } from 'lucide-react'
import PartnerLanding from '../../components/info/PartnerLanding.jsx'
import PartnerApplyGate from '../../components/info/PartnerApplyGate.jsx'
import DeliveryApplication from '../../components/account/DeliveryApplication.jsx'
import Button from '../../components/common/Button.jsx'
import { Accent } from '../../layouts/InfoPage.jsx'
import { siteImages } from '@shared/assets/cloudImages.js'

const quickPoints = [
  { icon: MapPinned, text: 'Jobs from stores in your own city' },
  { icon: Clock3, text: 'Take a job only when you are free' },
  { icon: ScanLine, text: 'Scan the parcel label to start and finish' }
]

const benefits = [
  { icon: FiMapPin, title: 'Work close to home', text: 'You only see jobs from stores in your own city, state and country.' },
  { icon: FiClock, title: 'Be your own boss', text: 'Accept the jobs you like. Nobody sets your shift.' },
  { icon: FiBell, title: 'Jobs arrive live', text: 'New jobs show up on your screen at once, with no refresh.' },
  { icon: FiCamera, title: 'Simple label scanning', text: 'Scan the barcode on the parcel to open the order and update its status.' },
  { icon: FiList, title: 'Your delivery history', text: 'See every job you accepted and finished in one list.' },
  { icon: FiShield, title: 'Reviewed partners', text: 'Our team reviews every application, so sellers and customers can trust you.' }
]

const steps = [
  { title: 'Apply', text: 'Fill in a short form with your contact, city and vehicle details.' },
  { title: 'Get reviewed', text: 'Our team checks your details and readiness to deliver in your city.' },
  { title: 'Approved by ORLA', text: 'Once approved, your delivery panel opens and live jobs become available.' },
  { title: 'Pick a job', text: 'Open your delivery panel and accept a job from your city.' },
  { title: 'Scan and deliver', text: 'Collect the parcel, scan its label and mark it delivered.' }
]

const needs = [
  { icon: Bike, text: 'A bike, scooter, car or van to carry parcels' },
  { icon: Smartphone, text: 'A smartphone with a camera, for scanning labels' },
  { icon: Phone, text: 'A phone number that customers and sellers can reach' },
  { icon: Navigation, text: 'Good knowledge of the city where you deliver' }
]

const faqs = [
  { question: 'Who can apply?', answer: 'Anyone with an ORLA account, a suitable vehicle and a smartphone. Sign in and fill in the application form.' },
  { question: 'How long does approval take?', answer: 'Our team reviews every application. Once approved, your account opens the delivery panel. If it is not approved, you can see the reason and apply again.' },
  { question: 'Which jobs can I see?', answer: 'Open jobs from stores whose city, state and country match yours. The first partner to accept a job gets it.' },
  { question: 'What do I do at pickup?', answer: 'Scan the label on the parcel, then mark it shipped, out for delivery and delivered. The customer and seller see each step straight away.' },
  { question: 'Can I stop delivering?', answer: 'Yes. You only take the jobs you want, so you can pause whenever you like.' }
]

const applyButton = type => <ApplyButton type={type} />

const ApplyButton = ({ type }) => {
  const user = useSelector(state => state.auth.user)

  if (user?.role === 'delivery') {
    return (
      <a href='/delivery' className='inline-flex h-14 w-fit items-center bg-clay px-8 text-[12.5px] font-semibold uppercase tracking-[.1em] text-ivory transition-colors hover:bg-ivory hover:text-ink'>
        Open delivery panel
      </a>
    )
  }

  return <Button link='#apply' label='Apply now' type={type} height='h-14' />
}

const DeliverWithOrla = () => (
  <PartnerLanding
    crumb='Deliver with ORLA'
    eyebrow='Delivery partners'
    title={<>Deliver with <Accent>ORLA.</Accent></>}
    intro='Collect parcels from independent labels in your city and bring them to customers, on your own time.'
    image={siteImages['orla-common-pages-banner']}
    imageAlt='Models in contemporary fashion in a sunlit studio'
    imagePosition='center top'
    faqImage={siteImages['camel-blazer']}
    faqImageAlt='A model in a camel blazer in a bright studio'
    quickPoints={quickPoints}
    benefits={benefits}
    steps={steps}
    needsTitle={<>What you <Accent>will need.</Accent></>}
    needs={needs}
    faqs={faqs}
    apply={applyButton}
    applyTitle={<>Start your <Accent>application.</Accent></>}
    applyIntro='A few short steps. Sign in if needed, then tell us how you deliver — we review every application.'
    applyForm={
      <PartnerApplyGate
        title='Sign in to apply'
        text='Create an account or sign in, then fill in the delivery partner application on this page.'
      >
        <DeliveryApplication />
      </PartnerApplyGate>
    }
    ctaTitle={<>Start delivering <Accent>this week.</Accent></>}
    ctaText='The application takes a few minutes. Sign in, fill in the form and our team does the rest.'
  />
)

export default DeliverWithOrla
