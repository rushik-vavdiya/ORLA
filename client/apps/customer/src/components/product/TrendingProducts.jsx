import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getFeaturedProducts } from '@shared/api/products.api.js'
import { formatPrice } from '@shared/utils/formatPrice.js'
import { useSwiper } from '../../hooks/useSwiper.js'
import Container from '../common/Container.jsx'
import { Skeleton, SkeletonImage, SkeletonOverlay } from '../common/Skeleton.jsx'
import ProductHeading from './ProductHeading.jsx'
import { resizedImage } from '@shared/utils/image.js'

const VISIBLE_ROWS = 4

const TrendingProducts = () => {
  const swiper = useSwiper()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeProductIndex, setActiveProductIndex] = useState(0)
  const swiperRef = useRef(null)
  // Ids of the large photos that have finished loading
  const [loadedImages, setLoadedImages] = useState(() => new Set())
  // The newest women's and men's product of every seller
  const featuredProducts = products
  const activeProduct = featuredProducts[activeProductIndex]

  useEffect(() => {
    let active = true

    getFeaturedProducts()
      .then(response => {
        if (active) {
          setProducts(response.data.data || [])
        }
      })
      .catch(requestError => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load featured products.'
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

  // Keep the auto-selected product inside the 4 visible slides
  useEffect(() => {
    const swiper = swiperRef.current
    if (!swiper || swiper.destroyed) return

    const first = swiper.activeIndex
    if (activeProductIndex < first || activeProductIndex >= first + VISIBLE_ROWS) {
      swiper.slideTo(
        Math.min(activeProductIndex, Math.max(featuredProducts.length - VISIBLE_ROWS, 0))
      )
    }
  }, [activeProductIndex, featuredProducts.length])

  useEffect(() => {
    if (featuredProducts.length < 2) {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      setActiveProductIndex(index => (index + 1) % featuredProducts.length)
    }, 3000)

    return () => window.clearInterval(intervalId)
  }, [featuredProducts.length])

  return (
    <section
      id='featured-products'
      aria-labelledby='featured-products-title'
      className='home-section bg-stone'
    >
      <Container className='grid items-center gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-0'>
        {/* Portrait frame sized to match the product list; images are never cropped */}
        <div className='relative mx-auto grid aspect-[2/3] w-full max-w-[460px] overflow-hidden bg-stone lg:mx-0 lg:w-[clamp(340px,34vw,470px)] lg:max-w-none'>
          <SkeletonOverlay
            show={loading || Boolean(activeProduct && !loadedImages.has(String(activeProduct._id)))}
          />
          {featuredProducts.map(product => {
            const image = product.images?.[0]?.url || product.image

            return image ? (
              <img
                key={product._id || product.id || product.slug}
                src={resizedImage(image, 1000)}
                srcSet={`${resizedImage(image, 600)} 600w, ${resizedImage(image, 1000)} 1000w`}
                sizes='(min-width: 1024px) 470px, 460px'
                alt=''
                aria-hidden='true'
                loading='lazy'
                onLoad={() =>
                  setLoadedImages(current => new Set(current).add(String(product._id)))
                }
                className={`col-start-1 row-start-1 block h-full w-full object-contain transition-opacity duration-700 ease-[cubic-bezier(.22,.61,.36,1)] ${
                  product === activeProduct
                    ? 'opacity-100'
                    : 'opacity-0'
                }`}
              />
            ) : null
          })}
        </div>

        <div className='flex min-w-0 flex-col justify-center lg:pl-[clamp(32px,5vw,88px)]'>
          <header className='mb-8 sm:mb-10'>
            <ProductHeading
              eyebrow='A considered selection from independent labels'
              id='featured-products-title'
              title='The ORLA'
              accent='edit'
              titleClassName='text-[clamp(38px,4.5vw,68px)] tracking-[-0.04em]'
              accentClassName=''
            />
          </header>

          {loading ? (
            <ul
              role='status'
              aria-label='Loading featured products'
              className='border-b border-ink/20'
            >
              {Array.from({ length: VISIBLE_ROWS }, (_, index) => (
                <li
                  key={index}
                  aria-hidden='true'
                  className='grid grid-cols-[18px_52px_minmax(0,1fr)_auto] items-center gap-2 border-t border-ink/20 px-1 py-3 sm:grid-cols-[32px_80px_minmax(0,1fr)_auto] sm:gap-5 sm:py-5'
                >
                  <Skeleton className='h-5 w-3' />
                  <Skeleton className='aspect-[2/3] w-[52px] sm:w-20' />
                  <span className='min-w-0'>
                    <Skeleton className='h-2.5 w-16' />
                    <Skeleton className='mt-2 h-2.5 w-24' />
                    <Skeleton className='mt-2 h-4 w-3/4' />
                    <Skeleton className='mt-2 hidden h-3 w-full sm:block' />
                  </span>
                  <span className='flex flex-col items-end'>
                    <Skeleton className='h-4 w-14' />
                    <Skeleton className='mt-3 h-2.5 w-8' />
                  </span>
                </li>
              ))}
            </ul>
          ) : error ? (
            <p role='alert' className='border-t border-ink/20 py-6 text-bad'>
              {error}
            </p>
          ) : featuredProducts.length === 0 ? (
            <p className='border-t border-ink/20 py-6 text-ink-soft'>
              No featured products available right now.
            </p>
          ) : !swiper ? (
            <ul className='content-in h-[356px] w-full overflow-hidden border-b border-ink/20 sm:h-[548px]'>
              {featuredProducts.slice(0, VISIBLE_ROWS).map((product, index) => {
                const image = product.images?.[0]?.url || product.image
                const sellerName =
                  product.sellerName ||
                  product.seller?.storeName ||
                  product.seller?.name ||
                  'Independent label'
                const pricePaise = product.pricePaise

                return (
                  <li
                    key={product._id || product.id || product.slug}
                    className={`grid grid-cols-[18px_52px_minmax(0,1fr)_auto] items-center gap-2 border-t border-ink/20 px-1 py-3 sm:grid-cols-[32px_80px_minmax(0,1fr)_auto] sm:gap-5 sm:py-5 ${
                      activeProduct === product ? 'bg-ivory px-3 sm:px-4' : ''
                    }`}
                  >
                    <span className='text-base font-semibold text-clay sm:text-2xl'>
                      {index + 1}
                    </span>
                    <Link
                      to={`/products/${product.slug}`}
                      aria-label={`View ${product.title}`}
                      className='relative block aspect-[2/3] w-[52px] overflow-hidden bg-ivory sm:w-20'
                    >
                      {image && (
                        <SkeletonImage
                          src={resizedImage(image, 900)}
                          alt=''
                          loading='lazy'
                          className='block h-full w-full object-contain'
                        />
                      )}
                    </Link>
                    <div className='min-w-0'>
                      <p className='truncate text-[9px] font-semibold uppercase tracking-[0.1em] text-clay sm:text-[10px]'>
                        {product.audience || 'Featured selection'}
                      </p>
                      <p className='mt-1 truncate text-[9px] font-medium uppercase tracking-[0.1em] text-ink-soft sm:text-[10px]'>
                        {sellerName}
                      </p>
                      <Link
                        to={`/products/${product.slug}`}
                        className='mt-1 line-clamp-2 text-[14px] font-semibold tracking-[-0.02em] text-ink sm:line-clamp-none sm:truncate sm:text-[18px]'
                      >
                        {product.title || product.name || 'Product'}
                      </Link>
                    </div>
                    <div className='text-right'>
                      <p className='whitespace-nowrap text-[13px] tabular-nums sm:text-[16px]'>
                        {pricePaise != null
                          ? formatPrice(Number(pricePaise) / 100)
                          : '—'}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <swiper.Swiper
              modules={[swiper.A11y]}
              direction='vertical'
              wrapperTag='ul'
              slidesPerView={Math.min(VISIBLE_ROWS, featuredProducts.length)}
              speed={600}
              onSwiper={instance => {
                swiperRef.current = instance
              }}
              className='content-in h-[356px] w-full border-b border-ink/20 sm:h-[548px]'
            >
              {featuredProducts.map((product, index) => {
                const image = product.images?.[0]?.url || product.image
                const sellerName =
                  product.sellerName ||
                  product.seller?.storeName ||
                  product.seller?.name ||
                  'Independent label'
                const pricePaise = product.pricePaise

                return (
                  <swiper.SwiperSlide
                    key={product._id || product.id || product.slug}
                    tag='li'
                    className={`!grid grid-cols-[18px_52px_minmax(0,1fr)_auto] items-center gap-2 border-t border-ink/20 px-1 py-3 transition-[background-color,padding] duration-500 ease-[cubic-bezier(.22,.61,.36,1)] sm:grid-cols-[32px_80px_minmax(0,1fr)_auto] sm:gap-5 sm:py-5 ${
                      activeProduct === product ? 'bg-ivory px-3 sm:px-4' : ''
                    }`}
                  >
                    <span className='text-base font-semibold text-clay sm:text-2xl'>
                      {index + 1}
                    </span>
                    <Link
                      to={`/products/${product.slug}`}
                      aria-label={`View ${product.title}`}
                      className='relative block aspect-[2/3] w-[52px] overflow-hidden bg-ivory sm:w-20'
                    >
                      {image && (
                        <SkeletonImage
                          src={resizedImage(image, 900)}
                          alt=''
                          loading='lazy'
                          className='block h-full w-full object-contain'
                        />
                      )}
                    </Link>
                    <div className='min-w-0'>
                      <p className='truncate text-[9px] font-semibold uppercase tracking-[0.1em] text-clay sm:text-[10px]'>
                        {product.audience || 'Featured selection'}
                      </p>
                      <p className='mt-1 truncate text-[9px] font-medium uppercase tracking-[0.1em] text-ink-soft sm:text-[10px]'>
                        {sellerName}
                      </p>
                      <Link
                        to={`/products/${product.slug}`}
                        className='mt-1 line-clamp-2 text-[14px] font-semibold tracking-[-0.02em] text-ink sm:line-clamp-none sm:truncate sm:text-[18px]'
                      >
                        {product.title || product.name || 'Product'}
                      </Link>
                      <p className='mt-1 hidden truncate text-ink-soft sm:block sm:text-[14px]'>
                        {product.description || 'A considered independent label piece'}
                      </p>
                    </div>
                    <div className='text-right'>
                      <p className='whitespace-nowrap text-[13px] tabular-nums sm:text-[16px]'>
                        {pricePaise != null
                          ? formatPrice(Number(pricePaise) / 100)
                          : '—'}
                      </p>
                      <Link
                        to={`/products/${product.slug}`}
                        className='mt-2 inline-block border-b border-ink text-[10px] font-medium uppercase tracking-[0.12em] text-ink'
                      >
                        View
                      </Link>
                    </div>
                  </swiper.SwiperSlide>
                )
              })}
            </swiper.Swiper>
          )}
        </div>
      </Container>
    </section>
  )
}

export default TrendingProducts
