import { Link } from 'react-router-dom'
import Container from '../components/ui/Container.jsx'
import PageHero from '../components/ui/PageHero.jsx'
import Reveal from '../components/ui/Reveal.jsx'
import AnnouncementBar from '../components/home/AnnouncementBar.jsx'
import Footer from '../components/home/Footer.jsx'
import Navbar from '../components/home/Navbar.jsx'
import heroImage from '../assets/hero/hero-fashion-duo-desktop.png'
import womenImage from '../assets/hero/collection-women.jpg'
import menImage from '../assets/hero/camel-blazer.jpg'

const principles = [
  {
    number: '01',
    title: 'Independent by nature',
    text: 'We bring distinctive fashion labels together, giving each the space to share its point of view.'
  },
  {
    number: '02',
    title: 'Considered, not crowded',
    text: 'A focused edit makes it easier to find pieces with thoughtful design, lasting appeal and a story behind them.'
  },
  {
    number: '03',
    title: 'One easy checkout',
    text: 'Explore different labels in one place and enjoy a straightforward way to shop the pieces you love.'
  }
]

const About = () => (
  <>
    <AnnouncementBar />
    <Navbar />
    <main id='main'>
      <PageHero
        eyebrow='A little more about us'
        crumb='About'
        title={
          <>
            Independent style,{' '}
            <em className='font-editorial text-[1.1em] font-normal italic tracking-[-0.03em] text-clay'>
              brought together.
            </em>
          </>
        }
        intro='ORLA is a considered marketplace for independent fashion labels and the people who want to discover them.'
        image={heroImage}
        imageAlt='Models wearing considered contemporary fashion'
        position='center 38%'
      />

      {/* Point of view: statement + overlapping portrait pair */}
      <section className='home-section overflow-hidden'>
        <Container className='grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-24'>
          <Reveal>
            <p className='mb-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay'>
              <span className='h-px w-9 bg-clay' />
              Our point of view
            </p>
            <h2 className='max-w-[16ch] font-display text-[clamp(36px,5.4vw,72px)] font-semibold leading-[1] tracking-[-0.05em]'>
              Good style starts with knowing{' '}
              <em className='font-editorial text-[1.08em] font-normal italic text-clay'>who made it.</em>
            </h2>
            <p className='mt-8 max-w-[56ch] text-base leading-7 text-ink-soft'>
              We believe getting dressed can feel personal, not overwhelming. ORLA brings together independent labels
              with a clear perspective, so you can discover new names, explore pieces at your own pace and shop across
              labels in one place.
            </p>
            <p className='mt-4 max-w-[56ch] text-base leading-7 text-ink-soft'>
              From the first browse to checkout, our aim is to make the experience feel thoughtful, welcoming and
              refreshingly simple.
            </p>
          </Reveal>

          <Reveal delay={150} className='relative mx-auto w-full max-w-[560px] pb-16 sm:pb-24'>
            <div className='editorial-image aspect-[4/5] w-[78%] overflow-hidden bg-stone'>
              <img loading='lazy' src={womenImage} alt='A woman in a cream coat walking through a stone arcade' className='size-full object-cover' />
            </div>
            <div className='editorial-image absolute bottom-0 right-0 aspect-[4/5] w-[52%] overflow-hidden border-[6px] border-ivory bg-stone shadow-2xl'>
              <img loading='lazy' src={menImage} alt='A man in a camel blazer' className='size-full object-cover object-top' />
            </div>
            <span className='absolute -left-3 top-8 hidden origin-left -rotate-90 text-[10px] font-semibold uppercase tracking-[0.3em] text-ink-soft sm:block'>
              Winter 2026
            </span>
          </Reveal>
        </Container>
      </section>

      {/* Principles */}
      <section className='border-y border-line bg-white py-20 sm:py-28'>
        <Container>
          <Reveal as='header' className='mb-14 max-w-2xl'>
            <p className='mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay'>The ORLA edit</p>
            <h2 className='font-display text-[clamp(32px,4.4vw,56px)] font-semibold leading-[1.02] tracking-[-0.045em]'>
              A better way to find your{' '}
              <em className='font-editorial text-[1.08em] font-normal italic'>next favourite.</em>
            </h2>
          </Reveal>
          <ol className='grid gap-6 md:grid-cols-3'>
            {principles.map((principle, index) => (
              <Reveal as='li' key={principle.number} delay={index * 120}>
                <div className='group h-full border border-line bg-ivory p-7 transition-all duration-500 hover:-translate-y-1 hover:border-clay/50 hover:shadow-[0_24px_40px_-28px_rgba(23,22,20,0.35)] sm:p-9'>
                  <span className='font-editorial text-6xl italic leading-none text-clay/80 transition-colors group-hover:text-clay'>
                    {principle.number}
                  </span>
                  <h3 className='mt-10 font-display text-2xl font-semibold tracking-[-0.03em]'>{principle.title}</h3>
                  <p className='mt-3 max-w-[34ch] text-sm leading-6 text-ink-soft'>{principle.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      {/* Cinematic call to action */}
      <section className='relative isolate overflow-hidden bg-ink py-24 text-ivory sm:py-32'>
        <img
          src='/images/editorial/boutique-interior.jpg'
          alt=''
          loading='lazy'
          className='absolute inset-0 -z-20 size-full object-cover'
        />
        <div className='absolute inset-0 -z-10 bg-ink/70' />
        <Container className='flex flex-col items-start justify-between gap-10 md:flex-row md:items-end'>
          <Reveal>
            <p className='mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay'>Find your next favourite</p>
            <h2 className='max-w-[14ch] font-display text-[clamp(38px,6vw,80px)] font-semibold leading-[0.98] tracking-[-0.05em]'>
              Good things are better{' '}
              <em className='font-editorial text-[1.08em] font-normal italic text-clay'>when discovered.</em>
            </h2>
          </Reveal>
          <Link
            to='/collection'
            className='group inline-flex min-h-14 items-center justify-center bg-ivory px-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-clay hover:text-white'
          >
            Shop all
            <span aria-hidden='true' className='ml-6 transition-transform duration-300 group-hover:translate-x-1.5'>→</span>
          </Link>
        </Container>
      </section>
    </main>
    <Footer />
  </>
)

export default About
