import { useState } from 'react'
import { SkeletonImage } from '../ui/Skeleton.jsx'

const ProductGallery = ({ images, title }) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const activeImage = images[activeIndex] || images[0]

  if (!activeImage) {
    return (
      <div className='grid aspect-[4/5] place-items-center bg-stone text-sm text-ink-soft'>
        Product image unavailable
      </div>
    )
  }

  return (
    <div className='grid min-w-0 gap-3 md:grid-cols-[72px_minmax(0,1fr)]'>
      {images.length > 1 && (
        <div className='order-2 flex gap-2 overflow-x-auto md:order-1 md:flex-col'>
          {images.map((image, index) => (
            <button
              key={image._id || image.url}
              type='button'
              onClick={() => setActiveIndex(index)}
              aria-label={`View ${title}, image ${index + 1}`}
              aria-pressed={index === activeIndex}
              className={`relative aspect-[4/5] w-[64px] shrink-0 overflow-hidden border bg-stone transition-opacity md:w-full ${
                index === activeIndex
                  ? 'border-ink opacity-100'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <SkeletonImage
                src={image.url}
                alt=''
                loading='lazy'
                className='size-full object-contain'
              />
            </button>
          ))}
        </div>
      )}

      <div className='relative order-1 flex aspect-[4/5] min-w-0 items-center justify-center overflow-hidden bg-stone md:order-2 md:col-start-2'>
        {/* object-contain: show the whole photo, never crop it */}
        <SkeletonImage
          src={activeImage.url}
          alt={activeImage.altText || title}
          fetchPriority='high'
          className='size-full object-contain'
        />
      </div>
    </div>
  )
}

export default ProductGallery
