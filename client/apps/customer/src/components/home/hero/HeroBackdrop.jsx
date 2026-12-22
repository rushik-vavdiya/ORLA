import { useEffect } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { resizedImage } from '@shared/utils/image.js'
import { heroSlides } from './heroSlides.js'

const SWIPE = 50

// Full-bleed campaign photo. Cross-fades between slides, drifts with the mouse and the scroll, swipes on touch.
const HeroBackdrop = ({ index, onChange, sectionRef }) => {
  const reduce = useReducedMotion()
  const slide = heroSlides[index]
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '18%'])
  const mx = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 })
  const my = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 })
  const x1 = useTransform(mx, v => v * -22)
  const y1 = useTransform(my, v => v * -16)
  useEffect(() => {
    if (reduce) return undefined
    const move = e => {
      if (e.pointerType === 'touch') return
      mx.set(e.clientX / window.innerWidth - 0.5)
      my.set(e.clientY / window.innerHeight - 0.5)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [reduce, mx, my])

  return (
    <motion.div style={{ y }} className='absolute inset-0 -z-10 overflow-hidden bg-night'>
      <AnimatePresence initial={false}>
        <motion.div
          key={slide.key}
          className='absolute inset-0 touch-pan-y'
          drag={reduce ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.15}
          onDragEnd={(_, info) => { if (info.offset.x < -SWIPE) onChange(index + 1); else if (info.offset.x > SWIPE) onChange(index - 1) }}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: 'easeInOut' }}
        >
          <motion.div
            className='absolute -inset-[4%]'
            style={{ x: x1, y: y1 }}
            initial={reduce ? false : { scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={{ duration: 9, ease: 'linear' }}
          >
            <picture>
              {slide.mobile && <source media='(max-width: 639px)' srcSet={resizedImage(slide.mobile, 900)} />}
              {slide.tablet && <source media='(max-width: 1023px)' srcSet={resizedImage(slide.tablet, 1200)} />}
              <img
                src={resizedImage(slide.image, 2000)}
                alt={slide.alt}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                decoding='async'
                draggable={false}
                className='size-full object-cover object-[center_28%]'
              />
            </picture>
          </motion.div>
        </motion.div>
      </AnimatePresence>
      {/* Legibility: darker on the text side and along the bottom */}
      <div aria-hidden='true' className='pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgb(14_13_12/0.85)_0%,rgb(14_13_12/0.45)_60%,rgb(14_13_12/0.2)_100%)] lg:bg-[linear-gradient(90deg,rgb(14_13_12/0.68)_0%,rgb(14_13_12/0.2)_55%,transparent_80%),linear-gradient(0deg,rgb(14_13_12/0.7)_0%,transparent_45%)]' />
    </motion.div>
  )
}

export default HeroBackdrop
