import { useEffect, useState } from 'react'
import { ProductCardSkeleton } from '../common/Skeleton.jsx'
import { getBestSellers } from '@shared/api/products.api.js'
import { useSwiper } from '../../hooks/useSwiper.js'
import Container from '../common/Container.jsx'
import ProductCard from './ProductCard.jsx'
import ProductHeading from './ProductHeading.jsx'

const BestSeller = () => {
  const swiper = useSwiper()
  const [state, setState] = useState({ loading: true, products: [], error: '' })
  const { loading, products: bestSellers, error } = state
  const showSliderSkeleton = loading

  useEffect(() => {
    let isCurrent = true

    getBestSellers()
      .then(response => {
        if (isCurrent) setState({ loading: false, products: response.data.data || [], error: '' })
      })
      .catch(err => {
        if (isCurrent) {
          setState({ loading: false, products: [], error: err.response?.data?.message || 'Unable to load products.' })
        }
      })

    return () => {
      isCurrent = false
    }
  }, [])

  return (
    <section
      aria-labelledby='best-sellers-title'
      className='home-section'
    >
      <Container>
        <header className='mb-12 flex items-end justify-between gap-6'>
          <div>
            <ProductHeading
              eyebrow='Most loved across all stores'
              id='best-sellers-title'
              title='Best'
              accent='sellers'
              titleClassName='text-[clamp(34px,3.5vw,60px)] tracking-[-0.035em] text-ink'
              accentClassName='text-[1.1em] italic leading-[.9] tracking-[-.01em]'
            />
          </div>
          <div className='flex shrink-0 gap-[10px] max-[600px]:hidden'>
            <button
              id='best-sellers-prev'
              type='button'
              aria-label='Previous products'
              className='grid size-[52px] place-items-center rounded-full border border-ink text-[18px] leading-none text-ink transition-colors hover:bg-ink hover:text-ivory [&.swiper-button-disabled]:pointer-events-none [&.swiper-button-disabled]:opacity-30'
            >
              <svg
                aria-hidden='true'
                viewBox='0 0 24 24'
                className='size-4'
                fill='none'
                stroke='currentColor'
                strokeWidth='1.6'
              >
                <path d='M19 12H5m7 7-7-7 7-7' />
              </svg>
            </button>
            <button
              id='best-sellers-next'
              type='button'
              aria-label='Next products'
              className='grid size-[52px] place-items-center rounded-full border border-ink text-[18px] leading-none text-ink transition-colors hover:bg-ink hover:text-ivory [&.swiper-button-disabled]:pointer-events-none [&.swiper-button-disabled]:opacity-30'
            >
              <svg
                aria-hidden='true'
                viewBox='0 0 24 24'
                className='size-4'
                fill='none'
                stroke='currentColor'
                strokeWidth='1.6'
              >
                <path d='M5 12h14m-6-6 6 6-6 6' />
              </svg>
            </button>
          </div>
        </header>
      </Container>

      {showSliderSkeleton ? (
        <div
          role='status'
          aria-label='Loading bestsellers'
          className='flex gap-6 overflow-hidden px-[clamp(20px,4vw,56px)] min-[1700px]:px-[calc((100vw_-_1700px)/2_+_56px)]'
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className='w-[clamp(250px,24vw,340px)] shrink-0 max-[600px]:w-[72vw]'>
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      ) : error ? (
        <Container>
          <p role='alert' className='py-10 text-center text-bad'>
            {typeof error === 'string'
              ? error
              : error.message || 'Unable to load products.'}
          </p>
        </Container>
      ) : bestSellers.length === 0 ? (
        <Container>
          <p className='py-10 text-center text-ink-soft'>No products found.</p>
        </Container>
      ) : !swiper ? (
        <div
          aria-label='Bestselling products'
          className='flex gap-6 overflow-x-auto px-[clamp(20px,4vw,56px)] min-[1700px]:px-[calc((100vw_-_1700px)/2_+_56px)]'
        >
          {bestSellers.map((product, index) => (
            <div
              key={product._id || product.id || product.slug}
              className='w-[clamp(250px,24vw,340px)] shrink-0 max-[600px]:w-[72vw]'
            >
              <ProductCard product={product} rank={index + 1} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <swiper.Swiper
            aria-label='Bestselling products'
            modules={[swiper.A11y, swiper.Keyboard, swiper.Navigation, swiper.Scrollbar]}
            slidesPerView='auto'
            slidesPerGroup={1}
            spaceBetween={24}
            watchOverflow
            keyboard={{ enabled: true, onlyInViewport: true }}
            a11y={{
              prevSlideMessage: 'Previous products',
              nextSlideMessage: 'Next products'
            }}
            navigation={{
              prevEl: '#best-sellers-prev',
              nextEl: '#best-sellers-next'
            }}
            scrollbar={{
              el: '#best-sellers-scrollbar',
              draggable: true
            }}
            breakpoints={{
              600: {
                slidesPerGroup: 2
              }
            }}
            className='!overflow-hidden !px-[clamp(20px,4vw,56px)] min-[1700px]:!px-[calc((100vw_-_1700px)/2_+_56px)]'
          >
            {bestSellers.map((product, index) => (
              <swiper.SwiperSlide
                key={product._id || product.id || product.slug}
                className='!h-auto !w-[clamp(250px,24vw,340px)] max-[600px]:!w-[72vw]'
              >
                <ProductCard product={product} rank={index + 1} />
              </swiper.SwiperSlide>
            ))}
          </swiper.Swiper>
          <Container>
            <div
              id='best-sellers-scrollbar'
              className='swiper-scrollbar !relative !mt-10 !h-[2px] !w-full !rounded-none !bg-line [&_.swiper-scrollbar-drag]:!h-full [&_.swiper-scrollbar-drag]:!bg-ink [&.swiper-scrollbar-lock]:!hidden'
            />
          </Container>
        </>
      )}
    </section>
  )
}

export default BestSeller
