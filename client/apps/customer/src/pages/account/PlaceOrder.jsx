import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  FiArrowRight,
  FiBriefcase,
  FiCheck,
  FiCheckCircle,
  FiCreditCard,
  FiHome,
  FiLock,
  FiMapPin,
  FiShoppingBag,
  FiTruck
} from 'react-icons/fi'
import {
  FaCcAmex,
  FaCcApplePay,
  FaCcMastercard,
  FaCcPaypal,
  FaCcVisa,
  FaGooglePay
} from 'react-icons/fa6'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Container from '../../components/common/Container.jsx'
import { formatPrice } from '@shared/utils/formatPrice.js'
import {
  ESTIMATED_DELIVERY_DAYS,
  formatEstimatedDelivery
} from '@shared/utils/delivery.js'
import { getAddressesThunk } from '@shared/redux/thunks/address.thunk.js'
import { getCartThunk } from '@shared/redux/thunks/cart.thunk.js'
import { createOrderThunk } from '@shared/redux/thunks/orders.thunk.js'
import { setPlacedOrder } from '@shared/redux/slices/orders.slice.js'
import { resizedImage } from '@shared/utils/image.js'
import { payCheckoutWithRazorpay } from '@shared/utils/payOrder.js'

const SHIPPING_FEE_PAISE = 6000 // ₹60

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
    <ol className='mt-6 flex w-full max-w-xl items-start text-xs sm:items-center'>
      {steps.map((step, index) => (
        <li key={step.label} className={`flex items-start sm:items-center ${index < steps.length - 1 ? 'flex-1' : ''}`}>
          <span className='flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3'>
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold transition-colors ${
                step.done
                  ? 'bg-ink text-ivory'
                  : step.current
                    ? 'bg-clay text-white ring-4 ring-clay/20'
                    : 'border border-line bg-white text-ink-soft'
              }`}
            >
              {step.done ? <FiCheck aria-hidden='true' className='size-4' /> : index + 1}
            </span>
            <span className={`leading-tight ${step.done || step.current ? 'font-semibold text-ink' : 'text-ink-soft'}`}>
              {step.label}
            </span>
          </span>
          {index < steps.length - 1 && (
            <span
              aria-hidden='true'
              className={`mx-3 mt-4 h-px flex-1 sm:mx-4 sm:mt-0 ${step.done ? 'bg-ink' : 'bg-line'}`}
            />
          )}
        </li>
      ))}
    </ol>
  )
}

const SectionHead = ({ id, number, title, children }) => (
  <div className='flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7 sm:py-5'>
    <div className='flex items-center gap-3'>
      <span className='grid size-7 place-items-center rounded-full bg-ink text-[12px] font-semibold text-ivory'>
        {number}
      </span>
      <h2 id={id} className='font-display text-lg font-semibold tracking-[-0.02em] sm:text-xl'>
        {title}
      </h2>
    </div>
    {children}
  </div>
)

// Full details of one cart line, using only what the cart API already returns
const ProductLine = ({ item }) => {
  const productPath = `/products/${item.slug}`
  const lowStock = item.trackInventory && item.stockQuantity <= 5

  return (
    <li className='flex gap-4 py-5 first:pt-0 last:pb-0 sm:gap-6'>
      <Link to={productPath} className='block h-28 w-22 shrink-0 overflow-hidden rounded-lg bg-stone/50 sm:h-40 sm:w-32'>
        {item.image && <img src={resizedImage(item.image, 240)} alt={item.title} loading='lazy' className='size-full object-cover' />}
      </Link>
      <div className='flex min-w-0 flex-1 flex-col'>
        <div className='flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4'>
          <h3 className='text-[15px] font-semibold leading-snug sm:text-base'>
            <Link to={productPath} className='transition-colors hover:text-clay'>{item.title}</Link>
          </h3>
          <strong className='shrink-0 text-base tabular-nums'>
            {formatPrice((item.pricePaise * item.quantity) / 100)}
          </strong>
        </div>

        <dl className='mt-2 grid gap-1 text-xs text-ink-soft sm:text-[13px]'>
          {item.name && (
            <div className='flex gap-2'><dt>Option:</dt><dd className='font-medium text-ink'>{item.name}</dd></div>
          )}
          {item.sku && (
            <div className='flex gap-2'><dt>SKU:</dt><dd className='break-all'>{item.sku}</dd></div>
          )}
          <div className='flex gap-2'><dt>Unit price:</dt><dd className='tabular-nums'>{formatPrice(item.pricePaise / 100)}</dd></div>
          <div className='flex gap-2'><dt>Quantity:</dt><dd className='font-medium tabular-nums text-ink'>{item.quantity}</dd></div>
        </dl>

        <p className={`mt-3 inline-flex items-center gap-2 text-xs font-semibold ${!item.available ? 'text-bad' : lowStock ? 'text-warn' : 'text-ok'}`}>
          <span aria-hidden='true' className='size-1.5 rounded-full bg-current' />
          {!item.available
            ? 'Not enough stock for this quantity'
            : lowStock ? `Only ${item.stockQuantity} left` : 'In stock'}
        </p>
      </div>
    </li>
  )
}

const PlaceOrder = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)
  const { items: cartItems, subtotalPaise, loading: cartLoading, error: cartError } =
    useSelector(state => state.cart)
  const { items: addresses, loading: addressLoading, error: addressError } =
    useSelector(state => state.address)
  const { order, loading: orderLoading, error: orderError } =
    useSelector(state => state.orders)
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cod') // cod | razorpay
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    dispatch(getAddressesThunk())
    dispatch(getCartThunk())
  }, [dispatch])

  useEffect(() => {
    if (selectedAddressId) return

    const defaultAddress = addresses.find(address => address.isDefault) || addresses[0]
    if (defaultAddress) setSelectedAddressId(defaultAddress._id)
  }, [addresses, selectedAddressId])

  const handleSubmit = async event => {
    event.preventDefault()
    if (!selectedAddressId || cartItems.length === 0 || submitting) return

    setSubmitting(true)
    setSubmitError('')

    try {
      if (paymentMethod === 'cod') {
        const result = await dispatch(
          createOrderThunk({ addressId: selectedAddressId, paymentMethod: 'cod' })
        )
        if (result.error) {
          setSubmitError(result.payload || 'Could not place order')
          return
        }
        dispatch(getCartThunk())
        return
      }

      // Online: Razorpay first, then the server creates the order
      const result = await payCheckoutWithRazorpay(selectedAddressId, {
        name: user?.name,
        email: user?.email
      })
      if (result?.order) dispatch(setPlacedOrder(result.order))
      await dispatch(getCartThunk())
    } catch (requestError) {
      if (requestError.message !== 'Payment cancelled') {
        setSubmitError(
          requestError.response?.data?.message ||
            requestError.message ||
            'Could not complete checkout'
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  const loading = cartLoading || addressLoading
  const total = formatPrice((subtotalPaise + SHIPPING_FEE_PAISE) / 100)
  const placeDisabled = submitting || orderLoading || !selectedAddressId
  const totalUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const selectedAddress = addresses.find(address => address._id === selectedAddressId)
  const confirmLabel =
    paymentMethod === 'cod'
      ? submitting || orderLoading
        ? 'Placing order…'
        : 'Place COD order'
      : submitting
        ? 'Opening Razorpay…'
        : 'Pay online'

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main' className='min-h-[70vh] bg-ivory pb-28 lg:pb-24'>
        <div className='border-b border-line bg-white'>
          <Container size='narrow' className='py-8 sm:py-12'>
            <p className='mb-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
              <span className='h-px w-8 bg-clay' />
              Checkout
            </p>
            <div className='flex flex-wrap items-end justify-between gap-x-8 gap-y-2'>
              <h1 className='font-display text-[clamp(30px,4.2vw,52px)] font-semibold leading-none tracking-[-0.045em]'>
                Review & pay
                <span className='text-clay'>.</span>
              </h1>
              <p className='inline-flex items-center gap-2 text-xs text-ink-soft'>
                <FiLock aria-hidden='true' className='size-3.5' />
                Secure, encrypted checkout
              </p>
            </div>
            <Steps placed={Boolean(order)} />
          </Container>
        </div>

        <Container size='narrow' className='mt-6 grid gap-5 sm:mt-10 sm:gap-6'>
          {order && (
            <div role='status' className='flex flex-col gap-4 rounded-2xl border border-ok/30 bg-ok/5 p-5 sm:flex-row sm:items-start sm:p-6'>
              <span className='grid size-10 shrink-0 place-items-center rounded-full bg-ok/10'>
                <FiCheckCircle aria-hidden='true' className='size-5 text-ok' />
              </span>
              <div className='min-w-0 flex-1'>
                <p className='font-semibold'>Order {order.orderNumber} placed successfully.</p>
                <p className='mt-1 text-sm text-ink-soft'>
                  {order.paymentMethod === 'razorpay' || order.paymentStatus === 'paid'
                    ? 'Payment received via Razorpay. Thank you.'
                    : 'Cash on delivery — pay when your order arrives.'}
                </p>
                <div className='mt-4 flex flex-wrap gap-4'>
                  <Link
                    to='/profile/orders'
                    className='inline-flex text-sm font-semibold text-clay hover:underline'
                  >
                    View your orders
                  </Link>
                  {(order.paymentMethod === 'razorpay' || order.paymentStatus === 'paid') && (
                    <Link
                      to='/profile/payments'
                      className='inline-flex text-sm font-semibold text-clay hover:underline'
                    >
                      View payment history
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {(cartError || addressError || orderError || submitError) && (
            <p role='alert' className='rounded-xl border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
              {cartError || addressError || orderError || submitError}
            </p>
          )}

          {loading && cartItems.length === 0 && (
            <div role='status' className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]'>
              {[0, 1].map(key => (
                <div key={key} className='h-64 animate-pulse rounded-2xl border border-line bg-white' aria-hidden='true' />
              ))}
              <span className='sr-only'>Loading checkout…</span>
            </div>
          )}

          {!loading && cartItems.length === 0 && !order && (
            <div className='rounded-2xl border border-dashed border-ink/25 bg-white px-6 py-16 text-center'>
              <span className='mx-auto grid size-14 place-items-center rounded-full bg-ivory'>
                <FiShoppingBag aria-hidden='true' className='size-6 text-clay' />
              </span>
              <h2 className='mt-5 font-display text-2xl font-semibold tracking-[-0.02em]'>Your bag is empty</h2>
              <p className='mx-auto mt-2 max-w-[38ch] text-sm leading-relaxed text-ink-soft'>
                Add a few pieces to your bag and they will appear here, ready to check out.
              </p>
              <Link
                to='/collection'
                className='mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
              >
                Explore the collection
              </Link>
            </div>
          )}

          {!loading && cartItems.length > 0 && (
            <form onSubmit={handleSubmit} className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8'>
              <div className='grid min-w-0 gap-6'>
              <section aria-labelledby='delivery-heading' className='overflow-hidden rounded-2xl border border-line bg-white shadow-sm'>
                <SectionHead id='delivery-heading' number='1' title='Delivery address'>
                  {addresses.length > 0 && (
                    <Link
                      to='/profile/addresses'
                      className='rounded-full border border-line px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink hover:bg-ink hover:text-ivory'
                    >
                      Manage
                    </Link>
                  )}
                </SectionHead>

                <div className='p-4 sm:p-7'>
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
                        className='mt-5 inline-flex min-h-11 items-center rounded-full border border-ink px-6 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-ivory'
                      >
                        Manage addresses
                      </Link>
                    </div>
                  ) : (
                    <fieldset className='grid gap-3 sm:gap-4 md:grid-cols-2'>
                      <legend className='sr-only'>Choose a delivery address</legend>
                      {addresses.map(address => {
                        const selected = selectedAddressId === address._id
                        const Icon = labelIcons[address.label] || FiMapPin

                        return (
                          <label
                            key={address._id}
                            className={`relative flex cursor-pointer flex-col gap-3 rounded-xl border p-4 transition-all has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-clay sm:p-5 ${
                              selected
                                ? 'border-ink bg-ivory ring-1 ring-ink'
                                : 'border-line hover:border-ink/50'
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
                              <div className='flex min-w-0 flex-wrap items-center gap-2'>
                                <span className={`grid size-8 shrink-0 place-items-center rounded-full ${selected ? 'bg-white' : 'bg-ivory'}`}>
                                  <Icon aria-hidden='true' className='size-4' />
                                </span>
                                <span className='text-[11px] font-semibold uppercase tracking-[0.14em]'>
                                  {address.label}
                                </span>
                                {address.isDefault && (
                                  <span className='rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory'>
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
                            <address className='break-words text-sm not-italic leading-6 text-ink/80'>
                              <strong className='font-semibold text-ink'>{address.fullName}</strong>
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

              <section aria-labelledby='items-heading' className='overflow-hidden rounded-2xl border border-line bg-white shadow-sm'>
                <SectionHead id='items-heading' number='2' title='Review your items'>
                  <span className='rounded-full bg-ivory px-3 py-1 text-xs tabular-nums text-ink-soft'>
                    {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
                  </span>
                </SectionHead>
                <ul className='divide-y divide-line p-4 sm:p-7'>
                  {cartItems.map(item => <ProductLine key={item.itemId} item={item} />)}
                </ul>
              </section>

              <section aria-labelledby='payment-heading' className='overflow-hidden rounded-2xl border border-line bg-white shadow-sm'>
                <SectionHead id='payment-heading' number='3' title='Payment method' />
                <fieldset className='grid gap-3 p-4 sm:grid-cols-2 sm:gap-4 sm:p-7'>
                  <legend className='sr-only'>Choose how to pay</legend>
                  {[
                    {
                      value: 'cod',
                      title: 'Cash on delivery',
                      hint: 'Pay in cash when the order arrives',
                      Icon: FiTruck
                    },
                    {
                      value: 'razorpay',
                      title: 'Pay online',
                      hint: 'UPI, card, or netbanking via Razorpay',
                      Icon: FiCreditCard
                    }
                  ].map(option => {
                    const selected = paymentMethod === option.value
                    const Icon = option.Icon
                    return (
                      <label
                        key={option.value}
                        className={`relative flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-all has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-clay sm:p-5 ${
                          selected
                            ? 'border-ink bg-ivory ring-1 ring-ink'
                            : 'border-line hover:border-ink/50'
                        }`}
                      >
                        <input
                          type='radio'
                          name='paymentMethod'
                          value={option.value}
                          checked={selected}
                          onChange={() => setPaymentMethod(option.value)}
                          className='sr-only'
                        />
                        <div className='flex items-center justify-between gap-3'>
                          <span className={`grid size-8 place-items-center rounded-full ${selected ? 'bg-white' : 'bg-ivory'}`}>
                            <Icon aria-hidden='true' className='size-4' />
                          </span>
                          <span
                            aria-hidden='true'
                            className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${
                              selected ? 'border-ink bg-ink text-ivory' : 'border-ink/30 bg-white'
                            }`}
                          >
                            {selected && <FiCheck className='size-3' />}
                          </span>
                        </div>
                        <span className='text-[15px] font-semibold'>{option.title}</span>
                        <span className='text-xs leading-relaxed text-ink-soft'>{option.hint}</span>
                      </label>
                    )
                  })}
                </fieldset>
              </section>
              </div>

              <aside aria-labelledby='summary-heading' className='overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:sticky lg:top-28'>
                <SectionHead id='summary-heading' number='4' title='Order summary' />

                <div className='p-4 sm:p-7'>
                  {selectedAddress && (
                    <div className='mb-4 flex gap-3 border-b border-line pb-4 text-sm'>
                      <FiMapPin aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-clay' />
                      <p className='min-w-0 break-words leading-6'>
                        <span className='text-ink-soft'>Delivering to </span>
                        <strong className='font-semibold'>{selectedAddress.fullName}</strong>
                        <span className='block text-ink-soft'>
                          {selectedAddress.city}, {selectedAddress.state} {selectedAddress.postalCode}
                        </span>
                      </p>
                    </div>
                  )}

                  <dl className='rounded-xl bg-ivory p-4 text-sm'>
                    <div className='flex justify-between'>
                      <dt className='text-ink-soft'>Subtotal ({totalUnits} {totalUnits === 1 ? 'item' : 'items'})</dt>
                      <dd className='font-semibold tabular-nums'>{formatPrice(subtotalPaise / 100)}</dd>
                    </div>
                    <div className='mt-2 flex justify-between'>
                      <dt className='text-ink-soft'>Shipping</dt>
                      <dd className='tabular-nums'>{formatPrice(SHIPPING_FEE_PAISE / 100)}</dd>
                    </div>
                    <div className='mt-2 flex justify-between gap-4'>
                      <dt className='text-ink-soft'>Estimated delivery</dt>
                      <dd className='text-right'>
                        <span className='font-medium'>{formatEstimatedDelivery()}</span>
                        <span className='mt-0.5 block text-xs text-ink-soft'>
                          {ESTIMATED_DELIVERY_DAYS} days from order
                        </span>
                      </dd>
                    </div>
                    <div className='mt-4 flex items-baseline justify-between border-t border-line pt-4'>
                      <dt className='font-semibold'>Total</dt>
                      <dd className='font-display text-2xl font-semibold tabular-nums tracking-[-0.02em]'>
                        {total}
                      </dd>
                    </div>
                  </dl>

                  <p className='mt-4 text-xs leading-relaxed text-ink-soft'>
                    {paymentMethod === 'cod'
                      ? 'Your order will be created now. Pay cash on delivery.'
                      : 'Razorpay will open next. Your order is created only after payment succeeds.'}
                  </p>

                  <button
                    type='submit'
                    disabled={placeDisabled}
                    className='mt-5 hidden min-h-14 w-full items-center justify-between rounded-full bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors duration-300 hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex'
                  >
                    <span>{confirmLabel}</span>
                    <FiArrowRight aria-hidden='true' className='size-4' />
                  </button>

                  <div className='mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line pt-4'>
                    <p className='inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                      <FiLock aria-hidden='true' className='size-3' />
                      Secure checkout
                    </p>
                    <ul aria-hidden='true' className='flex flex-wrap items-center gap-2 text-ink-soft'>
                      {PAYMENT_ICONS.map((Icon, index) => (
                        <li key={index} className='flex'>
                          <Icon size={24} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </aside>

              {/* Mobile / tablet sticky bar — same submit action as the desktop button */}
              <div className='fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-[clamp(16px,4vw,32px)] py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden'>
                <div className='mx-auto flex max-w-[1180px] items-center gap-4'>
                  <div className='min-w-0 leading-tight'>
                    <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Total</p>
                    <p className='font-display text-xl font-semibold tabular-nums'>{total}</p>
                    <p className='truncate text-[10px] text-ink-soft'>Est. by {formatEstimatedDelivery()}</p>
                  </div>
                  <button
                    type='submit'
                    disabled={placeDisabled}
                    className='inline-flex min-h-12 flex-1 items-center justify-between rounded-full bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
                  >
                    <span>{confirmLabel}</span>
                    <FiArrowRight aria-hidden='true' className='size-4' />
                  </button>
                </div>
              </div>
            </form>
          )}
        </Container>
      </main>
      <Footer />
    </>
  )
}

export default PlaceOrder
