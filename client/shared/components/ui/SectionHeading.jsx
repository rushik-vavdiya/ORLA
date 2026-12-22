import { cn } from '../../utils/cn.js'

// Heading block for a page section. align: 'left' | 'center'. action: node on the right.
const SectionHeading = ({ eyebrow, title, description, align = 'left', action, className }) => (
  <div className={cn('flex flex-wrap items-end justify-between gap-4', align === 'center' && 'flex-col items-center text-center', className)}>
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
      {eyebrow && <p className='mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary'>{eyebrow}</p>}
      <h2 className='font-heading text-fluid-3xl font-semibold leading-tight tracking-tight text-fg'>{title}</h2>
      {description && <p className='mt-3 text-fluid-base text-fg-muted'>{description}</p>}
    </div>
    {action}
  </div>
)

export default SectionHeading
