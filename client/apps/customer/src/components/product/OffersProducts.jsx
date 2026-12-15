import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getFeaturedOffers } from '@shared/api/products.api.js'
import { formatUsdPrice } from '@shared/utils/formatPrice.js'
import Button from '../common/Button.jsx'
import Container from '../common/Container.jsx'
import { Skeleton, SkeletonImage } from '../common/Skeleton.jsx'
import { resizedImage } from '@shared/utils/image.js'

// A product is an offer when its own compare price is higher than its price
// (the product-level prices, not the variants)
const isOfferProduct = (product) => {
  const comparePrice = Number(product?.compareAtPricePaise);
  const price = Number(product?.pricePaise);

  return (
    product?.compareAtPricePaise != null &&
    Number.isFinite(comparePrice) &&
    Number.isFinite(price) &&
    price > 0 &&
    comparePrice > price
  );
};

const getDiscountPercent = (product) => {
  if (!isOfferProduct(product)) return 0;

  const comparePrice = Number(product.compareAtPricePaise);
  const price = Number(product.pricePaise);
  return Math.round(((comparePrice - price) / comparePrice) * 100);
};

const getCountdown = () => {
  const now = new Date()
  let end = new Date(now.getFullYear(), 11, 31, 23, 59, 59)

  if (end <= now) end = new Date(now.getFullYear() + 1, 11, 31, 23, 59, 59)

  const secondsLeft = Math.max(0, Math.floor((end - now) / 1000))

  return {
    days: Math.floor(secondsLeft / 86400),
    hours: Math.floor((secondsLeft % 86400) / 3600),
    minutes: Math.floor((secondsLeft % 3600) / 60),
    seconds: secondsLeft % 60
  }
}

const OffersProducts = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [countdown, setCountdown] = useState(getCountdown)

  useEffect(() => {
    let active = true

    getFeaturedOffers()
      .then(response => {
        if (active) setProducts(response.data.data)
      })
      .catch(requestError => {
        if (active) {
          setError(
            typeof requestError === 'string'
              ? requestError
              : requestError?.message || 'Unable to load offers.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const intervalId = window.setInterval(
      () => setCountdown(getCountdown()),
      1000
    )

    return () => window.clearInterval(intervalId)
  }, [])

  // Offers sorted by the highest compare price first
  const offerProducts = (Array.isArray(products) ? products : [])
    .filter(isOfferProduct)
    .sort(
      (first, second) =>
        Number(second.compareAtPricePaise) - Number(first.compareAtPricePaise),
    );
  const highestComparePriceProduct = offerProducts[0] || null;
  const otherProducts = offerProducts.slice(1, 4);
  const maxDiscount = offerProducts.reduce(
    (highest, product) => Math.max(highest, getDiscountPercent(product)),
    0,
  );

  const productLink = product => `/products/${product.slug}`
  const productImage = product => product.images?.[0]?.url || product.image
  const sellerName = product =>
    product.sellerName || product.seller?.storeName || product.seller?.name
  const formatPrice = pricePaise => formatUsdPrice(Number(pricePaise) / 100)

  return (
    <section
      id='offers'
      aria-labelledby='offers-title'
      className='home-section bg-ink text-ivory'
    >
      <Container>
        <header className='mb-8 grid items-end gap-8 border-b border-ivory/20 pb-8 lg:mb-12 lg:grid-cols-[1.3fr_1fr] lg:gap-16 lg:pb-12'>
          <div>
            <p className='mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory/70'>
              <span className='h-px w-8 bg-ivory/60' />
              Seasonal campaign · Ends 31 Dec
            </p>
            <h2
              id='offers-title'
              className='font-display text-[clamp(40px,5.6vw,84px)] font-semibold leading-none tracking-[-0.04em]'
            >
              The Winter Edit
              <span className='mt-3 block text-[0.56em] font-medium tracking-[-0.025em] text-ivory/55'>
                {loading ? (
                  'Selected pieces'
                ) : (
                  <>
                    Up to{' '}
                    <em className='font-editorial text-clay'>{maxDiscount}%</em>{' '}
                    off
                  </>
                )}
              </span>
            </h2>
          </div>
          <div className='max-w-[400px] lg:justify-self-end'>
            <p className='mb-6 text-[15px] leading-relaxed text-ivory/75'>
              Outerwear, knitwear and leather from independent labels — reduced
              for the season, while sizes last.
            </p>
            <Button
              link='#offer-products'
              label='Shop the edit'
              type='orange'
            />
          </div>
        </header>

        {loading ? (
          <div
            role='status'
            aria-label='Loading offers'
            className='grid gap-6 lg:h-[clamp(520px,36vw,600px)] lg:grid-cols-[7fr_5fr] lg:gap-7'
          >
            <div className='grid overflow-hidden sm:grid-cols-2 lg:grid-cols-[calc(clamp(520px,36vw,600px)*2/3)_minmax(0,1fr)]'>
              <Skeleton dark className='aspect-[2/3] w-full lg:aspect-auto lg:h-full' />
              <div className='flex flex-col justify-between gap-8 bg-ivory/5 p-6 sm:p-8'>
                <Skeleton dark className='h-2.5 w-32' />
                <div>
                  <Skeleton dark className='h-3 w-24' />
                  <Skeleton dark className='mt-4 h-8 w-4/5' />
                  <Skeleton dark className='mt-4 h-3 w-full' />
                  <Skeleton dark className='mt-2 h-3 w-2/3' />
                </div>
                <div>
                  <Skeleton dark className='h-7 w-28' />
                  <Skeleton dark className='mt-6 h-10 w-32' />
                </div>
              </div>
            </div>
            <div className='flex flex-col gap-5 lg:gap-6'>
              <Skeleton dark className='h-[146px] w-full' />
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  aria-hidden='true'
                  className='flex flex-1 items-center gap-4 border border-ivory/15 p-2.5 sm:p-4'
                >
                  <Skeleton dark className='aspect-[2/3] w-12 shrink-0 sm:w-16 lg:w-[72px]' />
                  <span className='min-w-0 flex-1'>
                    <Skeleton dark className='h-2.5 w-20' />
                    <Skeleton dark className='mt-2 h-4 w-3/4' />
                    <Skeleton dark className='mt-2 h-3 w-1/3' />
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <p role='alert' className='py-10 text-center text-red-300'>
            {error}
          </p>
        ) : !highestComparePriceProduct ? (
          <p className='py-10 text-center text-ivory/70'>
            No offers available right now.
          </p>
        ) : (
          <div
            id='offer-products'
            className='content-in grid gap-6 lg:h-[clamp(520px,36vw,600px)] lg:grid-cols-[7fr_5fr] lg:gap-7'
          >
            {/* Portrait photo (same 2:3 shape as the product images, so nothing is
                cut and there is no empty space) with the details beside it */}
            <article className='group grid min-w-0 overflow-hidden bg-stone text-ink sm:grid-cols-2 lg:grid-cols-[calc(clamp(520px,36vw,600px)*2/3)_minmax(0,1fr)]'>
              <Link
                to={productLink(highestComparePriceProduct)}
                aria-label={`Shop ${highestComparePriceProduct.title}`}
                className='relative block aspect-[2/3] w-full overflow-hidden lg:aspect-auto lg:h-full'
              >
                {productImage(highestComparePriceProduct) ? (
                  <SkeletonImage
                    fade={false}
                    src={resizedImage(productImage(highestComparePriceProduct), 1100)}
                    alt={highestComparePriceProduct.title}
                    loading='lazy'
                    className='absolute inset-0 h-full w-full object-cover object-top transition-transform duration-1000 group-hover:scale-105'
                  />
                ) : (
                  <span className='flex h-full items-center justify-center'>
                    No image available
                  </span>
                )}
                <span className='absolute left-4 top-4 bg-clay px-4 py-2 text-[15px] font-semibold text-ivory sm:left-5 sm:top-5'>
                  −{getDiscountPercent(highestComparePriceProduct)}%
                </span>
              </Link>

              <div className='flex min-w-0 flex-col justify-center bg-ivory p-6 text-ink sm:p-8 lg:p-[clamp(28px,3vw,48px)]'>
                <div className='flex items-center justify-between gap-3'>
                  <p className='inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                    <span className='size-1.5 rounded-full bg-clay' />
                    Biggest saving of the edit
                  </p>
                  <span className='shrink-0 rounded-full bg-clay/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-clay'>
                    Save {getDiscountPercent(highestComparePriceProduct)}%
                  </span>
                </div>

                <div className='mt-8 min-w-0'>
                  <small className='block truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-clay'>
                    {sellerName(highestComparePriceProduct)}
                  </small>
                  <Link
                    to={productLink(highestComparePriceProduct)}
                    className='mt-2 block font-display text-[clamp(28px,2.6vw,42px)] font-semibold leading-[1.02] tracking-[-0.04em] transition-colors hover:text-clay focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay'
                  >
                    {highestComparePriceProduct.title}
                  </Link>
                  {highestComparePriceProduct.description && (
                    <p className='mt-4 line-clamp-3 text-[14px] leading-relaxed text-ink-soft'>
                      {highestComparePriceProduct.description}
                    </p>
                  )}
                </div>

                <div className='mt-8 border-t border-ink/15 pt-5'>
                  <div className='flex flex-wrap items-end justify-between gap-5'>
                    <div>
                      <p className='flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums'>
                        <strong className='text-[clamp(26px,2.4vw,36px)] font-semibold leading-none'>
                          {formatPrice(highestComparePriceProduct.pricePaise)}
                        </strong>
                        <del className='text-[14px] text-ink-soft'>
                          {formatPrice(highestComparePriceProduct.compareAtPricePaise)}
                        </del>
                      </p>
                      <p className='mt-2 inline-flex rounded-full bg-clay/10 px-3 py-1 text-[11px] font-medium text-clay'>
                        You save{' '}
                        {formatPrice(
                          Number(highestComparePriceProduct.compareAtPricePaise) -
                            Number(highestComparePriceProduct.pricePaise)
                        )}
                      </p>
                    </div>
                    <Link
                      to={productLink(highestComparePriceProduct)}
                      className='inline-flex min-h-12 items-center justify-center gap-5 bg-ink px-5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'
                    >
                      Shop now
                      <span aria-hidden='true'>→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </article>

            <div className='flex min-h-0 min-w-0 flex-col gap-5 lg:gap-6'>
              <div className='border border-ivory/15 p-5 sm:p-6'>
                <p className='mb-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-clay'>
                  <span className='size-2 rounded-full bg-clay' />
                  Offer ends in
                </p>
                <div
                  aria-label={`${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes remaining`}
                  className='grid grid-cols-4'
                >
                  {[
                    ['days', 'Days'],
                    ['hours', 'Hours'],
                    ['minutes', 'Mins'],
                    ['seconds', 'Secs']
                  ].map(([unit, label], index) => (
                    <div
                      key={unit}
                      className={`min-w-0 ${
                        index ? 'border-l border-ivory/15 pl-3 sm:pl-5' : ''
                      }`}
                    >
                      <b className='block text-[clamp(28px,3vw,42px)] font-semibold leading-none tabular-nums'>
                        {String(countdown[unit]).padStart(2, '0')}
                      </b>
                      <span className='mt-2 block text-[9px] uppercase tracking-[0.12em] text-ivory/55 sm:text-[10px]'>
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <ul className='flex min-h-0 min-w-0 flex-1 flex-col gap-2 sm:gap-0'>
                {otherProducts.map(product => {
                  return (
                    <li
                      key={product._id || product.id || product.slug}
                      className='grid min-h-[88px] min-w-0 grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 border border-ivory/15 p-2.5 max-[360px]:grid-cols-[44px_minmax(0,1fr)_auto] sm:min-h-0 sm:flex-1 sm:grid-cols-[64px_minmax(0,1fr)_auto] sm:gap-4 sm:p-4 lg:grid-cols-[72px_minmax(0,1fr)_auto]'
                    >
                      <Link
                        to={productLink(product)}
                        aria-label={`Shop ${product.title}`}
                        className='relative aspect-[2/3] w-12 shrink-0 overflow-hidden bg-stone max-[360px]:w-11 sm:w-16 lg:w-[72px]'
                      >
                        {productImage(product) && (
                          <SkeletonImage
                            src={resizedImage(productImage(product), 600)}
                            alt=''
                            loading='lazy'
                            className='h-full w-full object-cover object-top'
                          />
                        )}
                      </Link>
                      <div className='min-w-0 flex-1'>
                        <small className='block truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-clay'>
                          {sellerName(product)}
                        </small>
                        <Link
                          to={productLink(product)}
                          className='mt-1 block truncate text-[14px] font-medium text-ivory sm:text-[15px]'
                        >
                          {product.title}
                        </Link>
                        <p className='mt-1 text-[12px] tabular-nums sm:text-[13px]'>
                          <del className='mr-1 text-ivory/50 sm:mr-2'>
                            {formatPrice(product.compareAtPricePaise)}
                          </del>
                          <strong>{formatPrice(product.pricePaise)}</strong>
                        </p>
                      </div>
                      <Link
                        to={productLink(product)}
                        aria-label={`View ${product.title}`}
                        className='justify-self-end whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.1em] text-ivory underline decoration-ivory/50 underline-offset-4 transition-colors hover:text-clay hover:decoration-clay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory sm:text-[11px]'
                      >
                        View
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        )}
      </Container>
    </section>
  )
}

export default OffersProducts
