import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiLogIn } from 'react-icons/fi'

/**
 * Shows the apply wizard when signed in; otherwise a sign-in prompt.
 * Used on Sell / Deliver landing pages so the form lives on-page.
 */
const PartnerApplyGate = ({
  children,
  title = 'Apply now',
  text = 'Sign in to start your application. It only takes a few minutes.'
}) => {
  const user = useSelector(state => state.auth.user)

  if (!user) {
    return (
      <div className='border border-line bg-white px-6 py-12 text-center sm:px-10 sm:py-14'>
        <span className='mx-auto grid size-12 place-items-center bg-clay text-ivory'>
          <FiLogIn aria-hidden='true' className='size-5' />
        </span>
        <h3 className='mt-6 font-display text-[clamp(26px,3vw,36px)] font-semibold tracking-[-0.035em]'>
          {title}
        </h3>
        <p className='mx-auto mt-3 max-w-[42ch] text-sm leading-7 text-ink-soft'>{text}</p>
        <div className='mt-8 flex flex-wrap items-center justify-center gap-4'>
          <Link
            to='/login'
            className='inline-flex min-h-12 items-center bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
          >
            Sign in to apply
          </Link>
          <Link
            to='/register'
            className='inline-flex min-h-12 items-center border border-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
          >
            Create account
          </Link>
        </div>
      </div>
    )
  }

  return children
}

export default PartnerApplyGate
