import AnnouncementBar from '../components/layout/AnnouncementBar.jsx'
import Footer from '../components/layout/Footer.jsx'
import Navbar from '../components/layout/Navbar.jsx'
import PageHero from '../components/common/PageHero.jsx'

export const Accent = ({ children }) => (
  <em className='font-editorial text-[1.1em] font-normal italic tracking-[-0.03em] text-clay'>{children}</em>
)

export const Eyebrow = ({ children, light = false }) => (
  <p className={`mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] ${light ? 'text-ivory/80' : 'text-clay'}`}>
    <span className='h-px w-9 bg-clay' />
    {children}
  </p>
)

// Shared themed shell for About, FAQ, Contact, help and legal pages.
const InfoPage = ({ eyebrow, title, intro, crumb, children, hero = {} }) => (
  <>
    <AnnouncementBar />
    <Navbar />
    <main id='main'>
      <PageHero eyebrow={eyebrow} title={title} intro={intro} crumb={crumb} {...hero} />
      {children}
    </main>
    <Footer />
  </>
)

export default InfoPage
