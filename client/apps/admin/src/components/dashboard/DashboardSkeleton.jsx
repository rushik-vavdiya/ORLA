import { CARD_CLASS } from '../../config/dashboard.js'

const Block = ({ className }) => <div className={`dash-skeleton ${className}`} />

// Grey shapes shown while the first numbers load
const DashboardSkeleton = () => (
  <div className='mt-6 space-y-6' role='status' aria-label='Loading dashboard'>
    <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
      {[0, 1, 2, 3].map(index => (
        <div key={index} className={`${CARD_CLASS} p-5`}>
          <Block className='h-3 w-24' />
          <Block className='mt-5 h-8 w-32' />
          <Block className='mt-4 h-3 w-40' />
          <Block className='mt-5 h-10 w-full' />
        </div>
      ))}
    </div>

    <Block className='h-20 w-full' />

    <div className='grid gap-6 xl:grid-cols-3'>
      <div className={`${CARD_CLASS} p-5 xl:col-span-2`}>
        <Block className='h-4 w-32' />
        <Block className='mt-5 h-64 w-full' />
      </div>
      <div className={`${CARD_CLASS} p-5`}>
        <Block className='h-4 w-32' />
        <Block className='mx-auto mt-5 size-48 rounded-full' />
      </div>
    </div>
  </div>
)

export default DashboardSkeleton
