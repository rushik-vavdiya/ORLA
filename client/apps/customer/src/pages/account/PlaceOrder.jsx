import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  FiAlertCircle,
  FiArrowRight,
  FiBriefcase,
  FiCheck,
  FiChevronDown,
  FiHome,
  FiLock,
  FiMapPin,
  FiPlus,
  FiRotateCcw,
  FiShield,
  FiShoppingBag,
  FiTruck
} from 'react-icons/fi'
import { FaCcAmex, FaCcMastercard, FaCcVisa } from 'react-icons/fa6'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Container from '../../components/common/Container.jsx'
import AddressForm from '../../components/account/AddressForm.jsx'
import { formatPrice } from '@shared/utils/formatPrice.js'
import useCurrency from '@shared/utils/useCurrency.js'
import { formatEstimatedDelivery } from '@shared/utils/delivery.js'
import { getSwatchColor, isLightColor } from '@shared/utils/colorSwatch.js'
import { getAddressesThunk } from '@shared/redux/thunks/address.thunk.js'
import { getCartThunk } from '@shared/redux/thunks/cart.thunk.js'
import { createOrderThunk } from '@shared/redux/thunks/orders.thunk.js'
import { setPlacedOrder } from '@shared/redux/slices/orders.slice.js'
import { resizedImage } from '@shared/utils/image.js'
import { payCheckoutWithRazorpay } from '@shared/utils/payOrder.js'

const SHIPPING_FEE_PAISE = 6000 // ₹60, the same as the server charges
const ADDRESSES_SHOWN = 3

const labelIcons = { home: FiHome, work: FiBriefcase, other: FiMapPin }

const cardClass = 'overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(var(--ink-rgb),0.04)]'

// Bag → Checkout → Done
const Steps = ({ placed }) => {
  const steps = [
    { label: 'Bag', done: true },
    { label: 'Checkout', done: placed, current: !placed },
    { label: 'Done', done: placed }
  ]

  return (
    <ol className='flex items-center gap-2 text-xs sm:gap-3'>
      {steps.map((step, index) => (
        <li key={step.label} className='flex items-center gap-2 sm:gap-3'>
          <span className='flex items-center gap-2'>
            <span
              className={`grid size-6 place-items-center rounded-full text-[11px] font-semibold ${
                step.done ? 'bg-ink text-ivory' : step.current ? 'bg-clay text-white ring-4 ring-clay/15' : 'border border-line bg-white text-ink-soft'
              }`}
            >
              {step.done ? <FiCheck aria-hidden='true' className='size-3.5' /> : index + 1}
            </span>
            <span className={step.done || step.current ? 'font-semibold text-ink' : 'text-ink-soft'}>{step.label}</span>
          </span>
          {index < steps.length - 1 && <span aria-hidden='true' className={`h-px w-6 sm:w-12 ${step.done ? 'bg-ink' : 'bg-line'}`} />}
        </li>
      ))}
    </ol>
  )
}

// One step of the checkout. All steps sit in one panel, split by thin lines.
const Step = ({ id, number, title, action, children }) => (
  <section aria-labelledby={id} className='px-5 py-6 sm:px-8 sm:py-7'>
    <div className='mb-4 flex items-center justify-between gap-4'>
      <h2 id={id} className='flex items-center gap-3'>
        <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>{number}</span>
        <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>{title}</span>
      </h2>
      {action}
    </div>
    {children}
  </section>
)

// Small round radio mark, filled in clay when picked
const RadioMark = ({ checked }) => (
  <span
    aria-hidden='true'
    className={`grid size-[18px] shrink-0 place-items-center rounded-full border transition-colors ${checked ? 'border-clay bg-clay' : 'border-ink/30 bg-white'}`}
  >
    {checked && <span className='size-1.5 rounded-full bg-white' />}
  </span>
)

// The rows of one choice share a single border, like a list
const groupClass = 'overflow-hidden rounded-xl border border-line divide-y divide-line'

const optionClass = selected =>
  `relative flex cursor-pointer gap-3.5 px-4 py-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-clay ${
    selected ? 'bg-clay/[0.05]' : 'bg-white hover:bg-ivory/60'
  }`

// Thin clay bar on the left of the picked row
const PickedBar = ({ show }) => (show ? <span aria-hidden='true' className='absolute inset-y-0 left-0 w-[3px] bg-clay' /> : null)

// "Chalk/10" -> color dot + "Chalk · 10"
const VariantLine = ({ name }) => {
  if (!name) return null
  const parts = name.split('/').map(part => part.trim()).filter(Boolean)
  const swatch = parts.length > 1 ? getSwatchColor(parts[0]) : null

  return (
    <p className='mt-0.5 flex items-center gap-1.5 text-xs text-ink-soft'>
      {swatch && (
        <span
          aria-hidden='true'
          style={{ backgroundColor: swatch }}
          className={`size-2.5 shrink-0 rounded-full ${isLightColor(swatch) ? 'border border-line' : ''}`}
        />
      )}
      <span className='truncate'>{parts.join(' · ')}</span>
    </p>
  )
}

// One bag line in the summary: photo with quantity, name, option and price
const SummaryItem = ({ item }) => {
  const lowStock = item.trackInventory && item.available && item.stockQuantity <= 5

  return (
    <li className='flex gap-3.5 py-3.5 first:pt-0 last:pb-0'>
      <Link to={`/products/${item.slug}`} className='relative block h-20 w-16 shrink-0 rounded-lg bg-stone/50'>
        {item.image && (
          <img src={resizedImage(item.image, 160)} alt={item.title} loading='lazy' className='size-full rounded-lg object-cover' />
        )}
        <span className='absolute -right-2 -top-2 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-semibold leading-5 text-ivory'>
          {item.quantity}
        </span>
      </Link>
      <div className='min-w-0 flex-1'>
        <div className='flex items-start justify-between gap-3'>
          <Link to={`/products/${item.slug}`} className='line-clamp-2 text-sm font-semibold leading-snug transition-colors hover:text-clay'>
            {item.title}
          </Link>
          <span className='shrink-0 text-sm font-semibold tabular-nums'>{formatPrice((item.pricePaise * item.quantity) / 100)}</span>
        </div>
        <VariantLine name={item.name} />
        {item.quantity > 1 && (
          <p className='mt-0.5 text-xs tabular-nums text-ink-soft'>{formatPrice(item.pricePaise / 100)} each</p>
        )}
        {!item.available ? (
          <p className='mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-bad'>
            <FiAlertCircle aria-hidden='true' className='size-3.5' />
            {item.stockQuantity > 0 ? `Only ${item.stockQuantity} left. Lower the quantity in your bag.` : 'Sold out. Remove it from your bag.'}
          </p>
        ) : lowStock ? (
          <p className='mt-1.5 text-xs font-semibold text-warn'>Only {item.stockQuantity} left</p>
        ) : null}
      </div>
    </li>
  )
}

// Shown after the order is placed, in place of the checkout form
const Confirmation = ({ order, address, userName }) => {
  const paidOnline = order.paymentMethod === 'razorpay' || order.paymentStatus === 'paid'
  const shipTo = order.shippingAddress || address
  const firstName = (userName || '').split(' ')[0]

  return (
    <section role='status' className={`${cardClass} mx-auto w-full max-w-2xl text-center`}>
      <div className='px-6 pb-8 pt-10 sm:px-10'>
        <span className='mx-auto grid size-16 place-items-center rounded-full bg-ok/10 ring-8 ring-ok/5'>
          <FiCheck aria-hidden='true' className='size-8 text-ok' strokeWidth={2.5} />
        </span>
        <h2 className='mt-6 font-display text-[clamp(26px,3.4vw,38px)] font-semibold leading-tight tracking-[-0.03em]'>
          Thank you{firstName ? `, ${firstName}` : ''}!
        </h2>
        <p className='mt-2 text-sm text-ink-soft'>
          Order <strong className='font-semibold text-ink'>{order.orderNumber}</strong> is confirmed.
        </p>
      </div>

      <dl className='grid border-t border-line text-left sm:grid-cols-3'>
        <div className='border-b border-line px-6 py-4 sm:border-b-0 sm:border-r'>
          <dt className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Payment</dt>
          <dd className='mt-1 text-sm font-semibold'>{paidOnline ? 'Paid online' : 'Cash on delivery'}</dd>
          {order.totalPaise != null && (
            <dd className='text-xs text-ink-soft'>
              {paidOnline ? 'Received' : 'Pay'} {formatPrice(order.totalPaise / 100, 'INR')}
            </dd>
          )}
        </div>
        <div className='border-b border-line px-6 py-4 sm:border-b-0 sm:border-r'>
          <dt className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Delivering to</dt>
          <dd className='mt-1 truncate text-sm font-semibold'>{shipTo?.fullName || '—'}</dd>
          {shipTo && <dd className='truncate text-xs text-ink-soft'>{shipTo.city}, {shipTo.postalCode}</dd>}
        </div>
        <div className='px-6 py-4'>
          <dt className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Arrives by</dt>
          <dd className='mt-1 text-sm font-semibold'>{formatEstimatedDelivery()}</dd>
          <dd className='text-xs text-ink-soft'>Standard delivery</dd>
        </div>
      </dl>

      <div className='flex flex-col gap-3 border-t border-line bg-ivory/50 px-6 py-5 sm:flex-row sm:justify-center'>
        <Link
          to={order._id ? `/profile/orders/${order._id}` : '/profile/orders'}
          className='inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
        >
          View order
          <FiArrowRight aria-hidden='true' className='size-4' />
        </Link>
        <Link
          to='/collection'
          className='inline-flex min-h-12 items-center justify-center rounded-full border border-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
        >
          Continue shopping
        </Link>
      </div>
    </section>
  )
}

const PlaceOrder = () => {
  const dispatch = useDispatch()
  const currency = useCurrency()
  const user = useSelector(state => state.auth.user)
  const { items: cartItems, subtotalPaise, loading: cartLoading, error: cartError } =
    useSelector(state => state.cart)
  const { items: addresses, loading: addressLoading, error: addressError } =
    useSelector(state => state.address)
  const orderLoading = useSelector(state => state.orders.loading)
  // Only the order placed during this visit. The shared store also holds the last
  // order placed or opened elsewhere, which must not show up as "just placed".
  const [order, setOrder] = useState(null)
  const [pickedAddressId, setSelectedAddressId] = useState('')
  const [showAllAddresses, setShowAllAddresses] = useState(false)
  // Ids of the addresses that existed when the form opened, to spot the new one
  const [addingFrom, setAddingFrom] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('cod') // cod | razorpay
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    dispatch(getAddressesThunk())
    dispatch(getCartThunk())
  }, [dispatch])

  // The address the shopper picked, else their default (or first) one
  const selectedAddressId = addresses.some(address => address._id === pickedAddressId)
    ? pickedAddressId
    : (addresses.find(address => address.isDefault) || addresses[0])?._id || ''

  const openAddressForm = () => setAddingFrom(addresses.map(address => address._id))

  // Saved: close the form and deliver to the address just added
  const handleAddressSaved = freshList => {
    const added = (freshList || []).find(address => !addingFrom?.includes(address._id))
    if (added) setSelectedAddressId(added._id)
    setAddingFrom(null)
  }

  const handleSubmit = async () => {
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
        setOrder(result.payload)
        dispatch(getCartThunk())
        return
      }

      // Online: Razorpay first, then the server creates the order
      const result = await payCheckoutWithRazorpay(selectedAddressId, {
        name: user?.name,
        email: user?.email
      })
      if (result?.order) {
        dispatch(setPlacedOrder(result.order))
        setOrder(result.order)
      }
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
  const totalPaise = subtotalPaise + SHIPPING_FEE_PAISE
  const total = formatPrice(totalPaise / 100)
  // Razorpay and cash on delivery are always in rupees
  const totalInRupees = formatPrice(totalPaise / 100, 'INR')
  const totalUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const unavailable = cartItems.some(item => !item.available)
  const selectedAddress = addresses.find(address => address._id === selectedAddressId)
  const placeDisabled = submitting || orderLoading || !selectedAddressId || unavailable

  // The selected address always stays in view, even when the list is folded
  const shownAddresses = showAllAddresses
    ? addresses
    : addresses.filter((address, index) => index < ADDRESSES_SHOWN || address._id === selectedAddressId)

  const buttonLabel = submitting || orderLoading
    ? paymentMethod === 'cod' ? 'Placing order…' : 'Opening secure payment…'
    : paymentMethod === 'cod' ? `Place order · ${total}` : `Pay ${total}`

  const error = cartError || addressError || submitError

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main' className='min-h-[70vh] bg-ivory pb-32 lg:pb-24'>
        <div className='border-b border-line bg-white'>
          <Container size='narrow' className='flex flex-col gap-5 py-7 sm:flex-row sm:items-end sm:justify-between sm:py-10'>
            <div>
              <p className='mb-2 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
                <span className='h-px w-8 bg-clay' />
                Secure checkout
              </p>
              <h1 className='font-display text-[clamp(30px,4vw,48px)] font-semibold leading-none tracking-[-0.045em]'>
                {order ? 'Order placed' : 'Checkout'}
                <span className='text-clay'>.</span>
              </h1>
            </div>
            <Steps placed={Boolean(order)} />
          </Container>
        </div>

        <Container size='narrow' className='mt-6 grid gap-5 sm:mt-10'>
          {order && <Confirmation order={order} address={selectedAddress} userName={user?.name} />}

          {error && !order && (
            <p role='alert' className='flex items-start gap-2 rounded-xl border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
              <FiAlertCircle aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
              {error}
            </p>
          )}

          {loading && cartItems.length === 0 && !order && (
            <div role='status' className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]'>
              <div className='grid gap-5'>
                {[0, 1, 2].map(key => (
                  <div key={key} className='h-40 animate-pulse rounded-2xl border border-line bg-white' aria-hidden='true' />
                ))}
              </div>
              <div className='h-96 animate-pulse rounded-2xl border border-line bg-white' aria-hidden='true' />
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

          {!loading && cartItems.length > 0 && !order && (
            // Not a <form>: the address form can open inside it, and forms cannot be nested
            <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-8'>
              <div className={`${cardClass} min-w-0 divide-y divide-line`}>
                {/* 1. Contact */}
                <Step
                  id='contact-heading'
                  number='1'
                  title='Contact'
                  action={
                    <span className='inline-flex items-center gap-1 text-xs text-ink-soft'>
                      <FiCheck aria-hidden='true' className='size-3.5 text-ok' />
                      Signed in
                    </span>
                  }
                >
                  <p className='text-sm'>
                    <span className='font-semibold'>{user?.name || 'Your account'}</span>
                    {user?.email && <span className='text-ink-soft'> · {user.email}</span>}
                  </p>
                </Step>

                {/* 2. Address */}
                <Step
                  id='delivery-heading'
                  number='2'
                  title='Delivery address'
                  action={addresses.length > 0 && !addingFrom && (
                    <button type='button' onClick={openAddressForm} className='inline-flex items-center gap-1 text-sm font-medium text-clay transition-colors hover:text-ink'>
                      <FiPlus aria-hidden='true' className='size-4' />
                      Add new
                    </button>
                  )}
                >
                  {addingFrom ? (
                    <AddressForm onDone={handleAddressSaved} onCancel={() => setAddingFrom(null)} />
                  ) : addresses.length === 0 ? (
                    <button
                      type='button'
                      onClick={openAddressForm}
                      className='flex w-full items-center gap-4 rounded-xl border border-dashed border-ink/25 px-4 py-5 text-left transition-colors hover:border-clay hover:bg-clay/[0.03]'
                    >
                      <span className='grid size-10 shrink-0 place-items-center rounded-full bg-ivory text-clay'>
                        <FiPlus aria-hidden='true' className='size-5' />
                      </span>
                      <span className='min-w-0'>
                        <span className='block text-sm font-semibold'>Add a delivery address</span>
                        <span className='block text-xs text-ink-soft'>Saved to your account for next time</span>
                      </span>
                    </button>
                  ) : (
                    <fieldset>
                      <legend className='sr-only'>Choose a delivery address</legend>
                      <div className={groupClass}>
                        {shownAddresses.map(address => {
                          const selected = selectedAddressId === address._id
                          const Icon = labelIcons[address.label] || FiMapPin

                          return (
                            <label key={address._id} className={optionClass(selected)}>
                              <PickedBar show={selected} />
                              <input
                                type='radio'
                                name='addressId'
                                value={address._id}
                                checked={selected}
                                onChange={() => setSelectedAddressId(address._id)}
                                className='sr-only'
                              />
                              <span className='pt-0.5'><RadioMark checked={selected} /></span>
                              <div className='min-w-0 flex-1'>
                                <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                                  <span className='text-sm font-semibold'>{address.fullName}</span>
                                  <span className='inline-flex items-center gap-1 text-xs capitalize text-ink-soft'>
                                    <Icon aria-hidden='true' className='size-3' />
                                    {address.label}
                                  </span>
                                  {address.isDefault && (
                                    <span className='rounded-full bg-ivory px-2 py-px text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-soft'>Default</span>
                                  )}
                                </div>
                                <address className='mt-1 break-words text-[13px] not-italic leading-relaxed text-ink-soft'>
                                  {address.addressLine1}
                                  {address.addressLine2 && <>, {address.addressLine2}</>}, {address.city}, {address.state} {address.postalCode}
                                  {address.phone && <> · {address.phone}</>}
                                </address>
                              </div>
                            </label>
                          )
                        })}
                      </div>
                      {addresses.length > ADDRESSES_SHOWN && (
                        <button
                          type='button'
                          onClick={() => setShowAllAddresses(current => !current)}
                          aria-expanded={showAllAddresses}
                          className='mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-ink'
                        >
                          {showAllAddresses ? 'Show fewer' : `Show all ${addresses.length} addresses`}
                          <FiChevronDown aria-hidden='true' className={`size-4 transition-transform ${showAllAddresses ? 'rotate-180' : ''}`} />
                        </button>
                      )}
                    </fieldset>
                  )}
                </Step>

                {/* 3. Delivery: one option, so shown as a plain line */}
                <Step id='shipping-heading' number='3' title='Delivery'>
                  <div className='flex items-center gap-3.5 rounded-xl bg-ivory/70 px-4 py-3.5'>
                    <FiTruck aria-hidden='true' className='size-5 shrink-0 text-clay' />
                    <p className='min-w-0 flex-1 text-sm'>
                      <span className='font-semibold'>Standard delivery</span>
                      <span className='text-ink-soft'> · arrives by {formatEstimatedDelivery()}</span>
                    </p>
                    <span className='text-sm font-semibold tabular-nums'>{formatPrice(SHIPPING_FEE_PAISE / 100)}</span>
                  </div>
                </Step>

                {/* 4. Payment */}
                <Step id='payment-heading' number='4' title='Payment'>
                  <fieldset>
                    <legend className='sr-only'>Choose how to pay</legend>
                    <div className={groupClass}>
                      <label className={`${optionClass(paymentMethod === 'cod')} flex-col !gap-0`}>
                        <PickedBar show={paymentMethod === 'cod'} />
                        <input
                          type='radio'
                          name='paymentMethod'
                          value='cod'
                          checked={paymentMethod === 'cod'}
                          onChange={() => setPaymentMethod('cod')}
                          className='sr-only'
                        />
                        <div className='flex items-center gap-3.5'>
                          <RadioMark checked={paymentMethod === 'cod'} />
                          <div className='min-w-0 flex-1'>
                            <p className='text-sm font-semibold'>Cash on delivery</p>
                            <p className='text-xs text-ink-soft'>Pay in cash when your order arrives</p>
                          </div>
                        </div>
                        {paymentMethod === 'cod' && (
                          <p className='ml-8 mt-2.5 text-xs leading-relaxed text-ink-soft'>
                            Please keep <strong className='font-semibold text-ink'>{totalInRupees}</strong> ready for the delivery partner.
                          </p>
                        )}
                      </label>

                      <label className={`${optionClass(paymentMethod === 'razorpay')} flex-col !gap-0`}>
                        <PickedBar show={paymentMethod === 'razorpay'} />
                        <input
                          type='radio'
                          name='paymentMethod'
                          value='razorpay'
                          checked={paymentMethod === 'razorpay'}
                          onChange={() => setPaymentMethod('razorpay')}
                          className='sr-only'
                        />
                        <div className='flex items-center gap-3.5'>
                          <RadioMark checked={paymentMethod === 'razorpay'} />
                          <div className='min-w-0 flex-1'>
                            <p className='text-sm font-semibold'>Pay online</p>
                            <p className='text-xs text-ink-soft'>UPI, cards, netbanking and wallets</p>
                          </div>
                          <span aria-hidden='true' className='hidden items-center gap-1 text-ink-soft/80 sm:flex'>
                            <span className='rounded border border-line px-1 py-px text-[9px] font-bold tracking-wide text-ink-soft'>UPI</span>
                            <FaCcVisa size={22} />
                            <FaCcMastercard size={22} />
                            <FaCcAmex size={22} />
                          </span>
                        </div>
                        {paymentMethod === 'razorpay' && (
                          <p className='ml-8 mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft'>
                            <FiLock aria-hidden='true' className='mt-0.5 size-3 shrink-0 text-ok' />
                            A secure Razorpay window opens next. Your order is placed only after the payment succeeds.
                          </p>
                        )}
                      </label>
                    </div>
                  </fieldset>
                </Step>
              </div>

              {/* Order summary: stays just under the navbar while the steps scroll. It never grows
                  taller than the window; when space is short only the item list scrolls, so the
                  total and the button stay in view. */}
              <aside
                aria-labelledby='summary-heading'
                className={`${cardClass} lg:sticky lg:top-24 lg:flex lg:max-h-[calc(100dvh-7.5rem)] lg:flex-col`}
              >
                <div className='flex shrink-0 items-baseline justify-between gap-4 border-b border-line px-5 py-4 sm:px-6'>
                  <h2 id='summary-heading' className='font-display text-lg font-semibold tracking-[-0.02em]'>Order summary</h2>
                  <span className='text-sm text-ink-soft'>{totalUnits} {totalUnits === 1 ? 'item' : 'items'}</span>
                </div>

                <ul className='max-h-[340px] min-h-0 divide-y divide-line overflow-y-auto px-5 py-4 sm:px-6'>
                  {cartItems.map(item => <SummaryItem key={item.itemId} item={item} />)}
                </ul>

                <div className='shrink-0 border-t border-line px-5 py-5 sm:px-6'>
                  <dl className='grid gap-2.5 text-sm'>
                    <div className='flex justify-between'>
                      <dt className='text-ink-soft'>Subtotal</dt>
                      <dd className='tabular-nums'>{formatPrice(subtotalPaise / 100)}</dd>
                    </div>
                    <div className='flex justify-between'>
                      <dt className='text-ink-soft'>Delivery</dt>
                      <dd className='tabular-nums'>{formatPrice(SHIPPING_FEE_PAISE / 100)}</dd>
                    </div>
                    <div className='mt-2 flex items-baseline justify-between border-t border-line pt-4'>
                      <dt className='font-semibold'>Total</dt>
                      <dd className='text-right'>
                        <span className='font-display text-2xl font-semibold tabular-nums tracking-[-0.02em]'>{total}</span>
                        {currency !== 'INR' && (
                          <span className='block text-xs text-ink-soft'>Charged as {totalInRupees}</span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  {selectedAddress && (
                    <p className='mt-4 flex items-start gap-2 rounded-lg bg-ivory px-3 py-2.5 text-xs leading-relaxed text-ink-soft'>
                      <FiMapPin aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-clay' />
                      <span className='min-w-0'>
                        To <strong className='font-semibold text-ink'>{selectedAddress.fullName}</strong>, {selectedAddress.city} {selectedAddress.postalCode} · by {formatEstimatedDelivery()}
                      </span>
                    </p>
                  )}

                  {unavailable && (
                    <p role='alert' className='mt-4 flex items-start gap-2 rounded-lg border border-bad/30 bg-bad/5 px-3 py-2.5 text-xs text-bad'>
                      <FiAlertCircle aria-hidden='true' className='mt-0.5 size-3.5 shrink-0' />
                      Some items do not have enough stock. Open your bag at the top of the page to change the quantity.
                    </p>
                  )}

                  <button
                    type='button'
                    onClick={handleSubmit}
                    disabled={placeDisabled}
                    className='mt-5 hidden min-h-14 w-full items-center justify-center gap-2.5 rounded-full bg-ink px-7 text-[12px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors duration-300 hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex'
                  >
                    <FiLock aria-hidden='true' className='size-4' />
                    <span className='tabular-nums'>{buttonLabel}</span>
                  </button>

                  <p className='mt-3 hidden text-center text-[11px] text-ink-soft lg:block'>
                    By placing your order you agree to our{' '}
                    <Link to='/terms' className='underline underline-offset-2 hover:text-ink'>terms</Link>.
                  </p>
                </div>

                <ul className='grid shrink-0 grid-cols-3 border-t border-line bg-ivory/50 text-center text-[11px] text-ink-soft'>
                  <li className='flex flex-col items-center gap-1 px-2 py-3'>
                    <FiShield aria-hidden='true' className='size-4 text-ink' />
                    Secure payment
                  </li>
                  <li className='flex flex-col items-center gap-1 border-x border-line px-2 py-3'>
                    <FiRotateCcw aria-hidden='true' className='size-4 text-ink' />
                    Easy returns
                  </li>
                  <li className='flex flex-col items-center gap-1 px-2 py-3'>
                    <FiTruck aria-hidden='true' className='size-4 text-ink' />
                    Tracked delivery
                  </li>
                </ul>
              </aside>

              {/* Phones and tablets: total and the same button, always in reach */}
              <div className='fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-[clamp(16px,4vw,32px)] py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden'>
                <div className='mx-auto flex max-w-[1180px] items-center gap-4'>
                  <div className='min-w-0 leading-tight'>
                    <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Total</p>
                    <p className='font-display text-xl font-semibold tabular-nums'>{total}</p>
                    <p className='truncate text-[10px] text-ink-soft'>
                      {currency !== 'INR' ? `Charged as ${totalInRupees}` : `By ${formatEstimatedDelivery()}`}
                    </p>
                  </div>
                  <button
                    type='button'
                    onClick={handleSubmit}
                    disabled={placeDisabled}
                    className='inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
                  >
                    <FiLock aria-hidden='true' className='size-3.5' />
                    <span className='truncate'>{paymentMethod === 'cod' ? (submitting || orderLoading ? 'Placing order…' : 'Place order') : (submitting ? 'Opening…' : 'Pay now')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </>
  )
}

export default PlaceOrder
