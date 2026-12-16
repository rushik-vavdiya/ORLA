import { useState } from 'react'
import { FiCheck, FiMail, FiPhone } from 'react-icons/fi'
import { formatDateTime, getInitials } from '@shared/utils/format.js'
import ScatterBoard from './ScatterBoard.jsx'

const SHORT_LENGTH = 220

// 4 columns on a wide screen, down to 1 on a phone
const SIZES = [[1500, 4], [1200, 3], [768, 2]]

// A colour for each topic of the contact form
const TOPIC_COLOURS = {
  'An order': { bar: 'border-t-clay', chip: 'bg-clay/10 text-clay' },
  'Shopping on ORLA': { bar: 'border-t-ok', chip: 'bg-ok/10 text-ok' },
  'Selling on ORLA': { bar: 'border-t-warn', chip: 'bg-warn/10 text-warn' },
  'Something else': { bar: 'border-t-ink', chip: 'bg-stone text-ink' }
}

const ContactCard = ({ contact, position, onReply }) => {
  const [open, setOpen] = useState(false)
  const colours = TOPIC_COLOURS[contact.about] || TOPIC_COLOURS['Something else']
  const long = contact.message.length > SHORT_LENGTH
  const message = long && !open ? `${contact.message.slice(0, SHORT_LENGTH)}…` : contact.message

  return (
    <article
      className={`border border-t-4 border-line bg-white p-5 shadow-[0_10px_30px_-18px_rgba(23,22,20,0.35)] transition duration-300 hover:rotate-0 hover:shadow-[0_18px_40px_-18px_rgba(23,22,20,0.45)] ${colours.bar} ${position}`}
    >
      <div className='flex items-center justify-between gap-3'>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${colours.chip}`}>{contact.about}</span>
        {contact.repliedAt && (
          <span className='flex items-center gap-1 text-xs font-medium text-ok' title={formatDateTime(contact.repliedAt)}>
            <FiCheck aria-hidden='true' className='size-3.5' />
            Replied
          </span>
        )}
      </div>

      <p className='mt-4 whitespace-pre-wrap break-words text-[15px] leading-7'>{message}</p>
      {long && (
        <button type='button' onClick={() => setOpen(!open)} className='mt-1 text-xs font-semibold underline underline-offset-4 hover:text-clay'>
          {open ? 'Show less' : 'Read more'}
        </button>
      )}

      <div className='mt-5 flex items-center gap-3 border-t border-line pt-4'>
        <span aria-hidden='true' className='grid size-10 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-semibold text-ivory'>
          {getInitials(contact.name)}
        </span>
        <div className='min-w-0'>
          <p className='truncate text-sm font-semibold'>{contact.name}</p>
          <p className='break-all text-[13px] text-ink-soft'>{contact.email}</p>
        </div>
      </div>

      {contact.whatsappNumber && (
        <p className='mt-3 flex items-center gap-2 text-[13px] text-ink-soft'>
          <FiPhone aria-hidden='true' className='size-3.5' />
          WhatsApp: {contact.whatsappNumber}
        </p>
      )}
      <p className='mt-2 text-xs text-ink-soft'>{formatDateTime(contact.createdAt)}</p>

      <button
        type='button'
        onClick={() => onReply(contact)}
        disabled={Boolean(contact.repliedAt)}
        className='mt-4 flex min-h-11 w-full items-center justify-center gap-2 bg-ink px-4 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:bg-stone disabled:text-ink-soft'
      >
        {contact.repliedAt ? (
          <FiCheck aria-hidden='true' className='size-4' />
        ) : (
          <FiMail aria-hidden='true' className='size-4' />
        )}
        {contact.repliedAt ? 'Reply sent' : 'Reply by email'}
      </button>
    </article>
  )
}

const ContactBoard = ({ contacts, onReply }) => (
  <ScatterBoard items={contacts} sizes={SIZES}>
    {(contact, position) => (
      <ContactCard key={contact._id} contact={contact} position={position} onReply={onReply} />
    )}
  </ScatterBoard>
)

export default ContactBoard
