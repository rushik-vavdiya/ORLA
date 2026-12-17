import { useEffect, useRef, useState } from 'react'
import { useSwiper } from '../../hooks/useSwiper.js'
import { SkeletonImage } from '../common/Skeleton.jsx'
import { resizedImage } from '@shared/utils/image.js'

const ProductGallery = ({ images, title }) => {
  const swiper = useSwiper()
  const [activeIndex, setActiveIndex] = useState(0)
  // Number of the zoomed photo, or null when none is zoomed
  const [zoomedIndex, setZoomedIndex] = useState(null)
  // How many photos are on screen: 2 on large screens, otherwise 1
  const [perView, setPerView] = useState(1)
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 })
  const swiperRef = useRef(null)
  const viewerRef = useRef(null)
  const zoomSlideRef = useRef(null)
  const pointerStartRef = useRef(null)
  const pointerDraggedRef = useRef(false)
  const thumbnailsRef = useRef(null)

  const isZoomed = zoomedIndex !== null
  const hasMany = images.length > 1

  const closeZoom = () => {
    setZoomedIndex(null)
    setZoomOrigin({ x: 50, y: 50 })
  }

  useEffect(() => {
    if (!isZoomed) return

    const closeOnEscape = event => {
      if (event.key === 'Escape') setZoomedIndex(null)
    }

    document.addEventListener('keydown', closeOnEscape)

    return () => {
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isZoomed])

  const updateZoomOrigin = event => {
    const slide = zoomSlideRef.current
    if (!slide) return

    const bounds = slide.getBoundingClientRect()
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

  const handleImageClick = (event, index) => {
    if (pointerDraggedRef.current) {
      pointerDraggedRef.current = false
      return
    }

    if (zoomedIndex === index) {
      closeZoom()
      return
    }

    zoomSlideRef.current = event.currentTarget
    updateZoomOrigin(event)
    setZoomedIndex(index)
  }

  if (!images.length) {
    return (
      <div className='grid aspect-[4/5] place-items-center bg-stone text-sm text-ink-soft md:aspect-[2/3] md:justify-self-center md:w-[clamp(300px,calc((100svh_-_200px)*0.667),var(--stage-max))] md:[--stage-max:min(573px,75vw)] lg:[--stage-max:min(573px,42vw)]'>
        Product image unavailable
      </div>
    )
  }

  return (
    <div
      className={`grid min-w-0 content-start gap-3 md:justify-center lg:sticky lg:top-[97px] ${
        images.length > 1
          ? 'md:grid-cols-[72px_auto] lg:grid-cols-[72px_minmax(0,1fr)]'
          : 'md:grid-cols-[auto] lg:grid-cols-[minmax(0,1fr)]'
      }`}
    >
      {images.length > 1 && (
        <div className='relative order-1 hidden md:block'>
          {/* As tall as the main photo; scrolls when there are many thumbnails */}
          <div ref={thumbnailsRef} className='absolute inset-0 flex flex-col gap-2 overflow-y-auto [scrollbar-width:none]'>
            {images.map((image, index) => (
              <button
                key={image._id || image.url}
                type='button'
                onClick={() => swiperRef.current?.slideTo(index)}
                aria-label={`View ${title}, image ${index + 1}`}
                aria-pressed={index >= activeIndex && index < activeIndex + perView}
                className={`relative aspect-[2/3] w-[64px] shrink-0 overflow-hidden border bg-stone transition-opacity md:w-full ${
                  index >= activeIndex && index < activeIndex + perView
                    ? 'border-ink opacity-100'
                    : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <SkeletonImage
                  src={resizedImage(image.url, 240)}
                  alt=''
                  loading='lazy'
                  className='size-full object-cover'
                />
              </button>
            ))}
          </div>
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
          closeZoom()
          pointerStartRef.current = null
          pointerDraggedRef.current = false
        }}
        className={`relative order-1 aspect-[2/3] min-w-0 overflow-hidden md:order-2 md:w-[clamp(300px,calc((100svh_-_200px)*0.667),var(--stage-max))] md:[--stage-max:min(573px,75vw)] ${
          // Two 2:3 photos side by side make a 4:3 box
          hasMany ? 'bg-stone md:col-start-2 lg:aspect-[4/3] lg:w-full lg:bg-transparent' : 'bg-stone lg:[--stage-max:min(573px,42vw)]'
        } ${
          isZoomed ? 'touch-none' : ''
        }`}
      >
        {!swiper ? (
          <div className='absolute inset-0'>
            <SkeletonImage
              src={resizedImage(images[0].url, 2800)}
              alt={images[0].altText || `${title}, image 1`}
              fetchPriority='high'
              loading='eager'
              fade={false}
              className='size-full object-cover'
            />
          </div>
        ) : (
          <swiper.Swiper
            modules={[swiper.A11y, swiper.Keyboard]}
            onSwiper={instance => {
              swiperRef.current = instance
              setPerView(instance.params.slidesPerView)
            }}
            onBreakpoint={instance => setPerView(instance.params.slidesPerView)}
            breakpoints={hasMany ? { 1024: { slidesPerView: 2, spaceBetween: 12 } } : undefined}
            onSlideChange={instance => {
              setActiveIndex(instance.activeIndex)
              thumbnailsRef.current?.children[instance.activeIndex]?.scrollIntoView({
                block: 'nearest'
              })
              closeZoom()
            }}
            allowTouchMove={!isZoomed}
            keyboard={{ enabled: true, onlyInViewport: true }}
            slidesPerView={1}
            className='!absolute inset-0 size-full'
            aria-label={`${title} images`}
          >
            {images.map((image, index) => (
              <swiper.SwiperSlide
                key={image._id || image.url}
                onClick={event => handleImageClick(event, index)}
                className={`!flex !h-full items-center justify-center overflow-hidden bg-stone ${
                  zoomedIndex === index ? 'cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              >
                <SkeletonImage
                  src={resizedImage(image.url, 2800)}
                  alt={image.altText || `${title}, image ${index + 1}`}
                  fetchPriority={index === 0 ? 'high' : undefined}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fade={false}
                  className={`size-full will-change-transform ${
                    // Fill the box edge to edge; zooming shows the whole photo
                    zoomedIndex === index ? 'object-contain' : 'object-cover'
                  }`}
                  style={{
                    transform: zoomedIndex === index ? 'scale(2)' : 'scale(1)',
                    transition: 'transform 280ms ease-out',
                    transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`
                  }}
                />
              </swiper.SwiperSlide>
            ))}
          </swiper.Swiper>
        )}
        {!isZoomed &&
          hasMany &&
          [
            { label: 'Previous image', side: 'left-3', path: 'm14.5 6-6 6 6 6', disabled: activeIndex === 0, move: 'slidePrev' },
            { label: 'Next image', side: 'right-3', path: 'm9.5 6 6 6-6 6', disabled: activeIndex >= images.length - perView, move: 'slideNext' }
          ].map(arrow => (
            <button
              key={arrow.label}
              type='button'
              onClick={() => swiperRef.current?.[arrow.move]()}
              disabled={arrow.disabled}
              aria-label={arrow.label}
              className={`absolute top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-white/95 text-ink shadow-sm transition hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-0 ${arrow.side}`}
            >
              <svg aria-hidden='true' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' className='size-5'>
                <path d={arrow.path} />
              </svg>
            </button>
          ))}
        {!isZoomed && (
          <button
            type='button'
            onClick={event => {
              event.stopPropagation()
              zoomSlideRef.current = swiperRef.current?.slides[activeIndex]
              setZoomOrigin({ x: 50, y: 50 })
              setZoomedIndex(activeIndex)
            }}
            aria-label={`Zoom ${title} image`}
            title='Zoom image'
            className={`absolute right-4 top-4 z-20 ${hasMany ? 'lg:left-4 lg:right-auto' : ''} grid size-9 place-items-center rounded-full border border-line bg-white/95 text-ink shadow-sm transition-colors hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink`}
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
