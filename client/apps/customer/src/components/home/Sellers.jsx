
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { A11y, Keyboard, Navigation, Scrollbar } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import 'swiper/css'
import 'swiper/css/scrollbar'
import { getFeaturedSellerGroups } from '@shared/api/products.api.js'
import { formatUsdPrice } from '@shared/utils/formatPrice.js'
import Container from '../common/Container.jsx'
import { Skeleton } from '../common/Skeleton.jsx'
import sellerPlaceholderImage from '@shared/assets/images/seller-placeholder.svg'
import { resizedImage } from '@shared/utils/image.js'

const getProductPrice = product =>
  product.pricePaise == null
    ? 'Price unavailable'
    : formatUsdPrice(product.pricePaise / 100)

const Sellers = () => {
  const [sellerGroups, setSellerGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [followedSellers, setFollowedSellers] = useState({})

  useEffect(() => {
    let active = true

    getFeaturedSellerGroups()
      .then(response => {
        if (active) setSellerGroups(response.data.data)
      })
      .catch(requestError => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load sellers.'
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

  return (
    <section
      id="brands"
      aria-labelledby="seller-list-title"
      className="home-section bg-ivory text-ink"
    >
      <Container>
        <header className="mb-8 grid gap-5 lg:grid-cols-[1fr_minmax(250px,380px)] lg:items-end lg:gap-10">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-clay">
              Featured storefronts
            </p>
            <h2
              id="seller-list-title"
              className="font-display text-[clamp(34px,5vw,64px)] font-semibold leading-[0.98] tracking-[-0.05em]"
            >
              Independent labels,{' '}
              <em className="font-editorial font-normal text-clay">
                one cart.
              </em>
            </h2>
          </div>
          <div className="flex flex-col gap-5 lg:items-end">
            <p className="max-w-[42ch] text-sm leading-relaxed text-ink-soft">
              Visit a label’s store to see its latest pieces, and discover
              independent style all in one place.
            </p>
            <div className="flex gap-2">
              <button
                id="seller-slider-prev"
                type="button"
                aria-label="Previous sellers"
                className="grid size-10 place-items-center rounded-full border border-ink text-ink transition-colors hover:bg-ink hover:text-ivory [&.swiper-button-disabled]:pointer-events-none [&.swiper-button-disabled]:opacity-30"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M19 12H5m7 7-7-7 7-7" />
                </svg>
              </button>
              <button
                id="seller-slider-next"
                type="button"
                aria-label="Next sellers"
                className="grid size-10 place-items-center rounded-full border border-ink text-ink transition-colors hover:bg-ink hover:text-ivory [&.swiper-button-disabled]:pointer-events-none [&.swiper-button-disabled]:opacity-30"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {loading ? (
          <div
            role="status"
            aria-label="Loading featured sellers"
            className="flex gap-6 overflow-hidden"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="w-[clamp(250px,24vw,340px)] shrink-0 max-[600px]:w-[72vw]"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-stone">
                  <Skeleton dark className="absolute inset-0" />
                  <div className="absolute inset-x-4 bottom-4 flex items-end gap-3">
                    <Skeleton dark className="size-10 shrink-0 rounded-full" />
                    <span className="flex-1">
                      <Skeleton dark className="h-5 w-32 max-w-full" />
                      <Skeleton dark className="mt-2 h-3 w-24 max-w-full" />
                    </span>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {Array.from({ length: 3 }, (_, productIndex) => (
                    <span key={productIndex}>
                      <Skeleton className="aspect-[4/5] w-full" />
                      <Skeleton className="mt-2 h-3 w-3/4" />
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <p className="py-10 text-center text-bad">
            {error}
          </p>
        ) : sellerGroups.length === 0 ? (
          <p className="py-10 text-center text-ink-soft">
            No sellers with published products are available right now.
          </p>
        ) : (
          <>
            <Swiper
              aria-label="Featured sellers"
              modules={[A11y, Keyboard, Navigation, Scrollbar]}
              slidesPerView={1.08}
              spaceBetween={16}
              watchOverflow
              keyboard={{ enabled: true, onlyInViewport: true }}
              a11y={{
                prevSlideMessage: 'Previous sellers',
                nextSlideMessage: 'Next sellers'
              }}
              navigation={{
                prevEl: '#seller-slider-prev',
                nextEl: '#seller-slider-next'
              }}
              scrollbar={{
                el: '#seller-slider-scrollbar',
                draggable: true
              }}
              breakpoints={{
                600: { slidesPerView: 2, spaceBetween: 20 },
                900: { slidesPerView: 3, spaceBetween: 24 },
                1200: { slidesPerView: 4, spaceBetween: 24 }
              }}
            >
              {sellerGroups.map(group => {
                const coverImage = group.products
                  .flatMap(product =>
                    Array.isArray(product.images) ? product.images : []
                  )
                  .find(image => image?.url)

                return (
                  <SwiperSlide key={group.seller._id} className="!h-auto">
                    <article className="h-full min-w-0">
                <div className="group relative aspect-[4/5] overflow-hidden bg-stone text-ivory">
                  <img loading='lazy'
                    src={resizedImage(coverImage?.url || sellerPlaceholderImage, 900)}
                    alt={
                      coverImage?.altText ||
                      `${group.products[0]?.title || 'Product'} by ${
                        group.seller.storeName || 'seller'
                      }`
                    }
                    onError={event => {
                      event.currentTarget.src = sellerPlaceholderImage
                    }}
                    className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10 to-ink/20"
                  />
                  {group.seller.storeSlug && (
                    <Link
                      to={`/sellers/${encodeURIComponent(group.seller.storeSlug)}`}
                      aria-label={`Visit ${group.seller.storeName || 'seller'} storefront`}
                      className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-ivory"
                    />
                  )}
                  {group.seller.storeAddress?.city && (
                    <p className="pointer-events-none absolute left-4 top-4 z-20 max-w-[60%] truncate text-[10px] font-semibold uppercase tracking-[0.16em]">
                      {group.seller.storeAddress.city}
                    </p>
                  )}
                  <button
                    type="button"
                    aria-pressed={Boolean(followedSellers[group.seller._id])}
                    onClick={() =>
                      setFollowedSellers(current => ({
                        ...current,
                        [group.seller._id]: !current[group.seller._id]
                      }))
                    }
                    className={`absolute right-4 top-3 z-30 rounded-full border border-ivory/70 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] backdrop-blur-sm transition-colors ${
                      followedSellers[group.seller._id]
                        ? 'bg-ivory text-ink'
                        : 'bg-ink/20 text-ivory hover:bg-ivory hover:text-ink'
                    }`}
                  >
                    {followedSellers[group.seller._id] ? 'Following' : 'Follow'}
                  </button>
                  <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex items-end gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ivory text-[11px] font-semibold uppercase text-ink">
                      {group.seller.storeName?.slice(0, 2) || 'OR'}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-xl font-semibold tracking-[-0.03em]">
                        {group.seller.storeName || 'Independent seller'}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-ivory/80">
                        {group.products[0]?.categories
                          ?.map(category => category.name)
                          .filter(Boolean)
                          .join(' · ') || 'Independent label'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {group.products.slice(0, 3).map(product => (
                    <Link
                      key={product._id || product.slug}
                      to={`/products/${product.slug}`}
                      aria-label={`View ${product.title}`}
                      className="group min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      <div className="aspect-[4/5] overflow-hidden bg-stone">
                        {product.images?.[0]?.url ? (
                          <img
                            src={resizedImage(product.images[0].url, 240)}
                            alt={product.images[0].altText || product.title}
                            loading="lazy"
                            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <img
                            src={sellerPlaceholderImage}
                            alt=""
                            loading="lazy"
                            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                      </div>
                      <p className="mt-1.5 truncate text-xs font-medium">
                        {getProductPrice(product)}
                      </p>
                    </Link>
                  ))}
                </div>

                <footer className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[10px] uppercase tracking-[0.1em] text-ink-soft">
                  <span>{group.products.length} pieces</span>
                  {group.seller.storeSlug ? (
                    <Link
                      to={`/sellers/${encodeURIComponent(group.seller.storeSlug)}`}
                      className="font-semibold text-ink transition-colors hover:text-clay"
                    >
                      Visit storefront →
                    </Link>
                  ) : (
                    <span>Independent label</span>
                  )}
                </footer>
                    </article>
                  </SwiperSlide>
                )
              })}
            </Swiper>
            <div
              id="seller-slider-scrollbar"
              className="swiper-scrollbar !relative !mt-8 !h-[2px] !w-full !rounded-none !bg-line [&_.swiper-scrollbar-drag]:!h-full [&_.swiper-scrollbar-drag]:!bg-ink [&.swiper-scrollbar-lock]:!hidden"
            />
          </>
        )}
      </Container>
    </section>
  )
}

export default Sellers
