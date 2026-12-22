import { useReducedMotion } from 'framer-motion'
import { heroSlides } from './heroSlides.js'

// One bar per slide. The active bar fills over SLIDE_SECONDS and then moves on (pauses while `paused`).
const HeroProgress = ({ index, onChange, paused }) => {
  const reduce = useReducedMotion()
  return (
    <div role='tablist' aria-label='Campaign slides' className='grid grid-cols-3 gap-3 sm:gap-5'>
      {heroSlides.map((s, i) => (
        <button key={s.key} type='button' role='tab' aria-selected={i === index} onClick={() => onChange(i)} className='focus-ring group text-left'>
          <span className='relative block h-0.5 overflow-hidden rounded-full bg-snow/30'>
            {(i < index || (reduce && i === index)) && <span className='absolute inset-0 bg-snow' />}
            {i === index && !reduce && (
              <span
                key={`${index}-${paused}`}
                onAnimationEnd={() => onChange(index + 1)}
                className='absolute inset-0 origin-left animate-hero-progress bg-snow'
                style={{ animationPlayState: paused ? 'paused' : 'running' }}
              />
            )}
          </span>
          <span className={`mt-3 hidden text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors sm:block ${i === index ? 'text-snow' : 'text-snow/50 group-hover:text-snow/80'}`}>
            <span className='mr-2 text-snow/50'>{String(i + 1).padStart(2, '0')}</span>{s.label}
          </span>
        </button>
      ))}
    </div>
  )
}

export default HeroProgress
