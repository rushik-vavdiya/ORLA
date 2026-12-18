import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Input from '../common/Input.jsx'
import { createNewsletterSignup } from '@shared/api/newsletter.api.js'
import { useSiteBranding } from '@shared/providers/SiteBrandingContext.js'
import { onEnterViewport } from '../../utils/viewport.js'

const shopLinks = [
  { label: 'Women', to: '/collection/women' },
  { label: 'Men', to: '/collection/men' },
  { label: 'Brands', to: '/#brands' },
  { label: 'New arrivals', to: '/#new' },
  { label: 'Winter edit', to: '/#offers' }
]

const helpLinks = [
  { label: 'FAQs', to: '/faq' },
  { label: 'Shipping', to: '/shipping' },
  { label: 'Returns', to: '/returns' },
  { label: 'Size guide', to: '/size-guide' },
  { label: 'Contact', to: '/contact' }
]

const companyLinks = [
  { label: 'Sell on ORLA', to: '/sell-on-orla' },
  { label: 'Deliver with ORLA', to: '/deliver-with-orla' },
  { label: 'Seller guidelines', to: '/faq' },
  { label: 'About ORLA', to: '/about' },
  { label: 'Contact', to: '/contact' }
]

const SOCIAL_PLATFORMS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'x', label: 'X' },
  { key: 'tiktok', label: 'TikTok' }
]

const ArrowUpRight = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg
    viewBox='0 0 24 24'
    aria-hidden='true'
    className={className}
    fill='none'
    stroke='currentColor'
    strokeWidth='1.6'
  >
    <path d='M7 17 17 7M8 7h9v9' />
  </svg>
)

const Footer = () => {
  const { footer = {} } = useSiteBranding()
  const wordmarkRef = useRef(null)
  const [wordmarkVisible, setWordmarkVisible] = useState(false)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterMessage, setNewsletterMessage] = useState('')
  const [newsletterMessageType, setNewsletterMessageType] = useState('')
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false)
  const socialLinks = SOCIAL_PLATFORMS.map(platform => ({
    ...platform,
    href: footer.socials?.[platform.key] || ''
  })).filter(link => link.href)
  const phoneHref = footer.contactPhone?.replace(/[^\d+]/g, '') || ''

  useEffect(() => {
    const wordmark = wordmarkRef.current
    if (!wordmark) {
      setWordmarkVisible(true)
      return
    }

    return onEnterViewport(wordmark, () => setWordmarkVisible(true))
  }, [])

  const handleNewsletterSubmit = async event => {
    event.preventDefault()
    const email = newsletterEmail.trim()

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNewsletterMessage('Please enter a valid email address.')
      setNewsletterMessageType('error')
      return
    }

    setNewsletterSubmitting(true)
    setNewsletterMessage('')
    setNewsletterMessageType('')

    try {
      await createNewsletterSignup(email)
      setNewsletterEmail('')
      setNewsletterMessage('Thank you for subscribing.')
      setNewsletterMessageType('success')
    } catch (requestError) {
      setNewsletterMessage(
        requestError.response?.data?.message ||
          requestError.message ||
          'Unable to subscribe right now. Please try again.'
      )
      setNewsletterMessageType('error')
    } finally {
      setNewsletterSubmitting(false)
    }
  }

  const footerLinkClass =
    "group relative inline-flex items-center gap-2 py-[5px] text-base text-ivory transition-[color,transform] duration-300 hover:translate-x-1 hover:text-white after:absolute after:bottom-[3px] after:left-0 after:right-full after:h-px after:bg-clay after:content-[''] after:transition-[right] after:duration-[400ms] after:ease-orla hover:after:right-0"

  return (
    <footer id='footer' className='relative overflow-hidden bg-ink text-ivory'>
      <div className='mx-auto w-full max-w-[1700px] px-[clamp(20px,4vw,56px)] pt-[clamp(48px,6vh,88px)] pb-[clamp(20px,3vh,32px)]'>
        <div className='grid grid-cols-[1.25fr_1fr] items-end gap-[clamp(32px,6vw,120px)] border-b border-white/20 pb-[clamp(32px,5vh,64px)] max-[860px]:grid-cols-1 max-[860px]:items-start'>
          <h2 className='font-display text-[clamp(40px,min(6.4vw,10.5vh),112px)] font-semibold leading-[.94] tracking-[-.05em]'>
            Let’s stay <em className='font-editorial text-[1.1em] font-normal italic tracking-[-.01em] text-clay'>in touch.</em>
          </h2>

          <div>
            <p className='mb-[22px] max-w-[440px] text-white/65'>
              Be the first to hear about new labels, new arrivals and seasonal
              edits from ORLA.
            </p>
            <form
              noValidate
              onSubmit={handleNewsletterSubmit}
              className='group relative flex items-center gap-3 border-b border-ivory pb-1.5 transition-colors duration-300 focus-within:border-clay'
            >
              <Input
                id='footer-email'
                label='Email address'
                labelClassName='sr-only'
                wrapperClassName='min-w-0 flex-1'
                variant='footer'
                name='email'
                type='email'
                autoComplete='email'
                placeholder='Your email address'
                value={newsletterEmail}
                required
                maxLength={254}
                aria-describedby='footer-newsletter-message'
                onChange={event => {
                  setNewsletterEmail(event.target.value)
                  setNewsletterMessage('')
                  setNewsletterMessageType('')
                }}
              />
              <button
                type='submit'
                disabled={newsletterSubmitting}
                aria-label='Subscribe to the newsletter'
                className='grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-ivory text-ink transition-[background-color,color,transform] duration-300 hover:rotate-[-45deg] hover:bg-clay hover:text-white disabled:cursor-wait disabled:opacity-60'
              >
                <svg
                  viewBox='0 0 24 24'
                  aria-hidden='true'
                  className='h-[22px] w-[22px]'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='1.6'
                >
                  <path d='M5 12h14M13 6l6 6-6 6' />
                </svg>
              </button>
              <p
                id='footer-newsletter-message'
                role={newsletterMessageType === 'error' ? 'alert' : 'status'}
                className={`absolute left-0 top-full pt-2 text-[13px] ${
                  newsletterMessageType === 'error' ? 'text-red-300' : 'text-stone'
                }`}
              >
                {newsletterMessage}
              </p>
            </form>
          </div>
        </div>

        <div className='grid grid-cols-[1.5fr_repeat(5,minmax(0,1fr))] gap-[clamp(20px,3vw,56px)] py-[clamp(24px,4vh,48px)] max-[1100px]:grid-cols-3 max-[1100px]:[&>*:first-child]:col-span-full max-[860px]:grid-cols-2'>
          <section>
            <h3 className='mb-[18px] text-xs font-medium uppercase tracking-[.12em] text-white/50'>
              Customer care
            </h3>
            {footer.supportDescription && (
              <p className='mb-[14px] text-[17px] leading-[1.5]'>
                {footer.supportDescription}
              </p>
            )}
            {footer.contactEmail && (
              <a
                href={`mailto:${footer.contactEmail}`}
                className='mb-2 block break-words text-sm text-white/65 transition-colors hover:text-ivory'
              >
                {footer.contactEmail}
              </a>
            )}
            {footer.contactPhone && phoneHref && (
              <a
                href={`tel:${phoneHref}`}
                className='mb-2 block text-sm text-white/65 transition-colors hover:text-ivory'
              >
                {footer.contactPhone}
              </a>
            )}
            {footer.businessHours && (
              <p className='mb-[18px] whitespace-pre-line text-sm leading-[1.6] text-white/65'>
                {footer.businessHours}
              </p>
            )}
            <Link
              to='/contact'
              className='inline-flex items-center gap-2 border-b border-white/40 pb-1 text-sm transition-colors hover:border-clay hover:text-clay'
            >
              Contact support
              <ArrowUpRight />
            </Link>
          </section>

          <section>
            <h3 className='mb-[18px] text-xs font-medium uppercase tracking-[.12em] text-white/50'>
              Visit
            </h3>
            {footer.locationName && (
              <p className='mb-2 text-[17px] leading-[1.5]'>{footer.locationName}</p>
            )}
            {footer.address ? (
              <address className='mb-3 whitespace-pre-line text-sm not-italic leading-[1.6] text-white/65'>
                {footer.address}
              </address>
            ) : !footer.locationName && !footer.mapUrl ? (
              <p className='mb-3 text-sm text-white/65'>Location details coming soon.</p>
            ) : null}
            {footer.mapUrl && (
              <a
                href={footer.mapUrl}
                target='_blank'
                rel='noopener noreferrer'
                className={`${footerLinkClass} text-sm`}
              >
                Open map
                <ArrowUpRight />
              </a>
            )}
          </section>

          <nav aria-label='Shop'>
            <h3 className='mb-[18px] text-xs font-medium uppercase tracking-[.12em] text-white/50'>
              Shop
            </h3>
            <ul className='space-y-0'>
              {shopLinks.map(link => (
                <li key={link.label}>
                  <Link to={link.to} className={footerLinkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label='Help'>
            <h3 className='mb-[18px] text-xs font-medium uppercase tracking-[.12em] text-white/50'>
              Help
            </h3>
            <ul>
              {helpLinks.map(link => (
                <li key={link.label}>
                  <Link to={link.to} className={footerLinkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label='Company'>
            <h3 className='mb-[18px] text-xs font-medium uppercase tracking-[.12em] text-white/50'>
              Company
            </h3>
            <ul>
              {companyLinks.map(link => (
                <li key={link.label}>
                  <Link to={link.to} className={footerLinkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label='Social media'>
            <h3 className='mb-[18px] text-xs font-medium uppercase tracking-[.12em] text-white/50'>
              Follow
            </h3>
            <ul>
              {socialLinks.map(link => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target='_blank'
                    rel='noopener noreferrer'
                    className={`${footerLinkClass} w-full justify-between`}
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight />
                  </a>
                </li>
              ))}
            </ul>
            {socialLinks.length === 0 && (
              <p className='text-sm text-white/50'>Social profiles coming soon.</p>
            )}
          </nav>
        </div>

        <div
          ref={wordmarkRef}
          aria-hidden='true'
          className='my-[clamp(8px,2vh,24px)] mb-[clamp(16px,3vh,32px)] flex justify-between overflow-hidden py-[.02em] pb-[.06em] text-[clamp(80px,min(15vw,23vh),330px)] font-bold leading-[.8] tracking-[-.04em] select-none max-[600px]:text-[22vw]'
        >
          {'ORLA'.split('').map((letter, index) => (
            <span
              key={letter}
              style={{ transitionDelay: `${index * 90}ms` }}
              className={`block cursor-default text-transparent [-webkit-text-stroke:1.5px_rgba(var(--ivory-rgb),.38)] transition-[transform,color,-webkit-text-stroke-color] duration-[1200ms] ease-orla hover:text-clay hover:[-webkit-text-stroke-color:var(--clay)] motion-reduce:translate-y-0 motion-reduce:transition-none ${
                wordmarkVisible ? 'translate-y-0' : 'translate-y-[105%]'
              }`}
            >
              {letter}
            </span>
          ))}
        </div>

        <div className='grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-10 gap-y-4 border-t border-white/20 pb-16 pt-5 text-[13px] text-white/60 max-[860px]:grid-cols-[minmax(0,1fr)_auto]'>
          <span>
            © 2026 ORLA. Demo storefront — labels, products, prices and reviews
            are illustrative.
          </span>
          <nav aria-label='Legal' className='flex gap-5 max-[860px]:col-start-1'>
            <Link to='/privacy' className='transition-colors hover:text-ivory'>
              Privacy
            </Link>
            <Link to='/terms' className='transition-colors hover:text-ivory'>
              Terms
            </Link>
          </nav>
          <button
            type='button'
            aria-label='Back to top'
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className='grid h-11 w-11 place-items-center rounded-full border border-white/40 text-ivory transition-[background-color,color,transform] duration-300 hover:-translate-y-1 hover:bg-ivory hover:text-ink max-[860px]:col-start-2 max-[860px]:row-start-1'
          >
            <svg
              viewBox='0 0 24 24'
              aria-hidden='true'
              className='h-5 w-5'
              fill='none'
              stroke='currentColor'
              strokeWidth='1.6'
            >
              <path d='M12 19V5M6 11l6-6 6 6' />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  )
}

export default Footer
