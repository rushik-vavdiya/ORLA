const items = [
  ['One delivery charge', 'A single fee per order'],
  ['Secure payment', 'Protected by Razorpay'],
  ['Returns help', 'See our returns policy'],
  ['Customer care', 'Here to help']
]

// Four reassurance points under the hero, separated by hairlines.
const TrustStrip = () => (
  <section id='trust' aria-label='Why shop with ORLA' className='border-b border-border bg-canvas'>
    <ul className='container-ui grid grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-border'>
      {items.map(([title, text]) => (
        <li key={title} className='px-0 py-5 lg:px-8 lg:first:pl-0 lg:last:pr-0'>
          <span className='block text-xs font-semibold uppercase tracking-[0.14em] text-fg'>{title}</span>
          <span className='mt-1 block text-sm text-fg-muted'>{text}</span>
        </li>
      ))}
    </ul>
  </section>
)

export default TrustStrip
