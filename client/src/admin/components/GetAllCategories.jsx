import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiEdit2, FiPlus, FiTag } from 'react-icons/fi'
import { getAllCategoriesThunk } from '../../features/category/redux/category.thunk.js'
import CategoryFormModal from './CategoryFormModal.jsx'

const thClass =
  'px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'

const GetAllCategories = () => {
  const dispatch = useDispatch()
  const { categories, loading, error } = useSelector(state => state.category)

  // null = form closed, 'new' = create form, a category = edit form
  const [formTarget, setFormTarget] = useState(null)

  useEffect(() => {
    dispatch(getAllCategoriesThunk())
  }, [dispatch])

  // A category stores only its parent's id, so find the parent's name in the list
  const getParentName = parentId =>
    categories.find(category => category._id === parentId)?.name

  // Reload so the list stays sorted by name after a save
  const handleSaved = () => dispatch(getAllCategoriesThunk())

  return (
    <section className='overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-4 py-5 sm:px-6'>
        <div className='flex items-center gap-4'>
          <span className='grid size-11 place-items-center bg-clay/10 text-clay'>
            <FiTag aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h2 className='font-display text-lg font-semibold tracking-[-0.02em]'>
              Categories
            </h2>
            <p className='text-sm text-ink-soft'>How products are organised in the store</p>
          </div>
        </div>

        <div className='flex items-center gap-3'>
          <div className='border border-line bg-ivory px-4 py-2 text-right'>
            <p className='font-display text-xl font-semibold leading-none'>{categories.length}</p>
            <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
              Total categories
            </p>
          </div>
          <button
            type='button'
            onClick={() => setFormTarget('new')}
            className='flex h-[52px] items-center gap-2 bg-ink px-5 text-sm font-medium text-ivory transition-colors hover:bg-clay'
          >
            <FiPlus aria-hidden='true' className='size-4' />
            Add category
          </button>
        </div>
      </header>

      {error && (
        <p className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>
          {typeof error === 'string' ? error : error.message || 'Could not load categories'}
        </p>
      )}

      <div className='overflow-x-auto'>
        <table className='w-full min-w-[560px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Category</th>
              <th className={thClass}>Slug</th>
              <th className={thClass}>Parent</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className='divide-y divide-line'>
            {categories.map(category => {
              const isActive = category.status === 'active'
              const parentName = getParentName(category.parent)

              return (
                <tr key={category._id} className='transition-colors hover:bg-ivory/60'>
                  <td className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3.5'>
                      {category.mainImage ? (
                        <img
                          src={category.mainImage}
                          alt=''
                          loading='lazy'
                          className='size-11 shrink-0 bg-stone object-cover'
                        />
                      ) : (
                        <span
                          aria-hidden='true'
                          className='grid size-11 shrink-0 place-items-center bg-stone text-ink-soft'
                        >
                          <FiTag className='size-4' />
                        </span>
                      )}
                      <div className='min-w-0'>
                        <p className='truncate font-medium'>{category.name}</p>
                        {category.description && (
                          <p className='max-w-[280px] truncate text-[13px] text-ink-soft'>
                            {category.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className='px-4 py-4 text-ink-soft sm:px-6'>/{category.slug}</td>

                  <td className='px-4 py-4 sm:px-6'>
                    {parentName ? (
                      <span className='bg-ivory px-2.5 py-1 text-xs font-medium'>{parentName}</span>
                    ) : (
                      <span className='text-ink-soft'>Top level</span>
                    )}
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
                        isActive ? 'bg-ok/10 text-ok' : 'bg-stone text-ink-soft'
                      }`}
                    >
                      <span
                        aria-hidden='true'
                        className={`size-1.5 rounded-full ${isActive ? 'bg-ok' : 'bg-ink-soft'}`}
                      />
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td className='px-4 py-4 text-right sm:px-6'>
                    <button
                      type='button'
                      onClick={() => setFormTarget(category)}
                      className='inline-flex items-center gap-2 border border-line px-4 py-2 text-xs font-semibold tracking-wide transition-colors hover:border-ink'
                    >
                      <FiEdit2 aria-hidden='true' className='size-3.5' />
                      Edit
                    </button>
                  </td>
                </tr>
              )
            })}

            {loading && categories.length === 0 && (
              <tr>
                <td colSpan={5} className='px-6 py-16 text-center text-ink-soft'>
                  Loading categories…
                </td>
              </tr>
            )}

            {!loading && !error && categories.length === 0 && (
              <tr>
                <td colSpan={5} className='px-6 py-16 text-center'>
                  <p className='font-medium'>No categories yet</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {formTarget && (
        <CategoryFormModal
          category={formTarget === 'new' ? null : formTarget}
          categories={categories}
          onClose={() => setFormTarget(null)}
          onSaved={handleSaved}
        />
      )}
    </section>
  )
}

export default GetAllCategories
