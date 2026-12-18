import { useEffect, useState } from 'react'
import { FiCalendar, FiList } from 'react-icons/fi'
import InfoPage from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import { HelpFooter, HelpNav } from '../../components/info/HelpPages.jsx'

const UPDATED = 'December 2026'

const policies = {
  shipping: {
    eyebrow: 'Delivery information',
    title: 'Shipping policy',
    intro: 'A few useful things to know about getting your ORLA finds delivered.',
    sections: [
      { heading: 'Check the details at checkout', body: ['A single delivery charge applies to each order. Review it, along with your delivery address, in the order summary before you place your order.'] },
      { heading: 'Shopping across labels', body: ['ORLA brings independent labels together in one place. Product and delivery details can vary by label, so check the information shown for each item.'] },
      { heading: 'Need help with an order?', body: ['Keep your order number to hand and send us a message through the contact page.'] }
    ]
  },
  returns: {
    eyebrow: 'After your order',
    title: 'Returns policy',
    intro: 'We want you to feel confident about every piece you choose. Please check the item details before ordering.',
    sections: [
      { heading: 'Check return eligibility', body: ['Return and exchange eligibility can vary by item and label. Review the product information and any terms shown with your order before purchasing.'] },
      { heading: 'If something is not right', body: ['For an item that arrives damaged or different from what you ordered, keep the order details and contact us with your order number.'] },
      { heading: 'Before sending anything back', body: ['Please wait for return instructions before shipping an item. The label-specific process and destination should be confirmed first.'] }
    ]
  },
  privacy: {
    title: 'Privacy policy',
    intro: 'How ORLA collects, uses and protects your personal information.',
    sections: [
      { heading: 'Information we collect', body: ['Account details such as your name and email address (including those shared by Google if you sign in with Google), delivery addresses, your bag and wishlist, orders, reviews, newsletter sign-ups and messages sent through the contact form.', 'Basic technical data such as your device and browser type, used to keep the site working and secure.'] },
      { heading: 'How we use it', body: ['To create and manage your account, process and deliver orders, respond to enquiries, and improve the site.', 'We do not sell your personal information.'] },
      { heading: 'Sharing', body: ['We share the details needed to fulfil your order with the independent label and delivery partners involved, and with service providers who help us run the site.'] },
      { heading: 'Your choices', body: ['You can view or update your account details and saved addresses from your profile. To request access to or deletion of your data, contact us.'] },
      { heading: 'Security', body: ['We use reasonable technical measures to protect your information, but no online service can guarantee absolute security.'] }
    ]
  },
  terms: {
    title: 'Terms of service',
    intro: 'The terms that apply when you browse or shop on ORLA.',
    sections: [
      { heading: 'Using ORLA', body: ['By using the site you agree to these terms. Please keep your account details secure and provide accurate information.'] },
      { heading: 'Orders and pricing', body: ['Products are sold by independent labels through ORLA. Prices are shown in the currency you choose in the bottom left corner, and the delivery charge is shown before you place an order.', 'Placing an order gives you an order number. The order stays pending until the seller confirms it, and availability can change before then.'] },
      { heading: 'Returns', body: ['Return and exchange eligibility can vary by item and label. See our Returns page for details.'] },
      { heading: 'Sellers', body: ['Sellers must be approved before selling, provide accurate product information, prices and stock, and handle their orders promptly. ORLA may suspend a store that does not.'] },
      { heading: 'Liability', body: ['To the extent permitted by law, ORLA is not liable for indirect or consequential losses arising from use of the site.'] },
      { heading: 'Changes', body: ['We may update these terms from time to time. Continued use of the site means you accept the updated terms.'] }
    ]
  }
}

const Policy = ({ pageKey }) => {
  const policy = policies[pageKey]
  const [active, setActive] = useState(1)

  // Highlights the section being read: the last one whose heading has passed the top
  // of the screen, or the last section once the page is scrolled to the end
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      let current = 1
      policy.sections.forEach((_, index) => {
        const target = document.getElementById(`section-${index + 1}`)
        if (target && target.getBoundingClientRect().top <= 200) current = index + 1
      })
      setActive(atEnd ? policy.sections.length : current)
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [policy])

  return (
    <InfoPage eyebrow={policy.eyebrow || 'Legal'} crumb={policy.title} title={policy.title} intro={policy.intro}>
      <HelpNav />

      <section className='bg-ivory'>
        <Container className='grid grid-cols-1 gap-8 py-12 sm:py-16 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-12 xl:gap-16'>
          {/* On this page */}
          <aside className='h-fit lg:sticky lg:top-40'>
            <div className='overflow-hidden rounded-2xl border border-line bg-white'>
              <p className='flex items-center gap-2 border-b border-line px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
                <FiList aria-hidden='true' className='size-3.5 text-clay' />
                On this page
              </p>
              <nav aria-label='Sections' className='flex gap-1 overflow-x-auto p-2 lg:grid lg:overflow-visible'>
                {policy.sections.map((section, index) => {
                  const isActive = active === index + 1
                  return (
                    <a
                      key={section.heading}
                      href={`#section-${index + 1}`}
                      aria-current={isActive ? 'location' : undefined}
                      className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                        isActive ? 'bg-clay/[0.08] font-medium text-ink' : 'text-ink-soft hover:bg-ivory hover:text-ink'
                      }`}
                    >
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums ${
                          isActive ? 'bg-clay text-ivory' : 'bg-ivory text-ink-soft'
                        }`}
                      >
                        {index + 1}
                      </span>
                      {section.heading}
                    </a>
                  )
                })}
              </nav>
            </div>
          </aside>

          {/* The policy */}
          <article className='min-w-0 overflow-hidden rounded-2xl border border-line bg-white'>
            <header className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5 sm:px-10'>
              <h2 className='font-display text-2xl font-semibold tracking-[-0.03em]'>{policy.title}</h2>
              <p className='inline-flex items-center gap-2 rounded-full bg-ivory px-3 py-1.5 text-xs text-ink-soft'>
                <FiCalendar aria-hidden='true' className='size-3.5 text-clay' />
                Last updated {UPDATED}
              </p>
            </header>

            <ol className='divide-y divide-line'>
              {policy.sections.map((section, index) => (
                <li key={section.heading} id={`section-${index + 1}`} className='scroll-mt-40 px-6 py-8 sm:px-10 sm:py-9'>
                  <div className='grid gap-4 sm:grid-cols-[44px_minmax(0,1fr)] sm:gap-5'>
                    <span aria-hidden='true' className='grid size-11 place-items-center rounded-full border border-clay/30 font-editorial text-xl italic text-clay'>
                      {index + 1}
                    </span>
                    <div className='min-w-0'>
                      <h3 className='font-display text-xl font-semibold tracking-[-0.025em] sm:text-[22px]'>{section.heading}</h3>
                      {section.body.map(text => (
                        <p key={text} className='mt-3 max-w-[68ch] text-[15px] leading-7 text-ink-soft'>{text}</p>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </article>
        </Container>
      </section>

      <HelpFooter current={`/${pageKey}`} />
    </InfoPage>
  )
}

export default Policy
