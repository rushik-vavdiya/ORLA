import { Fragment, useState } from 'react'
import { FiCheck, FiCopy, FiMail } from 'react-icons/fi'
import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDateTime } from '@shared/utils/format.js'

const monthOf = date => new Date(date).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

const actionClass =
  'grid size-9 place-items-center border border-line transition-colors hover:border-ink hover:bg-ink hover:text-ivory'

// Newsletter signups as a list, with a heading wherever a new month starts.
// signups are newest first. firstNumber is the number of the first row shown.
const SignupTable = ({ signups, firstNumber, loading }) => {
  const [copied, setCopied] = useState('')

  const copy = async email => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(email)
      setTimeout(() => setCopied(''), 2000)
    } catch {
      setCopied('') // the browser did not allow copying; the address can still be selected
    }
  }

  if (!loading && signups.length === 0) return null

  return (
    <div className='table-wrap overflow-x-auto'>
      <table className='stack-table w-full min-w-[640px] text-left text-sm'>
        <thead className='border-b border-line bg-ivory/70'>
          <tr>
            <th className={`${thClass} w-16`}>No.</th>
            <th className={thClass}>Email address</th>
            <th className={thClass}>Signed up</th>
            <th className={`${thClass} text-right`}>Action</th>
          </tr>
        </thead>

        <tbody className='divide-y divide-line'>
          {loading && signups.length === 0 && (
            <TableSkeleton columns={['line', 'avatar', 'line', 'button']} label='Loading newsletter signups…' />
          )}

          {signups.map((signup, index) => {
            const month = monthOf(signup.createdAt)
            const newMonth = index === 0 || month !== monthOf(signups[index - 1].createdAt)

            return (
              <Fragment key={signup._id}>
                {newMonth && (
                  <tr className='bg-ivory/50'>
                    <th colSpan={4} scope='colgroup' data-wide className='px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-clay sm:px-6'>
                      {month}
                    </th>
                  </tr>
                )}
                <tr className='transition-colors hover:bg-ivory/60'>
                  <td data-label='No.' className='@max-[820px]:!hidden px-4 py-3 tabular-nums text-ink-soft sm:px-6'>{firstNumber + index}</td>
                  <td data-label='Email address' data-wide className='px-4 py-3 sm:px-6'>
                    <div className='flex items-center gap-3'>
                      <span aria-hidden='true' className='grid size-9 shrink-0 place-items-center rounded-full bg-clay/10 font-display text-sm font-semibold uppercase text-clay'>
                        {signup.email[0]}
                      </span>
                      <span className='min-w-0 break-all font-medium'>{signup.email}</span>
                    </div>
                  </td>
                  <td data-label='Signed up' data-wide className='whitespace-nowrap px-4 py-3 text-ink-soft sm:px-6'>
                    {formatDateTime(signup.createdAt)}
                  </td>
                  <td data-label='' className='px-4 py-3 sm:px-6'>
                    <div className='flex justify-end gap-2'>
                      <button
                        type='button'
                        onClick={() => copy(signup.email)}
                        aria-label={`Copy ${signup.email}`}
                        title={copied === signup.email ? 'Copied' : 'Copy email'}
                        className={actionClass}
                      >
                        {copied === signup.email
                          ? <FiCheck aria-hidden='true' className='size-4 text-ok' />
                          : <FiCopy aria-hidden='true' className='size-4' />}
                      </button>
                      <a href={`mailto:${signup.email}`} aria-label={`Write to ${signup.email}`} title='Write an email' className={actionClass}>
                        <FiMail aria-hidden='true' className='size-4' />
                      </a>
                    </div>
                  </td>
                </tr>
              </Fragment>
            )
          })}
        </tbody>
      </table>
      <p className='sr-only' role='status'>{copied && `${copied} copied`}</p>
    </div>
  )
}

export default SignupTable
