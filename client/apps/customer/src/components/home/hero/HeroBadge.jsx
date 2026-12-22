import { ArrowUpRight } from 'lucide-react'

// Circular text that turns slowly around an arrow.
const HeroBadge = ({ className = '' }) => (
  <div aria-hidden='true' className={`grid place-items-center rounded-full bg-snow/10 text-snow ring-1 ring-snow/30 backdrop-blur-md ${className}`}>
    <svg viewBox='0 0 120 120' className='col-start-1 row-start-1 size-full animate-slow-spin motion-reduce:animate-none'>
      <defs><path id='hero-ring' d='M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0' /></defs>
      <text className='fill-current text-[9.5px] font-semibold uppercase'>
        <textPath href='#hero-ring' textLength='268' lengthAdjust='spacing'>Independent · Handpicked · Considered ·</textPath>
      </text>
    </svg>
    <ArrowUpRight className='col-start-1 row-start-1 size-1/4' />
  </div>
)

export default HeroBadge
