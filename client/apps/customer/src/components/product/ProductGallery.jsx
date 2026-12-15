import { useEffect, useRef, useState } from 'react'
import { A11y, Keyboard } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import 'swiper/css'
import { SkeletonImage } from '../common/Skeleton.jsx'
import { resizedImage } from '@shared/utils/image.js'

const ProductGallery = ({ images, title }) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isZoomed, setIsZoomed] = useState(false)
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 })
  const swiperRef = useRef(null)
  const viewerRef = useRef(null)
  const pointerStartRef = useRef(null)
  const pointerDraggedRef = useRef(false)

  useEffect(() => {
    if (!isZoomed) return

    const closeOnEscape = event => {
      if (event.key === 'Escape') setIsZoomed(false)
    }

    document.addEventListener('keydown', closeOnEscape)

    return () => {
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isZoomed])

  const updateZoomOrigin = event => {
    const viewer = viewerRef.current
    if (!viewer) return

    const bounds = viewer.getBoundingClientRect()
    setZoomOrigin({
      x: Math.min(100, Math.max(0, ((event.clientX - bounds.left) / bounds.width) * 100)),
      y: Math.min(100, Math.max(0, ((event.clientY - bounds.top) / bounds.height) * 100))
    })
  }

  const handlePointerDown = event => {
    pointerStartRef.current = { x: event.clientX, y: event.clientY }
    pointerDraggedRef.current = false
  }

  const handlePointerMove = event => {
    const pointerStart = pointerStartRef.current
    if (
      pointerStart &&
      Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6
    ) {
      pointerDraggedRef.current = true
    }

    if (isZoomed) updateZoomOrigin(event)
  }

  const handleImageClick = event => {
    if (pointerDraggedRef.current) {
      pointerDraggedRef.current = false
      return
    }

    if (isZoomed) {
      setIsZoomed(false)
      setZoomOrigin({ x: 50, y: 50 })
      return
    }

    updateZoomOrigin(event)
    setIsZoomed(true)
  }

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
        ref={viewerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => {
          pointerStartRef.current = null
        }}
        onPointerCancel={() => {
          pointerStartRef.current = null
        }}
        onMouseLeave={() => {
          setIsZoomed(false)
          setZoomOrigin({ x: 50, y: 50 })
          pointerStartRef.current = null
          pointerDraggedRef.current = false
        }}
        className={`relative order-1 aspect-[4/5] min-w-0 overflow-hidden bg-stone md:aspect-[2/3] md:order-2 ${
          images.length > 1 ? 'md:col-start-2' : ''
        } ${
          isZoomed ? 'touch-none' : ''
        }`}
      >
        <Swiper
          modules={[A11y, Keyboard]}
          onSwiper={swiper => {
            swiperRef.current = swiper
          }}
          onSlideChange={swiper => {
            setActiveIndex(swiper.activeIndex)
            setIsZoomed(false)
            setZoomOrigin({ x: 50, y: 50 })
          }}
          allowTouchMove={!isZoomed}
          keyboard={{ enabled: true, onlyInViewport: true }}
          slidesPerView={1}
          className='!absolute inset-0 size-full'
          aria-label={`${title} images`}
        >
          {images.map((image, index) => (
            <SwiperSlide
              key={image._id || image.url}
              onClick={handleImageClick}
              className={`!flex !h-full items-center justify-center ${
                isZoomed && index === activeIndex ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            >
              <SkeletonImage
                src={resizedImage(image.url, 2800)}
                alt={image.altText || `${title}, image ${index + 1}`}
                fetchPriority={index === 0 ? 'high' : undefined}
                loading={index === 0 ? 'eager' : 'lazy'}
                fade={false}
                className='size-full object-contain will-change-transform'
                style={{
                  transform: isZoomed && index === activeIndex ? 'scale(2)' : 'scale(1)',
                  transition: 'transform 280ms ease-out',
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`
                }}
              />
            </SwiperSlide>
          ))}
        </Swiper>
        {!isZoomed && (
          <button
            type='button'
            onClick={event => {
              event.stopPropagation()
              setZoomOrigin({ x: 50, y: 50 })
              setIsZoomed(true)
            }}
            aria-label={`Zoom ${title} image`}
            title='Zoom image'
            className='absolute right-4 top-4 z-20 grid size-9 place-items-center rounded-full border border-line bg-white/95 text-ink shadow-sm transition-colors hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'
          >
            <svg
              aria-hidden='true'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='1.7'
              className='size-4'
            >
              <circle cx='10.8' cy='10.8' r='6.3' />
              <path d='m16 16 4.2 4.2' />
            </svg>
          </button>
        )}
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
