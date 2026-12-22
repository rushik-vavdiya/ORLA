import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

const columns = [
  { title: 'Shop', links: [['Women', '/collection/women'], ['Men', '/collection/men'], ['Shop all', '/collection'], ['New arrivals', '/#new'], ['Winter edit', '/#offers']] },
  { title: 'Help', links: [['FAQs', '/faq'], ['Shipping', '/shipping'], ['Returns', '/returns'], ['Size guide', '/size-guide'], ['Contact', '/contact']] },
  { title: 'Company', links: [['About ORLA', '/about'], ['Sell on ORLA', '/sell-on-orla'], ['Deliver with ORLA', '/deliver-with-orla'], ['Privacy', '/privacy'], ['Terms', '/terms']] }
]


const linkClass = 'focus-ring inline-block rounded py-1 text-sm text-snow/70 transition-ui hover:translate-x-0.5 hover:text-snow'

// Link columns plus a contact block. `footer` is the admin-editable footer settings.
const FooterColumns = ({ footer }) => {
  const phoneHref = footer.contactPhone?.replace(/[^\d+]/g, '') || ''
  return (
    <div className='grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:grid-cols-[1.4fr_repeat(3,1fr)]'>
      <section className='col-span-2 md:col-span-4 lg:col-span-1'>
        <h3 className='mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-snow/60'>Customer care</h3>
        {footer.supportDescription && <p className='mb-3 max-w-xs text-sm leading-relaxed text-snow/70'>{footer.supportDescription}</p>}
        {footer.contactEmail && <a href={`mailto:${footer.contactEmail}`} className={`${linkClass} !block break-words`}>{footer.contactEmail}</a>}
        {footer.contactPhone && phoneHref && <a href={`tel:${phoneHref}`} className={`${linkClass} !block`}>{footer.contactPhone}</a>}
        {footer.businessHours && <p className='mt-2 whitespace-pre-line text-sm text-snow/60'>{footer.businessHours}</p>}
        {footer.address && <address className='mt-3 whitespace-pre-line text-sm not-italic text-snow/60'>{footer.address}</address>}
        {footer.mapUrl && <a href={footer.mapUrl} target='_blank' rel='noopener noreferrer' className={`${linkClass} inline-flex items-center gap-1`}>Open map <ArrowUpRight aria-hidden='true' className='size-3.5' /></a>}
      </section>
      {columns.map(col => (
        <nav key={col.title} aria-label={col.title}>
          <h3 className='mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-snow/60'>{col.title}</h3>
          <ul>{col.links.map(([label, to]) => <li key={label}><Link to={to} className={linkClass}>{label}</Link></li>)}</ul>
        </nav>
      ))}
    </div>
  )
}

export default FooterColumns
