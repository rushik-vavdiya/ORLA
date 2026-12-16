import { Link } from 'react-router-dom'
import InfoPage from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'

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

  return (
    <InfoPage eyebrow={policy.eyebrow || 'Legal'} crumb={policy.title} title={policy.title} intro={policy.intro}>
      <Container className='grid grid-cols-1 gap-10 py-14 sm:py-24 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-20'>
        <aside className='h-fit lg:sticky lg:top-32'>
          <p className='text-[10px] font-semibold uppercase tracking-[0.18em] text-clay'>On this page</p>
          <nav aria-label='Sections' className='mt-4 flex gap-2 overflow-x-auto pb-2 lg:grid lg:gap-0 lg:overflow-visible lg:border-l lg:border-line lg:pb-0'>
            {policy.sections.map((section, index) => (
              <a key={section.heading} href={`#section-${index + 1}`} className='flex shrink-0 items-center gap-3 border border-line px-4 py-2 text-sm text-ink-soft transition-colors hover:border-clay hover:text-clay lg:border-0 lg:px-5 lg:py-2.5'>
                <span className='font-editorial text-base italic text-clay/70'>{String(index + 1).padStart(2, '0')}</span>
                {section.heading}
              </a>
            ))}
          </nav>
        </aside>
        <article className='min-w-0 border border-line bg-white p-6 sm:p-10'>
          <p className='text-xs text-ink-soft'>Last updated: {UPDATED}</p>
          <div className='mt-6 grid gap-10'>
            {policy.sections.map((section, index) => (
              <section key={section.heading} id={`section-${index + 1}`} className='scroll-mt-32 border-t border-ink/80 pt-6'>
                <h2 className='flex items-baseline gap-4 font-display text-2xl font-semibold tracking-[-0.03em]'>
                  <span className='font-editorial text-3xl italic text-clay/70'>{String(index + 1).padStart(2, '0')}</span>
                  {section.heading}
                </h2>
                {section.body.map(text => (
                  <p key={text} className='mt-3 max-w-[70ch] text-[15px] leading-7 text-ink-soft'>{text}</p>
                ))}
              </section>
            ))}
          </div>
          <p className='mt-10 border-t border-line pt-6 text-sm text-ink-soft'>
            Questions? <Link to='/contact' className='font-semibold text-ink underline underline-offset-4 hover:text-clay'>Contact us</Link>.
          </p>
        </article>
      </Container>
    </InfoPage>
  )
}

export default Policy
