import { useEffect, useRef, useState } from 'react'

// How long a skeleton takes to fade away (matches .skeleton-out in index.css)
const FADE_OUT_MS = 450

/** A shimmering placeholder block. Size it with className. */
export const Skeleton = ({ className = '', dark = false }) => (
  <span
    aria-hidden='true'
    className={`block ${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative'} ${
      dark ? 'skeleton-dark' : 'skeleton'
    } ${className}`}
  />
)

/** Placeholder with the same shape as a ProductCard. */
export const ProductCardSkeleton = () => (
  <div aria-hidden='true'>
    <Skeleton className='aspect-[2/3] w-full' />
    <Skeleton className='mt-3 h-3 w-1/3' />
    <Skeleton className='mt-2 h-4 w-3/4' />
    <Skeleton className='mt-2 h-3.5 w-1/4' />
  </div>
)

/** A grid of product card placeholders, announced once to screen readers. */
export const ProductGridSkeleton = ({ count = 8, className = '', label = 'Loading products' }) => (
  <div role='status' aria-label={label} className={className}>
    {Array.from({ length: count }, (_, index) => (
      <ProductCardSkeleton key={index} />
    ))}
  </div>
)

/**
 * A shimmer that covers its positioned parent while `show` is true, then fades
 * away smoothly instead of disappearing at once.
 */
export const SkeletonOverlay = ({ show, dark = false, className = '' }) => {
  const [gone, setGone] = useState(!show)
  const [previousShow, setPreviousShow] = useState(show)

  // Shown again: bring the shimmer back right away (adjusting state during render)
  if (show !== previousShow) {
    setPreviousShow(show)
    if (show) setGone(false)
  }

  // Hidden: remove it after the fade-out has finished
  useEffect(() => {
    if (show) return undefined
    const timer = window.setTimeout(() => setGone(true), FADE_OUT_MS)
    return () => window.clearTimeout(timer)
  }, [show])

  if (gone) return null

  return (
    <span
      aria-hidden='true'
      className={`pointer-events-none absolute inset-0 z-[1] ${
        dark ? 'skeleton-dark' : 'skeleton'
      } ${show ? '' : 'skeleton-out'} ${className}`}
    />
  )
}

/**
 * An <img> that shows a shimmer until the picture has loaded, then cross-fades:
 * the shimmer fades out while the picture fades in.
 * The parent must be positioned (relative/absolute) so the shimmer can cover it.
 * Pass fade={false} when the image already controls its own opacity.
 */
export const SkeletonImage = ({
  className = '',
  dark = false,
  fade = true,
  onLoad,
  onError,
  onLoadChange,
  ...props
}) => {
  const imageRef = useRef(null)
  const [loaded, setLoaded] = useState(false)

  const markLoaded = () => {
    setLoaded(true)
    onLoadChange?.(true)
  }

  // Reset when the source changes; a cached image may already be complete
  useEffect(() => {
    const image = imageRef.current
    if (image?.complete && image.naturalWidth > 0) {
      markLoaded()
    } else {
      setLoaded(false)
      onLoadChange?.(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.src])

  return (
    <>
      <SkeletonOverlay show={!loaded} dark={dark} />
      <img
        ref={imageRef}
        {...props}
        onLoad={event => {
          markLoaded()
          onLoad?.(event)
        }}
        onError={event => {
          markLoaded()
          onError?.(event)
        }}
        className={`${className} ${
          fade
            ? `transition-opacity duration-700 ease-[cubic-bezier(.22,.61,.36,1)] ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`
            : ''
        }`}
      />
    </>
  )
}

export default Skeleton
