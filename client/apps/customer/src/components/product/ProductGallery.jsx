import { useRef, useState } from 'react'
import { A11y, Keyboard } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import 'swiper/css'
import { SkeletonImage } from '../common/Skeleton.jsx'
import { resizedImage } from '@shared/utils/image.js'

const ProductGallery = ({ images, title }) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const swiperRef = useRef(null)

  if (!images.length) {
    return (
      <div className='grid aspect-[4/5] place-items-center bg-stone text-sm text-ink-soft'>
        Product image unavailable
      </div>
    )
  }

  return (
    <div
      className={`grid min-w-0 gap-3 ${
        images.length > 1 ? 'md:grid-cols-[72px_minmax(0,1fr)]' : ''
      }`}
    >
      {images.length > 1 && (
        <div className='order-2 hidden gap-2 overflow-x-auto md:order-1 md:flex md:flex-col'>
          {images.map((image, index) => (
            <button
              key={image._id || image.url}
              type='button'
              onClick={() => swiperRef.current?.slideTo(index)}
              aria-label={`View ${title}, image ${index + 1}`}
              aria-pressed={index === activeIndex}
              className={`relative aspect-[4/5] w-[64px] shrink-0 overflow-hidden border bg-stone transition-opacity md:w-full ${
                index === activeIndex
                  ? 'border-ink opacity-100'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <SkeletonImage
                src={resizedImage(image.url, 240)}
                alt=''
                loading='lazy'
                className='size-full object-contain'
              />
            </button>
          ))}
        </div>
      )}

      <div
        className={`relative order-1 aspect-[4/5] min-w-0 overflow-hidden bg-stone md:aspect-[2/3] md:order-2 ${
          images.length > 1 ? 'md:col-start-2' : ''
        }`}
      >
        <Swiper
          modules={[A11y, Keyboard]}
          onSwiper={swiper => {
            swiperRef.current = swiper
          }}
          onSlideChange={swiper => setActiveIndex(swiper.activeIndex)}
          keyboard={{ enabled: true, onlyInViewport: true }}
          slidesPerView={1}
          className='!absolute inset-0 size-full'
          aria-label={`${title} images`}
        >
          {images.map((image, index) => (
            <SwiperSlide
              key={image._id || image.url}
              className='!flex !h-full items-center justify-center'
            >
              <SkeletonImage
                src={resizedImage(image.url, 1400)}
                alt={image.altText || `${title}, image ${index + 1}`}
                fetchPriority={index === 0 ? 'high' : undefined}
                loading={index === 0 ? 'eager' : 'lazy'}
                className='size-full object-contain'
              />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {images.length > 1 && (
        <div className='order-3 flex justify-center gap-2 md:hidden'>
          {images.map((image, index) => (
            <button
              key={image._id || image.url}
              type='button'
              onClick={() => swiperRef.current?.slideTo(index)}
              aria-label={`View image ${index + 1} of ${images.length}`}
              aria-current={index === activeIndex ? 'true' : undefined}
              className={`h-1.5 rounded-full transition-all ${
                index === activeIndex ? 'w-5 bg-ink' : 'w-1.5 bg-ink/30'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default ProductGallery
