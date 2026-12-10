import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  FiArrowRight,
  FiBriefcase,
  FiCheck,
  FiCheckCircle,
  FiHome,
  FiLock,
  FiMapPin,
  FiShoppingBag
} from 'react-icons/fi'
import {
  FaCcAmex,
  FaCcApplePay,
  FaCcMastercard,
  FaCcPaypal,
  FaCcVisa,
  FaGooglePay
} from 'react-icons/fa6'
import AnnouncementBar from '../../../components/home/AnnouncementBar.jsx'
import Footer from '../../../components/home/Footer.jsx'
import Navbar from '../../../components/home/Navbar.jsx'
import Container from '../../../components/ui/Container.jsx'
import { formatUsdPrice } from '../../../helpers/formatPrice.js'
import { getAddressesThunk } from '../../address/redux/address.thunk.js'
import { getCartThunk } from '../../cart/redux/cart.thunk.js'
import { createOrderThunk } from '../redux/orders.thunk.js'

const SHIPPING_FEE_PAISE = 10000

const labelIcons = { home: FiHome, work: FiBriefcase, other: FiMapPin }

const PAYMENT_ICONS = [FaCcVisa, FaCcMastercard, FaCcAmex, FaCcPaypal, FaCcApplePay, FaGooglePay]

// Looks only: the three checkout steps, derived from the page state
const Steps = ({ placed }) => {
  const steps = [
    { label: 'Bag', done: true },
    { label: 'Delivery & review', done: placed, current: !placed },
    { label: 'Confirmation', done: placed }
  ]

  return (
    <ol className='mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs'>
      {steps.map((step, index) => (
        <li key={step.label} className='flex items-center gap-3'>
          <span
            className={`grid size-6 place-items-center rounded-full text-[11px] font-semibold ${
              step.done
                ? 'bg-ink text-ivory'
                : step.current
                  ? 'border border-ink text-ink'
                  : 'border border-line text-ink-soft'
            }`}
          >
            {step.done ? <FiCheck aria-hidden='true' className='size-3.5' /> : index + 1}
          </span>
          <span className={step.done || step.current ? 'font-semibold text-ink' : 'text-ink-soft'}>
            {step.label}
          </span>
          {index < steps.length - 1 && <span aria-hidden='true' className='h-px w-6 bg-line sm:w-10' />}
        </li>
      ))}
    </ol>
  )
}

const PlaceOrder = () => {
  const dispatch = useDispatch()
  const { items: cartItems, subtotalPaise, loading: cartLoading, error: cartError } =
    useSelector(state => state.cart)
  const { items: addresses, loading: addressLoading, error: addressError } =
    useSelector(state => state.address)
  const { order, loading: orderLoading, error: orderError } =
    useSelector(state => state.orders)
  const [selectedAddressId, setSelectedAddressId] = useState('')

  useEffect(() => {
    dispatch(getAddressesThunk())
    dispatch(getCartThunk())
  }, [dispatch])

  useEffect(() => {
    if (selectedAddressId) return

    const defaultAddress = addresses.find(address => address.isDefault) || addresses[0]
    if (defaultAddress) setSelectedAddressId(defaultAddress._id)
  }, [addresses, selectedAddressId])

  const handlePlaceOrder = async event => {
    event.preventDefault()
    if (!selectedAddressId || cartItems.length === 0) return

    const result = await dispatch(createOrderThunk({ addressId: selectedAddressId }))
    if (!result.error) dispatch(getCartThunk())
  }

  const loading = cartLoading || addressLoading

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main' className='min-h-[70vh] pb-20'>
        <div className='border-b border-line bg-white'>
          <Container className='py-8 sm:py-12'>
            <p className='mb-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
              <span className='h-px w-8 bg-clay' />
              Checkout
            </p>
            <h1 className='font-display text-[clamp(32px,4.2vw,52px)] font-semibold leading-none tracking-[-0.045em]'>
              Place your order
              <span className='text-clay'>.</span>
            </h1>
            <Steps placed={Boolean(order)} />
          </Container>
        </div>

        <Container size='narrow' className='mt-8 grid gap-6 sm:mt-10'>
          {order && (
            <div role='status' className='flex items-start gap-4 border border-ok/30 bg-ok/5 p-5 sm:p-6'>
              <FiCheckCircle aria-hidden='true' className='mt-0.5 size-6 shrink-0 text-ok' />
              <div>
                <p className='font-semibold'>Order {order.orderNumber} placed successfully.</p>
                <p className='mt-1 text-sm text-ink-soft'>
                  Your order is now pending confirmation.
                </p>
              </div>
            </div>
          )}

          {(cartError || addressError || orderError) && (
            <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
              {cartError || addressError || orderError}
            </p>
          )}

          {loading && cartItems.length === 0 && (
            <div role='status' className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]'>
              {[0, 1].map(key => (
                <div key={key} className='h-64 animate-pulse border border-line bg-white' aria-hidden='true' />
              ))}
              <span className='sr-only'>Loading checkout…</span>
            </div>
          )}

          {!loading && cartItems.length === 0 && !order && (
            <div className='border border-dashed border-ink/25 bg-white px-6 py-16 text-center'>
              <span className='mx-auto grid size-14 place-items-center rounded-full bg-ivory'>
                <FiShoppingBag aria-hidden='true' className='size-6 text-clay' />
              </span>
              <h2 className='mt-5 font-display text-2xl font-semibold tracking-[-0.02em]'>Your bag is empty</h2>
              <p className='mx-auto mt-2 max-w-[38ch] text-sm leading-relaxed text-ink-soft'>
                Add a few pieces to your bag and they will appear here, ready to check out.
              </p>
              <Link
                to='/collection'
                className='mt-7 inline-flex min-h-12 items-center justify-center bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
              >
                Explore the collection
              </Link>
            </div>
          )}

          {!loading && cartItems.length > 0 && (
            <form onSubmit={handlePlaceOrder} className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-10'>
              <section aria-labelledby='delivery-heading' className='border border-line bg-white'>
                <div className='flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6'>
                  <h2 id='delivery-heading' className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                    Delivery address
                  </h2>
                  {addresses.length > 0 && (
                    <Link
                      to='/profile/addresses'
                      className='text-[11px] font-semibold uppercase tracking-[0.12em] underline-offset-4 transition-colors hover:text-clay hover:underline'
                    >
                      Manage
                    </Link>
                  )}
                </div>

                <div className='p-5 sm:p-6'>
                  {addresses.length === 0 ? (
                    <div className='py-6 text-center'>
                      <span className='mx-auto grid size-12 place-items-center rounded-full bg-ivory'>
                        <FiMapPin aria-hidden='true' className='size-5 text-clay' />
                      </span>
                      <p className='mx-auto mt-4 max-w-[36ch] text-sm leading-relaxed text-ink-soft'>
                        Add a delivery address before placing your order.
                      </p>
                      <Link
                        to='/profile/addresses'
                        className='mt-5 inline-flex min-h-11 items-center border border-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-ivory'
                      >
                        Manage addresses
                      </Link>
                    </div>
                  ) : (
                    <fieldset className='grid gap-3 sm:grid-cols-2'>
                      <legend className='sr-only'>Choose a delivery address</legend>
                      {addresses.map(address => {
                        const selected = selectedAddressId === address._id
                        const Icon = labelIcons[address.label] || FiMapPin

                        return (
                          <label
                            key={address._id}
                            className={`relative flex cursor-pointer flex-col gap-3 border p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-clay ${
                              selected ? 'border-ink bg-ivory' : 'border-line hover:border-ink/50'
                            }`}
                          >
                            <input
                              type='radio'
                              name='addressId'
                              value={address._id}
                              checked={selected}
                              onChange={() => setSelectedAddressId(address._id)}
                              className='sr-only'
                            />
                            <div className='flex items-center justify-between gap-3'>
                              <div className='flex items-center gap-2.5'>
                                <span className='grid size-8 place-items-center rounded-full bg-white'>
                                  <Icon aria-hidden='true' className='size-4' />
                                </span>
                                <span className='text-[11px] font-semibold uppercase tracking-[0.14em]'>
                                  {address.label}
                                </span>
                                {address.isDefault && (
                                  <span className='bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory'>
                                    Default
                                  </span>
                                )}
                              </div>
                              <span
                                aria-hidden='true'
                                className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${
                                  selected ? 'border-ink bg-ink text-ivory' : 'border-ink/30 bg-white'
                                }`}
                              >
                                {selected && <FiCheck className='size-3' />}
                              </span>
                            </div>
                            <address className='text-sm not-italic leading-6'>
                              <strong className='font-semibold'>{address.fullName}</strong>
                              <br />
                              {address.addressLine1}
                              {address.addressLine2 && <>, {address.addressLine2}</>}
                              <br />
                              {address.city}, {address.state} {address.postalCode}
                              <br />
                              {address.country}
                            </address>
                          </label>
                        )
                      })}
                    </fieldset>
                  )}
                </div>
              </section>

              <aside aria-labelledby='summary-heading' className='border border-line bg-white lg:sticky lg:top-28'>
                <div className='flex items-center justify-between border-b border-line px-5 py-4 sm:px-6'>
                  <h2 id='summary-heading' className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                    Order summary
                  </h2>
                  <span className='text-xs tabular-nums text-ink-soft'>
                    {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className='p-5 sm:p-6'>
                  <ul className='divide-y divide-line'>
                    {cartItems.map(item => (
                      <li key={item.itemId} className='flex items-start gap-4 py-4 first:pt-0'>
                        <div className='relative size-16 shrink-0 overflow-hidden bg-stone/50'>
                          {item.image && (
                            <img src={item.image} alt='' loading='lazy' className='size-full object-cover' />
                          )}
                          <span className='absolute right-0 top-0 grid min-w-5 place-items-center bg-ink px-1 text-[10px] font-semibold tabular-nums text-ivory'>
                            {item.quantity}
                          </span>
                        </div>
                        <span className='min-w-0 flex-1 text-sm leading-snug'>
                          {item.title}
                          {item.name ? ` — ${item.name}` : ''}
                          <span className='mt-1 block text-xs text-ink-soft'>Qty {item.quantity}</span>
                        </span>
                        <strong className='shrink-0 text-sm tabular-nums'>
                          {formatUsdPrice((item.pricePaise * item.quantity) / 100)}
                        </strong>
                      </li>
                    ))}
                  </ul>

                  <dl className='mt-2 border-t border-line pt-4 text-sm'>
                    <div className='flex justify-between'>
                      <dt>Subtotal</dt>
                      <dd className='font-semibold tabular-nums'>{formatUsdPrice(subtotalPaise / 100)}</dd>
                    </div>
                    <div className='mt-2 flex justify-between text-ink-soft'>
                      <dt>Shipping</dt>
                      <dd className='tabular-nums'>{formatUsdPrice(SHIPPING_FEE_PAISE / 100)}</dd>
                    </div>
                    <div className='mt-4 flex items-baseline justify-between border-t border-line pt-4'>
                      <dt className='font-semibold'>Total</dt>
                      <dd className='font-display text-2xl font-semibold tabular-nums tracking-[-0.02em]'>
                        {formatUsdPrice((subtotalPaise + SHIPPING_FEE_PAISE) / 100)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type='submit'
                    disabled={orderLoading || !selectedAddressId}
                    className='mt-6 inline-flex min-h-14 w-full items-center justify-between bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors duration-300 hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
                  >
                    <span>{orderLoading ? 'Placing order…' : 'Place order'}</span>
                    <FiArrowRight aria-hidden='true' className='size-4' />
                  </button>

                  <div className='mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-4'>
                    <p className='inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                      <FiLock aria-hidden='true' className='size-3' />
                      Secure checkout
                    </p>
                    <ul aria-hidden='true' className='flex items-center gap-2 text-ink-soft'>
                      {PAYMENT_ICONS.map((Icon, index) => (
                        <li key={index} className='flex'>
                          <Icon size={24} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </aside>
            </form>
          )}
        </Container>
      </main>
      <Footer />
    </>
  )
}

export default PlaceOrder
