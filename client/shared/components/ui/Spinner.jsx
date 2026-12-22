import { LoaderCircle } from 'lucide-react'
import { cn } from '../../utils/cn.js'

const Spinner = ({ className }) => (
  <LoaderCircle aria-hidden='true' className={cn('size-4 animate-spin motion-reduce:animate-none', className)} />
)

export default Spinner
