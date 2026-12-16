import { Link } from 'react-router-dom'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Container from '../../components/common/Container.jsx'
import DeliveryApplication from '../../components/account/DeliveryApplication.jsx'

const DeliveryApplyPage = () => (
  <>
    <AnnouncementBar />
    <Navbar />
    <main id='main' className='min-h-[70vh] pb-20'>
      <div className='border-b border-line bg-white'>
        <Container className='py-8 sm:py-12'>
          <nav
            aria-label='Breadcrumb'
            className='mb-4 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-soft'
          >
            <Link to='/' className='transition-colors hover:text-ink'>Home</Link>
            <span aria-hidden='true'>/</span>
            <span className='text-ink'>Deliver with ORLA</span>
          </nav>
          <h1 className='font-display text-[clamp(32px,4.2vw,52px)] font-semibold leading-none tracking-[-0.045em]'>
            Become a delivery partner
            <span className='text-clay'>.</span>
          </h1>
          <p className='mt-3 max-w-[56ch] text-sm leading-relaxed text-ink-soft sm:text-[15px]'>
            Apply with your contact and vehicle details. An admin reviews every application before panel access is granted.
          </p>
        </Container>
      </div>

      <Container className='mt-8 sm:mt-10'>
        <div className='mx-auto max-w-3xl'>
          <DeliveryApplication />
        </div>
      </Container>
    </main>
    <Footer />
  </>
)

export default DeliveryApplyPage
