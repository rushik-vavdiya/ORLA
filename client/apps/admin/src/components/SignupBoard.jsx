import { FiMail } from 'react-icons/fi'
import { formatDateTime } from '@shared/utils/format.js'
import ScatterBoard from './ScatterBoard.jsx'

const SIZES = [[1500, 5], [1200, 4], [900, 3], [600, 2]]

// Newsletter signups as small cards, one per email address
const SignupBoard = ({ signups }) => (
  <ScatterBoard items={signups} sizes={SIZES}>
    {(signup, position) => (
      <article
        key={signup._id}
        className={`border border-t-4 border-line border-t-clay bg-white p-4 shadow-[0_10px_30px_-18px_rgba(23,22,20,0.35)] transition duration-300 hover:rotate-0 ${position}`}
      >
        <div className='flex items-start gap-3'>
          <span aria-hidden='true' className='grid size-9 shrink-0 place-items-center rounded-full bg-clay/10 text-clay'>
            <FiMail className='size-4' />
          </span>
          <div className='min-w-0'>
            <p className='break-all text-sm font-semibold'>{signup.email}</p>
            <p className='mt-1 text-xs text-ink-soft'>{formatDateTime(signup.createdAt)}</p>
          </div>
        </div>
      </article>
    )}
  </ScatterBoard>
)

export default SignupBoard
