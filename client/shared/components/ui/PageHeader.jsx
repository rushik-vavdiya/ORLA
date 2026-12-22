import { cn } from '../../utils/cn.js'
import Breadcrumb from './Breadcrumb.jsx'

// Top of a panel page: breadcrumb, title, description and action buttons.
const PageHeader = ({ title, description, breadcrumb, actions, className }) => (
  <header className={cn('mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8', className)}>
    <div className='min-w-0'>
      {breadcrumb && <Breadcrumb items={breadcrumb} className='mb-2' />}
      <h1 className='font-heading text-fluid-2xl font-semibold tracking-tight text-fg'>{title}</h1>
      {description && <p className='mt-1 max-w-2xl text-sm text-fg-muted'>{description}</p>}
    </div>
    {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
  </header>
)

export default PageHeader
