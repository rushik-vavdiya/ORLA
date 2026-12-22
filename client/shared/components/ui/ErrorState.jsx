import { RotateCw, TriangleAlert } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import Button from './Button.jsx'

// Something failed. onRetry shows a "Try again" button.
const ErrorState = ({ title = 'Something went wrong', description = 'Please try again in a moment.', onRetry, className }) => (
  <div role='alert' className={cn('flex flex-col items-center justify-center px-6 py-16 text-center', className)}>
    <span className='mb-4 grid size-14 place-items-center rounded-full bg-danger-50 text-danger-500'>
      <TriangleAlert aria-hidden='true' className='size-6' />
    </span>
    <h3 className='font-heading text-lg font-semibold text-fg'>{title}</h3>
    <p className='mt-1.5 max-w-sm text-sm text-fg-muted'>{description}</p>
    {onRetry && <Button variant='outline' size='sm' className='mt-5' leftIcon={<RotateCw className='size-4' />} onClick={onRetry}>Try again</Button>}
  </div>
)

export default ErrorState
