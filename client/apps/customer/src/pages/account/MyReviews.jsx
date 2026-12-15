import { useEffect, useState } from 'react'
import { FiEdit2, FiTrash2 } from 'react-icons/fi'
import {
  createReview,
  deleteReview,
  getMyReviews,
  updateReview
} from '@shared/api/websiteReview.api.js'
import { formatDate } from '@shared/utils/format.js'

const MAX_LENGTH = 1000
const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

const primaryButtonClass =
  'min-h-11 bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButtonClass =
  'inline-flex min-h-10 items-center gap-2 border border-line px-4 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink disabled:opacity-50'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Something went wrong. Please try again.'

const Stars = ({ rating }) => (
  <p aria-label={`Rated ${rating} out of 5`} className='text-base tracking-[3px] text-clay'>
    {'★'.repeat(rating)}
    {'☆'.repeat(5 - rating)}
  </p>
)

// Used both to write a new review and to edit an existing one
const ReviewForm = ({ id, initial, submitLabel, onSubmit, onCancel }) => {
  const [rating, setRating] = useState(initial?.rating || 0)
  const [hovered, setHovered] = useState(0)
  const [message, setMessage] = useState(initial?.message || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const shown = hovered || rating

  const handleSubmit = async event => {
    event.preventDefault()

    if (!rating) return setError('Choose a star rating.')
    if (!message.trim()) return setError('Write a few words about your experience.')

    setSaving(true)
    setError('')

    try {
      await onSubmit({ rating, message: message.trim() })
      if (!initial) {
        setRating(0)
        setMessage('')
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className='grid gap-5'>
      <fieldset>
        <legend className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Your rating</legend>
        <div className='mt-2 flex flex-wrap items-center gap-3'>
          <div className='flex' onMouseLeave={() => setHovered(0)}>
            {[1, 2, 3, 4, 5].map(value => (
              <label key={value} onMouseEnter={() => setHovered(value)} className='cursor-pointer p-1'>
                <input type='radio' name={`${id}-rating`} value={value} checked={rating === value} onChange={() => setRating(value)} className='peer sr-only' />
                <span aria-hidden='true' className={`block text-4xl leading-none transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-clay ${value <= shown ? 'text-clay' : 'text-line'}`}>★</span>
                <span className='sr-only'>{value} out of 5, {RATING_WORDS[value]}</span>
              </label>
            ))}
          </div>
          <span className='text-sm font-medium text-ink-soft'>{RATING_WORDS[shown] || 'Tap a star'}</span>
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${id}-message`} className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
          Your review
        </label>
        <textarea
          id={`${id}-message`}
          value={message}
          onChange={event => setMessage(event.target.value)}
          rows='5'
          maxLength={MAX_LENGTH}
          placeholder='What did you like? How was your order and delivery?'
          className='mt-2 min-h-32 w-full resize-y border border-line bg-ivory px-4 py-3 text-sm leading-6 outline-none transition focus:border-clay focus:bg-white focus:ring-2 focus:ring-clay/15'
        />
        <p className='mt-1 text-right text-xs tabular-nums text-ink-soft'>{message.length}/{MAX_LENGTH}</p>
      </div>

      {error && <p role='alert' className='border-l-2 border-bad bg-bad/10 px-4 py-3 text-sm text-bad'>{error}</p>}

      <div className='flex flex-wrap gap-3'>
        <button type='submit' disabled={saving} className={primaryButtonClass}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type='button' onClick={onCancel} disabled={saving} className={secondaryButtonClass}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

const MyReviews = () => {
  const [reviews, setReviews] = useState([])
  const [status, setStatus] = useState('loading')
  const [editingId, setEditingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrent = true

    getMyReviews()
      .then(response => {
        if (!isCurrent) return
        setReviews(response.data.data)
        setStatus('ready')
      })
      .catch(requestError => {
        if (!isCurrent) return
        setError(getErrorMessage(requestError))
        setStatus('error')
      })

    return () => {
      isCurrent = false
    }
  }, [])

  const handleCreate = async data => {
    const response = await createReview(data)
    setReviews(current => [response.data.data, ...current])
    setNotice('Thank you — your review has been posted.')
    setError('')
  }

  const handleUpdate = async (id, data) => {
    const response = await updateReview(id, data)
    setReviews(current => current.map(review => (review._id === id ? response.data.data : review)))
    setEditingId(null)
    setNotice('Your review has been updated.')
    setError('')
  }

  const handleDelete = async id => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return

    setDeletingId(id)
    setNotice('')
    setError('')

    try {
      await deleteReview(id)
      setReviews(current => current.filter(review => review._id !== id))
      setNotice('Your review has been deleted.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className='grid gap-6'>
      <div>
        <h2 className='text-xl font-semibold tracking-[-0.02em]'>Write a review</h2>
        <p className='mt-1 text-sm text-ink-soft'>Tell other shoppers about your experience with ORLA.</p>
      </div>

      {notice && <p role='status' className='border-l-2 border-ok bg-ok/10 px-4 py-3 text-sm text-ok'>{notice}</p>}
      {error && <p role='alert' className='border-l-2 border-bad bg-bad/10 px-4 py-3 text-sm text-bad'>{error}</p>}

      <section aria-label='New review' className='relative border border-line bg-white p-5 sm:p-7'>
        <span aria-hidden='true' className='absolute left-0 top-0 h-1 w-20 bg-clay' />
        <ReviewForm id='new-review' submitLabel='Post review' onSubmit={handleCreate} />
      </section>

      <section aria-labelledby='your-reviews' className='border border-line bg-white'>
        <header className='flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7'>
          <h3 id='your-reviews' className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Your reviews</h3>
          {status === 'ready' && <p className='text-sm text-ink-soft'>{reviews.length} total</p>}
        </header>

        {status === 'loading' && <p role='status' className='px-5 py-12 text-center text-sm text-ink-soft'>Loading your reviews…</p>}
        {status === 'error' && <p className='px-5 py-12 text-center text-sm text-ink-soft'>Your reviews could not be loaded. Refresh the page to try again.</p>}
        {status === 'ready' && reviews.length === 0 && (
          <p className='px-5 py-12 text-center text-sm text-ink-soft'>You have not written a review yet.</p>
        )}

        <ul className='divide-y divide-line'>
          {reviews.map(review => (
            <li key={review._id} className='px-5 py-5 sm:px-7'>
              {editingId === review._id ? (
                <ReviewForm
                  id={`edit-${review._id}`}
                  initial={review}
                  submitLabel='Save changes'
                  onSubmit={data => handleUpdate(review._id, data)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <article>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <Stars rating={review.rating} />
                    <div className='flex items-center gap-3 text-xs text-ink-soft'>
                      {review.isHidden && <span className='rounded-full bg-stone px-3 py-1 font-medium'>Not shown on the website</span>}
                      <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
                    </div>
                  </div>
                  <p className='mt-3 whitespace-pre-wrap break-words text-sm leading-6'>{review.message}</p>
                  <div className='mt-4 flex flex-wrap gap-2'>
                    <button type='button' onClick={() => { setEditingId(review._id); setNotice('') }} className={secondaryButtonClass}>
                      <FiEdit2 aria-hidden='true' className='size-3.5' /> Edit
                    </button>
                    <button type='button' onClick={() => handleDelete(review._id)} disabled={deletingId === review._id} className={`${secondaryButtonClass} text-bad hover:border-bad`}>
                      <FiTrash2 aria-hidden='true' className='size-3.5' /> {deletingId === review._id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </article>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

export default MyReviews
