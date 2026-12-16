import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiX } from 'react-icons/fi'
import {
  createCategoryThunk,
  updateCategoryThunk
} from '@shared/redux/thunks/category.thunk.js'
import CategoryImages from './CategoryImages.jsx'

const makeSlug = text =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const inputClass =
  'h-11 w-full border border-line bg-white px-3 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const labelClass = 'mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'

// One form for both actions: pass a category to edit it, or null to create a new one
const CategoryFormModal = ({ category, categories, onClose, onSaved, onCreated }) => {
  const dispatch = useDispatch()
  const loading = useSelector(state => state.category.loading)
  const isEdit = Boolean(category)

  const [name, setName] = useState(category?.name || '')
  const [slug, setSlug] = useState(category?.slug || '')
  const [slugEdited, setSlugEdited] = useState(isEdit)
  const [description, setDescription] = useState(category?.description || '')
  const [parent, setParent] = useState(category?.parent || '')
  const [error, setError] = useState('')
  const [justCreated, setJustCreated] = useState(false)

  // Close with Escape
  useEffect(() => {
    const onKeyDown = event => {
      // Escape first closes the confirm popup, when one is open
      if (event.key === 'Escape' && !document.querySelector('[role="alertdialog"]')) onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // While creating, the slug follows the name until the admin types their own
  const handleNameChange = event => {
    setName(event.target.value)
    if (!slugEdited) setSlug(makeSlug(event.target.value))
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')

    const categoryData = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      parent: parent || null
    }

    const result = isEdit
      ? await dispatch(updateCategoryThunk({ id: category._id, categoryData }))
      : await dispatch(createCategoryThunk(categoryData))

    if (result.error) {
      setError(result.payload || 'Something went wrong')
      return
    }

    onSaved()

    // A new category stays open so images can be added to it
    if (isEdit) {
      onClose()
    } else {
      setJustCreated(true)
      onCreated(result.payload)
    }
  }

  // A category cannot be its own parent
  const parentOptions = categories.filter(item => item._id !== category?._id)

  return (
    <div className='fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4'>
      <div aria-hidden='true' onClick={onClose} className='fixed inset-0 bg-ink/50' />

      <form
        onSubmit={handleSubmit}
        role='dialog'
        aria-modal='true'
        aria-label={isEdit ? 'Edit category' : 'New category'}
        className='relative w-full max-w-lg border border-line bg-white shadow-[0_24px_64px_-24px_rgba(23,22,20,0.45)]'
      >
        <div className='flex items-center justify-between border-b border-line px-6 py-4'>
          <h3 className='font-display text-lg font-semibold tracking-[-0.02em]'>
            {isEdit ? 'Edit category' : 'New category'}
          </h3>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close'
            className='grid size-9 place-items-center text-ink-soft transition-colors hover:text-ink'
          >
            <FiX aria-hidden='true' className='size-5' />
          </button>
        </div>

        <div className='grid gap-5 px-6 py-6'>
          {justCreated && (
            <p role='status' className='border border-ok/20 bg-ok/5 px-3 py-2.5 text-sm text-ok'>
              Category created. You can add its images below.
            </p>
          )}

          {error && (
            <p role='alert' className='border border-bad/20 bg-bad/5 px-3 py-2.5 text-sm text-bad'>
              {error}
            </p>
          )}

          <div>
            <label htmlFor='category-name' className={labelClass}>Name</label>
            <input
              id='category-name'
              value={name}
              onChange={handleNameChange}
              required
              minLength={2}
              maxLength={80}
              placeholder='e.g. Dresses'
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor='category-slug' className={labelClass}>Slug</label>
            <input
              id='category-slug'
              value={slug}
              onChange={event => {
                setSlug(event.target.value)
                setSlugEdited(true)
              }}
              required
              pattern='[a-z0-9]+(-[a-z0-9]+)*'
              title='Lowercase letters, numbers and hyphens only'
              placeholder='e.g. dresses'
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor='category-parent' className={labelClass}>Parent category</label>
            <select
              id='category-parent'
              value={parent}
              onChange={event => setParent(event.target.value)}
              className={inputClass}
            >
              <option value=''>None (top level)</option>
              {parentOptions.map(item => (
                <option key={item._id} value={item._id}>{item.path || item.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor='category-description' className={labelClass}>Description</label>
            <textarea
              id='category-description'
              value={description}
              onChange={event => setDescription(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder='Short description (optional)'
              className={`${inputClass} h-auto py-2.5`}
            />
          </div>

          {isEdit ? (
            <CategoryImages category={category} />
          ) : (
            <p className='text-[13px] text-ink-soft'>
              Create the category first, then you can add its banner and main image.
            </p>
          )}
        </div>

        <div className='flex justify-end gap-3 border-t border-line bg-ivory/40 px-6 py-4'>
          <button
            type='button'
            onClick={onClose}
            className='border border-line bg-white px-5 py-2.5 text-sm font-medium transition-colors hover:border-ink'
          >
            Cancel
          </button>
          <button
            type='submit'
            disabled={loading}
            className='bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-60'
          >
            {loading ? 'Saving…' : isEdit ? 'Save changes' : 'Create category'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CategoryFormModal
